export {};

/**
 * STATIC MEMBERS IN INHERITANCE
 * ==============================
 *
 * THE THEORY:
 * Static members belong to the CLASS itself, not to instances. When classes
 * inherit from each other, static members are also inherited — but they live
 * on each class's own namespace. This means `HighSchool.totalSchools` and
 * `University.totalSchools` are SEPARATE counters, not shared.
 *
 * THE PROBLEM:
 * Developers often assume static members are "shared globally" across a whole
 * hierarchy. They are not. Each class in the chain gets its own copy of
 * inherited static members unless you deliberately reference the base class.
 *
 * THE SOLUTION:
 * - Use `static readonly` for true constants (compile-time enforcement).
 * - Use a utility class (only static members + private constructor) for
 *   pure function groupings — like TypeScript's own `Math` object.
 * - Prefer referencing `BaseClass.staticProp` explicitly when you want ONE
 *   shared counter across all subclasses.
 *
 * REAL WORLD ANALOGY:
 * Think of a school district. "Total schools in the district" is a district-
 * level (base class) stat. "Total high schools" and "total universities" are
 * subclass-level stats. Each needs its own counter.
 *
 * INTERVIEW ANGLE:
 * "Static members are inherited but not shared — each class in the chain has
 * its own slot. To share a counter across all subclasses, store it on the
 * base class and always reference it via the base class name."
 */

// --- BASE CLASS: SCHOOL ---

class School {
  // `readonly static` = constant. Set once, never mutated. Great for config.
  static readonly ACADEMIC_YEAR_MONTHS = 10;
  static readonly MIN_PASSING_GRADE = 40;

  // This counter lives on `School`. Subclasses that want to track their OWN
  // count should declare a new static on their own class body.
  static totalSchools = 0;

  // Instance state — normal per-object data
  readonly name: string;
  protected _studentCount: number;

  constructor(name: string, initialStudents: number) {
    this.name = name;
    this._studentCount = initialStudents;
    // Always reference the BASE class to increment the shared district total.
    School.totalSchools++;
  }

  // Static factory — creates an instance without `new` keyword at call site.
  // Useful when construction logic has meaningful names (e.g., fromCsv).
  static create(name: string, students: number): School {
    return new School(name, students);
  }

  describe(): string {
    return `${this.name} | Students: ${this._studentCount}`;
  }
}

// --- CHILD CLASS: HIGH SCHOOL ---

class HighSchool extends School {
  // HighSchool tracks its own subtype count independently.
  static totalHighSchools = 0;

  // Inherited `static readonly` constants are accessible here, but it's
  // cleaner to reference them as `School.MIN_PASSING_GRADE` for clarity.
  private _gradesOffered: number[];

  constructor(name: string, students: number, grades: number[]) {
    super(name, students); // increments School.totalSchools
    this._gradesOffered = grades;
    HighSchool.totalHighSchools++; // increments only the high school count
  }

  describe(): string {
    return `[High School] ${super.describe()} | Grades: ${this._gradesOffered.join(", ")}`;
  }
}

// --- CHILD CLASS: UNIVERSITY ---

class University extends School {
  static totalUniversities = 0;
  private _departments: string[];

  constructor(name: string, students: number, departments: string[]) {
    super(name, students);
    this._departments = departments;
    University.totalUniversities++;
  }

  describe(): string {
    return `[University] ${super.describe()} | Departments: ${this._departments.join(", ")}`;
  }
}

// --- UTILITY CLASS: MATHUTILS ---
// A utility class has NO instance state — it's a namespace for pure functions.
// The private constructor prevents anyone from writing `new MathUtils()`.
// This is the same pattern TypeScript's built-in `Math` uses.

class MathUtils {
  // Private constructor = this class is uninstantiable. It's a toolbox, not an object.
  private constructor() {}

  static readonly PI = 3.14159265;

  static circleArea(radius: number): number {
    return MathUtils.PI * radius * radius;
  }

  static clamp(value: number, min: number, max: number): number {
    return Math.min(Math.max(value, min), max);
  }

  static average(...values: number[]): number {
    return values.reduce((sum, v) => sum + v, 0) / values.length;
  }
}

// --- ANTI-PATTERN: ABUSING STATIC FOR GLOBAL MUTABLE STATE ---
// Static mutable state is the OOP equivalent of a global variable.
// It makes testing hard (state bleeds between tests) and creates hidden coupling.

// BAD — don't do this:
// class AppConfig { static currentUser = "admin"; } // mutated from anywhere

// GOOD — use dependency injection or readonly constants instead.

// --- TESTING ---

const hs1 = new HighSchool("Lincoln High", 800, [9, 10, 11, 12]);
const hs2 = new HighSchool("Roosevelt High", 950, [9, 10, 11, 12]);
const uni1 = new University("State University", 12000, ["Engineering", "Arts", "Science"]);
const uni2 = new University("Tech Institute", 8500, ["CS", "Robotics"]);

console.log("✅ School descriptions:");
console.log(" ", hs1.describe());
console.log(" ", uni1.describe());

console.log("📦 District-wide totals (all on School base class):");
console.log(`  Total schools in district: ${School.totalSchools}`);      // 4
console.log(`  Total high schools: ${HighSchool.totalHighSchools}`);      // 2
console.log(`  Total universities: ${University.totalUniversities}`);     // 2

console.log("💡 Readonly constants (cannot be reassigned):");
console.log(`  Academic year months: ${School.ACADEMIC_YEAR_MONTHS}`);
console.log(`  Min passing grade: ${School.MIN_PASSING_GRADE}`);

console.log("✅ MathUtils (utility class — no instantiation needed):");
console.log(`  Circle area (r=5): ${MathUtils.circleArea(5).toFixed(2)}`);
console.log(`  Clamp(150, 0, 100): ${MathUtils.clamp(150, 0, 100)}`);
console.log(`  Average(70, 85, 90): ${MathUtils.average(70, 85, 90)}`);

// Attempting `new MathUtils()` would be a compile-time error:
// ❌ new MathUtils(); // Error: Constructor of class 'MathUtils' is private.

// --- EXERCISE ---
// 1. Add a `MiddleSchool` subclass with its own `totalMiddleSchools` counter
//    and a `_gradeRange: [number, number]` tuple property.

// 2. Add a `static districtSummary(): string` method on `School` that returns
//    a formatted string with all three subclass counts in one report.

// 3. Add a `StringUtils` utility class (private constructor) with static methods:
//    `capitalize(s: string)`, `truncate(s: string, max: number)`, and
//    `isPalindrome(s: string): boolean`.

/**
 * RUN COMMAND: npx tsx oops/statics/03-static-inheritance.ts
 */
