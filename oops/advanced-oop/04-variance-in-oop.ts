export {};

/**
 * LESSON 55: Covariance and Contravariance — Type Variance in Class Hierarchies
 *
 * --- THE THEORY ---
 * "Variance" describes how subtyping of a complex type (like `Array<T>` or a function)
 * relates to subtyping of its component type T.
 *
 * - COVARIANCE: `Array<Dog>` is assignable to `Array<Animal>` — the container type
 *   preserves the "is-a" direction. (Dog is-a Animal → Dog[] is-a Animal[])
 *   TypeScript: READ-only positions (return types, readonly arrays) are covariant.
 *
 * - CONTRAVARIANCE: A function `(animal: Animal) => void` is assignable to
 *   `(dog: Dog) => void`, but NOT the other way. The "is-a" direction FLIPS for
 *   parameter types.
 *   TypeScript: WRITE-only positions (function parameters) are contravariant.
 *
 * - INVARIANCE: `MutableBox<Dog>` is NOT assignable to `MutableBox<Animal>` and
 *   vice versa — no substitution is safe in either direction.
 *
 * --- THE PROBLEM ---
 * Developers expect `Dog[] → Animal[]` to work (it does — TypeScript is bivariant
 * on array items for ergonomics). But `(dog: Dog) => void → (animal: Animal) => void`
 * surprises them. Getting it backwards causes either compile errors or silent runtime
 * bugs when a function receives an object narrower than it expected.
 *
 * --- THE SOLUTION ---
 * Understand the rule: the direction of variance flips at each "contravariant
 * position" (function parameter). Return types are covariant (same direction).
 * Use `readonly` to explicitly mark covariant positions and prevent variance errors
 * in container types.
 *
 * --- REAL WORLD ANALOGY ---
 * COVARIANCE (return/output): A dog trainer returns a trained dog. If you asked for
 * a trained animal, a trained dog satisfies that — Dog is-a Animal.
 * CONTRAVARIANCE (parameter/input): A function that can handle ANY animal can also
 * handle a dog. But a function that only handles dogs CANNOT be used where any animal
 * is expected — it would panic when handed a cat.
 *
 * --- INTERVIEW ANGLE ---
 * "What is covariance and contravariance?"
 * → Covariance: subtype flows in the same direction as the type argument (return types,
 *   readonly positions). A function returning Dog satisfies a slot expecting Animal.
 * → Contravariance: subtype flows in the OPPOSITE direction (parameter positions).
 *   A function accepting Animal satisfies a slot expecting a Dog-handler.
 * "Why is Array<Dog> assignable to Array<Animal> in TypeScript but not in Java?"
 * → TypeScript uses structural typing and is intentionally unsound in this case for
 *   ergonomics. Java's arrays are covariant too but cause ArrayStoreException at runtime.
 *   Java's generics are invariant (List<Dog> ≠ List<Animal>) to prevent this.
 */

// ─── CLASS HIERARCHY ────────────────────────────────────────────────────────

class Animal {
    constructor(public readonly name: string) {}
    speak(): string { return `${this.name} makes a sound.`; }
}

class Dog extends Animal {
    bark(): string { return `${this.name} says: Woof!`; }
}

class Cat extends Animal {
    purr(): string { return `${this.name} says: Purr~`; }
}

class GoldenRetriever extends Dog {
    fetch(): string { return `${this.name} fetches the ball!`; }
}

// ─── 1. COVARIANCE — Return Types ───────────────────────────────────────────
// A function returning Dog satisfies a slot typed as () => Animal.
// The return type "flows with" the subtype direction.

type AnimalFactory = () => Animal;
type DogFactory    = () => Dog;

function useAnimalFactory(factory: AnimalFactory): void {
    const animal = factory();
    console.log(`✅ Got animal: ${animal.speak()}`);
}

const makeDog: DogFactory = () => new Dog("Rex");

// DogFactory IS-A AnimalFactory (covariant return type)
useAnimalFactory(makeDog);  // ✅ Works — Dog satisfies the Animal slot

// ─── 2. CONTRAVARIANCE — Parameter Types ────────────────────────────────────
// A function that accepts Animal can be used wherever a Dog-handler is expected,
// because Animal-handlers can handle ANYTHING including Dogs. Flip direction.

type DogHandler    = (dog: Dog) => void;
type AnimalHandler = (animal: Animal) => void;

function useDogHandler(handler: DogHandler): void {
    const dog = new Dog("Buddy");
    handler(dog);  // will always pass a Dog
}

const handleAnimal: AnimalHandler = (a) => {
    console.log(`✅ Handled: ${a.speak()}`);
};

// AnimalHandler satisfies DogHandler (contravariant parameter — direction flips)
useDogHandler(handleAnimal);  // ✅ Works — Animal handler can always handle a Dog

// This would be UNSAFE (and TypeScript catches it with --strictFunctionTypes):
// const handleDog: DogHandler = (d) => d.bark();
// const test: AnimalHandler = handleDog; // ❌ Not safe — what if we pass a Cat?

// ─── 3. COVARIANT ARRAYS (TypeScript structural typing) ─────────────────────

