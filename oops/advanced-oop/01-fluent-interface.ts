export {};

/**
 * LESSON 52: Fluent Interface — Method Chaining via `return this`
 *
 * --- THE THEORY ---
 * A fluent interface is an OOP design where every method returns `this` (the current
 * instance) instead of `void`. This enables method chaining — calling multiple
 * methods in a single expression, reading almost like English sentences. The class
 * controls WHAT operations are valid. The caller combines them in any order without
 * needing intermediate variables.
 *
 * --- THE PROBLEM ---
 * Without chaining, configuring a complex object requires many lines and a local
 * variable that appears in every statement:
 *   const q = new QueryBuilder();
 *   q.from("users");
 *   q.where("age > 18");
 *   q.orderBy("name");
 *   q.limit(10);
 *   const sql = q.build();
 * Six lines, one temporary variable used only to accumulate config. This is verbose
 * and forces the reader to track the variable across many statements.
 *
 * --- THE SOLUTION ---
 * Return `this` from every mutation method. The caller chains calls:
 *   const sql = new QueryBuilder()
 *     .from("users")
 *     .where("age > 18")
 *     .orderBy("name")
 *     .limit(10)
 *     .build();
 * One expression. No intermediate variables. Reads top-to-bottom like SQL itself.
 *
 * --- REAL WORLD ANALOGY ---
 * A barista taking your order: "Medium, oat milk, two shots, no sugar, iced."
 * Each modifier stacks on top of the same cup. You don't hand the cup back and
 * forth — the barista holds it and applies each instruction in sequence. The final
 * `build()` / `execute()` is "here's your drink."
 *
 * --- INTERVIEW ANGLE ---
 * "What does returning `this` from a method enable?"
 * → Method chaining / fluent interface. Each method configures the object and
 *   hands it back, so the next method call continues on the same instance.
 * "Where do you see this in real TypeScript/JS code?"
 * → Knex.js and Prisma query builders, Jest expect().toBe().not(), RxJS operator
 *   chains, Yup/Zod schema builders, DOM classList.add().toggle().remove().
 */

// --- EXAMPLE 1: SQL Query Builder ---
// A minimal but realistic query builder demonstrating how fluent design maps
// directly to how developers think about SQL.

class QueryBuilder {
    private _table: string = "";
    private _conditions: string[] = [];
    private _columns: string[] = ["*"];
    private _orderColumn: string = "";
    private _orderDir: "ASC" | "DESC" = "ASC";
    private _limitVal: number | null = null;
    private _offsetVal: number | null = null;

    from(table: string): this {
        this._table = table;
        return this;
    }

    select(...columns: string[]): this {
        this._columns = columns;
        return this;
    }

    where(condition: string): this {
        this._conditions.push(condition);
        return this;
    }

    orderBy(column: string, direction: "ASC" | "DESC" = "ASC"): this {
        this._orderColumn = column;
        this._orderDir = direction;
        return this;
    }

    limit(n: number): this {
        this._limitVal = n;
        return this;
    }

    offset(n: number): this {
        this._offsetVal = n;
        return this;
    }

    build(): string {
        if (!this._table) throw new Error("Table name is required. Call .from() first.");
        const parts: string[] = [
            `SELECT ${this._columns.join(", ")}`,
            `FROM ${this._table}`,
        ];
        if (this._conditions.length) parts.push(`WHERE ${this._conditions.join(" AND ")}`);
        if (this._orderColumn)       parts.push(`ORDER BY ${this._orderColumn} ${this._orderDir}`);
        if (this._limitVal !== null)  parts.push(`LIMIT ${this._limitVal}`);
        if (this._offsetVal !== null) parts.push(`OFFSET ${this._offsetVal}`);
        return parts.join(" ");
    }
}

// --- EXAMPLE 2: Email Builder ---
// Fluent interface applied to composing an email object. Each method adds one field.

class EmailBuilder {
    private _to: string[] = [];
    private _cc: string[] = [];
    private _subject: string = "";
    private _body: string = "";
    private _html: boolean = false;

    to(...recipients: string[]): this {
        this._to.push(...recipients);
        return this;
    }

    cc(...recipients: string[]): this {
        this._cc.push(...recipients);
        return this;
    }

    subject(subject: string): this {
        this._subject = subject;
        return this;
    }

    body(text: string): this {
        this._body = text;
        return this;
    }

    asHtml(): this {
        this._html = true;
        return this;
    }

    build(): { to: string[]; cc: string[]; subject: string; body: string; html: boolean } {
        if (!this._to.length) throw new Error("At least one recipient is required.");
        if (!this._subject)   throw new Error("Subject cannot be empty.");
        return {
            to: this._to,
            cc: this._cc,
            subject: this._subject,
            body: this._body,
            html: this._html,
        };
    }
}

// --- EXAMPLE 3: Validation Chain ---
// Fluent interface for building composable validation rules on a value.
// Each rule check returns `this` so rules stack. `.validate()` runs them all.

