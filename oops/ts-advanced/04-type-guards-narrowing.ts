export {};

/**
 * ============================================================
 * MODULE 10 — TypeScript-Specific OOP Features
 * FILE 4: Type Guards & Narrowing in OOP
 * ============================================================
 *
 * THE THEORY:
 *   TypeScript's type system tracks what you know about a variable
 *   at each point in the code — this is called "control flow analysis."
 *   Type guards are runtime checks that let the compiler narrow a
 *   broad type (Shape | null) into a specific one (Circle) for the
 *   code that follows the check.
 *
 * THE PROBLEM:
 *   You receive a `Shape` from an API. You need to call `.radius` on
 *   it — but that only exists on `Circle`. Without narrowing, the
 *   compiler (correctly) refuses to compile because the property may
 *   not exist.
 *
 * THE SOLUTION:
 *   Use type guards to prove to the compiler which subtype you have.
 *   After a guard passes, TypeScript narrows the type automatically
 *   — no casting needed.
 *
 * REAL WORLD ANALOGY:
 *   A type guard is like a bouncer checking IDs. Once you're inside
 *   (past the guard), the compiler knows you belong — no need to show
 *   your ID again inside the venue.
 *
 * INTERVIEW ANGLE:
 *   "Type guards make the TypeScript compiler trust your runtime checks.
 *   After the guard, the type is automatically narrowed in that code path
 *   — this is safer than casting because the runtime check actually runs."
 * ============================================================
 */

// --- SHAPE HIERARCHY (discriminated union base) ---

// Each shape carries a `kind` literal — this is the discriminant.
// A discriminant is a field whose value uniquely identifies the subtype.
// The compiler uses it to narrow without any custom guard function.

interface Circle {
  readonly kind: "circle"; // literal type — only the string "circle"
  radius: number;
}

interface Rectangle {
  readonly kind: "rectangle";
  width: number;
  height: number;
}

interface Triangle {
  readonly kind: "triangle";
  base: number;
  height: number;
}

// The union — what you typically receive from an API or database.
type Shape = Circle | Rectangle | Triangle;

// --- TECHNIQUE 1: DISCRIMINATED UNION NARROWING ---
// The compiler understands literal `kind` values and narrows automatically
// inside switch/if branches. No helper function needed.

function area(shape: Shape): number {
  switch (shape.kind) {
    case "circle":
      // TypeScript KNOWS shape is Circle here — shape.radius is safe.
      return Math.PI * shape.radius ** 2;
    case "rectangle":
      // TypeScript KNOWS shape is Rectangle here.
      return shape.width * shape.height;
    case "triangle":
      return 0.5 * shape.base * shape.height;
    // If you add a new shape to the union and forget a case,
    // TypeScript will warn you (exhaustiveness checking below).
  }
}

// Exhaustiveness check — ensures all union members are handled.
// If you add `Hexagon` to the Shape union and miss it in a switch,
// the compiler flags it here because `never` cannot be assigned anything.
function assertNever(value: never): never {
  throw new Error(`Unhandled shape kind: ${JSON.stringify(value)}`);
}

function describe(shape: Shape): string {
  switch (shape.kind) {
    case "circle": return `Circle with radius ${shape.radius}`;
    case "rectangle": return `Rectangle ${shape.width}×${shape.height}`;
    case "triangle": return `Triangle base ${shape.base}, height ${shape.height}`;
    default: return assertNever(shape); // compile error if a case is missing
  }
}

// --- TECHNIQUE 2: USER-DEFINED TYPE GUARD (`is` predicate) ---
// Use when the type you're narrowing doesn't have a discriminant field,
// or when you're working with class instances from external libraries.

// The return type `shape is Circle` is the type predicate.
// It tells TypeScript: "if this function returns true, treat `shape` as Circle."
function isCircle(shape: Shape): shape is Circle {
  return shape.kind === "circle";
}

function isRectangle(shape: Shape): shape is Rectangle {
  return shape.kind === "rectangle";
}

