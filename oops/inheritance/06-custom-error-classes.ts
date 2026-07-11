export {};

/**
 * LESSON 51: Custom Error Classes — Typed Error Hierarchies
 *
 * --- THE THEORY ---
 * In JavaScript, all errors inherit from the built-in `Error` class. You can extend
 * it to create your own error types — giving each failure a specific class that can
 * be caught and handled individually. This is pure inheritance applied to error
 * handling: a `ValidationError` IS-A `DomainError` IS-A `Error`. The hierarchy lets
 * you catch at the right level of specificity — handle ALL domain errors in one place,
 * or catch only `NotFoundError` when you need precise control.
 *
 * --- THE PROBLEM ---
 * Without custom error classes, all failures are `Error` objects differentiated only
 * by their message string:
 *   throw new Error("User not found");
 *   throw new Error("Invalid email format");
 * The caller cannot `catch (e)` and know whether to show a 404 or a 400 response —
 * they must parse the message string. That is fragile, untestable, and not type-safe.
 *
 * --- THE SOLUTION ---
 * Each failure mode becomes its own class. The caller uses `instanceof` to handle
 * each case:
 *   if (e instanceof NotFoundError)   → respond 404
 *   if (e instanceof ValidationError) → respond 400
 *   if (e instanceof UnauthorizedError) → respond 401
 * The class carries structured data (field name, expected value, etc.) instead of
 * a raw string — fully typed, testable, and readable.
 *
 * --- REAL WORLD ANALOGY ---
 * A hospital triage system. Every patient is a "medical case" (Error), but cases
 * split into categories: trauma, cardiology, pediatrics (DomainError subtypes).
 * A general doctor handles all cases. A cardiologist handles only cardiac cases.
 * The category is stamped on arrival — nobody reads a freeform description to decide
 * which ward to route to.
 *
 * --- INTERVIEW ANGLE ---
 * "How do you handle different error types in a TypeScript API?"
 * → Custom error classes extending Error. Each class maps to an HTTP status code.
 *   A global error handler catches `AppError` and uses `instanceof` checks to map
 *   the class to the correct status code and response shape.
 * "Why extend Error instead of using a plain object with a `type` field?"
 * → `instanceof` is type-safe and works with `catch` clauses. Error objects carry
 *   a stack trace automatically. Subclasses can add typed properties without casting.
 */

// --- LAYER 1: Base Application Error ---
// All app-specific errors extend this. The caller can catch AppError to handle
// any non-system failure in one place.

class AppError extends Error {
    constructor(
        message: string,
        public readonly statusCode: number = 500,
        public readonly code: string = "INTERNAL_ERROR"
    ) {
        super(message);
        this.name = this.constructor.name;   // "ValidationError", not "Error"
        // Fixes stack trace in V8 (Node.js) — prototype chain is broken otherwise
        Object.setPrototypeOf(this, new.target.prototype);
    }
}

// --- LAYER 2: Domain Error Categories ---
// Each category maps to a broad HTTP status range.

class DomainError extends AppError {
    constructor(message: string, code: string, statusCode: number = 400) {
        super(message, statusCode, code);
    }
}

class InfrastructureError extends AppError {
    constructor(message: string, code: string = "INFRA_ERROR") {
        super(message, 503, code);
    }
}

// --- LAYER 3: Specific Error Types ---
// Each concrete error carries structured data, not just a string.

class ValidationError extends DomainError {
    constructor(
        public readonly field: string,
        public readonly reason: string
    ) {
        super(`Validation failed on '${field}': ${reason}`, "VALIDATION_ERROR");
    }
}

class NotFoundError extends DomainError {
    constructor(
        public readonly resource: string,
        public readonly id: string | number
    ) {
        super(`${resource} with id '${id}' was not found.`, "NOT_FOUND", 404);
    }
}

class UnauthorizedError extends AppError {
    constructor(message: string = "You are not authorized to perform this action.") {
        super(message, 401, "UNAUTHORIZED");
    }
}

class ConflictError extends DomainError {
    constructor(
        public readonly resource: string,
        public readonly conflictingValue: string
    ) {
        super(`${resource} '${conflictingValue}' already exists.`, "CONFLICT");
    }
}

class DatabaseError extends InfrastructureError {
    constructor(
        public readonly operation: string,
        cause?: Error
    ) {
        super(`Database operation '${operation}' failed.`, "DATABASE_ERROR");
        if (cause) this.stack = `${this.stack}\nCaused by: ${cause.stack}`;
    }
}

// --- SERVICE LAYER: Throws specific errors ---
// A realistic service that uses the hierarchy in production-style code.

interface User {
    id: number;
    name: string;
    email: string;
    role: "admin" | "user";
}

