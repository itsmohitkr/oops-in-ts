export {};

/**
 * THE THEORY:
 * Two fundamental ways to model relationships between classes:
 *   - IS-A (Inheritance): A Dog IS-A Animal. Use `extends`.
 *   - HAS-A (Composition): A Car HAS-A Engine. Store as a property.
 *
 * THE PROBLEM:
 * Inheritance seems natural at first — but hierarchies become brittle fast.
 * `Duck extends Bird` works until Penguin arrives and cannot fly.
 * You end up overriding methods to throw errors, which breaks contracts.
 *
 * THE SOLUTION:
 * Model WHAT something IS with interfaces (or shallow inheritance).
 * Model WHAT something HAS/CAN DO with composition.
 * An Employee HAS-A Address, HAS-A PayrollProfile, HAS-A Department.
 *
 * REAL WORLD ANALOGY:
 * A smartphone IS-A device (fine). But a smartphone HAS-A camera, HAS-A battery,
 * HAS-A GPS chip. You don't make Camera extend Smartphone — you compose them.
 *
 * INTERVIEW ANGLE:
 * "Inheritance models identity (what something IS).
 *  Composition models capability (what something HAS or CAN DO).
 *  When in doubt, start with composition — you can always add inheritance later,
 *  but refactoring away from deep hierarchies is painful."
 */

// --- BROKEN INHERITANCE APPROACH ---

// Looks sensible on day 1...
class Bird {
  name: string;
  constructor(name: string) {
    this.name = name;
  }

  // Every Bird can fly... right?
  fly(): string {
    return `${this.name} is flying`;
  }

  eat(): string {
    return `${this.name} is eating`;
  }
}

class Duck extends Bird {
  // Duck CAN fly — this works fine.
  quack(): string {
    return "Quack!";
  }
}

class Penguin extends Bird {
  // PROBLEM: Penguin CANNOT fly. We're forced to override and lie or throw.
  // This violates the Liskov Substitution Principle too.
  fly(): string {
    // Option A: silent lie — returns nonsense
    // Option B: throw new Error("Penguins cannot fly") — breaks callers
    throw new Error(`${this.name} cannot fly! The hierarchy is wrong.`);
  }

  swim(): string {
    return `${this.name} is swimming`;
  }
}

// The hierarchy collapses further: FlyingFish? SwimmingDuck? BatBird?
// Every new animal that partially fits the hierarchy forces awkward overrides.

// --- FIXED COMPOSITION APPROACH ---

// Model capabilities as interfaces — mix and match freely
interface Flyable {
  fly(): string;
}

interface Swimmable {
  swim(): string;
}

interface Quackable {
  quack(): string;
}

// A generic animal base — only shared, universal traits
class Animal {
  constructor(public readonly name: string) {}

  eat(): string {
    return `${this.name} is eating`;
  }
}

// ComposedDuck picks exactly the capabilities it needs
class ComposedDuck extends Animal implements Flyable, Swimmable, Quackable {
  fly(): string {
    return `${this.name} flaps its wings and flies`;
  }
  swim(): string {
    return `${this.name} paddles through the water`;
  }
  quack(): string {
    return "Quack!";
  }
}

// ComposedPenguin only implements what it actually CAN do
class ComposedPenguin extends Animal implements Swimmable {
  swim(): string {
    return `${this.name} rockets through the water`;
  }
  // No fly() — and TypeScript won't complain because we never promised it
}

// --- EMPLOYEE COMPOSITION EXAMPLE ---
// Real-world: an Employee is a complex aggregate of separate concerns.
// Each concern can change independently (HR changes address rules,
// Finance changes payroll, Org chart changes departments).

interface Address {
  street: string;
  city: string;
  country: string;
}

interface PayrollProfile {
  salary: number;
  currency: string;
  paymentMethod: "bank_transfer" | "check";
}

interface Department {
  name: string;
  costCenter: string;
}

// Employee HAS-A address, HAS-A payroll profile, HAS-A department.
// Each can be updated, versioned, or replaced without touching Employee's core.
class Employee {
  constructor(
    public readonly id: string,
    public readonly fullName: string,
    // Each concern is owned separately — easy to update one without touching others
    public address: Address,
    public payroll: PayrollProfile,
    public department: Department
  ) {}

  getSummary(): string {
    return (
      `${this.fullName} | ${this.department.name} | ` +
      `${this.payroll.currency}${this.payroll.salary} | ` +
      `${this.address.city}, ${this.address.country}`
    );
  }

  // Finance requests a raise — only payroll changes, nothing else
  updateSalary(newSalary: number): void {
    this.payroll = { ...this.payroll, salary: newSalary };
  }
}

// --- TESTING ---

const duck = new ComposedDuck("Donald");
const penguin = new ComposedPenguin("Pingu");

console.log("✅ Duck fly:", duck.fly());
console.log("✅ Duck swim:", duck.swim());
console.log("✅ Duck quack:", duck.quack());
console.log("✅ Penguin swim:", penguin.swim());
// penguin.fly() — TypeScript error at compile time. Correct behavior enforced by types.
console.log("❌ Penguin.fly() is not available — TypeScript prevents the call at compile time");

const emp = new Employee(
  "EMP-001",
  "Priya Sharma",
  { street: "123 MG Road", city: "Bengaluru", country: "India" },
  { salary: 120000, currency: "₹", paymentMethod: "bank_transfer" },
  { name: "Engineering", costCenter: "CC-42" }
);

console.log("📦 Employee:", emp.getSummary());
emp.updateSalary(135000);
console.log("💡 After raise:", emp.getSummary());

// --- EXERCISE ---
// 1. Create a `Robot` class that HAS-A `BatteryUnit` and `MotorSystem`.
//    Battery tracks charge level; Motor tracks speed. Neither should extend the other.
//
// 2. Model a `SmartPhone` using composition:
//    HAS-A Camera (resolution, takePhoto()), HAS-A GPS (coordinates, getLocation()),
//    HAS-A Battery (capacity, charge()). Show how each component evolves independently.
//
// 3. Fix this broken hierarchy: `Square extends Rectangle` —
//    setting width on a Square must also set height, which breaks Rectangle's contract.
//    Use composition + a shared `IShape` interface instead.

/**
 * RUN COMMAND: npx tsx oops/composition/01-has-a-vs-is-a.ts
 */
