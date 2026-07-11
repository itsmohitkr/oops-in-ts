export {};

/**
 * THE THEORY:
 * Template Method is a behavioral pattern that defines the SKELETON of an algorithm
 * in an abstract base class, deferring some steps to subclasses. Subclasses can
 * override specific steps of the algorithm without changing its overall structure.
 *
 * THE PROBLEM:
 * A data export pipeline always follows the same steps: validate → serialize → compress
 * → write. But the serialization format changes (CSV, JSON, XML). If each exporter
 * reimplements the full pipeline, you get duplicated orchestration code, and the
 * pipeline order can drift between implementations. One team might skip validation
 * in their JSON exporter. Another might compress before serializing. Chaos ensues.
 *
 * THE SOLUTION:
 * Put the pipeline orchestration in an abstract base class — in a FINAL template method.
 * Declare the steps that vary as abstract methods. Subclasses MUST implement those steps,
 * but they CANNOT change the sequence the base class enforces. The base class calls YOU —
 * this is the Hollywood Principle.
 *
 * REAL WORLD ANALOGY:
 * A franchise restaurant (McDonald's, Subway) has a fixed process: greet customer →
 * take order → prepare food → pack → payment → thank customer. Individual franchise
 * locations can customize HOW they prepare the food (what's on the menu), but
 * they CANNOT rearrange the steps — you can't take payment before taking the order.
 *
 * THE HOLLYWOOD PRINCIPLE:
 * "Don't call us, we'll call you."
 * The base class framework calls the subclass methods at the right time.
 * The subclass doesn't control WHEN it runs — only WHAT it does when called.
 * This is the inversion of control that gives the template method its power.
 *
 * KEY DIFFERENCE FROM STRATEGY:
 * - Template Method: uses INHERITANCE. The algorithm structure is fixed in the base
 *   class. Variation comes from overriding abstract steps. Decided at compile time.
 * - Strategy: uses COMPOSITION. The entire algorithm is swappable. The context holds
 *   a reference to a strategy object. Decided at runtime.
 * Rule of thumb: Template Method = "vary part of an algorithm via subclassing"
 *                Strategy = "vary the whole algorithm via object injection"
 *
 * INTERVIEW ANGLE:
 * "Template Method enforces a workflow while allowing variation in the steps —
 * the Hollywood Principle: don't call us, we'll call you. It's best when
 * the high-level algorithm is stable but individual steps need specialization.
 * The downside: it requires subclassing, which creates tight coupling to the
 * base class. Strategy is more flexible if the algorithm itself needs to change."
 */

// --- SHARED TYPES ---

type ExportResult = {
  format: string;
  recordCount: number;
  outputSize: string; // simulated compressed size
  success: boolean;
  message: string;
};

// ============================================================
// THE ABSTRACT BASE CLASS — DataExporter
// Contains the template method `export()` which defines the fixed pipeline.
// Abstract methods are the "slots" that subclasses fill in.
// ============================================================

abstract class DataExporter {
  // THE TEMPLATE METHOD — the algorithm skeleton.
  // It is NOT abstract — subclasses must NOT override this method.
  // In some languages (Java), you'd mark this `final`. TypeScript doesn't have
  // `final` on methods, but the convention is to document it clearly and not override.
  public export(data: Record<string, unknown>[]): ExportResult {
    console.log(`\n🚀 [${this.getFormat()}] Starting export pipeline...`);

    // STEP 1: Validate — subclass defines validation rules
    console.log("  [1/4] Validating data...");
    const isValid = this.validate(data);
    if (!isValid) {
      console.log("  ❌ Validation failed — aborting export");
      return {
        format: this.getFormat(),
        recordCount: 0,
        outputSize: "0 KB",
        success: false,
        message: "Export aborted: validation failed",
      };
    }
    console.log(`  ✅ Validation passed — ${data.length} records approved`);

    // STEP 2: Serialize — the key variation point (CSV vs JSON vs XML)
    console.log("  [2/4] Serializing data...");
    const serialized = this.serialize(data);
    console.log(`  ✅ Serialized to ${this.getFormat()} (${serialized.length} bytes raw)`);

    // STEP 3: Compress — hook method with a default implementation
    // Subclasses CAN override this but don't HAVE to.
    console.log("  [3/4] Compressing...");
    const compressed = this.compress(serialized);
    const compressionRatio = ((1 - compressed.length / serialized.length) * 100).toFixed(1);
    console.log(`  ✅ Compressed: ${compressed.length} bytes (${compressionRatio}% reduction)`);

    // STEP 4: Write — subclass decides where to write (disk, S3, stdout)
    console.log("  [4/4] Writing output...");
    const outputPath = this.write(compressed);
    console.log(`  ✅ Written to: ${outputPath}`);

    // Hook: optional post-export callback — subclasses override only if they need it
    this.onExportComplete(data.length, outputPath);

    return {
      format: this.getFormat(),
      recordCount: data.length,
      outputSize: `${(compressed.length / 1024).toFixed(2)} KB`,
      success: true,
      message: `Successfully exported ${data.length} records to ${outputPath}`,
    };
  }

