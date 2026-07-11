export {};

/**
 * LESSON 03: Advanced Encapsulation — set keyword, # private fields, Singleton
 *
 * --- THE THEORY ---
 * Three advanced tools that each solve a different encapsulation problem:
 * 1. The `set` keyword — elegant property-level validation via assignment syntax
 * 2. `#` true private fields — runtime-level privacy, not just compile-time
 * 3. Private constructors — controlling HOW and HOW MANY objects can be created
 *
 * --- THE PROBLEM ---
 * TypeScript's `private` keyword is a compile-time-only check. In the compiled
 * JavaScript output, `private _balance` becomes a plain property — anyone
 * inspecting the JS at runtime can access it directly. For truly sensitive data
 * (credentials, financial balances) compile-time protection is not enough.
 *
 * --- THE SOLUTION ---
 * `#balance` (JavaScript private class field) is enforced by the JS engine itself
 * at runtime — not just by TypeScript at compile time. No bypass is possible.
 * Private constructors prevent `new MyClass()` from working outside the class,
 * enabling patterns like Singleton where only one instance must ever exist.
 *
 * --- REAL WORLD ANALOGY ---
 * Singleton = a country's presidency. No matter how many times you call
 * `getPresident()`, you always get the same person — there is only one
 * instance of the office at a time. A new election replaces the instance;
 * it does not create a second president running in parallel.
 *
 * --- INTERVIEW ANGLE ---
 * "What is the Singleton pattern?"
 * → A class that guarantees only one instance exists, using a private constructor
 *   + static `getInstance()`. Used for config managers, loggers, DB pools.
 * "What is the difference between TypeScript `private` and JavaScript `#`?"
 * → `private` is erased at compile time — the compiled JS is a plain property.
 *   `#` is a true JS private field enforced by the engine at runtime.
 *   Even `(obj as any)._balance` can bypass TypeScript `private`,
 *   but nothing can bypass `obj.#balance` from outside the class.
 */

// --- 1. THE `set` KEYWORD ---
// The `set` keyword lets callers write `light.brightness = 80` (property syntax)
// while internally running validation before the value is stored.

class SmartLight {
  private _brightness: number = 0;
  private _location: string;

  constructor(location: string) {
    this._location = location;
  }

  get brightness(): number {
    return this._brightness;
  }

  // Assignment syntax on the outside; validation method on the inside.
  // The caller writes: light.brightness = 80  — clean and readable.
  set brightness(value: number) {
    if (value < 0 || value > 100) {
      console.log(`❌ [${this._location}] Brightness ${value}% is out of range (0–100).`);
      return;
    }
    this._brightness = value;
    console.log(`💡 [${this._location}] Brightness set to ${this._brightness}%`);
  }
}

// --- 2. `#` TRUE PRIVATE FIELDS ---
// TypeScript `private _balance` compiles to:  this._balance = initialAmount;
// JavaScript `#balance` compiles to:          this.#balance = initialAmount;
//
// The difference at runtime:
//   (wallet as any)._balance     → works, bypasses TypeScript private at runtime
//   (wallet as any).#balance     → SyntaxError — the JS engine itself blocks this
//
// Use `#` for fields that MUST stay private even in the compiled output.

class SecureWallet {
  #balance: number;  // truly private — enforced by JavaScript, not just TypeScript

  constructor(initialAmount: number) {
    this.#balance = initialAmount;
  }

  deposit(amount: number): void {
    if (amount > 0) {
      this.#balance += amount;
      console.log(`✅ Deposited ₹${amount}. Balance: ₹${this.#balance}`);
    }
  }

  showBalance(): void {
    console.log(`📦 Wallet balance: ₹${this.#balance}`);
  }
}

// --- 3. PRIVATE CONSTRUCTOR (The Singleton Pattern) ---
// A private constructor prevents `new AppConfig()` from being called outside
// the class. The only way to get an instance is through `getInstance()`,
// which ensures the class creates at most ONE instance and returns it every time.

class AppConfig {
  private static _instance: AppConfig | null = null; 

  // Private data — only this class manages it
  private readonly _settings: Map<string, string> = new Map();

  // Private constructor: cannot call `new AppConfig()` outside this class
  private constructor() {
    // Simulate loading from environment on first (and only) creation
    this._settings.set("apiUrl", "https://api.production.com");
    this._settings.set("timeout", "5000");
    this._settings.set("retries", "3");
    console.log("💡 AppConfig initialised (this runs only once).");
  }

  // The single public entry point — returns existing instance or creates first one
  static getInstance(): AppConfig {
    if (!AppConfig._instance) {
      AppConfig._instance = new AppConfig();
    }
    return AppConfig._instance;  // always the same object
  }

  get(key: string): string | undefined {
    return this._settings.get(key);
  }
}

// --- TESTING ---

console.log("=== 1. SmartLight (set keyword) ===\n");
const bedroomLight = new SmartLight("Bedroom");
bedroomLight.brightness = 75;   // ✅ valid
bedroomLight.brightness = 150;  // ❌ rejected by setter
bedroomLight.brightness = -10;  // ❌ rejected by setter
console.log(`📦 Final brightness: ${bedroomLight.brightness}%`);

console.log("\n=== 2. SecureWallet (# private field) ===\n");
const wallet = new SecureWallet(1000);
wallet.showBalance();
wallet.deposit(500);
wallet.showBalance();
// (wallet as any).#balance = 9999999; // ❌ SyntaxError at runtime — truly unreachable

console.log("\n=== 3. AppConfig (Singleton) ===\n");
const config1 = AppConfig.getInstance();  // creates the one instance
const config2 = AppConfig.getInstance();  // returns the SAME instance (no new log)
const config3 = AppConfig.getInstance();  // same again

console.log(`✅ config1 === config2: ${config1 === config2}`);  // true
console.log(`✅ config1 === config3: ${config1 === config3}`);  // true
console.log(`📦 API URL: ${config1.get("apiUrl")}`);
// new AppConfig(); // ❌ Won't compile: Constructor of class 'AppConfig' is private.

// --- EXERCISE ---
// Try these on your own:
// 1. Add a `#pin: string` true private field to SecureWallet. Add a
//    `changePin(oldPin, newPin)` method that only updates if oldPin matches.
// 2. Add a `set(key, value)` method to AppConfig. Then prove that both
//    config1 and config2 see the updated value — because they're the same object.
// 3. Create a `ConnectionPool` Singleton that tracks a `#activeConnections: number`,
//    exposes `acquire()` and `release()` methods, and enforces a max of 5 connections.

/**
 * RUN COMMAND:
 * npx tsx oops/encapsulation/03-advanced-encapsulation.ts
 */
