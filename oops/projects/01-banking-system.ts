export {};

/**
 * ============================================================
 * MODULE 11 — Capstone Projects
 * FILE 1: Banking System
 * ============================================================
 *
 * THE THEORY:
 *   This project wires together: Encapsulation (private balances),
 *   Inheritance (Account → SavingsAccount / CurrentAccount),
 *   Polymorphism (withdraw behaves differently per account type),
 *   Interfaces (IAccount, IInterestStrategy, ITransactionObserver),
 *   Strategy pattern (swappable interest calculation),
 *   Observer pattern (SMS / Email alerts on transactions).
 *
 * THE PROBLEM:
 *   Banks manage multiple account types with different rules.
 *   Every transaction must notify interested parties (SMS, email).
 *   Interest calculation varies by product and must be swappable
 *   without changing the account code.
 *
 * THE SOLUTION:
 *   Abstract base class handles shared logic. Subclasses override
 *   only what differs. Strategy objects plug in the right interest
 *   formula. Observers decouple notification from the account itself.
 *
 * REAL WORLD ANALOGY:
 *   The account is a vending machine — it knows its own balance and
 *   rules. Observers are the security cameras watching every transaction.
 *   Strategies are the price-calculation modules that can be swapped
 *   per product line without replacing the whole machine.
 * ============================================================
 */

// ============================================================
// INTERFACES — Contracts that every actor must fulfill
// ============================================================

// IAccount: public surface of any bank account.
interface IAccount {
  deposit(amount: number): void;
  withdraw(amount: number): boolean; // returns false if rejected
  getBalance(): number;
  getAccountNumber(): string;
}

// Strategy pattern — interest calculation is a pluggable strategy.
// Swapping the strategy changes behaviour without touching Account code.
interface IInterestStrategy {
  calculateInterest(balance: number, ratePercent: number): number;
}

// Observer pattern — anything that wants to react to transactions.
interface ITransactionObserver {
  onTransaction(
    accountNumber: string,
    type: "DEPOSIT" | "WITHDRAWAL" | "REJECTED",
    amount: number,
    newBalance: number
  ): void;
}

// ============================================================
// STRATEGY IMPLEMENTATIONS
// ============================================================

class SimpleInterestStrategy implements IInterestStrategy {
  // Simple interest: I = P × r (one flat period, no compounding).
  calculateInterest(balance: number, ratePercent: number): number {
    return (balance * ratePercent) / 100;
  }
}

class CompoundInterestStrategy implements IInterestStrategy {
  constructor(private periodsPerYear: number = 12) {}

  // Compound interest: A = P(1 + r/n)^n − P  (annual rate, n periods).
  calculateInterest(balance: number, ratePercent: number): number {
    const r = ratePercent / 100;
    const n = this.periodsPerYear;
    return balance * (Math.pow(1 + r / n, n) - 1);
  }
}

// ============================================================
// OBSERVER IMPLEMENTATIONS
// ============================================================

class SMSAlertObserver implements ITransactionObserver {
  constructor(private phoneNumber: string) {}

  onTransaction(
    accountNumber: string,
    type: string,
    amount: number,
    newBalance: number
  ): void {
    // In a real system this would call a Twilio / SNS API.
    console.log(
      `📱 SMS → ${this.phoneNumber}: [${accountNumber}] ${type} ₹${amount.toFixed(2)} | Bal: ₹${newBalance.toFixed(2)}`
    );
  }
}

class EmailAlertObserver implements ITransactionObserver {
  constructor(private email: string) {}

  onTransaction(
    accountNumber: string,
    type: string,
    amount: number,
    newBalance: number
  ): void {
    console.log(
      `📧 EMAIL → ${this.email}: [${accountNumber}] ${type} ₹${amount.toFixed(2)} | Bal: ₹${newBalance.toFixed(2)}`
    );
  }
}

// ============================================================
// ABSTRACT ACCOUNT — Shared logic, enforced subclass contract
// ============================================================

abstract class Account implements IAccount {
  // Private: only this class can directly read/write the balance.
  // Encapsulation ensures no subclass accidentally bypasses the rules.
  private balance: number;
  private readonly accountNumber: string;
  private observers: ITransactionObserver[] = [];

  constructor(initialBalance: number, accountNumber: string) {
    this.balance = initialBalance;
    this.accountNumber = accountNumber;
  }

  // Subclasses must define whether a withdrawal is allowed.
  // This is the Template Method pattern inside an abstract class.
  protected abstract canWithdraw(amount: number): boolean;

  // Observers are registered here — the base class handles notification.
  addObserver(observer: ITransactionObserver): void {
    this.observers.push(observer);
  }

  // Protected so subclasses can read balance for their own rule checks.
  protected getBalanceInternal(): number {
    return this.balance;
  }

  // Notify all registered observers — subclasses never call this directly.
  private notify(
    type: "DEPOSIT" | "WITHDRAWAL" | "REJECTED",
    amount: number
  ): void {
    this.observers.forEach((obs) =>
      obs.onTransaction(this.accountNumber, type, amount, this.balance)
    );
  }

  deposit(amount: number): void {
    if (amount <= 0) throw new Error("Deposit amount must be positive.");
    this.balance += amount;
    this.notify("DEPOSIT", amount);
  }

