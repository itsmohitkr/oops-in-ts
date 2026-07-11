export {};

/**
 * THE THEORY:
 * The Decorator pattern (GoF structural pattern) attaches additional responsibilities
 * to an object DYNAMICALLY by wrapping it in another object that has the same interface.
 * Decorators are an alternative to subclassing for extending functionality.
 *
 * THE PROBLEM:
 * You have an `Espresso` class. You want espresso with milk. Espresso with sugar.
 * Espresso with milk AND sugar AND whip. Handling every combination via subclasses
 * explodes exponentially: `EspressoWithMilk`, `EspressoWithSugar`,
 * `EspressoWithMilkAndSugar`, `EspressoWithMilkAndSugarAndWhip`...
 * That's 2^N subclasses for N add-ons. Not scalable.
 *
 * THE SOLUTION:
 * Make decorators implement the same interface as the thing they wrap.
 * A decorator holds a reference to the wrapped component and adds behavior
 * before or after delegating to it. You can STACK decorators like Russian dolls —
 * each layer adds its contribution without any layer knowing about the others.
 *
 * REAL WORLD ANALOGY:
 * Layers of clothing. Your base layer (the core object) keeps you warm.
 * You add a sweater (decorator) — now you're warmer. Add a jacket (another decorator)
 * — warmer still. Each layer wraps the previous one and adds to it. You can
 * put them on in any combination. The person underneath never changes.
 *
 * CRITICAL DISTINCTION — Two very different things share the word "decorator":
 * 1. GoF Decorator Pattern (THIS FILE): composition-based, runtime behavior addition.
 *    Works in any OOP language. No special syntax needed.
 *
 * 2. TypeScript @Decorator syntax (e.g., `@Injectable`, `@Column`):
 *    A LANGUAGE FEATURE that adds metadata and can modify class definitions
 *    at compile time. Used heavily in Angular, NestJS, TypeORM.
 *    These are fundamentally different from the GoF pattern — they're
 *    closer to Java annotations than to this wrapping pattern.
 *
 * INTERVIEW ANGLE:
 * "The Decorator pattern adds responsibilities to objects at runtime — it's more
 * flexible than subclassing because you can mix and stack decorators in any
 * combination. The key constraint: the decorator MUST implement the same interface
 * as its component so the client can use either transparently."
 */

// --- THE COMPONENT INTERFACE ---
// CRITICAL: Every decorator MUST implement this same interface.
// This is what makes them stackable and interchangeable with the real objects.

interface IBeverage {
  getDescription(): string;
  getCost(): number; // cost in cents to avoid floating-point fun
}

// --- CONCRETE COMPONENTS (the "base" beverages) ---
// These are the core objects that decorators will wrap.

class Espresso implements IBeverage {
  getDescription(): string {
    return "Espresso";
  }
  getCost(): number {
    return 250; // $2.50
  }
}

class Cappuccino implements IBeverage {
  getDescription(): string {
    return "Cappuccino";
  }
  getCost(): number {
    return 350; // $3.50
  }
}

class HouseCoffee implements IBeverage {
  getDescription(): string {
    return "House Blend Coffee";
  }
  getCost(): number {
    return 150; // $1.50
  }
}

// --- BASE DECORATOR ---
// An abstract class that implements IBeverage by delegating to a wrapped component.
// All concrete decorators extend this — they get the delegation for free and only
// need to override the methods where they want to add behavior.

abstract class BeverageDecorator implements IBeverage {
  // The wrapped beverage. It could be a concrete component OR another decorator.
  // This is the heart of the pattern: a decorator wraps anything that is an IBeverage.
  protected readonly wrappedBeverage: IBeverage;

  constructor(beverage: IBeverage) {
    this.wrappedBeverage = beverage;
  }

  // Default delegation — subclasses override these to add their contribution
  getDescription(): string {
    return this.wrappedBeverage.getDescription();
  }

  getCost(): number {
    return this.wrappedBeverage.getCost();
  }
}

// --- CONCRETE DECORATORS ---
// Each wraps an IBeverage, adds something to cost/description,
// and still satisfies the IBeverage interface.

