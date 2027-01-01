import { FOUNDERS_DISTRICT } from "./CityWorld.js";

export class CitySystem {
  constructor(state, bus) {
    this.state = state;
    this.bus = bus;
  }

  plots() {
    const occupied = new Set([
      ...FOUNDERS_DISTRICT.landmarks.map(location => location.plotId),
      ...this.state.properties.map(property => property.plotId).filter(Boolean),
      ...this.state.construction.map(object => object.plotId).filter(Boolean),
    ]);
    return FOUNDERS_DISTRICT.plots.map(plot => ({ ...plot, occupied: occupied.has(plot.id) }));
  }

  location(id) {
    return FOUNDERS_DISTRICT.landmarks.find(location => location.id === id) || null;
  }
  locations() { return FOUNDERS_DISTRICT.landmarks; }
  plot(id) { return FOUNDERS_DISTRICT.plots.find(candidate => candidate.id === id) || null; }

  visit(id) {
    const location = this.location(id);
    if (!location) return { ok: false, reason: "location-not-found" };
    const firstVisit = !this.state.discoveredLandmarks.includes(id);
    if (firstVisit) this.state.discoveredLandmarks.push(id);
    this.state.activeLocationId = id;
    this.state.worldPosition = { ...location.entrance, y: 1.7 };
    this.bus.emit("locationVisited", { location, firstVisit });
    return { ok: true, location, firstVisit };
  }

  isBlocked(x, z) {
    for (const location of FOUNDERS_DISTRICT.landmarks) {
      if (Math.hypot(x - location.x, z - location.z) < 8) return true;
    }
    return this.state.construction.some(object =>
      Math.hypot(x - object.position.x, z - object.position.z) < 6,
    );
  }
}