  // -------------------------------------------------------
  // ABSTRACT METHODS — subclasses MUST implement these.
  // These are the steps that vary between export formats.
  // -------------------------------------------------------

  // Returns the format name (used for logging and result metadata)
  protected abstract getFormat(): string;

  // Validates the input data — each format may have different requirements
  protected abstract validate(data: Record<string, unknown>[]): boolean;

  // Converts data array to a string in the subclass's format
  protected abstract serialize(data: Record<string, unknown>[]): string;

  // Writes the processed string to a destination and returns the path/location
  protected abstract write(data: string): string;

  // -------------------------------------------------------
  // HOOK METHODS — have default implementations.
  // Subclasses CAN override but don't HAVE to.
  // Hooks let subclasses opt into optional steps without forcing all to implement them.
  // -------------------------------------------------------

  // Default compression: a simple simulation (real code would use zlib/gzip)
  protected compress(data: string): string {
    // Simulate compression: keep every other character as a stand-in for gzip
    // In production: `import { gzipSync } from 'zlib'; return gzipSync(data).toString('base64');`
    return data.replace(/\s+/g, " ").trim(); // minimal whitespace compression
  }

  // Optional lifecycle hook — subclasses override if they want post-export behavior
  protected onExportComplete(recordCount: number, outputPath: string): void {
    // Default: do nothing. Subclasses override to add notifications, metrics, etc.
  }
}

// ============================================================
// CONCRETE EXPORTERS
// Each implements the abstract steps but inherits the pipeline order.
// The CSV exporter CANNOT accidentally skip validation or compress before serializing.
// ============================================================

class CSVExporter extends DataExporter {
  protected getFormat(): string {
    return "CSV";
  }

  protected validate(data: Record<string, unknown>[]): boolean {
    // CSV-specific rule: all records must have the same keys (consistent schema)
    if (data.length === 0) return false;
    const keys = Object.keys(data[0]).sort().join(",");
    const allConsistent = data.every((row) => Object.keys(row).sort().join(",") === keys);
    if (!allConsistent) console.log("  ⚠️  CSV validation: inconsistent schema detected");
    return allConsistent;
  }

  protected serialize(data: Record<string, unknown>[]): string {
    const headers = Object.keys(data[0]).join(",");
    const rows = data.map((row) =>
      Object.values(row).map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")
    );
    return [headers, ...rows].join("\n");
  }

  protected write(data: string): string {
    // Simulate writing to disk — in reality: fs.writeFileSync(path, data)
    return `/exports/output_${Date.now()}.csv`;
  }

  // Override the hook to send a notification after CSV export
  protected onExportComplete(recordCount: number, outputPath: string): void {
    console.log(`  📧 [CSV Hook] Sending export notification: ${recordCount} records at ${outputPath}`);
  }
}

class JSONExporter extends DataExporter {
  private readonly pretty: boolean;

  constructor(pretty: boolean = false) {
    super();
    this.pretty = pretty;
  }

  protected getFormat(): string {
    return "JSON";
  }

  protected validate(data: Record<string, unknown>[]): boolean {
    // JSON-specific rule: reject if any value is undefined (unserializable)
    const hasUndefined = data.some((row) =>
      Object.values(row).some((v) => v === undefined)
    );
    if (hasUndefined) console.log("  ⚠️  JSON validation: undefined values found — would be lost in JSON");
    return !hasUndefined;
  }

  protected serialize(data: Record<string, unknown>[]): string {
    return this.pretty
      ? JSON.stringify(data, null, 2)
      : JSON.stringify(data);
  }

  protected write(data: string): string {
    return `/exports/output_${Date.now()}.json`;
  }

