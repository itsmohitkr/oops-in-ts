export {};

/**
 * READONLY & IMMUTABILITY IN TYPESCRIPT
 * ======================================
 *
 * THE THEORY:
 * `readonly` and `private` are different tools with different purposes.
 * - `private`: hides a value entirely. Outside code doesn't know it exists.
 * - `readonly`: exposes a value but prevents mutation. You can read it; you
 *   cannot change it. Think of it as a window you can look through but not open.
 *
 * THE PROBLEM:
 * In financial systems, values like Money (amount + currency) must never change
 * after creation. Allowing mutation leads to subtle bugs: an invoice total
 * changes because the same Money object was reused and mutated elsewhere.
 * These are called "aliasing bugs" — dangerous and hard to trace.
 *
 * THE SOLUTION:
 * Three levels of immutability in TypeScript:
 * 1. `readonly` property — prevents reassignment at compile time.
 * 2. `Object.freeze()` — prevents mutation at runtime (shallow).
 * 3. `as const` — deep compile-time literal type immutability.
 * The Value Object pattern from Domain-Driven Design combines all three.
 *
 * REAL WORLD ANALOGY:
 * A printed invoice is immutable — you cannot change the amount on it after
 * printing. If the amount is wrong, you issue a NEW corrected invoice. That's
 * the Value Object pattern: instead of mutating, you create a new instance.
 *
 * INTERVIEW ANGLE:
 * "readonly is a compile-time guarantee; Object.freeze is a runtime guarantee.
 * For true immutability you need both. The Value Object pattern makes objects
 * behave like primitive values — equality by content, not by reference."
 */

// --- READONLY VS PRIVATE: SIDE-BY-SIDE COMPARISON ---

class AccountPrivate {
  private balance: number; // hidden — external code cannot see or set it
  constructor(balance: number) { this.balance = balance; }
  // Must expose via getter if needed
  getBalance(): number { return this.balance; }
}

class AccountReadonly {
  readonly balance: number; // visible to everyone, but cannot be reassigned
  constructor(balance: number) { this.balance = balance; }
  // No getter needed — balance is directly accessible (just not writable)
}

// --- VALUE OBJECT: MONEY ---
// A Value Object is defined by its DATA, not its identity.
// Two Money objects with amount=100, currency="USD" are EQUAL — same value.
// Value Objects should be immutable: you never change $100 USD; you create
// a new Money($200, "USD") when you need a different amount.

class Money {
  // Both readonly — set once in the constructor, never changed.
  readonly amount: number;
  readonly currency: string;

  // Private constructor enforces creation only through validated factory methods.
  private constructor(amount: number, currency: string) {
    if (amount < 0) throw new Error(`Money amount cannot be negative: ${amount}`);
    if (!currency || currency.length !== 3) {
      throw new Error(`Currency must be a 3-letter ISO code: "${currency}"`);
    }
    // Round to 2 decimal places at construction — enforce business rule once.
    this.amount = Math.round(amount * 100) / 100;
    this.currency = currency.toUpperCase();
  }

  // Named factory method — more readable than raw `new Money(...)`.
  static of(amount: number, currency: string): Money {
    return new Money(amount, currency);
  }

  // Instead of mutating, all operations return NEW Money objects.
  // This is the immutable Value Object pattern: transform, don't mutate.
  add(other: Money): Money {
    this.assertSameCurrency(other);
    return new Money(this.amount + other.amount, this.currency);
  }

  subtract(other: Money): Money {
    this.assertSameCurrency(other);
    return new Money(this.amount - other.amount, this.currency);
  }

  multiply(factor: number): Money {
    return new Money(this.amount * factor, this.currency);
  }

  // Equality by VALUE (like a primitive), not by reference.
  equals(other: Money): boolean {
    return this.amount === other.amount && this.currency === other.currency;
  }

  private assertSameCurrency(other: Money): void {
    if (this.currency !== other.currency) {
      throw new Error(`Cannot operate on different currencies: ${this.currency} vs ${other.currency}`);
    }
  }

  toString(): string {
    return `${this.currency} ${this.amount.toFixed(2)}`;
  }
}

// --- VALUE OBJECT: ADDRESS ---
// Addresses are also immutable — if someone moves, you don't mutate their
// old address; you assign them a new Address object.

