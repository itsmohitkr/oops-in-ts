export {};

/**
 * LESSON 53: Iterable Classes — Symbol.iterator and Custom Collections
 *
 * --- THE THEORY ---
 * Any object in TypeScript can participate in `for...of`, array destructuring,
 * and the spread operator `[...obj]` — as long as it implements the iterable
 * protocol: a method named `Symbol.iterator` that returns an iterator. An iterator
 * is any object with a `next()` method that returns `{ value, done }`. This is OOP
 * applied to TypeScript's built-in language protocols. A class that implements
 * `Symbol.iterator` is called an iterable.
 *
 * --- THE PROBLEM ---
 * A custom class like `Range`, `InfiniteSequence`, or `LinkedList` holds data but
 * cannot be used with `for...of` by default:
 *   const range = new Range(1, 5);
 *   for (const n of range) { ... } // ❌ Type error: not iterable
 * You'd have to expose the internal array, breaking encapsulation. Or you'd write a
 * manual for loop every time. Neither is idiomatic or composable.
 *
 * --- THE SOLUTION ---
 * Implement `[Symbol.iterator](): Iterator<T>` on the class. Once done, the class
 * works seamlessly with ALL iteration contexts in JavaScript/TypeScript:
 *   - `for...of` loops
 *   - spread: `[...range]`
 *   - destructuring: `const [first, second] = range`
 *   - `Array.from(range)`
 *   - `Math.max(...range)`, `console.log([...range])`
 *
 * --- REAL WORLD ANALOGY ---
 * A library's card catalogue (custom class). The catalogue holds books internally
 * however it chooses. Making it "iterable" is like agreeing to the library standard:
 * "Anyone holding a catalogue can walk through it book by book." The visitor doesn't
 * need to know if books are on shelves, in boxes, or in a database — they just call
 * `next()` and get the next book. The catalogue controls the order and the stopping
 * condition; the visitor just consumes.
 *
 * --- INTERVIEW ANGLE ---
 * "How do you make a custom class work with for...of?"
 * → Implement the iterable protocol: add `[Symbol.iterator]()` returning an object
 *   with `next(): { value: T, done: boolean }`.
 * "What is the difference between an iterable and an iterator?"
 * → Iterable: has `[Symbol.iterator]()` — can START iteration (gives you an iterator).
 *   Iterator: has `next()` — IS the iteration cursor. An object can be both at once
 *   (return `this` from `[Symbol.iterator]`).
 */

// --- EXAMPLE 1: Range ---
// An inclusive integer range [start, end]. Lazy — computes values one at a time,
// never allocates an array internally.

class Range implements Iterable<number> {
    constructor(
        public readonly start: number,
        public readonly end: number,
        public readonly step: number = 1
    ) {
        if (step <= 0) throw new Error("Step must be positive.");
    }

    // The iterable protocol: return a fresh iterator each time.
    // This lets you loop over a Range multiple times safely.
    [Symbol.iterator](): Iterator<number> {
        let current = this.start;
        const { end, step } = this;

        return {
            next(): IteratorResult<number> {
                if (current <= end) {
                    const value = current;
                    current += step;
                    return { value, done: false };
                }
                return { value: undefined as unknown as number, done: true };
            }
        };
    }

    // Convenience: collect to array (uses the iterator internally)
    toArray(): number[] {
        return [...this];
    }

    includes(n: number): boolean {
        return n >= this.start && n <= this.end && (n - this.start) % this.step === 0;
    }

    get size(): number {
        return Math.floor((this.end - this.start) / this.step) + 1;
    }
}

// --- EXAMPLE 2: InfiniteSequence ---
// Generates values forever — YOU decide when to stop (take N items).
// Cannot be spread (infinite), but works perfectly with early-exit for...of.

class InfiniteSequence implements Iterable<number> {
    constructor(
        private readonly seed: number,
        private readonly next: (current: number) => number
    ) {}

    [Symbol.iterator](): Iterator<number> {
        let current = this.seed;
        const nextFn = this.next;
        return {
            next(): IteratorResult<number> {
                const value = current;
                current = nextFn(current);
                return { value, done: false };  // never done
            }
        };
    }

    // Take exactly n values from the sequence
    take(n: number): number[] {
        const result: number[] = [];
        for (const value of this) {
            result.push(value);
            if (result.length >= n) break;  // early exit — iterator is paused, not destroyed
        }
        return result;
    }
}

// --- EXAMPLE 3: LinkedList ---
// A custom data structure that exposes iteration without revealing its internals.
// Callers use for...of — they don't need to know about nodes.

