import test from "node:test";
import assert from "node:assert/strict";
import { SaveSystem } from "../game/core/SaveSystem.js";
import { EventBus } from "../game/core/EventBus.js";
import { InventorySystem, EconomySystem, ConstructionSystem } from "../game/core/Systems.js";
import { PropertySystem, VehicleSystem, AnimalSystem, DistrictSystem } from "../game/core/WorldSystems.js";
import { MissionSystem } from "../game/core/MissionSystem.js";
import { GraphicsSystem, AdaptiveGraphicsManager, GRAPHICS_PROFILES } from "../game/core/GraphicsSystem.js";

function mockStorage() {
  const map = new Map();
  return {
    getItem: id => map.get(id) ?? null,
    setItem: (id, value) => map.set(id, String(value)),
    removeItem: id => map.delete(id),
  };
}

function makeWorld(storage = mockStorage()) {
  const save = new SaveSystem(storage);
  const state = save.createInitialState();
  const bus = new EventBus();
  const inventory = new InventorySystem(state, bus);
  const economy = new EconomySystem(state, inventory, bus);
  return { state, bus, inventory, economy };
}

test("save system round-trips and rejects corrupt data", () => {
  const storage = mockStorage();
  const save = new SaveSystem(storage);
  const state = save.createInitialState();
  assert.equal(save.save(state).ok, true);
  assert.equal(save.load().currency, 250);
  state.currency = -1;
  assert.equal(save.validate(state), false);
  storage.setItem(SaveSystem.STORAGE_KEY, "{broken");
  assert.equal(save.load().currency, 250);
});

test("inventory stack and construction consumption are explicit", () => {
  const { state, bus, inventory } = makeWorld();
  assert.equal(inventory.add("wood", 2), true);
  assert.equal(inventory.quantity("wood"), 14);
  assert.equal(inventory.remove("wood", 14), true);
  assert.equal(inventory.quantity("wood"), 0);
  assert.equal(inventory.remove("wood", 1), false);
  assert.equal(inventory.add("wood", 100), false);

  state.inventory.wood.quantity = 20;
  state.inventory.stone.quantity = 20;
  state.inventory.brick.quantity = 20;
  state.inventory.glass.quantity = 20;
  const construction = new ConstructionSystem(state, inventory, bus);
  const placed = construction.place("townhouse", { x: 10, y: 0, z: 10 });
  assert.equal(placed.valid, true);
  assert.equal(state.construction.length, 1);
  assert.equal(inventory.quantity("wood"), 8);
});

test("economy purchases and missions cannot duplicate rewards", () => {
  const { state, bus, inventory, economy } = makeWorld();
  const mission = new MissionSystem(state, economy, inventory, bus);
  assert.equal(mission.start("welcome"), true);
  mission.record("district", 1, { district: "founders" });
  assert.equal(state.missions.welcome.status, "complete");
  assert.equal(state.currency, 300);
  assert.equal(mission.complete(mission.definitions()[0]), false);
  const purchase = economy.buy("wood", "material");
  assert.equal(purchase.ok, true);
  assert.equal(inventory.quantity("wood"), 15);
  assert.equal(state.currency, 275);
});

test("property, vehicle and animal ownership remain connected", () => {
  const { state, bus, inventory, economy } = makeWorld();
  state.currency = 5000;
  const property = new PropertySystem(state, economy, bus);
  const vehicle = new VehicleSystem(state, economy, bus);
  const animal = new AnimalSystem(state, economy, bus);

  assert.equal(property.buy("cottage").ok, true);
  assert.equal(property.enter(state.properties[0].id), true);
  assert.equal(property.leave(state.properties[0].id), true);
  assert.equal(vehicle.buy("city_car").ok, true);
  assert.equal(vehicle.enter(state.vehicles[0].id), true);
  assert.equal(vehicle.exit(state.vehicles[0].id), true);
  assert.equal(animal.adopt("cat").ok, true);
  assert.equal(animal.care(state.animals[0].id), true);
  assert.equal(state.animals[0].hunger, 100);
});

test("district loading preserves state and rejects unknown districts", async () => {
  const { state, bus } = makeWorld();
  const districts = new DistrictSystem(state, bus);
  state.worldPosition = { x: 12, y: 1.7, z: 8 };
  assert.equal((await districts.load("founders")).ok, true);
  assert.equal(districts.active(), "founders");
  assert.deepEqual(state.worldPosition, { x: 12, y: 1.7, z: 8 });
  assert.equal((await districts.load("garden")).reason, "district-assets-not-available");
  assert.equal((await districts.load("missing")).ok, false);
});

test("graphics profiles are distinct and capability recommendation is bounded", () => {
  const { state, bus } = makeWorld();
  state.settings.profile = "balanced";
  const graphics = new GraphicsSystem(state, bus, { navigator: { deviceMemory: 2, hardwareConcurrency: 4 } });
  assert.equal(graphics.recommendForCapabilities(), "low");
  assert.equal(GRAPHICS_PROFILES.low.shadowMapSize < GRAPHICS_PROFILES.high.shadowMapSize, true);
  assert.equal(graphics.setProfile("high", "manual"), true);
  assert.equal(graphics.profile().bloom, true);
});

test("adaptive graphics uses hysteresis and does not invent temperature", () => {
  const { state, bus } = makeWorld();
  state.settings.profile = "high";
  const graphics = new GraphicsSystem(state, bus, { navigator: { deviceMemory: 2, hardwareConcurrency: 4 } });
  assert.equal(graphics.detectCapabilities().temperatureApi, null);
  const adaptive = new AdaptiveGraphicsManager(graphics, { windowSize: 12, badWindows: 3, goodWindows: 4 });
  for (let i = 0; i < 36; i++) {
    adaptive.sample(100);
  }
  assert.equal(graphics.profileId, "low");
  assert.equal(graphics.reasons[0].reason.includes("frame-window"), true);
});
