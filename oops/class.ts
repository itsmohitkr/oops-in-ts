export {};

/**
 * LESSON 00: Classes and Objects — The Building Block of OOP
 *
 * --- THE THEORY ---
 * A class is a blueprint — it describes what an object will look like and
 * what it can do. An object is a real, living instance created FROM that
 * blueprint. You write the class once; you can create unlimited objects from it.
 * Each object gets its own copy of the instance data but shares the blueprint.
 *
 * --- THE PROBLEM ---
 * Without classes, related data and behavior are scattered. A book might be
 * represented as three separate variables: bookTitle, bookAuthor, bookPages.
 * Managing 100 books means 300 loose variables with no grouping or structure.
 * There is no way to bundle data with the functions that work on it.
 *
 * --- THE SOLUTION ---
 * A class bundles related data (properties) and behavior (methods) into one
 * named, reusable unit. Every book is now a `Book` object — self-contained,
 * consistent, and easy to work with at any scale.
 *
 * --- REAL WORLD ANALOGY ---
 * A class is an architectural blueprint. The blueprint describes rooms, doors,
 * and windows — but it IS NOT a house. Every time a builder uses it, a new,
 * independent house (object) is constructed. Painting one house doesn't affect
 * the others — they share the blueprint, not the walls.
 *
 * --- INTERVIEW ANGLE ---
 * "What is the difference between a class and an object?"
 * → A class is the definition (blueprint); an object is a runtime instance
 *   created from it. In TypeScript, classes compile to constructor functions
 *   and prototype chains in JavaScript — there is no class at runtime, only objects.
 */

// --- CLASS DEFINITION ---
// The blueprint. No book exists yet — this is just the design.

class Book {
  // TypeScript parameter property shorthand:
  // writing `public` (or private/protected) in the constructor parameter
  // BOTH declares the property AND assigns it in one step.
  // Without shorthand you'd write: public title: string; then this.title = title;
  constructor(
    public title: string,
    public author: string,
    public pages: number,
    private _isAvailable: boolean = true  // private: only Book methods control this
  ) {}

  // --- METHODS ---
  // Methods are functions that live inside the class.
  // `this` refers to the specific INSTANCE that called the method —
  // not the class blueprint, not some other book, THIS one.

  getSummary(): string {
    return `"${this.title}" by ${this.author} (${this.pages} pages)`;
  }

  checkOut(): void {
    if (this._isAvailable) {
      this._isAvailable = false;
      console.log(`📦 "${this.title}" has been checked out.`);
    } else {
      console.log(`❌ "${this.title}" is already checked out.`);
    }
  }

  returnBook(): void {
    this._isAvailable = true;
    console.log(`✅ "${this.title}" has been returned.`);
  }

  get isAvailable(): boolean {
    return this._isAvailable;
  }
}

// --- A SECOND CLASS ---
// Classes can contain and work with OTHER class instances as properties.

class Library {
  private _books: Book[] = [];

  constructor(public name: string) {}

  addBook(book: Book): void {
    this._books.push(book);
    console.log(`💡 Added "${book.title}" to ${this.name}.`);
  }

  listBooks(): void {
    console.log(`\n📚 ${this.name} — ${this._books.length} book(s):`);
    this._books.forEach((book, i) => {
      const status = book.isAvailable ? "✅ Available" : "❌ Checked out";
      console.log(`  ${i + 1}. ${book.getSummary()} — ${status}`);
    });
  }

  findByAuthor(author: string): Book[] {
    return this._books.filter(b => b.author === author);
  }
}

// --- TESTING ---
// Key proof: three Book objects share the SAME blueprint but have INDEPENDENT state.
// Checking out book1 has zero effect on book2 or book3.

const book1 = new Book("Clean Code", "Robert C. Martin", 431);
const book2 = new Book("The Pragmatic Programmer", "David Thomas", 352);
const book3 = new Book("You Don't Know JS", "Kyle Simpson", 278);

const library = new Library("City Central Library");
library.addBook(book1);
library.addBook(book2);
library.addBook(book3);

library.listBooks();

console.log("\n--- Demonstrating independent state ---");
book1.checkOut();           // only affects book1
book1.checkOut();           // blocked — already checked out
library.listBooks();        // book2 and book3 unaffected

book1.returnBook();
console.log(`\n✅ book1 available again: ${book1.isAvailable}`);

const kyleBooks = library.findByAuthor("Kyle Simpson");
console.log(`💡 Books by Kyle Simpson: ${kyleBooks.length}`);

// --- EXERCISE ---
// Try these on your own:
// 1. Add a `genre: string` property to Book and update getSummary() to include it.
// 2. Add a `searchByTitle(query: string): Book[]` method to Library that finds
//    all books whose title contains the query (case-insensitive).
// 3. Add a `totalPages(): number` method to Library that sums all book pages,
//    then display it at the bottom of listBooks().

/**
 * RUN COMMAND:
 * npx tsx oops/class.ts
 */
