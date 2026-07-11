export {};

/**
 * THE THEORY:
 * An interface is a contract — it defines WHAT something must do, not HOW it does it.
 * Think of it like a job description: the spec lists required skills, and whoever takes
 * the job must fulfil every requirement. TypeScript enforces this at compile time.
 *
 * THE PROBLEM:
 * In large systems, many different classes need to share a common API surface.
 * Without a contract, you get inconsistent method names and silent runtime bugs
 * when a device you expect to have `.turnOn()` turns out to have `.activate()` instead.
 *
 * THE SOLUTION:
 * Define interfaces for each capability. Classes `implement` one or more interfaces.
 * TypeScript will refuse to compile if a class claims to implement an interface but
 * is missing any required member — catching the bug before the code ever runs.
 *
 * REAL WORLD ANALOGY:
 * A smart home hub doesn't care if your light is a Philips Hue or IKEA Tradfri.
 * It only cares that the device satisfies the "switchable" contract: has on() and off().
 * The hub codes to the interface, not to any specific manufacturer.
 *
 * INTERVIEW ANGLE:
 * "Unlike inheritance (single parent only), a class can implement many interfaces
 * simultaneously. Use interfaces when you want to define a capability contract across
 * unrelated classes. Use abstract classes when you also want to share implementation."
 *
 * INTERFACE vs ABSTRACT CLASS — when to use which:
 * ┌─────────────────────────────┬───────────────────┬───────────────────┐
 * │ Feature                     │ Interface          │ Abstract Class    │
 * ├─────────────────────────────┼───────────────────┼───────────────────┤
 * │ Multiple implementation     │ ✅ Yes             │ ❌ No (one parent) │
 * │ Can contain implementation  │ ❌ No              │ ✅ Yes             │
 * │ Constructor logic           │ ❌ No              │ ✅ Yes             │
 * │ Access modifiers            │ ❌ (all public)    │ ✅ Yes             │
 * │ Use when...                 │ Defining a shape  │ Sharing behaviour  │
 * └─────────────────────────────┴───────────────────┴───────────────────┘
 */

// --- INTERFACES ---

// Capability 1: anything that can be switched on or off
interface ISwitchable {
  isOn: boolean;
  turnOn(): void;
  turnOff(): void;
}

// Capability 2: anything that supports dimming
// Not all switchable devices are dimmable — keep these concerns separate
interface IDimmable {
  brightnessLevel: number; // 0–100
  setBrightness(level: number): void;
}

// Capability 3: anything that can be scheduled
// A plug socket might be schedulable but not dimmable — interfaces let us mix and match
interface ISchedulable {
  scheduledOnTime: string | null;
  scheduledOffTime: string | null;
  schedule(onTime: string, offTime: string): void;
}

// --- IMPLEMENTATIONS ---

// SmartLight satisfies ALL THREE contracts simultaneously.
// A class can implement as many interfaces as the domain requires.
class SmartLight implements ISwitchable, IDimmable, ISchedulable {
  isOn: boolean = false;
  brightnessLevel: number = 100;
  scheduledOnTime: string | null = null;
  scheduledOffTime: string | null = null;

  constructor(private readonly name: string) {}

  turnOn(): void {
    this.isOn = true;
    console.log(`💡 ${this.name} turned ON at ${this.brightnessLevel}% brightness`);
  }

  turnOff(): void {
    this.isOn = false;
    console.log(`💡 ${this.name} turned OFF`);
  }

  // Clamps brightness between 0 and 100 — defensive coding matters
  setBrightness(level: number): void {
    this.brightnessLevel = Math.max(0, Math.min(100, level));
    console.log(`💡 ${this.name} brightness set to ${this.brightnessLevel}%`);
  }

  schedule(onTime: string, offTime: string): void {
    this.scheduledOnTime = onTime;
    this.scheduledOffTime = offTime;
    console.log(`💡 ${this.name} scheduled: ON at ${onTime}, OFF at ${offTime}`);
  }
}

// BasicSwitch satisfies ONLY ISwitchable — that's all it needs to promise.
// This is the power of separating interfaces: simpler devices aren't forced
// to implement capabilities they don't have.
class BasicSwitch implements ISwitchable {
  isOn: boolean = false;

  constructor(private readonly label: string) {}

  turnOn(): void {
    this.isOn = true;
    console.log(`🔌 ${this.label} switch: ON`);
  }

  turnOff(): void {
    this.isOn = false;
    console.log(`🔌 ${this.label} switch: OFF`);
  }
}

// --- POLYMORPHISM VIA INTERFACE ---

// This function accepts ANY ISwitchable — it doesn't know or care whether it's a
// SmartLight, BasicSwitch, or a future ThirdPartyDevice we haven't written yet.
// This is the Open/Closed principle: open for extension, closed for modification.
function toggleDevice(device: ISwitchable): void {
  if (device.isOn) {
    device.turnOff();
  } else {
    device.turnOn();
  }
}

// --- TESTING ---

const livingRoomLight = new SmartLight("Living Room Light");
const hallwaySwitch = new BasicSwitch("Hallway");

console.log("✅ SmartLight implements ISwitchable, IDimmable, ISchedulable");
livingRoomLight.setBrightness(60);
livingRoomLight.schedule("07:00", "23:00");

console.log("✅ Both SmartLight and BasicSwitch satisfy ISwitchable");
toggleDevice(livingRoomLight); // turns ON
toggleDevice(hallwaySwitch);   // turns ON

console.log("✅ Toggle again — demonstrates state tracking");
toggleDevice(livingRoomLight); // turns OFF

console.log("❌ BasicSwitch has no setBrightness — interface enforces the boundary");
// (hallwaySwitch as IDimmable).setBrightness(50); // Would be a runtime error — type system blocks it

console.log("📦 ISwitchable array — works with mixed types polymorphically");
const allSwitchables: ISwitchable[] = [livingRoomLight, hallwaySwitch];
allSwitchables.forEach((d) => d.turnOff());

// --- EXERCISE ---
// 1. Create an `ILockable` interface with `lock()`, `unlock()`, and `isLocked: boolean`.
//    Make a `SmartDoorLock` class that implements both `ISwitchable` and `ILockable`.

// 2. Write a function `scheduleAll(devices: ISchedulable[], on: string, off: string)`
//    that sets the same schedule on every schedulable device in the array.

// 3. Create a `SmartPlug` class that implements `ISwitchable` and `ISchedulable` but
//    NOT `IDimmable`. Verify that `toggleDevice()` still accepts it correctly.

/**
 * RUN COMMAND: npx tsx oops/interfaces/01-interface-basics.ts
 */
