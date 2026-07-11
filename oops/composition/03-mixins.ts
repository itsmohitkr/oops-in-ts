export {};

/**
 * THE THEORY:
 * Mixins are functions that take a class and return a new class with added behavior.
 * They solve "horizontal reuse" — sharing behavior across unrelated classes
 * without forcing them into the same inheritance chain.
 *
 * THE PROBLEM:
 * You want Order, User, and Product to all have:
 *   - Timestamps (createdAt, updatedAt)
 *   - Soft-delete behavior (deletedAt, softDelete(), restore())
 *   - Serialization (toJSON, fromJSON)
 * But they can't all extend the same base class — they already have their own
 * domain logic and TypeScript only allows single inheritance.
 *
 * THE SOLUTION:
 * Write each behavior as a mixin function. Apply as many as you need.
 * The result is a class that has ALL the behaviors, no hierarchy required.
 *
 * REAL WORLD ANALOGY:
 * Mixins are like cooking techniques applied to any dish — you can "sous vide"
 * a steak, chicken, or vegetables. The technique doesn't care what the food IS.
 *
 * INTERVIEW ANGLE:
 * "Mixins let you compose behaviors horizontally without the brittleness of
 *  deep inheritance — think of them as reusable class decorators.
 *  They're particularly useful for cross-cutting concerns like logging,
 *  serialization, and audit trails."
 */

// --- MIXIN TYPE INFRASTRUCTURE ---
// TypeScript needs a way to describe "any class constructor."
// This generic type is the foundation for all mixin functions.

// A "constructor" that can take any arguments and produces an instance of T
type Constructor<T = {}> = new (...args: any[]) => T;

// --- MIXIN 1: Serializable ---
// Adds toJSON() and a static fromJSON() to any class.
// Any entity that needs to be sent over the wire or stored as JSON can use this.

function Serializable<TBase extends Constructor>(Base: TBase) {
  return class extends Base {
    // Serialize the instance to a plain JSON string.
    // We collect own enumerable properties manually to avoid the circular
    // call that happens when JSON.stringify(this) re-invokes toJSON().
    toJSON(): string {
      const plain: Record<string, unknown> = {};
      for (const key of Object.keys(this as object)) {
        plain[key] = (this as Record<string, unknown>)[key];
      }
      return JSON.stringify(plain, null, 2);
    }

    // Static factory: reconstruct an object from a plain JSON object.
    // Note: static methods on mixin classes are accessible via the returned class.
    static fromJSON<T>(this: Constructor<T>, raw: Record<string, unknown>): T {
      const instance = Object.create(this.prototype) as T;
      return Object.assign(instance, raw);
    }
  };
}

// --- MIXIN 2: Timestamped ---
// Adds createdAt and updatedAt management.
// In a real app, you'd hook into save() to auto-update updatedAt.

function Timestamped<TBase extends Constructor>(Base: TBase) {
  return class extends Base {
    createdAt: Date = new Date();
    updatedAt: Date = new Date();

    // Call this whenever the entity is mutated — keeps the audit trail honest
    touch(): void {
      this.updatedAt = new Date();
      // Why not automatic? Keeping it explicit makes the intent clear in code.
    }

    getAge(): string {
      const ms = Date.now() - this.createdAt.getTime();
      const seconds = Math.floor(ms / 1000);
      return `${seconds}s old`;
    }
  };
}

// --- MIXIN 3: SoftDeletable ---
// Instead of destroying a record, mark it as deleted.
// Critical in financial systems — you never truly delete a transaction.

function SoftDeletable<TBase extends Constructor>(Base: TBase) {
  return class extends Base {
    deletedAt: Date | null = null;

    // Mark as deleted — does NOT remove from the database
    softDelete(): void {
      if (this.deletedAt !== null) {
        throw new Error("Already deleted — cannot delete twice");
      }
      this.deletedAt = new Date();
    }

    // Undo a soft delete — useful for accidental deletions
    restore(): void {
      if (this.deletedAt === null) {
        throw new Error("Cannot restore — entity is not deleted");
      }
      this.deletedAt = null;
    }

    // Query helper: filter out soft-deleted records in business logic
    isDeleted(): boolean {
      return this.deletedAt !== null;
    }
  };
}

