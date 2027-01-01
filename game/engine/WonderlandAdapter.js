import { EngineAdapter } from "./EngineAdapter.js";

export class WonderlandAdapter extends EngineAdapter {
  constructor(canvas, game, assets, onProgress) {
    super({ id: "wonderland", canvas, game, assets, onProgress });
  }

  async initializeScene() {
    throw new Error("Wonderland Engine 1.6.1 needs an official Editor-exported runtime bundle; none is present in this repository.");
  }

  setCamera() { return false; }
  interact(target = "founders") {
    return { ok: false, target, renderer: false, reason: "runtime-unavailable" };
  }
  setProfile() { return false; }
}
