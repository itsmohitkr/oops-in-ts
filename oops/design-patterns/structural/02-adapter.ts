export {};

/**
 * THE THEORY:
 * The Adapter pattern converts the interface of one class into another interface
 * that clients expect. It allows classes with incompatible interfaces to work together
 * WITHOUT modifying either the client or the adaptee (the class being adapted).
 *
 * THE PROBLEM:
 * You have a `ReportViewer` that expects JSON data (a new standard your team adopted).
 * You have a `XMLReportProvider` from a legacy system (or a third-party library)
 * that returns XML strings. You can't change the legacy class (you don't own it),
 * and you shouldn't change `ReportViewer` to handle both formats — that violates
 * the Single Responsibility Principle.
 *
 * THE SOLUTION:
 * Write an `XMLToJsonAdapter` that wraps the legacy provider, calls its XML method,
 * parses/transforms the result, and returns the JSON the client expects.
 * The client never knows the legacy system exists.
 *
 * REAL WORLD ANALOGY:
 * A power adapter lets a US laptop (expects 120V, Type-A plug) work in a UK outlet
 * (provides 230V, Type-G plug). The laptop doesn't change. The wall socket doesn't
 * change. The adapter bridges the gap between two incompatible standards.
 *
 * TWO FORMS OF ADAPTER:
 * 1. Object Adapter (shown here): uses COMPOSITION — wraps the adaptee in a field.
 *    Preferred in TypeScript/JavaScript. More flexible; doesn't lock you into
 *    a specific concrete adaptee class.
 *
 * 2. Class Adapter: uses INHERITANCE — extends the adaptee AND implements the
 *    target interface. Only possible in languages with multiple inheritance (not TS).
 *    In TypeScript, you can approximate it with `extends AdapteeClass implements ITarget`.
 *
 * INTERVIEW ANGLE:
 * "Use the Adapter when you have existing code you can't change (third-party library,
 * legacy system, an external API) but need it to fit a new interface contract.
 * Object Adapter (composition) is preferred over Class Adapter (inheritance) because
 * it's more flexible and doesn't expose the adaptee's full API surface."
 */

// ============================================================
// THE LEGACY SYSTEM (Adaptee) — imagine this is a third-party library
// You CANNOT modify this class. It's shipped code, an npm package, a compiled DLL.
// ============================================================

type XmlString = string; // Alias for clarity — this is a raw XML string

class XMLReportProvider {
  // Returns raw XML — the format the legacy system was designed around
  public fetchSalesReport(): XmlString {
    return `<report>
      <title>Q4 Sales Report</title>
      <period>2025-Q4</period>
      <revenue>485000</revenue>
      <units>1240</units>
      <topProduct>Wireless Headphones</topProduct>
    </report>`;
  }

  public fetchInventoryReport(): XmlString {
    return `<inventory>
      <lastUpdated>2025-12-31</lastUpdated>
      <totalItems>3820</totalItems>
      <lowStockCount>14</lowStockCount>
      <warehouseLocation>Mumbai Central</warehouseLocation>
    </inventory>`;
  }
}

// ============================================================
// THE TARGET INTERFACE — what the new system expects
// This is the contract your ReportViewer was built against.
// ============================================================

type ReportData = {
  title: string;
  metadata: Record<string, string | number>;
  generatedAt: string;
};

interface IJsonReportProvider {
  getSalesReport(): ReportData;
  getInventoryReport(): ReportData;
}

// ============================================================
// THE ADAPTER — bridges the gap
// Object Adapter: holds the XMLReportProvider via composition, not inheritance.
// It translates XML → JSON so the client (ReportViewer) never needs to know.
// ============================================================

class XMLToJsonAdapter implements IJsonReportProvider {
  // Composition: we OWN the legacy provider, we don't inherit from it.
  // Using composition means we can also inject mock providers in tests.
  private readonly xmlProvider: XMLReportProvider;

  constructor(xmlProvider: XMLReportProvider) {
    this.xmlProvider = xmlProvider;
  }

  getSalesReport(): ReportData {
    const xml = this.xmlProvider.fetchSalesReport();
    return this.parseSalesXml(xml);
  }

  getInventoryReport(): ReportData {
    const xml = this.xmlProvider.fetchInventoryReport();
    return this.parseInventoryXml(xml);
  }

  // Private helpers — translation logic lives entirely inside the adapter.
  // In production, you'd use a proper XML parser. Here we use regex for simplicity.
  private parseSalesXml(xml: XmlString): ReportData {
    const extract = (tag: string): string =>
      xml.match(new RegExp(`<${tag}>([^<]+)</${tag}>`))?.[1]?.trim() ?? "";

    return {
      title: extract("title"),
      metadata: {
        period: extract("period"),
        revenue: Number(extract("revenue")),
        units: Number(extract("units")),
        topProduct: extract("topProduct"),
      },
      generatedAt: new Date().toISOString(),
    };
  }

