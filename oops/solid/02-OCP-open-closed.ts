export {};

/**
 * THE THEORY:
 * Open/Closed Principle (OCP) — software entities should be:
 *   - OPEN for extension (you can add new behavior)
 *   - CLOSED for modification (existing, tested code doesn't change)
 *
 * THE PROBLEM:
 * When new requirements arrive, you're forced to edit existing classes.
 * Every edit is a risk — you might break something that was already working.
 * The `switch` or `if-else` pattern is the classic OCP violation.
 *
 * THE SOLUTION:
 * Define a stable interface (the contract). Each new behavior is a NEW class
 * implementing that interface. Adding new discounts = adding new files.
 * Existing discount logic is never touched.
 *
 * REAL WORLD ANALOGY:
 * A power strip has a fixed interface (the socket standard). You add new devices
 * by plugging them in — you don't rewire the strip every time.
 *
 * INTERVIEW ANGLE:
 * "OCP is achieved through polymorphism. The 'closed for modification' part means
 *  your existing tested code stays untouched — you only ADD new classes.
 *  The Switch/if-else pattern violates OCP because every new case requires editing
 *  the core logic, risking regressions in other cases."
 */

// --- BEFORE: The OCP Violation ---
// Every new discount type requires opening this class and editing it.
// Risk: while adding BuyOneGetOne, you accidentally break FixedDiscount logic.

type DiscountType = "percentage" | "fixed" | "bogo" | "seasonal";

class BadDiscountCalculator {
  // SMELL: every new discount requires editing this method.
  // Whoever adds "flash sale" discount touches the same file as "percentage" discount.
  calculate(price: number, type: DiscountType, value: number): number {
    switch (type) {
      case "percentage":
        return price - (price * value) / 100;

      case "fixed":
        return Math.max(0, price - value);

      case "bogo":
        // Buy one get one — only applies if buying 2+ units
        // But wait, value parameter means something different here — confusing!
        return price / 2;

      case "seasonal":
        // Seasonal has complex time-based logic — now this class needs a clock dependency too!
        const month = new Date().getMonth();
        const isSale = month === 11 || month === 0; // Dec or Jan
        return isSale ? price * 0.85 : price;

      // Adding "flash sale" means opening this file, adding a case,
      // re-testing ALL other cases, redeploying the whole class.
      default:
        throw new Error(`Unknown discount type: ${type}`);
    }
  }
}

// --- THE CONTRACT ---
// This interface is the "stable socket" in our power strip analogy.
// It never changes. All discount strategies conform to it.

interface IDiscountStrategy {
  readonly name: string; // human-readable for logging/UI
  calculate(originalPrice: number): number; // the only thing a discount needs to do
}

// --- CONCRETE STRATEGIES (each in its own class, never modified after release) ---

// Strategy 1: Simple percentage off the original price
class PercentageDiscount implements IDiscountStrategy {
  readonly name: string;

  constructor(private readonly percent: number) {
    if (percent < 0 || percent > 100) {
      throw new Error(`Invalid percentage: ${percent}. Must be between 0 and 100.`);
    }
    this.name = `${percent}% Discount`;
  }

  calculate(originalPrice: number): number {
    // Closed to modification — this logic is set once and tested once
    return originalPrice * (1 - this.percent / 100);
  }
}

// Strategy 2: Fixed amount deducted, floor at zero (can't have negative prices)
class FixedDiscount implements IDiscountStrategy {
  readonly name: string;

  constructor(private readonly amount: number) {
    this.name = `₹${amount} Off`;
  }

  calculate(originalPrice: number): number {
    return Math.max(0, originalPrice - this.amount);
  }
}

// Strategy 3: Buy One Get One — you pay for half (assumes single-item price passed in)
class BuyOneGetOneDiscount implements IDiscountStrategy {
  readonly name = "Buy 1 Get 1 Free";

  calculate(originalPrice: number): number {
    // Price represents 2 units; customer pays for 1
    return originalPrice / 2;
  }
}

