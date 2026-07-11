export {};

/**
 * THE THEORY:
 * Strategy is a behavioral pattern that defines a family of algorithms, encapsulates
 * each one in its own class, and makes them interchangeable. The Context class holds
 * a reference to a Strategy and delegates work to it — allowing the algorithm to
 * vary independently from the clients that use it.
 *
 * THE PROBLEM:
 * Imagine a sort function with a big switch statement:
 *   if (type === "bubble") { ... bubble sort code ... }
 *   else if (type === "quick") { ... quicksort code ... }
 *   else if (type === "merge") { ... merge sort code ... }
 *
 * Every new algorithm requires modifying this class. It violates OCP. Tests for
 * one algorithm risk breaking another. The algorithms can't be reused across different
 * contexts. And the logic becomes deeply nested and hard to read.
 *
 * THE SOLUTION:
 * Extract each algorithm into its own class with a shared interface.
 * The Context keeps a reference to the current strategy and delegates to it.
 * Swapping algorithms at runtime is as simple as calling `setStrategy(new QuickSort())`.
 *
 * REAL WORLD ANALOGY:
 * Navigation apps offer route strategies: Fastest, Shortest, Avoid Tolls, Walking.
 * The map and the destination don't change — only the algorithm for computing
 * the route changes. You can switch strategies mid-journey without restarting.
 *
 * CONNECTION TO OCP (Open/Closed Principle):
 * Adding a new sort algorithm = creating a new class. Zero changes to SortContext.
 * The context is OPEN for extension (new strategies), CLOSED for modification.
 *
 * INTERVIEW ANGLE:
 * "Strategy is the pattern that replaces switch/if-else blocks with polymorphism —
 * each case becomes its own class. It also decouples the 'what' (which algorithm)
 * from the 'when' (the context that runs it), enabling runtime strategy swapping."
 */

// ============================================================
// DOMAIN 1: SORTING ALGORITHMS
// ============================================================

// The Strategy Interface — all sorting algorithms must honor this contract
interface ISortStrategy {
  sort(data: number[]): number[];
  getName(): string;
}

// --- Concrete Strategies ---
// Each is a standalone class. They can be tested in isolation, reused across
// multiple contexts, and added without touching any existing code.

class BubbleSortStrategy implements ISortStrategy {
  getName(): string {
    return "Bubble Sort";
  }

  // O(n²) — simple but slow. Best for small, nearly-sorted arrays.
  sort(data: number[]): number[] {
    const arr = [...data]; // never mutate the input — return a new array
    const n = arr.length;
    for (let i = 0; i < n - 1; i++) {
      for (let j = 0; j < n - i - 1; j++) {
        if (arr[j] > arr[j + 1]) {
          [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]]; // ES6 destructuring swap
        }
      }
    }
    return arr;
  }
}

class QuickSortStrategy implements ISortStrategy {
  getName(): string {
    return "Quick Sort";
  }

  // O(n log n) average — excellent for large random datasets.
  // Pivot selection matters in practice; we use the last element here for simplicity.
  sort(data: number[]): number[] {
    if (data.length <= 1) return [...data];
    return this.quickSort([...data]);
  }

  private quickSort(arr: number[]): number[] {
    if (arr.length <= 1) return arr;
    const pivot = arr[arr.length - 1];
    const left = arr.slice(0, -1).filter((x) => x <= pivot);
    const right = arr.slice(0, -1).filter((x) => x > pivot);
    return [...this.quickSort(left), pivot, ...this.quickSort(right)];
  }
}

class MergeSortStrategy implements ISortStrategy {
  getName(): string {
    return "Merge Sort";
  }

  // O(n log n) guaranteed — stable sort. Best when stability matters (e.g., sorting records).
  // Uses O(n) extra space for the merge step.
  sort(data: number[]): number[] {
    return this.mergeSort([...data]);
  }

  private mergeSort(arr: number[]): number[] {
    if (arr.length <= 1) return arr;
    const mid = Math.floor(arr.length / 2);
    const left = this.mergeSort(arr.slice(0, mid));
    const right = this.mergeSort(arr.slice(mid));
    return this.merge(left, right);
  }

  private merge(left: number[], right: number[]): number[] {
    const result: number[] = [];
    let i = 0, j = 0;
    while (i < left.length && j < right.length) {
      result.push(left[i] <= right[j] ? left[i++] : right[j++]);
    }
    return [...result, ...left.slice(i), ...right.slice(j)];
  }
}

// --- The Context (Sort) ---
// Holds a reference to whatever strategy is currently active.
// The context is DUMB about algorithms — it just delegates.

class SortContext {
  // The context owns the strategy reference — it can be swapped at runtime
  private strategy: ISortStrategy;

  constructor(strategy: ISortStrategy) {
    this.strategy = strategy;
  }

  // Runtime strategy swap — this is the "interchangeable" part
  setStrategy(strategy: ISortStrategy): void {
    console.log(`  💡 Strategy changed: ${this.strategy.getName()} → ${strategy.getName()}`);
    this.strategy = strategy;
  }

  // Delegates entirely to the strategy — the context has no sorting knowledge
  sort(data: number[]): number[] {
    console.log(`  📦 Using ${this.strategy.getName()} to sort ${data.length} elements`);
    return this.strategy.sort(data);
  }

  getCurrentStrategy(): string {
    return this.strategy.getName();
  }
}

// ============================================================
// DOMAIN 2: PAYMENT PROCESSING
// A more realistic business scenario — different payment methods
// have completely different processing logic.
// ============================================================

type PaymentResult = {
  success: boolean;
  transactionId: string;
  method: string;
  amount: number;
  message: string;
};

