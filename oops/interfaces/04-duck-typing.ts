export {};

/**
 * THE THEORY:
 * TypeScript uses STRUCTURAL typing, not NOMINAL typing. In a nominal system
 * (like Java or C#), two types are compatible only if one explicitly declares
 * it extends or implements the other. In TypeScript, two types are compatible
 * if their SHAPES match — the names and declarations are irrelevant.
 *
 * This is called "duck typing": if it walks like a duck and quacks like a duck,
 * TypeScript treats it as a duck — even if nobody ever wrote `implements IDuck`.
 *
 * THE PROBLEM:
 * Developers coming from Java/C# expect that unless a class says `implements IReport`,
 * it won't be accepted where `IReport` is expected. This assumption is wrong in
 * TypeScript and causes confusion when plain objects or API responses "just work."
 *
 * THE SOLUTION:
 * Understand structural compatibility: any value whose shape is a superset of
 * the required interface is assignable to that interface type — period.
 * The one gotcha is EXCESS PROPERTY CHECKING on fresh object literals, which
 * is a deliberate TypeScript safety feature that doesn't apply to stored variables.
 *
 * REAL WORLD ANALOGY:
 * Imagine a USB port. It doesn't care about the brand of the device — it only
 * checks whether the plug shape fits. Any device with the right connector works,
 * regardless of who made it or what it's internally called.
 *
 * INTERVIEW ANGLE:
 * "TypeScript uses structural typing, not nominal typing. Two types are compatible
 * if their shapes match — not based on names or explicit declarations. This is why
 * plain JSON objects from an API can satisfy TypeScript interfaces directly."
 */

// --- THE INTERFACE (the required shape / the "duck" specification) ---

interface IReport {
  title: string;
  content: string;
  generatedAt: Date;
}

// --- STRUCTURAL COMPATIBILITY: PLAIN OBJECT ---

// This plain object literal satisfies IReport even though it never says `implements IReport`.
// TypeScript checks: does it have `title: string`, `content: string`, `generatedAt: Date`? Yes.
// Therefore it IS an IReport — no ceremony required.
const rawApiReport = {
  title: "Q1 Sales Summary",
  content: "Revenue up 18% vs Q4. Key drivers: enterprise segment.",
  generatedAt: new Date("2024-03-31"),
};

// --- STRUCTURAL COMPATIBILITY: CLASS ---

// This class also satisfies IReport — and it DOES say `implements IReport`.
// `implements` is optional here for correctness, but it's a good signal:
// it asks TypeScript to verify the class satisfies the contract at definition time
// rather than silently discovering a mismatch at the call site later.
class Report implements IReport {
  title: string;
  content: string;
  generatedAt: Date;

  constructor(title: string, content: string) {
    this.title = title;
    this.content = content;
    this.generatedAt = new Date();
  }

  // Extra methods don't violate compatibility — a superset shape is always assignable
  getSummary(): string {
    return `[${this.generatedAt.toDateString()}] ${this.title}`;
  }
}

// --- POLYMORPHIC FUNCTION ---

// This function accepts anything shaped like IReport — class instances, plain objects,
// parsed JSON, whatever. The structural system means no adapter or wrapper is needed.
function printReport(report: IReport): void {
  console.log(`📋 Title:    ${report.title}`);
  console.log(`   Content:  ${report.content}`);
  console.log(`   Generated:${report.generatedAt.toDateString()}`);
}

// --- EXCESS PROPERTY CHECKING ON OBJECT LITERALS ---

// TypeScript applies a special rule ONLY to FRESH object literals: if you assign
// a literal directly to a typed variable, extra properties are an error.
// This protects against typos in option objects (e.g. { timout: 5000 } instead of { timeout: 5000 }).

// const badLiteral: IReport = {
//   title: "Test",
//   content: "...",
//   generatedAt: new Date(),
//   author: "Alice",  // ❌ Error: Object literal may only specify known properties
// };

// BUT — if you first store the object in a variable, excess property checking is skipped.
// TypeScript assumes you might be intentionally passing a richer object.
const enrichedReport = {
  title: "Audit Log",
  content: "All systems nominal.",
  generatedAt: new Date(),
  author: "Alice",       // extra property — stored in variable first
  department: "Finance", // extra property — stored in variable first
};
// This compiles fine — stored variable, not a fresh literal
const asIReport: IReport = enrichedReport; // ✅ no error — structural check passes

// --- PRACTICAL IMPLICATION: API RESPONSES ---

// When you parse a JSON API response, you get a plain object.
// Structural typing means you can cast or assign it to your interface type
// without creating a class instance — huge practical win.
function parseApiResponse(json: string): IReport {
  const parsed = JSON.parse(json);
  // TypeScript trusts you here — a full type-safe version would validate at runtime
  return parsed as IReport;
}

// --- CLASSES WITH SAME SHAPE BUT DIFFERENT NAMES ---

// Two classes that never reference each other are mutually assignable
// if their shapes match — pure structural compatibility.
class AuditReport {
  title: string;
  content: string;
  generatedAt: Date;

  constructor(title: string, content: string) {
    this.title = title;
    this.content = content;
    this.generatedAt = new Date();
  }
}

// AuditReport never says `implements IReport`, but it satisfies the shape
function acceptsIReport(r: IReport): void {
  console.log(`✅ Accepted: ${r.title}`);
}

const auditReport = new AuditReport("Security Audit", "No issues found.");
// This works — structural compatibility, not nominal
acceptsIReport(auditReport);

// --- TESTING ---

const classReport = new Report("Monthly KPIs", "All OKRs green. Shipped 14 features.");

console.log("✅ Plain object satisfies IReport — no `implements` keyword needed");
printReport(rawApiReport);

console.log("✅ Class instance also satisfies IReport — structural match");
printReport(classReport);

console.log("✅ AuditReport (no `implements IReport`) accepted by structural typing");
acceptsIReport(auditReport);

console.log("💡 Enriched object (with extra props) stored in variable — no excess property error");
printReport(asIReport); // TypeScript is fine with this

console.log("❌ Fresh object literal with extra prop would cause a compile error");
console.log("   (see the commented-out `badLiteral` block above for the example)");

console.log("📦 Polymorphic array — mix of class instances and plain objects");
const reports: IReport[] = [rawApiReport, classReport, auditReport, enrichedReport];
console.log(`   Processing ${reports.length} reports from mixed sources`);
reports.forEach((r) => console.log(`   - ${r.title}`));

// --- EXERCISE ---
// 1. Create an interface `INotification` with `message: string` and `sentAt: Date`.
//    Write a plain object that satisfies it and pass it to a `sendNotification(n: INotification)` function.
//    Never use the `implements` keyword — rely purely on structural typing.

// 2. Demonstrate excess property checking: try to assign a literal with an extra field
//    directly to `INotification`. Then work around it by storing in a variable first.

// 3. Create two completely unrelated classes `EmailAlert` and `SmsAlert`, both having
//    `message: string` and `sentAt: Date`. Write a function `broadcastAll(notifications: INotification[])`
//    and pass an array containing instances of both — observe that structural typing unifies them.

/**
 * RUN COMMAND: npx tsx oops/interfaces/04-duck-typing.ts
 */
