export {};

/**
 * PRACTICAL POLYMORPHISM PATTERNS
 * =================================
 *
 * THE THEORY:
 * Polymorphism isn't just a language feature — it's a design strategy.
 * The patterns in this file show how polymorphism solves real engineering
 * problems: factory functions that return the right subtype, the Liskov
 * Substitution Principle that defines WHEN polymorphism is valid, and
 * the open/closed extensibility that makes systems easy to grow.
 *
 * THE PROBLEM:
 * Systems that use `if/else` or `instanceof` chains to handle different
 * subtypes are:
 * - Fragile: every new subtype requires editing existing code.
 * - Testable only as a whole, not in isolation.
 * - Violating the Open/Closed Principle (open for extension, closed for modification).
 *
 * THE SOLUTION:
 * 1. Polymorphic factory: centralize the "which subtype?" decision in ONE place.
 * 2. Liskov Substitution Principle (LSP): design subtypes so they can replace
 *    their parent anywhere without changing the caller's behavior.
 * 3. Open/Closed design: the `sendAll()` function never changes as you add
 *    new Notification types.
 *
 * REAL WORLD ANALOGY:
 * A USB port is a polymorphic interface. Any USB device — keyboard, mouse,
 * hard drive, webcam — can plug in and work. The laptop doesn't need to know
 * what device is connected. Adding a new USB device type never requires
 * modifying the laptop. That's open/closed extensibility.
 *
 * INTERVIEW ANGLE:
 * "If a function needs instanceof checks to handle different subtypes
 * differently, that is a sign polymorphism has been violated. The subtypes
 * should be handling their own differentiation — not burdening the caller
 * with type-checking logic. LSP says: a caller should never NEED to know
 * which subtype it has."
 */

// ============================================================
// PART 1: ABSTRACT NOTIFICATION BASE — THE POLYMORPHIC CONTRACT
// ============================================================

abstract class Notification {
  // Shared state: every notification has a recipient and a message.
  protected _recipient: string;
  protected _message: string;
  protected _sentAt: Date | null = null;

  constructor(recipient: string, message: string) {
    this._recipient = recipient;
    this._message = message;
  }

  // Abstract — each channel delivers differently.
  // This is the point of variation; all else is shared.
  abstract send(): string;

  // Abstract — each subtype knows its own channel name.
  abstract channelName(): string;

  // Concrete — the template that calls the abstract `send()`.
  // By the time this runs, `send()` is definitely implemented on the subtype.
  deliver(): void {
    const result = this.send(); // runtime dispatch — calls the correct subtype's send()
    this._sentAt = new Date();
    console.log(`  [${this.channelName()}] ${result} — sent at ${this._sentAt.toISOString()}`);
  }

  // Concrete accessors — shared across all subtypes.
  get recipient(): string { return this._recipient; }
  get isSent(): boolean { return this._sentAt !== null; }
  get sentAt(): Date | null { return this._sentAt; }
}

// ============================================================
// PART 2: CONCRETE NOTIFICATION TYPES
// ============================================================

class EmailNotification extends Notification {
  private _subject: string;
  private _fromAddress: string;

  constructor(recipient: string, message: string, subject: string, from: string = "noreply@app.com") {
    super(recipient, message);
    this._subject = subject;
    this._fromAddress = from;
  }

  send(): string {
    // Real implementation would use an SMTP client here.
    return `Email to ${this._recipient} | Subject: "${this._subject}" | From: ${this._fromAddress} | Body: ${this._message}`;
  }

  channelName(): string { return "EMAIL"; }
}

class SMSNotification extends Notification {
  private _phoneNumber: string;
  private static readonly MAX_SMS_LENGTH = 160;

  constructor(recipient: string, message: string, phoneNumber: string) {
    super(recipient, message);
    this._phoneNumber = phoneNumber;
    // Enforce SMS constraint at construction time — not in send().
    if (message.length > SMSNotification.MAX_SMS_LENGTH) {
      throw new Error(`SMS message exceeds ${SMSNotification.MAX_SMS_LENGTH} characters`);
    }
  }

  send(): string {
    // Real implementation would call Twilio/AWS SNS here.
    return `SMS to ${this._phoneNumber} (${this._recipient}): ${this._message}`;
  }

  channelName(): string { return "SMS"; }
}

class PushNotification extends Notification {
  private _deviceToken: string;
  private _badge: number;

  constructor(recipient: string, message: string, deviceToken: string, badge: number = 1) {
    super(recipient, message);
    this._deviceToken = deviceToken;
    this._badge = badge;
  }

  send(): string {
    // Real implementation would call Firebase FCM / APNs here.
    return `Push to device ${this._deviceToken.slice(0, 8)}... (${this._recipient}) | Badge: ${this._badge} | ${this._message}`;
  }

  channelName(): string { return "PUSH"; }
}

// ============================================================
// PART 3: POLYMORPHIC FACTORY FUNCTION
// ============================================================
// A factory function centralizes the "which subtype to create?" decision.
// Callers don't know which subtype they get — they just use `Notification`.
// When you add WhatsAppNotification, you add ONE case here + the new class.
// Every other function in this file stays unchanged.

type NotificationChannel = "email" | "sms" | "push";

interface NotificationConfig {
  channel: NotificationChannel;
  recipient: string;
  message: string;
  // Channel-specific config lives in a flexible bag — callers provide what each channel needs.
  options: Record<string, string | number>;
}

