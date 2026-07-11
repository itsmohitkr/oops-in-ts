export {};

/**
 * THE THEORY:
 * `interface` and `type` can often be used interchangeably, but they have
 * meaningful differences in capability and intent. This is the single most
 * asked TypeScript interview topic — knowing the nuances signals that you
 * understand the language deeply, not just syntactically.
 *
 * THE PROBLEM:
 * Developers cargo-cult one or the other without understanding why.
 * This leads to using `type` for class contracts (missing declaration merging),
 * or using `interface` for union types (which is impossible — a compile error).
 *
 * THE SOLUTION:
 * Understand every concrete difference, then apply the right tool intentionally.
 * Rule of thumb:
 *   - Use `interface` for OOP class contracts and when you want extensibility
 *   - Use `type` for unions, intersections, mapped types, and utility types
 *
 * REAL WORLD ANALOGY:
 * A hammer and a screwdriver both drive things into wood, but one is right for
 * nails and one is right for screws. Knowing which to reach for prevents damage.
 *
 * INTERVIEW ANGLE:
 * "Both compile away at runtime — there is zero performance difference. TypeScript
 * erases all type information before emitting JavaScript. The choice is purely
 * about intent, capability, and maintainability."
 */

// ============================================================
// DIFFERENCE 1: DECLARATION MERGING
// Only `interface` supports merging. `type` does not — redeclaring a type alias
// is a compile error. Declaration merging is what allows DefinitelyTyped to
// augment third-party library types.
// ============================================================

// --- INTERFACE: merging works ---
interface IWindow {
  title: string;
}
interface IWindow {
  width: number; // TypeScript merges this with the declaration above
}
// Now IWindow requires BOTH `title` and `width` — the two blocks are unified.
const win: IWindow = { title: "Dashboard", width: 1440 };

// --- TYPE: redeclaration is a compile error ---
// type TWindow = { title: string };
// type TWindow = { width: number }; // ❌ Error: Duplicate identifier 'TWindow'

// ============================================================
// DIFFERENCE 2: UNION TYPES
// Only `type` can represent a union. You cannot express `A | B` with `interface`.
// Unions are essential for modelling "this value is one of several alternatives."
// ============================================================

// --- TYPE: union works ---
type TPaymentMethod = "credit_card" | "paypal" | "crypto"; // ✅

// --- INTERFACE: no union syntax exists ---
// interface IPaymentMethod = "credit_card" | "paypal"; // ❌ Syntax error

// ============================================================
// DIFFERENCE 3: INTERSECTION vs EXTENDS
// Both achieve combining shapes, but with subtly different behaviour on conflicts.
// `extends` errors if a property type conflict exists.
// `&` intersection silently produces `never` for conflicting property types.
// ============================================================

interface ITimestamped {
  createdAt: Date;
}

interface IOwned {
  ownerId: string;
}

// --- INTERFACE: extending multiple interfaces (like multiple inheritance for shape) ---
interface IDocument extends ITimestamped, IOwned {
  title: string;
  body: string;
}

// --- TYPE: intersection achieves the same result ---
type TDocument = ITimestamped &
  IOwned & {
    title: string;
    body: string;
  };

// Both produce the same shape — the difference surfaces with conflicting prop types.

// ============================================================
// DIFFERENCE 4: MAPPED TYPES AND CONDITIONAL TYPES
// These advanced features are only available with `type`, not `interface`.
// They let you derive new types from existing ones programmatically.
// ============================================================

// --- TYPE: mapped type — make all properties optional ---
// This is how TypeScript's built-in `Partial<T>` utility type is implemented internally.
type TPartialDocument = {
  [K in keyof TDocument]?: TDocument[K]; // maps every key of TDocument to optional
};

// --- TYPE: conditional type — pick based on shape ---
type TIsArray<T> = T extends any[] ? "yes" : "no";
type CheckString = TIsArray<string>;   // "no"
type CheckArray  = TIsArray<string[]>; // "yes"

// --- INTERFACE: cannot express mapped or conditional logic ---
// interface IPartialDocument { [K in keyof IDocument]?: IDocument[K]; } // ❌ Syntax error

// ============================================================
// DIFFERENCE 5: CLASS `implements` — WORKS WITH BOTH
// This is often cited as an interface-only feature, but `type` aliases also work
// with `implements` as long as the type describes an object shape (not a union).
// ============================================================

type TReportable = {
  generateReport(): string;
};

interface IExportable {
  exportAsPdf(): Buffer;
}

// A class can implement a `type` alias OR an `interface` — no difference here
class Invoice implements TReportable, IExportable {
  constructor(private amount: number, private recipient: string) {}

  generateReport(): string {
    return `Invoice for ${this.recipient}: $${this.amount}`;
  }

  exportAsPdf(): Buffer {
    // Real implementation would use a PDF library
    return Buffer.from(`PDF: ${this.generateReport()}`);
  }
}

// ============================================================
// DIFFERENCE 6: TUPLES AND PRIMITIVE ALIASES
// `type` can alias any TypeScript type including primitives and tuples.
// `interface` can only describe object shapes.
// ============================================================

type TCoordinate = [number, number];           // tuple — interface can't do this
type TUserId = string;                         // primitive alias — interface can't do this
type TCallback = (event: string) => void;      // function alias — interface can (with different syntax)

// ============================================================
// PRACTICAL SIDE-BY-SIDE: USER DOMAIN
// ============================================================

// Use interface for the class contract — it's what interfaces are designed for
interface IUser {
  id: string;
  name: string;
  email: string;
}

// Use type for the union — an admin is a user with a role, OR a guest
type TUserRole = "viewer" | "editor" | "owner"; // only type can do this

// Use type for utility derivatives — Partial, Pick, Omit use mapped types internally
type TUserPreview = Pick<IUser, "id" | "name">; // derive a lighter shape from IUser

// Use interface to extend the base contract for different contexts
interface IAuthenticatedUser extends IUser {
  token: string;
  tokenExpiresAt: Date;
}

// --- TESTING ---

const invoice = new Invoice(499, "Acme Corp");
console.log("✅ Class implements both a `type` alias and an `interface`");
console.log(`   ${invoice.generateReport()}`);

console.log("✅ Declaration merging — IWindow has both title and width");
console.log(`   Window: ${win.title} @ ${win.width}px`);

console.log("✅ Union type — only expressible with `type`");
const method: TPaymentMethod = "paypal";
console.log(`   Payment method: ${method}`);

console.log("💡 Mapped type — TPartialDocument makes all IDocument fields optional");
const partialDoc: TPartialDocument = { title: "Draft" }; // body, ownerId etc. are optional now
console.log(`   Partial doc title: ${partialDoc.title}`);

console.log("📦 Conditional type resolved at compile time — no runtime cost");
// These types are erased at compile time — the check happens before JS is emitted

// --- EXERCISE ---
// 1. Create a `type TApiResponse<T>` that is either
//    `{ success: true; data: T }` or `{ success: false; error: string }`.
//    Try to express the same thing with `interface` — notice what's impossible.

// 2. Declare `interface IPlugin` twice: once with `name: string`, once with `version: string`.
//    Verify that a value of type `IPlugin` requires both fields (declaration merging).

// 3. Write a mapped type `TReadonly<T>` that makes every property in T readonly
//    (mirroring TypeScript's built-in `Readonly<T>`). Use it with `IUser`.

/**
 * RUN COMMAND: npx tsx oops/interfaces/03-interface-vs-type.ts
 */
