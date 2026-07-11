export {};

/**
 * THE THEORY:
 * Builder is a creational pattern that constructs complex objects step by step.
 * It separates the CONSTRUCTION of an object from its REPRESENTATION, using a
 * fluent API (method chaining) that returns `this` from each step.
 *
 * THE PROBLEM — TELESCOPING CONSTRUCTOR ANTI-PATTERN:
 * When an object has many optional parameters, constructors become unwieldy.
 * You end up with multiple overloads or a single monster constructor where
 * positional arguments are easy to confuse:
 *
 *   new Email("alice@x.com", "bob@x.com", "Hello", "Body text", null, null, "HIGH", true)
 *   // Which arg is which? What does the 7th boolean do? This is a trap.
 *
 * THE SOLUTION:
 * Use a Builder with named methods. Each method sets ONE property and returns `this`
 * (enabling chaining). Call `build()` at the end to get the finished object.
 * This gives you named, self-documenting construction and prevents half-built objects
 * from escaping — the object is only created when `build()` is called.
 *
 * REAL WORLD ANALOGY:
 * Ordering at Subway. You don't shout "Give me a 12-inch Italian herb, turkey, swiss,
 * lettuce, tomato, no onion, light mayo, toasted." You build it step-by-step down the
 * line: choose bread → choose protein → choose cheese → choose veggies → choose sauce.
 * Each step is clear. The sandwich is only "complete" when you reach the register.
 *
 * INTERVIEW ANGLE:
 * "Builder shines when an object has many optional parameters or requires complex
 * initialization steps — it makes the construction process readable and prevents
 * invalid states. The fluent interface (`builder.setX().setY().build()`) is the
 * hallmark of this pattern."
 */

// ============================================================
// ANTI-PATTERN FIRST: Telescoping Constructor
// ============================================================

// DON'T DO THIS — shown here purely for contrast
class EmailBad {
  constructor(
    private to: string,
    private from: string,
    private subject: string,
    private body: string,
    private cc?: string,         // optional — now things get confusing
    private bcc?: string,        // optional — pass `undefined` to skip? Or null?
    private priority?: string,   // optional — what are the valid values?
    private isHtml?: boolean     // optional — positional args are error-prone
  ) {}
}

// Caller can't tell what each argument means without hovering or reading the source
// new EmailBad("alice@x.com", "noreply@x.com", "Hi", "Hello!", undefined, undefined, "HIGH", true);
// ^^^ This is a maintenance nightmare. Don't do this.

// ============================================================
// BUILDER PATTERN: EmailBuilder
// ============================================================

// The final product. Using `readonly` ensures once built, it's immutable.
type Email = {
  readonly to: string;
  readonly from: string;
  readonly subject: string;
  readonly body: string;
  readonly cc: string[];
  readonly bcc: string[];
  readonly attachments: string[];
  readonly priority: "LOW" | "NORMAL" | "HIGH";
  readonly isHtml: boolean;
};

class EmailBuilder {
  // Private internal state — accumulates as you call builder methods
  private email: Partial<Email> = {
    cc: [],
    bcc: [],
    attachments: [],
    priority: "NORMAL",
    isHtml: false,
  };

  // Each method returns `this` — this is what enables method chaining.
  // Without `return this`, you'd have to call each method on a separate line
  // and reassign the result, which breaks the fluent API.

  to(address: string): this {
    this.email.to = address;
    return this;
  }

  from(address: string): this {
    this.email.from = address;
    return this;
  }

  subject(text: string): this {
    this.email.subject = text;
    return this;
  }

  body(content: string): this {
    this.email.body = content;
    return this;
  }

  addCC(address: string): this {
    this.email.cc!.push(address);
    return this;
  }

  addBCC(address: string): this {
    this.email.bcc!.push(address);
    return this;
  }

  addAttachment(filePath: string): this {
    this.email.attachments!.push(filePath);
    return this;
  }

  setPriority(level: "LOW" | "NORMAL" | "HIGH"): this {
    this.email.priority = level;
    return this;
  }

  asHtml(): this {
    this.email.isHtml = true;
    return this;
  }

  // build() validates required fields and returns an immutable, complete object.
  // This is the ONLY exit point — guarantees no half-built Email objects escape.
  build(): Email {
    if (!this.email.to) throw new Error("EmailBuilder: 'to' address is required");
    if (!this.email.from) throw new Error("EmailBuilder: 'from' address is required");
    if (!this.email.subject) throw new Error("EmailBuilder: 'subject' is required");
    if (!this.email.body) throw new Error("EmailBuilder: 'body' is required");

    return { ...(this.email as Email) };
  }
}

