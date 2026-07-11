export {};

/**
 * POLYMORPHISM WITH ABSTRACT CLASSES
 * ====================================
 *
 * THE THEORY:
 * Abstract classes are the ideal enforcer of polymorphic contracts. They say:
 * "Every class in my family MUST implement these methods — no exceptions."
 * Unlike a base class with empty method bodies (which compiles even if a child
 * forgets to override), abstract methods produce a COMPILE ERROR if a subclass
 * fails to implement them. This makes abstract classes safer and more explicit.
 *
 * THE PROBLEM:
 * If you use a regular class with empty or default method bodies as a base,
 * a forgetful developer can create a subclass that doesn't override the method
 * — and the code silently uses the empty default. You only discover the bug
 * at runtime, not at the type-checking stage.
 *
 * THE SOLUTION:
 * Use `abstract` for:
 * - The class itself, when it should never be directly instantiated.
 * - Each method that MUST be custom-implemented by every subclass.
 * Keep non-abstract (concrete) methods for shared logic that all children use.
 * Standalone utility functions like `calculateTotalArea(shapes: Shape[])` never
 * need to change — they're written against the abstract type, not the concrete ones.
 *
 * REAL WORLD ANALOGY:
 * Think of a tax form template. The template defines WHICH fields every taxpayer
 * must fill in (abstract methods). How you fill in "total deductions" differs
 * for a salaried employee vs a self-employed person vs a retiree (implementations).
 * The person processing the forms never needs to change their procedure —
 * they just read the same fields from every form (polymorphic function).
 *
 * INTERVIEW ANGLE:
 * "The power of polymorphism via abstract classes is that calculateTotalArea()
 * never changes, even when you add a Pentagon class next year. The function
 * is closed for modification but open for extension — that's the Open/Closed
 * Principle, and abstract classes enforce it at the compiler level."
 */

// --- THE ABSTRACT BASE CLASS: SHAPE ---

// `abstract` before `class` means you CANNOT write `new Shape()`.
// Shape is a concept, not a concrete thing. You only create specific shapes.
abstract class Shape {
  // This property is shared by all shapes — concrete, not abstract.
  protected _color: string;

  constructor(color: string = "black") {
    this._color = color;
  }

  // ABSTRACT METHODS — no body, no default. Every subclass MUST provide these.
  // If a subclass doesn't implement `area()`, TypeScript throws a compile error.
  // This is the guarantee that regular base classes cannot give you.
  abstract area(): number;
  abstract perimeter(): number;

  // Abstract method for a human-readable shape name — each shape knows its name.
  abstract shapeName(): string;

  // CONCRETE METHOD — shared logic, not overridden.
  // Uses `this.area()` and `this.shapeName()` — which version runs?
  // The subclass's version, dispatched at runtime. Polymorphism inside the base class.
  describe(): string {
    return (
      `${this._color} ${this.shapeName()} | ` +
      `Area: ${this.area().toFixed(2)} | ` +
      `Perimeter: ${this.perimeter().toFixed(2)}`
    );
  }

  // Concrete utility — useful for all shapes, implemented once.
  isLargerThan(other: Shape): boolean {
    return this.area() > other.area();
  }

  // Concrete method that calls the abstract `area()` — legal because by the
  // time any object is created, it WILL have an implementation of area().
  scaledArea(factor: number): number {
    return this.area() * (factor * factor);
  }
}

// --- CONCRETE IMPLEMENTATIONS ---

class Circle extends Shape {
  private _radius: number;

  constructor(radius: number, color?: string) {
    super(color);
    if (radius <= 0) throw new Error("Radius must be positive");
    this._radius = radius;
  }

  // Must implement all abstract methods or TypeScript will refuse to compile.
  area(): number {
    return Math.PI * this._radius * this._radius;
  }

  perimeter(): number {
    return 2 * Math.PI * this._radius; // circumference
  }

  shapeName(): string {
    return `Circle(r=${this._radius})`;
  }

  // Circle-specific method — not on Shape, only available via Circle reference.
  diameter(): number {
    return this._radius * 2;
  }
}

class Rectangle extends Shape {
  private _width: number;
  private _height: number;

  constructor(width: number, height: number, color?: string) {
    super(color);
    this._width = width;
    this._height = height;
  }

  area(): number {
    return this._width * this._height;
  }

  perimeter(): number {
    return 2 * (this._width + this._height);
  }

  shapeName(): string {
    return `Rectangle(${this._width}x${this._height})`;
  }

  isSquare(): boolean {
    return this._width === this._height;
  }
}

class Triangle extends Shape {
  private _a: number; // side lengths
  private _b: number;
  private _c: number;

  constructor(a: number, b: number, c: number, color?: string) {
    super(color);
    // Validate triangle inequality theorem — a real geometric constraint.
    if (a + b <= c || a + c <= b || b + c <= a) {
      throw new Error(`Invalid triangle sides: ${a}, ${b}, ${c}`);
    }
    this._a = a;
    this._b = b;
    this._c = c;
  }

