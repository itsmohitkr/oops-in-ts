export {};
/**
 * LESSON 03: Abstract Classes (Master Guide)
 * 
 * Concept: An 'abstract' class is a strict template. It is meant to be a base 
 * for other classes but is too incomplete to exist on its own.
 * 
 * --- THEORY: ABSTRACT CLASS vs INTERFACE ---
 * 1. Relationship: Abstract = "IS-A" | Interface = "CAN-DO"
 * 2. Implementation: Abstract can have logic/code | Interface cannot.
 * 3. State: Abstract can have variables/constructor | Interface cannot.
 */

// --- 1. MULTI-LEVEL ABSTRACTION ---
abstract class Creature {
    abstract breathe(): void;
}

abstract class Mammal extends Creature {
    abstract giveBirth(): void;
}

// --- 2. THE CONCRETE CLASS ---
abstract class Employee extends Mammal {
    abstract role: string; 
    constructor(public name: string, protected empId: number) {
        super();
    }

    abstract calculateMonthlyPay(): number;

    displayInfo() {
        console.log(`[${this.role}] ID: ${this.empId} | Name: ${this.name}`);
    }
}

class FullTimeEmployee extends Employee {
    role: string = "Full-Time";
    constructor(name: string, id: number, private salary: number) {
        super(name, id);
    }
    
    override breathe() { console.log("Lungs breathing..."); }
    override giveBirth() { console.log("Live birth..."); }
    override calculateMonthlyPay(): number { return this.salary; }
}

// --- 3. PROTECTED CONSTRUCTOR ---
abstract class Component {
    protected constructor(public id: string) {}
}

class Button extends Component {
    constructor(id: string, public label: string) {
        super(id);
    }
}

// --- TESTING ---
console.log("Running: 03-abstract-classes.ts (Full Master Lesson)");
const john = new FullTimeEmployee("John Doe", 101, 5000);
john.displayInfo();
john.breathe();

const btn = new Button("btn_1", "Submit");
console.log(`Button ID: ${btn.id}`);
