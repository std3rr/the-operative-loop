# The Operative Loop
### From Logic to Consciousness

A browser puzzle game about building a clock, memory and eventually a learning agent from small local operations. The central question is what a player can construct from rules they can inspect.

**v0.5 · Phase & Memory** is playable in Swedish. Download [index.html](index.html) and open it directly in a modern browser. It works offline and requires no installation. For a local web server run `python3 -m http.server 8000` in the repository root and visit http://localhost:8000.

## Play

The game opens in **04 · Fas** with sound off. Try the sine demo at 0°, 90° and 180°. Compare the upper pair of traces, the lower sum and the XY figure. Use **Enbart A** and **A + B** to compare without changing the level. Try a saved timbre or pass the current edit from chapter 03. The swing experiment below the puzzle explores resonance separately.

**04b · Grindar** is a short interlude. Read the signs of the same two signals at eight points. Find a gate that gives eight ones in opposition and eight zeros in phase. The challenge checks a pure sine at both angles even when the lab contains a different sound.

In **05 · Minne**, connect both wires and run eight steps. Then write 01 and later 10, running again after each write. Use **Stega** to inspect a single update. The two paths each read the previous state. **Börja om** clears the circuit and lesson progress.

In **03 · Klang**, pick a saved pulse or a demo. The dashed amber curve is A, the reference. The solid green curve is B, the edit. The initial comparison uses a square pulse as B. Select **Återställ B** for an exact copy of A. Compare A and B at low volume or work silently.

1. Choose **Puls** and narrow it to a quarter of a period. Check your answer.
2. Select **Sinus**. Set the third partial to half the amplitude of the fundamental and check again.
3. Save the sound. Select the new block to make it an editable reference. The last eight distinct timbres are kept separately from chapter 02.
4. In **Logisk rytm**, try the three gates and play the eight-step pattern. Open **Avslöja en dold grind** and find an input that distinguishes OR from XOR.

To design a different source, open **02 · Frekvens** and choose **Forma klangen** after tuning. Select **Spela ljud** at a low volume or work silently. Set one pulse per beat at 120 BPM. Use the slider or type a value in Hz, then press **Kontrollera**. Find A3 and double its frequency to discover the octave. Compare the four-period view with a fixed 10 ms window.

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

For chapter 03, verify that a saved 02 block survives the upgrade on the same origin. Check that the A/B switch keeps pitch stable, pulse width affects only the pulse preset, and a custom mix survives reload. Listen to a gate mask and compare it with Y. Hide the tab mid-pattern and check that sound stops.

For chapters 04–05, test audio comparison and silence at 180°, then move to the interlude during playback. Check the inherited masks. Test all four writes, a broken connection, interruption by hiding the page and restart. Include touch and keyboard at 320 px. See [phase and memory tests](tests/phase-memory.test.cjs) for numeric expectations.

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