class LinkedListNode<T> {
    constructor(
        public value: T,
        public next: LinkedListNode<T> | null = null
    ) {}
}

class LinkedList<T> implements Iterable<T> {
    private head: LinkedListNode<T> | null = null;
    private _size = 0;

    append(value: T): this {
        const node = new LinkedListNode(value);
        if (!this.head) {
            this.head = node;
        } else {
            let current = this.head;
            while (current.next) current = current.next;
            current.next = node;
        }
        this._size++;
        return this;  // fluent — from lesson 52
    }

    get size(): number { return this._size; }

    [Symbol.iterator](): Iterator<T> {
        let current = this.head;
        return {
            next(): IteratorResult<T> {
                if (current) {
                    const value = current.value;
                    current = current.next;
                    return { value, done: false };
                }
                return { value: undefined as unknown as T, done: true };
            }
        };
    }
}

// --- EXAMPLE 4: TreeNode — depth-first iteration ---
// A binary tree where for...of traverses nodes depth-first.
// Demonstrates a generator function as the iterator — cleaner syntax.

class TreeNode<T> implements Iterable<T> {
    left: TreeNode<T> | null = null;
    right: TreeNode<T> | null = null;

    constructor(public value: T) {}

    // Generator syntax: `function*` + `yield` — cleaner than manual next()
    // TypeScript infers the return type as Generator<T>, which IS an Iterator<T>.
    *[Symbol.iterator](): Generator<T> {
        yield this.value;                          // visit root
        if (this.left)  yield* this.left;          // recurse left subtree
        if (this.right) yield* this.right;         // recurse right subtree
    }
}

// --- TESTING ---

console.log("=== Range: for...of, spread, destructuring ===\n");

const r = new Range(1, 10);
console.log(`📦 Range 1–10, size: ${r.size}`);

for (const n of r) {
    process.stdout.write(n + " ");
}
console.log();

console.log(`✅ Spread:        [${[...r]}]`);

const [first, second, , fourth] = r;
console.log(`✅ Destructured:  first=${first}, second=${second}, fourth=${fourth}`);

const evens = new Range(2, 20, 2);
console.log(`✅ Evens 2–20:   [${[...evens]}]`);
console.log(`💡 includes 6:   ${evens.includes(6)}`);
console.log(`💡 includes 7:   ${evens.includes(7)}`);

console.log("\n=== InfiniteSequence: take() with early exit ===\n");

const fibonacci = new InfiniteSequence(0, (() => {
    let prev = 0, curr = 1;
    return () => {
        const next = prev + curr;
        prev = curr;
        curr = next;
        return prev;
    };
})());

// Simpler infinite sequences
const naturals = new InfiniteSequence(1, n => n + 1);
const powers   = new InfiniteSequence(1, n => n * 2);

console.log(`✅ First 10 naturals: [${naturals.take(10)}]`);
console.log(`✅ Powers of 2 (×12): [${powers.take(12)}]`);

// Early exit inside for...of — the sequence doesn't compute beyond what's needed
console.log(`✅ First natural > 50:`);
for (const n of naturals) {
    if (n > 50) { console.log(`   → ${n}`); break; }
}

console.log("\n=== LinkedList: for...of over custom structure ===\n");

const list = new LinkedList<string>()
    .append("TypeScript")
    .append("is")
    .append("awesome");

console.log(`📦 List size: ${list.size}`);
for (const word of list) {
    process.stdout.write(word + " ");
}
console.log();

// Works with Array.from() too
console.log(`✅ Array.from: ${JSON.stringify(Array.from(list))}`);

console.log("\n=== TreeNode: depth-first traversal with generator ===\n");

//        1
//       / \
//      2   3
//     / \
//    4   5

const root = new TreeNode(1);
root.left        = new TreeNode(2);
root.right       = new TreeNode(3);
root.left.left   = new TreeNode(4);
root.left.right  = new TreeNode(5);

console.log(`✅ DFS traversal: [${[...root]}]`);  // [1, 2, 4, 5, 3]

// --- EXERCISE ---
// Try these on your own:
// 1. Add a `reverse()` method to LinkedList that returns a new LinkedList
//    with items in reverse order. Use for...of over the original to build it.
// 2. Add a `map<U>(fn: (v: T) => U): LinkedList<U>` to LinkedList that
//    returns a new LinkedList with each value transformed.
// 3. Create a `Calendar` class that takes a month/year and is iterable —
//    for...of should yield each Date in that month from day 1 to the last day.

/**
 * RUN COMMAND:
 * npx tsx oops/advanced-oop/02-iterable-classes.ts
 */
