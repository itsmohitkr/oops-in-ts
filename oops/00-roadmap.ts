export {};

/**
 * ╔══════════════════════════════════════════════════════════════════════╗
 * ║          OOP IN TYPESCRIPT — COMPLETE LEARNING ROADMAP              ║
 * ║                                                                      ║
 * ║  Start here. Follow lessons in the numbered order below.            ║
 * ║  Each tier UNLOCKS the next — do not skip ahead.                    ║
 * ║                                                                      ║
 * ║  TIER 0 — FOUNDATION          lesson  00     (classes & objects)      ║
 * ║  TIER 1 — OOP PILLARS        lessons 01–16  (encapsulation → poly)  ║
 * ║  TIER 2 — TS CONTRACTS        lessons 17–23  (interfaces, generics)  ║
 * ║  TIER 3 — ARCHITECTURE        lessons 24–31  (composition, SOLID)    ║
 * ║  TIER 4 — DESIGN PATTERNS     lessons 32–42  (GoF patterns)          ║
 * ║  TIER 5 — TS ADVANCED         lessons 43–46  (decorators, types)     ║
 * ║  TIER 6 — CAPSTONE PROJECTS   lessons 47–49  (everything combined)   ║
 * ║  TIER 7 — ADVANCED OOP        lessons 50–57  (production patterns)   ║
 * ╚══════════════════════════════════════════════════════════════════════╝
 *
 * HOW TO USE THIS FILE
 * Each lesson line below shows the run command. Open the file in your
 * editor, read the theory in the JSDoc comments, then run it.
 *
 * WHY THIS ORDER?
 * The sequence follows a strict dependency graph:
 *
 *   Encapsulation ──► Inheritance ──► Static ──► Polymorphism
 *         ▼                                           ▼
 *   (access control)                         Interfaces ──► Generics
 *                                                 ▼
 *                                     Composition ──► SOLID ──► Patterns
 *
 * Every module CALLS BACK to concepts from earlier lessons.
 * Every module PREVIEWS something from a later lesson.
 * The curriculum is a chain — each link depends on the one before.
 */

// ════════════════════════════════════════════════════════════════════════
// TIER 0 — FOUNDATION  (lesson 00)
// ════════════════════════════════════════════════════════════════════════
//
// Before encapsulation, inheritance, or any OOP concept — you need to
// understand what a class IS and how to create objects from one.
// This single file covers: class declaration, constructor, properties,
// methods, and instantiation. Everything else builds on this.

// LESSON 00  │  Classes and Objects — the building block of OOP
//             │  npx tsx oops/class.ts

// ════════════════════════════════════════════════════════════════════════
// TIER 1 — OOP PILLARS  (lessons 01–16)
// ════════════════════════════════════════════════════════════════════════
//
// The four classic pillars of Object-Oriented Programming, taught in the
// order they DEPEND on each other — not alphabetically, not arbitrarily.
//
//   Encapsulation → teaches access control (public/private/protected)
//   Inheritance   → USES protected from encapsulation
//   Static        → USES inheritance to show static member inheritance
//   Polymorphism  → USES abstract classes from inheritance
//
// Do not jump to Polymorphism without doing Inheritance first.
// Do not jump to Static/03 without doing Inheritance first.

// ── ENCAPSULATION (lessons 01–04) ──────────────────────────────────────
// Information hiding: controlling what the outside world can see and touch.
// Foundation for everything that follows — every other module uses access modifiers.

// LESSON 01  │  Public, private, protected access modifiers
//             │  npx tsx oops/encapsulation/01-access-modifiers.ts

// LESSON 02  │  Getters, setters, and controlled property access
//             │  npx tsx oops/encapsulation/02-getters-setters.ts

// LESSON 03  │  Advanced: Singleton pattern preview, true # private fields
//             │  npx tsx oops/encapsulation/03-advanced-encapsulation.ts

// LESSON 04  │  readonly vs private, Value Object pattern, as const
//             │  npx tsx oops/encapsulation/04-readonly-immutability.ts

// ── INHERITANCE (lessons 05–09) ────────────────────────────────────────
// Building class hierarchies with extends, super, and method overriding.
// Lesson 07 (abstract classes) MUST come before Polymorphism lessons 13–16.
// Lesson 09 (pitfalls) MOTIVATES the entire Composition module.

// LESSON 05  │  extends, super(), instanceof — the basics
//             │  npx tsx oops/inheritance/01-basics.ts

