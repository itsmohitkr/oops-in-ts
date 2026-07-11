export { };

/**
 * LESSON 07: Abstract Classes — Enforced Contracts via Inheritance
 *
 * --- THE THEORY ---
 * An abstract class cannot be directly instantiated — it exists only to be
 * extended. It can contain both fully-implemented methods (shared code that all
 * children inherit) AND abstract methods (requirements that EVERY child class
 * MUST implement or TypeScript will not compile). It combines code reuse with
 * contract enforcement in one construct.
 *
 * --- THE PROBLEM ---
 * Without abstract, a base `Employee` class could have:
 *   calculateMonthlyPay() { return 0; }
 * A child class might forget to override it — silently paying every employee ₹0.
 * No compiler warning, no runtime error on the class itself. The bug surfaces
 * only when payroll is processed. Abstract prevents this entirely.
 *
 * --- THE SOLUTION ---
 * Marking `calculateMonthlyPay()` as `abstract` removes the default implementation.
 * TypeScript will NOT compile if any concrete child class fails to provide its own
 * version. The contract is enforced at build time — before the code can run.
 *
 * --- REAL WORLD ANALOGY ---
 * A job contract (abstract class) states: "you MUST submit a monthly report"
 * (abstract method). The company provides a laptop and office access (concrete
 * methods — shared for all employees). Each employee writes the report in their
 * own way, but skipping it triggers a contract violation before work even starts.
 *
 * --- INTERVIEW ANGLE ---
 * "When would you use an abstract class over an interface?"
 * → Use abstract class when you need BOTH shared implementation (concrete methods
 *   for code reuse) AND enforced contracts (abstract methods). The abstract class
 *   models an IS-A relationship with partial implementation.
 * → Use interface when you only need the contract — no shared code, no IS-A.
 *   A class can implement many interfaces but extend only one abstract class.
 */

// --- 1. THE SIMPLE EXAMPLE: Shapes ---
// We know every shape has an area, but we don't know the formula for a "generic" shape.
// So we make it 'abstract' — forcing each specific shape to define its own formula.

abstract class Shape {
    constructor(public name: string) { }

    // Abstract method: No body { }, only a signature.
    abstract getArea(): number;

    // Concrete method: Shared logic for all shapes.
    display(): void {
        console.log(`📐 Shape: ${this.name} | Area: ${this.getArea()} units²`);
    }
}

class Circle extends Shape {
    constructor(public radius: number) {
        super("Circle");
    }

    override getArea(): number {
        return Math.PI * this.radius ** 2;
    }
}

class Square extends Shape {
    constructor(public side: number) {
        super("Square");
    }

    override getArea(): number {
        return this.side * this.side;
    }
}

// --- 2. MULTI-LEVEL ABSTRACT HIERARCHY ---

abstract class Creature {
    abstract breathe(): void;  // every creature must breathe somehow
}

abstract class Mammal extends Creature {
    abstract giveBirth(): void;  // every mammal must give live birth
    // breathe() is still abstract here — Mammal adds a requirement but satisfies none
}

// --- THE DOMAIN: Employee ---
// Employee extends Mammal (adds domain-specific abstract requirements)
// and also provides a CONCRETE method (shared behavior for free).

abstract class Employee extends Mammal {
    abstract readonly role: string;          // every employee has a role label
    abstract calculateMonthlyPay(): number;  // every employee pays differently

    constructor(
        public readonly name: string,
        protected readonly empId: number
    ) {
        super();
    }

    // Concrete method — shared by ALL employees, implemented once here.
    // No child needs to rewrite this.
    displayInfo(): void {
        console.log(
            `[${this.role}] ID: ${this.empId} | Name: ${this.name} | ` +
            `Monthly Pay: ₹${this.calculateMonthlyPay().toLocaleString()}`
        );
    }
}