// Strategy 4: Seasonal — discount only applies in certain months
class SeasonalDiscount implements IDiscountStrategy {
  readonly name: string;

  constructor(
    private readonly discountPercent: number,
    private readonly activeMonths: number[] // 0 = Jan, 11 = Dec
  ) {
    this.name = `Seasonal ${discountPercent}% (months: ${activeMonths.join(",")})`;
  }

  calculate(originalPrice: number): number {
    const currentMonth = new Date().getMonth();
    const isActive = this.activeMonths.includes(currentMonth);
    // If not the right season, no discount — original price returned
    return isActive ? originalPrice * (1 - this.discountPercent / 100) : originalPrice;
  }
}

// Strategy 5 (NEW REQUIREMENT) — added WITHOUT touching any existing code above!
// This is OCP in action: we extended the system by adding a file, not editing one.
class LoyaltyDiscount implements IDiscountStrategy {
  readonly name: string;

  constructor(private readonly loyaltyPoints: number) {
    // 100 points = ₹5 discount — loyalty program rules encapsulated here
    this.name = `Loyalty Discount (${loyaltyPoints} pts)`;
  }

  calculate(originalPrice: number): number {
    const discountValue = Math.floor(this.loyaltyPoints / 100) * 5;
    return Math.max(0, originalPrice - discountValue);
  }
}

// --- THE CLOSED CALCULATOR ---
// This class NEVER needs to change, no matter how many discount types are added.
// It works with ANY strategy that implements IDiscountStrategy.

class DiscountCalculator {
  // Accept one or many strategies — compose them for stacked discounts
  applyDiscount(price: number, strategy: IDiscountStrategy): number {
    const discounted = strategy.calculate(price);
    console.log(
      `  Applied [${strategy.name}]: ₹${price.toFixed(2)} → ₹${discounted.toFixed(2)}`
    );
    return discounted;
  }

  // Stack multiple discounts sequentially — each one feeds into the next
  applyAll(price: number, strategies: IDiscountStrategy[]): number {
    return strategies.reduce((currentPrice, strategy) => {
      return this.applyDiscount(currentPrice, strategy);
    }, price);
  }
}

// --- TESTING ---

const calculator = new DiscountCalculator();
const basePrice = 1000;

console.log(`\n💡 Base price: ₹${basePrice}`);
console.log("✅ Applying individual strategies:");

calculator.applyDiscount(basePrice, new PercentageDiscount(10));
calculator.applyDiscount(basePrice, new FixedDiscount(150));
calculator.applyDiscount(basePrice, new BuyOneGetOneDiscount());
calculator.applyDiscount(basePrice, new SeasonalDiscount(15, [11, 0, 1]));
calculator.applyDiscount(basePrice, new LoyaltyDiscount(350)); // 3 × ₹5 = ₹15 off

console.log("\n📦 Stacking discounts (10% off, then ₹50 fixed off):");
const finalPrice = calculator.applyAll(basePrice, [
  new PercentageDiscount(10),
  new FixedDiscount(50),
]);
console.log(`  Final stacked price: ₹${finalPrice.toFixed(2)}`);

// OCP validation: we never edited PercentageDiscount, FixedDiscount, or DiscountCalculator
// to add LoyaltyDiscount. They are provably closed for modification.
console.log("\n✅ LoyaltyDiscount added without modifying any existing class");
console.log("❌ BadDiscountCalculator would require editing switch on every new type");

// --- EXERCISE ---
// 1. Implement a `FlashSaleDiscount` that applies 40% off but only between
//    specific hours (e.g., 12:00–14:00). Add it without touching the calculator.
//
// 2. Create a `CouponDiscount` that accepts a coupon code and a lookup table
//    of { code → discountPercent }. Apply it via the same interface.
//
// 3. Implement a `MinimumOrderDiscount` that only kicks in if the price is above
//    a threshold (e.g., "₹200 off orders over ₹2000"). What does `calculate`
//    return when the threshold isn't met?

/**
 * RUN COMMAND: npx tsx oops/solid/02-OCP-open-closed.ts
 */
