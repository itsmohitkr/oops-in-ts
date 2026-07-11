export {};

/**
 * THE THEORY:
 * An unconstrained generic `T` can be ANY type. That means you can't access any
 * properties on it — TypeScript won't allow `item.id` if T could be a string
 * or a number that has no `id` property. Constraints narrow what T can be,
 * which unlocks safe property access while keeping the code reusable.
 *
 * THE PROBLEM:
 * You want a `Repository<T>` that can find entities by ID. But to look up by ID,
 * you need to know that T actually has an `id` property. Without a constraint,
 * TypeScript refuses to compile `entity.id` — and rightly so.
 *
 * THE SOLUTION:
 * `T extends IEntity` tells TypeScript: "T can be any type, but it MUST have at
 * minimum what IEntity describes." Now `entity.id` is safe — TypeScript knows it exists.
 *
 * REAL WORLD ANALOGY:
 * A vending machine slot is "generic" — it accepts many item sizes. But it also
 * has a constraint: the item must be smaller than 30cm × 20cm. You don't lock it
 * to one specific product, but you do enforce a minimum compatibility requirement.
 *
 * INTERVIEW ANGLE:
 * "Generic constraints let you write code that works for many types while still
 * accessing specific properties — you get both reusability and type safety.
 * `keyof T` takes this further, letting you reference property names as values
 * with a compile-time guarantee that the name actually exists on T."
 */

// --- BASE CONSTRAINT INTERFACE ---

// Every entity in our system must have an id.
// This is the minimum required shape — the constraint floor.
interface IEntity {
  id: string;
}

// --- DOMAIN ENTITIES ---

// UserEntity satisfies IEntity (has id) plus extra fields
interface UserEntity extends IEntity {
  id: string;
  email: string;
  fullName: string;
  role: "viewer" | "editor" | "admin";
  createdAt: Date;
}

// ProductEntity satisfies IEntity plus its own domain fields
interface ProductEntity extends IEntity {
  id: string;
  sku: string;
  name: string;
  priceInCents: number; // storing money as integers avoids floating-point issues
  inventory: number;
}

// --- GENERIC REPOSITORY WITH CONSTRAINT ---

// `T extends IEntity` is the constraint. It means:
// - T can be UserEntity, ProductEntity, or any future entity type
// - T is guaranteed to have `id: string` — so `entity.id` is always safe
// - You still get full type safety for the specific T at the call site
class Repository<T extends IEntity> {
  private readonly records = new Map<string, T>();

  save(entity: T): void {
    // `entity.id` is safe because the constraint guarantees it exists on T
    this.records.set(entity.id, entity);
    console.log(`   💾 Saved entity with id: ${entity.id}`);
  }

  findById(id: string): T | undefined {
    return this.records.get(id);
  }

  // Returns all entities matching a predicate — the caller works with full T, not just IEntity
  findWhere(predicate: (entity: T) => boolean): T[] {
    return Array.from(this.records.values()).filter(predicate);
  }

  delete(id: string): boolean {
    const existed = this.records.has(id);
    this.records.delete(id);
    return existed;
  }

  getAll(): T[] {
    return Array.from(this.records.values());
  }

  get count(): number {
    return this.records.size;
  }
}

// --- KEYOF T — COMPILE-SAFE PROPERTY ACCESS ---

// `keyof T` is the union of all property names of T as literal string types.
// For UserEntity: keyof UserEntity = "id" | "email" | "fullName" | "role" | "createdAt"
// This lets you pass property names as arguments with full compile-time checking.

// A generic sort function: sorts any array of T by any property K of T.
// `K extends keyof T` ensures K is a real property name on T — no typos possible.
function sortBy<T, K extends keyof T>(items: T[], key: K): T[] {
  return [...items].sort((a, b) => {
    const valA = a[key];
    const valB = b[key];
    if (valA < valB) return -1;
    if (valA > valB) return 1;
    return 0;
  });
}

// A generic "pluck" function: extracts one property from each item in an array.
// Return type is `T[K][]` — TypeScript infers the exact type of the property.
function pluck<T, K extends keyof T>(items: T[], key: K): T[K][] {
  return items.map((item) => item[key]);
}

// --- MULTIPLE TYPE PARAMETERS ---

// `class Pair<K, V>` has two independent type parameters.
// This models a key-value pair where the types of key and value are independent.
class Pair<K, V> {
  constructor(public readonly key: K, public readonly value: V) {}

  swap(): Pair<V, K> {
    // Return a new Pair with types flipped — the return type is inferred correctly
    return new Pair(this.value, this.key);
  }

