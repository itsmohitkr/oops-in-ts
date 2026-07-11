export {};

/**
 * LESSON 02: Getters and Setters — Controlled Property Access
 *
 * --- THE THEORY ---
 * A getter provides a controlled READ window into private data — it looks like
 * a property from the outside but runs method logic internally. A setter (using
 * the `set` keyword) provides a controlled WRITE window with validation before
 * the value is committed. Together they give you the clean syntax of direct
 * property access with the control of a method.
 *
 * --- THE PROBLEM ---
 * If `_balance` is private, you can't read it directly from outside.
 * If you make it public, any code can do `account._balance = -99999`,
 * bypassing all validation and corrupting the account state.
 * You need both: readable from outside, but writable only through validation.
 *
 * --- THE SOLUTION ---
 * `get balance()` — a getter that looks like `account.balance` from outside,
 * but internally runs a method. You can add logic (logging, transformation)
 * without the caller knowing.
 * `set temperature(value)` — a setter that looks like `t.temperature = 22`
 * from outside but runs validation before accepting the new value.
 *
 * --- REAL WORLD ANALOGY ---
 * A vending machine. You can SEE the items through the glass panel (getter —
 * read-only view of the inventory). You insert money and press a button to get
 * one (controlled setter — validation before the item is dispensed). You cannot
 * open the machine and grab items directly — the interface enforces the rules.
 *
 * --- INTERVIEW ANGLE ---
 * "Why use a getter instead of just making the property public?"
 * → Getters let you add logic (lazy computation, logging, format transformation)
 *   LATER without changing the caller's code. The public API stays stable even
 *   if the internal implementation changes. It also prevents external mutation.
 * "What is the difference between a get/set pair and a public property?"
 * → With get/set you can make something read-only (only getter, no setter),
 *   validate writes, add side-effects like logging, or compute values on the fly.
 */

// --- EXAMPLE 1: getter for read-only access ---

class BankAccount {
  private _balance: number;
  public readonly accountNumber: string;  // readonly: set once, never changed

  constructor(initialBalance: number, accountNumber: string) {
    this.accountNumber = accountNumber;
    // Validate at construction time too — no negative starting balance
    this._balance = initialBalance >= 0 ? initialBalance : 0;
  }

  // GETTER: `account.balance` reads _balance without exposing mutation
  // The caller sees a property, we run a method. Clean API, internal control.
  get balance(): number {
    return this._balance;
  }

  // Setter-style methods for writes — validation lives here, not scattered
  // across callers. Every deposit goes through this one chokepoint.
  public deposit(amount: number): void {
    if (amount <= 0) {
      console.log("❌ Deposit must be a positive amount.");
      return;
    }
    this._balance += amount;
    console.log(`✅ Deposited ₹${amount}. New balance: ₹${this._balance}`);
  }

  public withdraw(amount: number): void {
    if (amount <= 0) {
      console.log("❌ Withdrawal amount must be positive.");
      return;
    }
    if (amount > this._balance) {
      console.log(`❌ Insufficient funds. Balance: ₹${this._balance}`);
      return;
    }
    this._balance -= amount;
    console.log(`✅ Withdrew ₹${amount}. Remaining: ₹${this._balance}`);
  }
}

// --- EXAMPLE 2: the `set` keyword for property-level validation ---
// When the assignment syntax `obj.property = value` should trigger validation,
// use the `set` keyword. It makes the setter look exactly like property assignment.

class SmartThermostat {
  private _temperature: number = 20;  // default room temperature
  private _location: string;

  constructor(location: string) {
    this._location = location;
  }

  get temperature(): number {
    return this._temperature;
  }

  // The `set` keyword: callers write `thermostat.temperature = 25`
  // but this method runs first — validation before the value is stored.
  set temperature(value: number) {
    if (value < 16 || value > 30) {
      console.log(`❌ Invalid temperature ${value}°C. Range is 16–30°C.`);
      return;  // reject — _temperature stays unchanged
    }
    this._temperature = value;
    console.log(`💡 [${this._location}] Temperature set to ${this._temperature}°C`);
  }

  get location(): string {
    return this._location;
  }
}

// --- TESTING ---

console.log("--- BankAccount (getter + setter methods) ---\n");

const account = new BankAccount(1000, "ACC-001");
console.log(`📦 Account: ${account.accountNumber}`);
console.log(`📦 Initial balance (via getter): ₹${account.balance}`);

account.deposit(500);
account.withdraw(200);
account.withdraw(5000);  // blocked by validation
account.deposit(-100);   // blocked by validation

// account._balance = 999999; // ❌ Won't compile: '_balance' is private
// account.accountNumber = "X"; // ❌ Won't compile: 'accountNumber' is readonly

console.log("\n--- SmartThermostat (set keyword) ---\n");

const livingRoom = new SmartThermostat("Living Room");
livingRoom.temperature = 22;   // ✅ valid — runs the setter
livingRoom.temperature = 25;   // ✅ valid
livingRoom.temperature = 45;   // ❌ blocked by setter validation
livingRoom.temperature = 5;    // ❌ blocked

console.log(`\n✅ Current temperature: ${livingRoom.temperature}°C`);

// --- EXERCISE ---
// Try these on your own:
// 1. Add a `get formattedBalance(): string` to BankAccount that returns the
//    balance as "₹1,000.00" (formatted with commas and 2 decimal places).
// 2. Add a `minBalance: number` parameter to BankAccount's constructor and
//    update withdraw() to prevent the balance from dropping below it.
// 3. Add a `get temperatureInFahrenheit(): number` to SmartThermostat that
//    returns the Celsius value converted to Fahrenheit (formula: C × 9/5 + 32).
//    This computed getter shows how getters can return derived values, not just stored ones.

/**
 * RUN COMMAND:
 * npx tsx oops/encapsulation/02-getters-setters.ts
 */
