const outfits = {
  blue: { titleFa: "آبی", topColor: "#4a83c3" },
  green: { titleFa: "سبز", topColor: "#548b62" },
  red: { titleFa: "قرمز", topColor: "#b45d57" },
  gold: { titleFa: "طلایی", topColor: "#c29a43", unlock: "gold-outfit" },
};

export class CharacterSystem {
  constructor(state, bus) {
    this.state = state;
    this.bus = bus;
  }

  options() { return outfits; }

  setOutfit(id) {
    const outfit = outfits[id];
    if (!outfit) return { ok: false, reason: "outfit-not-found" };
    if (outfit.unlock && !this.state.unlocked.includes(outfit.unlock)) return { ok: false, reason: "locked" };
    this.state.character = { ...this.state.character, outfitId: id, topColor: outfit.topColor };
    this.bus.emit("playerAppearanceChanged", this.state.character);
    return { ok: true, character: this.state.character };
  }
}
