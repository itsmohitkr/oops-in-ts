export {};

/**
 * THE THEORY:
 * Advanced generic patterns move beyond simple reusable containers into architectural
 * patterns that make entire subsystems type-safe. The three patterns here — Result<T,E>,
 * EventBus<EventMap>, and ApiClient<T> — appear regularly in production TypeScript codebases.
 *
 * THE PROBLEM:
 * 1. Throwing exceptions makes error handling invisible in the type system.
 *    A function that `throws` looks identical to one that doesn't — callers can forget.
 * 2. Event systems using string keys and `any` payloads are a runtime bug factory.
 *    Mistyped event names and wrong payload shapes only fail at runtime.
 * 3. HTTP client wrappers with `any` response types defeat TypeScript's purpose entirely.
 *
 * THE SOLUTION:
 * Generic patterns that encode these concerns into the type system itself:
 * 1. `Result<T, E>` — forces callers to handle both success and failure
 * 2. `EventBus<EventMap>` — only known events with correct payloads compile
 * 3. `ApiClient<T>` — response shape is declared at the call site
 *
 * REAL WORLD ANALOGY:
 * Result<T,E> is like a courier that always delivers one of two things: the parcel
 * you ordered, or an official rejection notice. It never just disappears silently.
 * The receiver MUST open the box to find out which they got — no ignoring it.
 *
 * INTERVIEW ANGLE:
 * "The Result type is a functional programming pattern that makes error handling
 * explicit in the type system — the caller MUST handle both cases. It's an
 * alternative to exceptions that scales better in large codebases because errors
 * are visible in function signatures, not hidden in implementation details."
 */

// ============================================================
// PATTERN 1: Result<T, E> — EXPLICIT SUCCESS/FAILURE MONAD
// ============================================================

// A discriminated union: either success with data, or failure with an error.
// The `success` boolean is the discriminant that TypeScript uses to narrow the type.
type Result<T, E = string> =
  | { success: true;  data: T  }
  | { success: false; error: E };

// Factory helpers — cleaner call-sites than writing the object literal every time
function ok<T>(data: T): Result<T, never> {
  return { success: true, data };
}

function fail<E>(error: E): Result<never, E> {
  return { success: false, error };
}

// --- DOMAIN: USER SERVICE ---

interface User {
  id: string;
  email: string;
  fullName: string;
  passwordHash: string;
}

// Simulated user database
const users: User[] = [
  { id: "u-001", email: "alice@example.com", fullName: "Alice Andersen", passwordHash: "hash_abc123" },
  { id: "u-002", email: "bob@example.com",   fullName: "Bob Bakker",     passwordHash: "hash_def456" },
];

// UserService returns Result<User, string> instead of throwing.
// The CALLER is now forced to handle both the success and failure case — TypeScript enforces it.
class UserService {
  findByEmail(email: string): Result<User, string> {
    const user = users.find((u) => u.email === email);
    if (!user) {
      // Return a failure — no exception, no side effects, just a value
      return fail(`No user found with email: ${email}`);
    }
    return ok(user);
  }

  updateEmail(userId: string, newEmail: string): Result<User, string> {
    const userIndex = users.findIndex((u) => u.id === userId);
    if (userIndex === -1) return fail(`User ${userId} not found`);

    const emailTaken = users.some((u) => u.email === newEmail && u.id !== userId);
    if (emailTaken) return fail(`Email ${newEmail} is already registered`);

    // Simulate update
    users[userIndex] = { ...users[userIndex], email: newEmail };
    return ok(users[userIndex]);
  }
}

// A helper that chains Result operations — if the input failed, short-circuit
function mapResult<T, U, E>(result: Result<T, E>, fn: (data: T) => U): Result<U, E> {
  if (!result.success) return result; // propagate failure without unwrapping
  return ok(fn(result.data));
}

// ============================================================
// PATTERN 2: TYPE-SAFE EventBus<EventMap>
// ============================================================

// EventMap is an object type where each key is an event name and each value
// is the payload type for that event. The generic constrains the bus to only
// know about events defined in the map — no "magic strings" at runtime.
type EventMap = {
  "user:registered":    { userId: string; email: string };
  "user:login":         { userId: string; ipAddress: string; timestamp: Date };
  "order:placed":       { orderId: string; userId: string; totalCents: number };
  "order:shipped":      { orderId: string; trackingNumber: string };
  "payment:failed":     { orderId: string; reason: string; retryable: boolean };
};

// EventBus stores handlers per event name, keyed by the EventMap type.
// `K extends keyof TMap` constrains the event name argument — typos fail at compile time.
class EventBus<TMap extends Record<string, object>> {
  // Handler storage: for each event key, an array of handlers accepting its payload type
  private handlers: { [K in keyof TMap]?: Array<(payload: TMap[K]) => void> } = {};

  // Subscribe: TypeScript infers K from the event name — handler payload is automatically typed
  on<K extends keyof TMap>(event: K, handler: (payload: TMap[K]) => void): void {
    if (!this.handlers[event]) {
      this.handlers[event] = [];
    }
    this.handlers[event]!.push(handler);
  }

