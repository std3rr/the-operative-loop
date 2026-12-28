# The Operative Loop
### From Logic to Consciousness

A browser puzzle game about building a clock, memory and eventually a learning agent from small local operations. The central question is what a player can construct from rules they can inspect.

**v0.2 · From Time to Sound** is playable in Swedish. Download [index.html](index.html) and open it directly in a modern browser. It works offline and requires no installation. For a local web server run `python3 -m http.server 8000` in the repository root and visit http://localhost:8000.

## Play

The game opens in **02 · Frekvens**. Sound starts off. Select **Spela ljud** at a low volume or work silently. Set one pulse per beat at 120 BPM. Use the slider or type a value in Hz, then press **Kontrollera**. Find A3 and double its frequency to discover the octave. Compare the four-period view with a fixed 10 ms window.

**Spara puls** keeps up to four local recipes. Select a saved frequency to recall it. Nothing is uploaded. If browser storage is blocked, blocks last for this session only.

For the original circuit, open **01 · Klocka**. Select **Koppla ihop** or drag UT to BIT. Choose **Stega** to advance once or **Starta** to run. After two periods select **Byt fas** to solve the puzzle from the opposite initial bit. **Fortsätt till frekvens** carries the clock rate into chapter 02. The shortcuts below apply to chapter 01.

| Shortcut | Action |
| --- | --- |
| B | Set the opposite bit and start a fresh trace |
| K | Connect or disconnect feedback |
| S | Pause and advance one tick |
| Space | Run or pause when outside a focused control |
| R | Reset the puzzle |

## Verify

Run `node --test tests/*.cjs` with Node.js 22 or later. These dependency-free tests exercise the engine and simulated controls. For browser QA, test at 320 px and desktop width with sound off. Check drag and tap, both start values, pause on tab switch, restart and the bonus. Enable sound and check that only rising edges click in chapter 01. In chapter 02 check 0.5, 2, 220 and 440 Hz, pause, adjust volume and change chapters. Check stored blocks after reloading. The automated tests mock the browser and audio graph. They cannot establish output quality on a device.

For GitHub Pages, the repository owner can select **Deploy from a branch**, **main**, **/ (root)** in [Pages settings](https://github.com/std3rr/the-operative-loop/settings/pages). The game needs no build step.

## First experiment

Start with a dark point at 0. Connect its inverted output back to itself through a one-step delay. Advance four times. The point should visit `0 → 1 → 0 → 1 → 0`. Use the rising edges to drive a second device. The player has built a clock relative to the simulator's event order.

## Explore the project

- [Agent instructions](AGENTS.md) guide each development session.
- [Roadmap](docs/ROADMAP.md) defines the next playable task and how to verify it.
- [Simulation](docs/SIMULATION.md) defines the logic, visual language and reference traces.
- [Decisions](docs/DECISIONS.md) tracks assumptions and unresolved questions.
- [Media register](assets/README.md) records permission and attribution for each asset.

## Contribute

Pick a small observable behavior. Describe the starting state, action, expected trace and actual trace in the issue or pull request.

The project is public. A code license remains to be chosen. Check individual media terms before reuse.