class Validator<T> {
    private _rules: Array<{ check: (v: T) => boolean; message: string }> = [];
    private _value: T;
    private _label: string;

    constructor(value: T, label: string = "value") {
        this._value = value;
        this._label = label;
    }

    satisfies(check: (v: T) => boolean, message: string): this {
        this._rules.push({ check, message });
        return this;
    }

    validate(): { valid: boolean; errors: string[] } {
        const errors = this._rules
            .filter(r => !r.check(this._value))
            .map(r => `${this._label}: ${r.message}`);
        return { valid: errors.length === 0, errors };
    }
}

// Convenience factory — cleaner call site
function validate<T>(value: T, label?: string): Validator<T> {
    return new Validator(value, label);
}

// --- EXAMPLE 4: HTTP Request Builder ---
// Mimics how Axios / fetch wrappers are often designed.

class HttpRequest {
    private _method: string = "GET";
    private _url: string = "";
    private _headers: Record<string, string> = {};
    private _body: unknown = null;
    private _timeout: number = 5000;

    get(url: string): this { this._method = "GET";  this._url = url; return this; }
    post(url: string): this { this._method = "POST"; this._url = url; return this; }
    put(url: string): this  { this._method = "PUT";  this._url = url; return this; }

    header(key: string, value: string): this {
        this._headers[key] = value;
        return this;
    }

    withAuth(token: string): this {
        return this.header("Authorization", `Bearer ${token}`);
    }

    send(body: unknown): this {
        this._body = body;
        return this.header("Content-Type", "application/json");
    }

    timeout(ms: number): this {
        this._timeout = ms;
        return this;
    }

    // In a real implementation this would call fetch() — simplified here
    describe(): string {
        return [
            `${this._method} ${this._url}`,
            `Headers: ${JSON.stringify(this._headers)}`,
            `Timeout: ${this._timeout}ms`,
            this._body ? `Body: ${JSON.stringify(this._body)}` : "",
        ].filter(Boolean).join("\n  ");
    }
}

// --- TESTING ---

console.log("=== Query Builder (fluent SQL) ===\n");

const query1 = new QueryBuilder()
    .from("users")
    .select("id", "name", "email")
    .where("age > 18")
    .where("active = true")
    .orderBy("name")
    .limit(10)
    .offset(20)
    .build();

console.log(`✅ ${query1}`);

const query2 = new QueryBuilder()
    .from("orders")
    .where("status = 'pending'")
    .orderBy("created_at", "DESC")
    .limit(5)
    .build();

console.log(`✅ ${query2}`);

console.log("\n=== Email Builder ===\n");

const email = new EmailBuilder()
    .to("priya@example.com", "arjun@example.com")
    .cc("manager@example.com")
    .subject("Q1 Report is Ready")
    .body("<h1>Please review the attached report.</h1>")
    .asHtml()
    .build();

console.log(`✅ Email to: ${email.to.join(", ")}`);
console.log(`   Subject: ${email.subject}`);
console.log(`   HTML: ${email.html}`);

console.log("\n=== Validation Chain ===\n");

const passwordResult = validate("abc123", "password")
    .satisfies(v => v.length >= 8, "must be at least 8 characters")
    .satisfies(v => /[A-Z]/.test(v), "must contain an uppercase letter")
    .satisfies(v => /\d/.test(v), "must contain a digit")
    .validate();

console.log(`✅ valid: ${passwordResult.valid}`);
if (!passwordResult.valid) {
    passwordResult.errors.forEach(e => console.log(`   ❌ ${e}`));
}

const ageResult = validate(25, "age")
    .satisfies(v => v >= 18, "must be at least 18")
    .satisfies(v => v <= 120, "must be realistic")
    .validate();

console.log(`✅ Age 25 valid: ${ageResult.valid}`);

console.log("\n=== HTTP Request Builder ===\n");

const request = new HttpRequest()
    .post("https://api.example.com/users")
    .withAuth("eyJhbGciOiJIUzI1NiJ9...")
    .send({ name: "Mohit", email: "mohit@example.com" })
    .timeout(3000);

console.log(`✅ Request:\n  ${request.describe()}`);

// --- EXERCISE ---
// Try these on your own:
// 1. Add a `.join(table, condition)` method to QueryBuilder that appends
//    `JOIN table ON condition` to the generated SQL. Support multiple joins.
// 2. Add a `.notEmpty()` and `.minLength(n)` shortcut to Validator<string>
//    by extending Validator with a StringValidator subclass.
// 3. Add a `.retry(times)` method to HttpRequest. Show how method chaining
//    makes the configuration feel declarative:
//    new HttpRequest().get(url).withAuth(token).timeout(1000).retry(3)

/**
 * RUN COMMAND:
 * npx tsx oops/advanced-oop/01-fluent-interface.ts
 */
