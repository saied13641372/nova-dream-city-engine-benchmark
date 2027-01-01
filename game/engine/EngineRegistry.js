import { BabylonAdapter } from "./BabylonAdapter.js";
import { PlayCanvasAdapter } from "./PlayCanvasAdapter.js";
import { WonderlandAdapter } from "./WonderlandAdapter.js";

export class EngineRegistry {
  constructor(canvas, game) {
    this.canvas = canvas; this.game = game;
    this.adapters = new Map([
      ["babylon", new BabylonAdapter(canvas, game)],
      ["playcanvas", new PlayCanvasAdapter(canvas, game)],
      ["wonderland", new WonderlandAdapter(canvas, game)],
    ]);
  }
  async start(id) {
    const adapter = this.adapters.get(id);
    if (!adapter) throw new Error("Adapter شناخته‌شده نیست");
    if (this.active && this.active !== adapter) await this.active.destroy();
    this.active = adapter;
    await adapter.start();
    return adapter;
  }
  move(direction) { this.active?.move?.(direction); }
  interact() { this.active?.interact?.(); }
  setProfile(profile) { this.active?.setProfile?.(profile); }
}
