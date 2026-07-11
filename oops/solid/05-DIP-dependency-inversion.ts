export {};

/**
 * THE THEORY:
 * Dependency Inversion Principle (DIP):
 *   1. High-level modules should not depend on low-level modules.
 *      Both should depend on ABSTRACTIONS (interfaces).
 *   2. Abstractions should not depend on details.
 *      Details (implementations) should depend on abstractions.
 *
 * THE PROBLEM:
 * `OrderService` directly instantiates `MySQLDatabase` — it is tightly coupled
 * to a specific technology. To switch databases, you must edit OrderService.
 * To test OrderService without a running MySQL instance, you cannot.
 *
 * THE SOLUTION:
 * Invert the dependency. OrderService depends on `IDatabase` (an abstraction).
 * The concrete implementation (MySQL, Postgres, In-Memory) is wired in from outside.
 * OrderService doesn't know or care which database it's talking to.
 *
 * REAL WORLD ANALOGY:
 * A lamp (high-level) plugs into a standardized power socket (abstraction).
 * It doesn't wire directly into the power plant (low-level).
 * Switching from coal to solar power doesn't require rewiring the lamp.
 *
 * INTERVIEW ANGLE:
 * "DIP is why NestJS uses @Injectable and constructor injection — you declare
 *  dependencies by interface, the framework provides concrete implementations.
 *  InversifyJS, TSyringe, and Spring all implement DIP at the framework level.
 *  DIP is the 'D' that enables the entire SOLID stack to work together."
 */

// --- BEFORE: DIP Violation — high-level depends on low-level directly ---

class MySQLDatabaseDirect {
  connect(): void {
    console.log("[MySQL] Connected to mysql://prod-server:3306/orders");
  }

  query(sql: string): unknown[] {
    console.log(`[MySQL] Executing: ${sql}`);
    return []; // stub
  }

  insert(table: string, data: Record<string, unknown>): void {
    console.log(`[MySQL] INSERT INTO ${table}`, data);
  }
}

class BadOrderService {
  // VIOLATION: high-level business logic directly instantiates low-level infra
  // Change DB? Edit this class. Test without MySQL? You can't.
  private db = new MySQLDatabaseDirect();

  placeOrder(orderId: string, customerId: string, total: number): void {
    this.db.connect();
    this.db.insert("orders", { orderId, customerId, total, status: "pending" });
    console.log(`[BAD OrderService] Order ${orderId} placed`);
  }
}

// --- THE ABSTRACTIONS (stable contracts) ---
// These interfaces are owned by the DOMAIN layer — not the infrastructure layer.
// Infrastructure adapts to the domain, not the other way around.

interface IDatabase {
  connect(): void;
  disconnect(): void;
  insert(table: string, data: Record<string, unknown>): string; // returns generated ID
  findOne(table: string, id: string): Record<string, unknown> | undefined;
  findAll(table: string): Record<string, unknown>[];
  delete(table: string, id: string): boolean;
}

interface IOrderRepository {
  saveOrder(order: OrderData): void;
  findOrder(orderId: string): OrderData | undefined;
  getAllOrders(): OrderData[];
}

interface INotificationService {
  notify(customerId: string, message: string): void;
}

interface OrderData {
  orderId: string;
  customerId: string;
  total: number;
  status: "pending" | "confirmed" | "shipped" | "delivered";
  createdAt: string;
}

// --- LOW-LEVEL IMPLEMENTATIONS (details) ---
// These depend on IDatabase — they implement the abstraction.

class MySQLDatabase implements IDatabase {
  private connected = false;

  connect(): void {
    this.connected = true;
    console.log("[MySQL] Connected to mysql://prod-db:3306/ecommerce");
  }

  disconnect(): void {
    this.connected = false;
    console.log("[MySQL] Connection closed");
  }

