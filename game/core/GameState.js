import { EventBus } from "./EventBus.js";
import { SaveSystem } from "./SaveSystem.js";
import { InventorySystem, EconomySystem, ConstructionSystem } from "./Systems.js";
import { PropertySystem, VehicleSystem, AnimalSystem, DistrictSystem } from "./WorldSystems.js";
import { MissionSystem } from "./MissionSystem.js";
import { GraphicsSystem, AdaptiveGraphicsManager } from "./GraphicsSystem.js";
import { ErrorRecovery } from "./ErrorRecovery.js";
import { CitySystem } from "./CitySystem.js";
import { ProgressionSystem } from "./ProgressionSystem.js";
import { CharacterSystem } from "./CharacterSystem.js";

export class GameState {
  constructor(options = {}) {
    this.bus = new EventBus();
    this.errors = new ErrorRecovery(this.bus);
    const storage = options.storage;
    this.saveSystem = new SaveSystem(storage);
    this.state = this.saveSystem.load();
    this.city = new CitySystem(this.state, this.bus);
    this.inventory = new InventorySystem(this.state, this.bus);
    this.economy = new EconomySystem(this.state, this.inventory, this.bus);
    this.construction = new ConstructionSystem(this.state, this.inventory, this.bus, this.city);
    this.properties = new PropertySystem(this.state, this.economy, this.bus);
    this.vehicles = new VehicleSystem(this.state, this.economy, this.bus, this.city);
    this.animals = new AnimalSystem(this.state, this.economy, this.bus, this.city);
    this.districts = new DistrictSystem(this.state, this.bus);
    this.progression = new ProgressionSystem(this.state, this.economy, this.inventory, this.bus);
    this.character = new CharacterSystem(this.state, this.bus);
    this.missions = new MissionSystem(this.state, this.economy, this.inventory, this.bus);
    this.graphics = new GraphicsSystem(this.state, this.bus);
    this.adaptiveGraphics = new AdaptiveGraphicsManager(this.graphics);
  }
  save() { return this.saveSystem.save(this.state); }
  reset() {
    this.saveSystem.reset();
    this.state = this.saveSystem.createInitialState();
  }
  recordInteraction(type, detail = {}) {
    this.missions.record(type, 1, detail);
  }
}
