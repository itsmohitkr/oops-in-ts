export {};

/**
 * RUNTIME VS COMPILE-TIME POLYMORPHISM
 * ======================================
 *
 * THE THEORY:
 * Polymorphism has two distinct flavors:
 * 1. COMPILE-TIME (Static) — resolved when TypeScript compiles your code.
 *    Achieved via method overloading: multiple call signatures for one function.
 *    The compiler picks the right signature based on argument types.
 *
 * 2. RUNTIME (Dynamic) — resolved when JavaScript actually executes.
 *    Achieved via method overriding: child classes replace parent methods.
 *    JavaScript's prototype chain does the dispatch — the right method runs
 *    based on the actual object type, not the declared type.
 *
 * THE PROBLEM:
 * Many developers confuse TypeScript overloading with C++/Java overloading.
 * In TypeScript, overloading is purely a type-level feature — there is only
 * ONE function in the compiled JavaScript. The "overloads" are just type hints
 * for the compiler and for IDE IntelliSense.
 *
 * THE SOLUTION:
 * - Use overloading when a function can accept different argument shapes and
 *   the behavior differs based on argument type (compile-time).
 * - Use overriding when different object types should respond differently to
 *   the same method call (runtime).
 * - Use `instanceof` sparingly — if you're writing a lot of instanceof checks,
 *   you're probably missing an opportunity for runtime polymorphism.
 *
 * REAL WORLD ANALOGY:
 * Compile-time polymorphism: A bank teller who speaks both English and Hindi.
 * They decide which language to use BEFORE they open their mouth, based on
 * who walked in (compile-time decision based on types).
 *
 * Runtime polymorphism: A payment machine that accepts Visa, Mastercard, or
 * UPI. The same "process" button is pressed, but the machine decides at
 * runtime which payment network to route to based on the card/app presented.
 *
 * INTERVIEW ANGLE:
 * "TypeScript's overloading is compile-time only — at runtime there is exactly
 * one function body. The overload signatures disappear after compilation.
 * True runtime polymorphism comes from the prototype chain: JavaScript looks
 * up the method on the actual object, not the declared variable type."
 */

// === PART 1: COMPILE-TIME POLYMORPHISM — METHOD OVERLOADING ===

// A payment processor that can process payments in different ways
// depending on what arguments are provided.

// These are OVERLOAD SIGNATURES — they describe valid call patterns.
// They have no body. They're purely type declarations.
function processPayment(amount: number): string;
function processPayment(amount: number, currency: string): string;
function processPayment(amount: number, currency: string, description: string): string;

// This is the IMPLEMENTATION SIGNATURE — it must handle ALL the above cases.
// It is the ONLY function that exists in the compiled JavaScript output.
// Callers cannot call the implementation signature directly — they use the overloads.
function processPayment(amount: number, currency?: string, description?: string): string {
  // At runtime, there's ONE function. We must handle all cases manually.
  const curr = currency ?? "USD";
  const desc = description ?? "Payment";
  return `[${curr}] Processed $${amount.toFixed(2)} — ${desc}`;
}

// TypeScript picks the right overload signature at compile time based on args.
// The same JavaScript function runs in all three cases at runtime.
const p1 = processPayment(99.99);                          // uses overload 1
const p2 = processPayment(150.00, "EUR");                  // uses overload 2
const p3 = processPayment(250.00, "GBP", "Hotel booking"); // uses overload 3

// --- OVERLOADED METHOD ON A CLASS ---
class PaymentGateway {
  private _merchantId: string;

  constructor(merchantId: string) {
    this._merchantId = merchantId;
  }

  // Overload signatures — call patterns the compiler will accept.
  charge(amount: number): string;
  charge(amount: number, currency: string): string;

  // Implementation — must be compatible with ALL signatures above.
  charge(amount: number, currency: string = "USD"): string {
    return `Merchant ${this._merchantId}: charged ${currency} ${amount.toFixed(2)}`;
  }
}

// === PART 2: RUNTIME POLYMORPHISM — METHOD OVERRIDING ===

// Base class defines the contract for all payment types.
abstract class Payment {
  constructor(protected _amount: number, protected _reference: string) {}

  // This is the method that will be overridden — each payment type
  // processes differently, but callers only see `Payment`.
  abstract process(): string;

  // Template method: calls `process()` (which will be the child's version),
  // then adds common logging. Demonstrates runtime dispatch within the base class.
  executeAndLog(): void {
    const result = this.process(); // At runtime: calls the CHILD's process()
    console.log(`  [LOG] Ref:${this._reference} | ${result}`);
  }
}

class CreditCardPayment extends Payment {
  private _cardLastFour: string;