// LESSON 06  │  Method overriding, the override keyword, TypeScript 4.3+
//             │  npx tsx oops/inheritance/02-overriding.ts

// LESSON 07  │  Abstract classes and abstract methods  ← KEY prerequisite
//             │  npx tsx oops/inheritance/03-abstract-classes.ts

// LESSON 08  │  protected deep dive — the family-only access modifier
//             │  npx tsx oops/inheritance/04-protected-deep-dive.ts

// LESSON 09  │  Inheritance pitfalls — fragile base class, Is-A vs Has-A
//             │  npx tsx oops/inheritance/05-inheritance-pitfalls.ts

// ── STATIC KEYWORD (lessons 10–12) ────────────────────────────────────
// Class-level vs instance-level members. Static keyword taught after
// inheritance because lesson 12 covers static in inheritance chains.

// LESSON 10  │  Static properties and methods — the basics
//             │  npx tsx oops/statics/01-static-basics.ts

// LESSON 11  │  Static initialization blocks, advanced usage
//             │  npx tsx oops/statics/02-advanced-statics.ts

// LESSON 12  │  Static in inheritance chains, utility class pattern
//             │  npx tsx oops/statics/03-static-inheritance.ts

// ── POLYMORPHISM (lessons 13–16) ──────────────────────────────────────
// The "payoff" of inheritance: write one loop, it works for infinite types.
// This is where OOP's true power becomes visible.
// Lesson 15 REQUIRES lesson 07 (abstract classes) to make sense.

// LESSON 13  │  What is polymorphism? One variable, many runtime behaviors
//             │  npx tsx oops/polymorphism/01-what-is-polymorphism.ts

// LESSON 14  │  Runtime vs compile-time polymorphism, method overloading
//             │  npx tsx oops/polymorphism/02-runtime-vs-compiletime.ts

// LESSON 15  │  Polymorphism via abstract classes — calculateTotalArea()
//             │  npx tsx oops/polymorphism/03-polymorphism-with-abstract.ts

// LESSON 16  │  Polymorphic factories, LSP intro, notification system
//             │  npx tsx oops/polymorphism/04-polymorphism-patterns.ts

// ════════════════════════════════════════════════════════════════════════
// TIER 2 — TYPESCRIPT CONTRACTS  (lessons 17–23)
// ════════════════════════════════════════════════════════════════════════
//
// TypeScript's own mechanism for expressing contracts between objects.
//
//   Interfaces → the TypeScript alternative to abstract classes
//   Generics   → type-safe reuse; uses interfaces as constraints
//
// Interfaces come AFTER polymorphism because lesson 17 directly compares
// interfaces to the abstract classes you learned in lessons 07 and 15.
// Generics come AFTER interfaces because lesson 22 uses T extends Interface.

// ── INTERFACES (lessons 17–20) ─────────────────────────────────────────
// Contracts without implementation. The TypeScript power move that unlocks
// multiple-contract inheritance (a class can implement many interfaces).

// LESSON 17  │  Interface basics, implements, interface vs abstract class
//             │  npx tsx oops/interfaces/01-interface-basics.ts

// LESSON 18  │  Interface extension, optional/readonly, index signatures
//             │  npx tsx oops/interfaces/02-interface-advanced.ts

// LESSON 19  │  interface vs type — the most-asked TypeScript interview Q
//             │  npx tsx oops/interfaces/03-interface-vs-type.ts

// LESSON 20  │  Structural typing (duck typing), excess property checking
//             │  npx tsx oops/interfaces/04-duck-typing.ts

// ── GENERICS (lessons 21–23) ───────────────────────────────────────────
// Write code once, use it with any type — safely.
// The flexibility of `any` with the safety of a specific type.

// LESSON 21  │  Generic classes: Stack<T>, Queue<T>, DataStore<T>
//             │  npx tsx oops/generics/01-generic-classes.ts

// LESSON 22  │  Generic constraints: T extends Interface, keyof T
//             │  npx tsx oops/generics/02-generic-constraints.ts

// LESSON 23  │  Result<T,E> monad, EventBus<EventMap>, ApiClient<T>
//             │  npx tsx oops/generics/03-generic-patterns.ts