const dogs: Dog[] = [new Dog("Rex"), new Dog("Max")];
const animals: Animal[] = dogs;  // ✅ TypeScript allows (structurally sound here)

console.log("\n=== Covariant arrays ===\n");
for (const a of animals) {
    console.log(`📦 ${a.speak()}`);
}

// The danger: arrays are mutable, so pushing a Cat into `animals` would corrupt `dogs`
// animals.push(new Cat("Whiskers")); // TypeScript does NOT catch this!
// dogs[2].bark(); // 💥 runtime: bark is not a function
// Use readonly to prevent this:

const readonlyDogs: readonly Dog[] = [new Dog("Rex")];
const readonlyAnimals: readonly Animal[] = readonlyDogs;  // ✅ Safe — readonly is covariant
// readonlyAnimals.push(new Cat("Whiskers")); // ❌ TS error: readonly cannot be mutated

// ─── 4. INVARIANCE — Generic Mutable Containers ─────────────────────────────
// A mutable Box<T> is invariant — neither Box<Dog> nor Box<Animal> is assignable
// to the other. If it were covariant, you could put a Cat into a Dog box.

class Box<T> {
    constructor(private value: T) {}
    get(): T { return this.value; }
    set(v: T): void { this.value = v; }
}

const dogBox = new Box(new Dog("Bella"));
// const animalBox: Box<Animal> = dogBox; // ❌ TypeScript error (if strict)
// If it were allowed: animalBox.set(new Cat("Felix")) would corrupt dogBox!

// To allow read-only covariant access, use an interface with only a getter:
interface ReadBox<out T> { get(): T; }  // `out` marks covariant position (TS 4.7+)
const readDogBox: ReadBox<Dog> = dogBox;
const readAnimalBox: ReadBox<Animal> = readDogBox;  // ✅ Safe — can only read
console.log(`\n✅ ReadBox covariance: ${readAnimalBox.get().speak()}`);

// ─── 5. PRACTICAL: Covariant return types in method overriding ────────────────
// A child class method can return a MORE SPECIFIC type than the parent declared.
// This is covariant return — TypeScript supports it.

class AnimalShelter {
    adopt(): Animal {
        return new Animal("Generic Animal");
    }
}

class DogShelter extends AnimalShelter {
    override adopt(): Dog {  // ✅ Covariant return — Dog IS-A Animal
        return new Dog("Adopted Dog");
    }
}

const shelter = new DogShelter();
const adopted = shelter.adopt();
console.log(`\n✅ Adopted: ${adopted.speak()}`);
console.log(`💡 Can bark: ${adopted.bark()}`);  // type is Dog, not just Animal

// ─── 6. PRACTICAL: Function parameter contravariance in callbacks ─────────────

class EventBus {
    private handlers: Map<string, Array<(data: unknown) => void>> = new Map();

    on<T>(event: string, handler: (data: T) => void): void {
        if (!this.handlers.has(event)) this.handlers.set(event, []);
        this.handlers.get(event)!.push(handler as (data: unknown) => void);
    }

    emit<T>(event: string, data: T): void {
        this.handlers.get(event)?.forEach(h => h(data));
    }
}

const bus = new EventBus();

// Contravariance: a handler accepting the broad type works for the narrow event
bus.on<Dog>("dog:adopted", (dog) => {
    // Inside here, dog is typed as Dog
    console.log(`\n✅ Dog adopted event: ${dog.bark()}`);
});

bus.emit("dog:adopted", new Dog("Lucky"));

// ─── TESTING SUMMARY ─────────────────────────────────────────────────────────

console.log("\n=== Variance summary ===\n");
console.log("💡 COVARIANT  (same dir):  DogFactory → AnimalFactory ✅ (return types)");
console.log("💡 COVARIANT  (same dir):  DogShelter.adopt(): Dog → Animal.adopt(): Animal ✅");
console.log("💡 CONTRAVARIANT (flip):   AnimalHandler → DogHandler ✅ (param types)");
console.log("💡 INVARIANT  (neither):   Box<Dog> ↔ Box<Animal> ❌ (mutable generic)");
console.log("💡 COVARIANT  (readonly):  ReadBox<Dog> → ReadBox<Animal> ✅ (read-only generic)");

// --- EXERCISE ---
// Try these on your own:
// 1. Create a `Comparator<T> = (a: T, b: T) => number` type. Show that a
//    `Comparator<Animal>` is assignable to `Comparator<Dog>` but NOT vice versa.
//    Explain WHY in a comment.
// 2. Create a `Repository<T>` with `findById(id: number): T` (covariant in T)
//    and `save(entity: T): void` (contravariant in T). Show that a
//    `Repository<Dog>` cannot be assigned to `Repository<Animal>` because of
//    the `save` method — even though the `findById` direction would be fine.
// 3. Add `in` and `out` variance annotations (TypeScript 4.7+) to a generic
//    interface and show how TypeScript enforces them.

/**
 * RUN COMMAND:
 * npx tsx oops/advanced-oop/04-variance-in-oop.ts
 */
