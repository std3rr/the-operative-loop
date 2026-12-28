# Decision log

## 001 · A clock built from delay

**Initial design.** Use explicit one-step delays for the first puzzles. Players can count events and compare traces by hand. A hidden periodic animation would obscure the source of the pulse. This model assumes an ordering of updates. It demonstrates how to construct a time reference within that order.

## 002 · One trace, multiple views

**Initial design.** Derive lights, sound and masks from the same simulation. Independently animated views can drift and make an invalid circuit appear correct. Test by replaying the same inputs with sound on and off.

## 003 · Keep the model inspectable

**Initial design.** A compact block retains its implementation. Test every input of small combinational blocks and replay sequences for stateful ones. Output equivalence alone cannot establish that two circuits share an internal mechanism.

## 004 · Portable first release

**Adopted in v0.1.** Keep CSS, the pure state transition functions and the browser controller in separate sections of one HTML file. This supports offline play and direct static hosting. Node tests read the same code. Reconsider separate modules as soon as the memory stage needs reusable components. Sound is a short synthesized click triggered by a rising edge. No recorded assets are required.

## Open choices

- Select a code license separately from permissions for media.
- Evaluate 3D when it improves a specific task.
- Specify neighborhood, boundary and update order before comparing cellular worlds.

## Entry template

Identifier and title · status · question · choice · alternative considered · consequence · verification or reason to revisit.

## 005 · Reuse the clock for sound

**Adopted in v0.2.** Derive a cycle from two NOT transitions and let Web Audio synthesize its periodic waveform. Running a browser timer for every transition would couple pitch to UI scheduling. The graph and sound use the same harmonic weights. The reference tests compare the plotted curve to an explicit cosine sum. A zoom change leaves pitch unchanged.

## 006 · Assets as recipes

**Adopted in v0.2.** Store pulse parameters rather than rendered audio. A player can inspect and reconstruct the rate. Retain four local recipes with a memory-only fallback. Future waveform editors should version their recipe and preserve the ability to load this one. Spatial patterns and procedural instruments follow the same principle when feasible.
