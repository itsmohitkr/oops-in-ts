export {};

/**
 * THE THEORY:
 * Command is a behavioral pattern that encapsulates a request as a standalone object.
 * This object contains all information needed to perform the action AND to undo it.
 * The Command pattern turns "method calls" into "first-class objects" — and once
 * a call is an object, you can store it, queue it, log it, or reverse it.
 *
 * THE PROBLEM:
 * In a text editor, "type some text," "delete text," and "make text bold" are all
 * actions a user can trigger. Without Command, these are just method calls that
 * evaporate the moment they execute. You can't undo them. You can't queue them
 * for offline sync. You can't replay them. You can't log them as an audit trail.
 *
 * THE SOLUTION:
 * Wrap each action in a Command object with `execute()` and `undo()`. An Invoker
 * (the editor controller) maintains a history stack. Every executed command is pushed
 * onto the stack. Undo = pop from the stack and call `undo()` on the popped command.
 *
 * REAL WORLD ANALOGY:
 * A restaurant order slip. The waiter (invoker) writes down your order (command)
 * and hands it to the kitchen (receiver). The slip is a record of the request —
 * it can be queued, prioritized, canceled, or reordered without the kitchen
 * knowing who placed it or when. The slip is the command object.
 *
 * THE FOUR ROLES:
 * 1. Command (interface): declares execute() and undo()
 * 2. Concrete Commands: implement specific operations, hold a reference to the Receiver
 * 3. Receiver: the object that knows HOW to perform the actual work (TextEditor)
 * 4. Invoker: stores commands, calls execute()/undo() — EditorController
 *
 * INTERVIEW ANGLE:
 * "Command turns method calls into objects — once a call is an object, you can store
 * it, queue it, log it, or reverse it. The pattern enables undo/redo stacks,
 * transaction logs, job queues, and macro recording — all from the same foundation."
 */

// --- THE COMMAND INTERFACE ---
// Every command MUST be reversible. This is the key constraint.
// `execute()` performs the action. `undo()` reverses it exactly.

interface ICommand {
  execute(): void;
  undo(): void;
  // A description helps with logging, audit trails, and debugging
  describe(): string;
}

// ============================================================
// THE RECEIVER — TextEditor
// This is the object that actually knows how to manipulate text.
// Concrete Commands will call methods on this object.
// The receiver has no knowledge of commands, history, or the invoker.
// ============================================================

class TextEditor {
  private content: string = "";
  private isBold: boolean = false;
  private isItalic: boolean = false;

  // Core operations — these are called by Command objects, not directly by users
  type(text: string): void {
    this.content += text;
  }

  deleteLastN(n: number): void {
    this.content = this.content.slice(0, -n);
  }

  setBold(state: boolean): void {
    this.isBold = state;
  }

  setItalic(state: boolean): void {
    this.isItalic = state;
  }

  getContent(): string {
    return this.content;
  }

  getFormatting(): string {
    const flags: string[] = [];
    if (this.isBold) flags.push("BOLD");
    if (this.isItalic) flags.push("ITALIC");
    return flags.length > 0 ? flags.join(" + ") : "none";
  }

  // Snapshot of the editor's full state — useful for display
  getState(): string {
    const format = this.getFormatting();
    return `"${this.content}" [formatting: ${format}]`;
  }
}

// ============================================================
// CONCRETE COMMANDS
// Each knows:
// 1. WHAT receiver to call (held by reference)
// 2. HOW to do the action (execute)
// 3. HOW to undo the action (undo)
// ============================================================

// TypeCommand: types text into the editor
class TypeCommand implements ICommand {
  private readonly editor: TextEditor;
  private readonly text: string;

  constructor(editor: TextEditor, text: string) {
    this.editor = editor;
    this.text = text;
  }

  execute(): void {
    this.editor.type(this.text);
  }

  // Undo: remove the exact same number of characters we typed
  undo(): void {
    this.editor.deleteLastN(this.text.length);
  }

  describe(): string {
    return `Type: "${this.text}"`;
  }
}

// DeleteCommand: deletes N characters from the end
class DeleteCommand implements ICommand {
  private readonly editor: TextEditor;
  private readonly count: number;
  // We MUST save the deleted text before deleting — undo needs to restore it!
  // This is the most important insight: commands must capture state BEFORE acting.
  private deletedText: string = "";

  constructor(editor: TextEditor, count: number) {
    this.editor = editor;
    this.count = count;
  }

  execute(): void {
    // Capture what we're about to delete BEFORE deleting
    const content = this.editor.getContent();
    this.deletedText = content.slice(-this.count);
    this.editor.deleteLastN(this.count);
  }

  // Undo: restore what we deleted — we saved it during execute()
  undo(): void {
    this.editor.type(this.deletedText);
  }

  describe(): string {
    return `Delete last ${this.count} character(s) "${this.deletedText}"`;
  }
}

// BoldCommand: toggles bold formatting
class BoldCommand implements ICommand {
  private readonly editor: TextEditor;
  // We save the PREVIOUS state so undo restores exactly what was there before
  private previousBoldState: boolean = false;

  constructor(editor: TextEditor) {
    this.editor = editor;
  }

  execute(): void {
    // Capture previous state BEFORE changing it
    this.previousBoldState = this.editor.getFormatting().includes("BOLD");
    this.editor.setBold(!this.previousBoldState); // toggle
  }