function createNotification(config: NotificationConfig): Notification {
  const { channel, recipient, message, options } = config;

  switch (channel) {
    case "email":
      return new EmailNotification(
        recipient,
        message,
        options.subject as string,
        options.from as string
      );
    case "sms":
      return new SMSNotification(recipient, message, options.phone as string);
    case "push":
      return new PushNotification(
        recipient,
        message,
        options.deviceToken as string,
        options.badge as number ?? 1
      );
    default:
      // TypeScript's exhaustiveness check — if you forget a channel, this throws.
      const _exhaustive: never = channel;
      throw new Error(`Unknown notification channel: ${_exhaustive}`);
  }
}

// ============================================================
// PART 4: OPEN/CLOSED FUNCTIONS — NEVER NEED TO CHANGE
// ============================================================

// This function was written when only Email existed.
// It works with SMS, Push — and any future channel.
// It NEVER needs to change. That's the Open/Closed Principle.
function sendAll(notifications: Notification[]): void {
  notifications.forEach(n => n.deliver());
}

// Filters by delivery status — purely polymorphic, no instanceof anywhere.
function getPendingNotifications(notifications: Notification[]): Notification[] {
  return notifications.filter(n => !n.isSent);
}

// Groups by channel — uses the polymorphic `channelName()` method.
// No switch, no instanceof. Each object reports its own channel.
function groupByChannel(notifications: Notification[]): Record<string, Notification[]> {
  return notifications.reduce((groups, n) => {
    const channel = n.channelName();
    if (!groups[channel]) groups[channel] = [];
    groups[channel].push(n);
    return groups;
  }, {} as Record<string, Notification[]>);
}

// ============================================================
// PART 5: LISKOV SUBSTITUTION PRINCIPLE (LSP)
// ============================================================
// LSP: A subtype must be substitutable for its parent type WITHOUT
// breaking the caller's behavior.

// GOOD — LSP is respected. All these subtypes can replace `Notification`
// anywhere without surprising the caller.
function notifyUser(notification: Notification): void {
  // This works with Email, SMS, Push — and WhatsApp tomorrow.
  // No instanceof. No surprises. Perfect substitutability.
  notification.deliver();
}

// BAD — LSP VIOLATION EXAMPLE (for educational purposes, not to follow):
class BrokenNotification extends Notification {
  send(): string { return ""; } // Empty! Does nothing — violates the contract.
  channelName(): string { return "BROKEN"; }
  // If caller expects delivery, this silently fails.
  // LSP says: don't weaken post-conditions in subclasses.
}

// LSP violation detection: if `sendAll()` needed this, LSP is broken:
function sendAllBad(notifications: Notification[]): void {
  notifications.forEach(n => {
    // instanceof check = LSP violation smell. Why does the caller care what type it is?
    if (n instanceof EmailNotification) {
      n.deliver(); // special handling only for email? That means subtypes are NOT substitutable.
    } else {
      n.deliver();
    }
  });
}

// ============================================================
// TESTING
// ============================================================

console.log("✅ Polymorphic factory — creating different notifications from config:");
const configs: NotificationConfig[] = [
  { channel: "email", recipient: "alice@example.com", message: "Your order has shipped!", options: { subject: "Order Update", from: "orders@shop.com" } },
  { channel: "sms", recipient: "Bob", message: "OTP: 847291", options: { phone: "+919876543210" } },
  { channel: "push", recipient: "Charlie", message: "New message from Sarah", options: { deviceToken: "abc123def456ghi789", badge: 3 } },
];

const notifications: Notification[] = configs.map(createNotification);

console.log("\n📦 sendAll() — one function, all channels, no instanceof:");
sendAll(notifications);

console.log("\n💡 All sent — no pending:");
const pending = getPendingNotifications(notifications);
console.log(`  Pending count: ${pending.length}`);

console.log("\n✅ groupByChannel — each object self-reports its channel:");
const groups = groupByChannel(notifications);
Object.entries(groups).forEach(([channel, items]) => {
  console.log(`  ${channel}: ${items.length} notification(s) to ${items.map(n => n.recipient).join(", ")}`);
});

console.log("\n🐶 LSP demo — notifyUser() works with any Notification subtype:");
notifyUser(createNotification({ channel: "email", recipient: "dave@example.com", message: "Welcome!", options: { subject: "Welcome to our platform" } }));

console.log("\n❌ LSP violation — instanceof check in sendAll is a red flag:");
console.log("  If sendAll needs instanceof, subtypes are not truly substitutable.");
console.log("  The fix: move differentiation INTO the subtype via abstract methods.");

// ============================================================
// EXERCISE
// ============================================================
// 1. Add a `WhatsAppNotification` class with a `_whatsappNumber: string` and a
//    `_templateName: string`. Add "whatsapp" to the `NotificationChannel` type,
//    add a case in `createNotification()`, and verify `sendAll()` needs ZERO changes.

// 2. Add a `retryFailed(notifications: Notification[], maxRetries: number): void`
//    function that calls `deliver()` again on failed notifications. Write it
//    purely against `Notification` — no instanceof.

// 3. Identify the LSP violation in `BrokenNotification`. Fix it by making
//    `send()` throw an explicit `Error("Not implemented")` instead of returning
//    an empty string — this makes the contract violation explicit rather than silent.

/**
 * RUN COMMAND: npx tsx oops/polymorphism/04-polymorphism-patterns.ts
 */
