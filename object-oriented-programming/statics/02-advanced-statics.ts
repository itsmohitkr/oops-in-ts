export {};
/**
 * LESSON 02: Advanced Statics
 * 
 * This file covers the "Ninja Level" concepts of Statics:
 * 1. Static Initialization Blocks: Complex setup logic.
 * 2. Access Modifiers on Statics: Hiding global data.
 * 3. The Static Restriction: Why statics can't see instance data.
 * 4. The 'this' Mystery: What does 'this' mean in a static method?
 */

class Database {
    private static connectionString: string;
    public static isConnected: boolean = false;

    // --- 1. STATIC INITIALIZATION BLOCK ---
    // This runs exactly ONCE when the class is first loaded.
    // Great for complex setup that can't be done in one line.
    static {
        console.log("🛠️  Performing complex static setup...");
        const env = "PROD"; // Imagine reading this from a file
        this.connectionString = env === "PROD" ? "mongodb://prod-server:27017" : "mongodb://localhost:27017";
        this.isConnected = true;
    }

    // --- 2. ACCESS MODIFIER (Private Static) ---
    static getUrl() {
        // We can see the private static variable here
        return this.connectionString;
    }
}

class Player {
    name: string;
    static totalPlayers: number = 0;

    constructor(name: string) {
        this.name = name;
        Player.totalPlayers++;
    }

    // --- 3. THE STATIC RESTRICTION ---
    static showInfo() {
        console.log(`Total Players: ${Player.totalPlayers}`);
        
        // ❌ ERROR: Static methods cannot see 'this.name'
        // console.log(`Current Player: ${this.name}`); 
        
        /**
         * --- 4. THE 'this' MYSTERY ---
         * In a static method, 'this' refers to the CLASS CONSTRUCTOR (Player), 
         * not a specific player object.
         */
        console.log("Value of 'this' in static method:", this === Player ? "It is the Player Class!" : "Unknown");
    }
}

// --- TESTING ---
console.log("--- Advanced Statics Demo ---");

// 1. Testing Static Block and Private Access
console.log(`Database Connection: ${Database.getUrl()}`);
console.log(`Is Connected? ${Database.isConnected}`);

console.log("-------------------");

// 2. Testing Static Restriction and 'this'
const p1 = new Player("Mohit");
Player.showInfo();

console.log("--- Advanced Lesson Complete ---");

/**
 * RUN COMMAND:
 * npx tsx oops/statics/02-advanced-statics.ts
 */
