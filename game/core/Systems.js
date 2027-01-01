import { catalog } from "./catalog.js";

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
}

export class EconomySystem {
  constructor(state, inventory, bus) { this.state = state; this.inventory = inventory; this.bus = bus; }
  balance() { return this.state.currency; }
  credit(amount, reason = "reward") {
    if (!Number.isInteger(amount) || amount < 1) return false;
    this.state.currency += amount;
    this.state.transactions.push({ type: "credit", amount, reason, at: Date.now(), id: crypto.randomUUID?.() || String(Date.now()) });
    this.bus.emit("economyChanged", { balance: this.state.currency });
    return true;
  }
  buy(id, kind = "material") {
    const item = kind === "material" ? catalog.materials[id] : kind === "vehicle" ? catalog.vehicles[id] : catalog.furniture[id];
    if (!item) return { ok: false, reason: "item-not-found" };
    if (kind === "material" && this.inventory.quantity(id) >= item.stack)
      return { ok: false, reason: "stack-full" };
    if (this.state.currency < item.price) return { ok: false, reason: "insufficient-funds" };
    this.state.currency -= item.price;
    this.state.transactions.push({ type: "purchase", itemId: id, kind, amount: item.price, at: Date.now() });
    if (kind === "material") this.inventory.add(id, 1);
    if (kind === "furniture") this.state.furniture[id] = (this.state.furniture[id] || 0) + 1;
    this.bus.emit("economyChanged", { balance: this.state.currency });
    return { ok: true };
  }
  sell(id, kind = "material", quantity = 1) {
    const item = kind === "material" ? catalog.materials[id] : catalog.furniture[id];
    if (!item || quantity < 1) return { ok: false, reason: "invalid" };
    if (kind === "material" && !this.inventory.remove(id, quantity)) return { ok: false, reason: "not-enough-items" };
    if (kind === "furniture") {
      const owned = this.state.furniture[id] || 0;
      if (owned < quantity) return { ok: false, reason: "not-enough-items" };
      this.state.furniture[id] = owned - quantity;
    }
    const amount = Math.floor((item.price || 0) * .5 * quantity);
    this.state.currency += amount;
    this.state.transactions.push({ type: "sale", itemId: id, kind, amount, at: Date.now() });
    this.bus.emit("economyChanged", { balance: this.state.currency });
    return { ok: true, amount };
  }
}

export class ConstructionSystem {
  constructor(state, inventory, bus) { this.state = state; this.inventory = inventory; this.bus = bus; }
  validate(kind, position, rotation = 0) {
    const spec = catalog.buildings[kind];
    if (!spec) return { valid: false, reason: "نوع ساختمان ناشناخته است" };
    if (!position || ["x","y","z"].some(k => !Number.isFinite(position[k]))) return { valid: false, reason: "موقعیت معتبر نیست" };
    if ([...this.state.construction].some(p => Math.hypot(p.position.x-position.x,p.position.z-position.z)<4))
      return { valid: false, reason: "با یک سازه تداخل دارد" };
    for (const [id, quantity] of Object.entries(spec.cost))
      if (this.inventory.quantity(id) < quantity) return { valid: false, reason: `نیاز به ${quantity} ${catalog.materials[id]?.nameFa || id}` };
    return { valid: true };
  }
  place(kind, position, rotation = 0) {
    const check = this.validate(kind, position, rotation);
    if (!check.valid) return check;
    const spec = catalog.buildings[kind];
    if (!this.inventory.consume(spec.cost)) return { valid: false, reason: "مصرف مواد ممکن نیست" };
    const object = { id: crypto.randomUUID?.() || `build-${Date.now()}`, kind, position, rotation, level: 1, status: "complete" };
    this.state.construction.push(object);
    this.bus.emit("constructionPlaced", object);
    return { valid: true, object };
  }
  upgrade(id) {
    const object = this.state.construction.find(p => p.id === id);
    if (!object || object.level >= 3) return { ok: false, reason: "upgrade-unavailable" };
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
