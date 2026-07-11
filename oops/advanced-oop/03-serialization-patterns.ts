export {};

/**
 * LESSON 54: Serialization Patterns — toJSON, fromJSON, Static Factories
 *
 * --- THE THEORY ---
 * Serialization is converting a class instance into a plain data format (JSON)
 * that can cross a network or be stored. Deserialization is the reverse —
 * reconstructing a class instance from raw data. These are OOP concerns: the class
 * itself should own both directions. `toJSON()` is an instance method; `fromJSON()`
 * (or `from()`) is a static factory method. Together they form the class's
 * "serialization boundary."
 *
 * --- THE PROBLEM ---
 * Without explicit serialization methods, problems compound:
 * 1. `JSON.stringify(instance)` loses all prototype methods — the result is a plain
 *    object. The receiver has no way to reconstruct the original class.
 * 2. `JSON.parse(json)` returns `unknown` — you must cast it and HOPE the shape is right.
 *    No validation, no type safety, no class methods available.
 * 3. Private fields, computed properties, and class-specific data formats are ignored
 *    or leak incorrectly depending on how fields are declared.
 *
 * --- THE SOLUTION ---
 * Define the serialization contract ON the class:
 * - `toJSON()`: controls EXACTLY what gets serialized. Called automatically by
 *   `JSON.stringify()`. Can omit sensitive fields, rename fields, or format dates.
 * - `static fromJSON(data)`: validates the incoming plain object and constructs a
 *   class instance. This is the static factory pattern applied to deserialization.
 *   All unsafe casting is contained inside the class, never at call sites.
 *
 * --- REAL WORLD ANALOGY ---
 * A passport. When you travel, your full identity is "serialized" into the passport
 * format — only the fields that matter for travel (name, DOB, nationality, photo).
 * Not your salary, not your family history. At the border (deserialization), the
 * officer reads the passport and reconstructs who you are from those specific fields.
 * The passport format is the agreed serialization contract.
 *
 * --- INTERVIEW ANGLE ---
 * "How do you safely deserialize JSON into a class in TypeScript?"
 * → Use a static `fromJSON(data: unknown)` factory. Validate the shape inside it —
 *   check required fields, types, and constraints. Throw a descriptive error if
 *   validation fails. Never `as MyClass` cast at the call site.
 * "What does `toJSON()` do in TypeScript/JavaScript?"
 * → It is called automatically by `JSON.stringify()`. Return the plain object
 *   representation you want serialized — gives you full control over the output.
 */

// --- SERIALIZABLE INTERFACE ---
// A contract: any class that claims to be serializable must implement both directions.

interface Serializable<T, Raw> {
    toJSON(): Raw;
}

interface Deserializable<T, Raw> {
    fromJSON(raw: Raw): T;
}

// --- EXAMPLE 1: User ---

interface UserRaw {
    id: number;
    name: string;
    email: string;
    createdAt: string;  // ISO string in JSON, Date in the class
}

class User implements Serializable<User, UserRaw> {
    constructor(
        public readonly id: number,
        public readonly name: string,
        public readonly email: string,
        public readonly createdAt: Date = new Date()
    ) {}

    // Called automatically by JSON.stringify() — controls what gets serialized
    toJSON(): UserRaw {
        return {
            id: this.id,
            name: this.name,
            email: this.email,
            createdAt: this.createdAt.toISOString(),  // Date → string for JSON
        };
    }

    // Static factory: validates raw data and reconstructs the class instance
    static fromJSON(raw: unknown): User {
        if (typeof raw !== "object" || raw === null) {
            throw new Error("User.fromJSON: expected a plain object");
        }
        const data = raw as Record<string, unknown>;

        if (typeof data.id !== "number")        throw new Error("User.fromJSON: 'id' must be a number");
        if (typeof data.name !== "string")      throw new Error("User.fromJSON: 'name' must be a string");
        if (typeof data.email !== "string")     throw new Error("User.fromJSON: 'email' must be a string");
        if (typeof data.createdAt !== "string") throw new Error("User.fromJSON: 'createdAt' must be an ISO string");

        return new User(
            data.id,
            data.name,
            data.email,
            new Date(data.createdAt)  // string → Date (class reconstructed)
        );
    }

    toString(): string {
        return `User(${this.id}: ${this.name} <${this.email}>)`;
    }
}

// --- EXAMPLE 2: Money (Value Object with serialization) ---

interface MoneyRaw {
    amount: number;
    currency: string;
}

class Money implements Serializable<Money, MoneyRaw> {
    constructor(
        public readonly amount: number,
        public readonly currency: string
    ) {
        if (amount < 0) throw new Error("Money amount cannot be negative.");
    }

    toJSON(): MoneyRaw {
        return { amount: this.amount, currency: this.currency };
    }

    static fromJSON(raw: unknown): Money {
        if (typeof raw !== "object" || raw === null) throw new Error("Money.fromJSON: expected object");
        const data = raw as Record<string, unknown>;
        if (typeof data.amount !== "number")   throw new Error("Money.fromJSON: 'amount' must be a number");
        if (typeof data.currency !== "string") throw new Error("Money.fromJSON: 'currency' must be a string");
        return new Money(data.amount, data.currency);
    }

    toString(): string {
        return `${this.currency} ${this.amount.toFixed(2)}`;
    }
}

