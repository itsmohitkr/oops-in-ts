export {};

/**
 * LESSON 56: Object Cloning Strategies — Shallow, Deep, and Clone Methods
 *
 * --- THE THEORY ---
 * Cloning creates a new object with the same data as an existing one. In JavaScript,
 * objects are reference types — assigning an object to a variable copies the
 * REFERENCE, not the data. Any mutation through the new variable affects the original.
 * Cloning breaks this link. There are four strategies, each with different trade-offs:
 * shallow copy, deep copy, manual clone() method, and copy constructor.
 *
 * --- THE PROBLEM ---
 * JavaScript has no single "clone this object" operator. The built-in options are:
 *   const copy = { ...original };         // spread — shallow, loses class methods
 *   const copy = Object.assign({}, original); // same as spread
 *   const copy = JSON.parse(JSON.stringify(original)); // deep, but loses Dates/Maps/undefined
 * Each of these fails in a different way for class instances. You need to know which
 * tool fits which job — and when to write a custom clone() instead.
 *
 * --- THE SOLUTION ---
 * Choose the right strategy for the depth and type of data:
 * 1. Shallow copy (spread / Object.assign) — when the object has only primitive fields
 * 2. structuredClone() — when you need a true deep copy with Date/Map/Set support
 * 3. Manual clone() instance method — when the class needs control over which fields
 *    are copied and how nested Value Objects are cloned
 * 4. Copy constructor — static fromInstance() / new MyClass(existing) — cleanest API
 *
 * --- REAL WORLD ANALOGY ---
 * Photocopying a document. A shallow copy is a photocopy of the cover page only —
 * any referenced attachments are SHARED with the original. A deep copy is photocopying
 * every page including all attachments — fully independent. A custom clone() is asking
 * the author to write a personal copy — they decide what to include and what to omit.
 *
 * --- INTERVIEW ANGLE ---
 * "What is the difference between a shallow copy and a deep copy?"
 * → Shallow: copies the top-level properties. Nested objects are still shared references.
 *   Mutating a nested field on the copy mutates the original too.
 * → Deep: recursively copies all nested objects. Fully independent from the original.
 * "When would you use structuredClone() over JSON.parse(JSON.stringify())?"
 * → structuredClone handles Date, Map, Set, ArrayBuffer, circular references, and
 *   undefined values — JSON cannot. But structuredClone still drops class prototype
 *   methods, same as JSON. Use manual clone() for class instances.
 */

// ─── HELPERS ─────────────────────────────────────────────────────────────────

function log(label: string): void {
    console.log(`\n${"─".repeat(60)}\n${label}\n${"─".repeat(60)}`);
}

// ─── 1. THE SHALLOW COPY PROBLEM ─────────────────────────────────────────────

log("1. SHALLOW COPY — spread and Object.assign");

class Address {
    constructor(
        public street: string,
        public city: string
    ) {}

    toString(): string { return `${this.street}, ${this.city}`; }
}

class PersonShallow {
    constructor(
        public name: string,
        public address: Address  // nested object — the trap
    ) {}
}

const original = new PersonShallow("Mohit", new Address("MG Road", "Bangalore"));
const shallow  = { ...original };  // spread — top-level copy only

console.log(`📦 original: ${original.name} at ${original.address}`);
console.log(`📦 shallow:  ${shallow.name}  at ${shallow.address}`);

// Mutate the nested object through the copy
shallow.address.city = "Mumbai";  // also mutates original.address!

console.log(`\n⚠️  After mutating shallow.address.city:`);
console.log(`   original.address.city = "${original.address.city}"  ← also changed!`);
console.log(`   shallow.address.city  = "${shallow.address.city}"`);

// Top-level primitives are safe
shallow.name = "Priya";
console.log(`\n✅ Primitive field is independent:`);
console.log(`   original.name = "${original.name}"`);
console.log(`   shallow.name  = "${shallow.name}"`);

// Also: spread loses the class prototype
console.log(`\n💡 shallow instanceof PersonShallow: ${shallow instanceof PersonShallow}`); // false

// ─── 2. structuredClone — TRUE DEEP COPY ─────────────────────────────────────

log("2. structuredClone — built-in deep copy (Node 17+)");

interface OrderData {
    id: string;
    items: string[];
    createdAt: Date;
    metadata: Map<string, string>;
}

const orderData: OrderData = {
    id: "ORD-001",
    items: ["Laptop", "Mouse"],
    createdAt: new Date("2025-03-01"),
    metadata: new Map([["source", "web"], ["promo", "SAVE10"]]),
};

const cloned = structuredClone(orderData);

// Mutate the clone
cloned.items.push("Keyboard");
cloned.createdAt.setFullYear(2030);
cloned.metadata.set("source", "mobile");

console.log(`📦 original items:    ${orderData.items}`);
console.log(`✅ cloned items:      ${cloned.items}`);
console.log(`📦 original date:     ${orderData.createdAt.getFullYear()}`);
console.log(`✅ cloned date:       ${cloned.createdAt.getFullYear()}`);
console.log(`📦 original source:   ${orderData.metadata.get("source")}`);
console.log(`✅ cloned source:     ${cloned.metadata.get("source")}`);
console.log(`\n💡 structuredClone handles Date, Map, Set, Arrays — fully independent`);

// What structuredClone cannot do:
// - Copy class methods (prototype is lost)
// - Copy functions, symbols, DOM nodes, WeakMap/WeakSet
// - Handle class instances with private fields

// ─── 3. JSON.parse + JSON.stringify — COMPARISON ─────────────────────────────

log("3. JSON.parse(JSON.stringify()) — and where it fails");