  area(): number {
    // Heron's formula — works for any triangle given three sides.
    const s = this.perimeter() / 2; // semi-perimeter
    return Math.sqrt(s * (s - this._a) * (s - this._b) * (s - this._c));
  }

  perimeter(): number {
    return this._a + this._b + this._c;
  }

  shapeName(): string {
    return `Triangle(${this._a}, ${this._b}, ${this._c})`;
  }
}

// --- STANDALONE UTILITY FUNCTIONS — THE PAYOFF OF POLYMORPHISM ---

// This function was written before Triangle existed.
// It works with Circle, Rectangle, Triangle — and any future shape.
// It will NEVER need to change. That is the Open/Closed Principle.
function calculateTotalArea(shapes: Shape[]): number {
  return shapes.reduce((total, shape) => total + shape.area(), 0);
}

function calculateTotalPerimeter(shapes: Shape[]): number {
  return shapes.reduce((total, shape) => total + shape.perimeter(), 0);
}

// Sorts shapes by area — works for any mix of shapes, any order, any count.
function sortByArea(shapes: Shape[]): Shape[] {
  // Creates a sorted copy — does not mutate the original array.
  return [...shapes].sort((a, b) => a.area() - b.area());
}

function findLargestShape(shapes: Shape[]): Shape | null {
  if (shapes.length === 0) return null;
  return shapes.reduce((largest, shape) =>
    shape.area() > largest.area() ? shape : largest
  );
}

// A function that filters out shapes below a minimum area threshold.
// Written against Shape — works for any concrete type.
function filterByMinArea(shapes: Shape[], minArea: number): Shape[] {
  return shapes.filter(s => s.area() >= minArea);
}

// --- TESTING ---

const shapes: Shape[] = [
  new Circle(5, "red"),
  new Rectangle(8, 6, "blue"),
  new Triangle(3, 4, 5, "green"),    // right triangle — area should be 6
  new Circle(3, "yellow"),
  new Rectangle(10, 10, "purple"),   // square
];

console.log("✅ All shapes described (polymorphic describe()):");
shapes.forEach(s => console.log(" ", s.describe()));

console.log(`\n📦 Total area of all shapes: ${calculateTotalArea(shapes).toFixed(2)}`);
console.log(`📦 Total perimeter: ${calculateTotalPerimeter(shapes).toFixed(2)}`);

console.log("\n💡 Sorted by area (smallest to largest):");
sortByArea(shapes).forEach(s => console.log(`  ${s.shapeName()} — ${s.area().toFixed(2)}`));

const largest = findLargestShape(shapes);
console.log(`\n✅ Largest shape: ${largest?.describe()}`);

console.log("\n💡 isLargerThan (polymorphic comparison):");
const circle = new Circle(5);
const rect = new Rectangle(8, 6);
console.log(`  Circle(r=5) larger than Rectangle(8x6)? ${circle.isLargerThan(rect)}`);

console.log("\n📦 scaledArea — uses abstract area() under the hood:");
console.log(`  Circle(r=5) area at 2x scale: ${circle.scaledArea(2).toFixed(2)}`);

console.log("\n🐶 Adding Hexagon — zero changes to utility functions:");
// A new shape — none of the utility functions above were modified.
class Hexagon extends Shape {
  private _side: number;
  constructor(side: number, color?: string) { super(color); this._side = side; }
  area(): number { return (3 * Math.sqrt(3) / 2) * this._side * this._side; }
  perimeter(): number { return 6 * this._side; }
  shapeName(): string { return `Hexagon(side=${this._side})`; }
}
const hexagon = new Hexagon(7, "orange");
shapes.push(hexagon);
console.log(`  Hexagon added. New total area: ${calculateTotalArea(shapes).toFixed(2)}`);
console.log(`  New largest: ${findLargestShape(shapes)?.shapeName()}`);

console.log("\n❌ Abstract class cannot be instantiated:");
// new Shape(); // Compile error: Cannot create an instance of an abstract class.
console.log("  new Shape() would be a compile-time error — abstract enforces this.");

// --- EXERCISE ---
// 1. Add a `Ellipse` class with `_radiusX` and `_radiusY`. Area = π × rx × ry.
//    Perimeter can use Ramanujan's approximation. Add it to `shapes` and verify
//    all utility functions handle it without modification.

// 2. Add an abstract method `draw(): string` to Shape that returns an ASCII
//    art representation (or just a description like "Drawing a circle...").
//    Add implementations in Circle and Rectangle. Notice that adding an
//    abstract method forces ALL existing subclasses to implement it immediately.

// 3. Write a `groupBySize(shapes: Shape[]): { small: Shape[], large: Shape[] }`
//    function that splits shapes into small (area < 50) and large (area >= 50).
//    It should be written against Shape — no instanceof anywhere.

/**
 * RUN COMMAND: npx tsx oops/polymorphism/03-polymorphism-with-abstract.ts
 */
