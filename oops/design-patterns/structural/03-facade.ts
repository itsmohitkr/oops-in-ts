export {};

/**
 * THE THEORY:
 * The Facade pattern provides a simplified, unified interface over a complex
 * subsystem of classes. The subsystem classes remain fully functional on their own —
 * the facade doesn't replace them, it just orchestrates them for the common "happy path."
 *
 * THE PROBLEM:
 * To watch a movie at home, the raw sequence of operations is:
 * 1. Dim the ambient lights to 20%
 * 2. Lower the projector screen
 * 3. Turn the projector on and switch to HDMI input
 * 4. Set the sound system to "Movie" mode and volume 40
 * 5. Start the streaming service and search for the title
 * 6. Start the popcorn machine
 * That's 6+ method calls, in a specific order, on 5 different objects.
 * Every person who wants to watch a movie has to remember all of this — error-prone.
 *
 * THE SOLUTION:
 * Build a `HomeTheaterFacade` that knows the correct sequence. Callers just call
 * `facade.watchMovie("Inception")` and get the perfect setup automatically.
 * The individual subsystem classes still exist and remain accessible for advanced use.
 *
 * REAL WORLD ANALOGY:
 * A hotel concierge is a facade. When you say "I'd like a dinner reservation for tonight,"
 * the concierge calls the restaurant, confirms your dietary requirements, arranges transport,
 * books the table — a chain of calls you'd otherwise need to do yourself. You interact
 * with one person; they coordinate the entire network of services.
 *
 * IMPORTANT NUANCE:
 * Facade doesn't HIDE complexity — it ORGANIZES it. The subsystem classes remain
 * accessible to power users who need fine-grained control. The facade is the
 * convenient, opinionated path for the common case.
 *
 * INTERVIEW ANGLE:
 * "Facade doesn't hide complexity — it organizes it. The subsystem classes remain
 * usable directly. Facade just provides the convenient 'happy path.' This is the
 * principle behind well-designed library APIs: easy things should be easy,
 * hard things should be possible."
 */

// ============================================================
// SUBSYSTEM CLASSES
// Each is a fully independent, well-designed class.
// They have no knowledge of each other or of the facade.
// You can use them directly for advanced scenarios.
// ============================================================

class AmbientLights {
  private brightnessPercent: number = 100;

  dimTo(percent: number): void {
    this.brightnessPercent = percent;
    console.log(`  💡 Lights dimmed to ${percent}%`);
  }

  fullBrightness(): void {
    this.brightnessPercent = 100;
    console.log("  💡 Lights at full brightness (100%)");
  }

  getBrightness(): number {
    return this.brightnessPercent;
  }
}

class Projector {
  private isOn: boolean = false;
  private currentInput: string = "none";

  powerOn(): void {
    this.isOn = true;
    console.log("  📽️  Projector powered ON");
  }

  powerOff(): void {
    this.isOn = false;
    console.log("  📽️  Projector powered OFF");
  }

  setInput(input: "HDMI" | "Bluetooth" | "USB"): void {
    if (!this.isOn) throw new Error("Projector must be on to set input");
    this.currentInput = input;
    console.log(`  📽️  Projector input set to ${input}`);
  }

  lowerScreen(): void {
    console.log("  📽️  Projector screen lowered");
  }

  raiseScreen(): void {
    console.log("  📽️  Projector screen raised");
  }
}

type SoundMode = "Movie" | "Music" | "Gaming" | "Speech";

class SoundSystem {
  private volume: number = 20;
  private mode: SoundMode = "Movie";

  setMode(mode: SoundMode): void {
    this.mode = mode;
    console.log(`  🔊 Sound mode set to "${mode}"`);
  }

  setVolume(level: number): void {
    this.volume = Math.max(0, Math.min(100, level));
    console.log(`  🔊 Volume set to ${this.volume}`);
  }

  muteAll(): void {
    this.volume = 0;
    console.log("  🔊 Sound system muted");
  }

  getVolume(): number {
    return this.volume;
  }
}

class StreamingService {
  private currentTitle: string = "";
  private isStreaming: boolean = false;

  search(title: string): boolean {
    console.log(`  🎬 Searching streaming library for: "${title}"...`);
    // Simulating found (in real life, this might be async/await)
    console.log(`  🎬 Found: "${title}"`);
    return true;
  }

  play(title: string): void {
    this.currentTitle = title;
    this.isStreaming = true;
    console.log(`  🎬 Now playing: "${title}"`);
  }

  pause(): void {
    this.isStreaming = false;
    console.log(`  🎬 Paused: "${this.currentTitle}"`);
  }

  stop(): void {
    this.isStreaming = false;
    this.currentTitle = "";
    console.log("  🎬 Streaming stopped");
  }
}

class PopcornMachine {
  private isPopping: boolean = false;

  start(): void {
    this.isPopping = true;
    console.log("  🍿 Popcorn machine started — kernels popping!");
  }

