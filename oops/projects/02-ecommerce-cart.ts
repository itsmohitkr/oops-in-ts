export {};

/**
 * ============================================================
 * MODULE 11 — Capstone Projects
 * FILE 2: E-Commerce Shopping Cart
 * ============================================================
 *
 * THE THEORY:
 *   This project demonstrates: Generics (Cart<T extends IProduct>),
 *   Interfaces (IProduct, IDiscountStrategy, IOrderObserver),
 *   Strategy pattern (swappable discount algorithms),
 *   Builder pattern (fluent OrderBuilder with chained methods),
 *   Observer pattern (inventory + email fire when order is placed).
 *
 * THE PROBLEM:
 *   An e-commerce cart needs to support arbitrary product types,
 *   multiple discount types that change per campaign, and side effects
 *   (inventory update, confirmation email) that should not live inside
 *   the Order class itself.
 *
 * THE SOLUTION:
 *   Generics make Cart reusable for any product type.
 *   Strategy makes discount rules swappable without changing Cart.
 *   Builder separates Order construction from Order representation.
 *   Observers decouple post-order side effects from the Order class.
 *
 * REAL WORLD ANALOGY:
 *   The OrderBuilder is a form you fill in step by step before
 *   submitting. The discount strategies are coupon codes with their
 *   own calculation rules. Observers are the warehouse team and
 *   email server — they react when the order is submitted, but
 *   the Order itself doesn't know they exist.
 * ============================================================
 */

// ============================================================
// INTERFACES
// ============================================================

interface IProduct {
  id: string;
  name: string;
  price: number;
  category: string;
}

interface IDiscountStrategy {
  apply(total: number, items: IProduct[]): number;
  describe(): string; // Human-readable description for order summary
}

interface IOrderObserver {
  onOrderPlaced(order: Order): void;
}

// ============================================================
// PRODUCT
// ============================================================

class Product implements IProduct {
  constructor(
    public readonly id: string,
    public readonly name: string,
    public readonly price: number,
    public readonly category: string
  ) {}

  toString(): string {
    return `${this.name} (₹${this.price.toFixed(2)})`;
  }
}

// ============================================================
// GENERIC CART — T must be a product, so Cart works for any shop
// ============================================================

class Cart<T extends IProduct> {
  // Private collection — callers use the public API, not the raw array.
  private items: T[] = [];

  add(product: T): this {
    // Return `this` to support fluent chaining: cart.add(a).add(b)
    this.items.push(product);
    return this;
  }

  remove(productId: string): this {
    this.items = this.items.filter((p) => p.id !== productId);
    return this;
  }

  getItems(): ReadonlyArray<T> {
    // Return a readonly view — callers can read but not mutate the array.
    return this.items;
  }

  getTotal(): number {
    return this.items.reduce((sum, p) => sum + p.price, 0);
  }

  getItemCount(): number {
    return this.items.length;
  }

  isEmpty(): boolean {
    return this.items.length === 0;
  }

  clear(): void {
    this.items = [];
  }
}

// ============================================================
// DISCOUNT STRATEGIES — each implements the same interface,
// so they are interchangeable with no changes to Cart or Order.
// ============================================================

class PercentageDiscount implements IDiscountStrategy {
  constructor(private percent: number) {}

  apply(total: number): number {
    // e.g. 20% off: total × (1 - 0.20)
    return total * (1 - this.percent / 100);
  }

  describe(): string {
    return `${this.percent}% off total`;
  }
}

class FixedAmountDiscount implements IDiscountStrategy {
  constructor(private amount: number) {}

  apply(total: number): number {
    // Never go below zero — Math.max guards against overly generous coupons.
    return Math.max(0, total - this.amount);
  }

  describe(): string {
    return `₹${this.amount.toFixed(2)} flat discount`;
  }
}

