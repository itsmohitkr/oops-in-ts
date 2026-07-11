export {};

/**
 * THE THEORY:
 * Observer is a behavioral pattern that defines a one-to-many dependency between
 * objects. When one object (the Subject, also called Publisher) changes state,
 * all its dependents (Observers, also called Subscribers) are notified and updated
 * automatically.
 *
 * THE PROBLEM:
 * The stock market updates continuously. Multiple systems need to react to price
 * changes: a portfolio app, a price alert system, an analytics dashboard.
 * If the StockMarket class calls each of these directly, it becomes tightly coupled
 * to every consumer. Adding a new consumer requires modifying StockMarket.
 * That violates the Open/Closed Principle.
 *
 * THE SOLUTION:
 * Make the Subject maintain a list of observers. Any object that wants updates
 * implements the IObserver interface and subscribes. The Subject just calls
 * `notify()` — it doesn't know or care what the observers do with the data.
 *
 * REAL WORLD ANALOGY:
 * A newsletter subscription. The publisher writes an article once (subject changes state).
 * All subscribers get notified simultaneously. The publisher doesn't know what each
 * subscriber does with the article — some read it, some ignore it, some forward it.
 * Unsubscribing is simple: your name is removed from the list.
 *
 * CONNECTION TO REAL-WORLD CODE:
 * This pattern is EVERYWHERE:
 * - Node.js EventEmitter: `emitter.on('data', handler)` — subscribe; `emitter.emit('data', val)` — notify
 * - DOM: `element.addEventListener('click', handler)` — the DOM element is the subject
 * - React: `useState` setter triggers re-render of all components that depend on that state
 * - RxJS: `observable.subscribe(observer)` — a formal, streaming implementation
 * - Vue.js reactivity system: property getters/setters act as subjects
 *
 * INTERVIEW ANGLE:
 * "Observer decouples the subject from its observers — the stock market doesn't know
 * or care what the observers do with the price update. This makes it easy to add
 * new observers without touching the subject. The trade-off: if observers have
 * side effects that interact with each other, the notification order matters and
 * can be hard to reason about."
 */

// --- GENERIC OBSERVER INTERFACES ---
// Using generics makes this reusable for any data type, not just stock prices.

interface IObserver<T> {
  // Called by the subject whenever its state changes.
  // `data` is the new state — observers get exactly what they need.
  update(data: T): void;
}

interface ISubject<T> {
  subscribe(observer: IObserver<T>): void;
  unsubscribe(observer: IObserver<T>): void;
  // Protected in intent: only the subject itself should call this.
  // TypeScript doesn't enforce "protected" on interface methods, but by convention
  // only the subject calls notify() internally.
  notify(): void;
}

// --- THE DATA SHAPE ---
// What the stock market broadcasts to all observers on every tick.

type StockUpdate = {
  ticker: string;
  price: number;
  previousPrice: number;
  changePercent: number;
  timestamp: Date;
};

// ============================================================
// THE SUBJECT — StockMarket
// Maintains the list of subscribers and owns the state.
// It has NO IDEA what InvestorPortfolioApp or AnalyticsDashboard does — by design.
// ============================================================

class StockMarket implements ISubject<StockUpdate> {
  // The observer list. Any object that implements IObserver<StockUpdate> can subscribe.
  private observers: IObserver<StockUpdate>[] = [];

  // Internal state — the current prices for each ticker
  private prices: Map<string, number> = new Map([
    ["AAPL", 182.00],
    ["GOOGL", 140.50],
    ["TSLA", 248.00],
  ]);

  // Current broadcast data — set when a price changes, then broadcast
  private lastUpdate: StockUpdate | null = null;

  subscribe(observer: IObserver<StockUpdate>): void {
    if (this.observers.includes(observer)) {
      console.log("  ⚠️  Observer already subscribed — skipping duplicate");
      return;
    }
    this.observers.push(observer);
    console.log(`  📦 Observer subscribed. Total observers: ${this.observers.length}`);
  }

  unsubscribe(observer: IObserver<StockUpdate>): void {
    const index = this.observers.indexOf(observer);
    if (index === -1) {
      console.log("  ⚠️  Observer not found — nothing to unsubscribe");
      return;
    }
    this.observers.splice(index, 1);
    console.log(`  📦 Observer unsubscribed. Remaining: ${this.observers.length}`);
  }

  // Broadcasts the last update to ALL registered observers.
  // This is the one-to-many fan-out: one call, N observer updates.
  notify(): void {
    if (!this.lastUpdate) return;
    // We pass the update to each observer — the subject doesn't inspect the return value.
    // It fires and forgets. Observers are responsible for their own reactions.
    this.observers.forEach((observer) => observer.update(this.lastUpdate!));
  }

  // The state-changing method that triggers notification
  updatePrice(ticker: string, newPrice: number): void {
    const previousPrice = this.prices.get(ticker) ?? newPrice;
    const changePercent = ((newPrice - previousPrice) / previousPrice) * 100;

    this.prices.set(ticker, newPrice);

    this.lastUpdate = {
      ticker,
      price: newPrice,
      previousPrice,
      changePercent: parseFloat(changePercent.toFixed(2)),
      timestamp: new Date(),
    };

    console.log(`\n📊 [StockMarket] ${ticker}: $${newPrice} (${changePercent >= 0 ? "+" : ""}${changePercent.toFixed(2)}%)`);
    this.notify(); // automatically inform all subscribers
  }
}