  stop(): void {
    this.isPopping = false;
    console.log("  🍿 Popcorn machine stopped");
  }
}

// ============================================================
// THE FACADE
// Coordinates the subsystem for the two most common scenarios:
// watching a movie and ending a movie session.
// Clients who just want to watch a movie never need to touch the subsystems directly.
// ============================================================

class HomeTheaterFacade {
  // The facade owns references to all subsystem objects.
  // It's the ONLY class that knows how all the pieces fit together.
  private readonly lights: AmbientLights;
  private readonly projector: Projector;
  private readonly sound: SoundSystem;
  private readonly streaming: StreamingService;
  private readonly popcorn: PopcornMachine;

  constructor(
    lights: AmbientLights,
    projector: Projector,
    sound: SoundSystem,
    streaming: StreamingService,
    popcorn: PopcornMachine
  ) {
    this.lights = lights;
    this.projector = projector;
    this.sound = sound;
    this.streaming = streaming;
    this.popcorn = popcorn;
  }

  // The simplified "happy path" — one call kicks off 8 precise operations
  public watchMovie(title: string): void {
    console.log(`\n🎥 Starting movie night for: "${title}"`);
    console.log("  Setting up the perfect environment...\n");

    this.lights.dimTo(20);                   // step 1: set the mood
    this.projector.lowerScreen();            // step 2: ready the screen
    this.projector.powerOn();                // step 3: turn on projector
    this.projector.setInput("HDMI");         // step 4: correct input
    this.sound.setMode("Movie");             // step 5: cinematic sound
    this.sound.setVolume(40);                // step 6: comfortable volume
    this.streaming.search(title);            // step 7: find the movie
    this.streaming.play(title);              // step 8: play it
    this.popcorn.start();                    // step 9: the important one

    console.log("\n  ✅ Enjoy your movie! 🎬");
  }

  // The complementary "teardown" — restores everything to default state
  public endMovie(): void {
    console.log("\n🛑 Ending movie session...");

    this.streaming.stop();
    this.popcorn.stop();
    this.sound.muteAll();
    this.projector.raiseScreen();
    this.projector.powerOff();
    this.lights.fullBrightness();

    console.log("  ✅ Home theater powered down. Goodnight!");
  }

  // A convenience preset — shorter version for quick content
  public watchYouTube(url: string): void {
    console.log(`\n▶️  Quick view: ${url}`);
    this.lights.dimTo(50);              // less dramatic than movie mode
    this.projector.powerOn();
    this.projector.setInput("Bluetooth");
    this.sound.setMode("Speech");       // optimized for voice content
    this.sound.setVolume(30);
    this.streaming.play(url);
    console.log("  ✅ YouTube playing");
  }

  // Power users can still reach the subsystems directly when needed
  public getSubsystems(): {
    lights: AmbientLights;
    sound: SoundSystem;
    projector: Projector;
  } {
    return {
      lights: this.lights,
      sound: this.sound,
      projector: this.projector,
    };
  }
}

// --- TESTING ---

console.log("=== Facade Pattern: Home Theater System ===");

// Create all subsystem instances
const lights = new AmbientLights();
const projector = new Projector();
const sound = new SoundSystem();
const streaming = new StreamingService();
const popcorn = new PopcornMachine();

// Create the facade — inject subsystems (enables testing with mocks)
const homeTheater = new HomeTheaterFacade(lights, projector, sound, streaming, popcorn);

// Client code — one call, perfect setup
homeTheater.watchMovie("Inception (2010)");

// Power user accessing subsystem directly (the facade doesn't block this)
console.log("\n📦 Direct subsystem access (power user):");
const { sound: soundSystem } = homeTheater.getSubsystems();
soundSystem.setVolume(60); // Turn it up during the action scene!
console.log("  ✅ Volume adjusted directly via subsystem");

// End the session
homeTheater.endMovie();

// Quick YouTube mode
homeTheater.watchYouTube("https://youtube.com/watch?v=abc123");

console.log("\n✅ Facade summary:");
console.log("  - watchMovie() orchestrated 9 operations across 5 subsystems");
console.log("  - Client code: 1 line. Without facade: 9+ lines in the right order");
console.log("  - Subsystems remain accessible for fine-grained control");

// --- EXERCISE ---
// 1. Add a `PartyMode()` method to the facade that sets lights to 80%, volume to 70%,
//    sound to "Music" mode, and starts playing a playlist URL. Model the full setup.
//
// 2. Add a `GameMode(game: string)` method that dims to 70%, sets sound to "Gaming",
//    volume to 50, and sets projector input to "USB".
//
// 3. Refactor the facade to accept a `HomeTheaterConfig` object in the constructor
//    that holds default volume, default brightness for each mode, etc.
//    This makes the facade configurable without subclassing it.

/**
 * RUN COMMAND: npx tsx oops/design-patterns/structural/03-facade.ts
 */