// Practical use: filter an array to a specific subtype.
function getCircles(shapes: Shape[]): Circle[] {
  // .filter with a type guard narrows the array element type automatically.
  return shapes.filter(isCircle);
}

// --- TECHNIQUE 3: `asserts` KEYWORD ---
// An asserting function throws if the value doesn't match,
// and narrows the type after the call — like a type guard but imperative.
// Use this at validation boundaries (API input, user input, config loading).

interface AuthUser {
  id: number;
  email: string;
  token: string;
}

function assertIsAuthUser(val: unknown): asserts val is AuthUser {
  if (
    typeof val !== "object" ||
    val === null ||
    typeof (val as AuthUser).id !== "number" ||
    typeof (val as AuthUser).email !== "string" ||
    typeof (val as AuthUser).token !== "string"
  ) {
    throw new Error("Invalid AuthUser: " + JSON.stringify(val));
  }
  // After this function returns normally, TypeScript narrows `val` to AuthUser
  // at the call site — the caller doesn't need an if-check.
}

// --- TECHNIQUE 4: `satisfies` OPERATOR (TypeScript 4.9+) ---
// `satisfies` checks that a value matches a type WITHOUT widening the type.
// The variable keeps its narrow, literal type while still being validated.

type ColorMap = Record<string, string | [number, number, number]>;

// Without `satisfies`: TypeScript widens palette.red to `string | [number, number, number]`.
// With `satisfies`: palette.red is narrowed to `string`, palette.blue to tuple.
const palette = {
  red: "#ff0000",
  green: "#00ff00",
  blue: [0, 0, 255],
} satisfies ColorMap;

// palette.red is still typed as `string` — .toUpperCase() works without casting.
// palette.blue is still typed as `number[]` — indexing works without casting.

// --- TESTING ---

console.log("\n--- Discriminated Union Narrowing ---");
const shapes: Shape[] = [
  { kind: "circle", radius: 5 },
  { kind: "rectangle", width: 4, height: 6 },
  { kind: "triangle", base: 3, height: 8 },
];

shapes.forEach((s) => {
  console.log(`✅ ${describe(s)} → area: ${area(s).toFixed(2)}`);
});

console.log("\n--- User-Defined Type Guard ---");
const circles = getCircles(shapes);
console.log(`✅ Circles found: ${circles.length}`);
circles.forEach((c) => console.log(`   Circle radius: ${c.radius}`));

const maybeCircle: Shape = { kind: "rectangle", width: 3, height: 3 };
if (isCircle(maybeCircle)) {
  console.log("✅ It's a circle");
} else {
  console.log("❌ Not a circle — isRectangle:", isRectangle(maybeCircle));
}

console.log("\n--- asserts Keyword ---");
const rawInput: unknown = { id: 7, email: "dev@example.com", token: "abc123" };
assertIsAuthUser(rawInput);
// After this line TypeScript knows rawInput is AuthUser — no cast needed.
console.log("✅ Asserted user email:", rawInput.email);

try {
  assertIsAuthUser({ name: "bad payload" });
} catch (e) {
  console.log("✅ Assertion correctly threw:", (e as Error).message);
}

console.log("\n--- satisfies Operator ---");
console.log("✅ palette.red (string):", palette.red.toUpperCase());
console.log("✅ palette.blue (tuple):", palette.blue[2]);

// --- EXERCISE ---
// 1. Add a `Hexagon` shape to the union. Update `area()` and `describe()`.
//    Confirm the compiler flags the missing case before you add it.
//
// 2. Write a generic `isInstanceOf<T>(ctor: new(...a: unknown[]) => T)`
//    type guard factory that returns a `(val: unknown) => val is T` function.
//
// 3. Write an `assertNonEmpty<T>(arr: T[], fieldName: string): asserts arr is [T, ...T[]]`
//    that throws if the array is empty, then use it before accessing arr[0].

/**
 * ============================================================
 * RUN COMMAND: npx tsx oops/ts-advanced/04-type-guards-narrowing.ts
 * ============================================================
 */
