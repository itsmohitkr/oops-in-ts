export {};

/**
 * THE THEORY:
 * Abstract Factory is a creational pattern that provides an interface for creating
 * FAMILIES of related or dependent objects — without specifying their concrete classes.
 * It's sometimes called a "factory of factories."
 *
 * THE PROBLEM:
 * Imagine a UI that must support both a Light theme and a Dark theme. Each theme
 * requires a consistent set of components: buttons, inputs, modals. If you scatter
 * `new LightButton()` and `new DarkInput()` throughout your code, you'll end up with
 * visual inconsistency — a dark modal paired with a light button. You need a guarantee
 * that all components in a single render come from the same family.
 *
 * THE SOLUTION:
 * Define a factory interface that specifies how to create each type of component.
 * Implement one factory per theme. Client code only depends on the factory interface,
 * never on concrete component classes. Swap the factory, and the entire family switches.
 *
 * REAL WORLD ANALOGY:
 * IKEA sells furniture in collections (KALLAX, BILLY, MALM). Within a collection,
 * every piece — desk, chair, shelf — is designed to match. You pick a collection
 * (factory), and you get a consistent family of furniture. You don't mix KALLAX
 * chairs with BILLY desks.
 *
 * KEY DIFFERENCE FROM FACTORY METHOD:
 * - Factory Method: creates ONE type of product, subclasses decide which concrete type
 * - Abstract Factory: creates a FAMILY of related products, ensuring they are compatible
 *   with each other. The client never touches concrete classes directly.
 *
 * INTERVIEW ANGLE:
 * "Use Abstract Factory when your system must be independent of how its products are
 * created and you need to ensure product family consistency. The trade-off is that
 * adding a new PRODUCT TYPE (e.g., a Tooltip) requires updating every factory class."
 */

// --- ABSTRACT PRODUCTS ---
// Each product family member has its own interface. These define the contract
// that both Light and Dark theme variants must fulfill.

interface IButton {
  render(): string;
  onClick(): void;
}

interface IInput {
  render(): string;
  onFocus(): void;
}

interface IModal {
  render(title: string, content: string): string;
  open(): void;
}

// --- LIGHT THEME CONCRETE PRODUCTS ---
// The Light family: all components share a visual language (white backgrounds, blue accents)

class LightButton implements IButton {
  render(): string {
    return `<button style="background:#FFFFFF; color:#1A73E8; border:1px solid #1A73E8">Click</button>`;
  }
  onClick(): void {
    console.log("💡 LightButton clicked — ripple effect on white background");
  }
}

class LightInput implements IInput {
  render(): string {
    return `<input style="background:#FAFAFA; border:1px solid #DADCE0; color:#202124" />`;
  }
  onFocus(): void {
    console.log("💡 LightInput focused — blue outline on white background");
  }
}

class LightModal implements IModal {
  render(title: string, content: string): string {
    return `<div style="background:#FFFFFF; color:#202124"><h2>${title}</h2><p>${content}</p></div>`;
  }
  open(): void {
    console.log("💡 LightModal opened — fade-in on light overlay");
  }
}

// --- DARK THEME CONCRETE PRODUCTS ---
// The Dark family: all components share a dark visual language (dark backgrounds, muted accents)
// Every component HERE is guaranteed to be consistent with every other dark component.

class DarkButton implements IButton {
  render(): string {
    return `<button style="background:#1E1E2E; color:#CBA6F7; border:1px solid #CBA6F7">Click</button>`;
  }
  onClick(): void {
    console.log("💡 DarkButton clicked — ripple on dark surface");
  }
}

class DarkInput implements IInput {
  render(): string {
    return `<input style="background:#313244; border:1px solid #45475A; color:#CDD6F4" />`;
  }
  onFocus(): void {
    console.log("💡 DarkInput focused — purple glow on dark background");
  }
}

