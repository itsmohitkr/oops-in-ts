export {};

/**
 * THE THEORY:
 * Singleton is a creational pattern that ensures a class has ONLY ONE instance
 * throughout the entire application lifecycle, and provides a global access point
 * to that instance.
 *
 * THE PROBLEM:
 * Some resources must be shared and consistent across your entire app:
 * - A database connection pool (you don't want 100 pools — you want ONE managed pool)
 * - An application config (reading from disk every time is wasteful and inconsistent)
 * - A logger (all logs should flow through one channel with consistent formatting)
 * Creating these with `new` every time gives you separate, uncoordinated instances.
 *
 * THE SOLUTION:
 * 1. Make the constructor PRIVATE so nobody outside can call `new MyClass()`
 * 2. Store the single instance in a PRIVATE STATIC field on the class itself
 * 3. Expose a STATIC `getInstance()` method that creates on first call, returns on all subsequent calls
 *
 * REAL WORLD ANALOGY:
 * A country has only ONE government. You don't create a new government each time
 * you need to interact with it — you always refer to THE government that exists.
 *
 * INTERVIEW ANGLE:
 * "In JavaScript, Singleton isn't about thread-safety — it's about ensuring a
 * single instance. JavaScript runs on a single thread (the event loop), so there's
 * no race condition where two threads could simultaneously pass the 'if no instance'
 * check and both create instances. But Singletons make testing hard because they
 * carry state between tests. The fix: use Dependency Injection — inject the
 * dependency rather than having classes reach for a global."
 */

// --- CONFIGURATION MANAGER SINGLETON ---

type AppConfig = {
  environment: "development" | "production" | "test";
  apiBaseUrl: string;
  maxRetries: number;
  featureFlags: Record<string, boolean>;
};

class ConfigurationManager {
  // The single instance lives here, on the class itself (static = belongs to the class, not any instance)
  private static instance: ConfigurationManager;

  // All config data is private — mutations must go through controlled methods
  private config: AppConfig;

  // PRIVATE constructor: prevents `new ConfigurationManager()` from outside this class
  // This is the lock that enforces the single-instance constraint
  private constructor() {
    // In a real app, this would read from environment variables, a config file, etc.
    // We initialize ONCE here, and that's the only time this constructor ever runs.
    this.config = {
      environment: "development",
      apiBaseUrl: "https://api.example.com",
      maxRetries: 3,
      featureFlags: {
        darkMode: true,
        betaFeatures: false,
      },
    };
    console.log("💡 ConfigurationManager initialized (this should only appear once!)");
  }

  // The ONLY way to access the instance from outside
  // Lazy initialization: the instance is created only when first needed, not at app start
  public static getInstance(): ConfigurationManager {
    if (!ConfigurationManager.instance) {
      // WHY 'static': we're calling a constructor that belongs to the class,
      // not to any instance that already exists
      ConfigurationManager.instance = new ConfigurationManager();
    }
    return ConfigurationManager.instance;
  }

  public get<K extends keyof AppConfig>(key: K): AppConfig[K] {
    return this.config[key];
  }

  public set<K extends keyof AppConfig>(key: K, value: AppConfig[K]): void {
    this.config[key] = value;
  }

  public isFeatureEnabled(flag: string): boolean {
    return this.config.featureFlags[flag] ?? false;
  }
}

// --- DATABASE CONNECTION POOL SINGLETON ---
// A real-world scenario: you want exactly one pool managing all DB connections

class DatabaseConnectionPool {
  private static instance: DatabaseConnectionPool;
  private connections: string[] = [];
  private readonly maxConnections = 5;

  private constructor() {
    // Simulate pre-warming the connection pool
    for (let i = 1; i <= this.maxConnections; i++) {
      this.connections.push(`connection-${i}`);
    }
    console.log(`💡 DB Pool created with ${this.maxConnections} connections`);
  }

  public static getInstance(): DatabaseConnectionPool {
    if (!DatabaseConnectionPool.instance) {
      DatabaseConnectionPool.instance = new DatabaseConnectionPool();
    }
    return DatabaseConnectionPool.instance;
  }

  public acquireConnection(): string | null {
    return this.connections.pop() ?? null; // returns null if pool is exhausted
  }

  public releaseConnection(conn: string): void {
    this.connections.push(conn);
  }