  insert(table: string, data: Record<string, unknown>): string {
    if (!this.connected) throw new Error("Not connected to MySQL");
    const id = `mysql_${Date.now()}`;
    console.log(`[MySQL] INSERT INTO ${table} (id=${id})`, data);
    return id;
  }

  findOne(table: string, id: string): Record<string, unknown> | undefined {
    console.log(`[MySQL] SELECT * FROM ${table} WHERE id='${id}'`);
    return undefined; // stub — would query real DB
  }

  findAll(table: string): Record<string, unknown>[] {
    console.log(`[MySQL] SELECT * FROM ${table}`);
    return [];
  }

  delete(table: string, id: string): boolean {
    console.log(`[MySQL] DELETE FROM ${table} WHERE id='${id}'`);
    return true;
  }
}

// InMemoryDatabase — used in unit tests: no network, no setup, no teardown, instant
class InMemoryDatabase implements IDatabase {
  // A simple in-process store: table name → id → record
  private store = new Map<string, Map<string, Record<string, unknown>>>();
  private idCounter = 0;

  connect(): void {
    console.log("[InMemory] Database initialized (no network needed)");
  }

  disconnect(): void {
    console.log("[InMemory] Database cleared");
    this.store.clear();
  }

  insert(table: string, data: Record<string, unknown>): string {
    if (!this.store.has(table)) {
      this.store.set(table, new Map());
    }
    const id = `mem_${++this.idCounter}`;
    this.store.get(table)!.set(id, { ...data, id });
    console.log(`[InMemory] Stored in "${table}" with id=${id}`);
    return id;
  }

  findOne(table: string, id: string): Record<string, unknown> | undefined {
    return this.store.get(table)?.get(id);
  }

  findAll(table: string): Record<string, unknown>[] {
    return Array.from(this.store.get(table)?.values() ?? []);
  }

  delete(table: string, id: string): boolean {
    return this.store.get(table)?.delete(id) ?? false;
  }
}

// --- REPOSITORY LAYER ---
// OrderRepository depends on IDatabase (abstraction) — not a concrete DB class.
// It translates between domain concepts (OrderData) and DB operations.

class OrderRepository implements IOrderRepository {
  constructor(
    // Depends on the ABSTRACTION — we don't know or care if it's MySQL, Mongo, or in-memory
    private readonly db: IDatabase
  ) {}

  saveOrder(order: OrderData): void {
    this.db.insert("orders", {
      order_id: order.orderId,
      customer_id: order.customerId,
      total: order.total,
      status: order.status,
      created_at: order.createdAt,
    });
  }

  findOrder(orderId: string): OrderData | undefined {
    const raw = this.db.findOne("orders", orderId);
    if (!raw) return undefined;

    // Map DB column names back to domain model — repository handles this translation
    return {
      orderId: raw["order_id"] as string,
      customerId: raw["customer_id"] as string,
      total: raw["total"] as number,
      status: raw["status"] as OrderData["status"],
      createdAt: raw["created_at"] as string,
    };
  }

  getAllOrders(): OrderData[] {
    return this.db.findAll("orders").map((raw) => ({
      orderId: raw["order_id"] as string,
      customerId: raw["customer_id"] as string,
      total: raw["total"] as number,
      status: raw["status"] as OrderData["status"],
      createdAt: raw["created_at"] as string,
    }));
  }
}

// --- NOTIFICATION IMPLEMENTATIONS ---

class EmailNotificationService implements INotificationService {
  notify(customerId: string, message: string): void {
    console.log(`[EMAIL] → Customer ${customerId}: ${message}`);
  }
}

class SilentNotificationService implements INotificationService {
  public captured: Array<{ customerId: string; message: string }> = [];

  notify(customerId: string, message: string): void {
    // Capture instead of send — perfect for test assertions
    this.captured.push({ customerId, message });
  }
}

// --- HIGH-LEVEL MODULE: OrderService ---
// This is the orchestrator — the business logic layer.
// It knows NOTHING about MySQL, SendGrid, or any concrete technology.
// It speaks only in abstractions: IOrderRepository, INotificationService.

