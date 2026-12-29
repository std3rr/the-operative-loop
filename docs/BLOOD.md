# Blood feasibility experiment

The playable 2.0 build uses JavaScript and Web Audio. No Blood compiler was available in the development environment. No Blood build or speed comparison has been verified. The [upstream project](https://github.com/anomalyco/blood) identifies ui.web as its browser package.

## First slice

Start with a pure operation that accepts 64 bits in row-major order, birth and survival digits, a wrapping flag and a frame count. Return all frames, including frame zero. No audio, wall clock, display or randomness belongs in this operation.

Use the default gate row 00011100 in the fourth row of an otherwise empty 8 × 8 grid. With wrapping B3/S23, the live indices at t0 are 27, 28 and 29. At t1 expect 20, 28 and 36. At t2 expect the original three cells. Repeat with empty input and a boundary-crossing pattern. Compare all 512 local neighborhoods under both boundary modes to the existing space tests.

## Expansion criteria

Compare the first divergent frame before studying performance. Then reproduce the two projections in [the atlas tests](../tests/atlas.test.cjs). Preserve field period two and sound periods two and one. For a numerical check, a unit sine at 375 Hz sampled at 12 kHz peaks at bin 16 of the 512-point analyzer near 0 dB. Only evaluate a browser port after measuring input latency, audio interruptions, cold startup and offline loading on the same device. Keep the existing saved-recipe schema and silent path.
