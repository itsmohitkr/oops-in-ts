export {};

/**
 * LESSON 06: Method Overriding — The override Keyword
 *
 * --- THE THEORY ---
 * Method overriding lets a child class replace a parent method with its own
 * version. The child keeps the SAME method name and signature but provides
 * completely different behavior. This is the mechanism that ENABLES polymorphism:
 * when you call `animal.makeSound()` on a variable typed as `Animal` but holding
 * a `Dog` object, the Dog's version runs — not the Animal's.
 *
 * --- THE PROBLEM ---
 * Without the `override` keyword, a typo like `makeSoundsss()` in a child class
 * silently creates a brand NEW method instead of overriding the parent's one.
 * The parent's `makeSound()` is never replaced. The bug is invisible at compile
 * time and only surfaces at runtime when the wrong output appears.
 *
 * --- THE SOLUTION ---
 * The `override` keyword (TypeScript 4.3+) makes intent explicit. It tells the
 * compiler: "I intend to replace a method that exists in the parent." If the
 * parent does not have that method name (typo or rename), TypeScript throws a
 * compile-time error — the bug is caught before the code ever runs.
 *
 * --- REAL WORLD ANALOGY ---
 * A company has a standard customer greeting script (the parent's makeSound).
 * Each regional branch overrides it with the local language — same method name,
 * different content. If a branch accidentally misspells the script name, nothing
 * gets overridden and customers get the wrong greeting. The `override` keyword
 * is the quality check that catches the misspelling before the branch goes live.
 *
 * --- INTERVIEW ANGLE ---
 * "What is the difference between method overriding and method overloading?"
 * → Overriding: a child class REPLACES a parent method. Same signature, different
 *   behavior. Happens at runtime via the prototype chain. Enables polymorphism.
 * → Overloading: the SAME function name with different parameter signatures.
 *   Compile-time only in TypeScript (one implementation body behind the scenes).
 *   Does NOT change behavior at runtime — just gives multiple call signatures.
 */

// --- BASE CLASS ---

class Animal {
  constructor(public name: string) {}

  makeSound(): void {
    // Default behavior — concrete method, not abstract.
    // Child classes CAN override this, but are not forced to.
    console.log(`🐾 ${this.name} makes a generic animal sound.`);
  }

  describe(): void {
    console.log(`📦 I am ${this.name}, a ${this.constructor.name}.`);
  }
}

// --- CHILD CLASS 1: Full override ---

class Dog extends Animal {
  // `override` keyword: TypeScript verifies that `makeSound` exists in Animal.
  // If you misspelled it as `makeSoundsss`, TS would error: "Method 'makeSoundsss'
  // will overwrite the base signature of method 'makeSound'."
  override makeSound(): void {
    // Calling super.makeSound() first shows that override can COMPOSE with the
    // parent — it does not have to erase it. Dog adds its bark on top.
    super.makeSound();
    console.log(`🐶 ${this.name} adds: Woof! Woof!`);
  }
}

// --- CHILD CLASS 2: Complete replacement ---

class Cat extends Animal {
  override makeSound(): void {
    // Cat completely replaces the parent behavior — no super call needed.
    console.log(`🐈 ${this.name} says: Meow~`);
  }
}

// --- CHILD CLASS 3: No override — uses parent's default ---

class SilentSnake extends Animal {
  // No override here. When makeSound() is called on a SilentSnake,
  // JavaScript walks up the prototype chain and finds Animal's version.
  hiss(): void {
    console.log(`🐍 ${this.name} hisses quietly...`);
  }
}

// --- TYPO PROTECTION (shown as comment) ---
// class BrokenDog extends Animal {
//   override makeSoundsss(): void {  // ❌ TS Error: This member cannot have an
//     console.log("Bark!");          //    'override' modifier because it is not
//   }                                //    declared in the base class 'Animal'.
// }

// --- POLYMORPHISM PREVIEW ---
// The REAL power of overriding: a single array of Animal objects, one loop,
// each animal's OWN version of makeSound() runs automatically at runtime.
// You will explore this deeply in lessons 13–16.

function makeThemAllSpeak(animals: Animal[]): void {
  console.log("\n--- All animals speak (polymorphism in action) ---");
  animals.forEach(animal => animal.makeSound());
}

// --- TESTING ---

const rex = new Dog("Rex");
const whiskers = new Cat("Whiskers");
const sly = new SilentSnake("Sly");

console.log("=== Individual calls ===\n");
rex.makeSound();       // Dog version (with super call + own bark)
whiskers.makeSound();  // Cat version (complete replacement)
sly.makeSound();       // Animal's default (no override)
sly.hiss();            // Snake's own method

console.log("\n=== describe() is inherited — no override needed ===\n");
rex.describe();
whiskers.describe();

// The polymorphic loop — one function, three behaviors
makeThemAllSpeak([rex, whiskers, sly]);

console.log("\n✅ Notice: Dog called super.makeSound() — generic sound + bark");
console.log("✅ Cat replaced it entirely — only meow");
console.log("💡 SilentSnake used parent default — nothing was overridden");

// --- EXERCISE ---
// Try these on your own:
// 1. Add a `Parrot extends Animal` that overrides makeSound() to repeat the
//    animal's name twice: "Polly! Polly!" — add it to the polymorphic array.
// 2. Add a `move(): void` method to Animal that prints "walks". Override it in
//    Dog to print "runs", and in SilentSnake to print "slithers".
// 3. Create a `noiseLevelOf(animal: Animal): string` function that returns
//    "loud" if the animal is a Dog or Cat, and "quiet" otherwise — but try to
//    do it WITHOUT using instanceof (hint: add a `noiseLevel` property instead).

/**
 * RUN COMMAND:
 * npx tsx oops/inheritance/02-overriding.ts
 */
