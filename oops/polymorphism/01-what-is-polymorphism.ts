export {};

/**
 * WHAT IS POLYMORPHISM?
 * =====================
 *
 * THE THEORY:
 * Polymorphism means "many forms." In OOP, it means one variable of a parent
 * type can hold objects of different child types, and calling a method on that
 * variable will execute the CORRECT child-specific version at runtime.
 * You write code against the parent type. The right behavior finds itself.
 *
 * THE PROBLEM:
 * Without polymorphism, you need endless `if/else` or `switch` blocks to
 * handle each type. Every time you add a new vehicle type, you must find and
 * update every one of those switch statements — fragile and error-prone.
 *
 * THE SOLUTION:
 * Define a shared interface (via a parent class or abstract class). Each child
 * implements the method its own way. Callers only know the parent type — they
 * don't need to know which child they have. The runtime dispatches the right
 * method automatically via the prototype chain.
 *
 * REAL WORLD ANALOGY:
 * A universal TV remote has one "power" button. Press it in front of a Samsung
 * TV and it runs Samsung's power routine. In front of an LG, it runs LG's.
 * Same button press (same method call), different device behavior (different
 * runtime implementation). That's polymorphism.
 *
 * INTERVIEW ANGLE:
 * "Polymorphism allows code written today to work with classes written tomorrow.
 * The loop that iterates over vehicles never changes, even when you add a
 * `Submarine` class next year. The new class simply implements the contract,
 * and existing code works with it automatically — zero modifications needed."
 */

// --- THE BASE CLASS: DEFINES THE CONTRACT ---

// Every vehicle promises to implement describe() and fuelCost().
// Callers depend on THESE promises, not on any specific vehicle type.
abstract class Vehicle {
  constructor(
    protected _make: string,
    protected _model: string,
    protected _year: number
  ) {}

  // Abstract methods = pure promises. No default behavior.
  // Each child MUST provide its own implementation.
  abstract describe(): string;
  abstract fuelCost(distanceKm: number): number; // returns cost in USD

  // Concrete method — shared behavior that ALL vehicles use as-is.
  // This is NOT overridden; it relies on the abstract methods above.
  tripReport(distanceKm: number): string {
    // This method calls `this.describe()` and `this.fuelCost()` — but which
    // version runs? The child's version, even though we're inside the parent.
    // THAT is polymorphism in action within a single method body.
    return (
      `Trip Report for: ${this.describe()}\n` +
      `  Distance: ${distanceKm}km | Fuel Cost: $${this.fuelCost(distanceKm).toFixed(2)}`
    );
  }
}

// --- CHILD CLASSES: EACH PROVIDES ITS OWN "FORM" ---

class Car extends Vehicle {
  private _fuelEfficiency: number; // km per liter

  constructor(make: string, model: string, year: number, fuelEfficiency: number) {
    super(make, model, year);
    this._fuelEfficiency = fuelEfficiency;
  }

  // Car's unique description — its own "form" of the describe() promise.
  describe(): string {
    return `${this._year} ${this._make} ${this._model} (Car, ${this._fuelEfficiency}km/L)`;
  }

  // Car-specific fuel cost: uses efficiency and a fixed gas price.
  fuelCost(distanceKm: number): number {
    const GAS_PRICE_PER_LITER = 1.20; // USD
    const litersNeeded = distanceKm / this._fuelEfficiency;
    return litersNeeded * GAS_PRICE_PER_LITER;
  }
}

class Truck extends Vehicle {
  private _payloadTons: number;
  private _fuelEfficiency: number; // trucks are less efficient

  constructor(make: string, model: string, year: number, payloadTons: number, efficiency: number) {
    super(make, model, year);
    this._payloadTons = payloadTons;
    this._fuelEfficiency = efficiency;
  }

  describe(): string {
    return `${this._year} ${this._make} ${this._model} (Truck, payload: ${this._payloadTons}t)`;
  }

  // Trucks carry heavier loads, so diesel is used — different price per liter.
  fuelCost(distanceKm: number): number {
    const DIESEL_PRICE_PER_LITER = 1.05; // USD — diesel is cheaper than petrol
    const litersNeeded = distanceKm / this._fuelEfficiency;
    return litersNeeded * DIESEL_PRICE_PER_LITER;
  }
}

class Motorcycle extends Vehicle {
  private _engineCC: number;

  constructor(make: string, model: string, year: number, engineCC: number) {
    super(make, model, year);
    this._engineCC = engineCC;
  }

  describe(): string {
    return `${this._year} ${this._make} ${this._model} (Motorcycle, ${this._engineCC}cc)`;
  }