// ============================================================
// CONCRETE OBSERVERS
// Each implements IObserver<StockUpdate> and handles the notification
// in its own way — the subject doesn't know or control what they do.
// ============================================================

class InvestorPortfolioApp implements IObserver<StockUpdate> {
  private name: string;
  // The investor holds some shares of stocks
  private holdings: Map<string, number> = new Map([
    ["AAPL", 50],  // 50 shares
    ["TSLA", 20],  // 20 shares
  ]);

  constructor(name: string) {
    this.name = name;
  }

  update(data: StockUpdate): void {
    const sharesHeld = this.holdings.get(data.ticker);
    if (!sharesHeld) return; // Not interested in this ticker

    const portfolioImpact = sharesHeld * (data.price - data.previousPrice);
    const direction = portfolioImpact >= 0 ? "📈" : "📉";
    console.log(
      `  ${direction} [${this.name}] ${data.ticker} × ${sharesHeld} shares → ` +
      `Portfolio Δ: ${portfolioImpact >= 0 ? "+" : ""}$${portfolioImpact.toFixed(2)}`
    );
  }
}

class PriceAlertSystem implements IObserver<StockUpdate> {
  // Alerts trigger when price swings exceed this threshold
  private alertThresholdPercent: number;

  constructor(thresholdPercent: number = 2.0) {
    this.alertThresholdPercent = thresholdPercent;
  }

  update(data: StockUpdate): void {
    const absChange = Math.abs(data.changePercent);
    if (absChange >= this.alertThresholdPercent) {
      const direction = data.changePercent > 0 ? "SURGE 🚀" : "DROP 🔻";
      console.log(
        `  🔔 [PriceAlert] SIGNIFICANT ${direction}! ` +
        `${data.ticker} moved ${data.changePercent}% — threshold: ${this.alertThresholdPercent}%`
      );
    } else {
      console.log(
        `  🔔 [PriceAlert] ${data.ticker} within normal range (${data.changePercent}% < ${this.alertThresholdPercent}% threshold)`
      );
    }
  }
}

class AnalyticsDashboard implements IObserver<StockUpdate> {
  // Keeps a running log of all received updates for charting
  private updateLog: StockUpdate[] = [];

  update(data: StockUpdate): void {
    this.updateLog.push(data);
    console.log(
      `  📊 [Analytics] Logged tick #${this.updateLog.length}: ` +
      `${data.ticker} @ $${data.price} at ${data.timestamp.toLocaleTimeString()}`
    );
  }

  getUpdateCount(): number {
    return this.updateLog.length;
  }

  getAveragePrice(ticker: string): number {
    const tickerUpdates = this.updateLog.filter(u => u.ticker === ticker);
    if (tickerUpdates.length === 0) return 0;
    const sum = tickerUpdates.reduce((acc, u) => acc + u.price, 0);
    return parseFloat((sum / tickerUpdates.length).toFixed(2));
  }
}

// --- TESTING ---

console.log("=== Observer Pattern: Stock Market Notification System ===\n");

// Create the subject
const stockMarket = new StockMarket();

// Create observers
const alicePortfolio = new InvestorPortfolioApp("Alice's Portfolio");
const bobPortfolio = new InvestorPortfolioApp("Bob's Portfolio");
const alertSystem = new PriceAlertSystem(3.0); // alert on 3%+ moves
const dashboard = new AnalyticsDashboard();

// Subscribe observers — order of subscription = order of notification
console.log("Subscribing observers:");
stockMarket.subscribe(alicePortfolio);
stockMarket.subscribe(bobPortfolio);
stockMarket.subscribe(alertSystem);
stockMarket.subscribe(dashboard);

// Simulate market activity — each call notifies ALL 4 observers
console.log("\n--- Market activity begins ---");
stockMarket.updatePrice("AAPL", 185.00);   // small move: +1.65%
stockMarket.updatePrice("TSLA", 270.00);   // big move: +8.87% → should trigger alert

// Unsubscribing — Bob leaves the app
console.log("\n--- Bob unsubscribes ---");
stockMarket.unsubscribe(bobPortfolio);
stockMarket.updatePrice("AAPL", 190.00);   // Bob no longer receives this
console.log("✅ Bob's portfolio did NOT receive the AAPL update above");

// Analytics summary
console.log("\n--- Analytics Summary ---");
console.log(`📦 Total ticks logged: ${dashboard.getUpdateCount()}`);
console.log(`📦 AAPL average price: $${dashboard.getAveragePrice("AAPL")}`);
console.log(`📦 TSLA average price: $${dashboard.getAveragePrice("TSLA")}`);

// Duplicate subscribe guard
console.log("\n--- Duplicate subscribe guard ---");
stockMarket.subscribe(alicePortfolio); // should warn, not add twice

// --- EXERCISE ---
// 1. Add a `TradingBotObserver` that automatically "buys" when a stock drops more than 5%
//    and "sells" when it rises more than 10%. Log these decisions in its update() method.
//
// 2. Implement a `once(observer)` method on StockMarket that subscribes an observer
//    for ONE notification only, then automatically unsubscribes after the first update.
//
// 3. Add `prioritySubscribe(observer, priority: number)` where higher-priority observers
//    are notified first. This requires sorting the observers array on subscribe.

/**
 * RUN COMMAND: npx tsx oops/design-patterns/behavioral/01-observer.ts
 */