class BuyOneGetOneDiscount implements IDiscountStrategy {
  // BOGO: for every pair of items, the cheaper one is free.
  apply(total: number, items: IProduct[]): number {
    if (items.length < 2) return total; // Need at least 2 items
    const sorted = [...items].sort((a, b) => b.price - a.price);
    let discount = 0;
    // Every odd-indexed item (2nd, 4th, ...) is free — take the cheapest in each pair.
    for (let i = 1; i < sorted.length; i += 2) {
      discount += sorted[i].price;
    }
    return total - discount;
  }

  describe(): string {
    return "Buy 1 Get 1 Free (cheapest item in each pair)";
  }
}

// ============================================================
// ORDER — The final placed order. Notifies observers when placed.
// ============================================================

class Order {
  private readonly placedAt: Date = new Date();
  private observers: IOrderObserver[] = [];
  public isPlaced: boolean = false;

  constructor(
    public readonly orderId: string,
    public readonly customer: string,
    public readonly items: ReadonlyArray<IProduct>,
    public readonly subtotal: number,
    public readonly finalTotal: number,
    public readonly discountDescription: string,
    public readonly shippingAddress: string
  ) {}

  addObserver(observer: IOrderObserver): this {
    this.observers.push(observer);
    return this;
  }

  // Place the order — triggers all observers. Can only happen once.
  place(): void {
    if (this.isPlaced) throw new Error("Order already placed.");
    this.isPlaced = true;
    // Observer pattern: Order fires the event; observers decide what to do.
    this.observers.forEach((obs) => obs.onOrderPlaced(this));
  }

  getSummary(): string {
    const savings = (this.subtotal - this.finalTotal).toFixed(2);
    return [
      `Order #${this.orderId} | Customer: ${this.customer}`,
      `Items: ${this.items.map((i) => i.name).join(", ")}`,
      `Subtotal: ₹${this.subtotal.toFixed(2)} | Discount: ${this.discountDescription}`,
      `Savings: ₹${savings} | Final Total: ₹${this.finalTotal.toFixed(2)}`,
      `Ship to: ${this.shippingAddress}`,
      `Placed at: ${this.placedAt.toLocaleTimeString()}`,
    ].join("\n  ");
  }
}

// ============================================================
// OBSERVER IMPLEMENTATIONS
// ============================================================

class InventoryObserver implements IOrderObserver {
  private reservations: Map<string, number> = new Map();

  onOrderPlaced(order: Order): void {
    order.items.forEach((item) => {
      const count = (this.reservations.get(item.id) ?? 0) + 1;
      this.reservations.set(item.id, count);
      console.log(`📦 [INVENTORY] Reserved "${item.name}" (total reserved: ${count})`);
    });
  }
}

class EmailConfirmationObserver implements IOrderObserver {
  onOrderPlaced(order: Order): void {
    console.log(
      `📧 [EMAIL] Confirmation sent to customer "${order.customer}" for order #${order.orderId}`
    );
    console.log(`   Total charged: ₹${order.finalTotal.toFixed(2)}`);
  }
}

// ============================================================
// ORDER BUILDER — Fluent API for step-by-step order construction
// ============================================================

// The Builder pattern separates "how an object is built" from "what it is."
// Each setter returns `this` for chaining. `build()` validates and produces the Order.

class OrderBuilder {
  private customer: string = "";
  private cart: Cart<IProduct> | null = null;
  private discountStrategy: IDiscountStrategy | null = null;
  private shippingAddress: string = "";
  private observers: IOrderObserver[] = [];
  private static orderCounter = 1;

  setCustomer(name: string): this {
    this.customer = name;
    return this;
  }

  setCart(cart: Cart<IProduct>): this {
    this.cart = cart;
    return this;
  }

  applyDiscount(strategy: IDiscountStrategy): this {
    // Strategy is injected here — the builder doesn't care which one.
    this.discountStrategy = strategy;
    return this;
  }

  setShippingAddress(address: string): this {
    this.shippingAddress = address;
    return this;
  }

  addObserver(observer: IOrderObserver): this {
    this.observers.push(observer);
    return this;
  }