class MilkDecorator extends BeverageDecorator {
  getDescription(): string {
    // Extend the wrapped description rather than replacing it
    return this.wrappedBeverage.getDescription() + ", Milk";
  }

  getCost(): number {
    // Add our cost to whatever the wrapped beverage costs
    return this.wrappedBeverage.getCost() + 30; // +$0.30
  }
}

class SugarDecorator extends BeverageDecorator {
  getDescription(): string {
    return this.wrappedBeverage.getDescription() + ", Sugar";
  }

  getCost(): number {
    return this.wrappedBeverage.getCost() + 10; // +$0.10
  }
}

class WhipDecorator extends BeverageDecorator {
  getDescription(): string {
    return this.wrappedBeverage.getDescription() + ", Whipped Cream";
  }

  getCost(): number {
    return this.wrappedBeverage.getCost() + 50; // +$0.50
  }
}

class VanillaSyrupDecorator extends BeverageDecorator {
  getDescription(): string {
    return this.wrappedBeverage.getDescription() + ", Vanilla Syrup";
  }

  getCost(): number {
    return this.wrappedBeverage.getCost() + 75; // +$0.75
  }
}

// --- UTILITY: Format as dollars ---
function formatPrice(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

// --- TESTING ---

console.log("=== GoF Decorator Pattern: Coffee Shop Pricing ===\n");

// Simple espresso — no decorators
const plainEspresso = new Espresso();
console.log(`✅ Plain: ${plainEspresso.getDescription()} → ${formatPrice(plainEspresso.getCost())}`);

// Stacking: Espresso + Milk
// Read from inside out: Espresso is wrapped by MilkDecorator
const espressoWithMilk = new MilkDecorator(new Espresso());
console.log(`✅ With milk: ${espressoWithMilk.getDescription()} → ${formatPrice(espressoWithMilk.getCost())}`);

// Stacking two decorators: WhipDecorator wraps MilkDecorator wraps Espresso
// The call chain: WhipDecorator.getCost() → MilkDecorator.getCost() → Espresso.getCost()
const fancy = new WhipDecorator(new MilkDecorator(new Espresso()));
console.log(`✅ Fancy: ${fancy.getDescription()} → ${formatPrice(fancy.getCost())}`);

// Three decorators — any order, any combination
const theLuxury = new VanillaSyrupDecorator(new WhipDecorator(new MilkDecorator(new Cappuccino())));
console.log(`✅ The Luxury: ${theLuxury.getDescription()} → ${formatPrice(theLuxury.getCost())}`);

// Double sugar (applying the same decorator twice is perfectly valid)
const doubleSugar = new SugarDecorator(new SugarDecorator(new HouseCoffee()));
console.log(`✅ Double Sugar: ${doubleSugar.getDescription()} → ${formatPrice(doubleSugar.getCost())}`);

// The client function — works with ANY IBeverage, decorated or not
function printOrder(beverage: IBeverage): void {
  console.log(`📦 Order: "${beverage.getDescription()}" | Total: ${formatPrice(beverage.getCost())}`);
}

console.log("\n--- Client function works with any IBeverage ---");
printOrder(new Espresso());
printOrder(new WhipDecorator(new MilkDecorator(new HouseCoffee())));

// Type safety: the decorated object is still an IBeverage — TypeScript is happy
const beverage: IBeverage = new WhipDecorator(new Espresso());
console.log(`\n✅ Decorated object satisfies IBeverage: ${beverage.getDescription()}`);

// --- EXERCISE ---
// 1. Add an `OatMilkDecorator` that costs $0.60 extra. Notice you don't touch any
//    existing class to do this — that's the Open/Closed Principle in action.
//
// 2. Add a `DecafDecorator` that appends "(Decaf)" to the description but doesn't
//    change the price. This shows decorators can modify description without cost.
//
// 3. Build a `CoffeeOrderParser` function that takes a string array of add-ons
//    (e.g., ["milk", "sugar", "whip"]) and programmatically stacks the right
//    decorators onto a base beverage using a loop and a Map.

/**
 * RUN COMMAND: npx tsx oops/design-patterns/structural/01-decorator-pattern.ts
 */
