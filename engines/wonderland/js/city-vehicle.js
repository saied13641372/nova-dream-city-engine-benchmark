/* NOVA DREAM CITY — RUN-28 — Wonderland Engine reference component (vehicle driver).
 *
 * STATUS: TEMPLATE / REFERENCE CODE — NOT TESTED.
 * Wonderland Editor is a desktop GUI application and could not be operated in the
 * headless benchmark environment (see docs/PHASE3_WONDERLAND_LIMITATION.md).
 * This file implements the same vehicle behaviour spec as engines/babylon and
 * engines/playcanvas (from shared-assets/scene.json) using the Wonderland JS API
 * pattern, to be attached in the editor and verified there.
 */
import { Component, Type } from '@wonderlandengine/api';

export class CityVehicle extends Component {
    static TypeName = 'city-vehicle';
    static Properties = {
        speed: Type.Float,          // m/s — from scene.json vehicle.speed_ms (6.0)
        minX: Type.Float,           // from scene.json vehicle.bounds_x[0] (-45)
        maxX: Type.Float,           // from scene.json vehicle.bounds_x[1] (45)
        wheelRadius: Type.Float,    // 0.36 m (shared GLB geometry)
        wheels: [Type.Object],      // assign the four vehicle_wheel_* objects in editor
    };

    init() {
        this.dir = 1;
        this.x = this.object.getPositionX();
        this.startX = this.x;
    }

    update(dt) {
        this.x += this.dir * this.speed * dt;
        if (this.x > this.maxX) { this.x = this.maxX; this.dir = -1; }
        if (this.x < this.minX) { this.x = this.minX; this.dir = 1; }
        this.object.setPositionLocal([this.x, 0, 0]);
        const spin = ((this.x - this.startX) / this.wheelRadius) * (180 / Math.PI);
        for (const w of this.wheels) {
            if (w) w.rotateLocal(0, 0, spin * dt * 10);
        }
    }
}