interface IPaymentStrategy {
  processPayment(amount: number): PaymentResult;
  getMethodName(): string;
}

class CreditCardStrategy implements IPaymentStrategy {
  private readonly cardNumber: string;
  private readonly cardHolder: string;

  constructor(cardNumber: string, cardHolder: string) {
    this.cardNumber = cardNumber;
    this.cardHolder = cardHolder;
  }

  getMethodName(): string {
    return "Credit Card";
  }

  processPayment(amount: number): PaymentResult {
    // Real implementation: call a payment gateway (Stripe, Braintree, etc.)
    const maskedCard = `****-****-****-${this.cardNumber.slice(-4)}`;
    console.log(`  💳 Processing $${amount} via Credit Card (${maskedCard}) for ${this.cardHolder}`);
    return {
      success: true,
      transactionId: `CC-${Date.now()}`,
      method: this.getMethodName(),
      amount,
      message: `Charged $${amount} to card ending in ${this.cardNumber.slice(-4)}`,
    };
  }
}

class UPIStrategy implements IPaymentStrategy {
  private readonly upiId: string;

  constructor(upiId: string) {
    this.upiId = upiId;
  }

  getMethodName(): string {
    return "UPI";
  }

  processPayment(amount: number): PaymentResult {
    // Real implementation: call NPCI/UPI gateway
    console.log(`  📱 Processing ₹${amount} via UPI → ${this.upiId}`);
    return {
      success: true,
      transactionId: `UPI-${Date.now()}`,
      method: this.getMethodName(),
      amount,
      message: `₹${amount} transferred via UPI to ${this.upiId}`,
    };
  }
}

class WalletStrategy implements IPaymentStrategy {
  private balance: number;
  private readonly walletId: string;

  constructor(walletId: string, balance: number) {
    this.walletId = walletId;
    this.balance = balance;
  }

  getMethodName(): string {
    return "Digital Wallet";
  }

  processPayment(amount: number): PaymentResult {
    if (this.balance < amount) {
      console.log(`  👛 Wallet ${this.walletId}: Insufficient balance ($${this.balance} < $${amount})`);
      return {
        success: false,
        transactionId: "",
        method: this.getMethodName(),
        amount,
        message: `Insufficient wallet balance. Available: $${this.balance}`,
      };
    }

    this.balance -= amount;
    console.log(`  👛 Wallet ${this.walletId}: Deducted $${amount}. Remaining: $${this.balance}`);
    return {
      success: true,
      transactionId: `WALLET-${Date.now()}`,
      method: this.getMethodName(),
      amount,
      message: `$${amount} debited from wallet. New balance: $${this.balance}`,
    };
  }
}

class PaymentContext {
  private strategy: IPaymentStrategy;

  constructor(strategy: IPaymentStrategy) {
    this.strategy = strategy;
  }

  setStrategy(strategy: IPaymentStrategy): void {
    console.log(`  💡 Payment method changed to: ${strategy.getMethodName()}`);
    this.strategy = strategy;
  }

  // The context just coordinates — doesn't know any payment processing details
  checkout(amount: number): PaymentResult {
    console.log(`\n  🛒 Initiating checkout for $${amount} via ${this.strategy.getMethodName()}`);
    const result = this.strategy.processPayment(amount);
    console.log(`  ${result.success ? "✅" : "❌"} ${result.message}`);
    return result;
  }
}

// --- TESTING ---

console.log("=== Strategy Pattern: Sorting Algorithms ===\n");

const unsorted = [64, 34, 25, 12, 22, 11, 90, 45, 3, 78];
console.log("Original:", unsorted);

// Start with Bubble Sort
const sorter = new SortContext(new BubbleSortStrategy());
console.log("\n--- Bubble Sort ---");
console.log("Sorted:", sorter.sort(unsorted));

// Swap to Quick Sort at runtime — zero code change in SortContext
console.log("\n--- Runtime strategy swap to Quick Sort ---");
sorter.setStrategy(new QuickSortStrategy());
console.log("Sorted:", sorter.sort(unsorted));

// Swap to Merge Sort
console.log("\n--- Runtime strategy swap to Merge Sort ---");
sorter.setStrategy(new MergeSortStrategy());
console.log("Sorted:", sorter.sort(unsorted));

console.log("\n=== Strategy Pattern: Payment Processing ===\n");

// Start with credit card
const paymentCtx = new PaymentContext(
  new CreditCardStrategy("4111111111111234", "Alice Kumar")
);
paymentCtx.checkout(299.99);

// User switches to UPI at checkout
paymentCtx.setStrategy(new UPIStrategy("alice@okaxis"));
paymentCtx.checkout(299.99);

// Try wallet — with insufficient funds first
const walletStrategy = new WalletStrategy("WALLET-ALICE-001", 100.00);
paymentCtx.setStrategy(walletStrategy);
paymentCtx.checkout(299.99); // should fail — not enough balance
paymentCtx.checkout(50.00);  // should succeed

// --- EXERCISE ---
// 1. Add a `TimedSortContext` that extends SortContext to measure and log the
//    execution time (using `performance.now()`) of each sort operation.
//
// 2. Add a `EMIStrategy` that splits a payment into N monthly installments.
//    The processPayment() method should log each installment amount.
//    Notice how adding it requires zero changes to PaymentContext.
//
// 3. Build a `SortBenchmark` function that runs all three sort strategies on the
//    same array and prints a comparison table of results and (fake) performance tiers.

/**
 * RUN COMMAND: npx tsx oops/design-patterns/behavioral/02-strategy.ts
 */