  undo(): void {
    this.editor.setBold(this.previousBoldState); // restore exactly
  }

  describe(): string {
    return `Toggle Bold (was: ${this.previousBoldState ? "ON" : "OFF"})`;
  }
}

// ItalicCommand: enables italic formatting
class ItalicCommand implements ICommand {
  private readonly editor: TextEditor;
  private previousState: boolean = false;

  constructor(editor: TextEditor) {
    this.editor = editor;
  }

  execute(): void {
    this.previousState = this.editor.getFormatting().includes("ITALIC");
    this.editor.setItalic(!this.previousState);
  }

  undo(): void {
    this.editor.setItalic(this.previousState);
  }

  describe(): string {
    return `Toggle Italic (was: ${this.previousState ? "ON" : "OFF"})`;
  }
}

// MacroCommand: a composite command — executes multiple commands as one atomic unit.
// Undo reverses all sub-commands in REVERSE order.
class MacroCommand implements ICommand {
  private readonly commands: ICommand[];
  private readonly macroName: string;

  constructor(macroName: string, commands: ICommand[]) {
    this.macroName = macroName;
    this.commands = commands;
  }

  execute(): void {
    this.commands.forEach((cmd) => cmd.execute());
  }

  undo(): void {
    // Reverse order matters: if you typed then bolded, undo bold THEN undo type
    [...this.commands].reverse().forEach((cmd) => cmd.undo());
  }

  describe(): string {
    return `Macro "${this.macroName}" [${this.commands.map((c) => c.describe()).join(" | ")}]`;
  }
}

// ============================================================
// THE INVOKER — EditorController
// Manages the command history. It doesn't know what commands DO internally.
// It only calls execute() and undo() on the ICommand interface.
// ============================================================

class EditorController {
  private readonly editor: TextEditor;
  private commandHistory: ICommand[] = [];
  // When you undo, the undone command goes to the redo stack
  private redoStack: ICommand[] = [];

  constructor(editor: TextEditor) {
    this.editor = editor;
  }

  executeCommand(command: ICommand): void {
    command.execute();
    this.commandHistory.push(command);
    this.redoStack = []; // any new action clears the redo stack (like Word/VS Code)
    console.log(`  ▶ Executed: ${command.describe()}`);
    console.log(`    State: ${this.editor.getState()}`);
  }

  undo(): void {
    const command = this.commandHistory.pop();
    if (!command) {
      console.log("  ↩  Nothing to undo");
      return;
    }
    command.undo();
    this.redoStack.push(command); // save for potential redo
    console.log(`  ↩  Undid: ${command.describe()}`);
    console.log(`    State: ${this.editor.getState()}`);
  }

  redo(): void {
    const command = this.redoStack.pop();
    if (!command) {
      console.log("  ↪  Nothing to redo");
      return;
    }
    command.execute();
    this.commandHistory.push(command);
    console.log(`  ↪  Redid: ${command.describe()}`);
    console.log(`    State: ${this.editor.getState()}`);
  }

  getHistoryLog(): string[] {
    return this.commandHistory.map((cmd, i) => `  ${i + 1}. ${cmd.describe()}`);
  }
}

// --- TESTING ---

console.log("=== Command Pattern: Text Editor with Undo/Redo ===\n");

const editor = new TextEditor();
const controller = new EditorController(editor);

console.log("--- Building a document ---");
controller.executeCommand(new TypeCommand(editor, "Hello"));
controller.executeCommand(new TypeCommand(editor, ", World"));
controller.executeCommand(new BoldCommand(editor));   // enable bold
controller.executeCommand(new TypeCommand(editor, "!"));

console.log("\n--- Undo operations ---");
controller.undo(); // undo type "!"
controller.undo(); // undo bold
controller.undo(); // undo type ", World"

console.log("\n--- Redo operations ---");
controller.redo(); // redo ", World"
controller.redo(); // redo bold

console.log("\n--- Delete command ---");
controller.executeCommand(new DeleteCommand(editor, 6)); // delete ", World"

console.log("\n--- Undo the delete ---");
controller.undo(); // ", World" comes back!

console.log("\n--- Macro command (atomic multi-step) ---");
const headingMacro = new MacroCommand("Insert Heading", [
  new TypeCommand(editor, " — The Title"),
  new BoldCommand(editor),
  new ItalicCommand(editor),
]);
controller.executeCommand(headingMacro);

console.log("\n--- Undo the entire macro in one step ---");
controller.undo(); // reverses all 3 sub-commands atomically

console.log("\n--- Command history log ---");
console.log("📦 Executed commands:");
controller.getHistoryLog().forEach((line) => console.log(line));

// --- EXERCISE ---
// 1. Add a `ReplaceCommand(editor, search, replacement)` that replaces the first
//    occurrence of `search` in the content. Its undo() must restore the original text.
//
// 2. Add a `saveToFile(path: string)` action that logs "Saving to [path]".
//    What would undo() mean for a save operation? (Hint: some commands are intentionally
//    non-undoable — discuss the design choice.)
//
// 3. Implement a `CommandQueue` class that accepts commands and executes them one-by-one
//    with a 100ms delay between each (use setTimeout). This simulates a task queue
//    or a "replay mode" for recorded macros.

/**
 * RUN COMMAND: npx tsx oops/design-patterns/behavioral/03-command.ts
 */
