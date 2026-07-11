export {};

/**
 * ============================================================
 * MODULE 11 — Capstone Projects
 * FILE 3: Smart Home Automation
 * ============================================================
 *
 * THE THEORY:
 *   This project demonstrates: Interfaces (ISwitchable, IDimmable,
 *   ISchedulable), Mixins (Loggable, Serializable — behaviour composed
 *   horizontally without inheritance), Command pattern (encapsulates
 *   actions as objects with execute/undo), Facade pattern
 *   (HomeAutomationFacade hides the complexity of controlling many
 *   devices behind simple, meaningful routine methods).
 *
 * THE PROBLEM:
 *   Smart devices share behaviours (logging, serialisation) that don't
 *   fit neatly into a single class hierarchy. High-level routines
 *   ("morning mode") need to orchestrate many devices — but callers
 *   shouldn't need to know which devices exist. Actions need to be
 *   queued and undone.
 *
 * THE SOLUTION:
 *   Mixins attach cross-cutting behaviour without deep inheritance.
 *   Command objects encapsulate actions so they can be queued, replayed,
 *   and reversed. A Facade exposes clean high-level routines.
 *
 * REAL WORLD ANALOGY:
 *   The Facade is a smart-home app on your phone. You press "Good Night"
 *   — behind the scenes it talks to lights, thermostat, and locks.
 *   You don't need to know which devices exist or what order to call them.
 * ============================================================
 */

// ============================================================
// INTERFACES
// ============================================================

interface ISwitchable {
  turnOn(): void;
  turnOff(): void;
  isOn(): boolean;
}

interface IDimmable {
  setBrightness(level: number): void; // 0–100
  getBrightness(): number;
}

interface ISchedulable {
  schedule(time: string, action: "on" | "off"): void;
}

interface ICommand {
  execute(): void;
  undo(): void;
  describe(): string; // Human-readable label for logging
}

// ============================================================
// MIXINS — Horizontal behaviour composition
// ============================================================
// A mixin is a function that takes a base class and returns a new class
// that extends it with additional behaviour. Because it wraps any base,
// the same mixin can be applied to SmartLight, SmartLock, or anything else.

// Mixin base type — the constructor signature any mixin can accept.
type Constructor<T = object> = new (...args: unknown[]) => T;

// Loggable mixin: adds timestamped logging to any class.
function Loggable<TBase extends Constructor>(Base: TBase) {
  return class extends Base {
    // Every device gets its own log, stored in memory for this demo.
    private log: string[] = [];

    protected logEvent(message: string): void {
      const entry = `[${new Date().toLocaleTimeString()}] ${message}`;
      this.log.push(entry);
      console.log(`💡 ${entry}`);
    }

    getLog(): string[] {
      return [...this.log]; // Return a copy — callers cannot modify the log.
    }
  };
}

// Serializable mixin: adds toJSON() to any class.
function Serializable<TBase extends Constructor>(Base: TBase) {
  return class extends Base {
    toJSON(): string {
      // `this` is the device instance — JSON.stringify picks up all fields.
      return JSON.stringify(this, null, 2);
    }
  };
}

// ============================================================
// DEVICE BASE CLASSES
// ============================================================

// A plain base so all devices share a name.
class BaseDevice {
  constructor(public readonly name: string) {}
}

// SmartLight gets Loggable applied — it will have logEvent() and getLog().
const LoggableDevice = Loggable(BaseDevice);

// ============================================================
// SMART LIGHT
// ============================================================

class SmartLight
  extends LoggableDevice
  implements ISwitchable, IDimmable, ISchedulable
{
  private _isOn: boolean = false;
  private _brightness: number = 100;
  private _schedules: { time: string; action: "on" | "off" }[] = [];

  constructor(name: string) {
    super(name);
  }

  turnOn(): void {
    this._isOn = true;
    this.logEvent(`${this.name} turned ON (brightness: ${this._brightness}%)`);
  }

  turnOff(): void {
    this._isOn = false;
    this.logEvent(`${this.name} turned OFF`);
  }

  isOn(): boolean {
    return this._isOn;
  }

  setBrightness(level: number): void {
    if (level < 0 || level > 100) throw new Error("Brightness must be 0–100.");
    this._brightness = level;
    this.logEvent(`${this.name} brightness set to ${level}%`);
  }

  getBrightness(): number {
    return this._brightness;
  }

  schedule(time: string, action: "on" | "off"): void {
    this._schedules.push({ time, action });
    this.logEvent(`${this.name} scheduled: ${action.toUpperCase()} at ${time}`);
  }
}

