export class ProgressionSystem {
  constructor(state, economy, inventory, bus) {
    this.state = state;
    this.economy = economy;
    this.inventory = inventory;
    this.bus = bus;
    this.achievements = [
      { id: "first-build", event: "constructionPlaced", titleFa: "سازندهٔ شهر", coins: 60, items: { brick: 2 }, unlocks: ["townhouse"] },
      { id: "first-pet-care", event: "animalCared", titleFa: "دوست مهربان حیوانات", coins: 35, items: { food: 2 }, unlocks: ["rabbit"] },
      { id: "three-missions", event: "missionCompleted", titleFa: "ماموریت‌پذیر", coins: 50, items: {}, unlocks: ["city_car"] },
      { id: "five-landmarks", event: "locationVisited", titleFa: "کاوشگر شهر", coins: 70, items: {}, unlocks: ["gold-outfit"] },
    ];
    for (const achievement of this.achievements) {
      bus.on(achievement.event, detail => this.#recordEvent(achievement.event, detail));
    }
    bus.on("constructionPlaced", () => this.#earnXp(25));
    bus.on("locationVisited", ({ firstVisit }) => { if (firstVisit) this.#earnXp(10); });
    bus.on("missionCompleted", () => this.#earnXp(20));
    bus.on("animalCared", () => this.#earnXp(5));
  }

  #recordEvent(event, detail) {
    if (event === "locationVisited" && !detail.firstVisit) return;
    if (event === "locationVisited" && this.state.discoveredLandmarks.length < 5) return;
    if (event === "missionCompleted" && this.state.progression.completedMissions < 3) return;
    const achievement = this.achievements.find(entry => entry.event === event && !this.state.achievements.includes(entry.id));
    if (achievement) this.unlockAchievement(achievement.id);
  }

  #earnXp(amount) {
    const progression = this.state.progression;
    progression.xp += amount;
    while (progression.xp >= 100 + (progression.level - 1) * 50) {
      progression.xp -= 100 + (progression.level - 1) * 50;
      progression.level += 1;
      this.bus.emit("playerLevelUp", { level: progression.level });
    }
  }

  unlockAchievement(id) {
    const achievement = this.achievements.find(entry => entry.id === id);
    if (!achievement || this.state.achievements.includes(id)) return false;
    if (Object.entries(achievement.items).some(([itemId, quantity]) => !this.inventory.canAdd(itemId, quantity))) {
      return false;
    }
    this.state.achievements.push(id);
    for (const [itemId, quantity] of Object.entries(achievement.items)) this.inventory.add(itemId, quantity);
    for (const unlock of achievement.unlocks) {
      if (!this.state.unlocked.includes(unlock)) this.state.unlocked.push(unlock);
    }
    this.economy.credit(achievement.coins, `achievement-${id}`, `achievement-${id}`);
    this.bus.emit("achievementUnlocked", achievement);
    return true;
  }

  unlocked(id) { return this.state.unlocked.includes(id); }
}
