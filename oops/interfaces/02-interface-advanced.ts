export {};

/**
 * THE THEORY:
 * Interfaces are more powerful than simple contracts. They support inheritance,
 * optional members, readonly enforcement, index signatures for dynamic keys,
 * and even describe the shapes of functions and constructors. TypeScript also has
 * a unique "declaration merging" feature where two blocks with the same interface
 * name are automatically combined — useful for extending third-party types.
 *
 * THE PROBLEM:
 * User systems grow over time. A base user record gets extended into admin profiles,
 * analytics dashboards have flexible metric keys you can't enumerate upfront, and
 * string formatters need a shared callable signature. Modelling all of this with
 * rigid class hierarchies leads to fragile, over-engineered code.
 *
 * THE SOLUTION:
 * Use advanced interface features to model each concern precisely:
 * - `extends` for hierarchical contracts
 * - `?` for optional properties that only apply in certain contexts
 * - `readonly` to communicate "set once, never mutate"
 * - Index signatures for open-ended key/value shapes
 * - Function interfaces for consistent callable signatures
 *
 * REAL WORLD ANALOGY:
 * A user record in a real app evolves: first a basic account, then optional profile
 * details, then admin privileges. Each layer is optional and additive — not every
 * user is an admin, not every admin has a bio.
 *
 * INTERVIEW ANGLE:
 * "Declaration merging is an interface-only feature. It's how DefinitelyTyped
 * packages let you extend third-party library types without modifying their source.
 * The `type` alias cannot be merged — redeclaring one causes a compile error."
 */

// --- BASE INTERFACE ---

interface IUser {
  readonly id: string;       // readonly: set at creation, never reassigned
  readonly createdAt: Date;  // once a user is created, the timestamp is immutable
  username: string;
  email: string;
}

// --- INTERFACE EXTENSION ---

// IAdmin extends IUser — an admin IS a user with extra capabilities.
// TypeScript enforces that any IAdmin also satisfies the full IUser contract.
interface IAdmin extends IUser {
  adminLevel: 1 | 2 | 3;   // literal union — admins have tiered access
  department: string;
  grantAccess(userId: string, resource: string): void;
  revokeAccess(userId: string, resource: string): void;
}

// --- OPTIONAL PROPERTIES ---

// Not every user fills out their full profile. The `?` marks optional members.
// Accessing them without a null check would be a TypeScript error without the `?`.
interface IProfile {
  userId: string;
  displayName: string;
  bio?: string;              // optional — might not have a bio
  avatarUrl?: string;        // optional — might not have uploaded a photo
  socialLinks?: {
    twitter?: string;
    linkedIn?: string;
    github?: string;
  };
}

// --- INDEX SIGNATURE ---

// Analytics data has dynamic keys — metric names are not known at compile time.
// The index signature `{ [key: string]: number }` allows any string key mapped to a number.
// This is the right model for dashboards, counters, and telemetry objects.
interface IMetrics {
  readonly userId: string;
  readonly windowStart: Date;
  [metricName: string]: number | string | Date; // index signature — must be a superset of all value types
}

// --- FUNCTION TYPE INTERFACE ---

// Interfaces can describe the shape of a function, not just objects.
// This is useful when you want multiple interchangeable formatter implementations.
interface IFormatter {
  (input: string): string; // call signature — the interface IS the function type
}

// Two different implementations of the same formatter contract
const uppercaseFormatter: IFormatter = (input) => input.toUpperCase();
const slugFormatter: IFormatter = (input) =>
  input.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");

// --- CONSTRUCTOR SIGNATURE INTERFACE ---

// Describes what a class constructor must look like — useful for factory patterns
// where you want to accept a class itself (not an instance) as a parameter.
interface IUserConstructor {
  new (id: string, username: string, email: string): IUser;
}

// --- DECLARATION MERGING ---

