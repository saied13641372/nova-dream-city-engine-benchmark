import { catalog } from "./catalog.js";
import { FOUNDERS_DISTRICT } from "./CityWorld.js";

export class PropertySystem {
  constructor(state, economy, bus) { this.state = state; this.economy = economy; this.bus = bus; }
  buy(type, districtId = "founders", idempotencyKey) {
    const spec = catalog.buildings[type];
    if (!spec || this.state.properties.find(p => p.type === type && p.districtId === districtId))
      return { ok: false, reason: "unavailable" };
    if (!this.state.unlocked.includes(type)) return { ok: false, reason: "locked" };
    const occupied = new Set([
      ...FOUNDERS_DISTRICT.landmarks.map(location => location.plotId),
      ...this.state.properties.map(property => property.plotId).filter(Boolean),
      ...this.state.construction.map(object => object.plotId).filter(Boolean),
    ]);
    const plot = FOUNDERS_DISTRICT.plots.find(candidate => !occupied.has(candidate.id));
    if (!plot) return { ok: false, reason: "no-vacant-plot" };
    const charged = this.economy.debit(spec.price, { type: "property_purchase", itemId: type }, idempotencyKey);
    if (!charged.ok) return charged;
    const property = {
      id: `property-${globalThis.crypto?.randomUUID?.() || Date.now()}`,
      type,
      districtId,
      plotId: plot.id,
      level: 1,
      furniture: {},
      interiorDoorOpen: false,
    };
    this.state.properties.push(property);
    this.bus.emit("propertyOwned", property);
    return { ok: true, property };
  }
  upgrade(id, idempotencyKey) {
    const property = this.state.properties.find(candidate => candidate.id === id);
    if (!property || property.level >= 3) return { ok: false, reason: "upgrade-unavailable" };
    const cost = { wood: 3 * property.level, brick: 2 * property.level };
    if (Object.entries(cost).some(([material, quantity]) => this.economy.inventory.quantity(material) < quantity))
      return { ok: false, reason: "insufficient-materials" };
    const charged = this.economy.debit(40 * property.level, { type: "property_upgrade", itemId: property.id }, idempotencyKey);
    if (!charged.ok) return charged;
    if (!this.economy.inventory.consume(cost)) return { ok: false, reason: "insufficient-materials" };
    property.level += 1;
    this.bus.emit("propertyUpgraded", property);
    return { ok: true, property };
  }
  enter(id) {
    const property = this.state.properties.find(p => p.id === id);
    if (!property) return false;
    this.state.properties.forEach(candidate => { candidate.interiorDoorOpen = false; });
    this.state.vehicles.forEach(vehicle => { vehicle.entered = false; });
    property.interiorDoorOpen = true;
    const plot = FOUNDERS_DISTRICT.plots.find(candidate => candidate.id === property.plotId);
    if (plot) this.state.worldPosition = { x: plot.x, y: 1.7, z: plot.z - 1 };
    this.state.activePropertyId = id;
    this.bus.emit("propertyEntered", property);
    return true;
  }
  leave(id) {
    const property = this.state.properties.find(p => p.id === id);
    if (!property) return false;
    property.interiorDoorOpen = false;
    if (this.state.activePropertyId !== id) return true;
    const plot = FOUNDERS_DISTRICT.plots.find(candidate => candidate.id === property.plotId);
    if (plot) this.state.worldPosition = { x: plot.x, y: 1.7, z: plot.z - 11 };
    this.state.activePropertyId = null;
    this.bus.emit("propertyLeft", property);
    return true;
  }
  placeFurniture(id, furnitureId, position) {
    const property = this.state.properties.find(p => p.id === id);
    const owned = this.state.furniture[furnitureId] || 0;
    if (!property || !property.interiorDoorOpen || owned < 1 || !catalog.furniture[furnitureId]
      || !position || ["x", "y", "z"].some(key => !Number.isFinite(position[key]))
      || Math.abs(position.x) > 4 || Math.abs(position.z) > 4 || position.y < 0 || position.y > 3) return false;
    this.state.furniture[furnitureId] -= 1;
    property.furniture[globalThis.crypto?.randomUUID?.() || `f-${Date.now()}`] = { furnitureId, position };
    this.bus.emit("furniturePlaced", { propertyId: id, furnitureId, position });
    return true;
  }
}

