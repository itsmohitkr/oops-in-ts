export {};

/**
 * LESSON 11: Advanced Statics — Initialization Blocks, Access Modifiers, this Mystery
 *
 * --- THE THEORY ---
 * Static initialization blocks (`static { }`) run exactly ONCE when the class is
 * first loaded into memory — before any instance is ever created. They are like
 * a constructor for the CLASS itself. Inside a static method, `this` refers to
 * the class constructor, not an instance. Access modifiers (private, protected)
 * work on static members exactly the same as on instance members.
 *
 * --- THE PROBLEM ---
 * Sometimes static initialization is too complex for a one-liner:
 *   static connectionString = process.env.DB_URL;  // fine for simple cases
 * But what if you need a conditional, a try/catch for a failed read, or values
 * derived from OTHER static members? The basic `static field = value` syntax
 * cannot handle any of that.
 *
 * --- THE SOLUTION ---
 * The `static { }` block runs arbitrary setup code at class-load time.
 * You can write conditionals, try/catch, derive one static from another —
 * anything you can write in a function. It executes exactly once, automatically,
 * before any code uses the class.
 *
 * --- REAL WORLD ANALOGY ---
 * When a restaurant opens for the day (class loads), the manager runs a checklist:
 * connect to the POS system, check inventory levels, set the daily specials.
 * This happens ONCE before any customers arrive. That checklist is the static
 * initialization block. Customer orders are handled by instance methods later.
 *
 * --- INTERVIEW ANGLE ---
 * "What is a static initialization block?"
 * → A `static { }` block that runs once at class-load time, used for complex
 *   static setup requiring conditionals or try/catch.
 * "What does `this` refer to inside a static method?"
 * → `this` refers to the class constructor itself — NOT an instance.
 *   `this.totalPlayers` inside `Player.showInfo()` is identical to
 *   `Player.totalPlayers`. You can prove it: `this === Player` is true.
 */

// --- EXAMPLE 1: Static initialization block with try/catch ---

class Database {
  // Private static — only accessible through getUrl(), not from outside the class
  private static connectionString: string;
  public static isConnected: boolean = false;
  public static dbName: string = "unknown";

  // This block runs ONCE when `Database` is first referenced in your code.
  // It can do anything a normal function can do — conditionals, try/catch, loops.
  static {
    console.log("🛠️  Database: running static initialization block...");
    try {
      // Simulate reading from environment / config file
      const env = "PROD"; // In real code: process.env.NODE_ENV
      if (env === "PROD") {
        Database.connectionString = "mongodb://prod-server:27017";
        Database.dbName = "production_db";
      } else {
        Database.connectionString = "mongodb://localhost:27017";
        Database.dbName = "dev_db";
      }
      Database.isConnected = true;
      console.log(`✅ Connected to ${Database.dbName}`);
    } catch (error) {
      // Static blocks can handle failures at class-load time —
      // impossible with the simple `static field = value` syntax
      Database.isConnected = false;
      console.log("❌ Database connection failed during initialization.");
    }
  }

  // Private static: the URL is readable inside the class but NOT from outside.
  // Callers use this method — they never get the raw connection string.
  static getUrl(): string {
    return Database.isConnected ? Database.connectionString : "not connected";
  }
}

// --- EXAMPLE 2: The `this` mystery in static methods ---

class Player {
  name: string;
  static totalPlayers: number = 0;

  constructor(name: string) {
    this.name = name;
    Player.totalPlayers++;
  }

  // Instance method: `this` = the specific player object
  greet(): void {
    console.log(`👋 Hi, I'm ${this.name}!`);
  }

  // Static method: `this` = the Player CLASS CONSTRUCTOR (not an instance)
  // Inside here, `this.totalPlayers` is the same as `Player.totalPlayers`.
  // There is no `this.name` here — that belongs to instances, not the class.
  static showInfo(): void {
    console.log(`📦 Total players registered: ${this.totalPlayers}`);

    // Prove it: `this` inside a static method IS the class constructor
    console.log(`💡 this === Player: ${this === Player}`);  // always true

    // ❌ Cannot access instance property from static context:
    // console.log(this.name); // Error: Property 'name' does not exist on typeof Player
  }
}

// --- EXAMPLE 3: Static block reading OTHER static members ---
// A static block can reference sibling static properties — perfect for
// deriving one config value from another during class setup.

class GameConfig {
  static readonly MAX_PLAYERS: number = 4;
  static MAP_SIZE: number;      // will be derived from MAX_PLAYERS
  static difficulty: string;    // will be set conditionally
  static readonly VERSION = "2.1.0";

  static {
    console.log("\n🎮 GameConfig: loading settings...");
    // Derive MAP_SIZE from MAX_PLAYERS — only possible in a static block
    GameConfig.MAP_SIZE = GameConfig.MAX_PLAYERS * 250;

    // Conditional setup — impossible with simple field initializer
    const savedDifficulty = ""; // simulate empty localStorage
    GameConfig.difficulty = savedDifficulty || "NORMAL";

    console.log(`✅ GameConfig ready: ${GameConfig.difficulty} mode, map ${GameConfig.MAP_SIZE}×${GameConfig.MAP_SIZE}`);
  }
}

// --- TESTING ---

console.log("=== Database (static block with try/catch) ===\n");
// The static block already ran when `Database` was referenced above in the class def.
// Accessing any static member of Database here triggers the block if not already run.
console.log(`📦 DB URL:       ${Database.getUrl()}`);
console.log(`📦 DB name:      ${Database.dbName}`);
console.log(`📦 Connected:    ${Database.isConnected}`);

console.log("\n=== Player (this mystery in static method) ===\n");
const p1 = new Player("Mohit");
const p2 = new Player("Priya");
new Player("Arjun");  // populates the counter — instance not needed
Player.showInfo();  // `this` inside = Player class constructor

console.log("\n=== Individual player greet (instance this) ===\n");
p1.greet();  // `this` inside = p1 instance
p2.greet();  // `this` inside = p2 instance

console.log("\n=== GameConfig (static block deriving values from siblings) ===\n");
console.log(`✅ Max players:  ${GameConfig.MAX_PLAYERS}`);
console.log(`✅ Map size:     ${GameConfig.MAP_SIZE}×${GameConfig.MAP_SIZE}`);
console.log(`✅ Difficulty:   ${GameConfig.difficulty}`);
console.log(`💡 Version:      ${GameConfig.VERSION}`);

// --- EXERCISE ---
// Try these on your own:
// 1. Add a `static connectionAttempts: number = 0` to Database. Inside the static
//    block, increment it and log it. Then call `Database.getUrl()` — confirm
//    the block did NOT run again (it only runs once per class load).
// 2. Add a `static getHighestPlayer(): string` to Player that returns the name of
//    the player with the highest score — but since Player has no scores yet,
//    design the data structure first (hint: use a static array).
// 3. Add `static readonly HARD_MAP_SIZE = GameConfig.MAX_PLAYERS * 500` to
//    GameConfig WITHOUT using a static block. Then compare: what can the block
//    do that this inline initialization cannot? Write your observations as a comment.

/**
 * RUN COMMAND:
 * npx tsx oops/statics/02-advanced-statics.ts
 */
