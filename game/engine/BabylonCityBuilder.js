import { FOUNDERS_DISTRICT } from "../core/CityWorld.js";

const palette = {
  ground: "#769b64",
  plot: "#9db77c",
  road: "#394554",
  sidewalk: "#c9c5b8",
  civic: "#d8c99a",
  home: "#d9b58b",
  school: "#ecd69c",
  library: "#b6cbb0",
  park: "#7aaa69",
  animal: "#b6d2a0",
  shop: "#e7c17f",
  trophy: "#c8b6d9",
  mission: "#b6c5dc",
  roof: "#8b6654",
  door: "#59483d",
  window: "#93c9d6",
  construction: "#c99364",
};

export class BabylonCityBuilder {
  constructor(engine, scene, game, bus) {
    this.B = globalThis.BABYLON;
    this.engine = engine;
    this.scene = scene;
    this.game = game;
    this.bus = bus;
    this.materials = new Map();
    this.objects = new Map();
    this.subscriptions = [];
  }

  initialize() {
    const B = this.B;
    this.ground = B.MeshBuilder.CreateGround("district-ground", { width: 240, height: 184 }, this.scene);
    this.ground.position.y = -.18;
    this.ground.material = this.#material("ground");
    for (const [name, width, depth, x, z] of [
      ["west", .6, 184, -120, 0], ["east", .6, 184, 120, 0],
      ["north", 240, .6, 0, -92], ["south", 240, .6, 0, 92],
    ]) {
      const boundary = B.MeshBuilder.CreateBox(`district-boundary-${name}`, { width, height: .7, depth }, this.scene);
      boundary.position.set(x, .2, z);
      boundary.material = this.#material("road");
      boundary.isPickable = false;
    }
    for (const road of FOUNDERS_DISTRICT.roads) {
      const width = road.width;
      const length = road.axis === "z" ? 184 : 240;
      const mesh = B.MeshBuilder.CreateGround(`road-${road.id}`, {
        width: road.axis === "z" ? width : length,
        height: road.axis === "z" ? length : width,
      }, this.scene);
      mesh.position.y = -.08;
      mesh.position[road.axis === "z" ? "x" : "z"] = road.coordinate;
      mesh.material = this.#material("road");
      const sidewalk = B.MeshBuilder.CreateGround(`sidewalk-${road.id}`, {
        width: road.axis === "z" ? width + 2 : length,
        height: road.axis === "z" ? length : width + 2,
      }, this.scene);
      sidewalk.position.y = -.12;
      sidewalk.position[road.axis === "z" ? "x" : "z"] = road.coordinate;
      sidewalk.material = this.#material("sidewalk");
      mesh.position.y = -.1;
    }
    for (const plot of FOUNDERS_DISTRICT.plots) {
      const mesh = B.MeshBuilder.CreateBox(`plot-${plot.id}`, {
        width: plot.width, height: .12, depth: plot.depth,
      }, this.scene);
      mesh.position.set(plot.x, -.03, plot.z);
      mesh.material = this.#material("plot");
      mesh.metadata = { kind: "plot", id: plot.id, titleFa: `قطعه ${plot.id}` };
      mesh.isPickable = true;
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
      this.bus.on("constructionStarted", object => this.placeStructure(object)),
      this.bus.on("constructionPlaced", object => this.placeStructure(object)),
      this.bus.on("constructionUpgraded", object => this.placeStructure(object)),
      this.bus.on("constructionRemoved", object => this.removeObject(object.id)),
      this.bus.on("propertyOwned", property => this.placeProperty(property)),
      this.bus.on("propertyUpgraded", property => this.placeProperty(property)),
      this.bus.on("furniturePlaced", event => {
        const property = this.game.state.properties.find(item => item.id === event.propertyId);
        const placed = property && Object.values(property.furniture).find(item => item.furnitureId === event.furnitureId && item.position === event.position);
        if (placed) this.placeFurniture(event.propertyId, placed);
      }),
      this.bus.on("vehicleOwned", vehicle => this.placeVehicle(vehicle)),
      this.bus.on("vehicleMoved", vehicle => this.moveVehicle(vehicle)),
      this.bus.on("animalAdopted", animal => this.placePet(animal)),
      this.bus.on("animalMoved", animal => this.movePet(animal)),
      this.bus.on("playerAppearanceChanged", () => this.#updatePlayerAppearance()),
    );
    this.#updatePlayerAppearance();
    this.pickObserver = this.scene.onPointerObservable.add(info => {
      if (info.type !== B.PointerEventTypes.POINTERPICK || !info.pickInfo?.hit) return;
      const data = info.pickInfo.pickedMesh?.metadata;
      if (data) this.bus.emit("worldObjectSelected", data);
    });
    for (const structure of this.game.state.construction) this.placeStructure(structure);
  }

  #material(key) {
    if (!this.materials.has(key)) {
      const material = new this.B.StandardMaterial(`city-${key}`, this.scene);
      material.diffuseColor = this.B.Color3.FromHexString(palette[key] || palette.construction);
      material.specularColor = new this.B.Color3(.08, .08, .08);
      this.materials.set(key, material);
    }
    return this.materials.get(key);
  }

