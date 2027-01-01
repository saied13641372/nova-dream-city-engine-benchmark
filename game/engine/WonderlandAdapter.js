export class WonderlandAdapter {
  constructor(canvas, game) { this.canvas=canvas; this.game=game; }
  async start() {
    throw new Error("Wonderland Engine هنوز قابل اجرا نیست: پروژهٔ آماده نیازمند بسته‌ خروجی رسمی Editor است.");
  }
  async destroy() {}
}
