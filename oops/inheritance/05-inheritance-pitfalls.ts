export {};

/**
 * INHERITANCE PITFALLS & THE FRAGILE BASE CLASS PROBLEM
 * ======================================================
 *
 * THE THEORY:
 * Inheritance is powerful but dangerous when overused. The "fragile base class"
 * problem occurs when a change to the parent class silently breaks behavior in
 * child classes — even without touching the child's code at all.
 *
 * THE PROBLEM:
 * 1. Fragile Base Class: A parent changes an internal method, and a child that
 *    overrides or calls it breaks in subtle, hard-to-debug ways.
 * 2. Deep chains: Hierarchies deeper than 3 levels become nearly impossible to
 *    reason about — you must trace through many files to understand one method.
 * 3. No `final` keyword: TypeScript has no native way to prevent subclassing,
 *    but there's a Symbol-based workaround.
 * 4. Is-A vs Has-A: "A Car IS-A Vehicle" fits inheritance. "A Car HAS-A Engine"
 *    fits composition. Choosing wrong creates tight, brittle coupling.
 *
 * THE SOLUTION:
 * - Keep inheritance chains shallow (max 3 levels).
 * - Prefer composition for flexibility (see the composition module).
 * - Use the `final` workaround pattern for classes that must not be extended.
 * - Always ask: "Is this truly an IS-A relationship, or am I just reusing code?"
 *
 * REAL WORLD ANALOGY:
 * A fragile base class is like a building's foundation. If you change the
 * foundation after the building is up, every floor above is at risk of
 * collapsing — even if the upper floors themselves didn't change.
 *
 * INTERVIEW ANGLE:
 * "Prefer composition over inheritance. Inheritance creates IS-A relationships
 * that are hard to undo. Composition creates HAS-A relationships that can be
 * swapped at runtime. If you're fighting your inheritance hierarchy, that's
 * the design telling you to use composition instead."
 */

// --- THE FRAGILE BASE CLASS PROBLEM ---

// Version 1 of the base class — everything works fine for children.
class VehicleV1 {
  protected _speed = 0;

  accelerate(amount: number): void {
    this._speed += amount; // simple addition
  }

  getSpeed(): number {
    return this._speed;
  }
}

class SportsCar extends VehicleV1 {
  // Child relies on accelerate() doing simple addition.
  turboBoost(): void {
    this.accelerate(50); // adds 50 to speed
    this._speed *= 1.5;  // then multiplies — child assumes parent behavior
  }
}

// Later, the base class "improves" accelerate() with a speed cap.
// This silently BREAKS SportsCar's turboBoost calculation.
class VehicleV2 {
  protected _speed = 0;
  private readonly MAX_SPEED = 200; // Added later — well-intentioned change

  accelerate(amount: number): void {
    // The change: now caps speed. Child expected uncapped addition.
    this._speed = Math.min(this._speed + amount, this.MAX_SPEED);
  }

  getSpeed(): number {
    return this._speed;
  }
}

// SportsCar extended VehicleV2 now — turboBoost's math is silently wrong
// because accelerate() no longer does what the child assumed.
class SportsCarV2 extends VehicleV2 {
  turboBoost(): void {
    this.accelerate(50);     // now capped at 200, not raw +50
    this._speed *= 1.5;      // now multiplies a capped value — wrong result
  }
}

// --- ANTI-PATTERN: INHERITANCE CHAIN THAT GOES TOO DEEP ---

// This is hard to follow — imagine debugging a method 5 levels down.
class Thing {}
class LivingThing extends Thing {}
class Animal extends LivingThing {}
class Mammal extends Animal {}
class DomesticAnimal extends Mammal {}
class Pet extends DomesticAnimal {}
// class Dog extends Pet {} // 6 levels — at this point, just use composition!

// The fix: flatten the hierarchy. Most of those middle layers can be
// replaced by interfaces or composition (a Dog HAS-A set of traits).

// --- SIMULATING `final` CLASSES IN TYPESCRIPT ---
// TypeScript has no `final` keyword. Here is the workaround using a unique Symbol.
// The trick: the base class constructor requires a secret token that only it
// holds. Subclasses cannot pass the right token, so they fail at runtime.

// Step 1: Create a module-scoped unique symbol. It's unreachable from outside.
const FINAL_TOKEN = Symbol("DatabaseConnection.final");

