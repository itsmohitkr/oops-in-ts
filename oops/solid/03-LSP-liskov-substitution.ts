export {};

/**
 * THE THEORY:
 * Liskov Substitution Principle (LSP) — if S is a subtype of T,
 * then objects of type T may be replaced with objects of type S
 * WITHOUT altering the correctness of the program.
 *
 * In plain English: a subclass must be FULLY usable wherever its parent is used.
 * It must honor the parent's contract — not just its method signatures,
 * but its behavioral expectations (preconditions, postconditions, invariants).
 *
 * THE PROBLEM:
 * `Square extends Rectangle` — mathematically a square IS a rectangle.
 * But programmatically, setting width on a Square must also set height.
 * This breaks the Rectangle invariant: "width and height are independent."
 * Code that works perfectly with Rectangle silently produces wrong results with Square.
 *
 * THE SOLUTION:
 * When you can't honor the parent's contract, don't inherit — use a common interface instead.
 * Both Rectangle and Square can implement IShape without implying substitutability.
 *
 * REAL WORLD ANALOGY:
 * A `ReadOnlyFile` that extends `File` cannot honor `write()` — it throws.
 * Any code that uses a `File` and calls `write()` will break with a `ReadOnlyFile`.
 * LSP says: don't model this as inheritance. Use composition or separate interfaces.
 *
 * INTERVIEW ANGLE:
 * "LSP violations often appear as: overrides that throw NotImplementedException,
 *  or overrides that silently do nothing. If you can't honor the contract,
 *  don't inherit — use composition or a shared interface instead.
 *  Detection signal: needing `instanceof` checks to handle different subtypes differently."
 */

// --- VIOLATION 1: The Classic Rectangle/Square Problem ---

class Rectangle {
  protected _width: number;
  protected _height: number;

  constructor(width: number, height: number) {
    this._width = width;
    this._height = height;
  }

  // Rectangle contract: width and height are INDEPENDENT
  setWidth(w: number): void {
    this._width = w;
  }

  setHeight(h: number): void {
    this._height = h;
  }

  get width(): number {
    return this._width;
  }
  get height(): number {
    return this._height;
  }

  area(): number {
    return this._width * this._height;
  }
}

// Mathematically: every square is a rectangle. Programmatically: WRONG.
class Square extends Rectangle {
  constructor(side: number) {
    super(side, side);
  }

  // To maintain the "equal sides" invariant of a square,
  // we must override BOTH setters — breaking Rectangle's contract.
  setWidth(w: number): void {
    // A square MUST keep both sides equal
    this._width = w;
    this._height = w; // Rectangle never does this — contract violated!
  }

  setHeight(h: number): void {
    this._width = h; // Same issue in reverse
    this._height = h;
  }
}

// This function is written against Rectangle's contract:
// "after setWidth(5), width is 5 and height is unchanged"
function assertRectangleBehavior(r: Rectangle): void {
  r.setWidth(5);
  r.setHeight(4);
  const expected = 20;
  const actual = r.area();
  if (actual === expected) {
    console.log(`✅ Area is ${actual} — correct`);
  } else {
    // Square produces 16 (4×4) not 20 (5×4) — LSP violated
    console.log(`❌ Area is ${actual}, expected ${expected} — LSP VIOLATED`);
  }
}

console.log("--- Rectangle/Square LSP violation ---");
assertRectangleBehavior(new Rectangle(10, 10)); // passes
assertRectangleBehavior(new Square(10));         // FAILS — LSP violated

// --- FIX: Use a shared interface, not inheritance ---
// Neither Rectangle nor Square "IS-A" the other in the programming sense.
// They both implement IShape — but they are NOT substitutable for each other.

interface IShape {
  area(): number;
  perimeter(): number;
  describe(): string;
}

class FixedRectangle implements IShape {
  constructor(private readonly width: number, private readonly height: number) {}

  area(): number {
    return this.width * this.height;
  }

  perimeter(): number {
    return 2 * (this.width + this.height);
  }

  describe(): string {
    return `Rectangle ${this.width}×${this.height}`;
  }
}

class FixedSquare implements IShape {
  constructor(private readonly side: number) {}

  area(): number {
    return this.side * this.side; // no identity confusion — it owns its own formula
  }

  perimeter(): number {
    return 4 * this.side;
  }