// --- EXAMPLE 3: Order (nested serialization) ---
// An Order contains User and Money — demonstrates composing toJSON/fromJSON.

interface OrderRaw {
    orderId: string;
    user: UserRaw;       // nested — uses User's raw shape
    total: MoneyRaw;     // nested — uses Money's raw shape
    items: string[];
    placedAt: string;
    status: "pending" | "confirmed" | "shipped" | "delivered";
}

class Order implements Serializable<Order, OrderRaw> {
    constructor(
        public readonly orderId: string,
        public readonly user: User,
        public readonly total: Money,
        public readonly items: string[],
        public readonly placedAt: Date = new Date(),
        public status: "pending" | "confirmed" | "shipped" | "delivered" = "pending"
    ) {}

    // Delegates to nested classes — each class handles its own serialization
    toJSON(): OrderRaw {
        return {
            orderId: this.orderId,
            user: this.user.toJSON(),       // User controls its own shape
            total: this.total.toJSON(),     // Money controls its own shape
            items: [...this.items],
            placedAt: this.placedAt.toISOString(),
            status: this.status,
        };
    }

    static fromJSON(raw: unknown): Order {
        if (typeof raw !== "object" || raw === null) throw new Error("Order.fromJSON: expected object");
        const data = raw as Record<string, unknown>;

        if (typeof data.orderId !== "string") throw new Error("Order.fromJSON: 'orderId' must be a string");
        if (!Array.isArray(data.items))       throw new Error("Order.fromJSON: 'items' must be an array");
        if (typeof data.placedAt !== "string") throw new Error("Order.fromJSON: 'placedAt' must be a string");

        // Delegate to nested fromJSON — each class validates its own shape
        return new Order(
            data.orderId,
            User.fromJSON(data.user),
            Money.fromJSON(data.total),
            data.items as string[],
            new Date(data.placedAt as string),
            (data.status as Order["status"]) ?? "pending"
        );
    }

    toString(): string {
        return `Order#${this.orderId} [${this.status}] for ${this.user.name} — ${this.total}`;
    }
}

// --- TESTING ---

console.log("=== User: toJSON (Date → ISO string) ===\n");

const user = new User(1, "Mohit Kumar", "mohit@example.com", new Date("2025-01-15T10:00:00.000Z"));
const userJson = JSON.stringify(user, null, 2);
console.log(`✅ JSON:\n${userJson}`);

console.log("\n=== User: fromJSON (ISO string → Date reconstructed) ===\n");

const parsed = JSON.parse(userJson);
const restoredUser = User.fromJSON(parsed);
console.log(`✅ Restored: ${restoredUser}`);
console.log(`💡 createdAt is Date: ${restoredUser.createdAt instanceof Date}`);
console.log(`💡 has toString():    ${typeof restoredUser.toString === "function"}`);

console.log("\n=== User.fromJSON: validation rejects bad data ===\n");

const badCases: unknown[] = [
    null,
    { id: "not-a-number", name: "X", email: "x@x.com", createdAt: "2025-01-01" },
    { id: 1, name: 123, email: "x@x.com", createdAt: "2025-01-01" },
];

for (const bad of badCases) {
    try {
        User.fromJSON(bad);
    } catch (e) {
        console.log(`❌ ${(e as Error).message}`);
    }
}

console.log("\n=== Order: nested serialization ===\n");

const order = new Order(
    "ORD-001",
    user,
    new Money(1499, "INR"),
    ["TypeScript Handbook", "Clean Code"],
    new Date("2025-03-10T08:30:00.000Z"),
    "confirmed"
);

const orderJson = JSON.stringify(order, null, 2);
console.log(`✅ Serialized:\n${orderJson}`);

console.log("\n=== Order: round-trip (serialize → deserialize) ===\n");

const restoredOrder = Order.fromJSON(JSON.parse(orderJson));
console.log(`✅ Restored: ${restoredOrder}`);
console.log(`💡 user instanceof User:  ${restoredOrder.user instanceof User}`);
console.log(`💡 total instanceof Money: ${restoredOrder.total instanceof Money}`);
console.log(`💡 placedAt instanceof Date: ${restoredOrder.placedAt instanceof Date}`);

console.log("\n=== Array of orders: serialize and restore ===\n");

const orders = [order, new Order("ORD-002", user, new Money(299, "INR"), ["Node.js Guide"])];
const arrayJson = JSON.stringify(orders);
const restoredOrders = (JSON.parse(arrayJson) as unknown[]).map(Order.fromJSON);
console.log(`✅ ${restoredOrders.length} orders restored`);
restoredOrders.forEach(o => console.log(`   → ${o}`));

// --- EXERCISE ---
// Try these on your own:
// 1. Add a `sensitive` boolean flag to User. In `toJSON()`, omit the email field
//    when `sensitive = true`. Show that `JSON.stringify(user)` hides the email.
// 2. Add a `static fromJSONArray<T>(raw: unknown, parser: (item: unknown) => T): T[]`
//    generic utility function. Use it to deserialize the orders array more cleanly.
// 3. Add `readonly version: number = 1` to Order. In `fromJSON`, check the version
//    and throw a descriptive error if it's not supported — this is schema versioning.

/**
 * RUN COMMAND:
 * npx tsx oops/advanced-oop/03-serialization-patterns.ts
 */
