# Working on The Operative Loop

Read [README.md](README.md), [the roadmap](docs/ROADMAP.md) and [the simulation rules](docs/SIMULATION.md) before changing behavior. Consult [the asset register](assets/README.md) for media. Write project documentation in English.

## Start a task

1. Follow the user's current scope. For an open-ended development session, take the first ready milestone in the roadmap. Check recent commits and open work for overlap.
2. Describe the player action, observable outcome and smallest test that demonstrates it. Identify any primitive that the engine supplies for free.
3. Preserve unrelated work. Prefer a small branch and a reviewable diff for shared changes. Never publish private project notes, credentials or unapproved assets.

## Build and verify

- Keep the simulation independent of rendering, audio playback and wall-clock speed. Both sound and imagery read the same trace.
- When a rule changes, add a failing example first. Exhaust small truth tables. For stateful blocks, test initial conditions, feedback and replay. Check the first divergent tick when reproducing a bug.
- For playable changes, verify keyboard, touch, narrow screens, pause and restart. Keep sound opt-in. A silent player must be able to solve every puzzle.
- Keep claims testable. Distinguish an engine assumption, a constructed mechanism and an observed pattern. Record hypotheses as questions.
- Run the commands documented in the README. If a capability is missing, report exactly what remains unverified.

## Finish a task

Update the roadmap when a milestone changes. Record consequential choices and alternatives in [DECISIONS.md](docs/DECISIONS.md). Update run instructions with new tooling and the asset register with new media. Give the next contributor the changed behavior, evidence, remaining gaps and next reproducible step. Keep transient chat and private reasoning out of the repo.

## Build the assets from the process

Where practical, let players construct sounds and images from the same operations the game teaches. Keep recipes inspectable, versioned and reproducible. State which transformation maps logic to perception. A visualization or sonification is a model of events. It cannot by itself establish a physical theory.

Keep simulation step order, visual time window and playback rate independent. Test new recipes with audio off, test recall after a reload and preserve earlier chapters. Document the input domain and any simplification used to draw dense signals.

## When extending the sound bank or logic puzzles

Preserve the previous version's storage keys and test old and new fixtures after reload. Snapshots must not mutate their source. Keep a silent solution for every sound puzzle. For gate experiments, test the exact input rows and the output mask before listening. Record which observations would distinguish competing explanations. Keep audio mixing, binary decisions and simulation time separate.

## Chapter transitions

For a new gate, show a concrete use in the current lab, isolate the rule in a short interlude, then reuse it in the next construction. Reuse the player's signal wherever possible. Make standardized test inputs explicit. Verify entry from both the prior chapter and direct navigation. Stop active playback and simulation timers when leaving a chapter or hiding the page.

## Reusable logic and audio regression checks

When a puzzle packages a block, evaluate the saved wiring in the next puzzle. Test reopening, branch order, the full input domain and at least one deliberately wrong circuit. Distinguish an illustrative trace from exhaustive verification. Preserve both mute-friendly scoring and user-initiated test audio. Test a zero mask separately from a cancelled sum, and report any device playback checks that remain open.

## Language and continuity

Keep each chapter handoff short. Show what changes in the trace before explaining it. Allow direct entry and a path that uses the previous construction. Update EN07 for new Swedish text, including generated hints and accessible labels. Check language switching during a running experiment and after reload. Preserve saved recipes across language changes. Keep the masks, cursor and audio on the same step index.

## Local rules and replay

Name what the player constructs and what the simulator supplies. Explain any conversion between chapter units at the point of transfer. For field changes, test all 512 binary neighborhoods, both boundary modes, simultaneous commits and a known two-step return. Confirm that replay, display speed, history depth and zoom leave recorded states unchanged. Keep a silent, direct-entry example.

## Interpreting emergence

Keep trial selection independent of detection. Detectors should accept recorded states without a seed number or a known shape name. Include negative results, ambiguous symmetries and a third-frame check. Name the spatial scope and observation window for every claim. During the learning-path review, collect concrete points of confusion before changing the chapter order.

## Guided journey checks

Test the full sequence from the initial clock and one direct entry into each changed lab. Treat a flat signal or silence as a possible valid result. Show the data that crossed the boundary and keep demo substitutions explicit. Compare aligned field audio buffers as well as the bit patterns. Stop pending audio on hide or navigation and keep the silent controls usable.
