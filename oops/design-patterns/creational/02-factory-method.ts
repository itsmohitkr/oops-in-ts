export {};

/**
 * THE THEORY:
 * Factory Method is a creational pattern that defines an interface for creating
 * an object, but lets SUBCLASSES decide which class to instantiate. The base
 * class defers object creation to its subclasses via an abstract method.
 *
 * THE PROBLEM:
 * When you write `new EmailNotification(...)`, you've hard-coded a concrete class.
 * That coupling means:
 * - Adding a new notification type (SMS, Push) requires editing existing code
 * - You can't easily swap implementations for testing
 * - The code that USES a notification is tangled with the code that CREATES it
 *
 * THE SOLUTION:
 * - Define an abstract `createNotification()` method in the base class
 * - Each subclass (EmailCreator, SMSCreator) overrides it to return the right type
 * - The base class method (`sendWelcome`) calls `this.createNotification()` without
 *   knowing which concrete type it gets back — pure polymorphism
 *
 * REAL WORLD ANALOGY:
 * A franchise (base creator) defines the process: take an order, make the item,
 * package it, serve it. A pizza franchise location decides WHAT gets made.
 * The franchise HQ doesn't know about each location's recipes — it just defines
 * the workflow.
 *
 * IMPORTANT DISTINCTION:
 * - Factory METHOD: a full design pattern with creator subclasses. The "factory"
 *   is a virtual method overridden by subclasses.
 * - factory function: an informal term for ANY function that returns a new object.
 *   (e.g., `function createUser(name) { return { name } }`)
 *   Factory functions are not a GoF pattern — just a naming convention.
 *
 * INTERVIEW ANGLE:
 * "Factory Method gives you a way to delegate object creation to subclasses —
 * the parent class defines WHEN to create, the child defines WHAT to create.
 * This follows the Open/Closed Principle: you add new notification types by
 * creating new subclasses, not by modifying the base creator."
 */

// --- THE PRODUCT INTERFACE ---
// Every product (notification type) MUST implement this contract.
// The creator works against this interface — it never knows the concrete type.

interface INotification {
  send(recipient: string, content: string): void;
  getChannel(): string;
}

// --- CONCRETE PRODUCTS ---
// Each represents a specific way of delivering a notification.

class EmailNotification implements INotification {
  send(recipient: string, content: string): void {
    // Real implementation would use nodemailer, SendGrid, etc.
    console.log(`📧 EMAIL → ${recipient}: "${content}"`);
  }

  getChannel(): string {
    return "Email";
  }
}

class SMSNotification implements INotification {
  send(recipient: string, content: string): void {
    // Real implementation would use Twilio, AWS SNS, etc.
    console.log(`📱 SMS → ${recipient}: "${content}"`);
  }

  getChannel(): string {
    return "SMS";
  }
}

class PushNotification implements INotification {
  send(recipient: string, content: string): void {
    // Real implementation would use Firebase Cloud Messaging, APNs, etc.
    console.log(`🔔 PUSH → ${recipient}: "${content}"`);
  }

  getChannel(): string {
    return "Push";
  }
}

// --- ABSTRACT CREATOR ---
// This is the heart of the Factory Method pattern.
// The class defines the BUSINESS WORKFLOW (sendWelcome, sendAlert, etc.)
// but DELEGATES the instantiation decision to subclasses via `createNotification()`.

abstract class NotificationCreator {
  // THE FACTORY METHOD: abstract — subclasses MUST override this.
  // It's the "slot" in the algorithm that the subclass fills in.
  abstract createNotification(): INotification;

  // This method uses the product without knowing which concrete type it is.
  // It calls `createNotification()` and gets back an INotification.
  // This is the power of polymorphism: the same code works for Email, SMS, Push.
  public sendWelcome(userEmail: string, userName: string): void {
    const notification = this.createNotification(); // ask subclass to build it
    console.log(`\n💡 Sending welcome via ${notification.getChannel()}...`);
    notification.send(userEmail, `Welcome aboard, ${userName}! Glad to have you.`);
  }

  public sendAlert(contact: string, alertMessage: string): void {
    const notification = this.createNotification();
    console.log(`💡 Sending alert via ${notification.getChannel()}...`);
    notification.send(contact, `ALERT: ${alertMessage}`);
  }

  // A creator can also have other business logic that uses the factory method
  public logChannelPreference(): void {
    const notification = this.createNotification();
    console.log(`📦 User prefers ${notification.getChannel()} notifications`);
  }
}

// --- CONCRETE CREATORS ---
// Each subclass ONLY overrides the factory method.
// All the workflow logic (sendWelcome, sendAlert) is inherited from the base class.

class EmailCreator extends NotificationCreator {
  // The ONLY responsibility of this class: decide WHAT to create
  createNotification(): INotification {
    return new EmailNotification();
  }
}

class SMSCreator extends NotificationCreator {
  createNotification(): INotification {
    return new SMSNotification();
  }
}

class PushCreator extends NotificationCreator {
  createNotification(): INotification {
    return new PushNotification();
  }
}

// --- CLIENT CODE ---
// Notice: the client works with any NotificationCreator without caring which type.
// To add a new notification channel (WhatsApp), you create a new Creator subclass
// and a new Product class — you DON'T touch EmailCreator, SMSCreator, or the base class.

function deliverOnboardingFlow(creator: NotificationCreator, user: { email: string; name: string }): void {
  creator.sendWelcome(user.email, user.name);
  creator.logChannelPreference();
}

// --- TESTING ---

console.log("--- Factory Method: Notification System ---\n");

const emailCreator = new EmailCreator();
const smsCreator = new SMSCreator();
const pushCreator = new PushCreator();

const newUser = { email: "alice@example.com", name: "Alice" };

console.log("✅ Testing Email notification flow:");
deliverOnboardingFlow(emailCreator, newUser);

console.log("\n✅ Testing SMS notification flow:");
deliverOnboardingFlow(smsCreator, newUser);

console.log("\n✅ Testing Push notification flow:");
deliverOnboardingFlow(pushCreator, newUser);

// The same `sendAlert` method works for all creators — no duplication
console.log("\n✅ Testing alerts across all channels:");
emailCreator.sendAlert("ops@company.com", "Server CPU at 95%");
smsCreator.sendAlert("+1-555-0100", "Server CPU at 95%");
pushCreator.sendAlert("device-token-abc123", "Server CPU at 95%");

// Dynamically selecting a creator based on user preferences
console.log("\n📦 Dynamic creator selection:");
const userPreference: "email" | "sms" | "push" = "sms";
const creatorMap: Record<string, NotificationCreator> = {
  email: emailCreator,
  sms: smsCreator,
  push: pushCreator,
};
const selectedCreator = creatorMap[userPreference];
selectedCreator.sendWelcome("bob@example.com", "Bob");
console.log("✅ Correct creator selected and used dynamically");

// --- EXERCISE ---
// 1. Add a `WhatsAppNotification` product and a `WhatsAppCreator`. Verify that
//    `deliverOnboardingFlow` works with it WITHOUT any changes to that function.
//
// 2. Add a `sendPasswordReset(contact: string)` method to `NotificationCreator`
//    that uses the factory method. All creators should inherit this behavior for free.
//
// 3. Create a `NotificationCreatorFactory` — a factory function (not a pattern!)
//    that accepts a string ("email" | "sms" | "push") and returns the right Creator.
//    This shows the difference: a factory function is just a convenience helper.

/**
 * RUN COMMAND: npx tsx oops/design-patterns/creational/02-factory-method.ts
 */