  // Emit: event name and payload must match the EventMap contract — no mismatches possible
  emit<K extends keyof TMap>(event: K, payload: TMap[K]): void {
    const eventHandlers = this.handlers[event] ?? [];
    eventHandlers.forEach((handler) => handler(payload));
  }

  // Remove all handlers for an event — useful in tests
  off<K extends keyof TMap>(event: K): void {
    delete this.handlers[event];
  }
}

// ============================================================
// PATTERN 3: ApiClient<T> — TYPE-SAFE HTTP WRAPPER
// ============================================================

// A thin, typed wrapper around fetch. T is declared at the call site — the caller
// says "I expect a T back from this endpoint." The class doesn't guess.
class ApiClient<T> {
  constructor(private readonly baseUrl: string) {}

  async get(path: string): Promise<Result<T, string>> {
    try {
      const response = await fetch(`${this.baseUrl}${path}`);
      if (!response.ok) {
        return fail(`HTTP ${response.status}: ${response.statusText}`);
      }
      const data = (await response.json()) as T;
      return ok(data);
    } catch (err) {
      // Network errors, JSON parse errors — all wrapped in the same Result type
      return fail(err instanceof Error ? err.message : "Unknown network error");
    }
  }

  async post<TBody>(path: string, body: TBody): Promise<Result<T, string>> {
    try {
      const response = await fetch(`${this.baseUrl}${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!response.ok) return fail(`HTTP ${response.status}: ${response.statusText}`);
      const data = (await response.json()) as T;
      return ok(data);
    } catch (err) {
      return fail(err instanceof Error ? err.message : "Unknown network error");
    }
  }
}

// --- MINI-PROJECT: WIRING IT ALL TOGETHER ---

// The UserService + Result<T,E> + EventBus create a system where:
// 1. Errors are explicit in the type signature
// 2. Domain events fire on success — callers don't need to know about event emission
// 3. The compiler verifies every event name and payload shape

const bus = new EventBus<EventMap>();
const userService = new UserService();

// Register event handlers — TypeScript knows the payload shape for each event
bus.on("user:login", ({ userId, ipAddress, timestamp }) => {
  console.log(`   📡 Login event: user ${userId} from ${ipAddress} at ${timestamp.toISOString()}`);
});

bus.on("order:placed", ({ orderId, userId, totalCents }) => {
  console.log(`   📡 Order event: ${orderId} by ${userId} — $${(totalCents / 100).toFixed(2)}`);
});

// bus.on("user:typo", () => {}); // ❌ TypeScript error: "user:typo" is not in EventMap

// --- TESTING ---

console.log("✅ Result<T,E> — findByEmail with discriminated union");
const result1 = userService.findByEmail("alice@example.com");
if (result1.success) {
  // TypeScript narrows: inside this block, result1.data is User
  console.log(`   Found: ${result1.data.fullName} (${result1.data.email})`);
  bus.emit("user:login", { userId: result1.data.id, ipAddress: "10.0.0.1", timestamp: new Date() });
}

console.log("❌ Result failure — no user, no throw, just a typed error value");
const result2 = userService.findByEmail("ghost@nowhere.com");
if (!result2.success) {
  // TypeScript narrows: inside this block, result2.error is string
  console.log(`   Error: ${result2.error}`);
}

console.log("✅ mapResult — chain operations without nested if blocks");
const emailResult = userService.findByEmail("bob@example.com");
const nameResult = mapResult(emailResult, (user) => user.fullName.toUpperCase());
if (nameResult.success) {
  console.log(`   Mapped name: ${nameResult.data}`);
}

console.log("✅ EventBus<EventMap> — type-safe emit with correct payload");
bus.emit("order:placed", { orderId: "ord-001", userId: "u-001", totalCents: 14999 });
// bus.emit("order:placed", { orderId: "ord-002" }); // ❌ missing userId and totalCents — compile error

console.log("✅ updateEmail — multiple failure paths, all typed");
const updateResult = userService.updateEmail("u-001", "alice.new@example.com");
if (updateResult.success) {
  console.log(`   Updated email to: ${updateResult.data.email}`);
} else {
  console.log(`   Update failed: ${updateResult.error}`);
}

console.log("💡 ApiClient<T> — response type declared at call site");
// Usage (would require a live server):
// const client = new ApiClient<User>("https://api.example.com");
// const userResult = await client.get("/users/u-001");
// if (userResult.success) { userResult.data is typed as User }
console.log("   (ApiClient demo skipped — requires live HTTP endpoint)");

// --- EXERCISE ---
// 1. Add a `flatMap<U>(result: Result<T, E>, fn: (data: T) => Result<U, E>): Result<U, E>`
//    function that chains two Result-returning operations. Use it to compose
//    `findByEmail` → `updateEmail` into a single pipeline.

// 2. Add a `"product:stock-depleted"` event to EventMap with payload `{ productId: string; lastSoldTo: string }`.
//    Subscribe to it, then emit it — observe that TypeScript guides you through the correct payload shape.

// 3. Create an `AsyncResult<T, E>` type alias for `Promise<Result<T, E>>`.
//    Rewrite `UserService.findByEmail` to be async and return `AsyncResult<User, string>`.
//    Handle it with `await` and an `if (result.success)` check.

/**
 * RUN COMMAND: npx tsx oops/generics/03-generic-patterns.ts
 */
