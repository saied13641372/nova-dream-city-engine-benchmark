import { catalog } from "./catalog.js";

export class PropertySystem {
  constructor(state, economy, bus) { this.state = state; this.economy = economy; this.bus = bus; }
  buy(type, districtId = "founders") {
    const spec = catalog.buildings[type];
    if (!spec || this.state.properties.find(p => p.type === type && p.districtId === districtId))
      return { ok: false, reason: "unavailable" };
    if (this.economy.balance() < spec.price) return { ok: false, reason: "insufficient-funds" };
    this.economy.state.currency -= spec.price;
    this.economy.state.transactions.push({ type: "property_purchase", itemId: type, amount: spec.price, at: Date.now() });
    const property = { id: `${districtId}-${type}-${Date.now()}`, type, districtId, level: 1, furniture: {}, interiorDoorOpen: false };
    this.state.properties.push(property);
    this.bus.emit("propertyOwned", property);
    return { ok: true, property };
  }
  enter(id) {
    const property = this.state.properties.find(p => p.id === id);
    if (!property) return false;
    property.interiorDoorOpen = true;
    this.bus.emit("propertyEntered", property);
    return true;
  }
  leave(id) {
    const property = this.state.properties.find(p => p.id === id);
    if (!property) return false;
    property.interiorDoorOpen = false;
    this.bus.emit("propertyLeft", property);
    return true;
  }
  placeFurniture(id, furnitureId, position) {
    const property = this.state.properties.find(p => p.id === id);
    const owned = this.state.furniture[furnitureId] || 0;
    if (!property || owned < 1 || !catalog.furniture[furnitureId]) return false;
    this.state.furniture[furnitureId] -= 1;
    property.furniture[crypto.randomUUID?.() || `f-${Date.now()}`] = { furnitureId, position };
    this.bus.emit("furniturePlaced", { propertyId: id, furnitureId, position });
    return true;
  }
}

export class VehicleSystem {
  constructor(state, economy, bus) { this.state = state; this.economy = economy; this.bus = bus; }
  buy(type) {
    const spec = catalog.vehicles[type];
    if (!spec) return { ok: false, reason: "vehicle-not-found" };
    if (this.economy.balance() < spec.price) return { ok: false, reason: "insufficient-funds" };
    this.economy.state.currency -= spec.price;
    const vehicle = { id: `vehicle-${Date.now()}`, type, damage: 0, upgrade: 0, entered: false };
    this.state.vehicles.push(vehicle);
    this.economy.state.transactions.push({ type: "vehicle_purchase", itemId: type, amount: spec.price, at: Date.now() });
    this.bus.emit("vehicleOwned", vehicle);
    return { ok: true, vehicle };
  }
  enter(id) {
    const vehicle = this.state.vehicles.find(v => v.id === id);
    if (!vehicle) return false;
    this.state.vehicles.forEach(v => v.entered = false);
    vehicle.entered = true;
    this.bus.emit("vehicleEntered", vehicle);
    return true;
  }
  exit(id) {
    const vehicle = this.state.vehicles.find(v => v.id === id);
    if (!vehicle) return false;
    vehicle.entered = false;
    this.bus.emit("vehicleExited", vehicle);
    return true;
  }
  damage(id, amount) {
    const vehicle = this.state.vehicles.find(v => v.id === id);
    if (!vehicle || amount < 0) return false;
    vehicle.damage = Math.max(0, Math.min(100, vehicle.damage + amount));
    this.bus.emit("vehicleDamaged", vehicle);
    return true;
  }
}

export class AnimalSystem {
  constructor(state, economy, bus) { this.state = state; this.economy = economy; this.bus = bus; }
  adopt(type) {
    const spec = catalog.animals[type];
    if (!spec || this.economy.balance() < spec.price) return { ok: false, reason: spec ? "insufficient-funds" : "animal-not-found" };
    this.economy.state.currency -= spec.price;
    const animal = { id: `animal-${Date.now()}`, type, hunger: 100, lastCareAt: Date.now() };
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
    for (const animal of this.state.animals) {
      const spec = catalog.animals[animal.type];
      const elapsed = Math.max(0, now - animal.lastCareAt);
      const steps = elapsed / (spec?.careIntervalMs || 300000);
      animal.hunger = Math.max(0, Math.round(animal.hunger - steps * 15));
    }
  }
}

export class DistrictSystem {
  constructor(state, bus) {
    this.state = state; this.bus = bus;
    this.manifests = new Map([
      ["founders", { id: "founders", nameFa: "محله بنیان‌گذاران", bounds: { x: [-128,128], z: [-100,100] }, plotCount: 48, assets: "../../shared-assets/models/dream-city.glb", cache: ["../../shared-assets/scene.json"], loadBudgetMB: 12, streaming: "active" }],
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
