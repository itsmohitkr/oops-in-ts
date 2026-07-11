export {};

/**
 * LESSON 50: Value Objects — Equality, Cloning, and Immutability
 *
 * --- THE THEORY ---
 * A Value Object is an object whose identity is determined entirely by its DATA,
 * not by a memory reference. Two `Money` objects holding ₹500 are EQUAL — even if
 * they are two different instances in memory. This is the opposite of an Entity
 * (like a User), where two objects with the same name can still be different people.
 * Value Objects are always immutable: you never mutate them, you produce new ones.
 *
 * --- THE PROBLEM ---
 * JavaScript's `===` compares objects by reference, not by value:
 *   const a = { amount: 500, currency: "INR" };
 *   const b = { amount: 500, currency: "INR" };
 *   console.log(a === b); // false — different references, same data
 * This means you cannot reliably compare prices, coordinates, dates, or money
 * amounts using the built-in equality operator. Silent bugs follow.
 *
 * --- THE SOLUTION ---
 * A Value Object class provides:
 * 1. `equals(other)` — structural equality by comparing field values
 * 2. `clone()` / `with()` — produce a modified copy without mutating the original
 * 3. All fields `readonly` — prevents accidental mutation after construction
 * The class encapsulates the comparison logic so call sites never need to know
 * which fields define equality.
 *
 * --- REAL WORLD ANALOGY ---
 * Two ₹500 notes are interchangeable — you don't care WHICH note you hold, only
 * its value. But two passport IDs matter by identity — even if two people share
 * the same name, they are not the same person. Money is a Value Object; a person
 * is an Entity. In code: `new Money(500, "INR").equals(new Money(500, "INR"))` → true.
 *
 * --- INTERVIEW ANGLE ---
 * "What is the difference between a Value Object and an Entity?"
 * → Value Object: equality by DATA. Immutable. No lifecycle (not saved to DB by ID).
 *   Examples: Money, Coordinates, EmailAddress, DateRange.
 * → Entity: equality by IDENTITY (usually an ID). Mutable over time. Has lifecycle.
 *   Examples: User, Order, Product.
 * "Why should Value Objects be immutable?"
 * → Shared mutable Value Objects cause hidden coupling. If `order.total` and
 *   `invoice.total` point to the same `Money` object and one mutates it, both
 *   change. Immutability eliminates this class of bugs entirely.
 */

// --- HELPER: Abstract base for all Value Objects ---
// Provides the equals contract. Concrete VOs implement their own field comparison.

abstract class ValueObject<T extends ValueObject<T>> {
    abstract equals(other: T): boolean;

    // Returns true only if `other` is the exact same type AND equals() returns true.
    // Guards against comparing Money with Coordinates even if both implement ValueObject.
    strictEquals(other: unknown): other is T {
        if (!(other instanceof (this.constructor as new (...args: unknown[]) => T))) return false;
        return this.equals(other as T);
    }
}

// --- VALUE OBJECT 1: Money ---
// The canonical example. Two Money instances are equal if BOTH amount AND currency match.

class Money extends ValueObject<Money> {
    constructor(
        public readonly amount: number,
        public readonly currency: string
    ) {
        super();
        if (amount < 0) throw new Error("Money amount cannot be negative.");
        if (!currency.trim()) throw new Error("Currency code cannot be empty.");
    }

    override equals(other: Money): boolean {
        return this.amount === other.amount && this.currency === other.currency;
    }

    // --- COPY CONSTRUCTOR PATTERN ---
    // Returns a NEW Money with some fields overridden. Original is untouched.
    with(overrides: Partial<{ amount: number; currency: string }>): Money {
        return new Money(
            overrides.amount ?? this.amount,
            overrides.currency ?? this.currency
        );
    }

    // --- DOMAIN OPERATIONS ---
    // Operations always return a NEW instance — never mutate `this`.

    add(other: Money): Money {
        this.assertSameCurrency(other);
        return new Money(this.amount + other.amount, this.currency);
    }

    subtract(other: Money): Money {
        this.assertSameCurrency(other);
        return new Money(this.amount - other.amount, this.currency);
    }

    multiply(factor: number): Money {
        return new Money(Math.round(this.amount * factor * 100) / 100, this.currency);
    }

    isGreaterThan(other: Money): boolean {
        this.assertSameCurrency(other);
        return this.amount > other.amount;
    }

    private assertSameCurrency(other: Money): void {
        if (this.currency !== other.currency) {
            throw new Error(`Currency mismatch: ${this.currency} vs ${other.currency}`);
        }
    }

    toString(): string {
        return `${this.currency} ${this.amount.toFixed(2)}`;
    }
}

// --- VALUE OBJECT 2: Coordinates ---
// Two GPS points are equal if both lat and lng match. Immutable — never move a coordinate,
// create a new one.

class Coordinates extends ValueObject<Coordinates> {
    constructor(
        public readonly lat: number,
        public readonly lng: number
    ) {
        super();
        if (lat < -90 || lat > 90) throw new Error("Latitude must be between -90 and 90.");
        if (lng < -180 || lng > 180) throw new Error("Longitude must be between -180 and 180.");
    }

    override equals(other: Coordinates): boolean {
        return this.lat === other.lat && this.lng === other.lng;
    }