// ════════════════════════════════════════════════════════════════════════
// TIER 3 — ARCHITECTURE  (lessons 24–31)
// ════════════════════════════════════════════════════════════════════════
//
// How to structure entire codebases — not just individual classes.
//
//   Composition → when to use Has-A instead of Is-A
//   SOLID       → the five principles of maintainable OOP design
//
// Composition comes AFTER generics because lesson 26 (mixins) uses
// the Constructor<T> generic pattern from lesson 22.
// SOLID comes AFTER composition because all five SOLID principles
// require polymorphism + interfaces + composition to be meaningful.

// ── COMPOSITION VS INHERITANCE (lessons 24–26) ────────────────────────
// The architectural decision: when inheritance is the wrong tool.
// Directly continues the "Is-A vs Has-A" thread from lesson 09.

// LESSON 24  │  Has-A vs Is-A — the Duck/Bird failure, Employee example
//             │  npx tsx oops/composition/01-has-a-vs-is-a.ts

// LESSON 25  │  Dependency injection via constructor — testable design
//             │  npx tsx oops/composition/02-composition-patterns.ts

// LESSON 26  │  Mixins — horizontal reuse without inheritance chains
//             │  npx tsx oops/composition/03-mixins.ts

// ── SOLID PRINCIPLES (lessons 27–31) ──────────────────────────────────
// The five principles that separate maintainable code from spaghetti.
// Each principle builds on the ones before it in this module.
// Lesson 31 (DIP) is the theory behind NestJS/Angular dependency injection.

// LESSON 27  │  SRP — one reason to change, splitting god classes
//             │  npx tsx oops/solid/01-SRP-single-responsibility.ts

// LESSON 28  │  OCP — open for extension, closed for modification
//             │  npx tsx oops/solid/02-OCP-open-closed.ts

// LESSON 29  │  LSP — subclasses must honor parent contracts
//             │  npx tsx oops/solid/03-LSP-liskov-substitution.ts

// LESSON 30  │  ISP — don't force classes to implement unused methods
//             │  npx tsx oops/solid/04-ISP-interface-segregation.ts

// LESSON 31  │  DIP — depend on abstractions, not concretions (full DI)
//             │  npx tsx oops/solid/05-DIP-dependency-inversion.ts

// ════════════════════════════════════════════════════════════════════════
// TIER 4 — DESIGN PATTERNS  (lessons 32–42)
// ════════════════════════════════════════════════════════════════════════
//
// Named solutions to recurring design problems. Every pattern is APPLIED
// SOLID — do not study patterns before completing all five SOLID lessons.
//
//   Creational  → how objects are created
//   Structural  → how objects are assembled/connected
//   Behavioral  → how objects communicate
//
// The creational patterns come first because structural and behavioral
// patterns use objects — you need to know how to create them cleanly first.

// ── CREATIONAL PATTERNS (lessons 32–35) ───────────────────────────────

// LESSON 32  │  Singleton — full GoF treatment (teased in lesson 03)
//             │  npx tsx oops/design-patterns/creational/01-singleton-full.ts

// LESSON 33  │  Factory Method — let subclasses decide what to create
//             │  npx tsx oops/design-patterns/creational/02-factory-method.ts

// LESSON 34  │  Abstract Factory — factories that create product families
//             │  npx tsx oops/design-patterns/creational/03-abstract-factory.ts

// LESSON 35  │  Builder — fluent API for complex object construction
//             │  npx tsx oops/design-patterns/creational/04-builder.ts

// ── STRUCTURAL PATTERNS (lessons 36–38) ───────────────────────────────

// LESSON 36  │  Decorator (GoF) — wrapping objects to add behavior
//             │  npx tsx oops/design-patterns/structural/01-decorator-pattern.ts

// LESSON 37  │  Adapter — making incompatible interfaces work together
//             │  npx tsx oops/design-patterns/structural/02-adapter.ts

// LESSON 38  │  Facade — unified interface over a complex subsystem
//             │  npx tsx oops/design-patterns/structural/03-facade.ts

// ── BEHAVIORAL PATTERNS (lessons 39–42) ───────────────────────────────

// LESSON 39  │  Observer — subject notifies observers on state change
//             │  npx tsx oops/design-patterns/behavioral/01-observer.ts

// LESSON 40  │  Strategy — interchangeable algorithm families (OCP in action)
//             │  npx tsx oops/design-patterns/behavioral/02-strategy.ts

// LESSON 41  │  Command — requests as objects, undo/redo stacks
//             │  npx tsx oops/design-patterns/behavioral/03-command.ts

