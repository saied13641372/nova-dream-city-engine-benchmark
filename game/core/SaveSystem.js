import { FOUNDERS_DISTRICT } from "./CityWorld.js";

export class SaveSystem {
  static STORAGE_KEY = "nova-dream-city-save-v1";
  constructor(storage) {
    if (storage !== undefined) this.storage = storage;
    else {
      try { this.storage = globalThis.localStorage; }
      catch { this.storage = null; }
    }
  }
  createInitialState() {
    return {
      version: 1,
      currency: 250,
      inventory: {
        wood: { quantity: 12 },
        stone: { quantity: 8 },
        brick: { quantity: 6 },
        glass: { quantity: 4 },
        food: { quantity: 3 },
      },
      furniture: {},
      properties: [{
        id: "founders-starter-home",
        type: "cottage",
        districtId: "founders",
        plotId: "FD-E3",
        level: 1,
        furniture: {},
        interiorDoorOpen: false,
        isStarter: true,
      }],
      construction: [],
      vehicles: [],
      animals: [],
      missions: {},
      transactions: [],
      pendingTransactions: [],
      achievements: [],
      discoveredLandmarks: [],
      activeLocationId: "city-hall",
      activePropertyId: null,
      unlocked: ["founders", "cottage"],
      character: { outfitId: "blue", topColor: "#4a83c3" },
      activeDistrictId: "founders",
      worldPosition: { x: 28, y: 1.7, z: 34 },
      settings: { sensitivity: 1, profile: "low", engine: "babylon" },
      progression: { level: 1, xp: 0, completedMissions: 0 },
    };
  }
  load() {
    if (!this.storage) return this.createInitialState();
    try {
      const raw = this.storage.getItem(SaveSystem.STORAGE_KEY);
      if (!raw) return this.createInitialState();
      const data = JSON.parse(raw);
      if (!this.validate(data)) {
        this.storage.setItem(`${SaveSystem.STORAGE_KEY}.corrupt-${Date.now()}`, raw);
        return this.createInitialState();
      }
      const initial = this.createInitialState();
      const restored = {
        ...initial,
        ...data,
        activePropertyId: data.activePropertyId
          ?? data.properties.find(property => property.interiorDoorOpen)?.id
          ?? null,
        animals: data.animals.map((animal, index) => {
          const habitat = FOUNDERS_DISTRICT.landmarks.find(location => location.id === "animal-garden");
          const origin = animal.origin || {
            x: habitat.x + (index % 3 - 1) * 2,
            z: habitat.z + 12,
          };
          return { ...animal, origin, position: animal.position || { ...origin, y: 0 } };
        }),
        vehicles: data.vehicles.map(vehicle => ({
          speed: 0,
          heading: 0,
          position: { x: data.worldPosition.x, y: 0, z: data.worldPosition.z },
          ...vehicle,
        })),
        settings: { ...initial.settings, ...data.settings },
        progression: { ...initial.progression, ...data.progression },
        achievements: data.achievements || [],
        discoveredLandmarks: data.discoveredLandmarks || [],
        pendingTransactions: data.pendingTransactions || [],
      };
      if (!restored.properties.some(property => property.isStarter)) {
        restored.properties.push({ ...initial.properties[0] });
      }
      return restored;
    } catch {
      return this.createInitialState();
    }
  }
  validate(data) {
    if (!data || typeof data !== "object" || data.version !== 1) return false;
    const record = value => value !== null && typeof value === "object" && !Array.isArray(value);
    const id = value => typeof value === "string" && /^[a-z0-9_-]{1,128}$/i.test(value);
    const position = value => record(value) && ["x","y","z"].every(key => Number.isFinite(value[key]) && Math.abs(value[key]) <= 10000);
    const list = (value, validate) => Array.isArray(value) && value.length <= 5000 && value.every(validate);
    if (!Number.isSafeInteger(data.currency) || data.currency < 0 || !record(data.inventory)) return false;
    if (!Object.entries(data.inventory).every(([key, value]) => id(key) && record(value)
      && Number.isInteger(value.quantity) && value.quantity >= 0 && value.quantity <= 99)) return false;
    if (!record(data.furniture) || !Object.entries(data.furniture).every(([key, value]) => id(key) && Number.isInteger(value) && value >= 0 && value <= 99)) return false;
    if (!list(data.properties, value => record(value) && id(value.id) && id(value.type) && id(value.districtId)
      && Number.isInteger(value.level) && value.level >= 1 && value.level <= 10 && record(value.furniture)
      && typeof value.interiorDoorOpen === "boolean"
      && (value.plotId === undefined || id(value.plotId))
      && (value.isStarter === undefined || typeof value.isStarter === "boolean"))) return false;
    if (!list(data.construction, value => record(value) && id(value.id) && id(value.kind) && position(value.position)
      && Number.isFinite(value.rotation) && Number.isInteger(value.level) && value.level >= 1 && value.level <= 10
      && ["building", "complete"].includes(value.status)
      && (value.plotId === undefined || id(value.plotId))
      && (value.progress === undefined || (Number.isFinite(value.progress) && value.progress >= 0 && value.progress <= 1))
      && (value.startedAt === undefined || Number.isFinite(value.startedAt))
      && (value.durationMs === undefined || (Number.isFinite(value.durationMs) && value.durationMs > 0)))) return false;
    if (!list(data.vehicles, value => record(value) && id(value.id) && id(value.type)
      && Number.isFinite(value.damage) && value.damage >= 0 && value.damage <= 100
      && Number.isInteger(value.upgrade) && value.upgrade >= 0 && typeof value.entered === "boolean"
      && (value.speed === undefined || (Number.isFinite(value.speed) && value.speed >= 0))
      && (value.heading === undefined || Number.isFinite(value.heading))
      && (value.position === undefined || position(value.position)))) return false;
    if (!list(data.animals, value => record(value) && id(value.id) && id(value.type)
      && Number.isFinite(value.hunger) && value.hunger >= 0 && value.hunger <= 100
      && Number.isFinite(value.lastCareAt)
      && (value.position === undefined || position(value.position))
      && (value.origin === undefined || record(value.origin)
        && Number.isFinite(value.origin.x) && Number.isFinite(value.origin.z)))) return false;
    if (!record(data.missions) || !Object.entries(data.missions).every(([key, value]) => id(key) && record(value)
      && ["active","complete","reward-ready"].includes(value.status) && record(value.progress)
      && Object.values(value.progress).every(progress => Number.isFinite(progress) && progress >= 0)
      && typeof value.rewarded === "boolean")) return false;
    if (!list(data.transactions, value => record(value) && id(value.type) && Number.isSafeInteger(value.amount)
      && value.amount >= 0 && Number.isFinite(value.at)
      && (value.idempotencyKey === undefined || id(value.idempotencyKey)))) return false;
    if (data.pendingTransactions !== undefined && (!Array.isArray(data.pendingTransactions) || !data.pendingTransactions.every(id))) return false;
    if (data.achievements !== undefined && (!Array.isArray(data.achievements) || !data.achievements.every(id))) return false;
    if (data.discoveredLandmarks !== undefined && (!Array.isArray(data.discoveredLandmarks) || !data.discoveredLandmarks.every(id))) return false;
    if (!Array.isArray(data.unlocked) || !data.unlocked.every(id) || !id(data.activeDistrictId) || !position(data.worldPosition)) return false;
    if (!record(data.settings) || !Number.isFinite(data.settings.sensitivity)
      || data.settings.sensitivity < .5 || data.settings.sensitivity > 2
      || !["low","balanced","high","mobile"].includes(data.settings.profile)
      || (data.settings.engine !== undefined && !["babylon","playcanvas","wonderland"].includes(data.settings.engine))) return false;
    if (data.character !== undefined && (!record(data.character)
      || typeof data.character.outfitId !== "string"
      || typeof data.character.topColor !== "string" || !/^#[0-9a-f]{6}$/i.test(data.character.topColor))) return false;
    if (data.activePropertyId !== undefined && data.activePropertyId !== null && !id(data.activePropertyId)) return false;
    return record(data.progression) && Number.isInteger(data.progression.level) && data.progression.level >= 1
      && Number.isFinite(data.progression.xp) && data.progression.xp >= 0
      && Number.isInteger(data.progression.completedMissions) && data.progression.completedMissions >= 0;
  }
  save(state) {
    if (!this.validate(state)) return { ok: false, reason: "invalid-state" };
    if (!this.storage) return { ok: false, reason: "storage-unavailable" };
    try {
      const snapshot = JSON.stringify(state);
      const previous = this.storage.getItem(SaveSystem.STORAGE_KEY);
      if (previous) this.storage.setItem(`${SaveSystem.STORAGE_KEY}.previous`, previous);
      this.storage.setItem(SaveSystem.STORAGE_KEY, snapshot);
      return { ok: true };
    } catch {
      return { ok: false, reason: "storage-error" };
    }
  }
  reset() {
    if (!this.storage) return false;
    this.storage.removeItem(SaveSystem.STORAGE_KEY);
    return true;
  }
}