  build(): Order {
    // Validate all required fields before constructing the Order.
    if (!this.customer) throw new Error("Customer name is required.");
    if (!this.cart || this.cart.isEmpty()) throw new Error("Cart is empty.");
    if (!this.shippingAddress) throw new Error("Shipping address is required.");

    const items = [...this.cart.getItems()];
    const subtotal = this.cart.getTotal();
    const strategy = this.discountStrategy;
    const finalTotal = strategy ? strategy.apply(subtotal, items) : subtotal;
    const discountDesc = strategy ? strategy.describe() : "No discount";
    const orderId = `ORD-${String(OrderBuilder.orderCounter++).padStart(4, "0")}`;

    const order = new Order(
      orderId, this.customer, items, subtotal, finalTotal, discountDesc, this.shippingAddress
    );

    // Attach all observers that were registered on the builder.
    this.observers.forEach((obs) => order.addObserver(obs));
    return order;
  }
}

// ============================================================
// TESTING
// ============================================================

console.log("\n========== E-COMMERCE CART DEMO ==========\n");

// Build shared observers
const inventory = new InventoryObserver();
const emailConfirmation = new EmailConfirmationObserver();

// Create products
const laptop = new Product("P001", "Laptop", 75_000, "Electronics");
const mouse  = new Product("P002", "Wireless Mouse", 1_500, "Electronics");
const bag    = new Product("P003", "Laptop Bag", 2_200, "Accessories");
const usb    = new Product("P004", "USB Hub", 1_800, "Electronics");

// --- Order 1: Percentage discount ---
console.log("--- Order 1: 10% Off Campaign ---");
const cart1 = new Cart<Product>();
cart1.add(laptop).add(mouse).add(bag);

const order1 = new OrderBuilder()
  .setCustomer("Alice")
  .setCart(cart1)
  .applyDiscount(new PercentageDiscount(10))
  .setShippingAddress("123 MG Road, Bengaluru")
  .addObserver(inventory)
  .addObserver(emailConfirmation)
  .build();

order1.place();
console.log("\n✅", order1.getSummary());

// --- Order 2: BOGO discount (swap strategy, same builder shape) ---
console.log("\n--- Order 2: Buy 1 Get 1 Free ---");
const cart2 = new Cart<Product>();
cart2.add(mouse).add(usb).add(bag);

const order2 = new OrderBuilder()
  .setCustomer("Bob")
  .setCart(cart2)
  .applyDiscount(new BuyOneGetOneDiscount()) // Different strategy — same interface
  .setShippingAddress("456 Linking Road, Mumbai")
  .addObserver(inventory)
  .addObserver(emailConfirmation)
  .build();

order2.place();
console.log("\n✅", order2.getSummary());

// --- Order 3: Fixed amount coupon ---
console.log("\n--- Order 3: ₹500 Coupon ---");
const cart3 = new Cart<Product>();
cart3.add(usb).add(bag);

const order3 = new OrderBuilder()
  .setCustomer("Carol")
  .setCart(cart3)
  .applyDiscount(new FixedAmountDiscount(500))
  .setShippingAddress("789 Anna Salai, Chennai")
  .addObserver(emailConfirmation)
  .build();

order3.place();
console.log("\n✅", order3.getSummary());

// --- EXERCISE ---
// 1. Add a `MinimumOrderDiscount` strategy that applies only when the
//    subtotal exceeds a threshold (e.g., ₹5000 off on orders above ₹50,000).
//
// 2. Add a `LoyaltyPointsObserver` that awards 1 point per ₹100 spent
//    and maintains a ledger per customer name.
//
// 3. Add a `GiftWrap` add-on to the builder (`.addGiftWrap(message: string)`)
//    that appends a ₹150 gift wrapping Product to the cart automatically.

/**
 * ============================================================
 * RUN COMMAND: npx tsx oops/projects/02-ecommerce-cart.ts
 * ============================================================
 */
