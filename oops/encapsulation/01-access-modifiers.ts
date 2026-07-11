export {};

/**
 * LESSON 01: Access Modifiers — public, private, protected
 *
 * --- THE THEORY ---
 * TypeScript provides three access modifiers that control WHERE a class member
 * (property or method) can be read or written. They draw a clear boundary
 * between a class's public API and its internal implementation — the foundation
 * of encapsulation. Without them, every property is implicitly public.
 *
 * --- THE PROBLEM ---
 * Without access control, any code anywhere can do:
 *   user.secretKey = "hacked123";
 *   user.role = "ADMIN";
 * There is no validation layer. Sensitive data has no protection. Internal
 * implementation details leak into external code, creating hidden dependencies.
 *
 * --- THE SOLUTION ---
 * public    → visible everywhere (default if omitted)
 * private   → visible ONLY inside this class — not in child classes, not outside
 * protected → visible inside this class AND any class that extends it
 *
 * --- REAL WORLD ANALOGY ---
 * A hospital:
 *   public    = the reception desk — visible and accessible to everyone
 *   private   = a doctor's personal notes — only that doctor can access them
 *   protected = patient medical records — shared within the medical team
 *               (doctors, specialists, nurses) but NOT with the public
 *
 * --- INTERVIEW ANGLE ---
 * "What is the difference between private and protected?"
 * → `private` is sealed to the class itself — even child classes cannot access it.
 *   `protected` opens access to the entire inheritance family (the class and all
 *   classes that extend it). Use private when you want zero leakage, protected
 *   when child classes need controlled access.
 */

// --- THE BASE CLASS ---

class User {
  public username: string;     // Anyone can read or write this
  private secretKey: string;   // ONLY User class methods can touch this
  protected role: string;      // User AND any subclass can access this

  constructor(username: string, secretKey: string, role: string) {
    this.username = username;
    this.secretKey = secretKey;
    this.role = role;
  }

  // A public method that provides CONTROLLED access to the private field.
  // The class exposes WHAT the outside needs, not HOW it's stored.
  public getSecret(): string {
    return `[REDACTED — last 4 chars: ...${this.secretKey.slice(-4)}]`;
  }

  public displayInfo(): void {
    // Inside the class, ALL members (including private) are accessible.
    console.log(`👤 User: ${this.username} | Role: ${this.role}`);
  }
}

// --- CHILD CLASS: demonstrates private vs protected ---

class Admin extends User {
  constructor(username: string, secretKey: string) {
    // super() calls the parent constructor — required in every child class
    super(username, secretKey, "ADMIN");
  }

  // ✅ This works — `role` is protected, so Admin can read and write it
  elevateRole(newRole: string): void {
    this.role = newRole;  // allowed: protected is open to child classes
    console.log(`✅ ${this.username}'s role elevated to: ${this.role}`);
  }

  showRole(): void {
    console.log(`💡 Admin role check: ${this.role}`); // ✅ protected — works
    // console.log(this.secretKey); // ❌ ERROR: Property 'secretKey' is private
    //   and only accessible within class 'User'.
    //   Child classes CANNOT bypass private — that's the whole point.
  }
}

// --- TESTING ---

console.log("--- Access Modifiers Demo ---\n");

const normalUser = new User("alice_codes", "shhh-abc-9x3k", "USER");

// public — accessible from anywhere
console.log(`✅ Public username: ${normalUser.username}`);

// private — accessible only through the public method the class chose to expose
console.log(`💡 Secret via method: ${normalUser.getSecret()}`);
// console.log(normalUser.secretKey); // ❌ Won't compile: 'secretKey' is private

normalUser.displayInfo();

console.log("\n--- Admin (Child Class) Demo ---\n");

const adminUser = new Admin("bob_admin", "admin-key-7z2q");
adminUser.displayInfo();     // inherited public method — works fine
adminUser.showRole();        // accesses protected `role` — works fine
adminUser.elevateRole("SUPER_ADMIN"); // modifies protected `role` — works fine

// protected is still NOT accessible from outside the class hierarchy
// console.log(adminUser.role); // ❌ Won't compile: 'role' is protected

// --- EXERCISE ---
// Try these on your own:
// 1. Add a `private loginAttempts: number = 0` to User. Add a `recordFailedLogin()`
//    method that increments it, and a `isLocked(): boolean` that returns true
//    if attempts > 3. Test it from outside — you can only call the public methods.
// 2. Add a `Moderator extends User` class with a `protected canEditPosts: boolean`.
//    Show that `canEditPosts` is accessible inside `Moderator` but not from outside.
// 3. Refactor `username` to be readonly after construction — what modifier achieves
//    this and what happens when you try to change it after creation?

/**
 * RUN COMMAND:
 * npx tsx oops/encapsulation/01-access-modifiers.ts
 */
