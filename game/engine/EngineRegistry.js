import { BabylonAdapter } from "./BabylonAdapter.js";
import { PlayCanvasAdapter } from "./PlayCanvasAdapter.js";
import { WonderlandAdapter } from "./WonderlandAdapter.js";
import { AssetManager } from "../core/AssetManager.js";

export class EngineRegistry {
  constructor(canvas, game, onProgress = () => {}) {
    this.canvas = canvas; this.game = game;
    this.assets = new AssetManager();
    this.onProgress = onProgress;
    this.adapters = new Map([
      ["babylon", new BabylonAdapter(canvas, game, this.assets, onProgress)],
      ["playcanvas", new PlayCanvasAdapter(canvas, game, this.assets, onProgress)],
      ["wonderland", new WonderlandAdapter(canvas, game, this.assets, onProgress)],
    ]);
    this.active = null;
  }
  async start(id) {
    const adapter = this.adapters.get(id);
    if (!adapter) throw new Error("Adapter شناخته‌شده نیست");
    const previous = this.active;
    if (previous && previous !== adapter) await previous.destroy();
    this.active = null;
    try {
      await adapter.start();
      this.active = adapter;
      adapter.setProfile(this.game.graphics.profileId);
      return adapter;
    } catch (error) {
      await adapter.destroy();
      throw error;
    }
  }
  move(direction) { this.active?.move?.(direction); }
  moveTo(target) { return this.active?.moveTo?.(target) || false; }
  enterProperty(property) { return this.active?.enterProperty?.(property) || false; }
  leaveProperty() { return this.active?.leaveProperty?.() || false; }
  interact() { this.active?.interact?.(); }
  previewStructure(kind, plotId, rotation = 0) {
    return this.active?.previewStructure?.(kind, plotId, rotation) || false;
  }
  clearPreview() { this.active?.clearPreview?.(); }
  placeStructure(object) { this.active?.placeStructure?.(object); }
  setProfile(profile) { this.active?.setProfile?.(profile); }
  pause() { this.active?.pause?.(); }
  resume() { this.active?.resume?.(); }
  diagnostics() { return this.active?.diagnostics?.() || null; }
  async destroy() {
    await this.active?.destroy?.();
    this.active = null;
    this.assets.dispose();
  }
}
