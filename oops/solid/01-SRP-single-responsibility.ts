export {};

/**
 * THE THEORY:
 * Single Responsibility Principle (SRP) — a class should have exactly ONE
 * reason to change. "Reason to change" maps to a specific stakeholder or
 * department that owns that piece of behavior.
 *
 * THE PROBLEM:
 * A class that handles authentication, sends emails, writes to the database,
 * AND logs audit events has FOUR different reasons to change:
 *   - Security team changes auth logic
 *   - Marketing changes email templates
 *   - DBA changes schema
 *   - Compliance changes audit format
 * One change in any area risks breaking the others — because they're tangled together.
 *
 * THE SOLUTION:
 * Each concern gets its own class with a clear, single owner.
 * Changes are isolated — you touch one file, not one god-class.
 *
 * REAL WORLD ANALOGY:
 * A restaurant kitchen has separate stations — grill, sauté, pastry.
 * A chef at the grill doesn't also bake bread. Each station has one domain of expertise.
 * If the pastry recipe changes, only the pastry chef needs to adjust.
 *
 * INTERVIEW ANGLE:
 * "SRP is not 'one method per class' — it's 'one reason to change.'
 *  A class can have many methods as long as they all serve the same stakeholder.
 *  The smell of SRP violation is: you need to open the same file for unrelated tasks."
 */

// --- BEFORE: The SRP Violation ---
// This OrderProcessor does EVERYTHING. It's the classic "God Class" anti-pattern.
// Every team in the company has their fingers in this one file.

class BadOrderProcessor {
  // PROBLEM 1: Database logic — DBA's concern
  private dbConnection = { host: "localhost", port: 5432 }; // fake

  // PROBLEM 2: Email logic — Marketing's concern
  private smtpConfig = { host: "smtp.sendgrid.com" }; // fake

  processOrder(
    orderId: string,
    customerId: string,
    items: Array<{ sku: string; qty: number; price: number }>
  ): void {
    // Step 1: Calculate total (domain logic — OK here)
    const total = items.reduce((sum, i) => sum + i.qty * i.price, 0);

    // Step 2: Persist to DB (DB concern mixed in — wrong!)
    console.log(`[BAD] SQL: INSERT INTO orders VALUES ('${orderId}', ${total})`);
    // If the DB schema changes, we edit this class.

    // Step 3: Send confirmation email (email concern mixed in — wrong!)
    console.log(`[BAD] SMTP: Sending order confirmation to customer ${customerId}`);
    // If the email template changes, we edit this class.

    // Step 4: Write audit log (compliance concern mixed in — wrong!)
    console.log(`[BAD] AUDIT: ${new Date().toISOString()} ORDER_PLACED ${orderId}`);
    // If the audit format changes, we edit this class.

    // Step 5: Update inventory (yet another concern — wrong!)
    items.forEach((i) => {
      console.log(`[BAD] INVENTORY: Deduct ${i.qty} units of ${i.sku}`);
    });
    // 5 different reasons to change. 5 different teams. 1 class. Recipe for bugs.
  }
}

// --- AFTER: SRP Applied — Each Class Has ONE Job ---

// Concern 1: PERSISTENCE — owned by the data team
// Reason to change: schema changes, DB migration, query optimization
class OrderRepository {
  save(order: OrderRecord): void {
    // Only SQL/ORM logic here. Nothing else belongs.
    console.log(`[REPO] Persisting order ${order.id} | Total: ₹${order.total}`);
  }

  findById(orderId: string): OrderRecord | undefined {
    // Query logic — pure data concern
    console.log(`[REPO] Fetching order ${orderId}`);
    return undefined; // stub
  }
}

// Concern 2: NOTIFICATIONS — owned by the product/marketing team
// Reason to change: new channels (SMS, push), template redesigns
class OrderEmailService {
  sendConfirmation(customerId: string, order: OrderRecord): void {
    // Only email templating and dispatch here
    console.log(`[EMAIL] Confirmation sent to customer ${customerId} for order ${order.id}`);
  }