// --- BASE DOMAIN CLASSES ---
// These are the "real" classes — pure domain logic, no infrastructure concerns.

class BaseOrder {
  constructor(
    public readonly orderId: string,
    public customerId: string,
    public totalAmount: number,
    public status: "pending" | "shipped" | "delivered" | "cancelled"
  ) {}

  cancel(): void {
    if (this.status === "delivered") {
      throw new Error("Cannot cancel a delivered order");
    }
    this.status = "cancelled";
  }
}

class BaseProduct {
  constructor(
    public readonly sku: string,
    public name: string,
    public price: number
  ) {}

  applyDiscount(percent: number): void {
    this.price = this.price * (1 - percent / 100);
  }
}

// --- APPLYING MIXINS ---
// Stack them left to right — each wraps the previous result.
// Order: apply Serializable first, then Timestamped, then SoftDeletable.

// Order gets ALL THREE behaviors
const Order = SoftDeletable(Timestamped(Serializable(BaseOrder)));
type Order = InstanceType<typeof Order>;

// Product gets only Serializable and Timestamped — products are hard-deleted
const Product = Timestamped(Serializable(BaseProduct));
type Product = InstanceType<typeof Product>;

// --- DECISION MATRIX ---
// When to use mixins vs composition vs inheritance:
//
//  Scenario                          | Best Approach
//  ----------------------------------|----------------------------
//  Shared cross-cutting behavior     | Mixin
//    (timestamps, serialization)     |
//  IS-A relationship, shallow (1-2)  | Inheritance
//  HAS-A relationship (collaborator) | Composition / DI
//  Deep IS-A chain (3+ levels)       | Refactor to composition
//  Behavior differs per instance     | Composition (strategy)
//  Behavior is always the same       | Mixin or inheritance

// --- TESTING ---

const order = new Order("ORD-001", "CUST-42", 299.99, "pending");

console.log("✅ Order created:", order.orderId, "| Status:", order.status);
console.log("📦 Timestamps set:", order.createdAt instanceof Date);
console.log("💡 Is deleted?", order.isDeleted());

order.cancel();
order.touch(); // mark updatedAt after mutation
console.log("✅ After cancel:", order.status);

order.softDelete();
console.log("✅ After soft-delete, isDeleted:", order.isDeleted());
console.log("📦 deletedAt:", order.deletedAt);

order.restore();
console.log("✅ After restore, isDeleted:", order.isDeleted());

// Serialization
const json = order.toJSON();
console.log("💡 Serialized (truncated):", json.slice(0, 80) + "...");

// Double-delete guard
try {
  order.softDelete();
  order.softDelete(); // should throw
} catch (err) {
  console.log("❌ Double-delete caught:", (err as Error).message);
}

const product = new Product("SKU-ABC", "Noise Cancelling Headphones", 199.99);
product.applyDiscount(10);
product.touch();
console.log("✅ Product after discount:", product.name, "→ ₹", product.price.toFixed(2));

// --- EXERCISE ---
// 1. Create a `Cacheable` mixin that adds `cachedAt: Date | null`,
//    `invalidate()`, and `isCacheValid(ttlMs: number): boolean`.
//    Apply it to a `ApiResponse` class.
//
// 2. Write a `Validatable` mixin with `validate(): string[]` (returns error messages)
//    and `isValid(): boolean`. Apply it to a `RegistrationForm` class
//    that checks that email contains "@" and password is at least 8 chars.
//
// 3. What happens when two mixins both define the same method (e.g., `touch()`)?
//    Experiment with mixin ordering and document which one wins and why.

/**
 * RUN COMMAND: npx tsx oops/composition/03-mixins.ts
 */