class OrderService {
  constructor(
    // Both dependencies are abstractions — the real power of DIP
    private readonly orderRepository: IOrderRepository,
    private readonly notificationService: INotificationService
  ) {}

  placeOrder(customerId: string, items: Array<{ name: string; price: number }>): OrderData {
    const total = items.reduce((sum, i) => sum + i.price, 0);
    const order: OrderData = {
      orderId: `ORD-${Date.now()}`,
      customerId,
      total,
      status: "pending",
      createdAt: new Date().toISOString(),
    };

    // Delegates to abstraction — swappable without touching this class
    this.orderRepository.saveOrder(order);
    this.notificationService.notify(customerId, `Order ${order.orderId} placed! Total: ₹${total}`);

    return order;
  }

  confirmOrder(orderId: string): void {
    const order = this.orderRepository.findOrder(orderId);
    if (!order) throw new Error(`Order ${orderId} not found`);
    console.log(`[OrderService] Order ${orderId} confirmed`);
  }
}

// --- MANUAL DI CONTAINER (what frameworks like NestJS automate) ---
// Wiring: decide WHICH implementation goes WHERE.
// The only place in your codebase where concrete classes are mentioned together.

function createProductionContainer() {
  const db = new MySQLDatabase();
  db.connect();

  const orderRepository = new OrderRepository(db);
  const notificationService = new EmailNotificationService();
  const orderService = new OrderService(orderRepository, notificationService);

  return { orderService, db };
}

function createTestContainer() {
  // Zero infrastructure — completely in-process, deterministic
  const db = new InMemoryDatabase();
  db.connect();

  const orderRepository = new OrderRepository(db);
  const notificationService = new SilentNotificationService(); // capture, don't send
  const orderService = new OrderService(orderRepository, notificationService);

  return { orderService, notificationService: notificationService as SilentNotificationService };
}

// --- TESTING ---

console.log("❌ --- BAD: Direct instantiation (DIP violated) ---");
const badService = new BadOrderService();
badService.placeOrder("ORD-X01", "CUST-99", 2500);

console.log("\n✅ --- GOOD: Production wiring via DIP ---");
const { orderService: prodService, db: prodDb } = createProductionContainer();
const prodOrder = prodService.placeOrder("CUST-001", [
  { name: "Laptop", price: 75000 },
  { name: "Mouse", price: 1500 },
]);
console.log("📦 Production order:", prodOrder.orderId, "| Total: ₹", prodOrder.total);
prodDb.disconnect();

console.log("\n💡 --- TEST wiring (InMemory + Silent notification) ---");
const { orderService: testService, notificationService: mockNotif } = createTestContainer();
const testOrder = testService.placeOrder("CUST-TEST", [
  { name: "Keyboard", price: 3000 },
]);
console.log("✅ Test order placed:", testOrder.orderId);
console.log("📦 Notifications captured (not sent):", mockNotif.captured.length);
console.log("💡 Notification content:", mockNotif.captured[0]?.message);
// OrderService code is IDENTICAL between prod and test — DIP at work

// --- EXERCISE ---
// 1. Add a `PostgresDatabase` that also implements `IDatabase`.
//    Wire it into the production container instead of MySQL.
//    Confirm that OrderService and OrderRepository require ZERO changes.
//
// 2. Add a `CachedOrderRepository` that wraps another `IOrderRepository`
//    with a simple in-memory cache (Map). Wire it between OrderService and the real repo.
//    This is the Decorator pattern enabled by DIP.
//
// 3. Research InversifyJS or TSyringe. Rewrite `createProductionContainer()`
//    using their @injectable / @inject decorators. Compare the ergonomics
//    with the manual wiring approach above.

/**
 * RUN COMMAND: npx tsx oops/solid/05-DIP-dependency-inversion.ts
 */
