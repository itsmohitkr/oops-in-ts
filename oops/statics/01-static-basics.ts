export {};

/**
 * LESSON 10: The static Keyword — Class-Level vs Instance-Level Members
 *
 * --- THE THEORY ---
 * Static members belong to the CLASS blueprint itself — not to any individual
 * object created from it. They exist in memory as ONE single copy, shared
 * across all instances. Instance members exist separately for each object.
 * TypeScript uses the class name to access static members: `Student.totalStudents`,
 * never `student.totalStudents` (even though JS allows it, it is misleading).
 *
 * --- THE PROBLEM ---
 * Three problems arise without static:
 * 1. Memory waste — if every student object stores `schoolName = "Hogwarts"`,
 *    one million students means one million identical strings in memory.
 * 2. Impossible counters — an individual student object cannot know how many
 *    other students exist. It only knows about itself. A global variable outside
 *    the class works but has no encapsulation and no ownership.
 * 3. Forced instantiation — without static utility methods, you'd have to create
 *    an object just to call `Math.round()` or `UUID.generate()`. Wasteful.
 *
 * --- THE SOLUTION ---
 * `static` stores shared data ONCE on the class. All instances share it
 * automatically. Static methods run without needing any object at all.
 * The class becomes both a factory AND a namespace for related behavior.
 *
 * --- REAL WORLD ANALOGY ---
 * A school. Every student's ID card says "Hogwarts School" — but there is only
 * ONE actual school building (static). Each student has their own name, grades,
 * and house (instance properties). The building doesn't duplicate itself for
 * each student enrolled. The student counter lives at the school, not on each card.
 *
 * --- INTERVIEW ANGLE ---
 * "When should you use a static method vs an instance method?"
 * → Static: when the behavior doesn't depend on any specific object's state —
 *   utility functions, factory methods, counters. Access via ClassName.method().
 * → Instance: when you need `this` — the object's own data.
 * "Can you access a static member via an instance reference?"
 * → TypeScript allows it syntactically but flags it as bad practice. It works
 *   only because JS looks up the prototype chain, but it's confusing and wrong
 *   to write `student.schoolName` when you mean `Student.schoolName`.
 */

// --- STATIC PROPERTIES ---

class Student {
  // Static property — ONE copy, lives on the class, shared by all students.
  // Every student sees the same school name. Memory cost: O(1) not O(n).
  static schoolName: string = "Hogwarts School of TypeScript";

  // Static counter — the class tracks its own population.
  // No individual student can answer "how many students exist?" — only the class can.
  static totalStudents: number = 0;

  // Instance property — each student has their OWN name (not shared)
  constructor(public name: string, public house: string) {
    // `Student.totalStudents` — accessing via the class name, not `this`
    // Inside a regular method, `this` is the instance. Static uses ClassName.
    Student.totalStudents++;
  }

  // --- INSTANCE METHOD ---
  // Uses `this` — depends on a specific student's data
  introduce(): void {
    console.log(`Hi! I'm ${this.name} from ${this.house} house.`);
  }

  // --- STATIC METHOD ---
  // No `this` pointing to an instance — just works on class-level data.
  // Callers write: Student.getNotification() — no `new Student()` needed.
  static getNotification(): string {
    return `Welcome to ${Student.schoolName}! Term begins Monday.`;
  }

  // Static utility — doesn't touch any instance, just validates a name format
  static isValidName(name: string): boolean {
    return name.trim().length >= 2 && /^[a-zA-Z\s]+$/.test(name);
  }

  // Static factory method — controls object creation with validation
  static create(name: string, house: string): Student | null {
    if (!Student.isValidName(name)) {
      console.log(`Invalid student name: "${name}"`);
      return null;
    }
    return new Student(name, house);
  }
}

// --- TESTING ---

console.log("=== Static access BEFORE any object exists ===\n");
// Static members are available immediately — no `new` required
console.log(Student.getNotification());
console.log(`School: ${Student.schoolName}`);
console.log(`Total students so far: ${Student.totalStudents}`);

console.log("\n=== Creating students (counter updates automatically) ===\n");

const s1 = Student.create("Harry Potter", "Gryffindor")!;
const s2 = Student.create("Hermione Granger", "Gryffindor")!;
const s3 = Student.create("Draco Malfoy", "Slytherin")!;
Student.create("123Invalid!!!", "Hufflepuff");  // rejected — return value intentionally ignored

console.log(`\nTotal students enrolled: ${Student.totalStudents}`);

console.log("\n=== Instance methods use 'this' (student-specific data) ===\n");
s1.introduce();
s2.introduce();
s3.introduce();

console.log("\n=== Static utility method (no object needed) ===\n");
console.log(`"Alice" valid? ${Student.isValidName("Alice")}`);
console.log(`"123" valid?   ${Student.isValidName("123")}`);

console.log("\n=== Anti-pattern: accessing static via instance ===\n");
// @ts-ignore — intentionally showing what NOT to do
console.log(`s1.schoolName = ${(s1 as any).schoolName}`);
// This is UNDEFINED because schoolName lives on Student, not on s1.
// Always use: Student.schoolName
console.log(`Student.schoolName = ${Student.schoolName}`);

// --- EXERCISE ---
// Try these on your own:
// 1. Add a `static resetCounter(): void` method to Student that sets
//    totalStudents back to 0. Add a guard: throw an Error if called in production
//    (simulate with a `static isProduction = true` flag).
// 2. Add a `static maxEnrollment: number = 30`. Update `create()` to return null
//    and log a "School is full" message if totalStudents would exceed the max.
// 3. Create a `PremiumStudent extends Student` class. Override the constructor to
//    call super(). Add `static premiumCount = 0` that tracks ONLY premium students.
//    Show that Student.totalStudents counts ALL, PremiumStudent.premiumCount counts subset.

/**
 * RUN COMMAND:
 * npx tsx oops/statics/01-static-basics.ts
 */
