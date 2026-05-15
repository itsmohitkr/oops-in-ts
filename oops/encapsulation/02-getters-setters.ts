export {};
/**
 * LESSON 02: Getters & Setters
 * 
 * Concept: Providing a controlled way to read and write private data.
 * This allows for validation (checking data before saving it).
 */

class BankAccount {
    private _balance: number;
    public readonly accountNumber: string;

    constructor(initialBalance: number, accountNumber: string) {
        this.accountNumber = accountNumber;
        this._balance = initialBalance >= 0 ? initialBalance : 0;
    }

    // GETTER: Allows reading the private balance
    get balance(): number {
        return this._balance;
    }

    // PUBLIC METHOD (The 'Setter' logic)
    public deposit(amount: number): void {
        if (amount > 0) {
            this._balance += amount;
            console.log(`✅ Deposited: $${amount}. New balance: $${this._balance}`);
        } else {
            console.log("❌ Error: Deposit amount must be positive!");
        }
    }

    public withdraw(amount: number): void {
        if (amount > 0 && amount <= this._balance) {
            this._balance -= amount;
            console.log(`✅ Withdrew: $${amount}. Remaining: $${this._balance}`);
        } else {
            console.log("❌ Error: Insufficient funds or invalid amount!");
        }
    }
}

// --- TESTING ---
console.log("--- Encapsulation: Bank Demo ---");
const myAcc = new BankAccount(1000, "ACC_001");
console.log(`Initial Balance: $${myAcc.balance}`); // Calls the getter

myAcc.deposit(500);
myAcc.withdraw(200);
myAcc.withdraw(5000); // Fails due to validation