// LESSON 42  │  Template Method — algorithm skeleton with override steps
//             │  npx tsx oops/design-patterns/behavioral/04-template-method.ts

// ════════════════════════════════════════════════════════════════════════
// TIER 5 — TYPESCRIPT-SPECIFIC OOP  (lessons 43–46)
// ════════════════════════════════════════════════════════════════════════
//
// TypeScript features that go beyond standard OOP — specific to the TS
// type system and runtime. Best studied AFTER design patterns because
// decorators are the mechanism NestJS uses to IMPLEMENT the patterns you
// just learned.

// LESSON 43  │  Decorators — @Log, @Singleton, @Validate; NestJS parallels
//             │  npx tsx oops/ts-advanced/01-decorators.ts

// LESSON 44  │  Declaration merging, module augmentation, Express.Request
//             │  npx tsx oops/ts-advanced/02-declaration-merging.ts

// LESSON 45  │  Utility types: Partial, Readonly, InstanceType, DeepReadonly
//             │  npx tsx oops/ts-advanced/03-advanced-types-oop.ts

// LESSON 46  │  Type guards, discriminated unions, asserts, satisfies
//             │  npx tsx oops/ts-advanced/04-type-guards-narrowing.ts

// ════════════════════════════════════════════════════════════════════════
// TIER 6 — CAPSTONE PROJECTS  (lessons 47–49)
// ════════════════════════════════════════════════════════════════════════
//
// Full-scale mini-projects that integrate concepts from EVERY prior tier.
// These are not new lessons — they are integration exercises.
// If you cannot follow the code in a project, revisit the lessons it uses.
//
//   Project 1 (Banking)    — Encapsulation + Inheritance + Strategy + Observer
//   Project 2 (E-commerce) — Generics + Builder + Strategy + Observer
//   Project 3 (Smart Home) — Interfaces + Mixins + Command + Facade

// LESSON 47  │  Banking System — accounts, interest strategies, tx observers
//             │  npx tsx oops/projects/01-banking-system.ts

// LESSON 48  │  E-Commerce Cart — generic cart, discount strategies, builder
//             │  npx tsx oops/projects/02-ecommerce-cart.ts

// LESSON 49  │  Smart Home — device interfaces, mixins, command queue, facade
//             │  npx tsx oops/projects/03-smart-home.ts

// ════════════════════════════════════════════════════════════════════════
// TIER 7 — ADVANCED OOP  (lessons 50–55)
// ════════════════════════════════════════════════════════════════════════
//
// Core OOP concepts that show up in every production TypeScript codebase
// but are rarely taught in introductory courses. Study these after the
// capstone projects so you have a full mental model to connect them to.
//
//   Value Objects  — equality by data, immutable copies, domain modeling
//   Error classes  — typed error hierarchies for APIs and domain logic
//   Fluent API     — method chaining via `return this`
//   Iterables      — Symbol.iterator, custom collections, generators
//   Serialization  — toJSON / fromJSON, static factories, API boundaries
//   Variance       — covariance, contravariance, why generic types behave oddly

// ── VALUE OBJECTS (lesson 50) ─────────────────────────────────────────
// Revisits lesson 04 (readonly) with the full treatment: structural equality
// via equals(), immutable copy constructors, and domain operations.

// LESSON 50  │  Value Objects — equals(), with(), immutable domain modeling
//             │  npx tsx oops/encapsulation/05-value-objects-full.ts

// ── CUSTOM ERROR CLASSES (lesson 51) ─────────────────────────────────
// Pure inheritance applied to error handling. Maps directly to HTTP status
// codes. The global error handler pattern used in every Express/NestJS app.

// LESSON 51  │  Custom Error Hierarchies — AppError, DomainError, typed catch
//             │  npx tsx oops/inheritance/06-custom-error-classes.ts

// ── FLUENT INTERFACE (lesson 52) ──────────────────────────────────────
// Method chaining via `return this`. Used in Knex, Prisma, Jest, RxJS, Zod.
// Requires understanding instance methods from lesson 00 and composition from 25.

// LESSON 52  │  Fluent Interface — QueryBuilder, EmailBuilder, ValidationChain
//             │  npx tsx oops/advanced-oop/01-fluent-interface.ts

// ── ITERABLE CLASSES (lesson 53) ──────────────────────────────────────
// Symbol.iterator, the Iterator protocol, generator functions on classes.
// Makes custom collections work with for...of, spread, and destructuring.