  toString(): string {
    return `${String(this.key)} → ${String(this.value)}`;
  }
}

// --- T extends object vs T extends {} ---

// `T extends object` excludes primitives (string, number, boolean, null, undefined, symbol).
// `T extends {}` is almost everything — it excludes only null and undefined.
// Use `T extends object` when your code calls methods or accesses properties on T.

function deepClone<T extends object>(obj: T): T {
  // structuredClone works on objects, not primitives — the constraint is meaningful here
  return structuredClone(obj);
}

// deepClone(42);       // ❌ TypeScript error: number doesn't extend object
// deepClone("hello");  // ❌ TypeScript error: string doesn't extend object
// deepClone({ a: 1 }); // ✅ plain object — satisfies `extends object`

// --- TESTING ---

console.log("✅ Repository<UserEntity> — T constrained to IEntity, full UserEntity type at call site");
const userRepo = new Repository<UserEntity>();
userRepo.save({ id: "u-001", email: "alice@example.com", fullName: "Alice Andersen", role: "admin",  createdAt: new Date("2023-01-15") });
userRepo.save({ id: "u-002", email: "bob@example.com",   fullName: "Bob Bakker",     role: "editor", createdAt: new Date("2023-06-20") });
userRepo.save({ id: "u-003", email: "carol@example.com", fullName: "Carol Chen",     role: "viewer", createdAt: new Date("2024-02-01") });

const found = userRepo.findById("u-002");
// TypeScript knows `found` is `UserEntity | undefined` — full type, not IEntity
console.log(`   Found user: ${found?.fullName} (${found?.role})`);

const admins = userRepo.findWhere((u) => u.role === "admin");
console.log(`   Admins in system: ${admins.map((u) => u.fullName).join(", ")}`);

console.log("✅ Repository<ProductEntity> — same generic class, different domain");
const productRepo = new Repository<ProductEntity>();
productRepo.save({ id: "p-001", sku: "KB-001", name: "Mechanical Keyboard", priceInCents: 12999, inventory: 43 });
productRepo.save({ id: "p-002", sku: "MS-002", name: "Ergonomic Mouse",     priceInCents: 7999,  inventory: 0  });
productRepo.save({ id: "p-003", sku: "MN-003", name: "4K Monitor",          priceInCents: 39999, inventory: 12 });

const inStock = productRepo.findWhere((p) => p.inventory > 0);
console.log(`   In-stock products: ${inStock.map((p) => p.name).join(", ")}`);

console.log("✅ keyof T — sortBy and pluck with compile-safe property names");
const users = userRepo.getAll();
const sorted = sortBy(users, "fullName"); // "fullName" is a keyof UserEntity — typos caught at compile time
// sortBy(users, "birthday"); // ❌ TypeScript error: "birthday" is not a key of UserEntity
console.log(`   Sorted: ${sorted.map((u) => u.fullName).join(", ")}`);

const emails = pluck(users, "email"); // TypeScript infers return type as string[]
console.log(`   Emails: ${emails.join(", ")}`);

console.log("✅ Pair<K, V> — two independent type parameters");
const countryCode = new Pair("GB", 44);       // Pair<string, number>
const swapped = countryCode.swap();            // Pair<number, string>
console.log(`   Original: ${countryCode.toString()}`);
console.log(`   Swapped:  ${swapped.toString()}`);

console.log("💡 T extends object — deepClone works only on objects, not primitives");
const cloned = deepClone({ id: "u-001", fullName: "Alice Andersen" });
console.log(`   Cloned: ${JSON.stringify(cloned)}`);

// --- EXERCISE ---
// 1. Add a `updateById(id: string, changes: Partial<T>): boolean` method to Repository<T>.
//    It should merge `changes` into the existing entity using the spread operator.
//    Hint: `{ ...existing, ...changes }` — TypeScript is fine with this.

// 2. Write a generic `groupBy<T, K extends keyof T>(items: T[], key: K): Map<T[K], T[]>`
//    function. Use it to group products by their `inventory` status (> 0 vs 0).

// 3. Create an `OrderEntity` interface (id, customerId, totalCents, status: "pending"|"shipped"|"delivered").
//    Instantiate `Repository<OrderEntity>`, save 4 orders, and use `findWhere` to get all
//    "shipped" orders. Observe that TypeScript knows each result is `OrderEntity`.

/**
 * RUN COMMAND: npx tsx oops/generics/02-generic-constraints.ts
 */
