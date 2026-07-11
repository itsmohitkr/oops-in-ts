export {};

/**
 * THE THEORY:
 * Interface Segregation Principle (ISP) — no client should be forced to depend
 * on methods it does not use. Fat interfaces create unnecessary coupling:
 * a class must implement (and maintain) methods that are irrelevant to it.
 *
 * THE PROBLEM:
 * A fat `IWorker` interface with work(), eat(), sleep() forces a `Robot` class
 * to implement eat() and sleep() — methods that make no sense for a machine.
 * This results in empty method bodies or `throw new Error("Not implemented")`
 * scattered through the codebase — a red flag for LSP violations too.
 *
 * THE SOLUTION:
 * Split fat interfaces into small, cohesive ones. Clients implement only
 * the interfaces relevant to them. Callers depend only on what they need.
 *
 * REAL WORLD ANALOGY:
 * A universal TV remote is "fat" — it has buttons for a DVD player, VCR, cable box.
 * Your smart TV shouldn't implement "eject disc" just because the remote has that button.
 * Device-specific remotes (ISP) are cleaner — each remote matches its device exactly.
 *
 * INTERVIEW ANGLE:
 * "ISP prevents 'interface pollution' — a class should never have empty method bodies
 *  or throw 'Not implemented' because of a forced interface contract.
 *  Fat interfaces also mean: changing one method signature forces ALL implementors
 *  to update, even those that don't use that method."
 */

// --- VIOLATION: The Fat IWorker Interface ---

interface IWorkerFat {
  work(): void;
  eat(): void;   // Robots don't eat — yet they're forced to implement this
  sleep(): void; // Robots don't sleep — yet they're forced to implement this
  takeBreak(): void;
}

class HumanWorkerBad implements IWorkerFat {
  work(): void {
    console.log("[HUMAN] Writing code...");
  }
  eat(): void {
    console.log("[HUMAN] Having lunch");
  }
  sleep(): void {
    console.log("[HUMAN] Getting 8 hours of sleep");
  }
  takeBreak(): void {
    console.log("[HUMAN] Coffee break!");
  }
}

class RobotWorkerBad implements IWorkerFat {
  work(): void {
    console.log("[ROBOT] Processing data at 10GHz...");
  }

  // SMELL: forced to implement biological needs that don't apply
  eat(): void {
    // Option A: empty body — silent lie, caller thinks robot ate
    // Option B: throw — violates LSP
    throw new Error("Robots do not eat");
  }

  sleep(): void {
    throw new Error("Robots do not sleep");
  }

  takeBreak(): void {
    // Maybe "shutdown for maintenance"? Or another silent lie?
    throw new Error("Robots do not take breaks");
  }
}

// --- FIX: Split IWorker into focused interfaces ---
// Each interface represents one cohesive capability.
// Classes pick and choose only what applies to them.

interface IWorkable {
  work(): void;
}

interface IEatable {
  eat(): void;
}

interface ISleepable {
  sleep(): void;
}

interface IBreakable {
  takeBreak(): void;
}

// Human: genuinely does all of these — composes all four interfaces
class HumanWorker implements IWorkable, IEatable, ISleepable, IBreakable {
  constructor(private readonly name: string) {}

  work(): void {
    console.log(`[HUMAN] ${this.name} is writing code`);
  }

  eat(): void {
    console.log(`[HUMAN] ${this.name} is having a meal`);
  }

  sleep(): void {
    console.log(`[HUMAN] ${this.name} is resting`);
  }

  takeBreak(): void {
    console.log(`[HUMAN] ${this.name} is on a coffee break`);
  }
}

// Robot: only implements what it can genuinely do — no empty bodies, no lies
class RobotWorker implements IWorkable {
  constructor(private readonly modelId: string) {}

  work(): void {
    console.log(`[ROBOT] ${this.modelId} processing task at maximum throughput`);
  }

  // No eat(), sleep(), takeBreak() — TypeScript won't let callers ask for them
}

// Callers depend only on what they NEED — not on everything the object might offer
function assignWork(worker: IWorkable): void {
  worker.work();
}

function scheduleLunch(worker: IEatable): void {
  worker.eat();
}

// --- SMART HOME DEVICE HIERARCHY ---
// A realistic domain where ISP shines: devices have wildly different capability sets.

// Granular capability interfaces — devices compose exactly what they support
interface ISwitchable {
  turnOn(): void;
  turnOff(): void;
  isOn(): boolean;
}

interface IVolumeControllable {
  setVolume(level: number): void; // 0-100
  mute(): void;
  isMuted(): boolean;
}

interface IThermostatic {
  setTargetTemperature(celsius: number): void;
  getCurrentTemperature(): number;
  getTargetTemperature(): number;
}

interface IBrightnessDimmable {
  setBrightness(percent: number): void;
  getBrightness(): number;
}

interface ISchedulable {
  scheduleOn(cronExpression: string): void;
  scheduleOff(cronExpression: string): void;
}

// SmartTV: needs switching, volume, scheduling — but NOT thermostat or dimmer
class SmartTV implements ISwitchable, IVolumeControllable, ISchedulable {
  private powered = false;
  private volume = 30;
  private muted_ = false;