// ============================================================
// BUILDER PATTERN: QueryBuilder (SQL string generator)
// ============================================================

class QueryBuilder {
  private selectedColumns: string[] = ["*"];
  private tableName: string = "";
  private conditions: string[] = [];
  private orderByClause: string = "";
  private limitValue: number | null = null;

  select(...columns: string[]): this {
    this.selectedColumns = columns;
    return this;
  }

  from(table: string): this {
    this.tableName = table;
    return this;
  }

  where(condition: string): this {
    // Support multiple where() calls — they chain with AND
    this.conditions.push(condition);
    return this;
  }

  orderBy(column: string, direction: "ASC" | "DESC" = "ASC"): this {
    this.orderByClause = `ORDER BY ${column} ${direction}`;
    return this;
  }

  limit(count: number): this {
    this.limitValue = count;
    return this;
  }

  // Assembles the SQL string from the accumulated state
  build(): string {
    if (!this.tableName) throw new Error("QueryBuilder: 'from' table is required");

    const parts: string[] = [
      `SELECT ${this.selectedColumns.join(", ")}`,
      `FROM ${this.tableName}`,
    ];

    if (this.conditions.length > 0) {
      parts.push(`WHERE ${this.conditions.join(" AND ")}`);
    }

    if (this.orderByClause) {
      parts.push(this.orderByClause);
    }

    if (this.limitValue !== null) {
      parts.push(`LIMIT ${this.limitValue}`);
    }

    return parts.join(" ");
  }
}

// --- TESTING ---

console.log("=== Builder Pattern Demo ===\n");

// EmailBuilder — see how readable this is compared to the telescoping constructor
console.log("--- EmailBuilder ---");
const welcomeEmail = new EmailBuilder()
  .to("alice@example.com")
  .from("noreply@myapp.com")
  .subject("Welcome to MyApp!")
  .body("<h1>Hello Alice!</h1><p>We're glad you're here.</p>")
  .addCC("support@myapp.com")
  .addAttachment("/files/getting-started.pdf")
  .setPriority("HIGH")
  .asHtml()
  .build();

console.log("✅ Email built successfully:");
console.log("  To:", welcomeEmail.to);
console.log("  Subject:", welcomeEmail.subject);
console.log("  Priority:", welcomeEmail.priority);
console.log("  Attachments:", welcomeEmail.attachments);
console.log("  Is HTML:", welcomeEmail.isHtml);

// Testing required field validation
console.log("\n--- Validation Test ---");
try {
  new EmailBuilder().to("alice@example.com").build(); // missing required fields
} catch (err) {
  console.log("✅ Validation caught:", (err as Error).message);
}

// QueryBuilder — fluent SQL construction
console.log("\n--- QueryBuilder ---");
const query1 = new QueryBuilder()
  .select("id", "name", "email")
  .from("users")
  .where("status = 'active'")
  .where("age > 18")
  .orderBy("created_at", "DESC")
  .limit(10)
  .build();

console.log("✅ Query 1:", query1);

const query2 = new QueryBuilder()
  .from("products")
  .where("price < 100")
  .orderBy("price", "ASC")
  .build();

console.log("✅ Query 2:", query2);

// A builder with NO optional configuration — just required fields
const minimalQuery = new QueryBuilder().from("sessions").build();
console.log("✅ Minimal Query:", minimalQuery);

console.log("\n📦 Builder pattern summary:");
console.log("  - Construction is readable: each method name documents what it sets");
console.log("  - Validation runs at build() time — not scattered across setters");
console.log("  - The Product is immutable once created (Partial<Email> becomes Email)");

// --- EXERCISE ---
// 1. Add a `reset(): this` method to EmailBuilder that clears all fields back to defaults,
//    so the same builder instance can be reused to build multiple emails.
//
// 2. Add a `JOIN(table: string, on: string): this` method to QueryBuilder.
//    It should support multiple joins and insert them between FROM and WHERE.
//
// 3. Build a `HttpRequestBuilder` with methods: `get/post/put/delete(url)`, `addHeader(key, val)`,
//    `setBody(data)`, `setTimeout(ms)`, `build()` → returns a fetch-compatible config object.

/**
 * RUN COMMAND: npx tsx oops/design-patterns/creational/04-builder.ts
 */