  public getAvailableCount(): number {
    return this.connections.length;
  }
}

// --- SINGLETON REGISTRY PATTERN ---
// A more advanced pattern: manage MULTIPLE named singletons through a central registry.
// Useful when you want isolated singletons (e.g., per-tenant in a multi-tenant app).

class ApplicationLogger {
  // The registry: a Map from a name key to a logger instance
  private static registry: Map<string, ApplicationLogger> = new Map();
  private readonly namespace: string;

  private constructor(namespace: string) {
    this.namespace = namespace;
  }

  // Named getInstance: each unique namespace gets its own singleton
  public static getLogger(namespace: string): ApplicationLogger {
    if (!ApplicationLogger.registry.has(namespace)) {
      ApplicationLogger.registry.set(namespace, new ApplicationLogger(namespace));
    }
    return ApplicationLogger.registry.get(namespace)!;
  }

  public log(message: string): void {
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] [${this.namespace}] ${message}`);
  }

  public static getRegisteredNamespaces(): string[] {
    return Array.from(ApplicationLogger.registry.keys());
  }
}

// --- WHEN SINGLETON BECOMES AN ANTI-PATTERN ---
// Problem: if a class reaches for a Singleton directly, you can't inject a mock in tests.
//
//   class OrderService {
//     process() {
//       const db = DatabaseConnectionPool.getInstance(); // HARD dependency — untestable!
//     }
//   }
//
// The fix — Dependency Injection:
//   class OrderService {
//     constructor(private db: DatabaseConnectionPool) {} // Injectable — testable!
//   }
//   // In tests: pass a mock. In prod: pass the singleton.

// --- TESTING ---

console.log("\n--- Singleton Identity Test ---");
const config1 = ConfigurationManager.getInstance();
const config2 = ConfigurationManager.getInstance();
// Both variables point to the EXACT SAME object in memory
console.log(config1 === config2 ? "✅ Same instance confirmed" : "❌ Different instances — bug!");

config1.set("environment", "production");
// config2 reflects the change because they ARE the same object
console.log(
  config2.get("environment") === "production"
    ? "✅ Mutation visible across all references"
    : "❌ Mutation not shared — not a singleton"
);

console.log("\n--- Feature Flag Test ---");
console.log(config1.isFeatureEnabled("darkMode") ? "✅ darkMode is ON" : "❌ darkMode is OFF");
console.log(config1.isFeatureEnabled("betaFeatures") ? "❌ betaFeatures should be OFF" : "✅ betaFeatures is OFF");

console.log("\n--- Connection Pool Test ---");
const pool = DatabaseConnectionPool.getInstance();
const conn = pool.acquireConnection();
console.log(conn ? `✅ Acquired: ${conn}` : "❌ No connections available");
console.log(`📦 Connections remaining: ${pool.getAvailableCount()}`);
pool.releaseConnection(conn!);
console.log(`✅ Released. Connections now: ${pool.getAvailableCount()}`);

console.log("\n--- Logger Registry Test ---");
const authLogger = ApplicationLogger.getLogger("AuthService");
const payLogger = ApplicationLogger.getLogger("PaymentService");
const authLogger2 = ApplicationLogger.getLogger("AuthService"); // same as authLogger
console.log(authLogger === authLogger2 ? "✅ Same AuthService logger instance" : "❌ Different instances");
console.log(authLogger === payLogger ? "❌ Should be different namespaces" : "✅ Different namespaces, different loggers");
authLogger.log("User login successful");
payLogger.log("Payment processed: $49.99");
console.log(`📦 Registered namespaces: ${ApplicationLogger.getRegisteredNamespaces().join(", ")}`);

// --- EXERCISE ---
// 1. Add a `reset()` static method to ConfigurationManager that nullifies the instance.
//    Why is this useful? (Hint: test teardown). What are the dangers of exposing it in prod?
//
// 2. Implement a `ThemeManager` singleton that stores the active theme (light/dark),
//    provides a `toggle()` method, and emits a console message every time the theme changes.
//
// 3. Convert the `DatabaseConnectionPool` to use the Registry pattern so you can have
//    separate pools for separate databases (e.g., "primary" and "analytics").

/**
 * RUN COMMAND: npx tsx oops/design-patterns/creational/01-singleton-full.ts
 */