  private parseInventoryXml(xml: XmlString): ReportData {
    const extract = (tag: string): string =>
      xml.match(new RegExp(`<${tag}>([^<]+)</${tag}>`))?.[1]?.trim() ?? "";

    return {
      title: "Inventory Report",
      metadata: {
        lastUpdated: extract("lastUpdated"),
        totalItems: Number(extract("totalItems")),
        lowStockCount: Number(extract("lowStockCount")),
        warehouseLocation: extract("warehouseLocation"),
      },
      generatedAt: new Date().toISOString(),
    };
  }
}

// ============================================================
// THE CLIENT — depends ONLY on IJsonReportProvider
// This class never knows about XML, XMLReportProvider, or the adapter itself.
// That's the point: maximum decoupling.
// ============================================================

class ReportViewer {
  // Notice: depends on the INTERFACE, not any concrete class
  private readonly provider: IJsonReportProvider;

  constructor(provider: IJsonReportProvider) {
    this.provider = provider;
  }

  displaySalesReport(): void {
    const report = this.provider.getSalesReport();
    console.log(`\n  === ${report.title} ===`);
    console.log(`  Generated: ${report.generatedAt}`);
    Object.entries(report.metadata).forEach(([key, val]) => {
      console.log(`  ${key}: ${val}`);
    });
  }

  displayInventoryReport(): void {
    const report = this.provider.getInventoryReport();
    console.log(`\n  === ${report.title} ===`);
    console.log(`  Generated: ${report.generatedAt}`);
    Object.entries(report.metadata).forEach(([key, val]) => {
      console.log(`  ${key}: ${val}`);
    });
  }
}

// ============================================================
// CLASS ADAPTER APPROXIMATION IN TYPESCRIPT
// Since TS doesn't support multiple inheritance, this is the closest we get:
// extend the adaptee AND implement the target interface.
// The downside: you're now tightly coupled to XMLReportProvider's class hierarchy.
// ============================================================

class XMLToJsonClassAdapter extends XMLReportProvider implements IJsonReportProvider {
  getSalesReport(): ReportData {
    const xml = this.fetchSalesReport(); // inherited from XMLReportProvider
    return { title: "Sales Report (Class Adapter)", metadata: { raw: xml }, generatedAt: new Date().toISOString() };
  }

  getInventoryReport(): ReportData {
    const xml = this.fetchInventoryReport();
    return { title: "Inventory (Class Adapter)", metadata: { raw: xml }, generatedAt: new Date().toISOString() };
  }
}

// --- TESTING ---

console.log("=== Adapter Pattern: XML → JSON Report Bridge ===");

// Wire up the adapter: the legacy system is wrapped, the client gets JSON
const legacyXmlSystem = new XMLReportProvider();
const adapter = new XMLToJsonAdapter(legacyXmlSystem);
const viewer = new ReportViewer(adapter);

console.log("\n✅ Sales Report via Object Adapter (XML → JSON):");
viewer.displaySalesReport();

console.log("\n✅ Inventory Report via Object Adapter (XML → JSON):");
viewer.displayInventoryReport();

// Class adapter works too — but with tighter coupling
const classAdapter = new XMLToJsonClassAdapter();
const viewer2 = new ReportViewer(classAdapter);
console.log("\n✅ Sales Report via Class Adapter:");
viewer2.displaySalesReport();

// The legacy system still works independently — adapter didn't touch it
console.log("\n📦 Legacy XML system (unmodified, still works directly):");
const rawXml = legacyXmlSystem.fetchSalesReport();
console.log("  Raw XML length:", rawXml.length, "characters");
console.log("  First 50 chars:", rawXml.trim().substring(0, 50) + "...");

// --- EXERCISE ---
// 1. Add a `MockJsonReportProvider` that implements `IJsonReportProvider` with
//    hardcoded test data. Inject it into ReportViewer to show that the client
//    is completely decoupled from both XML and the adapter.
//
// 2. Create a `RestApiReportProvider` that implements `IJsonReportProvider` by
//    simulating a fetch call (return fake data synchronously for now).
//    The ReportViewer works with it zero changes — open/closed principle.
//
// 3. Add a `CachingAdapter` that wraps any `IJsonReportProvider` and caches
//    the result of `getSalesReport()` for 60 seconds (use Date.now() to check).
//    This is the Adapter + Decorator patterns used together.

/**
 * RUN COMMAND: npx tsx oops/design-patterns/structural/02-adapter.ts
 */
