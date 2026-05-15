export {};
/**
 * LESSON 02: Method Overriding & The 'override' Keyword
 * 
 * Concept: Sometimes a child class needs to change how a parent method works.
 * This is called "Overriding".
 * 
 * Keyword: 
 * 'override': (TypeScript 4.3+) Explicitly tells the compiler you intend 
 * to override a parent method. This prevents typos!
 */

class Animal {
    makeSound() {
        console.log("The animal makes a generic sound.");
    }
}

class Dog extends Animal {
    // Using 'override' ensures that if the parent method name changes, 
    // TypeScript will warn us.
    override makeSound() {
        console.log("🐶 Dog says: Bark! Bark!");
    }
}

class Cat extends Animal {
    override makeSound() {
        console.log("🐈 Cat says: Meow!");
    }
}

class SilentSnake extends Animal {
    // We can also choose NOT to override, and it will use the parent method.
}

// --- TESTING ---
console.log("Running: 02-overriding.ts");

const myDog = new Dog();
const myCat = new Cat();
const mySnake = new SilentSnake();

myDog.makeSound();   // Overridden
myCat.makeSound();   // Overridden
mySnake.makeSound(); // Uses Parent logic

/**
 * RUN COMMAND:
 * npx tsx oops/inheritance/02-overriding.ts
 */
