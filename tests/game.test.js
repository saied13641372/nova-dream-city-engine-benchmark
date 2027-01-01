import test from "node:test";
import assert from "node:assert/strict";
import { SaveSystem } from "../game/core/SaveSystem.js";
import { EventBus } from "../game/core/EventBus.js";
import { InventorySystem, EconomySystem, ConstructionSystem } from "../game/core/Systems.js";
import { PropertySystem, VehicleSystem, AnimalSystem, DistrictSystem } from "../game/core/WorldSystems.js";
import { MissionSystem } from "../game/core/MissionSystem.js";
import { GraphicsSystem, AdaptiveGraphicsManager, GRAPHICS_PROFILES } from "../game/core/GraphicsSystem.js";
import { CitySystem } from "../game/core/CitySystem.js";
import { FOUNDERS_DISTRICT } from "../game/core/CityWorld.js";
import { ProgressionSystem } from "../game/core/ProgressionSystem.js";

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
  const city = new CitySystem(state, bus);
  const inventory = new InventorySystem(state, bus);
  const economy = new EconomySystem(state, inventory, bus);
  return { state, bus, city, inventory, economy };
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
  const { state, bus, city, inventory } = makeWorld();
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
  state.unlocked.push("townhouse");
  const construction = new ConstructionSystem(state, inventory, bus, city);
  const plot = city.plots().find(candidate => !candidate.occupied);
  const placed = construction.place("townhouse", { x: plot.x, y: 0, z: plot.z }, 0, plot.id);
  assert.equal(placed.valid, true);
  assert.equal(state.construction.length, 1);
  assert.equal(inventory.quantity("wood"), 8);
  assert.equal(placed.object.status, "building");
  assert.equal(construction.advance(placed.object.startedAt + placed.object.durationMs).length, 1);
  assert.equal(placed.object.status, "complete");
  assert.equal(construction.place("cottage", { x: plot.x, y: 0, z: plot.z }, 0, plot.id).valid, false);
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
  assert.equal(purchase.transaction.serverStatus, "not-submitted");
  assert.equal(state.pendingTransactions.length, 2);
  assert.equal(economy.buy("wood", "material", purchase.transaction.idempotencyKey).reason, "duplicate-transaction");
  assert.equal(state.currency, 275);
});

test("property, vehicle and animal ownership remain connected", () => {
  const { state, bus, city, inventory, economy } = makeWorld();
  state.currency = 5000;
  const property = new PropertySystem(state, economy, bus);
  const vehicle = new VehicleSystem(state, economy, bus, city);
  const animal = new AnimalSystem(state, economy, bus, city);

  assert.equal(state.properties[0].isStarter, true);
  assert.equal(property.buy("cottage").reason, "unavailable");
  state.unlocked.push("townhouse", "city_car");
  assert.equal(property.buy("townhouse").ok, true);
  assert.equal(property.enter(state.properties[1].id), true);
  assert.equal(state.activePropertyId, state.properties[1].id);
  assert.equal(state.worldPosition.z, FOUNDERS_DISTRICT.plots.find(plot=>plot.id===state.properties[1].plotId).z - 1);
  assert.equal(property.leave(state.properties[1].id), true);
  assert.equal(state.activePropertyId, null);
  assert.equal(vehicle.buy("city_car").ok, true);
  assert.equal(vehicle.enter(state.vehicles[0].id), true);
  assert.equal(vehicle.drive(state.vehicles[0].id, { throttle: 1, brake: 0, steering: 0 }, .1).ok, true);
  assert.equal(vehicle.exit(state.vehicles[0].id), true);
  assert.equal(animal.adopt("cat").ok, true);
  assert.ok(state.animals[0].position);
  assert.equal(animal.care(state.animals[0].id), true);
  assert.equal(state.animals[0].hunger, 100);
  const previousPosition = { ...state.animals[0].position };
  animal.update(state.animals[0].lastCareAt + 60000);
  assert.equal(state.animals[0].hunger, 97);
  animal.update(state.animals[0].lastCareAt + 60000);
  assert.equal(state.animals[0].hunger, 97);
  assert.notDeepEqual(state.animals[0].position, previousPosition);
});

test("Founders District has 48 unique plots and nine interactive destinations", () => {
  assert.equal(FOUNDERS_DISTRICT.plots.length, 48);
  assert.equal(new Set(FOUNDERS_DISTRICT.plots.map(plot => plot.id)).size, 48);
  assert.equal(FOUNDERS_DISTRICT.landmarks.length, 9);
  const { state, bus } = makeWorld();
  const city = new CitySystem(state, bus);
  const firstVisit = city.visit("school");
  assert.equal(firstVisit.firstVisit, true);
  assert.equal(city.visit("school").firstVisit, false);
  assert.equal(city.plots().find(plot => plot.id === "FD-E3").occupied, true);
});

test("offline save preserves idempotency queue and starter home", () => {
  const storage = mockStorage();
  const save = new SaveSystem(storage);
  const state = save.createInitialState();
  const bus = new EventBus();
  const inventory = new InventorySystem(state, bus);
  const economy = new EconomySystem(state, inventory, bus);
  economy.buy("wood", "material", "retryable-purchase-1");
  assert.equal(save.save(state).ok, true);
  const loaded = save.load();
  assert.equal(loaded.pendingTransactions[0], "retryable-purchase-1");
  assert.equal(loaded.properties[0].isStarter, true);
  assert.equal(loaded.currency, 225);
  loaded.properties[0].interiorDoorOpen = true;
  loaded.activePropertyId = loaded.properties[0].id;
  assert.equal(save.save(loaded).ok, true);
  assert.equal(save.load().activePropertyId, loaded.properties[0].id);
});

test("progression grants each earned achievement once and gates its unlocks", () => {
  const { state, bus, city, inventory, economy } = makeWorld();
  const progression = new ProgressionSystem(state, economy, inventory, bus);
  assert.equal(progression.unlocked("townhouse"), false);
  for (const location of FOUNDERS_DISTRICT.landmarks.slice(0, 4)) city.visit(location.id);
  assert.equal(progression.unlocked("gold-outfit"), false);
  city.visit(FOUNDERS_DISTRICT.landmarks[4].id);
  assert.equal(progression.unlocked("gold-outfit"), true);
  const balanceAfterUnlock = state.currency;
  city.visit(FOUNDERS_DISTRICT.landmarks[5].id);
  assert.equal(state.achievements.filter(id => id === "five-landmarks").length, 1);
  assert.equal(state.currency, balanceAfterUnlock);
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