  turnOn(): void {
    this.powered = true;
    console.log("[TV] Powered on");
  }

  turnOff(): void {
    this.powered = false;
    console.log("[TV] Powered off");
  }

  isOn(): boolean {
    return this.powered;
  }

  setVolume(level: number): void {
    this.volume = Math.min(100, Math.max(0, level));
    console.log(`[TV] Volume set to ${this.volume}`);
  }

  mute(): void {
    this.muted_ = true;
    console.log("[TV] Muted");
  }

  isMuted(): boolean {
    return this.muted_;
  }

  scheduleOn(cronExpression: string): void {
    console.log(`[TV] Scheduled ON: ${cronExpression}`);
  }

  scheduleOff(cronExpression: string): void {
    console.log(`[TV] Scheduled OFF: ${cronExpression}`);
  }
  // No setTargetTemperature() — ISP prevents this nonsensical requirement
}

// SmartThermostat: needs switching and temperature control — but NOT volume
class SmartThermostat implements ISwitchable, IThermostatic, ISchedulable {
  private powered = false;
  private currentTemp = 22;
  private targetTemp = 24;

  turnOn(): void {
    this.powered = true;
    console.log("[THERMOSTAT] System activated");
  }

  turnOff(): void {
    this.powered = false;
    console.log("[THERMOSTAT] System deactivated");
  }

  isOn(): boolean {
    return this.powered;
  }

  setTargetTemperature(celsius: number): void {
    this.targetTemp = celsius;
    console.log(`[THERMOSTAT] Target temperature: ${celsius}°C`);
  }

  getCurrentTemperature(): number {
    return this.currentTemp;
  }

  getTargetTemperature(): number {
    return this.targetTemp;
  }

  scheduleOn(cronExpression: string): void {
    console.log(`[THERMOSTAT] Scheduled ON: ${cronExpression}`);
  }

  scheduleOff(cronExpression: string): void {
    console.log(`[THERMOSTAT] Scheduled OFF: ${cronExpression}`);
  }
  // No setVolume(), mute() — SmartThermostat is blissfully unaware of audio
}

// SmartBulb: switching and dimming — minimal surface area
class SmartBulb implements ISwitchable, IBrightnessDimmable {
  private powered = false;
  private brightness = 100;

  turnOn(): void {
    this.powered = true;
    console.log("[BULB] Light on");
  }

  turnOff(): void {
    this.powered = false;
    console.log("[BULB] Light off");
  }

  isOn(): boolean {
    return this.powered;
  }

  setBrightness(percent: number): void {
    this.brightness = Math.min(100, Math.max(0, percent));
    console.log(`[BULB] Brightness: ${this.brightness}%`);
  }

  getBrightness(): number {
    return this.brightness;
  }
}

// Utility: turn off all switchable devices — works for TV, thermostat, bulb equally
function shutdownAllDevices(devices: ISwitchable[]): void {
  devices.forEach((d) => {
    if (d.isOn()) d.turnOff();
  });
}

// --- TESTING ---

console.log("❌ --- FAT interface forces bad implementations ---");
try {
  const badRobot = new RobotWorkerBad();
  badRobot.work();
  badRobot.eat(); // throws — LSP + ISP violation
} catch (err) {
  console.log("  Error:", (err as Error).message);
}

console.log("\n✅ --- Segregated interfaces ---");
const human = new HumanWorker("Arjun");
const robot = new RobotWorker("UNIT-7");

assignWork(human);
assignWork(robot);
scheduleLunch(human);
// scheduleLunch(robot) — TypeScript compile error! Robot doesn't implement IEatable ✅

console.log("\n📦 --- Smart Home devices ---");
const tv = new SmartTV();
const thermostat = new SmartThermostat();
const bulb = new SmartBulb();

tv.turnOn();
tv.setVolume(45);
tv.scheduleOff("0 23 * * *"); // every night at 11pm

thermostat.turnOn();
thermostat.setTargetTemperature(22);
thermostat.scheduleOn("0 6 * * 1-5"); // weekday mornings

bulb.turnOn();
bulb.setBrightness(60);

console.log("\n💡 Shutting down all devices at night:");
shutdownAllDevices([tv, thermostat, bulb]);

// --- EXERCISE ---
// 1. Add a `SmartSpeaker` device. It needs: ISwitchable, IVolumeControllable,
//    and a new `IVoiceAssistant` interface with `listen(): string` and `respond(text: string): void`.
//    Notice how you extend the system without touching existing classes.
//
// 2. Create a `HomeAutomationController` that accepts an array of `ISchedulable` devices
//    and sets up a "good morning" routine (all devices on at 7am).
//    It should NOT know or care about volume, temperature, or brightness.
//
// 3. Refactor this fat interface:
//    `IDataStore { get, set, delete, query, backup, restore, migrate }`
//    Split into sensible smaller interfaces and show which storage classes implement which.

/**
 * RUN COMMAND: npx tsx oops/solid/04-ISP-interface-segregation.ts
 */