  withdraw(amount: number): boolean {
    if (amount <= 0) throw new Error("Withdrawal amount must be positive.");
    if (!this.canWithdraw(amount)) {
      this.notify("REJECTED", amount);
      return false; // Rule violation — subclass decided not allowed
    }
    this.balance -= amount;
    this.notify("WITHDRAWAL", amount);
    return true;
  }

  getBalance(): number {
    return this.balance;
  }

  getAccountNumber(): string {
    return this.accountNumber;
  }
}

// ============================================================
// CONCRETE ACCOUNT TYPES — Polymorphic withdraw rules
// ============================================================

class SavingsAccount extends Account {
  constructor(
    initialBalance: number,
    accountNumber: string,
    private minimumBalance: number,
    private interestRatePercent: number,
    private interestStrategy: IInterestStrategy
  ) {
    super(initialBalance, accountNumber);
  }

  // Rule: balance must not drop below minimumBalance after withdrawal.
  protected canWithdraw(amount: number): boolean {
    return this.getBalanceInternal() - amount >= this.minimumBalance;
  }

  applyInterest(): number {
    const interest = this.interestStrategy.calculateInterest(
      this.getBalance(),
      this.interestRatePercent
    );
    this.deposit(interest); // Deposits trigger observers too
    return interest;
  }

  setInterestStrategy(strategy: IInterestStrategy): void {
    // Strategy pattern: swap the algorithm at runtime with no other changes.
    this.interestStrategy = strategy;
  }
}

class CurrentAccount extends Account {
  constructor(
    initialBalance: number,
    accountNumber: string,
    private overdraftLimit: number // How far below zero is allowed
  ) {
    super(initialBalance, accountNumber);
  }

  // Rule: can go negative, but not past the overdraft limit.
  protected canWithdraw(amount: number): boolean {
    return this.getBalanceInternal() - amount >= -this.overdraftLimit;
  }
}

// ============================================================
// BANK — Manages accounts, centralises observer registration
// ============================================================

class Bank {
  private accounts: Map<string, Account> = new Map();
  private globalObservers: ITransactionObserver[] = [];

  addGlobalObserver(observer: ITransactionObserver): void {
    // Global observers are added to every account registered from now on.
    this.globalObservers.push(observer);
  }

  registerAccount(account: Account): void {
    // Attach all current global observers to the new account.
    this.globalObservers.forEach((obs) => account.addObserver(obs));
    this.accounts.set(account.getAccountNumber(), account);
  }

  getAccount(accountNumber: string): Account | undefined {
    return this.accounts.get(accountNumber);
  }

  getTotalDeposits(): number {
    let total = 0;
    this.accounts.forEach((acc) => (total += acc.getBalance()));
    return total;
  }
}

// ============================================================
// TESTING
// ============================================================

console.log("\n========== BANKING SYSTEM DEMO ==========\n");

// Build the bank with global observers
const bank = new Bank();
bank.addGlobalObserver(new SMSAlertObserver("+91-9876543210"));
bank.addGlobalObserver(new EmailAlertObserver("alerts@mybank.com"));

// Create a savings account using compound interest strategy
const savings = new SavingsAccount(
  10_000, "SAV-001", 1_000, 8, new CompoundInterestStrategy(12)
);
bank.registerAccount(savings);

// Create a current account with ₹5000 overdraft
const current = new CurrentAccount(5_000, "CUR-001", 5_000);
bank.registerAccount(current);

console.log("--- Savings Account Operations ---");
savings.deposit(2_000);
console.log("✅ Balance after deposit:", savings.getBalance());

const ok = savings.withdraw(3_000);
console.log("✅ Withdrew ₹3000:", ok, "| Balance:", savings.getBalance());

const rejected = savings.withdraw(9_000); // Would breach minimum balance
console.log("❌ Tried to breach min balance:", rejected, "| Balance:", savings.getBalance());

console.log("\n--- Interest Calculation ---");
const compoundInterest = savings.applyInterest();
console.log(`💡 Compound interest applied: ₹${compoundInterest.toFixed(2)}`);
console.log("✅ New balance:", savings.getBalance().toFixed(2));

// Swap strategy at runtime — Strategy pattern in action
savings.setInterestStrategy(new SimpleInterestStrategy());
const simpleInterest = savings.applyInterest();
console.log(`💡 Simple interest applied: ₹${simpleInterest.toFixed(2)}`);

console.log("\n--- Current Account with Overdraft ---");
current.withdraw(8_000); // Goes into overdraft — allowed up to ₹5000
console.log("✅ Balance after overdraft:", current.getBalance());

const overLimit = current.withdraw(3_000); // Exceeds overdraft limit
console.log("❌ Exceeded overdraft limit:", overLimit, "| Balance:", current.getBalance());

console.log("\n--- Bank Summary ---");
console.log("📦 Total deposits across all accounts: ₹" + bank.getTotalDeposits().toFixed(2));

// --- EXERCISE ---
// 1. Add a `LoanAccount extends Account` that has a `repay(amount)` method
//    and tracks outstanding loan balance. Notify observers on each repayment.
//
// 2. Implement a `TransactionHistory` observer that stores every transaction
//    in an array and exposes a `getHistory(accountNumber)` method.
//
// 3. Add a `FDAccount` (Fixed Deposit) that blocks all withdrawals before a
//    maturity date and auto-applies compound interest on maturity.

/**
 * ============================================================
 * RUN COMMAND: npx tsx oops/projects/01-banking-system.ts
 * ============================================================
 */
