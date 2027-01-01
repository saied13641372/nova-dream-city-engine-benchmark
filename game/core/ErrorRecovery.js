export class ErrorRecovery {
  constructor(bus) { this.bus = bus; this.lastError = null; }
  report(error, context = {}) {
    const normalized = error instanceof Error ? error : new Error(String(error));
    this.lastError = { message: normalized.message, context, at: Date.now() };
    this.bus?.emit("gameError", this.lastError);
    return this.lastError;
  }
  clear() { this.lastError = null; this.bus?.emit("gameErrorCleared"); }
  retry(action) {
    if (typeof action !== "function") throw new TypeError("Retry action must be callable");
    return Promise.resolve().then(action).then(value => {
      this.clear();
      return value;
    }).catch(error => {
      this.report(error, { retry: true });
      throw error;
    });
  }
}
