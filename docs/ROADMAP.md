# From a distinction to a learning agent

## Ready · 02 · Memory

Build two cross-coupled inverters with a simultaneous write and one tick of delay. Show both node traces. Verify 01 and 10 hold for eight steps, and 00 and 11 alternate. Preserve the clock as a playable first stage.

## Implemented · 01 · Build a clock

[Play source](../index.html) · [Logic tests](../tests/clock.test.cjs) · [Control tests](../tests/controls.test.cjs)

The first stage unlocks an opposite-phase challenge. Stage 02 remains a design. Physical touch, audio and layout checks in a browser remain open.

**Player challenge** — Make one light blink by connecting a wire. No oscillator block is available.

1. Begin paused with one bit set to zero. A tap or keypress toggles it. Show its complement alongside it.
2. Let the player route the complement through a visible delay back to the bit. Allow disconnect, single step, run, pause and reset.
3. Draw the last eight states. Optional sound marks each rising edge. Pausing stops playback and stepping remains available.
4. Unlock the next challenge after two complete periods with the wire connected. Show which rule supplied the delay.

**Acceptance** — From zero, four steps produce 01010, including the initial value. From one, they produce 10101. Disconnecting holds the current value. Reset clears the wire, history and completion counter and returns to a paused zero. Verify both histories with sound disabled. Check touch and keyboard at 320 px width. Record the test and launch commands in the README.

## Next experiments

| Stage | Player builds | Evidence of success |
| --- | --- | --- |
| 03 · Filters | XOR from OR, NAND and AND | All four inputs agree with the diagonal mask. Collapse and reopen the circuit without changing its outputs. |
| 04 · Arithmetic | A full adder | Verify all eight combinations of A, B and carry in. |
| 05 · Sound | A divided clock and a sequencer | The same event indices trigger a flash and an optional synthesized hit. Package the pattern as one block. |
| 06 · Local worlds | A grid with editable neighborhood rules | Replay a seed exactly. Detect a repeating or translating pattern by state comparison. |
| 07 · Artificial life | A world with variation and selection | Compare offspring and persistence across seeds. Report failures as well as successes. |
| 08 · Inference | A probe for a hidden gate | Separate observationally identical candidates by intervening on one input. |
| 09 · Learning | An adjustable threshold | Train on AND. Show why a single linear threshold fails on XOR. |
| 10 · Agency | A predictor that chooses actions | Compare reward against a fixed baseline on unseen seeds. Show failures and replay decisions. |

Later research questions include self-models and observer-relative descriptions. Keep the question of subjective experience open.

## Handoff

When completing a stage, link its tests and change, note remaining limitations and move the next concrete task to Ready. Keep only one current status per milestone.
