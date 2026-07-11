export {};

/**
 * LESSON 05: Inheritance Basics — extends, super(), instanceof
 *
 * --- THE THEORY ---
 * Inheritance lets a child class reuse everything from a parent class —
 * properties, methods, and behavior — without copying any code. The child
 * adds only what is unique to it. This models the real-world "is-a" relationship:
 * a Car IS-A Vehicle. A Truck IS-A Vehicle. A Motorcycle IS-A Vehicle.
 *
 * --- THE PROBLEM ---
 * Without inheritance, Car, Truck, and Motorcycle all duplicate brand, model,
 * year, startEngine(), and displayInfo(). Change the engine start sound once
 * and you must update 3+ files. One typo creates a silent bug across every type.
 * 100 vehicle types = 100 copies of the same 5 lines.
 *
 * --- THE SOLUTION ---
 * One Vehicle base class holds all shared logic. Every vehicle type extends it
 * and only defines what is UNIQUE to itself. Change engine behavior once in
 * Vehicle — every subtype instantly reflects it. No duplication, no drift.
 *
 * --- REAL WORLD ANALOGY ---
 * A job description template. The "Employee" template says: every employee
 * has a name, ID, and must attend orientation. Each specific role (Engineer,
 * Designer, Manager) adds its own requirements on top — without rewriting
 * the shared onboarding section that applies to all.
 *
 * --- INTERVIEW ANGLE ---
 * "What is the purpose of super() in a constructor?"
 * → It calls the parent class constructor to initialize the inherited properties.
 *   TypeScript requires super() as the FIRST statement in any derived class
 *   constructor. Without it, the parent's properties are never set up and
 *   TypeScript throws a compile-time error.
 */

// --- THE PARENT (BASE) CLASS ---
// Everything shared by ALL vehicles lives here. Written once. Used everywhere.

class Vehicle {
  // Parameter property shorthand: declares AND assigns in one step
  constructor(
    public brand: string,
    protected model: string,  // protected: readable in child classes, not outside
    public year: number
  ) {}

  displayInfo(): void {
    // `this.model` works here and in all child classes (protected access)
    console.log(`🚗 ${this.year} ${this.brand} ${this.model}`);
  }

  startEngine(): void {
    console.log(`🔑 ${this.brand} engine starting...`);
  }
}

// --- CHILD CLASS 1: Car ---
// Car IS-A Vehicle. It inherits brand, model, year, displayInfo, startEngine.
// It ADDS its own property (numDoors) and method (openTrunk).

class Car extends Vehicle {
  constructor(brand: string, model: string, year: number, public numDoors: number) {
    // super() MUST be called first — it runs Vehicle's constructor
    super(brand, model, year);
  }

  openTrunk(): void {
    console.log(`📦 ${this.brand} trunk is now open.`);
  }
}

// --- CHILD CLASS 2: Truck ---
class Truck extends Vehicle {
  constructor(brand: string, model: string, year: number, public payloadCapacity: number) {
    super(brand, model, year);
  }

  loadCargo(weight: number): void {
    if (weight > this.payloadCapacity) {
      console.log(`❌ Overloaded! Max payload: ${this.payloadCapacity}kg`);
    } else {
      console.log(`✅ Loaded ${weight}kg onto the ${this.brand} ${this.model}.`);
    }
  }
}

// --- CHILD CLASS 3: Motorcycle ---
class Motorcycle extends Vehicle {
  constructor(brand: string, model: string, year: number, public engineCC: number) {
    super(brand, model, year);
  }

  wheelie(): void {
    console.log(`🏍️  ${this.brand} ${this.model} pulls a wheelie!`);
  }
}

// --- TESTING ---

console.log("=== Inherited methods (written once in Vehicle) ===\n");

const myCar = new Car("Tesla", "Model 3", 2024, 4);
const myTruck = new Truck("Tata", "Prima", 2023, 5000);
const myBike = new Motorcycle("Royal Enfield", "Himalayan", 2024, 411);

// These methods exist in Vehicle — all three inherit them for free
myCar.displayInfo();
myTruck.displayInfo();
myBike.displayInfo();

console.log("\n=== Child-specific methods ===\n");
myCar.startEngine();    // inherited
myCar.openTrunk();      // Car's own

myTruck.startEngine();  // inherited
myTruck.loadCargo(4000);  // ✅ under limit
myTruck.loadCargo(6000);  // ❌ overloaded

myBike.startEngine();   // inherited
myBike.wheelie();       // Motorcycle's own

console.log("\n=== instanceof chain ===\n");
// instanceof checks the entire prototype chain, not just the direct class
console.log(`✅ myCar instanceof Car:      ${myCar instanceof Car}`);       // true
console.log(`✅ myCar instanceof Vehicle:  ${myCar instanceof Vehicle}`);   // true — inheritance chain
console.log(`💡 myCar instanceof Truck:    ${myCar instanceof Truck}`);     // false — different branch
// Every object in JS ultimately traces back to Object
console.log(`📦 myCar instanceof Object:  ${myCar instanceof Object}`);    // true always

// --- EXERCISE ---
// Try these on your own:
// 1. Add an `ElectricCar extends Car` class with a `batteryCapacityKWh: number`
//    and a `chargeTo(percent: number)` method. Call `super()` correctly.
// 2. Override `startEngine()` in Motorcycle to print a different sound —
//    use the `override` keyword (you'll learn it fully in lesson 06).
// 3. Create an array `const fleet: Vehicle[] = [myCar, myTruck, myBike]`
//    and loop over it calling `displayInfo()` on each — this is polymorphism
//    in action (the topic of lessons 13–16).

/**
 * RUN COMMAND:
 * npx tsx oops/inheritance/01-basics.ts
 */
