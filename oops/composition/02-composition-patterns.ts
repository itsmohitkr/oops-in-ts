export {};

/**
 * THE THEORY:
 * Composition is most powerful when combined with Dependency Injection (DI).
 * Instead of a class creating its own collaborators (tight coupling),
 * it RECEIVES them from the outside (loose coupling).
 *
 * THE PROBLEM:
 * When a class instantiates its dependencies internally, you cannot:
 *   - Swap them in tests (you're stuck with the real EmailService)
 *   - Reuse the class in different contexts (prod vs staging)
 *   - Reason about what a class truly needs to function
 *
 * THE SOLUTION:
 * Pass collaborators via the constructor. The caller decides WHICH implementation
 * to provide. In tests, pass mocks. In production, pass real services.
 *
 * REAL WORLD ANALOGY:
 * A chef (UserService) should receive ingredients (dependencies) from the kitchen
 * manager — not grow their own vegetables. Swapping ingredients doesn't require
 * a new chef.
 *
 * INTERVIEW ANGLE:
 * "Composition via dependency injection makes code testable by design —
 *  you can inject mocks in tests without changing the class under test.
 *  This is the foundation of every modern DI framework (NestJS, InversifyJS)."
 */

// --- WRONG WAY: Hard-coded dependencies ---
// UserService creates its own collaborators — impossible to test or swap.

class HardcodedEmailService {
  send(to: string, subject: string): void {
    console.log(`[REAL EMAIL] Sending "${subject}" to ${to}`);
    // In reality: calls SendGrid API, costs money, fails in CI
  }
}

class BadUserService {
  // PROBLEM: dependencies are created internally — you own them forever
  private emailService = new HardcodedEmailService(); // coupled forever

  registerUser(email: string): void {
    // Business logic mixed with infrastructure concerns
    console.log(`Registering ${email}...`);
    this.emailService.send(email, "Welcome!"); // can't swap this in tests
  }
}

// --- CONTRACTS (Interfaces) ---
// Define WHAT each collaborator must do, not HOW.
// The interface is the stable contract; implementations can vary.

interface IUserRepository {
  save(user: UserRecord): void;
  findByEmail(email: string): UserRecord | undefined;
}

interface IEmailService {
  send(to: string, subject: string, body: string): void;
}

interface IAuditLogger {
  log(event: string, metadata: Record<string, unknown>): void;
}

interface UserRecord {
  id: string;
  email: string;
  createdAt: Date;
}

// --- REAL IMPLEMENTATIONS (used in production) ---

class PostgresUserRepository implements IUserRepository {
  private store = new Map<string, UserRecord>(); // simulating a real DB

  save(user: UserRecord): void {
    this.store.set(user.email, user);
    console.log(`[DB] Persisted user ${user.email} to PostgreSQL`);
  }

  findByEmail(email: string): UserRecord | undefined {
    return this.store.get(email);
  }
}

class SendGridEmailService implements IEmailService {
  send(to: string, subject: string, body: string): void {
    // In reality: HTTP call to SendGrid
    console.log(`[EMAIL] → ${to} | Subject: "${subject}"`);
  }
}

class CloudAuditLogger implements IAuditLogger {
  log(event: string, metadata: Record<string, unknown>): void {
    console.log(`[AUDIT] ${event}`, JSON.stringify(metadata));
  }
}

// --- RIGHT WAY: Dependency Injection via Constructor ---
// UserService declares its needs — it doesn't create them.
// Whoever builds a UserService decides which implementations to wire in.

class UserService {
  constructor(
    // Dependencies injected from outside — UserService is blissfully unaware
    // of whether these are real, mocked, or in-memory implementations
    private readonly userRepository: IUserRepository,
    private readonly emailService: IEmailService,
    private readonly auditLogger: IAuditLogger
  ) {}

  registerUser(email: string): UserRecord {
    // 1. Guard: check for duplicates using the repository abstraction
    const existing = this.userRepository.findByEmail(email);
    if (existing) {
      throw new Error(`User with email ${email} already exists`);
    }

    // 2. Create domain object
    const user: UserRecord = {
      id: `usr_${Date.now()}`,
      email,
      createdAt: new Date(),
    };

    // 3. Persist — doesn't matter if it's Postgres, MySQL, or in-memory
    this.userRepository.save(user);

    // 4. Notify — doesn't matter if it's SendGrid, SES, or /dev/null in tests
    this.emailService.send(email, "Welcome aboard!", `Hi ${email}, welcome!`);

    // 5. Audit — works the same regardless of log destination
    this.auditLogger.log("USER_REGISTERED", { email, userId: user.id });

    return user;
  }
}

// --- MOCK IMPLEMENTATIONS (used in tests) ---
// Zero infrastructure. Zero cost. Zero side effects. 100% predictable.

class InMemoryUserRepository implements IUserRepository {
  private store = new Map<string, UserRecord>();

  save(user: UserRecord): void {
    this.store.set(user.email, user);
    // No DB, no network, no config needed
  }

  findByEmail(email: string): UserRecord | undefined {
    return this.store.get(email);
  }
}

class MockEmailService implements IEmailService {
  public sentEmails: Array<{ to: string; subject: string; body: string }> = [];

  send(to: string, subject: string, body: string): void {
    // Capture the call instead of actually sending — inspect in assertions
    this.sentEmails.push({ to, subject, body });
    console.log(`[MOCK EMAIL] Captured (not sent): "${subject}" to ${to}`);
  }
}

class SilentAuditLogger implements IAuditLogger {
  public logs: Array<{ event: string; metadata: Record<string, unknown> }> = [];

  log(event: string, metadata: Record<string, unknown>): void {
    this.logs.push({ event, metadata }); // silent in tests, inspectable if needed
  }
}

// --- TESTING ---

console.log("💡 --- Production wiring ---");
const prodService = new UserService(
  new PostgresUserRepository(),
  new SendGridEmailService(),
  new CloudAuditLogger()
);
const newUser = prodService.registerUser("priya@example.com");
console.log("✅ Registered (prod):", newUser.email);

console.log("\n💡 --- Test wiring (all mocks, zero infrastructure) ---");
const mockEmail = new MockEmailService();
const mockAudit = new SilentAuditLogger();
const testService = new UserService(
  new InMemoryUserRepository(),
  mockEmail,
  mockAudit
);
const testUser = testService.registerUser("test@example.com");
console.log("✅ Registered (test):", testUser.email);
console.log("📦 Emails captured by mock:", mockEmail.sentEmails.length);
console.log("📦 Audit events captured:", mockAudit.logs[0]?.event);

// Duplicate registration test
try {
  testService.registerUser("test@example.com");
} catch (err) {
  console.log("❌ Duplicate caught correctly:", (err as Error).message);
}

// --- EXERCISE ---
// 1. Add a `NotificationService` that composes `IEmailService` and an `ISmsService`.
//    It should try email first, then fall back to SMS if email fails.
//    Demonstrate the fallback using a `FailingEmailService` mock.
//
// 2. Create a `PaymentService` that depends on `IPaymentGateway` (interface).
//    Implement `StripeGateway` and `MockPaymentGateway`.
//    Show that the same `PaymentService` works with both.
//
// 3. Build a simple manual DI container: a plain object that wires
//    all services together and exports them as `{ userService, paymentService }`.
//    This mimics what frameworks like NestJS do automatically.

/**
 * RUN COMMAND: npx tsx oops/composition/02-composition-patterns.ts
 */
