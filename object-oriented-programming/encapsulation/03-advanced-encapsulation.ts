export {};
/**
 * LESSON 03: Advanced Encapsulation
 * 
 * This file covers three professional-grade encapsulation techniques:
 * 1. The 'set' keyword: Elegant property validation.
 * 2. '#' Private Fields: True runtime privacy.
 * 3. Private Constructors: Controlling how objects are created.
 */

// --- 1. THE 'SET' KEYWORD ---
class SmartLight {
    private _brightness: number = 0;

    get brightness() {
        return this._brightness;
    }

    // Allows: light.brightness = 50;
    set brightness(value: number) {
        if (value < 0 || value > 100) {
            console.log("❌ Error: Brightness must be between 0 and 100!");
        } else {
            this._brightness = value;
            console.log(`💡 Brightness set to ${this._brightness}%`);
        }
    }
}

// --- 2. '#' TRUE PRIVATE FIELDS ---
class SecureWallet {
    // '#' makes it private even at runtime (in the JS output)
    #balance: number = 0;

    constructor(initialAmount: number) {
        this.#balance = initialAmount;
    }

    showBalance() {
        console.log(`Wallet Balance: $${this.#balance}`);
    }
}

// --- 3. PRIVATE CONSTRUCTOR (The Singleton Pattern) ---
// Sometimes encapsulation means hiding the class from the 'new' keyword.
class AppConfig {
    private static instance: AppConfig;
    private configData: string = "Default Config";

    // Private constructor prevents 'new AppConfig()' outside this class
    private constructor() {
        console.log("Config Service Initialized.");
    }

    static getInstance(): AppConfig {
        if (!AppConfig.instance) {
            AppConfig.instance = new AppConfig();
        }
        return AppConfig.instance;
    }

    getData() { return this.configData; }
}

// --- TESTING ---
console.log("--- Advanced Encapsulation Demo ---");

// 1. Testing 'set'
const livingRoomLight = new SmartLight();
livingRoomLight.brightness = 80;   // Success
livingRoomLight.brightness = 150;  // Fails validation logic

// 2. Testing '#' Privacy
const myWallet = new SecureWallet(500);
myWallet.showBalance();
// console.log(myWallet.#balance); // ❌ ERROR: Property '#balance' is not accessible outside class.

// 3. Testing Private Constructor
// const config = new AppConfig(); // ❌ ERROR: Constructor of class 'AppConfig' is private.
const config1 = AppConfig.getInstance();
const config2 = AppConfig.getInstance();
console.log("Are both configs the same instance?", config1 === config2); // true

console.log("--- Advanced Lesson Complete ---");

/**
 * RUN COMMAND:
 * npx tsx oops/encapsulation/03-advanced-encapsulation.ts
 */