class DatabaseConnection {
  private _host: string;
  private _port: number;

  // The constructor requires the secret token as a second argument.
  // Since FINAL_TOKEN is not exported, no external file can subclass this.
  constructor(host: string, port: number, _token?: symbol) {
    // Runtime guard: if instantiated via a subclass, the token won't match.
    if (_token !== FINAL_TOKEN) {
      throw new Error(
        "DatabaseConnection is a final class and cannot be subclassed. " +
        "Use composition to extend its behavior."
      );
    }
    this._host = host;
    this._port = port;
  }

  // Factory method — the ONLY way to create a DatabaseConnection.
  // This is what callers use instead of `new`.
  static connect(host: string, port: number): DatabaseConnection {
    return new DatabaseConnection(host, port, FINAL_TOKEN);
  }

  query(sql: string): string {
    return `[${this._host}:${this._port}] Executing: ${sql}`;
  }
}

// This would throw at runtime — cannot bypass the token:
// class BadSubclass extends DatabaseConnection {}
// new BadSubclass("localhost", 5432); // throws Error at runtime

// --- IS-A vs HAS-A: CHOOSING INHERITANCE VS COMPOSITION ---

// IS-A (correct use of inheritance): A Truck IS-A Vehicle.
class Vehicle {
  constructor(protected _make: string, protected _model: string) {}
  describe(): string {
    return `${this._make} ${this._model}`;
  }
}

class Truck extends Vehicle {
  constructor(make: string, model: string, private _payload: number) {
    super(make, model);
  }
  describe(): string {
    return `${super.describe()} (payload: ${this._payload}kg)`;
  }
}

// HAS-A (wrong use of inheritance — composition is better):
// A Car does NOT "IS-A" Engine. A Car HAS-A Engine. Don't do this:
// class CarBadDesign extends Engine { ... } // ❌ Wrong — forces tight coupling

// Correct: composition
class Engine {
  constructor(private _horsepower: number) {}
  getStats(): string { return `${this._horsepower}hp engine`; }
}

class Car {
  // Has-A relationship via composition. Engine can be swapped independently.
  private _engine: Engine;
  constructor(private _make: string, engine: Engine) {
    this._engine = engine;
  }
  describe(): string {
    return `${this._make} with ${this._engine.getStats()}`;
  }
}

// --- TESTING ---

console.log("✅ Fragile base class demonstration:");
const sportsV1 = new SportsCar();
sportsV1.turboBoost();
console.log(`  SportsCar V1 speed after turboBoost: ${sportsV1.getSpeed()}`); // 75

const sportsV2 = new SportsCarV2();
sportsV2.turboBoost();
console.log(`  SportsCar V2 speed after turboBoost: ${sportsV2.getSpeed()}`); // 300 — silently different!

console.log("💡 Notice the results differ — same child code, changed parent, broken behavior.");

console.log("✅ Final class pattern:");
const db = DatabaseConnection.connect("localhost", 5432);
console.log(" ", db.query("SELECT * FROM users"));

// Attempting subclass:
try {
  class HackedDb extends DatabaseConnection {}
  new HackedDb("localhost", 5432); // passes undefined as token
} catch (e) {
  console.log("❌ Cannot subclass final class:", (e as Error).message);
}

console.log("✅ IS-A (inheritance) vs HAS-A (composition):");
const truck = new Truck("Ford", "F-150", 1200);
const car = new Car("Toyota", new Engine(180));
console.log(" IS-A:", truck.describe());
console.log(" HAS-A:", car.describe());

// --- EXERCISE ---
// 1. Demonstrate the fragile base class problem yourself: add a `log()` method
//    to a base `Logger` class. Subclass it with `TimestampLogger` that calls
//    `super.log()`. Then change `Logger.log()` to accept a log level parameter
//    and observe how `TimestampLogger` silently breaks.

// 2. Create a `PaymentGateway` final class using the Symbol pattern. It should
//    have a static `initialize(apiKey: string): PaymentGateway` factory and a
//    `charge(amount: number): string` method.

// 3. Identify an IS-A vs HAS-A problem: given `class Pilot extends Airplane`,
//    refactor it so `Pilot` HAS-A `License` object and HAS-A `Airplane` object
//    (via composition), rather than inheriting from Airplane.

/**
 * RUN COMMAND: npx tsx oops/inheritance/05-inheritance-pitfalls.ts
 */