class DarkModal implements IModal {
  render(title: string, content: string): string {
    return `<div style="background:#1E1E2E; color:#CDD6F4"><h2>${title}</h2><p>${content}</p></div>`;
  }
  open(): void {
    console.log("💡 DarkModal opened — slide-in on dark overlay");
  }
}

// --- THE ABSTRACT FACTORY INTERFACE ---
// This is the cornerstone of the pattern. It declares creation methods for
// EACH product in the family. Both concrete factories must implement ALL of these.

interface IThemeFactory {
  createButton(): IButton;
  createInput(): IInput;
  createModal(): IModal;
}

// --- CONCRETE FACTORIES ---
// Each factory is responsible for creating an ENTIRE FAMILY of consistent products.
// Notice: LightThemeFactory ONLY creates light components. It's impossible for it
// to accidentally return a DarkModal — the type system enforces consistency.

class LightThemeFactory implements IThemeFactory {
  createButton(): IButton {
    return new LightButton();
  }
  createInput(): IInput {
    return new LightInput();
  }
  createModal(): IModal {
    return new LightModal();
  }
}

class DarkThemeFactory implements IThemeFactory {
  createButton(): IButton {
    return new DarkButton();
  }
  createInput(): IInput {
    return new DarkInput();
  }
  createModal(): IModal {
    return new DarkModal();
  }
}

// --- CLIENT CODE ---
// The magic: renderUI doesn't import or reference LightButton, DarkButton, etc.
// It only depends on the factory interface. Swap the factory, and the entire
// rendered UI switches theme automatically. Zero changes to renderUI itself.

function renderUI(factory: IThemeFactory): void {
  const button = factory.createButton();
  const input = factory.createInput();
  const modal = factory.createModal();

  // All three components are from the same family — guaranteed consistency
  console.log("\n  Rendered components:");
  console.log("  Button:", button.render());
  console.log("  Input: ", input.render());
  console.log("  Modal: ", modal.render("Welcome", "Choose your preference below."));

  console.log("\n  Simulating interactions:");
  button.onClick();
  input.onFocus();
  modal.open();
}

// Simulate user preferences driving factory selection at runtime
function getThemeFactory(preference: "light" | "dark"): IThemeFactory {
  // This is the ONLY place where concrete factory classes are named.
  // Everything else works through the IThemeFactory interface.
  return preference === "light" ? new LightThemeFactory() : new DarkThemeFactory();
}

// --- TESTING ---

console.log("=== Abstract Factory: UI Theme System ===");

console.log("\n✅ Rendering with LIGHT theme:");
const lightFactory = getThemeFactory("light");
renderUI(lightFactory);

console.log("\n✅ Rendering with DARK theme:");
const darkFactory = getThemeFactory("dark");
renderUI(darkFactory);

// Type safety demonstration: the factory interface enforces family consistency.
// You CANNOT do: `new LightThemeFactory().createButton()` inside renderUI
// because renderUI only receives an IThemeFactory — it has no idea which concrete
// factory it's working with. This is intentional and powerful.
console.log("\n📦 Factory type check:");
console.log("  lightFactory instanceof LightThemeFactory:", lightFactory instanceof LightThemeFactory);
console.log("  darkFactory instanceof DarkThemeFactory:", darkFactory instanceof DarkThemeFactory);
console.log("✅ Both satisfy IThemeFactory — client code is decoupled from concrete types");

// --- EXERCISE ---
// 1. Add a `HighContrastThemeFactory` for accessibility, producing components with
//    black backgrounds and bright yellow text. Verify renderUI works with zero changes.
//
// 2. Add a new product `ITooltip` to all factories. Notice you must update EVERY
//    factory class — this is the known trade-off of Abstract Factory (adding product
//    types is expensive). Compare this to the Factory Method trade-off.
//
// 3. Extend the system to support a `SystemThemeFactory` that reads the OS color-scheme
//    preference (a string param) and delegates to either Light or Dark factory.

/**
 * RUN COMMAND: npx tsx oops/design-patterns/creational/03-abstract-factory.ts
 */