// TypeScript merges two interface declarations with the same name into one.
// This is intentional — it's the mechanism that lets library consumers add
// properties to third-party interfaces without forking the source.
interface ISessionData {
  sessionId: string;
  userId: string;
}

// Merging: TypeScript sees ONE ISessionData with all four properties
interface ISessionData {
  expiresAt: Date;
  ipAddress: string;
}
// A variable typed as ISessionData now requires ALL FOUR fields — the merge is complete.

// --- CONCRETE IMPLEMENTATIONS ---

class User implements IUser {
  readonly id: string;
  readonly createdAt: Date;
  username: string;
  email: string;

  constructor(id: string, username: string, email: string) {
    this.id = id;
    this.createdAt = new Date();
    this.username = username;
    this.email = email;
  }
}

class AdminUser implements IAdmin {
  readonly id: string;
  readonly createdAt: Date;
  username: string;
  email: string;
  adminLevel: 1 | 2 | 3;
  department: string;

  constructor(id: string, username: string, email: string, level: 1 | 2 | 3, dept: string) {
    this.id = id;
    this.createdAt = new Date();
    this.username = username;
    this.email = email;
    this.adminLevel = level;
    this.department = dept;
  }

  grantAccess(userId: string, resource: string): void {
    console.log(`🔑 Admin ${this.username} granted ${userId} access to ${resource}`);
  }

  revokeAccess(userId: string, resource: string): void {
    console.log(`🚫 Admin ${this.username} revoked ${userId} access to ${resource}`);
  }
}

// --- TESTING ---

const alice = new User("u-001", "alice", "alice@example.com");
const superAdmin = new AdminUser("u-002", "bob_admin", "bob@example.com", 2, "Engineering");

console.log("✅ IUser — readonly properties prevent mutation after construction");
console.log(`   User created: ${alice.username} at ${alice.createdAt.toISOString()}`);
// alice.id = "hacked"; // TypeScript error: Cannot assign to 'id' because it is a read-only property

console.log("✅ IAdmin extends IUser — admin carries full user contract + extra privileges");
superAdmin.grantAccess("u-001", "/admin/reports");

console.log("✅ IFormatter function interface — two implementations, same signature");
console.log(`   uppercase: ${uppercaseFormatter("hello world")}`);
console.log(`   slug:      ${slugFormatter("Hello World! 2024")}`);

console.log("✅ Optional IProfile — bio and avatar are absent but valid");
const profile: IProfile = { userId: "u-001", displayName: "Alice A." };
console.log(`   Has bio: ${profile.bio ?? "not set"}`);

console.log("💡 Declaration merging: ISessionData now has 4 fields from 2 declarations");
const session: ISessionData = {
  sessionId: "sess-xyz",
  userId: "u-001",
  expiresAt: new Date(Date.now() + 3_600_000),
  ipAddress: "192.168.1.1",
};
console.log(`   Session expires: ${session.expiresAt.toISOString()}`);

console.log("📦 IMetrics index signature — dynamic keys accepted at runtime");
const metrics: IMetrics = {
  userId: "u-001",
  windowStart: new Date(),
  pageViews: 142,
  clickThroughRate: 0.34,
  sessionDuration: 380,
};
console.log(`   pageViews: ${metrics["pageViews"]}, sessionDuration: ${metrics["sessionDuration"]}`);

// --- EXERCISE ---
// 1. Create an `ISuperAdmin` interface that extends `IAdmin` and adds a
//    `deleteUser(userId: string): void` method and a `readonly masterKey: string` property.

// 2. Add a third declaration block for `ISessionData` that adds `deviceType: string`.
//    Observe that TypeScript merges all three into a single required shape.

// 3. Write a `formatAll(inputs: string[], formatter: IFormatter): string[]` function
//    that applies any IFormatter to an array of strings. Test with both formatters.

/**
 * RUN COMMAND: npx tsx oops/interfaces/02-interface-advanced.ts
 */