  constructor(amount: number, reference: string, cardLastFour: string) {
    super(amount, reference);
    this._cardLastFour = cardLastFour;
  }

  // Overrides parent's abstract method. This version runs when the object
  // is a CreditCardPayment — even if the variable type is `Payment`.
  process(): string {
    return `Credit Card ****${this._cardLastFour} | $${this._amount.toFixed(2)} | Network: Visa`;
  }
}

class UPIPayment extends Payment {
  private _upiId: string;

  constructor(amount: number, reference: string, upiId: string) {
    super(amount, reference);
    this._upiId = upiId;
  }

  process(): string {
    return `UPI ${this._upiId} | ₹${(this._amount * 83).toFixed(2)} | Via: BHIM`;
  }
}

class NetBankingPayment extends Payment {
  private _bankCode: string;
  private _accountNumber: string;

  constructor(amount: number, reference: string, bankCode: string, account: string) {
    super(amount, reference);
    this._bankCode = bankCode;
    this._accountNumber = account;
  }

  process(): string {
    const masked = `XXXX${this._accountNumber.slice(-4)}`;
    return `Net Banking [${this._bankCode}] Acc:${masked} | $${this._amount.toFixed(2)}`;
  }
}

// === PART 3: typeof vs instanceof FOR TYPE NARROWING ===

// `typeof` works for primitive types only: string, number, boolean, etc.
function formatAmount(value: string | number): string {
  if (typeof value === "string") {
    // TypeScript narrows to `string` inside this block
    return parseFloat(value).toFixed(2);
  }
  // TypeScript narrows to `number` here
  return value.toFixed(2);
}

// `instanceof` works for class instances — it checks the prototype chain.
// Use it for type narrowing, but AVOID it in polymorphic dispatch code.
function describePayment(payment: Payment): string {
  // This works, but it's a CODE SMELL in polymorphic code.
  // If you add WalletPayment tomorrow, you must edit THIS function.
  // Better design: add a `paymentType()` abstract method to Payment.
  if (payment instanceof CreditCardPayment) return "Credit card payment";
  if (payment instanceof UPIPayment) return "UPI payment";
  if (payment instanceof NetBankingPayment) return "Net banking payment";
  return "Unknown payment method";
}

// The polymorphic version — NO instanceof needed. Open for extension.
abstract class PaymentV2 {
  abstract process(): string;
  abstract paymentType(): string; // Each child describes itself
}

// === TESTING ===

console.log("✅ Compile-time overloading — same function, different signatures:");
console.log(" ", p1);
console.log(" ", p2);
console.log(" ", p3);

const gateway = new PaymentGateway("MERCH_001");
console.log("  Gateway:", gateway.charge(500));
console.log("  Gateway:", gateway.charge(750.50, "JPY"));

console.log("\n✅ Runtime polymorphism — same variable type, different behavior:");
// All declared as `Payment[]` — the loop doesn't know the concrete types.
const payments: Payment[] = [
  new CreditCardPayment(199.99, "REF001", "4242"),
  new UPIPayment(85.00, "REF002", "user@okaxis"),
  new NetBankingPayment(500.00, "REF003", "HDFC", "0987654321"),
];

// One loop, three different `process()` implementations run automatically.
payments.forEach(p => p.executeAndLog());

console.log("\n💡 typeof for primitives:");
console.log("  Format '99.5':", formatAmount("99.5"));
console.log("  Format 42:", formatAmount(42));

console.log("\n❌ instanceof in polymorphic code (code smell — avoid this pattern):");
payments.forEach(p => console.log(" ", describePayment(p)));
console.log("  ^ Each new Payment subtype requires editing describePayment(). Bad design.");

console.log("\n📦 Runtime proof — variable is Payment, object is CreditCardPayment:");
const p: Payment = new CreditCardPayment(100, "TEST", "9999");
console.log(`  Declared type: Payment | Runtime type: ${p.constructor.name}`);
console.log(`  p.process() calls CreditCardPayment's version: ${p.process()}`);

// --- EXERCISE ---
// 1. Add a `WalletPayment` class (e.g., Apple Pay / Google Pay). Add it to the
//    `payments` array and confirm the forEach loop handles it with zero changes.

// 2. Add a fourth overload signature to `processPayment()` that accepts
//    `(amount: number, currency: string, description: string, taxRate: number)`
//    and adds tax to the amount in its output.

// 3. Refactor `describePayment()` to NOT use instanceof. Add an abstract
//    `paymentType(): string` method to the Payment base class, and implement
//    it in each subclass. Then `describePayment` becomes one line: `payment.paymentType()`.

/**
 * RUN COMMAND: npx tsx oops/polymorphism/02-runtime-vs-compiletime.ts
 */