class Address {
  readonly street: string;
  readonly city: string;
  readonly country: string;
  readonly postalCode: string;

  constructor(street: string, city: string, country: string, postalCode: string) {
    this.street = street;
    this.city = city;
    this.country = country;
    this.postalCode = postalCode;
  }

  // Return a new Address with one field changed — immutable update pattern.
  withCity(newCity: string): Address {
    return new Address(this.street, newCity, this.country, this.postalCode);
  }

  equals(other: Address): boolean {
    return this.street === other.street
      && this.city === other.city
      && this.country === other.country
      && this.postalCode === other.postalCode;
  }

  toString(): string {
    return `${this.street}, ${this.city}, ${this.country} ${this.postalCode}`;
  }
}

// --- OBJECT.FREEZE() FOR RUNTIME IMMUTABILITY ---
// `readonly` only prevents reassignment of the property reference.
// Without freeze, you can still mutate nested object properties.

const config = Object.freeze({
  apiUrl: "https://api.bank.com",
  timeout: 5000,
  retries: 3,
});

// config.timeout = 9000; // ❌ Runtime error in strict mode, silently ignored otherwise
// config.apiUrl = "http://evil.com"; // ❌ frozen — this mutation is blocked

// --- AS CONST: DEEP COMPILE-TIME IMMUTABILITY ---
// `as const` turns every value into its literal type and marks everything readonly.
// Without it, TS infers `string[]`; with it, it infers a readonly tuple of literals.

const SUPPORTED_CURRENCIES = ["USD", "EUR", "GBP", "INR"] as const;
// Type is: readonly ["USD", "EUR", "GBP", "INR"]
// Without `as const` it would be: string[] — mutable and loses the literal types.

type SupportedCurrency = typeof SUPPORTED_CURRENCIES[number]; // "USD" | "EUR" | "GBP" | "INR"

// --- TESTING ---

console.log("✅ Money Value Object — immutable operations:");
const price = Money.of(99.99, "USD");
const tax = Money.of(9.99, "USD");
const total = price.add(tax);
console.log(`  Price: ${price}`);
console.log(`  Tax:   ${tax}`);
console.log(`  Total: ${total}`);
console.log(`  Price unchanged after add: ${price}`); // still 99.99 — immutable!

console.log("💡 Value equality (not reference equality):");
const a = Money.of(50, "USD");
const b = Money.of(50, "USD");
console.log(`  a === b (reference): ${(a as any) === (b as any)}`); // false — different objects
console.log(`  a.equals(b) (value):  ${a.equals(b)}`);             // true — same value

console.log("✅ Address Value Object — immutable update:");
const home = new Address("123 Main St", "Mumbai", "IN", "400001");
const relocated = home.withCity("Pune"); // returns NEW address, home unchanged
console.log(`  Original: ${home}`);
console.log(`  Relocated: ${relocated}`);
console.log(`  home unchanged: ${home.city}`);

console.log("📦 Object.freeze runtime immutability:");
console.log(`  Config URL: ${config.apiUrl}`);
console.log(`  Attempting mutation is silently ignored (or throws in strict mode)`);

console.log("💡 as const — literal type inference:");
console.log(`  Currencies: ${SUPPORTED_CURRENCIES.join(", ")}`);

console.log("❌ Currency mismatch guard:");
try {
  Money.of(100, "USD").add(Money.of(50, "EUR"));
} catch (e) {
  console.log(" ", (e as Error).message);
}

// --- EXERCISE ---
// 1. Add a `Money.fromCents(cents: number, currency: string): Money` factory.
//    Store amounts in cents internally to avoid floating-point issues, but
//    display in decimal form in `toString()`.

// 2. Create a `Coordinate` value object with `readonly lat: number` and
//    `readonly lng: number`. Add a `distanceTo(other: Coordinate): number`
//    method using the Haversine formula (or a simple Euclidean approximation).

// 3. Create a `BankTransaction` class that stores a `readonly id: string`,
//    `readonly amount: Money`, `readonly timestamp: Date`, and
//    `readonly description: string`. Use Object.freeze on the timestamp
//    to prevent date mutation (Date objects are mutable!).

/**
 * RUN COMMAND: npx tsx oops/encapsulation/04-readonly-immutability.ts
 */
