export {};

/**
 * ============================================================
 * MODULE 10 — TypeScript-Specific OOP Features
 * FILE 1: Decorators
 * ============================================================
 *
 * THE THEORY:
 *   Decorators are functions that wrap and modify classes, methods,
 *   properties, or parameters at class-definition time — before any
 *   instance is created. They use the `@DecoratorName` syntax and
 *   run once when the class is evaluated (not per-instance).
 *
 * THE PROBLEM:
 *   Cross-cutting concerns like logging, validation, caching, and
 *   access control end up copy-pasted into every class method.
 *   You want to separate that infrastructure from business logic.
 *
 * THE SOLUTION:
 *   Decorators let you attach behaviour to a class or member
 *   declaratively. The class definition stays clean; the decorator
 *   handles the concern.
 *
 * REAL WORLD ANALOGY:
 *   A decorator is like a gift-wrap service. The gift (class) is
 *   unchanged inside — the wrapping (decorator) adds presentation
 *   and extra handling without altering what's inside.
 *
 * INTERVIEW ANGLE:
 *   "Decorators are metadata annotations — NestJS, TypeORM, and
 *   Angular are built almost entirely on decorators. Understanding
 *   them means understanding how those frameworks work internally."
 *
 * NOTE: Requires `"experimentalDecorators": true` in tsconfig.json.
 *   Add it under `compilerOptions` to run this file with full support.
 *   The patterns shown below mirror real framework usage exactly.
 * ============================================================
 */

// --- CLASS DECORATOR: @Singleton ---
// A class decorator receives the constructor as its only argument.
// Returning a new constructor from it replaces the original class.
// This is how frameworks implement the Singleton pattern declaratively.

function Singleton<T extends { new (...args: unknown[]): object }>(
  constructor: T
): T {
  let instance: InstanceType<T> | null = null;

  // We return a brand-new class that extends the original.
  // Every `new MyClass()` call now goes through this wrapper.
  return class extends constructor {
    constructor(...args: unknown[]) {
      super(...args);
      if (instance) {
        // Instead of building a fresh object, return the cached one.
        return instance;
      }
      instance = this as InstanceType<T>;
    }
  } as T;
}

@Singleton
class DatabaseConnection {
  private connectionId: string;

  constructor() {
    // This runs only once — subsequent `new` calls return the same object.
    this.connectionId = Math.random().toString(36).slice(2, 8);
    console.log(`💡 New DB connection created: ${this.connectionId}`);
  }

  query(sql: string): string {
    return `[${this.connectionId}] Running: ${sql}`;
  }
}

// --- METHOD DECORATOR: @Log ---
// A method decorator receives (target, propertyKey, descriptor).
// descriptor.value is the original method — we wrap it.

function Log(
  _target: object,
  propertyKey: string,
  descriptor: PropertyDescriptor
): PropertyDescriptor {
  const originalMethod = descriptor.value as (...args: unknown[]) => unknown;

  // Replace the method with a wrapper that logs before/after.
  descriptor.value = function (...args: unknown[]) {
    console.log(`💡 [LOG] Calling "${propertyKey}" with`, args);
    const result = originalMethod.apply(this, args);
    console.log(`💡 [LOG] "${propertyKey}" returned`, result);
    return result;
  };

  return descriptor; // Return the modified descriptor.
}

// --- PROPERTY DECORATOR: @Required ---
// Property decorators receive (target, propertyKey).
// They cannot change the property value directly, but they are used
// heavily in frameworks (class-validator, TypeORM) to attach metadata
// that is read later at runtime via `Reflect.metadata`.

function Required(_target: object, propertyKey: string): void {
  // In a real framework this would call Reflect.defineMetadata(...)
  // Here we simply announce the contract for teaching purposes.
  console.log(
    `💡 [METADATA] Property "${propertyKey}" marked as @Required`
  );
}

class UserService {
  @Required
  username: string = "";

  @Log
  findUser(id: number): string {
    return `User #${id}`;
  }

  @Log
  createUser(name: string, role: string): object {
    return { name, role, createdAt: new Date().toISOString() };
  }
}

// --- REAL FRAMEWORK PARALLEL ---
// NestJS uses these exact signatures internally:
//
//   @Injectable()          → class decorator, registers in DI container
//   @Controller('/users') → class decorator, marks as HTTP controller
//   @Get('/:id')          → method decorator, maps HTTP GET route
//   @Body()               → parameter decorator, binds request body
//
// You are not doing anything magical when you use NestJS —
// you are calling ordinary TypeScript functions via decorator syntax.

// --- TESTING ---

console.log("\n--- Singleton Decorator ---");
const db1 = new DatabaseConnection();
const db2 = new DatabaseConnection(); // Should NOT create a new connection
console.log("✅ Same instance?", db1 === db2); // true

console.log("\n--- Method Decorator @Log ---");
const svc = new UserService();
svc.findUser(42);
svc.createUser("Alice", "admin");

console.log("\n--- NestJS Parallel (conceptual) ---");
console.log("📦 @Injectable(), @Controller(), @Get() are all decorators");
console.log("📦 They wrap/annotate classes and methods — same mechanism shown above");

// --- EXERCISE ---
// 1. Write a `@Memoize` method decorator that caches results keyed by
//    JSON-stringified arguments so repeated calls skip recomputation.
//
// 2. Write a `@Deprecated(message: string)` decorator factory (a function
//    that returns a decorator) that logs a warning when the method is called.
//
// 3. Write a `@Validate` class decorator that reads `@Required` metadata and
//    throws an error in the constructor if a required property is empty/null.

/**
 * ============================================================
 * RUN COMMAND: npx tsx oops/ts-advanced/01-decorators.ts
 * ============================================================
 */