  describe(): string {
    return `Square ${this.side}×${this.side}`;
  }
}

// Any function accepting IShape works correctly with EITHER — true LSP
function printShapeInfo(shape: IShape): void {
  console.log(`  ${shape.describe()} | area=${shape.area()} | perimeter=${shape.perimeter()}`);
}

console.log("\n✅ IShape hierarchy — no substitution issues:");
printShapeInfo(new FixedRectangle(5, 4));
printShapeInfo(new FixedSquare(5));

// --- VIOLATION 2: Payment Gateway — reversal contract breach ---

abstract class PaymentGateway {
  abstract charge(amount: number): string; // all gateways can charge
  abstract reversePayment(transactionId: string): string; // ← dangerous assumption
}

class CreditCardGateway extends PaymentGateway {
  charge(amount: number): string {
    return `[CC] Charged ₹${amount} | txn_cc_${Date.now()}`;
  }

  reversePayment(transactionId: string): string {
    return `[CC] Reversed ${transactionId}`; // credit cards support reversal — OK
  }
}

// BankTransfer CANNOT reverse once settled — but inheriting forces us to implement it
class BankTransferGateway extends PaymentGateway {
  charge(amount: number): string {
    return `[BANK] Transferred ₹${amount} | txn_bt_${Date.now()}`;
  }

  reversePayment(_transactionId: string): string {
    // LSP VIOLATION: caller expects reversal to work; we throw instead
    throw new Error("Bank transfers cannot be reversed after settlement");
  }
}

// Caller trusts the base class contract — reversePayment should WORK
function processRefund(gateway: PaymentGateway, txnId: string): void {
  try {
    const result = gateway.reversePayment(txnId);
    console.log("✅ Refund:", result);
  } catch (err) {
    console.log("❌ LSP violation — unexpected throw:", (err as Error).message);
  }
}

console.log("\n--- Payment Gateway LSP violation ---");
processRefund(new CreditCardGateway(), "txn_001"); // works
processRefund(new BankTransferGateway(), "txn_002"); // breaks — LSP violated

// --- FIX: Segregate the interface by capability ---

interface IChargeable {
  charge(amount: number): string;
}

interface IReversible {
  reversePayment(transactionId: string): string;
}

// CreditCard supports both capabilities
class FixedCreditCardGateway implements IChargeable, IReversible {
  charge(amount: number): string {
    return `[CC] Charged ₹${amount}`;
  }

  reversePayment(transactionId: string): string {
    return `[CC] Reversed ${transactionId}`;
  }
}

// BankTransfer only promises what it CAN do
class FixedBankTransferGateway implements IChargeable {
  charge(amount: number): string {
    return `[BANK] Transferred ₹${amount}`;
  }
  // No reversePayment — TypeScript won't let you call it by accident
}

// Functions now accept only what they truly need — no broken contracts possible
function chargeCustomer(gateway: IChargeable, amount: number): void {
  console.log("✅ Charge:", gateway.charge(amount));
}

function refundCustomer(gateway: IReversible, txnId: string): void {
  console.log("✅ Refund:", gateway.reversePayment(txnId));
}

console.log("\n✅ Segregated interfaces — LSP respected:");
chargeCustomer(new FixedCreditCardGateway(), 500);
chargeCustomer(new FixedBankTransferGateway(), 1000);
refundCustomer(new FixedCreditCardGateway(), "txn_cc_001");
// refundCustomer(new FixedBankTransferGateway(), ...) — TypeScript ERROR at compile time ✅

// --- EXERCISE ---
// 1. `Bird → FlyingBird → Eagle`. Now add `Ostrich` which can't fly.
//    Redesign using interfaces: `IFlyable`, `IRunnable` — no broken contracts.
//
// 2. Write a `FileReader` and `FileWriter` pair. Show why `ReadOnlyFile extends FileWriter`
//    would violate LSP. Fix using `IReadable` and `IWritable` interfaces.
//
// 3. Detect this LSP violation: a `Logger` base class with `log(message)` and `flush()`.
//    `InMemoryLogger` ignores `flush()` (no-op). Is this a violation?
//    What invariants does `flush()` imply? Discuss.

/**
 * RUN COMMAND: npx tsx oops/solid/03-LSP-liskov-substitution.ts
 */
