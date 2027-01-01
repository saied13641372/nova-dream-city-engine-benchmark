export class SaveSystem {
  static STORAGE_KEY = "nova-dream-city-save-v1";
  constructor(storage = globalThis.localStorage) { this.storage = storage; }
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
      properties: [],
      construction: [],
      vehicles: [],
      animals: [],
      missions: {},
      transactions: [],
      unlocked: ["founders"],
      activeDistrictId: "founders",
      worldPosition: { x: 28, y: 1.7, z: 12 },
      settings: { sensitivity: 1, profile: "mobile" },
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
      return data;
    } catch {
      return this.createInitialState();
    }
  }
  validate(data) {
    if (!data || typeof data !== "object" || data.version !== 1) return false;
    if (!Number.isFinite(data.currency) || data.currency < 0) return false;
    for (const key of ["inventory","furniture","properties","construction","vehicles","animals","missions","transactions","unlocked","settings","progression"])
      if (!Object.prototype.hasOwnProperty.call(data, key)) return false;
    return true;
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
