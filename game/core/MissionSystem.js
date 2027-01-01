export class MissionSystem {
  constructor(state, economy, inventory, bus) {
    this.state = state; this.economy = economy; this.inventory = inventory; this.bus = bus;
  }
  definitions() {
    return [
      { id: "welcome", title: "ماموریت آغاز شهر", steps: [{ type: "district", target: "founders" }], reward: { coins: 50, items: { wood: 2 } } },
      { id: "builder", title: "اولین ساخت‌وساز", steps: [{ type: "construction", target: 1 }], reward: { coins: 100, items: { brick: 3 } } },
      { id: "care", title: "مراقبت از حیوان", steps: [{ type: "animal-care", target: 1 }], reward: { coins: 75, items: { food: 3 } } },
      { id: "shopper", title: "اولین خرید", steps: [{ type: "purchase", target: 1 }], reward: { coins: 40, items: { wood: 1 } } },
    ];
  }
  start(id) {
    if (this.state.missions[id]) return false;
    const definition = this.definitions().find(m => m.id === id);
    if (!definition) return false;
    this.state.missions[id] = { status: "active", progress: {}, rewarded: false };
    this.bus.emit("missionStarted", definition);
    return true;
  }
  record(type, amount = 1, detail = {}) {
    for (const definition of this.definitions()) {
      const mission = this.state.missions[definition.id];
      if (!mission || mission.status !== "active") continue;
      const step = definition.steps.find(s => s.type === type);
      if (!step) continue;
      if (type === "district" && detail.district !== step.target) continue;
      mission.progress[type] = (mission.progress[type] || 0) + amount;
      if (typeof step.target === "number"
        ? mission.progress[type] >= step.target
        : mission.progress[type] >= 1) this.complete(definition);
    }
  }
  complete(definition) {
    const mission = this.state.missions[definition.id];
    if (!mission || mission.status === "complete" || mission.rewarded) return false;
    if (!mission.progress) return false;
    const complete = definition.steps.every(step => {
      const progress = mission.progress[step.type] || 0;
      return typeof step.target === "number" ? progress >= step.target : progress >= 1;
    });
    if (!complete) return false;
    mission.status = "complete";
    mission.rewarded = true;
    if (definition.reward.coins) this.economy.credit(definition.reward.coins, `mission:${definition.id}`);
    for (const [id, quantity] of Object.entries(definition.reward.items || {})) this.inventory.add(id, quantity);
    this.state.progression.completedMissions += 1;
    this.bus.emit("missionCompleted", definition);
    return true;
  }
}