const withDate = { name: "Order", date: new Date("2025-01-01"), price: undefined };
const jsonClone = JSON.parse(JSON.stringify(withDate));

console.log(`📦 original.date type:  ${typeof withDate.date}  (${withDate.date})`);
console.log(`❌ jsonClone.date type: ${typeof jsonClone.date}  (${jsonClone.date})`);
// Date is serialized to ISO string, not restored as Date object

console.log(`📦 original.price:      ${withDate.price}`);
console.log(`❌ jsonClone.price:      ${jsonClone.price}`);
// undefined values are dropped by JSON.stringify

// Circular reference would throw:
// const circ: any = {}; circ.self = circ;
// JSON.stringify(circ); // TypeError: Converting circular structure to JSON
// structuredClone handles this correctly ↑

// ─── 4. MANUAL clone() INSTANCE METHOD ───────────────────────────────────────

log("4. Manual clone() — class controls the copy");

class Money {
    constructor(
        public readonly amount: number,
        public readonly currency: string
    ) {}

    clone(): Money {
        return new Money(this.amount, this.currency);
    }

    toString(): string { return `${this.currency} ${this.amount}`; }
}

class LineItem {
    constructor(
        public name: string,
        public price: Money,
        public quantity: number
    ) {}

    // clone() explicitly clones nested Value Objects too
    clone(): LineItem {
        return new LineItem(
            this.name,
            this.price.clone(),  // deep — not a shared reference
            this.quantity
        );
    }
}

class Cart {
    constructor(
        public readonly userId: string,
        public items: LineItem[]
    ) {}

    // Deep clone: new Cart with each item independently cloned
    clone(): Cart {
        return new Cart(
            this.userId,
            this.items.map(item => item.clone())
        );
    }
}

const cart1 = new Cart("user-1", [
    new LineItem("TypeScript Book", new Money(799, "INR"), 2),
    new LineItem("Node.js Guide",   new Money(499, "INR"), 1),
]);

const cart2 = cart1.clone();

// Mutate the clone — original unaffected
cart2.items[0].quantity = 99;
cart2.items[0].price = new Money(1, "INR");

console.log(`📦 cart1 item[0]: ${cart1.items[0].name} × ${cart1.items[0].quantity} @ ${cart1.items[0].price}`);
console.log(`✅ cart2 item[0]: ${cart2.items[0].name} × ${cart2.items[0].quantity} @ ${cart2.items[0].price}`);
console.log(`\n✅ cart2 instanceof Cart: ${cart2 instanceof Cart}`);  // true — prototype preserved

// ─── 5. COPY CONSTRUCTOR — static factory pattern ────────────────────────────

log("5. Copy Constructor — static fromInstance()");

class UserProfile {
    constructor(
        public readonly id: number,
        public name: string,
        public email: string,
        public readonly tags: string[],
        public readonly createdAt: Date = new Date()
    ) {}

    // Copy constructor: create a modified copy without mutating the original
    static fromInstance(
        source: UserProfile,
        overrides: Partial<Pick<UserProfile, "name" | "email" | "tags">> = {}
    ): UserProfile {
        return new UserProfile(
            source.id,
            overrides.name    ?? source.name,
            overrides.email   ?? source.email,
            overrides.tags    ? [...overrides.tags] : [...source.tags],
            source.createdAt   // immutable — share the same Date (it won't be mutated)
        );
    }

    toString(): string {
        return `User(${this.id}: ${this.name} | ${this.email} | [${this.tags}])`;
    }
}

const user1 = new UserProfile(1, "Mohit Kumar", "mohit@example.com", ["admin", "editor"]);
const user2 = UserProfile.fromInstance(user1, { email: "new-email@example.com", tags: ["viewer"] });
const user3 = UserProfile.fromInstance(user1, { name: "Mohit K." });

console.log(`📦 original: ${user1}`);
console.log(`✅ copy 1:   ${user2}`);
console.log(`✅ copy 2:   ${user3}`);
console.log(`\n💡 user1 === user2: ${(user1 as unknown) === user2}`);  // false — different instances
console.log(`💡 All are instanceof UserProfile: ${[user1, user2, user3].every(u => u instanceof UserProfile)}`);

// ─── 6. STRATEGY COMPARISON SUMMARY ──────────────────────────────────────────

log("6. Strategy Comparison");

console.log(`
┌─────────────────────────┬──────────┬───────────┬──────────┬──────────────┐
│ Strategy                │ Depth    │ Prototype │ Date/Map │ Use When     │
├─────────────────────────┼──────────┼───────────┼──────────┼──────────────┤
│ spread / Object.assign  │ Shallow  │ Lost      │ Ref copy │ Plain objs   │
│ JSON parse/stringify    │ Deep     │ Lost      │ ❌ fails  │ Avoid        │
│ structuredClone()       │ Deep     │ Lost      │ ✅ works  │ Plain data   │
│ clone() instance method │ Custom   │ Preserved │ ✅ custom │ Class inst.  │
│ Copy constructor        │ Custom   │ Preserved │ ✅ custom │ With overrides│
└─────────────────────────┴──────────┴───────────┴──────────┴──────────────┘
`);

// --- EXERCISE ---
// Try these on your own:
// 1. Add a `deepClone()` helper function that uses structuredClone for plain data
//    and falls back to calling .clone() if the object has a clone() method.
// 2. Make UserProfile implement a `withName(name: string): UserProfile` and
//    `withEmail(email: string): UserProfile` shorthand using fromInstance internally.
// 3. Create a `History<T extends { clone(): T }>` class that stores a stack of
//    clones for undo. Add push(state: T) and undo(): T | undefined methods.

/**
 * RUN COMMAND:
 * npx tsx oops/advanced-oop/05-cloning-strategies.ts
 */