    // Distance in km using the Haversine formula (simplified)
    distanceTo(other: Coordinates): number {
        const R = 6371;
        const dLat = ((other.lat - this.lat) * Math.PI) / 180;
        const dLng = ((other.lng - this.lng) * Math.PI) / 180;
        const a =
            Math.sin(dLat / 2) ** 2 +
            Math.cos((this.lat * Math.PI) / 180) *
            Math.cos((other.lat * Math.PI) / 180) *
            Math.sin(dLng / 2) ** 2;
        return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    toString(): string {
        return `(${this.lat.toFixed(4)}, ${this.lng.toFixed(4)})`;
    }
}

// --- VALUE OBJECT 3: EmailAddress ---
// Validates format on construction — if you have an EmailAddress object, you know it's valid.
// This is the "parse, don't validate" pattern applied to OOP.

class EmailAddress extends ValueObject<EmailAddress> {
    public readonly value: string;

    constructor(raw: string) {
        super();
        const trimmed = raw.trim().toLowerCase();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
            throw new Error(`Invalid email address: "${raw}"`);
        }
        this.value = trimmed;
    }

    override equals(other: EmailAddress): boolean {
        return this.value === other.value;
    }

    get domain(): string {
        return this.value.split("@")[1];
    }

    toString(): string {
        return this.value;
    }
}

// --- VALUE OBJECT 4: DateRange ---
// Demonstrates a VO built from two other VOs (or primitives).

class DateRange extends ValueObject<DateRange> {
    constructor(
        public readonly start: Date,
        public readonly end: Date
    ) {
        super();
        if (start > end) throw new Error("Start date cannot be after end date.");
    }

    override equals(other: DateRange): boolean {
        return this.start.getTime() === other.start.getTime() &&
               this.end.getTime() === other.end.getTime();
    }

    get durationDays(): number {
        return Math.round((this.end.getTime() - this.start.getTime()) / (1000 * 60 * 60 * 24));
    }

    contains(date: Date): boolean {
        return date >= this.start && date <= this.end;
    }

    overlaps(other: DateRange): boolean {
        return this.start <= other.end && this.end >= other.start;
    }

    toString(): string {
        return `${this.start.toDateString()} → ${this.end.toDateString()}`;
    }
}

// --- TESTING ---

console.log("=== Money: equality by value, not reference ===\n");

const price1 = new Money(500, "INR");
const price2 = new Money(500, "INR");
const price3 = new Money(750, "INR");

console.log(`✅ price1.equals(price2):  ${price1.equals(price2)}`);   // true
console.log(`✅ price1.equals(price3):  ${price1.equals(price3)}`);   // false
console.log(`💡 price1 === price2:      ${(price1 as unknown) === price2}`); // false — different refs

console.log("\n=== Money: immutable operations return new instances ===\n");

const salary = new Money(75000, "INR");
const bonus  = new Money(10000, "INR");
const total  = salary.add(bonus);

console.log(`📦 Salary:  ${salary}`);   // unchanged
console.log(`📦 Bonus:   ${bonus}`);
console.log(`✅ Total:   ${total}`);
console.log(`💡 Is total > salary? ${total.isGreaterThan(salary)}`);

console.log("\n=== Money: copy constructor (with) ===\n");

const usdPrice   = new Money(100, "USD");
const euroPrice  = usdPrice.with({ currency: "EUR" });
console.log(`📦 Original: ${usdPrice}`);
console.log(`✅ Modified: ${euroPrice}`);
console.log(`💡 Are they equal? ${usdPrice.equals(euroPrice)}`);  // false

console.log("\n=== Coordinates: equality and distance ===\n");

const mumbai    = new Coordinates(19.076, 72.8777);
const delhi     = new Coordinates(28.7041, 77.1025);
const mumbaiCopy = new Coordinates(19.076, 72.8777);

console.log(`✅ mumbai.equals(mumbaiCopy): ${mumbai.equals(mumbaiCopy)}`);
console.log(`📦 Mumbai → Delhi: ~${mumbai.distanceTo(delhi).toFixed(0)} km`);

console.log("\n=== EmailAddress: validates on construction ===\n");

const email1 = new EmailAddress("  Mohit@Example.COM  ");
const email2 = new EmailAddress("mohit@example.com");

console.log(`✅ email1: ${email1}`);           // normalized to lowercase
console.log(`✅ email1.equals(email2): ${email1.equals(email2)}`);  // true
console.log(`📦 domain: ${email1.domain}`);

try {
    new EmailAddress("not-an-email");
} catch (e) {
    console.log(`❌ ${(e as Error).message}`);
}

console.log("\n=== DateRange: overlap and duration ===\n");

const q1 = new DateRange(new Date("2025-01-01"), new Date("2025-03-31"));
const q2 = new DateRange(new Date("2025-04-01"), new Date("2025-06-30"));
const overlapping = new DateRange(new Date("2025-03-15"), new Date("2025-04-15"));

console.log(`📦 Q1: ${q1} (${q1.durationDays} days)`);
console.log(`📦 Q2: ${q2}`);
console.log(`✅ Q1 overlaps Q2:          ${q1.overlaps(q2)}`);         // false
console.log(`✅ Q1 overlaps [Mar-Apr]:   ${q1.overlaps(overlapping)}`); // true
console.log(`💡 Q1 contains 2025-02-14: ${q1.contains(new Date("2025-02-14"))}`);

// --- EXERCISE ---
// Try these on your own:
// 1. Add a `Percentage extends ValueObject<Percentage>` class that stores a value
//    between 0 and 100. Add `add()`, `subtract()`, and `of(money: Money): Money`
//    to calculate a percentage of a money amount.
// 2. Add a `clone(): Money` method to Money that returns a new Money with the same
//    fields. Show that `original !== original.clone()` but `original.equals(clone)` is true.
// 3. Create a `ShoppingCart` class that holds `Money[]` prices (Value Objects).
//    Add `total(): Money` that sums all prices. Notice how the cart never mutates
//    any individual Money — it always produces a new total.

/**
 * RUN COMMAND:
 * npx tsx oops/encapsulation/05-value-objects-full.ts
 */
