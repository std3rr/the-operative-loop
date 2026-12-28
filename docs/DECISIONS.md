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