  // JSON exporter uses a better compression strategy — override the hook
  protected compress(data: string): string {
    // JSON-specific optimization: minify by removing whitespace
    try {
      return JSON.stringify(JSON.parse(data)); // parse then re-stringify = minified
    } catch {
      return super.compress(data); // fall back to base behavior
    }
  }
}

class XMLExporter extends DataExporter {
  private readonly rootElement: string;

  constructor(rootElement: string = "records") {
    super();
    this.rootElement = rootElement;
  }

  protected getFormat(): string {
    return "XML";
  }

  protected validate(data: Record<string, unknown>[]): boolean {
    // XML-specific rule: keys must be valid XML element names (no spaces or numbers at start)
    const xmlTagRegex = /^[a-zA-Z_][a-zA-Z0-9_-]*$/;
    if (data.length === 0) return false;
    const invalidKeys = Object.keys(data[0]).filter((k) => !xmlTagRegex.test(k));
    if (invalidKeys.length > 0) {
      console.log(`  ⚠️  XML validation: invalid element names: ${invalidKeys.join(", ")}`);
    }
    return invalidKeys.length === 0;
  }

  protected serialize(data: Record<string, unknown>[]): string {
    const rows = data.map((row) => {
      const fields = Object.entries(row)
        .map(([k, v]) => `    <${k}>${String(v)}</${k}>`)
        .join("\n");
      return `  <record>\n${fields}\n  </record>`;
    });
    return `<?xml version="1.0" encoding="UTF-8"?>\n<${this.rootElement}>\n${rows.join("\n")}\n</${this.rootElement}>`;
  }

  protected write(data: string): string {
    return `/exports/output_${Date.now()}.xml`;
  }
}

// --- TESTING ---

const sampleData: Record<string, unknown>[] = [
  { id: 1, name: "Alice Kumar", email: "alice@example.com", revenue: 48500 },
  { id: 2, name: "Bob Chen",   email: "bob@example.com",   revenue: 62000 },
  { id: 3, name: "Carol Singh", email: "carol@example.com", revenue: 35900 },
];

console.log("=== Template Method Pattern: Data Export Pipeline ===");

// CSV Export
const csvExporter = new CSVExporter();
const csvResult = csvExporter.export(sampleData);
console.log("\n  CSV Export Result:");
console.log("  ✅ Success:", csvResult.success, "| Records:", csvResult.recordCount, "| Size:", csvResult.outputSize);

// JSON Export (pretty-printed)
const jsonExporter = new JSONExporter(true);
const jsonResult = jsonExporter.export(sampleData);
console.log("\n  JSON Export Result:");
console.log("  ✅ Success:", jsonResult.success, "| Records:", jsonResult.recordCount, "| Size:", jsonResult.outputSize);

// XML Export
const xmlExporter = new XMLExporter("salesData");
const xmlResult = xmlExporter.export(sampleData);
console.log("\n  XML Export Result:");
console.log("  ✅ Success:", xmlResult.success, "| Records:", xmlResult.recordCount, "| Size:", xmlResult.outputSize);

// Validation failure test — mixed schema should fail CSV validation
console.log("\n--- Validation failure test (CSV with mixed schema) ---");
const badData: Record<string, unknown>[] = [
  { id: 1, name: "Alice" },
  { id: 2, name: "Bob", extraField: "unexpected" }, // inconsistent schema
];
const badResult = csvExporter.export(badData);
console.log("  ❌ Expected failure:", !badResult.success ? "✅ Correctly rejected" : "❌ Should have failed");

// Notice: all three exporters use the SAME pipeline steps in the SAME order.
// The template method guarantees this — you cannot reorder or skip steps.
console.log("\n📦 Template Method guarantees: validate → serialize → compress → write");
console.log("  No exporter can skip or reorder these steps — the base class enforces the contract");

// --- EXERCISE ---
// 1. Add a `ParquetExporter` that extends DataExporter. For validate(), check that
//    all values are either strings or numbers (Parquet doesn't support booleans in
//    our simplified model). Serialize by pretending to write binary: return a base64
//    string of the JSON (use Buffer.from(json).toString('base64')).
//
// 2. Override `compress()` in XMLExporter to strip XML comments and extra whitespace.
//    Measure the size difference before and after compression in your test output.
//
// 3. Add an `encryptBeforeWrite(data: string): string` hook method that defaults to
//    a no-op but can be overridden to simulate AES encryption (just reverse the string
//    as a stand-in). The template method should call encrypt() between compress() and write().

/**
 * RUN COMMAND: npx tsx oops/design-patterns/behavioral/04-template-method.ts
 */
