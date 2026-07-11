export {};

/**
 * THE THEORY:
 * Generics let you write a class or function once and reuse it for any type —
 * while preserving full type safety. The type parameter `T` is a placeholder
 * that TypeScript fills in at the call site based on actual usage.
 *
 * THE PROBLEM:
 * Without generics, you have two bad options:
 * 1. Write the same Stack for strings, then again for numbers, then again for Users...
 * 2. Use `any` — which silences TypeScript completely. You lose IntelliSense,
 *    you lose error catching at compile time, you lose the entire point of TypeScript.
 *
 * Watch what `any` destroys:
 *   const stack = new AnyStack();
 *   stack.push(42);
 *   const val = stack.pop();   // TypeScript infers `any` — zero help
 *   val.toUpperCase();         // ❌ Runtime crash — TypeScript didn't warn you
 *
 * THE SOLUTION:
 * Generics give you the flexibility of `any` but the safety of a specific type.
 * The type is determined at the call site — `new Stack<string>()` or TypeScript
 * infers it automatically from the first value you push.
 *
 * REAL WORLD ANALOGY:
 * A cargo container doesn't care what's inside — but once you label it "contains
 * electronics," every handler knows what to expect. Generics are that label: written
 * once on the container design, filled in at shipping time.
 *
 * INTERVIEW ANGLE:
 * "Generics give you the flexibility of `any` but the safety of a specific type —
 * the type is determined at the call site, not at the definition site. TypeScript
 * infers the type parameter from usage, so you rarely need to write it explicitly."
 */

// --- GENERIC STACK<T> ---

// A Stack is LIFO (Last In, First Out) — like a stack of plates.
// `T` is a type parameter: a placeholder replaced by a real type at usage time.
class Stack<T> {
  // The internal array is typed as T[] — TypeScript knows exactly what lives inside
  private readonly items: T[] = [];

  // Push any value of type T — TypeScript will reject anything else
  push(item: T): void {
    this.items.push(item);
  }

  // Pop returns T or undefined — never `any`. Callers know exactly what they get.
  pop(): T | undefined {
    return this.items.pop();
  }

  // Peek at the top without removing — a common stack operation
  peek(): T | undefined {
    return this.items[this.items.length - 1];
  }

  isEmpty(): boolean {
    return this.items.length === 0;
  }

  get size(): number {
    return this.items.length;
  }
}

// --- GENERIC QUEUE<T> ---

// A Queue is FIFO (First In, First Out) — like a checkout line at a store.
class Queue<T> {
  private readonly items: T[] = [];

  enqueue(item: T): void {
    this.items.push(item); // add to the back
  }

  // Shift removes from the front — O(n), but correct for teaching purposes
  dequeue(): T | undefined {
    return this.items.shift();
  }

  front(): T | undefined {
    return this.items[0];
  }

  isEmpty(): boolean {
    return this.items.length === 0;
  }

  get size(): number {
    return this.items.length;
  }
}

// --- GENERIC DATA STORE<T> (IN-MEMORY REPOSITORY) ---

// A real-world pattern: a generic CRUD store.
// The only requirement is that T has an `id: string` field so we can look things up.
// This is a preview of generic constraints — covered fully in 02-generic-constraints.ts.
interface IStorable {
  id: string;
}

class DataStore<T extends IStorable> {
  private readonly store = new Map<string, T>();

  // Save by id — overwrites if the id already exists (upsert behaviour)
  save(entity: T): void {
    this.store.set(entity.id, entity);
  }

  findById(id: string): T | undefined {
    return this.store.get(id);
  }

  getAll(): T[] {
    return Array.from(this.store.values());
  }

  delete(id: string): boolean {
    return this.store.delete(id);
  }

  get count(): number {
    return this.store.size;
  }
}

// --- DOMAIN: PRODUCT CATALOG ---

// A concrete type that the generic DataStore will specialise for
interface Product extends IStorable {
  id: string;
  name: string;
  price: number;
  category: string;
  inStock: boolean;
}

// --- TESTING ---

console.log("✅ Stack<string> — TypeScript infers T = string from first push");
const browserHistory = new Stack<string>();
browserHistory.push("https://example.com/home");
browserHistory.push("https://example.com/products");
browserHistory.push("https://example.com/checkout");
console.log(`   Peek: ${browserHistory.peek()}`);
console.log(`   Pop:  ${browserHistory.pop()}`); // goes back from checkout
console.log(`   Size: ${browserHistory.size}`);

console.log("✅ Stack<number> — completely type-safe, same class definition");
const undoStack = new Stack<number>();
undoStack.push(1);
undoStack.push(2);
undoStack.push(3);
// undoStack.push("oops"); // ❌ TypeScript error: Argument of type 'string' is not assignable to parameter of type 'number'
console.log(`   Undo steps remaining: ${undoStack.size}`);

console.log("✅ Queue<string> — print job queue");
const printQueue = new Queue<string>();
printQueue.enqueue("invoice-001.pdf");
printQueue.enqueue("report-q1.pdf");
printQueue.enqueue("contract-draft.pdf");
console.log(`   Next to print: ${printQueue.front()}`);
console.log(`   Dequeued: ${printQueue.dequeue()}`);
console.log(`   Queue size: ${printQueue.size}`);

console.log("✅ DataStore<Product> — generic in-memory product catalog");
const catalog = new DataStore<Product>();

catalog.save({ id: "p-001", name: "Wireless Keyboard", price: 79.99, category: "Electronics", inStock: true });
catalog.save({ id: "p-002", name: "Mechanical Mouse",  price: 59.99, category: "Electronics", inStock: true });
catalog.save({ id: "p-003", name: "USB-C Hub",          price: 39.99, category: "Accessories", inStock: false });

const found = catalog.findById("p-002");
console.log(`   Found: ${found?.name} — $${found?.price}`);

catalog.delete("p-003");
console.log(`   After delete, catalog count: ${catalog.count}`);

console.log("📦 getAll() — TypeScript knows each item is a Product, not `any`");
catalog.getAll().forEach((p) => {
  // We get full IntelliSense and type checking on p.name, p.price, etc.
  console.log(`   ${p.id}: ${p.name} @ $${p.price} [${p.inStock ? "in stock" : "out of stock"}]`);
});

console.log("💡 Type inference — no need to write new Stack<string>() every time");
const inferredStack = new Stack<string>(); // TypeScript infers T from push() calls
inferredStack.push("inferred!"); // TypeScript knows T is string here

// --- EXERCISE ---
// 1. Build a generic `MinStack<T>` that behaves like Stack<T> but also has a
//    `getMin(): T | undefined` method — it always returns the current minimum value.
//    Hint: you'll need to constrain T to be comparable (T extends number for a start).

// 2. Add a `filter(predicate: (item: T) => boolean): T[]` method to `DataStore<T>`
//    that returns all stored entities matching a condition.
//    Use it to find all in-stock products from the catalog.

// 3. Create a `DataStore<Order>` where Order has `id`, `customerId`, `total`, and `status`.
//    Save 5 orders and use `findById` to retrieve one — observe that TypeScript knows
//    the return type is `Order | undefined` without any type annotation on the caller.

/**
 * RUN COMMAND: npx tsx oops/generics/01-generic-classes.ts
 */