  sendShippingUpdate(customerId: string, orderId: string, trackingCode: string): void {
    console.log(`[EMAIL] Shipping update: ${trackingCode} → customer ${customerId}`);
  }
}

// Concern 3: AUDIT — owned by the compliance/security team
// Reason to change: regulatory requirements, log format standards
class AuditLogger {
  log(event: string, payload: Record<string, unknown>): void {
    // Structured logging — ONLY audit responsibility
    const entry = {
      timestamp: new Date().toISOString(),
      event,
      ...payload,
    };
    console.log(`[AUDIT]`, JSON.stringify(entry));
  }
}

// Concern 4: INVENTORY — owned by the warehouse/ops team
// Reason to change: warehouse system integration, stock rules
class InventoryService {
  deduct(items: OrderItem[]): void {
    items.forEach((item) => {
      console.log(`[INVENTORY] Deducted ${item.qty}x ${item.sku}`);
    });
  }
}

// --- DOMAIN TYPES ---
interface OrderItem {
  sku: string;
  qty: number;
  price: number;
}

interface OrderRecord {
  id: string;
  customerId: string;
  items: OrderItem[];
  total: number;
  status: string;
  createdAt: Date;
}

// Concern 5: ORCHESTRATION — owned by the order team
// This class's ONLY job is to coordinate the workflow.
// It doesn't know HOW to email or HOW to persist — it just calls those experts.
// Reason to change: the ORDER of steps in the business process.

class OrderProcessor {
  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly emailService: OrderEmailService,
    private readonly auditLogger: AuditLogger,
    private readonly inventoryService: InventoryService
  ) {}

  processOrder(orderId: string, customerId: string, items: OrderItem[]): OrderRecord {
    // Pure business logic: calculate total
    const total = items.reduce((sum, i) => sum + i.qty * i.price, 0);

    const order: OrderRecord = {
      id: orderId,
      customerId,
      items,
      total,
      status: "confirmed",
      createdAt: new Date(),
    };

    // Delegate to specialists — each step is one line here, one class elsewhere
    this.orderRepository.save(order);
    this.emailService.sendConfirmation(customerId, order);
    this.inventoryService.deduct(items);
    this.auditLogger.log("ORDER_PLACED", { orderId, customerId, total });

    return order;
  }
}

// --- TESTING ---

console.log("❌ --- BAD: God class mixing all concerns ---");
const badProcessor = new BadOrderProcessor();
badProcessor.processOrder("ORD-001", "CUST-99", [
  { sku: "SKU-A", qty: 2, price: 500 },
]);

console.log("\n✅ --- GOOD: SRP — each class has one reason to change ---");
const goodProcessor = new OrderProcessor(
  new OrderRepository(),
  new OrderEmailService(),
  new AuditLogger(),
  new InventoryService()
);

const order = goodProcessor.processOrder("ORD-002", "CUST-42", [
  { sku: "SKU-A", qty: 2, price: 500 },
  { sku: "SKU-B", qty: 1, price: 1200 },
]);

console.log("📦 Order processed:", order.id, "| Total: ₹", order.total);
console.log("💡 Each concern is isolated — change one without touching others");

// --- EXERCISE ---
// 1. A `ReportGenerator` class currently: fetches data from DB, formats it as PDF,
//    emails it to stakeholders, and archives it to S3. Identify the 4 responsibilities
//    and split into `ReportFetcher`, `ReportFormatter`, `ReportDistributor`, `ReportArchiver`.
//
// 2. Add a `RefundProcessor` to the order system that reuses `OrderRepository`,
//    `AuditLogger`, and `OrderEmailService` — notice how splitting concerns enables reuse.
//
// 3. How many reasons to change does a typical MVC Controller have?
//    Identify them and discuss which belong in service/repository layers instead.

/**
 * RUN COMMAND: npx tsx oops/solid/01-SRP-single-responsibility.ts
 */
