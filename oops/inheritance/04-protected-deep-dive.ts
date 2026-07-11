export {};

/**
 * PROTECTED: THE INHERITANCE-SPECIFIC ACCESS MODIFIER
 * =====================================================
 *
 * THE THEORY:
 * TypeScript has three access levels: public (everyone), private (self only),
 * and protected (self + all descendants). Protected is the middle ground
 * designed specifically for inheritance — it says "this is internal, but
 * subclasses are allowed to see and use it."
 *
 * THE PROBLEM:
 * If you make everything `private`, subclasses must duplicate logic or use
 * awkward getter/setter workarounds. If you make everything `public`,
 * you lose encapsulation entirely. `protected` strikes the right balance.
 *
 * THE SOLUTION:
 * - Use `private` when a property/method is truly an implementation detail
 *   that NO subclass should ever depend on.
 * - Use `protected` when a property/method is internal BUT subclasses
 *   legitimately need to read or override it.
 * - A protected constructor forces subclassing — you cannot instantiate
 *   the base class directly, only its concrete children.
 *
 * REAL WORLD ANALOGY:
 * A company has internal HR files. `private` = only the CEO sees them.
 * `protected` = all managers in the chain of command can see them.
 * `public` = posted on the company bulletin board for everyone.
 *
 * INTERVIEW ANGLE:
 * "Protected is the inheritance contract. If you refactor a protected member,
 * you must check every subclass. If you change a private member, only the
 * class itself is affected — that's why private is the safer default."
 */

// --- LEVEL 1: BASE CLASS WITH PROTECTED CONSTRUCTOR ---

abstract class Employee {
  // `protected` — subclasses can read/write these; outside code cannot.
  protected _name: string;
  protected _baseSalary: number;
  protected _department: string;

  // `private` — this is an internal audit trail. No subclass should touch it.
  // If we change how auditing works, zero subclasses are affected.
  private _auditLog: string[] = [];

  // Protected constructor = this class cannot be instantiated directly.
  // You MUST use a concrete subclass. This enforces the class is abstract
  // in spirit even without the `abstract` keyword for the constructor itself.
  protected constructor(name: string, baseSalary: number, department: string) {
    this._name = name;
    this._baseSalary = baseSalary;
    this._department = department;
    this._log(`Employee record created for ${name}`);
  }

  // Private method — internal only. Subclasses cannot call this.
  private _log(entry: string): void {
    this._auditLog.push(`[${new Date().toISOString()}] ${entry}`);
  }

  // Protected method — subclasses CAN call this to add their own audit entries.
  // This is intentional: we want children to participate in auditing, but not
  // expose the log array itself.
  protected logActivity(activity: string): void {
    this._log(activity);
  }

  // Public — the external contract. Everyone can see the audit trail.
  getAuditLog(): string[] {
    return [...this._auditLog]; // defensive copy — don't expose the real array
  }

  // Abstract — every subclass must define what their total compensation is.
  abstract calculatePay(): number;

  // Public describe uses protected properties — valid because it's in the same class.
  describe(): string {
    return `${this._name} | Dept: ${this._department} | Pay: $${this.calculatePay().toLocaleString()}`;
  }
}

// --- LEVEL 2: MANAGER EXTENDS EMPLOYEE ---

class Manager extends Employee {
  // Manager adds its own protected property — Director (level 3) can see this.
  protected _teamSize: number;
  protected _bonus: number;

  constructor(name: string, baseSalary: number, department: string, teamSize: number) {
    // `super()` is required before accessing `this`. The protected constructor
    // of Employee is callable from subclasses — but NOT from outside code.
    super(name, baseSalary, department);
    this._teamSize = teamSize;
    this._bonus = teamSize * 500; // $500 per direct report
    // Calling the protected `logActivity` from parent — this is the intended use.
    this.logActivity(`Manager role assigned, team size: ${teamSize}`);
  }

  calculatePay(): number {
    // Accessing `_baseSalary` — allowed because it's `protected` in Employee.
    return this._baseSalary + this._bonus;
  }