// LESSON 53  │  Iterable Classes — Range, LinkedList, TreeNode, generators
//             │  npx tsx oops/advanced-oop/02-iterable-classes.ts

// ── SERIALIZATION PATTERNS (lesson 54) ────────────────────────────────
// toJSON() + static fromJSON() — the class owns both sides of its API boundary.
// Essential for any class that crosses a network or is stored in a database.

// LESSON 54  │  Serialization — toJSON, fromJSON, nested VOs, round-trip safety
//             │  npx tsx oops/advanced-oop/03-serialization-patterns.ts

// ── VARIANCE IN OOP (lesson 55) ───────────────────────────────────────
// Why Dog[] → Animal[] works but (dog: Dog) => void ↛ (a: Animal) => void.
// Covariance (return types), contravariance (parameter types), invariance
// (mutable generics). The type theory behind assignability in class hierarchies.

// LESSON 55  │  Variance — covariance, contravariance, readonly generics
//             │  npx tsx oops/advanced-oop/04-variance-in-oop.ts

// ── OBJECT CLONING (lesson 56) ────────────────────────────────────────
// All four strategies: spread (shallow), structuredClone (deep), clone()
// instance method, and copy constructor. Includes side-by-side comparison
// of what each approach preserves and where each one fails.

// LESSON 56  │  Cloning Strategies — shallow, structuredClone, clone(), copy ctor
//             │  npx tsx oops/advanced-oop/05-cloning-strategies.ts

// ── LAZY INITIALIZATION (lesson 57) ──────────────────────────────────
// Compute once, cache forever. Lazy getters, lazy singleton, memoized
// methods, lazy child objects, and TTL-based cache with invalidation.

// LESSON 57  │  Lazy Initialization — getters, memoization, TTL cache
//             │  npx tsx oops/advanced-oop/06-lazy-initialization.ts

// ════════════════════════════════════════════════════════════════════════
// QUICK REFERENCE — CONCEPTS BY LESSON
// ════════════════════════════════════════════════════════════════════════
//
// Looking for a specific concept? Find it here:
//
//   Access modifiers (public/private/protected) ........... lesson 01
//   Abstract classes ...................................... lesson 07
//   Adapter pattern ....................................... lesson 37
//   Builder pattern ....................................... lesson 35
//   Command pattern ....................................... lesson 41
//   Composition vs Inheritance ............................ lessons 24–26
//   Decorator pattern (GoF) .............................. lesson 36
//   Dependency Injection .................................. lessons 25, 31
//   Dependency Inversion Principle ........................ lesson 31
//   Duck typing (structural types) ........................ lesson 20
//   Facade pattern ........................................ lesson 38
//   Factory Method pattern ................................ lesson 33
//   Fragile base class problem ............................ lesson 09
//   Generics .............................................. lessons 21–23
//   Getters & setters ..................................... lesson 02
//   Interface vs type alias ............................... lesson 19
//   Interfaces ............................................ lessons 17–20
//   Liskov Substitution Principle ......................... lesson 29
//   Method overloading (compile-time poly) ................ lesson 14
//   Method overriding ..................................... lesson 06
//   Mixins ................................................ lesson 26
//   Observer pattern ...................................... lesson 39
//   Open/Closed Principle ................................. lesson 28
//   Polymorphism .......................................... lessons 13–16
//   readonly & immutability ............................... lesson 04
//   Result<T,E> monad ..................................... lesson 23
//   Singleton pattern ..................................... lessons 03, 32
//   Single Responsibility Principle ....................... lesson 27
//   SOLID principles ...................................... lessons 27–31
//   Static keyword ......................................... lessons 10–12
//   Strategy pattern ...................................... lesson 40
//   Template Method pattern ............................... lesson 42
//   Type guards ............................................ lesson 46
//   TypeScript decorators ................................. lesson 43
//   Value Object pattern .................................. lessons 04, 50
//   Variance (covariance / contravariance) ................ lesson 55
//   Custom Error Hierarchies .............................. lesson 51
//   Fluent Interface / Method Chaining .................... lesson 52
//   Iterable classes (Symbol.iterator) ................... lesson 53
//   Serialization (toJSON / fromJSON) ..................... lesson 54
//   Object cloning strategies ............................ lesson 56
//   Lazy initialization / memoization .................... lesson 57

/**
 * RUN COMMAND:
 * This file has no runnable code — it is a table of contents only.
 * Open the lesson file for the lesson number you are on.
 */