  // Motorcycles are most fuel-efficient — small tanks, high km/L.
  fuelCost(distanceKm: number): number {
    const KM_PER_LITER = 28; // motorcycles are very efficient
    const GAS_PRICE = 1.20;
    return (distanceKm / KM_PER_LITER) * GAS_PRICE;
  }
}

// --- THE POWER OF POLYMORPHISM: ONE LOOP, MANY BEHAVIORS ---

// This array holds the PARENT type `Vehicle[]`.
// At runtime, it contains Car, Truck, and Motorcycle instances.
// TypeScript (and JavaScript) know the real type at runtime.
const fleet: Vehicle[] = [
  new Car("Toyota", "Camry", 2023, 16),
  new Truck("Ford", "F-150", 2022, 1.5, 9),
  new Motorcycle("Honda", "CB500F", 2024, 500),
  new Car("Tesla", "Model 3", 2024, 99), // electric — high "efficiency" in km/kWh equivalent
];

// This function is written against Vehicle — it knows nothing about Car or Truck.
// Yet it produces the correct output for each type.
// Written once, works forever — even with vehicle types added next year.
function describeFleet(vehicles: Vehicle[]): void {
  vehicles.forEach((vehicle, index) => {
    // JavaScript calls the correct override via the prototype chain.
    // No switch/if needed — the OBJECT decides which method runs.
    console.log(`  ${index + 1}. ${vehicle.describe()}`);
  });
}

function calculateFleetCost(vehicles: Vehicle[], distanceKm: number): number {
  // .reduce() calling .fuelCost() — each vehicle responds in its own way.
  return vehicles.reduce((total, v) => total + v.fuelCost(distanceKm), 0);
}

// --- WITHOUT POLYMORPHISM (the bad alternative) ---
// This is what code looks like WITHOUT polymorphism. Notice the switch:

function describeBad(vehicle: Car | Truck | Motorcycle): string {
  // Every time you add ElectricCar or Boat, you must find and edit THIS switch.
  // With 10 vehicle types, this becomes a maintenance nightmare.
  if (vehicle instanceof Car) return `Car: ${vehicle.describe()}`;
  else if (vehicle instanceof Truck) return `Truck: ${vehicle.describe()}`;
  else if (vehicle instanceof Motorcycle) return `Motorcycle: ${vehicle.describe()}`;
  else return "Unknown vehicle"; // always need this fallback — smell!
}

// --- TESTING ---

console.log("✅ Fleet roster (one loop, different describe() per type):");
describeFleet(fleet);

const TRIP_DISTANCE = 300; // km
console.log(`\n💡 Individual trip reports for ${TRIP_DISTANCE}km:`);
fleet.forEach(v => console.log(v.tripReport(TRIP_DISTANCE)));

console.log(`\n📦 Total fleet fuel cost for ${TRIP_DISTANCE}km: $${calculateFleetCost(fleet, TRIP_DISTANCE).toFixed(2)}`);

console.log("\n🐶 New class, zero loop changes — adding a Bus:");
class Bus extends Vehicle {
  private _passengerCapacity: number;
  describe(): string { return `${this._year} ${this._make} Bus (${this._passengerCapacity} seats)`; }
  fuelCost(distanceKm: number): number { return (distanceKm / 6) * 1.05; } // 6km/L diesel
  constructor(make: string, model: string, year: number, capacity: number) {
    super(make, model, year);
    this._passengerCapacity = capacity;
  }
}

// Add Bus to the fleet — describeFleet() and calculateFleetCost() STILL WORK.
// Zero changes needed to the loop functions.
fleet.push(new Bus("Volvo", "9400", 2023, 55));
console.log("  Fleet now has Bus — same loop still works:");
describeFleet(fleet);

console.log("\n❌ Without polymorphism (switch-based) — see how it breaks with new types:");
console.log("  (This approach requires editing switch statements for every new vehicle type)");

// --- EXERCISE ---
// 1. Add an `ElectricCar` class. Its `fuelCost()` calculates electricity cost
//    instead of petrol (use $0.12 per kWh and 6km per kWh efficiency).
//    Add it to `fleet` and confirm the loop still works without any changes.

// 2. Add a `totalCarbonFootprint(vehicles: Vehicle[], km: number): number`
//    function. Add an abstract `carbonPerKm(): number` method to Vehicle.
//    Implement it differently for Car (0.21 kg CO2/km), Truck (0.62), and
//    Motorcycle (0.11). Watch polymorphism handle the rest.

// 3. Rewrite `describeBad()` to use polymorphism instead of instanceof.
//    Hint: you shouldn't need instanceof at all — let the object speak for itself.

/**
 * RUN COMMAND: npx tsx oops/polymorphism/01-what-is-polymorphism.ts
 */