const DB: User[] = [
    { id: 1, name: "Mohit Kumar",  email: "mohit@example.com",  role: "admin" },
    { id: 2, name: "Priya Shah",   email: "priya@example.com",  role: "user"  },
];

class UserService {
    findById(id: number): User {
        const user = DB.find(u => u.id === id);
        if (!user) throw new NotFoundError("User", id);
        return user;
    }

    createUser(name: string, email: string): User {
        if (!name || name.trim().length < 2) {
            throw new ValidationError("name", "must be at least 2 characters");
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            throw new ValidationError("email", "must be a valid email address");
        }
        const existing = DB.find(u => u.email === email);
        if (existing) throw new ConflictError("User", email);

        const newUser: User = { id: DB.length + 1, name, email, role: "user" };
        DB.push(newUser);
        return newUser;
    }

    deleteUser(requesterId: number, targetId: number): void {
        const requester = this.findById(requesterId);
        if (requester.role !== "admin") {
            throw new UnauthorizedError("Only admins can delete users.");
        }
        const index = DB.findIndex(u => u.id === targetId);
        if (index === -1) throw new NotFoundError("User", targetId);
        DB.splice(index, 1);
    }
}

// --- GLOBAL ERROR HANDLER ---
// In a real Express/NestJS app this would be middleware.
// Demonstrates catching at the right level of specificity.

function handleError(error: unknown): void {
    if (error instanceof ValidationError) {
        // 400 — structured field + reason available
        console.log(`🔴 [${error.statusCode}] ${error.name} on field '${error.field}': ${error.reason}`);
    } else if (error instanceof NotFoundError) {
        // 404
        console.log(`🔴 [${error.statusCode}] ${error.name}: ${error.message}`);
    } else if (error instanceof ConflictError) {
        // 409
        console.log(`🔴 [${error.statusCode}] ${error.name}: ${error.message}`);
    } else if (error instanceof UnauthorizedError) {
        // 401
        console.log(`🔴 [${error.statusCode}] ${error.name}: ${error.message}`);
    } else if (error instanceof AppError) {
        // Catch-all for any AppError not specifically handled above
        console.log(`🔴 [${error.statusCode}] ${error.name}: ${error.message}`);
    } else {
        // Truly unexpected — re-throw or log for alert
        console.log(`💥 Unexpected system error:`, error);
    }
}

// --- TESTING ---

const service = new UserService();

console.log("=== NotFoundError: typed catch with structured data ===\n");
try {
    service.findById(999);
} catch (e) {
    handleError(e);
    if (e instanceof NotFoundError) {
        console.log(`   → resource: "${e.resource}", id: ${e.id}`);
    }
}

console.log("\n=== ValidationError: field-level error data ===\n");
try {
    service.createUser("A", "not-an-email");
} catch (e) {
    handleError(e);
}
try {
    service.createUser("Rahul", "bad-email");
} catch (e) {
    handleError(e);
}

console.log("\n=== ConflictError: duplicate resource ===\n");
try {
    service.createUser("Another Mohit", "mohit@example.com");
} catch (e) {
    handleError(e);
}

console.log("\n=== UnauthorizedError: role check failure ===\n");
try {
    service.deleteUser(2, 1);  // user 2 is not admin
} catch (e) {
    handleError(e);
}

console.log("\n=== Admin can delete successfully ===\n");
service.createUser("Temp User", "temp@example.com");
const before = DB.length;
service.deleteUser(1, 3);  // admin deletes user 3
console.log(`✅ User deleted. Count: ${before} → ${DB.length}`);

console.log("\n=== instanceof hierarchy works at every level ===\n");
const err = new NotFoundError("Product", 42);
console.log(`💡 err instanceof NotFoundError:  ${err instanceof NotFoundError}`);   // true
console.log(`💡 err instanceof DomainError:    ${err instanceof DomainError}`);     // true
console.log(`💡 err instanceof AppError:       ${err instanceof AppError}`);        // true
console.log(`💡 err instanceof Error:          ${err instanceof Error}`);           // true
console.log(`💡 err.name:                      ${err.name}`);                       // "NotFoundError"
console.log(`💡 err.statusCode:                ${err.statusCode}`);                 // 404

// --- EXERCISE ---
// Try these on your own:
// 1. Add a `RateLimitError extends AppError` with a `retryAfterSeconds: number`
//    property. Throw it when a user makes more than 3 requests. Add it to handleError.
// 2. Add a `MultiValidationError extends DomainError` that takes multiple
//    ValidationError instances and aggregates them — throw it from a `validateAll()`
//    function that checks ALL fields before throwing (not just the first failure).
// 3. Wrap `findById` in a try/catch that catches a simulated `DatabaseError` and
//    rethrows it. Show the "caused by" stack trace appears in the error output.

/**
 * RUN COMMAND:
 * npx tsx oops/inheritance/06-custom-error-classes.ts
 */
