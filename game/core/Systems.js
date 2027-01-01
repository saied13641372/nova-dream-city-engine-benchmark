import { catalog } from "./catalog.js";

function newId(prefix) {
  return `${prefix}-${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;
}
function validIdempotencyKey(value) {
  return typeof value === "string" && /^[a-z0-9_-]{1,128}$/i.test(value);
}

export class InventorySystem {
  constructor(state, bus) { this.state = state; this.bus = bus; }
  quantity(id) { return this.state.inventory[id]?.quantity || 0; }
  add(id, quantity = 1) {
    const item = catalog.materials[id];
    if (!item || !Number.isInteger(quantity) || quantity < 1) return false;
    const entry = this.state.inventory[id] || { quantity: 0 };
    const used = entry.quantity + quantity;
    if (used > item.stack) return false;
    entry.quantity = used; this.state.inventory[id] = entry;
    this.bus.emit("inventoryChanged", { id, quantity: entry.quantity });
    return true;
  }
  remove(id, quantity = 1) {
    const current = this.quantity(id);
    if (!Number.isInteger(quantity) || quantity < 1 || current < quantity) return false;
    this.state.inventory[id].quantity = current - quantity;
    this.bus.emit("inventoryChanged", { id, quantity: current - quantity });
    return true;
  }
  consume(cost) {
    for (const [id, quantity] of Object.entries(cost))
      if (this.quantity(id) < quantity) return false;
    for (const [id, quantity] of Object.entries(cost)) this.remove(id, quantity);
    return true;
  }
  canAdd(id, quantity = 1) {
    const item = catalog.materials[id];
    return Boolean(item && Number.isInteger(quantity) && quantity > 0
      && this.quantity(id) + quantity <= item.stack);
  }
}

export class EconomySystem {
  constructor(state, inventory, bus) { this.state = state; this.inventory = inventory; this.bus = bus; }
  balance() { return this.state.currency; }
  #duplicate(idempotencyKey) {
    return this.state.transactions.some(transaction => transaction.idempotencyKey === idempotencyKey);
  }
  #record({ type, amount, idempotencyKey, ...details }) {
    const transaction = {
      type,
      amount,
      ...details,
      idempotencyKey,
      authority: "local",
      serverStatus: "not-submitted",
      at: Date.now(),
    };
    this.state.transactions.push(transaction);
    this.state.pendingTransactions ||= [];
    this.state.pendingTransactions.push(idempotencyKey);
    this.bus.emit("economyChanged", { balance: this.state.currency, transaction });
    return transaction;
  }
  credit(amount, reason = "reward", idempotencyKey = newId("credit")) {
    if (!Number.isInteger(amount) || amount < 1 || !validIdempotencyKey(idempotencyKey)) return false;
    if (this.#duplicate(idempotencyKey)) return false;
    this.state.currency += amount;
    this.#record({ type: "credit", amount, reason, idempotencyKey });
    return true;
  }
  debit(amount, details, idempotencyKey = newId("debit")) {
    if (!Number.isInteger(amount) || amount < 1 || !validIdempotencyKey(idempotencyKey))
      return { ok: false, reason: "invalid-amount-or-key" };
    if (this.#duplicate(idempotencyKey)) return { ok: false, reason: "duplicate-transaction" };
    if (this.state.currency < amount) return { ok: false, reason: "insufficient-funds" };
    this.state.currency -= amount;
    const transaction = this.#record({ ...details, amount, idempotencyKey });
    return { ok: true, transaction };
  }
  buy(id, kind = "material", idempotencyKey = newId("purchase")) {
    const item = kind === "material" ? catalog.materials[id]
      : kind === "furniture" ? catalog.furniture[id]
        : null;
    if (!item) return { ok: false, reason: "item-not-found" };
    if (kind === "material" && this.inventory.quantity(id) >= item.stack)
      return { ok: false, reason: "stack-full" };
    if (this.#duplicate(idempotencyKey)) return { ok: false, reason: "duplicate-transaction" };
    if (kind === "material" && !this.inventory.canAdd(id, 1)) return { ok: false, reason: "stack-full" };
    const charged = this.debit(item.price, { type: "purchase", itemId: id, kind }, idempotencyKey);
    if (!charged.ok) return charged;
    if (kind === "material") this.inventory.add(id, 1);
    if (kind === "furniture") this.state.furniture[id] = (this.state.furniture[id] || 0) + 1;
    return { ok: true, transaction: charged.transaction };
  }
  sell(id, kind = "material", quantity = 1, idempotencyKey = newId("sale")) {
    const item = kind === "material" ? catalog.materials[id] : catalog.furniture[id];
    if (!item || !Number.isInteger(quantity) || quantity < 1) return { ok: false, reason: "invalid" };
    if (!validIdempotencyKey(idempotencyKey)) return { ok: false, reason: "invalid-idempotency-key" };
    if (this.#duplicate(idempotencyKey)) return { ok: false, reason: "duplicate-transaction" };
    const amount = Math.floor((item.price || 0) * .5 * quantity);
    if (amount < 1) return { ok: false, reason: "invalid-sale-value" };
    if (kind === "material" && !this.inventory.remove(id, quantity)) return { ok: false, reason: "not-enough-items" };
    if (kind === "furniture") {
      const owned = this.state.furniture[id] || 0;
      if (owned < quantity) return { ok: false, reason: "not-enough-items" };
      this.state.furniture[id] = owned - quantity;
    }
    this.state.currency += amount;
    this.#record({ type: "sale", itemId: id, kind, amount, idempotencyKey });
    return { ok: true, amount };
  }
}

export class ConstructionSystem {
  constructor(state, inventory, bus, city) { this.state = state; this.inventory = inventory; this.bus = bus; this.city = city; }
  validate(kind, position, rotation = 0, plotId) {
    const spec = catalog.buildings[kind];
    if (!spec || !spec.cost) return { valid: false, reason: "نوع ساختمان ناشناخته است" };
    if (this.city && !this.state.unlocked.includes(kind)) return { valid: false, reason: "این ساختمان هنوز باز نشده است" };
    if (!Number.isFinite(rotation)) return { valid: false, reason: "زاویه معتبر نیست" };
    if (this.city && !plotId) return { valid: false, reason: "ابتدا یک قطعهٔ خالی انتخاب کنید" };
    const plot = plotId && this.city?.plots().find(candidate => candidate.id === plotId);
    if (plotId && (!plot || plot.occupied)) return { valid: false, reason: "این قطعه در دسترس نیست" };
    if (!position || ["x","y","z"].some(k => !Number.isFinite(position[k])))
      return { valid: false, reason: "موقعیت معتبر نیست" };
    if (plot && (Math.abs(position.x - plot.x) > .1 || Math.abs(position.z - plot.z) > .1))
      return { valid: false, reason: "سازه باید در مرکز قطعه قرار بگیرد" };
    if (this.city && (Math.abs(position.x) > 116 || Math.abs(position.z) > 86))
      return { valid: false, reason: "موقعیت بیرون از محدودهٔ محله است" };
    if ([...this.state.construction].some(p => p.plotId === plotId
      || Math.hypot(p.position.x-position.x,p.position.z-position.z)<8))
      return { valid: false, reason: "با یک سازه تداخل دارد" };
    for (const [id, quantity] of Object.entries(spec.cost))
      if (this.inventory.quantity(id) < quantity) return { valid: false, reason: `نیاز به ${quantity} ${catalog.materials[id]?.nameFa || id}` };
    return { valid: true };
  }
  place(kind, position, rotation = 0, plotId) {
    const plot = plotId && this.city?.plots().find(candidate => candidate.id === plotId);
    if (plot) position = { x: plot.x, y: 0, z: plot.z };
    const check = this.validate(kind, position, rotation, plotId);
    if (!check.valid) return check;
    const spec = catalog.buildings[kind];
    if (!this.inventory.consume(spec.cost)) return { valid: false, reason: "مصرف مواد ممکن نیست" };
    const object = {
      id: newId("build"), kind, position, rotation, level: 1, status: "building",
      progress: 0, startedAt: Date.now(), durationMs: kind === "townhouse" ? 20000 : 8000,
      ...(plotId ? { plotId } : {}),
    };
    this.state.construction.push(object);
    this.bus.emit("constructionStarted", object);
    return { valid: true, object };
  }
  advance(now = Date.now()) {
    const completed = [];
    for (const object of this.state.construction) {
      if (object.status !== "building") continue;
      object.progress = Math.min(1, Math.max(0, (now - object.startedAt) / object.durationMs));
      this.bus.emit("constructionProgress", object);
      if (object.progress < 1) continue;
      object.status = "complete";
      object.completedAt = now;
      completed.push(object);
      this.bus.emit("constructionPlaced", object);
    }
    return completed;
  }
  upgrade(id) {
    const object = this.state.construction.find(p => p.id === id);
    if (!object || object.status !== "complete" || object.level >= 3) return { ok: false, reason: "upgrade-unavailable" };
    const cost = { wood: 4 * object.level, brick: 3 * object.level };
    if (!this.inventory.consume(cost)) return { ok: false, reason: "insufficient-materials" };
    object.level += 1;
    this.bus.emit("constructionUpgraded", object);
    return { ok: true, object };
  }
  remove(id) {
    const index = this.state.construction.findIndex(p => p.id === id);
    if (index < 0) return false;
    const [object] = this.state.construction.splice(index, 1);
    this.bus.emit("constructionRemoved", object);
    return true;
  }
}
