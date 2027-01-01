import { FOUNDERS_DISTRICT } from "../core/CityWorld.js";

const palette = {
  ground: [0.46, 0.60, 0.39],
  plot: [0.62, 0.72, 0.49],
  road: [0.22, 0.27, 0.33],
  sidewalk: [0.79, 0.77, 0.70],
  civic: [0.85, 0.79, 0.60],
  home: [0.85, 0.70, 0.54],
  school: [0.92, 0.84, 0.61],
  library: [0.71, 0.80, 0.69],
  park: [0.48, 0.67, 0.41],
  animal: [0.71, 0.82, 0.61],
  shop: [0.91, 0.76, 0.49],
  trophy: [0.78, 0.71, 0.85],
  mission: [0.69, 0.76, 0.86],
  roof: [0.55, 0.40, 0.33],
  door: [0.35, 0.28, 0.24],
  window: [0.48, 0.72, 0.78],
  construction: [0.78, 0.57, 0.39],
};

export class PlayCanvasCityBuilder {
  constructor(app, P, game) {
    this.app = app;
    this.P = P;
    this.game = game;
    this.canvas = app.graphicsDevice.canvas;
    this.materials = new Map();
    this.objects = new Map();
    this.subscriptions = [];
  }

  initialize() {
    this.plots = [];
    this.ground = this.#box("district-ground", 240, .3, 184, 0, -.18, 0, "ground");
    for (const [name, width, depth, x, z] of [
      ["west", .6, 184, -120, 0], ["east", .6, 184, 120, 0],
      ["north", 240, .6, 0, -92], ["south", 240, .6, 0, 92],
    ]) this.#box(`district-boundary-${name}`, width, .7, depth, x, -.15, z, "road");
    for (const road of FOUNDERS_DISTRICT.roads) {
      const width = road.width;
      const length = road.axis === "z" ? 184 : 240;
      const mesh = this.#box(`road-${road.id}`,
        road.axis === "z" ? width : length, .12,
        road.axis === "z" ? length : width,
        road.axis === "z" ? road.coordinate : 0, -.08,
        road.axis === "z" ? 0 : road.coordinate, "road");
      this.#box(`sidewalk-${road.id}`,
        road.axis === "z" ? width + 2 : length, .08,
        road.axis === "z" ? length : width + 2,
        road.axis === "z" ? road.coordinate : 0, -.13,
        road.axis === "z" ? 0 : road.coordinate, "sidewalk");
      mesh.tags.add("city-road");
    }
    for (const plot of FOUNDERS_DISTRICT.plots) {
      const mesh = this.#box(`plot-${plot.id}`, plot.width, .12, plot.depth, plot.x, -.03, plot.z, "plot");
      mesh.__novaMetadata = { kind: "plot", id: plot.id, titleFa: `قطعه ${plot.id}` };
      this.plots.push(mesh);
    }
    for (const landmark of FOUNDERS_DISTRICT.landmarks) this.#createLandmark(landmark);
    this.#addTrees();
    for (const property of this.game.state.properties) {
      if (property.isStarter) this.objects.set(property.id, this.objects.get("starter-home"));
      else this.placeProperty(property);
      for (const placed of Object.values(property.furniture)) this.placeFurniture(property.id, placed);
    }
    this.#createPlayer(this.game.state.worldPosition);
    for (const vehicle of this.game.state.vehicles) this.placeVehicle(vehicle);
    for (const animal of this.game.state.animals) this.placePet(animal);
    this.subscriptions.push(
      this.game.bus.on("constructionStarted", object => this.placeStructure(object)),
      this.game.bus.on("constructionPlaced", object => this.placeStructure(object)),
      this.game.bus.on("constructionUpgraded", object => this.placeStructure(object)),
      this.game.bus.on("constructionRemoved", object => this.removeObject(object.id)),
      this.game.bus.on("propertyOwned", property => this.placeProperty(property)),
      this.game.bus.on("propertyUpgraded", property => this.placeProperty(property)),
      this.game.bus.on("furniturePlaced", event => {
        const property = this.game.state.properties.find(item => item.id === event.propertyId);
        const placed = property && Object.values(property.furniture).find(item => item.furnitureId === event.furnitureId && item.position === event.position);
        if (placed) this.placeFurniture(event.propertyId, placed);
      }),
      this.game.bus.on("vehicleOwned", vehicle => this.placeVehicle(vehicle)),
      this.game.bus.on("vehicleMoved", vehicle => this.moveVehicle(vehicle)),
      this.game.bus.on("animalAdopted", animal => this.placePet(animal)),
      this.game.bus.on("animalMoved", animal => this.movePet(animal)),
      this.game.bus.on("playerAppearanceChanged", () => this.#updatePlayerAppearance()),
    );
    this.canvasPointerDown = event => { this.pickStart = { x: event.clientX, y: event.clientY }; };
    this.canvasPointerUp = event => {
      if (!this.pickStart || Math.hypot(event.clientX - this.pickStart.x, event.clientY - this.pickStart.y) > 10) return;
      const rect = this.app.graphicsDevice.canvas.getBoundingClientRect();
      const screenX = (event.clientX - rect.left) * this.app.graphicsDevice.width / rect.width;
      const screenY = (event.clientY - rect.top) * this.app.graphicsDevice.height / rect.height;
      const candidates = [
        ...this.plots.map(entity => ({ entity, metadata: entity.__novaMetadata })),
        ...[...new Set(this.objects.values())].map(entity => ({ entity, metadata: entity.__novaMetadata })),
      ];
      let selected = null;
      let nearest = 34;
      for (const candidate of candidates) {
        if (!candidate.metadata || candidate.entity.destroyed) continue;
        const projected = this.camera.camera.worldToScreen(candidate.entity.getPosition());
        const distance = Math.hypot(projected.x - screenX, projected.y - screenY);
        if (projected.z >= 0 && distance < nearest) {
          nearest = distance;
          selected = candidate.metadata;
        }
      }
      if (selected) this.game.bus.emit("worldObjectSelected", selected);
    };
    this.app.graphicsDevice.canvas.addEventListener("pointerdown", this.canvasPointerDown);
    this.app.graphicsDevice.canvas.addEventListener("pointerup", this.canvasPointerUp);
    this.#updatePlayerAppearance();
    for (const structure of this.game.state.construction) this.placeStructure(structure);
  }

  #material(key) {
    if (!this.materials.has(key)) {
      const material = new this.P.StandardMaterial(`city-${key}`);
      material.diffuse = new this.P.Color(...(palette[key] || palette.construction));
      material.specular = new this.P.Color(.08, .08, .08);
      material.update();
      this.materials.set(key, material);
    }
    return this.materials.get(key);
  }

  #box(name, width, height, depth, x, y, z, color, parent = this.app.root) {
    const entity = new this.P.Entity(name);
    entity.addComponent("render", { type: "box", material: this.#material(color) });
    entity.setLocalScale(width, height, depth);
    parent.addChild(entity);
    entity.setLocalPosition(x, y + height / 2, z);
    return entity;
  }

  #createLandmark(landmark) {
    const root = new this.P.Entity(`building_${landmark.id}`);
    root.setPosition(landmark.x, 0, landmark.z);
    root.__novaMetadata = { kind: "landmark", id: landmark.id, titleFa: landmark.titleFa, action: landmark.action };
    this.app.root.addChild(root);
    const wallHeight = (landmark.kind === "civic" ? 8 : 6) + Math.max(0, (landmark.level || 1) - 1) * 1.5;
    this.#box(`${landmark.id}-floor`, 12, .3, 12, 0, -.1, 0, "sidewalk", root);
    this.#box(`${landmark.id}-wall-left`, .7, wallHeight, 12, -5.65, 0, 0, landmark.kind, root);
    this.#box(`${landmark.id}-wall-right`, .7, wallHeight, 12, 5.65, 0, 0, landmark.kind, root);
    this.#box(`${landmark.id}-wall-back`, 12, wallHeight, .7, 0, 0, 5.65, landmark.kind, root);
    this.#box(`${landmark.id}-wall-front-left`, 4.5, wallHeight, .7, -3.75, 0, -5.65, landmark.kind, root);
    this.#box(`${landmark.id}-wall-front-right`, 4.5, wallHeight, .7, 3.75, 0, -5.65, landmark.kind, root);
    this.#box(`${landmark.id}-roof`, 13, 1, 13, 0, wallHeight, 0, "roof", root);
    this.#box(`${landmark.id}-door`, 1.8, 3, .35, 0, 0, -6.15, "door", root);
    for (const x of [-4, 4]) this.#box(`${landmark.id}-window-${x}`, 1.8, 1.5, .25, x, 3.75, -6.15, "window", root);
    this.objects.set(landmark.id, root);
  }

  #addTrees() {
    const positions = [
      [-104, -74], [-104, 74], [104, -74], [104, 74],
      [-102, 0], [102, 0], [0, -82], [0, 82],
    ];
    positions.forEach(([x, z], index) => {
      this.#box(`tree-trunk-${index}`, .7, 3, .7, x, 0, z, "door");
      const crown = new this.P.Entity(`tree-crown-${index}`);
      crown.addComponent("render", { type: "sphere", material: this.#material("park") });
      crown.setLocalScale(6.4, 6.4, 6.4);
      crown.setPosition(x, 4, z);
      this.app.root.addChild(crown);
    });
  }

  #createPlayer(position) {
    this.player = new this.P.Entity("player-avatar");
    this.player.__novaMetadata = { kind: "player", titleFa: "بازیکن" };
    this.player.setPosition(position.x, 0, position.z);
    this.app.root.addChild(this.player);
    this.playerBody = this.#box("player-body", .8, 1.1, .5, 0, 1, 0, "window", this.player);
    this.#box("player-head", .55, .55, .55, 0, 1.85, 0, "civic", this.player);
  }

  #updatePlayerAppearance() {
    if (!this.playerBody || !this.game.state.character) return;
    const material = this.materials.get("playerTop");
    material?.destroy();
    const top = new this.P.StandardMaterial("player-top");
    top.diffuse = new this.P.Color(...this.#hexColor(this.game.state.character.topColor || "#4a83c3"));
    top.update();
    this.materials.set("playerTop", top);
    this.playerBody.render.material = top;
  }

  #hexColor(hex) {
    const value = hex.replace("#", "");
    return [0, 2, 4].map(index => parseInt(value.slice(index, index + 2), 16) / 255);
  }

  setPlayerPosition(position) {
    this.player?.setPosition(position.x, 0, position.z);
  }

  placeProperty(property) {
    const plot = FOUNDERS_DISTRICT.plots.find(candidate => candidate.id === property.plotId);
    if (!plot) return;
    if (property.isStarter) {
      this.removeObject("starter-home");
      this.objects.delete(property.id);
      this.#createLandmark({
        id: "starter-home", titleFa: "خانهٔ شخصی", x: plot.x, z: plot.z,
        kind: "home", level: property.level,
      });
      this.objects.set(property.id, this.objects.get("starter-home"));
      return;
    }
    this.removeObject(property.id);
    this.#createLandmark({
      id: property.id, titleFa: property.type, x: plot.x, z: plot.z,
      kind: property.type === "townhouse" ? "civic" : "home", level: property.level,
    });
  }

  placeFurniture(propertyId, placed) {
    const root = this.objects.get(propertyId);
    if (!root) return;
    this.#box(`furniture-${propertyId}-${this.objects.size}`, 1.2, .8, .8,
      placed.position.x, placed.position.y, placed.position.z, "shop", root);
  }

  placeVehicle(vehicle) {
    this.removeObject(vehicle.id);
    const root = new this.P.Entity(`vehicle_${vehicle.id}`);
    root.setPosition(vehicle.position?.x || 0, .5, vehicle.position?.z || 0);
    root.setEulerAngles(0, (vehicle.heading || 0) * 180 / Math.PI, 0);
    root.__novaMetadata = { kind: "vehicle", id: vehicle.id, titleFa: vehicle.type };
    this.app.root.addChild(root);
    this.#box(`${vehicle.id}-body`, 3, .8, 1.5, 0, 0, 0, "mission", root);
    this.#box(`${vehicle.id}-cabin`, 1.4, .8, 1.2, 0, .8, 0, "window", root);
    this.objects.set(vehicle.id, root);
  }

  moveVehicle(vehicle) {
    const root = this.objects.get(vehicle.id);
    if (!root) return;
    root.setPosition(vehicle.position.x, .5, vehicle.position.z);
    root.setEulerAngles(0, vehicle.heading * 180 / Math.PI, 0);
  }

  placePet(animal) {
    this.removeObject(animal.id);
    const root = new this.P.Entity(`pet_${animal.id}`);
    root.setPosition(animal.position.x, 0, animal.position.z);
    root.__novaMetadata = { kind: "pet", id: animal.id, titleFa: animal.type };
    this.app.root.addChild(root);
    this.#box(`${animal.id}-body`, 1.2, 1.2, 1.2, 0, 0, 0, "animal", root);
    const head = new this.P.Entity(`${animal.id}-head`);
    head.addComponent("render", { type: "sphere", material: this.#material(animal.type === "cat" ? "shop" : "civic") });
    head.setLocalScale(.7, .7, .7);
    head.setLocalPosition(0, .8, -.55);
    root.addChild(head);
    this.objects.set(animal.id, root);
  }

  movePet(animal) {
    const root = this.objects.get(animal.id);
    if (root) root.setPosition(animal.position.x, Math.sin(Date.now() / 500) * .05, animal.position.z);
  }

  removeObject(id) {
    this.objects.get(id)?.destroy();
    this.objects.delete(id);
  }

  placeStructure(structure) {
    this.removeObject(structure.id);
    const root = new this.P.Entity(`construction_${structure.id}`);
    root.setPosition(structure.position.x, 0, structure.position.z);
    root.setEulerAngles(0, (structure.rotation || 0) * 180 / Math.PI, 0);
    root.__novaMetadata = { kind: "construction", id: structure.id, titleFa: structure.kind };
    this.app.root.addChild(root);
    if (structure.status === "building") {
      for (const [x, z] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) {
        this.#box(`${structure.id}-frame-${x}-${z}`, .35, 4, .35, x, 0, z, "construction", root);
      }
    } else {
      this.#box(`${structure.id}-walls`, 8, 4 + structure.level, 8, 0, 0, 0, "construction", root);
      this.#box(`${structure.id}-roof`, 9, .6, 9, 0, 4.3 + structure.level, 0, "roof", root);
    }
    this.objects.set(structure.id, root);
  }

  previewStructure(_kind, plotId, rotation = 0) {
    this.clearPreview();
    const plot = FOUNDERS_DISTRICT.plots.find(candidate => candidate.id === plotId);
    if (!plot) return false;
    this.preview = new this.P.Entity("construction-preview");
    const material = this.#material("construction").clone();
    material.blendType = this.P.BLEND_NORMAL;
    material.opacity = .45;
    material.update();
    this.preview.addComponent("render", { type: "box", material });
    this.preview.setLocalScale(8, 5, 8);
    this.preview.setPosition(plot.x, 2.5, plot.z);
    this.preview.setEulerAngles(0, rotation * 180 / Math.PI, 0);
    this.preview.render.opacity = .5;
    this.app.root.addChild(this.preview);
    return true;
  }

  clearPreview() {
    const material = this.preview?.render?.material;
    this.preview?.destroy();
    this.preview = null;
    material?.destroy();
  }

  #updateCameraOrbit() {
    const sinBeta = Math.sin(this.orbitBeta);
    this.camera.setPosition(
      this.orbitTarget.x + this.orbitRadius * sinBeta * Math.sin(this.orbitAlpha),
      this.orbitTarget.y + this.orbitRadius * Math.cos(this.orbitBeta),
      this.orbitTarget.z + this.orbitRadius * sinBeta * Math.cos(this.orbitAlpha),
    );
    this.camera.lookAt(this.orbitTarget);
  }

  moveTo(target) {
    if (!this.camera || !target) return false;
    const oldPosition = this.camera.getPosition();
    const offset = oldPosition.clone().sub(this.orbitTarget);
    this.orbitTarget.set(target.x, 0, target.z);
    this.camera.setPosition(this.orbitTarget.clone().add(offset));
    this.camera.lookAt(this.orbitTarget);
    this.game.state.worldPosition = { x: target.x, y: 1.7, z: target.z };
    this.setPlayerPosition(target);
    return true;
  }

  enterProperty(property) {
    const plot = FOUNDERS_DISTRICT.plots.find(candidate => candidate.id === property.plotId);
    if (!plot || !this.camera) return false;
    this.outsideOrbit = { radius: this.orbitRadius, beta: this.orbitBeta };
    this.orbitRadius = 6.5;
    this.orbitBeta = 1.45;
    this.orbitTarget.set(plot.x, 1.5, plot.z - 1);
    this.#updateCameraOrbit();
    return true;
  }

  leaveProperty() {
    if (this.outsideOrbit) {
      this.orbitRadius = this.outsideOrbit.radius;
      this.orbitBeta = this.outsideOrbit.beta;
      this.outsideOrbit = null;
    }
    this.orbitTarget.set(this.game.state.worldPosition.x, 0, this.game.state.worldPosition.z);
    this.#updateCameraOrbit();
    return true;
  }

  cleanup() {
    this.clearPreview();
    this.subscriptions.forEach(unsubscribe => unsubscribe());
    this.app.graphicsDevice.canvas.removeEventListener("pointerdown", this.canvasPointerDown);
    this.app.graphicsDevice.canvas.removeEventListener("pointerup", this.canvasPointerUp);
    for (const object of new Set(this.objects.values())) object.destroy();
    this.objects.clear();
    this.materials.forEach(material => material.destroy());
    this.materials.clear();
  }
}