// ============================================================
// SMART THERMOSTAT
// ============================================================

class SmartThermostat
  extends LoggableDevice
  implements ISwitchable
{
  private _isOn: boolean = false;
  private _temperature: number = 22; // Celsius

  constructor(name: string) {
    super(name);
  }

  turnOn(): void {
    this._isOn = true;
    this.logEvent(`${this.name} turned ON (temp: ${this._temperature}°C)`);
  }

  turnOff(): void {
    this._isOn = false;
    this.logEvent(`${this.name} turned OFF`);
  }

  isOn(): boolean {
    return this._isOn;
  }

  setTemperature(celsius: number): void {
    this._temperature = celsius;
    this.logEvent(`${this.name} set to ${celsius}°C`);
  }

  getTemperature(): number {
    return this._temperature;
  }
}

// ============================================================
// SMART LOCK — uses Serializable mixin instead of Loggable
// ============================================================

const SerializableDevice = Serializable(BaseDevice);

class SmartLock extends SerializableDevice implements ISwitchable {
  private _isOn: boolean = true; // "on" means locked
  private _pin: string;

  constructor(name: string, pin: string) {
    super(name);
    this._pin = pin;
  }

  turnOn(): void {
    this._isOn = true; // Lock
    console.log(`💡 ${this.name} LOCKED`);
  }

  turnOff(): void {
    this._isOn = false; // Unlock — only via unlock(pin) in normal usage
    console.log(`💡 ${this.name} UNLOCKED`);
  }

  isOn(): boolean {
    return this._isOn;
  }

  lock(pin: string): boolean {
    if (pin !== this._pin) {
      console.log(`❌ ${this.name}: Wrong PIN. Lock failed.`);
      return false;
    }
    this.turnOn();
    return true;
  }

  unlock(pin: string): boolean {
    if (pin !== this._pin) {
      console.log(`❌ ${this.name}: Wrong PIN. Unlock failed.`);
      return false;
    }
    this.turnOff();
    return true;
  }
}

// ============================================================
// COMMAND PATTERN — Actions are objects: execute, undo, describe
// ============================================================

// Each command captures enough state to reverse itself.
// This is the Command pattern: decouple the caller from the action.

class TurnOnCommand implements ICommand {
  private wasOn: boolean = false;

  constructor(private device: ISwitchable) {}

  execute(): void {
    this.wasOn = this.device.isOn(); // Remember previous state for undo
    this.device.turnOn();
  }

  undo(): void {
    // Restore exact prior state — don't assume it was off.
    if (!this.wasOn) this.device.turnOff();
  }

  describe(): string {
    return `TurnOn`;
  }
}

class TurnOffCommand implements ICommand {
  private wasOn: boolean = false;

  constructor(private device: ISwitchable) {}

  execute(): void {
    this.wasOn = this.device.isOn();
    this.device.turnOff();
  }

  undo(): void {
    if (this.wasOn) this.device.turnOn();
  }

  describe(): string {
    return `TurnOff`;
  }
}

class SetBrightnessCommand implements ICommand {
  private previousBrightness: number = 100;

  constructor(private light: SmartLight, private targetBrightness: number) {}

  execute(): void {
    this.previousBrightness = this.light.getBrightness();
    this.light.setBrightness(this.targetBrightness);
  }

  undo(): void {
    this.light.setBrightness(this.previousBrightness);
  }

  describe(): string {
    return `SetBrightness(${this.targetBrightness}%)`;
  }
}

// CommandQueue: collects commands and runs them in order.
// Supports undoing the last executed command.
class CommandQueue {
  private queue: ICommand[] = [];
  private executed: ICommand[] = [];

  add(command: ICommand): this {
    this.queue.push(command);
    return this; // Chainable
  }

