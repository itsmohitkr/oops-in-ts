export {};

/**
 * LESSON 57: Lazy Initialization — Defer Work Until First Access
 *
 * --- THE THEORY ---
 * Lazy initialization defers creating or computing a value until the FIRST time
 * it is actually needed. The result is then cached so subsequent accesses pay
 * zero computation cost. In OOP this is expressed as a getter that checks a backing
 * field: "if not computed yet, compute and store; return the stored value."
 * The caller sees a simple property — the caching is invisible.
 *
 * --- THE PROBLEM ---
 * Eager initialization (computing everything in the constructor) has two costs:
 * 1. TIME — constructor runs slowly for objects whose expensive properties may never
 *    be accessed in this particular call path.
 * 2. MEMORY — computed results are kept alive even if they are never read.
 * For objects with many computed properties (a report with 12 summary statistics),
 * eagerly computing all 12 on every instantiation wastes work proportional to
 * how many callers actually need each field.
 *
 * --- THE SOLUTION ---
 * Use a private backing field initialized to `null` / `undefined`. The getter checks
 * it: if null, compute and assign; return the field. This is the null-check idiom
 * (also called "memoization" when applied to method parameters).
 * TypeScript's accessor keyword (ES2022) can automate the backing field boilerplate.
 *
 * --- REAL WORLD ANALOGY ---
 * A restaurant menu: the restaurant doesn't cook every dish when you sit down —
 * it cooks each dish only when ordered. Once cooked, the dish is ready; if you ask
 * for the same dish again it can be served from the kitchen directly (cached).
 * The menu is the interface; the kitchen is lazy.
 *
 * --- INTERVIEW ANGLE ---
 * "What is lazy initialization and when would you use it?"
 * → Defer a computation until first access, then cache the result. Use it when:
 *   (a) the value is expensive to compute, (b) it may never be needed, or (c)
 *   it depends on state that may not be available at construction time.
 * "What is memoization?"
 * → Memoization caches the result of a function call keyed by its arguments.
 *   Lazy initialization is memoization with zero arguments — "compute once."
 */

// ─── 1. BASIC LAZY GETTER ────────────────────────────────────────────────────

console.log("=== 1. Basic Lazy Getter ===\n");

class ReportData {
    constructor(private readonly rawNumbers: number[]) {}

    // Backing fields — null means "not yet computed"
    private _total: number | null = null;
    private _average: number | null = null;
    private _sorted: number[] | null = null;
    private _histogram: Map<number, number> | null = null;

    // Computed once, cached forever
    get total(): number {
        if (this._total === null) {
            console.log("   [computing total...]");
            this._total = this.rawNumbers.reduce((sum, n) => sum + n, 0);
        }
        return this._total;
    }

    get average(): number {
        if (this._average === null) {
            console.log("   [computing average...]");
            this._average = this.total / this.rawNumbers.length;  // reuses cached total
        }
        return this._average;
    }

    get sorted(): number[] {
        if (this._sorted === null) {
            console.log("   [computing sorted...]");
            this._sorted = [...this.rawNumbers].sort((a, b) => a - b);
        }
        return this._sorted;
    }

    get histogram(): Map<number, number> {
        if (this._histogram === null) {
            console.log("   [computing histogram...]");
            this._histogram = new Map();
            for (const n of this.rawNumbers) {
                this._histogram.set(n, (this._histogram.get(n) ?? 0) + 1);
            }
        }
        return this._histogram;
    }
}

const report = new ReportData([3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5]);

console.log("First access — computation happens:");
console.log(`  total:   ${report.total}`);
console.log(`  average: ${report.average.toFixed(2)}`);
console.log(`  sorted:  [${report.sorted}]`);

console.log("\nSecond access — cached, no recomputation:");
console.log(`  total:   ${report.total}`);    // no "[computing...]" log
console.log(`  average: ${report.average.toFixed(2)}`);

console.log(`\n💡 histogram never accessed — never computed:`);
console.log(`   _histogram field: ${(report as unknown as { _histogram: null })._histogram}`);

// ─── 2. LAZY SINGLETON ────────────────────────────────────────────────────────

console.log("\n=== 2. Lazy Singleton — instance created only when first needed ===\n");

class ConfigService {
    private static _instance: ConfigService | null = null;

    private readonly settings: Record<string, string>;

    private constructor() {
        console.log("   [ConfigService constructor — reading config files...]");
        // Simulate expensive startup: reading env, files, etc.
        this.settings = {
            DB_URL: process.env.DATABASE_URL ?? "mongodb://localhost:27017",
            APP_ENV: process.env.NODE_ENV ?? "development",
            LOG_LEVEL: process.env.LOG_LEVEL ?? "info",
        };
    }

    static getInstance(): ConfigService {
        if (!ConfigService._instance) {
            ConfigService._instance = new ConfigService();
        }
        return ConfigService._instance;
    }

    get(key: string): string | undefined {
        return this.settings[key];
    }
}

console.log("Accessing getInstance() twice:");
const cfg1 = ConfigService.getInstance();  // constructor runs here
const cfg2 = ConfigService.getInstance();  // returns cached instance, no constructor
console.log(`✅ Same instance: ${cfg1 === cfg2}`);
console.log(`✅ DB_URL: ${cfg1.get("DB_URL")}`);