  // Protected utility for Director to reuse — don't repeat bonus logic.
  protected getBonusAmount(): number {
    return this._bonus;
  }
}

// --- LEVEL 3: DIRECTOR EXTENDS MANAGER (3-LEVEL CHAIN) ---

class Director extends Manager {
  // Director gets access to Employee's protected members (_name, _baseSalary, _department)
  // AND Manager's protected members (_teamSize, _bonus, getBonusAmount).
  // Private members of Employee (_auditLog) remain invisible even here.
  private _executiveAllowance: number;
  private _reportsCount: number; // total people in the entire org under this Director

  constructor(
    name: string,
    baseSalary: number,
    department: string,
    teamSize: number,
    reportsCount: number
  ) {
    super(name, baseSalary, department, teamSize);
    this._reportsCount = reportsCount;
    this._executiveAllowance = 10_000;
    // Inherited protected method still works at 3 levels deep.
    this.logActivity(`Director role assigned, total org reports: ${reportsCount}`);
  }

  calculatePay(): number {
    // Using inherited protected methods and properties from BOTH ancestor levels.
    return this._baseSalary + this.getBonusAmount() + this._executiveAllowance;
  }

  // A director can see their own department (from Employee level) — three levels up.
  getDepartmentSummary(): string {
    return `Director ${this._name} oversees ${this._department} with ${this._reportsCount} total reports.`;
  }
}

// --- PRIVATE VS PROTECTED COMPARISON ---
// Here's a concrete illustration of the difference:

class DemoPrivate {
  private secret = "only I know"; // child classes cannot access this
}

class DemoPrivateChild extends DemoPrivate {
  showSecret() {
    // return this.secret; // ❌ Compile error: Property 'secret' is private
  }
}

class DemoProtected {
  protected family = "the whole family knows"; // child classes CAN access
}

class DemoProtectedChild extends DemoProtected {
  showFamily() {
    return this.family; // ✅ Works — protected is accessible in subclasses
  }
}

// --- TESTING ---

// ❌ Cannot instantiate Employee directly — constructor is protected:
// new Employee("Alice", 80000, "HR"); // Error: Constructor is protected.

const manager = new Manager("Sarah Chen", 95_000, "Engineering", 8);
const director = new Director("James Okafor", 140_000, "Technology", 12, 120);

console.log("✅ Manager:");
console.log(" ", manager.describe());
console.log("  Audit log:", manager.getAuditLog());

console.log("✅ Director (3 levels deep — access to Employee + Manager protected members):");
console.log(" ", director.describe());
console.log(" ", director.getDepartmentSummary());
console.log("  Audit log:", director.getAuditLog());

console.log("💡 Private vs Protected in action:");
const child = new DemoProtectedChild();
console.log("  Protected child can read family prop:", child.showFamily());

// Trying to access protected from outside:
// manager._baseSalary; // ❌ Compile error: property is protected
// manager._department; // ❌ Compile error: property is protected

console.log("🐶 Polymorphism still works — treat Director as Employee:");
const employees: Employee[] = [manager, director];
employees.forEach(e => console.log(" ", e.describe()));

// --- EXERCISE ---
// 1. Add a `TeamLead` class between Employee and Manager (a 4-level chain).
//    Give it a `protected _menteeCount: number` property. Verify Director
//    cannot access TeamLead-specific protected members (they're not ancestors).

// 2. Add a `protected validateSalary(amount: number): boolean` method on
//    Employee that checks the salary is positive and under $500,000. Call it
//    inside the Manager and Director constructors before setting _baseSalary.

// 3. Refactor Director to use `private` instead of `protected` for
//    `_executiveAllowance`. Now try to access it in a hypothetical
//    `VP extends Director` class and observe the compile error — then
//    change it back to protected and notice how cleanly it flows.

/**
 * RUN COMMAND: npx tsx oops/inheritance/04-protected-deep-dive.ts
 */
