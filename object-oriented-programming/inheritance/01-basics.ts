export {};
/**
 * LESSON 01: Inheritance Basics & Summary
 * 
 * Concept: Inheritance allows a "Child" class to take all features from a "Parent" class.
 * It represents an "is-a" relationship (e.g., a Car IS-A Vehicle).
 * 
 * Keywords: 
 * 1. 'extends': Used to inherit from a class.
 * 2. 'super()': Used to call the constructor of the parent class.
 * 3. 'instanceof': Used to check the relationship between objects and classes.
 */

class Vehicle {
    constructor(
        public brand: string, 
        protected model: string, // Accessible in children, hidden from outside
        public year: number
    ) {}

    public displayInfo(): void {
        console.log(`Vehicle: ${this.year} ${this.brand} ${this.model}`);
    }

    public startEngine(): void {
        console.log(`The ${this.brand} engine is starting...`);
    }
}

class Car extends Vehicle {
    constructor(brand: string, model: string, year: number, public numDoors: number) {
        super(brand, model, year); // Must call parent constructor
    }

    public openTrunk(): void {
        console.log("Trunk is now open. 📦");
    }
}

// --- TESTING ---
console.log("Running: 01-basics.ts (Consolidated)");
const myCar = new Car("Tesla", "Model S", 2024, 4);

myCar.displayInfo();  // Inherited
myCar.startEngine();  // Inherited
myCar.openTrunk();    // Child's own

console.log("Is it a Vehicle?", myCar instanceof Vehicle); // true