// ─── 3. MEMOIZED METHOD (cache per argument) ──────────────────────────────────

console.log("\n=== 3. Memoized Method — cache by argument ===\n");

class PrimeChecker {
    // Cache: key = number, value = isPrime result
    private cache = new Map<number, boolean>();

    isPrime(n: number): boolean {
        if (this.cache.has(n)) {
            return this.cache.get(n)!;
        }
        console.log(`   [computing isPrime(${n})...]`);
        const result = n > 1 && !Array.from({ length: Math.floor(Math.sqrt(n)) - 1 }, (_, i) => i + 2)
            .some(d => n % d === 0);
        this.cache.set(n, result);
        return result;
    }

    // Utility: first N primes — demonstrates cache benefit across repeated calls
    firstNPrimes(count: number): number[] {
        const primes: number[] = [];
        let candidate = 2;
        while (primes.length < count) {
            if (this.isPrime(candidate)) primes.push(candidate);
            candidate++;
        }
        return primes;
    }
}

const checker = new PrimeChecker();

console.log("First calls — computed:");
console.log(`  isPrime(7):  ${checker.isPrime(7)}`);
console.log(`  isPrime(10): ${checker.isPrime(10)}`);
console.log(`  isPrime(13): ${checker.isPrime(13)}`);

console.log("\nRepeat calls — from cache (no log):");
console.log(`  isPrime(7):  ${checker.isPrime(7)}`);
console.log(`  isPrime(13): ${checker.isPrime(13)}`);

console.log("\nFirst 10 primes (many repeated checks, all cached after first use):");
console.log(`  [${checker.firstNPrimes(10)}]`);

// ─── 4. LAZY CHILD OBJECTS — nested initialization ───────────────────────────

console.log("\n=== 4. Lazy Child Objects — create dependencies on demand ===\n");

class DatabaseConnection {
    private _connected = false;

    constructor(private readonly url: string) {
        // NOT connecting here — only when first query runs
        console.log(`   [DatabaseConnection created for ${url} — not connected yet]`);
    }

    private ensureConnected(): void {
        if (!this._connected) {
            console.log(`   [Connecting to ${this.url}...]`);
            this._connected = true;
        }
    }

    query(sql: string): string {
        this.ensureConnected();
        return `Result of: ${sql}`;
    }
}

class OrderRepository {
    private _db: DatabaseConnection | null = null;

    // DB connection is created lazily — only when a query is actually made
    private get db(): DatabaseConnection {
        if (!this._db) {
            this._db = new DatabaseConnection("mongodb://localhost:27017/orders");
        }
        return this._db;
    }

    findAll(): string {
        return this.db.query("SELECT * FROM orders");
    }

    findById(id: number): string {
        return this.db.query(`SELECT * FROM orders WHERE id = ${id}`);
    }
}

const repo = new OrderRepository();
console.log("Repository created — no DB connection yet.");

console.log("\nFirst query — connection established:");
console.log(`  ${repo.findAll()}`);

console.log("\nSecond query — reuses existing connection:");
console.log(`  ${repo.findById(42)}`);

// ─── 5. LAZY INITIALIZATION WITH EXPIRY ──────────────────────────────────────

console.log("\n=== 5. Lazy Cache with Expiry (TTL) ===\n");

class CachedValue<T> {
    private _value: T | null = null;
    private _computedAt: number | null = null;

    constructor(
        private readonly compute: () => T,
        private readonly ttlMs: number
    ) {}

    get value(): T {
        const now = Date.now();
        const expired = this._computedAt === null || (now - this._computedAt) > this.ttlMs;

        if (expired) {
            console.log("   [cache miss — recomputing...]");
            this._value = this.compute();
            this._computedAt = now;
        } else {
            console.log("   [cache hit]");
        }
        return this._value!;
    }

    invalidate(): void {
        this._value = null;
        this._computedAt = null;
    }
}

// Simulates fetching exchange rate from an API
let callCount = 0;
const exchangeRate = new CachedValue<number>(
    () => { callCount++; return 83.5 + Math.random() * 0.5; },  // "API call"
    5000  // 5-second TTL
);

console.log(`Rate 1: ${exchangeRate.value.toFixed(4)}`);
console.log(`Rate 2: ${exchangeRate.value.toFixed(4)}`);  // cache hit
console.log(`Rate 3: ${exchangeRate.value.toFixed(4)}`);  // cache hit
console.log(`✅ Actual compute calls: ${callCount} (expected 1)`);

exchangeRate.invalidate();
console.log(`\nAfter invalidation:`);
console.log(`Rate 4: ${exchangeRate.value.toFixed(4)}`);  // recomputes
console.log(`✅ Actual compute calls: ${callCount} (expected 2)`);

// --- EXERCISE ---
// Try these on your own:
// 1. Add a `lazy<T>(compute: () => T): () => T` utility function that wraps any
//    zero-argument function and memoizes its result. Use it in ReportData to
//    replace the manual null-check pattern.
// 2. Add a generic `Memoize` class (or use a decorator if decorators are enabled)
//    that wraps any class method and caches results by stringified arguments.
// 3. Add a `reset()` method to ReportData that clears all cached values — useful
//    when rawNumbers is replaced. Show that accessing total after reset() triggers
//    recomputation.

/**
 * RUN COMMAND:
 * npx tsx oops/advanced-oop/06-lazy-initialization.ts
 */