export class VehicleSystem {
  constructor(state, economy, bus, city) { this.state = state; this.economy = economy; this.bus = bus; this.city = city; }
  buy(type, idempotencyKey) {
    const spec = catalog.vehicles[type];
    if (!spec) return { ok: false, reason: "vehicle-not-found" };
    if (spec.unlock && !this.state.unlocked.includes(spec.unlock)) return { ok: false, reason: "locked" };
    if (this.state.vehicles.some(vehicle => vehicle.type === type)) return { ok: false, reason: "already-owned" };
    const charged = this.economy.debit(spec.price, { type: "vehicle_purchase", itemId: type }, idempotencyKey);
    if (!charged.ok) return charged;
    const vehicle = {
      id: `vehicle-${globalThis.crypto?.randomUUID?.() || Date.now()}`,
      type, damage: 0, upgrade: 0, entered: false, speed: 0, heading: 0,
      position: { x: this.state.worldPosition.x, y: 0, z: this.state.worldPosition.z },
    };
    this.state.vehicles.push(vehicle);
    this.bus.emit("vehicleOwned", vehicle);
    return { ok: true, vehicle };
  }
  enter(id) {
    const vehicle = this.state.vehicles.find(v => v.id === id);
    if (!vehicle) return false;
    this.state.vehicles.forEach(v => v.entered = false);
    this.state.properties.forEach(property => { property.interiorDoorOpen = false; });
    this.state.activePropertyId = null;
    vehicle.entered = true;
    this.state.worldPosition = { ...vehicle.position, y: 1.7 };
    this.bus.emit("vehicleEntered", vehicle);
    return true;
  }
  exit(id) {
    const vehicle = this.state.vehicles.find(v => v.id === id);
    if (!vehicle) return false;
    vehicle.entered = false;
    this.state.worldPosition = { ...vehicle.position, y: 1.7 };
    this.bus.emit("vehicleExited", vehicle);
    return true;
  }
  drive(id, controls, deltaSeconds = 1 / 30) {
    const vehicle = this.state.vehicles.find(candidate => candidate.id === id && candidate.entered);
    const spec = vehicle && catalog.vehicles[vehicle.type];
    if (!vehicle || !spec || !controls || ["throttle", "brake", "steering"].some(key =>
      !Number.isFinite(controls[key]) || Math.abs(controls[key]) > 1)
      || !Number.isFinite(deltaSeconds)) return { ok: false, reason: "not-driving" };
    const dt = Math.max(0, Math.min(.1, deltaSeconds));
    const acceleration = controls.throttle * 4 - controls.brake * 8;
    vehicle.speed = Math.max(0, Math.min(spec.maxSpeed, vehicle.speed + acceleration * dt));
    vehicle.heading += controls.steering * vehicle.speed * dt * .12;
    const next = {
      x: vehicle.position.x + Math.sin(vehicle.heading) * vehicle.speed * dt,
      y: 0,
      z: vehicle.position.z + Math.cos(vehicle.heading) * vehicle.speed * dt,
    };
    if (Math.abs(next.x) > 116 || Math.abs(next.z) > 86 || this.city?.isBlocked(next.x, next.z)
      || this.state.construction.some(item => Math.hypot(next.x - item.position.x, next.z - item.position.z) < 5)) {
      vehicle.speed = 0;
      return { ok: false, reason: "collision", vehicle };
    }
    vehicle.position = next;
    this.state.worldPosition = { ...next, y: 1.7 };
    this.bus.emit("vehicleMoved", vehicle);
    return { ok: true, vehicle };
  }
  damage(id, amount) {
    const vehicle = this.state.vehicles.find(v => v.id === id);
    if (!vehicle || !Number.isFinite(amount) || amount < 0) return false;
    vehicle.damage = Math.max(0, Math.min(100, vehicle.damage + amount));
    this.bus.emit("vehicleDamaged", vehicle);
    return true;
  }
}

