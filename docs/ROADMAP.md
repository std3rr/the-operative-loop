# From a distinction to a learning agent

## Ready · 0.3 · The Shape of Sound

Recall a pulse created in 0.2. Change its pulse width and harmonic weights while keeping frequency fixed. Overlay the old and new waveforms. Save a versioned block that reopens with the same settings. Verify the period stays fixed and old recipes still load. Give silent players a way to compare both shapes.

## Implemented · 0.2 · From Time to Sound

[Sound tests](../tests/sound.test.cjs) · [Control tests](../tests/controls.test.cjs)

1. Turn two NOT transitions into one period. Transfer a clock from chapter 01 or explore the preset loop directly.
2. Solve 120 BPM, A3 and the next octave using the slider, numeric input and doubling controls.
3. Compare a phase-normalized view with 10 ms and 1 s windows. Save and recall up to four pulse recipes.

Device QA remains open for audio, real touch and layout. See the [manual checklist](../README.md).

## Implemented · 01 · Build a clock

[Play source](../index.html) · [Logic tests](../tests/clock.test.cjs) · [Control tests](../tests/controls.test.cjs)

The first stage unlocks an opposite-phase challenge. Physical touch, audio and layout checks in a browser remain open.

**Player challenge** — Make one light blink by connecting a wire. No oscillator block is available.

1. Begin paused with one bit set to zero. A tap or keypress toggles it. Show its complement alongside it.
2. Let the player route the complement through a visible delay back to the bit. Allow disconnect, single step, run, pause and reset.
3. Draw the last eight states. Optional sound marks each rising edge. Pausing stops playback and stepping remains available.
4. Unlock the next challenge after two complete periods with the wire connected. Show which rule supplied the delay.

**Acceptance** — From zero, four steps produce 01010, including the initial value. From one, they produce 10101. Disconnecting holds the current value. Reset clears the wire, history and completion counter and returns to a paused zero. Verify both histories with sound disabled. Check touch and keyboard at 320 px width. Record the test and launch commands in the README.

## Next experiments

| Version | Player builds | Evidence of success |
| --- | --- | --- |
| 0.4 · Resonance | Two phase-shifted sources | Predict reinforcement and cancellation for matching sine waves. Plot paired samples as a Lissajous curve. |
| 0.5 · Memory | Two cross-coupled inverters | With atomic writes, 01 and 10 hold for eight steps while 00 and 11 alternate. |
| 0.6 · Patterns | Boolean filters, arithmetic and rhythms | Match XOR masks across a grid and a beat sequence. Exhaust all eight full-adder cases. |
| 0.7 · Composition | A sequencer and reusable instruments | Build a kick from oscillation, pitch decay and an envelope. Reopen its recipe from a beat. |
| 0.8 · Space | A field of local connections | Compare spatial zoom, time window and execution rate independently on the same recorded events. |
| 0.9 · Emergence | An editable cellular world | Replay a seed. Detect a translating pattern by state comparison without hard-coding a particle. |
| 1.0 · A Living Universe | Populations subject to variation and selection | Compare offspring and persistence across seeds. Retain failed runs. |

## Longer horizon

Probe a hidden gate by intervention. Train a threshold on AND and investigate why XOR needs more structure. Give an agent a predictor and compare its actions with a fixed baseline on unseen seeds. Keep self-models and subjective experience distinct research questions.

## Handoff

When completing a stage, link its tests and change, note remaining limitations and move the next concrete task to Ready. Keep only one current status per milestone.
