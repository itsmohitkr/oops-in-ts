export {};

/**
 * ============================================================
 * MODULE 10 — TypeScript-Specific OOP Features
 * FILE 2: Declaration Merging
 * ============================================================
 *
 * THE THEORY:
 *   TypeScript allows multiple declarations of the same name in
 *   the same scope. Instead of throwing an error, it merges them
 *   into a single combined definition. This works for interfaces,
 *   namespaces, and module augmentations.
 *
 * THE PROBLEM:
 *   You use a third-party library (e.g., Express). Its `Request`
 *   type has no `user` property. Your auth middleware adds one at
 *   runtime — but TypeScript doesn't know about it, so every access
 *   to `req.user` causes a type error.
 *
 * THE SOLUTION:
 *   Use declaration merging (module augmentation) to extend the
 *   library's type without touching node_modules. Your additions
 *   merge with the library's originals at compile time.
 *
 * REAL WORLD ANALOGY:
 *   Declaration merging is like adding pages to a binder someone
 *   else owns. The original binder stays intact; your pages slot in
 *   and become part of the whole document without replacing anything.
 *
 * INTERVIEW ANGLE:
 *   "Declaration merging is why `interface` is preferred over `type`
 *   for public APIs in libraries — consumers can extend your interface
 *   without touching your source code. `type` aliases cannot be merged."
 * ============================================================
 */

// --- INTERFACE MERGING ---
// TypeScript merges two declarations of the same interface name.
// All members from both declarations end up in the final type.

interface ApiResponse {
  status: number;
  message: string;
}

// Declared again — TypeScript MERGES this into the one above.
// Any object typed as ApiResponse must satisfy BOTH declarations.
interface ApiResponse {
  data: unknown;
  timestamp: string;
}

// Now ApiResponse has all four fields. This is valid:
const successResponse: ApiResponse = {
  status: 200,
  message: "OK",
  data: { id: 1 },
  timestamp: new Date().toISOString(),
};

// WHY THIS MATTERS: Libraries ship one interface definition.
// Plugin packages declare the same interface again to add their own
// fields — without a fork, without editing node_modules.

// --- MODULE AUGMENTATION: Extending Express Request ---
// This is the most common real-world use of declaration merging.
// Express's `Request` object has no `user` property by default.
// Auth middleware populates it at runtime — we need the type to know.

// In a real project you'd write this in a `types/express/index.d.ts` file.
// We simulate the Express module structure here for teaching purposes.

// Simulate what Express ships (you'd never write this yourself):
declare module "express-sim" {
  interface Request {
    method: string;
    path: string;
    headers: Record<string, string>;
  }
}

// YOUR augmentation — adds `user` to Express's Request without forking:
declare module "express-sim" {
  interface Request {
    // After your auth middleware runs, `user` will exist on the request.
    user?: {
      id: number;
      email: string;
      role: "admin" | "user" | "guest";
    };
  }
}

// Now any handler can safely access req.user with full type safety.
// The compiler knows about both the original fields AND your additions.

// --- NAMESPACE MERGING WITH CLASSES ---
// Namespaces can merge with classes to add static utility members.
// This is how you attach constants or factory helpers to a class.

class HttpStatus {
  constructor(
    public readonly code: number,
    public readonly text: string
  ) {}

  toString(): string {
    return `${this.code} ${this.text}`;
  }
}

// Merge a namespace with the same name to add static-like members.
// This is an alternative to static class members — useful for grouping.
namespace HttpStatus {
  export const OK = new HttpStatus(200, "OK");
  export const NOT_FOUND = new HttpStatus(404, "Not Found");
  export const INTERNAL_ERROR = new HttpStatus(500, "Internal Server Error");

  // Factory function lives on the namespace, feels like a static method.
  export function fromCode(code: number): HttpStatus {
    const map: Record<number, HttpStatus> = {
      200: OK,
      404: NOT_FOUND,
      500: INTERNAL_ERROR,
    };
    return map[code] ?? new HttpStatus(code, "Unknown");
  }
}

// --- INTERFACE VS TYPE ALIAS — WHY IT MATTERS ---
// interface: can be merged        → preferred for public APIs, DTOs
// type alias: cannot be merged    → preferred for complex unions/intersections

// This works (interfaces merge):
interface Plugin {
  name: string;
}
interface Plugin {
  version: string;
}

// This would be a compile ERROR (type aliases cannot be redeclared):
// type PluginType = { name: string };
// type PluginType = { version: string }; // ❌ Duplicate identifier

// --- TESTING ---

console.log("\n--- Interface Merging ---");
console.log(
  "✅ ApiResponse has all fields:",
  Object.keys(successResponse).join(", ")
);

console.log("\n--- Namespace + Class Merging ---");
console.log("✅ HttpStatus.OK:", HttpStatus.OK.toString());
console.log("✅ HttpStatus.NOT_FOUND:", HttpStatus.NOT_FOUND.toString());
console.log("✅ fromCode(500):", HttpStatus.fromCode(500).toString());
console.log("✅ fromCode(418):", HttpStatus.fromCode(418).toString());

console.log("\n--- Module Augmentation (simulated) ---");
console.log(
  "📦 In a real Express app, req.user would now be typed after augmentation"
);
console.log(
  "📦 You'd create: src/types/express/index.d.ts with the augmentation"
);

console.log("\n--- Interface vs Type Alias ---");
const plugin: Plugin = { name: "my-plugin", version: "1.0.0" };
console.log("✅ Merged Plugin interface:", plugin);

// --- EXERCISE ---
// 1. Augment the built-in `Array<T>` interface to add a `last()` method
//    that returns the final element (or undefined). Implement and test it.
//
// 2. Create a `Config` interface in two separate declarations — one for
//    database settings, one for server settings — then use a merged object.
//
// 3. Merge a namespace `MathUtils` with a class `Vector` to add static
//    helpers like `Vector.zero()` and `Vector.fromAngle(degrees)`.

/**
 * ============================================================
 * RUN COMMAND: npx tsx oops/ts-advanced/02-declaration-merging.ts
 * ============================================================
 */