export class AnimalSystem {
  constructor(state, economy, bus, city) { this.state = state; this.economy = economy; this.bus = bus; this.city = city; }
  adopt(type, idempotencyKey) {
    const spec = catalog.animals[type];
    if (!spec) return { ok: false, reason: "animal-not-found" };
    if (spec.unlock && !this.state.unlocked.includes(spec.unlock)) return { ok: false, reason: "locked" };
    const charged = this.economy.debit(spec.price, { type: "animal_adoption", itemId: type }, idempotencyKey);
    if (!charged.ok) return charged;
    const habitat = this.city?.location("animal-garden") || { x: -77, z: 33 };
    const offset = (this.state.animals.length % 3 - 1) * 2;
    const origin = { x: habitat.x + offset, z: habitat.z + 12 };
    const animal = {
      id: `animal-${globalThis.crypto?.randomUUID?.() || Date.now()}`,
      type,
      hunger: 100,
      lastCareAt: Date.now(),
      origin,
      position: { ...origin, y: 0 },
    };
    this.state.animals.push(animal);
    this.bus.emit("animalAdopted", animal);
    return { ok: true, animal };
  }
  care(id) {
    const animal = this.state.animals.find(a => a.id === id);
    if (!animal) return false;
    if (this.state.inventory.food?.quantity < 1) return false;
    this.state.inventory.food.quantity -= 1;
    animal.hunger = 100;
    animal.lastCareAt = Date.now();
    this.bus.emit("animalCared", animal);
    return true;
  }
  update(now = Date.now()) {
    for (const [index, animal] of this.state.animals.entries()) {
      const spec = catalog.animals[animal.type];
      const elapsed = Math.max(0, now - animal.lastCareAt);
      const steps = elapsed / (spec?.careIntervalMs || 300000);
      animal.hunger = Math.max(0, Math.round(100 - steps * 15));
      if (animal.origin && animal.position) {
        const phase = index * 1.7 + now / 7000;
        animal.position.x = animal.origin.x + Math.sin(phase) * 1.4;
        animal.position.z = animal.origin.z + Math.cos(phase * .8) * 1.4;
        this.bus.emit("animalMoved", animal);
      }
    }
  }
}

export class DistrictSystem {
  constructor(state, bus) {
    this.state = state; this.bus = bus;
    this.manifests = new Map([
      ["founders", { id: "founders", nameFa: "محله بنیان‌گذاران", bounds: { x: [-128,128], z: [-100,100] }, plotCount: 48, assets: "game/core/CityWorld.js", cache: ["shared-assets/scene.json"], loadBudgetMB: 12, streaming: "active" }],
      ["garden", { id: "garden", nameFa: "محله باغ و زندگی", bounds: { x: [-384,-128], z: [-100,100] }, plotCount: 24, assets: null, cache: [], loadBudgetMB: 8, streaming: "planned" }],
      ["learning", { id: "learning", nameFa: "محله یادگیری", bounds: { x: [-128,128], z: [-356,-100] }, plotCount: 24, assets: null, cache: [], loadBudgetMB: 8, streaming: "planned" }],
      ["nature", { id: "nature", nameFa: "پارک طبیعی", bounds: { x: [-384,-128], z: [100,356] }, plotCount: 24, assets: null, cache: [], loadBudgetMB: 8, streaming: "planned" }],
      ["mystery", { id: "mystery", nameFa: "حومه اسرارآمیز", bounds: { x: [128,384], z: [-100,100] }, plotCount: 16, assets: null, cache: [], loadBudgetMB: 8, streaming: "planned" }],
    ]);
  }
  active() { return this.state.activeDistrictId; }
  manifest(id) { return this.manifests.get(id) || null; }
  async load(id) {
    const manifest = this.manifest(id);
    if (!manifest) return { ok: false, reason: "district-not-found" };
    if (manifest.streaming !== "active" || !manifest.assets)
      return { ok: false, reason: "district-assets-not-available" };
    this.state.activeDistrictId = id;
    this.bus.emit("districtChanged", manifest);
    return { ok: true, manifest };
  }
  unload(id) {
    if (id !== this.state.activeDistrictId) return false;
    this.bus.emit("districtUnloaded", { id });
    return true;
  }
}