  #box(parent, name, width, height, depth, x, y, z, color) {
    const mesh = this.B.MeshBuilder.CreateBox(name, { width, height, depth }, this.scene);
    mesh.parent = parent;
    mesh.position.set(x, y, z);
    mesh.material = this.#material(color);
    mesh.isPickable = true;
    mesh.metadata = parent.metadata;
    return mesh;
  }

  #createLandmark(landmark) {
    const B = this.B;
    const root = new B.TransformNode(`building_${landmark.id}`, this.scene);
    root.position.set(landmark.x, 0, landmark.z);
    root.metadata = { kind: "landmark", id: landmark.id, titleFa: landmark.titleFa, action: landmark.action };
    const height = (landmark.kind === "civic" ? 8 : 6) + Math.max(0, (landmark.level || 1) - 1) * 1.5;
    this.#box(root, `${landmark.id}-floor`, 12, .3, 12, 0, .05, 0, "sidewalk");
    this.#box(root, `${landmark.id}-wall-left`, .7, height, 12, -5.65, height / 2, 0, landmark.kind);
    this.#box(root, `${landmark.id}-wall-right`, .7, height, 12, 5.65, height / 2, 0, landmark.kind);
    this.#box(root, `${landmark.id}-wall-back`, 12, height, .7, 0, height / 2, 5.65, landmark.kind);
    this.#box(root, `${landmark.id}-wall-front-left`, 4.5, height, .7, -3.75, height / 2, -5.65, landmark.kind);
    this.#box(root, `${landmark.id}-wall-front-right`, 4.5, height, .7, 3.75, height / 2, -5.65, landmark.kind);
    this.#box(root, `${landmark.id}-roof`, 13, 1, 13, 0, height + .5, 0, "roof");
    this.#box(root, `${landmark.id}-door`, 1.8, 3, .35, 0, 1.5, -6.15, "door");
    for (const x of [-4, 4]) {
      this.#box(root, `${landmark.id}-window-${x}`, 1.8, 1.5, .25, x, 4.5, -6.15, "window");
    }
    this.objects.set(landmark.id, root);
  }

  #addTrees() {
    const B = this.B;
    const positions = [
      [-104, -74], [-104, 74], [104, -74], [104, 74],
      [-102, 0], [102, 0], [0, -82], [0, 82],
    ];
    positions.forEach(([x, z], index) => {
      const trunk = B.MeshBuilder.CreateCylinder(`tree-trunk-${index}`, { height: 3, diameter: .7, tessellation: 6 }, this.scene);
      trunk.material = this.#material("door");
      trunk.position.set(x, 1.5, z);
      const crown = B.MeshBuilder.CreateSphere(`tree-crown-${index}`, { diameter: 3.2, segments: 5 }, this.scene);
      crown.material = this.#material("park");
      crown.position.set(x, 4, z);
    });
  }

  #createPlayer(position) {
    this.player = new this.B.TransformNode("player-avatar", this.scene);
    this.player.position.set(position.x, 0, position.z);
    this.player.metadata = { kind: "player", titleFa: "بازیکن" };
    this.playerBody = this.#box(this.player, "player-body", .8, 1.1, .5, 0, 1, 0, "window");
    this.playerHead = this.B.MeshBuilder.CreateSphere("player-head", { diameter: .55, segments: 8 }, this.scene);
    this.playerHead.parent = this.player;
    this.playerHead.position.set(0, 1.85, 0);
    this.playerHead.material = this.#material("civic");
    this.playerHead.isPickable = false;
  }

  #updatePlayerAppearance() {
    const appearance = this.game.state.character;
    const color = appearance?.topColor || "#4a83c3";
    if (!appearance) return;
    if (!this.materials.has("playerTop")) {
      const material = new this.B.StandardMaterial("player-top", this.scene);
      this.materials.set("playerTop", material);
    }
    this.materials.get("playerTop").diffuseColor = this.B.Color3.FromHexString(color);
    this.playerBody.material = this.materials.get("playerTop");
  }

  setPlayerPosition(position) {
    this.player?.position.set(position.x, 0, position.z);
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
    const item = this.B.MeshBuilder.CreateBox(`furniture-${propertyId}-${this.objects.size}`, { width: 1.2, height: .8, depth: .8 }, this.scene);
    item.parent = root;
    item.position.set(placed.position.x, Math.max(.4, placed.position.y), placed.position.z);
    item.material = this.#material("shop");
  }

  placeVehicle(vehicle) {
    const previous = this.objects.get(vehicle.id);
    previous?.dispose(false, false);
    const root = new this.B.TransformNode(`vehicle_${vehicle.id}`, this.scene);
    root.position.set(vehicle.position?.x || 0, .5, vehicle.position?.z || 0);
    root.rotation.y = vehicle.heading || 0;
    root.metadata = { kind: "vehicle", id: vehicle.id, titleFa: vehicle.type };
    this.#box(root, `${vehicle.id}-body`, 3, .8, 1.5, 0, 0, 0, "mission");
    this.#box(root, `${vehicle.id}-cabin`, 1.4, .8, 1.2, 0, .8, 0, "window");
    this.objects.set(vehicle.id, root);
  }

  moveVehicle(vehicle) {
    const root = this.objects.get(vehicle.id);
    if (!root) return;
    root.position.set(vehicle.position.x, .5, vehicle.position.z);
    root.rotation.y = vehicle.heading;
  }

  placePet(animal) {
    this.removeObject(animal.id);
    const root = new this.B.TransformNode(`pet_${animal.id}`, this.scene);
    root.position.set(animal.position.x, 0, animal.position.z);
    root.metadata = { kind: "pet", id: animal.id, titleFa: animal.type };
    const body = this.B.MeshBuilder.CreateSphere(`${animal.id}-body`, { diameter: 1.2, segments: 8 }, this.scene);
    body.parent = root;
    body.position.y = .65;
    body.material = this.#material("animal");
    const head = this.B.MeshBuilder.CreateSphere(`${animal.id}-head`, { diameter: .7, segments: 8 }, this.scene);
    head.parent = root;
    head.position.set(0, 1, -.55);
    head.material = this.#material(animal.type === "cat" ? "shop" : "civic");
    body.metadata = root.metadata;
    head.metadata = root.metadata;
    this.objects.set(animal.id, root);
  }

  movePet(animal) {
    const root = this.objects.get(animal.id);
    if (root) root.position.set(animal.position.x, Math.sin(Date.now() / 500) * .05, animal.position.z);
  }

  removeObject(id) {
    this.objects.get(id)?.dispose(false, false);
    this.objects.delete(id);
  }

  placeStructure(structure) {
    this.removeObject(structure.id);
    const root = new this.B.TransformNode(`construction_${structure.id}`, this.scene);
    root.position.set(structure.position.x, 0, structure.position.z);
    root.rotation.y = structure.rotation || 0;
    root.metadata = { kind: "construction", id: structure.id, titleFa: structure.kind };
    if (structure.status === "building") {
      for (const [x, z] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) {
        this.#box(root, `${structure.id}-frame-${x}-${z}`, .35, 4, .35, x, 2, z, "construction");
      }
    } else {
      this.#box(root, `${structure.id}-walls`, 8, 4 + structure.level, 8, 0, 2, 0, "construction");
      this.#box(root, `${structure.id}-roof`, 9, .6, 9, 0, 4.3 + structure.level, 0, "roof");
    }
    this.objects.set(structure.id, root);
  }

  previewStructure(kind, plotId, rotation = 0) {
    this.clearPreview();
    const plot = FOUNDERS_DISTRICT.plots.find(candidate => candidate.id === plotId);
    if (!plot) return false;
    this.preview = this.B.MeshBuilder.CreateBox("construction-preview", { width: 8, height: 5, depth: 8 }, this.scene);
    this.preview.position.set(plot.x, 2.5, plot.z);
    this.preview.rotation.y = rotation;
    this.previewMaterial = new this.B.StandardMaterial("construction-preview-material", this.scene);
    this.previewMaterial.diffuseColor = this.B.Color3.FromHexString(palette.construction);
    this.previewMaterial.alpha = .5;
    this.preview.material = this.previewMaterial;
    this.preview.isPickable = false;
    return true;
  }

  clearPreview() {
    this.preview?.dispose();
    this.preview = null;
    this.previewMaterial?.dispose();
    this.previewMaterial = null;
  }

  moveTo(target) {
    if (!this.scene.activeCamera || !target) return false;
    const camera = this.scene.activeCamera;
    const point = new this.B.Vector3(target.x, 0, target.z);
    camera.setTarget(point);
    this.game.state.worldPosition = { x: target.x, y: 1.7, z: target.z };
    this.setPlayerPosition(target);
    return true;
  }

  enterProperty(property) {
    const plot = FOUNDERS_DISTRICT.plots.find(candidate => candidate.id === property.plotId);
    if (!plot || !this.scene.activeCamera) return false;
    if (this.camera instanceof this.B.ArcRotateCamera) {
      this.outsideCamera = { radius: this.camera.radius, beta: this.camera.beta };
      this.camera.radius = 6.5;
      this.camera.beta = 1.45;
      this.camera.setTarget(new this.B.Vector3(plot.x, 1.5, plot.z - 1));
    }
    return true;
  }

  leaveProperty() {
    if (this.camera instanceof this.B.ArcRotateCamera && this.outsideCamera) {
      this.camera.radius = this.outsideCamera.radius;
      this.camera.beta = this.outsideCamera.beta;
      this.outsideCamera = null;
    }
    return true;
  }

  cleanup() {
    this.clearPreview();
    if (this.pickObserver) this.scene.onPointerObservable.remove(this.pickObserver);
    this.subscriptions.forEach(unsubscribe => unsubscribe());
    this.materials.forEach(material => material.dispose());
    this.materials.clear();
    this.objects.clear();
  }
}
