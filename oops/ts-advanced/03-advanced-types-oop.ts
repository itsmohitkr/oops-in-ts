export {};

/**
 * ============================================================
 * MODULE 10 — TypeScript-Specific OOP Features
 * FILE 3: Advanced Types & OOP
 * ============================================================
 *
 * THE THEORY:
 *   TypeScript ships a library of built-in utility types that
 *   transform existing types into new ones. When combined with
 *   classes and OOP patterns, they eliminate entire categories
 *   of boilerplate and make contracts between layers explicit.
 *
 * THE PROBLEM:
 *   You have a `User` class. You need a "create" DTO (all fields
 *   required), an "update" DTO (all fields optional), a read-only
 *   snapshot, and a version that enforces every field is present.
 *   Writing four separate interfaces duplicates knowledge.
 *
 * THE SOLUTION:
 *   Derive all those types from one source of truth using utility
 *   types: Partial, Required, Readonly, and custom mapped types.
 *
 * REAL WORLD ANALOGY:
 *   Utility types are like cookie cutters — one lump of dough
 *   (your base type), many shapes cut from it without touching
 *   the original.
 *
 * INTERVIEW ANGLE:
 *   "These utility types are the TypeScript type system's equivalent
 *   of higher-order functions — they transform types into new types,
 *   the same way map/filter transform arrays."
 * ============================================================
 */

// --- BASE CLASS (single source of truth) ---

class User {
  constructor(
    public id: number,
    public name: string,
    public email: string,
    public role: "admin" | "user" | "guest"
  ) {}
}

// --- Partial<T> — UPDATE DTO PATTERN ---
// Partial makes every property optional. Perfect for PATCH endpoints
// where the caller only sends the fields they want to change.

function updateUser(existing: User, changes: Partial<User>): User {
  // Object.assign merges only the supplied fields — the rest stay intact.
  return Object.assign(new User(existing.id, existing.name, existing.email, existing.role), changes);
}

// --- Required<T> — ENFORCE ALL FIELDS ---
// Required is the opposite of Partial: every optional becomes mandatory.
// Useful when a step in a workflow demands a fully-populated object.

type CompleteUserProfile = Required<User>;
// All fields in CompleteUserProfile are now non-optional.

// --- Readonly<T> — IMMUTABLE SNAPSHOT ---
// Readonly prevents any property from being reassigned after creation.
// Use it for event payloads, cache entries, or audit records.

function freezeUser(user: User): Readonly<User> {
  return Object.freeze({ ...user });
}

// --- InstanceType<T> — EXTRACT INSTANCE TYPE FROM CONSTRUCTOR ---
// Useful when you hold a reference to a class (the constructor itself)
// and need to type the objects that class produces.

type UserInstance = InstanceType<typeof User>;
// UserInstance === User — but now you derived it from the constructor type.

// Common pattern: a generic factory registry.
function createInstance<T extends new (...args: unknown[]) => object>(
  Ctor: T,
  ...args: ConstructorParameters<T>
): InstanceType<T> {
  return new Ctor(...args) as InstanceType<T>;
}

// --- ConstructorParameters<T> — EXTRACT CONSTRUCTOR ARGS ---
// Lets you type a tuple of the arguments a constructor expects.
// Great for factory functions, DI containers, and test helpers.

type UserArgs = ConstructorParameters<typeof User>;
// UserArgs = [number, string, string, "admin" | "user" | "guest"]

function createUser(...args: UserArgs): User {
  return new User(...args);
}

// --- ReturnType<T> — EXTRACT RETURN TYPE FROM FACTORY ---
// When a factory function produces a complex object, derive the
// output type from the function itself rather than naming it twice.

function buildApiResponse(data: unknown, status: number) {
  return { data, status, timestamp: new Date().toISOString(), ok: status < 400 };
}

type ApiResponse = ReturnType<typeof buildApiResponse>;
// ApiResponse = { data: unknown; status: number; timestamp: string; ok: boolean }

// --- CONDITIONAL TYPES ---
// Conditional types let you branch at the type level: T extends X ? A : B
// They are evaluated at compile time — zero runtime cost.

type IsArray<T> = T extends unknown[] ? "array" : "not-array";
type IsString<T> = T extends string ? "string" : "not-string";

// Practical OOP use: check if a type is a subclass of a base.
abstract class Animal { abstract speak(): string; }
class Dog extends Animal { speak() { return "Woof"; } }
class Cat extends Animal { speak() { return "Meow"; } }

type IsDog<T> = T extends Dog ? "yes, a dog" : "no, not a dog";

type CheckDog = IsDog<Dog>;  // "yes, a dog"
type CheckCat = IsDog<Cat>;  // "no, not a dog"

// --- DeepReadonly<T> — RECURSIVE UTILITY TYPE ---
// Built-in Readonly only goes one level deep.
// DeepReadonly recurses into nested objects.

type DeepReadonly<T> = {
  readonly [K in keyof T]: T[K] extends object ? DeepReadonly<T[K]> : T[K];
};

interface AppConfig {
  server: { host: string; port: number };
  db: { url: string; poolSize: number };
}

type FrozenConfig = DeepReadonly<AppConfig>;
// Both top-level and nested fields are now readonly.

// --- TESTING ---

console.log("\n--- Partial<T>: updateUser ---");
const alice = new User(1, "Alice", "alice@example.com", "admin");
const updated = updateUser(alice, { email: "alice@newdomain.com", role: "user" });
console.log("✅ Original:", alice.email, alice.role);
console.log("✅ Updated:", updated.email, updated.role);
console.log("✅ ID preserved:", updated.id);

console.log("\n--- Readonly<T>: freezeUser ---");
const frozen = freezeUser(alice);
console.log("✅ Frozen user name:", frozen.name);
try {
  (frozen as User).name = "Hacker"; // Runtime error in strict mode with Object.freeze
} catch {
  console.log("✅ Mutation blocked at runtime by Object.freeze");
}

console.log("\n--- InstanceType + ConstructorParameters ---");
const bob = createInstance(User, 2, "Bob", "bob@example.com", "user");
console.log("✅ createInstance result:", bob.name, bob.role);

const carol = createUser(3, "Carol", "carol@example.com", "guest");
console.log("✅ createUser result:", carol.name, carol.role);

console.log("\n--- ReturnType ---");
const response: ApiResponse = buildApiResponse({ id: 1 }, 200);
console.log("✅ ApiResponse ok:", response.ok, "| status:", response.status);

console.log("\n--- Conditional Types ---");
const dog = new Dog();
console.log("✅ Dog speaks:", dog.speak());
console.log("📦 IsDog<Dog> resolves to: 'yes, a dog' (checked at compile time)");
console.log("📦 IsDog<Cat> resolves to: 'no, not a dog' (checked at compile time)");

console.log("\n--- DeepReadonly ---");
console.log("📦 FrozenConfig makes server.host and db.url readonly at compile time");
console.log("✅ Zero runtime overhead — purely a compile-time constraint");

// --- EXERCISE ---
// 1. Write a `PickRequired<T, K extends keyof T>` utility type that makes
//    only the listed keys required and leaves the rest optional.
//
// 2. Write a generic `merge<T>(base: T, overrides: Partial<T>): Readonly<T>`
//    function and use it with the User class.
//
// 3. Write a `Nullable<T>` utility that makes every property `T[K] | null`,
//    then write `NonNullableAll<T>` that strips the null back off.

/**
 * ============================================================
 * RUN COMMAND: npx tsx oops/ts-advanced/03-advanced-types-oop.ts
 * ============================================================
 */