// --- CONCRETE CLASS 1: FullTimeEmployee ---
// Must implement ALL abstract requirements: breathe, giveBirth, role, calculateMonthlyPay

class FullTimeEmployee extends Employee {
    readonly role = "Full-Time";

    constructor(name: string, id: number, private readonly monthlySalary: number) {
        super(name, id);
    }

    override breathe(): void {
        console.log(`💡 ${this.name} breathes via lungs.`);
    }

    override giveBirth(): void {
        console.log(`💡 ${this.name} gives live birth.`);
    }

    override calculateMonthlyPay(): number {
        return this.monthlySalary;  // fixed salary — straightforward
    }
}

// --- CONCRETE CLASS 2: ContractEmployee ---
// Same abstract requirements, completely different calculateMonthlyPay logic.

class ContractEmployee extends Employee {
    readonly role = "Contractor";

    constructor(
        name: string,
        id: number,
        private readonly hourlyRate: number,
        private readonly hoursWorked: number
    ) {
        super(name, id);
    }

    override breathe(): void {
        console.log(`💡 ${this.name} breathes via lungs.`);
    }

    override giveBirth(): void {
        console.log(`💡 ${this.name} gives live birth.`);
    }

    override calculateMonthlyPay(): number {
        // Pay is variable — depends on hours actually worked this month
        return this.hourlyRate * this.hoursWorked;
    }
}

// --- PROTECTED CONSTRUCTOR PATTERN ---
// An abstract class with a protected constructor forces ALL instantiation
// through a subclass — you cannot call new Component() from outside.

abstract class Component {
    protected constructor(public readonly id: string) { }

    abstract render(): string;
}

class Button extends Component {
    constructor(id: string, public readonly label: string) {
        super(id);
    }

    override render(): string {
        return `<button id="${this.id}">${this.label}</button>`;
    }
}

// --- TESTING ---

console.log("=== Simple Example: Shapes ===\n");
const myCircle = new Circle(5);
const mySquare = new Square(10);

myCircle.display(); // 📐 Shape: Circle | Area: 78.53... units²
mySquare.display(); // 📐 Shape: Square | Area: 100 units²

console.log("\n=== Shared method (displayInfo) — same code, different pay ===\n");

const john = new FullTimeEmployee("John Doe", 101, 75000);
const priya = new ContractEmployee("Priya Shah", 102, 500, 120); // 500/hr × 120 hrs

john.displayInfo();   // uses shared displayInfo() — different pay via abstract method
priya.displayInfo();  // same shared method — polymorphism at work

console.log("\n=== Abstract method enforces different implementations ===\n");
console.log(`✅ John's pay:  ₹${john.calculateMonthlyPay().toLocaleString()} (fixed)`);
console.log(`✅ Priya's pay: ₹${priya.calculateMonthlyPay().toLocaleString()} (hours × rate)`);

console.log("\n=== Biological contract (multi-level abstract) ===\n");
john.breathe();
john.giveBirth();

console.log("\n=== Component with protected constructor ===\n");
const submitBtn = new Button("btn-submit", "Submit Form");
console.log(`📦 Rendered: ${submitBtn.render()}`);
// new Component("x"); // ❌ Constructor of class 'Component' is protected.

// --- EXERCISE ---
// Try these on your own:
// 1. Add a `PartTimeEmployee extends Employee` with `hoursPerWeek` and `hourlyRate`.
//    Calculate monthly pay as hourlyRate × hoursPerWeek × 4.
// 2. Add an abstract `generatePayslip(): string` to Employee. Implement it in all
//    three concrete classes with a formatted string showing the pay breakdown.
// 3. Add a `Department` class that holds `Employee[]`. Add a `totalMonthlyCost(): number`
//    method that loops over all employees and sums their `calculateMonthlyPay()` values.
//    Notice you never need to know whether they are full-time or contractors.

/**
 * RUN COMMAND:
 * npx tsx oops/inheritance/03-abstract-classes.ts
 */