  executeAll(): void {
    while (this.queue.length > 0) {
      const cmd = this.queue.shift()!;
      console.log(`  → Executing: ${cmd.describe()}`);
      cmd.execute();
      this.executed.push(cmd); // Move to history after running
    }
  }

  undoLast(): void {
    const last = this.executed.pop();
    if (!last) {
      console.log("⚠️  Nothing to undo.");
      return;
    }
    console.log(`  ↩ Undoing: ${last.describe()}`);
    last.undo();
  }
}

// ============================================================
// FACADE — Simple interface over the complex device network
// ============================================================

class HomeAutomationFacade {
  constructor(
    private lights: SmartLight[],
    private thermostat: SmartThermostat,
    private locks: SmartLock[]
  ) {}

  morningRoutine(): void {
    console.log("\n🌅 Morning Routine starting...");
    this.lights.forEach((l) => { l.turnOn(); l.setBrightness(80); });
    this.thermostat.turnOn();
    this.thermostat.setTemperature(22);
    this.locks.forEach((l) => l.unlock("1234"));
    console.log("✅ Morning Routine complete.\n");
  }

  nightRoutine(): void {
    console.log("\n🌙 Night Routine starting...");
    this.lights.forEach((l) => { l.setBrightness(20); l.turnOff(); });
    this.thermostat.setTemperature(18);
    this.locks.forEach((l) => l.lock("1234"));
    console.log("✅ Night Routine complete.\n");
  }

  awayMode(): void {
    console.log("\n🏠 Away Mode starting...");
    this.lights.forEach((l) => l.turnOff());
    this.thermostat.turnOff();
    this.locks.forEach((l) => l.lock("1234"));
    console.log("✅ Away Mode active. All devices secured.\n");
  }
}

// ============================================================
// TESTING
// ============================================================

console.log("\n========== SMART HOME AUTOMATION DEMO ==========\n");

// Create devices
const living = new SmartLight("Living Room Light");
const bedroom = new SmartLight("Bedroom Light");
const thermo = new SmartThermostat("Main Thermostat");
const frontDoor = new SmartLock("Front Door", "1234");

// --- Facade: high-level routines ---
const home = new HomeAutomationFacade([living, bedroom], thermo, [frontDoor]);

home.morningRoutine();
console.log("✅ Living room on:", living.isOn(), "| Brightness:", living.getBrightness());
console.log("✅ Thermostat temp:", thermo.getTemperature(), "°C");

home.nightRoutine();
console.log("✅ Bedroom on:", bedroom.isOn());
console.log("✅ Front door locked:", frontDoor.isOn());

// --- Command queue with undo ---
console.log("\n--- Command Queue & Undo ---");
const queue = new CommandQueue();
queue
  .add(new TurnOnCommand(living))
  .add(new SetBrightnessCommand(living, 50))
  .add(new TurnOffCommand(bedroom));

queue.executeAll();
console.log("\n✅ Living brightness after queue:", living.getBrightness());
console.log("✅ Bedroom on after queue:", bedroom.isOn());

queue.undoLast(); // Undo TurnOff on bedroom
console.log("✅ Bedroom on after undo:", bedroom.isOn());

queue.undoLast(); // Undo SetBrightness(50) on living
console.log("✅ Living brightness after undo:", living.getBrightness());

// --- Serializable mixin demo ---
console.log("\n--- Serializable Mixin ---");
console.log("📦 SmartLock state as JSON:");
console.log(frontDoor.toJSON());

// --- Schedule ---
console.log("\n--- Scheduling ---");
living.schedule("07:00", "on");
living.schedule("23:00", "off");

// --- Away mode ---
home.awayMode();
console.log("✅ Living on:", living.isOn(), "| Thermostat on:", thermo.isOn());

// --- EXERCISE ---
// 1. Add a `SmartCamera implements ISwitchable, ISchedulable` device.
//    Integrate it into the Facade's `awayMode()` to start recording.
//
// 2. Add a `MacroCommand` that wraps an array of ICommand objects and
//    executes / undoes them all as a single unit (Composite Command).
//
// 3. Implement a `SceneManager` that saves named snapshots of all device
//    states (on/off, brightness, temperature) and can restore any scene.

/**
 * ============================================================
 * RUN COMMAND: npx tsx oops/projects/03-smart-home.ts
 * ============================================================
 */
