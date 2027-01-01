# From a distinction to a learning agent

## Studio 3.20.1 · Continuous shots

Test a single swing shot before sending a full batch. Compare arm visibility and timing with the same target. Check Safari recording times against edit.json.

## Studio 3.20 · Meaning

Shipped offline phrase estimates, optional mouth-shape evidence, timed file import, editable lyric cards, LRC export and reversible staging. Next compare against hand-labelled starts from isolated lead vocals in both languages. Report median and worst error separately for dense and sparse passages. Verify file picking, timing, audio continuity and horizontal navigation on iPhone. No measured singing accuracy yet.

## Studio 3.19 · Shot Pairs

Shipped local target crops, side-by-side previews, per-shot prompts and optional 3.6 s handles. Test one short section with both cameras on iPhone, compare the two image crops and trim the results to the same song interval. Measure tracking on matching versus mismatched subjects before attributing failures to cut speed. Imported footage with internal cuts still needs manual section boundaries.

## Studio 3.18 · Director Canvas

Section nodes now open editable character, framing, routing and expression controls. One Take renders can be placed and undone. Automated checks cover isolated edits, the 30 fps boundary between two clips and layout rejection. Next, measure decode latency at split points on mobile Safari with a real multi-camera job. Compare the rendered jaw against the vocal timeline and evaluate full expression transfer.

## Studio 3.17 · One Take

One character per job, shared section timing, camera passes, private checkpoint reuse and manual facial anchors are implemented. The next acceptance test requires a real HF GPU. Compare front and head views before and after checkpoint reload, verify frame counts against edit.json, inspect face framing during crouches and measure peak memory on iPhone. Full eye and brow transfer to the neural renderer remains open.

## Studio 3.16 · Ensemble & Multicam

Scene propagation, paired local head and body cameras, two separate avatar takes and a Kling clip list are available. Next measure actual frame drift across real-time passes on iPhone, compare skinning with different proportions and check memory during a long song. A shared stage, independent motion per character and novel cameras from a persistent LHM model remain open.

## Studio 3.15 · Neural Engine

Implemented Jobs submission, status, cancellation and result import. The first authenticated GPU run reached Gaussian reconstruction. Verify the 3.15.3 raster adapter on GPU and review the returned MP4 on iPhone. Measure startup cost, proxy compatibility, output timing and motion fidelity before selecting cheaper hardware.

## Studio 3.14 · Digital Twin

Shipped local rehearsal, experimental LHM pose export and synchronized clip review. Pending GPU validation of camera centering, anatomical left and right, wrist reversals, foot contact and seam quality. Benchmark a private job against the local RTX 5090 before enabling any paid queue.

## Studio 3.13 · Turn to 3D

Shipped automatic turn fitting. Validate on real iPhone captures with different lighting, loose clothing, long hair and turns at uneven speeds. Compare facial alignment and silhouette seams against the manual workflow. Explore independent limb depth and confidence-weighted side textures.

## Studio 3.12 · Multiple views

Shipped manual frame selection, rear texture, side depth and face calibration. Evaluate automatic view selection, silhouette quality at occlusions and independently measured depth per body part next.

## Studio 3.11 · Photo to 3D

Shipped local single-view fitting and manual alignment. Next evaluate joint seams during large bends, optional rear-view textures and sustained playback on iPhone during ZIP decoding.

## Studio 3.10.1 · Interruptible image import

Tested worker timeout, cancellation, stale completions and accepting a body during pending face analysis. Next verify actual Safari memory pressure, interrupted model downloads, rapid replacement and playback during import on device.

## Studio 3.10 · Anticipation

Shipped per-expression anticipation, curve preview, and a shared still/video chooser. A 120 BPM test compares the meter at 400 and 500 ms during seeking and simulated section recording. Test the iOS picker with HEIC and MOV and compare fast accents against the exported frame cadence on device.

## Studio 3.9 · Expression dynamics and personal dancers

Shipped instrument-driven expression layers, attack and release, plus temporary user photos for portraits and dancing cutouts. Verify on a phone with a front-facing photo, a cropped portrait, a long bass note and a snare accent. Check seek, export and reset. Future work includes occlusion handling and manual joint correction.

## Studio 3.8 · Face tracks

Shipped five face lanes, independent eye control and seven section expressions. Next compare the appearance of eyelid closure and lip corners on physical phones, including exports with fast changes and different face orientations.

## Studio 3.7 · Pulse and expression

Shipped constant-tempo 4/4 estimation and correction, a shared two-bar pad clock, nested face routing and head-follow zoom. Tests include 87–154 BPM onset fixtures and a 96 BPM ZIP import with pickup, override and recall. Next evaluate annotated songs with tempo drift, weak accents and changing meter, and compare the close-up on a physical phone during export.

## Studio 3.6 · Rhythm logic

Shipped eight-step motion loops, reusable logic tracks and a manual coincidence window. Automatic BPM and downbeat estimation remain separate future work.

## Studio 3.5.2 · Alternate hits

Shipped per-track and per-section hit selection with limb overrides and a separate 3D preset rhythm. Check opposite phases on a short section, seek backwards, then compare the exported motion with playback.

## Studio 3.5.1 · Kling

Implemented one-button section preparation, uniform or adaptive retiming, local map history and return to the source section. Generation remains an explicit action in Kling. Verify on iPhone with a saved result after reloading Canvas and reloading the same song.

## Studio 3.5 · Elastic Time

Shipped adaptive motion-reference timing and local inverse rendering. Both paths use the same transferable timing map. Next compare a straight 1.5× slowdown and adaptive stretching through the same provider. Measure missed accents separately from timing error. Check iPhone encoding, sustained memory use and motion caused by camera movement.

## Studio 3.4.2 · Mobile editing

Shipped a pinned player, time-based handles and a manual Kling handoff. Verify both orientations during playback and inspect exported boundaries on iPhone.

## Studio 3.4 · Lip Sync

Shipped local vocal classification, per-section timing, thumbnail nodes, overlapping clip exports and six puppet moves with a front-facing photo option. Automated tests cover worker inference, stem routing, seek, scene isolation, packaging and recall. Next, compare Swedish singing against hand-marked closures on iPhone, then measure encoded handles in an editor and test a front-facing reference in Kling. Recognition quality and acceptance by external services remain open questions.

## Studio 3.3 · Embodied Canvas

The face tree reaches live video and the dancer portrait. The depth-tested 3D puppet combines pose timing with controlled rotations and instrument routing. Evaluate native mobile tracking cost and compare the local spectral mouth with a trained viseme model on an isolated vocal. Score timing and shape separately.

## Studio 3.2 · Transitions

Incoming visual transitions are editable graph nodes with independent grid or stem cues. Each scene displays its own controls. Export is available directly above the graph. The next device check is a two-video morph triggered by a drum stem, followed by MP4 playback from the iPhone share sheet. Compare rendered cut times against the displayed trigger times.

## Studio 3.1 · Scenes

A song occurrence now selects a dancer, joint view, audio-driven face or local video with optional close-up tracking. The play and pause icons use matching SVG paths. Next, measure clip startup and cut timing on mobile Safari and explore applying a separate movement analysis to each source.

## Studio 3.0 · Canvas

The first graph connects song sections, movement methods, five body regions and audio tracks. The same routes drive playback and recording. Next experiments include copying a branch across returns, zoom-dependent detail and direct editing of connections. Verify Safari pinch, page scrolling, media playback after ZIP import and long-song memory use on a physical phone before expanding the graph.

## Director 2.5 · Anticipation

Prepare for a marked chorus with a controllable lookahead. Distinguish a known section boundary from prediction on an unseen stream. Next compare lead time, preparation depth and perceived alignment in real takes. Verify the default native monitor on physical iOS with a multi-stem ZIP, silent switch, headphones and interruptions. Check recording separately through Web Audio.

## Director 2.4 · Section Memory

Detect changes in sound and suggest recurring families. Attach a source movement window to each family and fit it independently to the hits on each return. The player can correct splits, labels, links and phrase choices. Next evaluate with consented recordings across genres, including instrumental drops, tempo shifts, long intros and through-composed songs. Measure boundary error separately from whether two passages belong together and whether their labels make sense.

## Director 2.3.1 · Fill entire song

Expand the chosen movement interval across the soundtrack before aligning gestures to local hits. Keep preview loop and bounce available separately. Next measure reverse video seeking and memory use with a full-length multistem mix on iPhone.

## Director 2.3 · Gesture Learning

Grouped a single take into movement families per body part. The player can inspect and blend these examples, route them to onsets and repeat a marked section forward or in both directions. Next evaluate with repeated intentional gestures at several speeds, measure false groupings and allow corrections. Test reverse seeking on real iPhone footage before promising frame accuracy.

## Director 2.2 · Movement Memory

The local gesture library now detects independent head, arm and leg accents, maps them to stem onsets or grids and recalls a single take. Test small gestures on a fixed-camera portrait clip and measure the rendered peaks separately from the time maps. Next investigate occlusion-aware limb masks, wrist and finger detail, and motion across clip boundaries.

## Director 2.1 · The Performer

Shipped local voice envelopes, face preview, WAV batches, beat anchors, a repeat window and one local preset. The owner-only Kling adapter needs deployment secrets and a live acceptance test. Next compare a single tracked wrist against the current whole-frame map. Measure beat error, background drift and loss of sharpness independently. Explore hand and finger landmarks, automatic accent candidates and a bank of repeatable gestures.

## Studio 1.9 · The Director

Local timing calibration is reproducible with the bundled traces. The stylized guide failed character detection in Motion Control. Next evaluate the textured dancer on the same eleven lifts. Retain the output, including failed matches. Verify MP4 export in Safari and compare estimated offsets to a hand-labelled timeline. For a future open renderer, test pose conditioning per latent window with a short overlap and a bounded correction before decoding.

## Studio 1.8 · Choreography

Compare a visible wrist lift and an ankle stamp against kick and snare onsets. Check the original and retimed clips on iPhone, with a missed detection and an off-grid hit. Next measure alignment residuals and compare multi-joint priorities. Verify private Space memory and timeout behaviour before considering remote integration.


## Studio 1.7 · Neural Renderer and motion timing

Compare a score peak, the target video turn and the generated expression frame. Check delayed decoding on iPhone, a long GOP clip, loss of a visible wrist and partially occluded faces. Test model memory on the device before enabling a heavier tier by default. Next compare the timing of wrist stops and direction changes across multiple joints. A change of direction can mark a beat even if the performer never stops moving.

## Studio 1.6 · Performance Score

Record a manual gesture, recall it, map it to one eye and test replay on a moving face. Measure the first source peak against the exported frame, including low frame rate and background interruptions on iPhone. Compare two mappings of the same take before exploring a neural renderer. Keep [score timing](PERFORMANCE_SCORE.md) independent of detector confidence.

## Studio 1.5 · Hybrid mouth

Compare hybrid and motion-only on a held smile and during rapid alternation. Inspect the edges, tooth brightness, closed-mouth recovery and oscillation across frames. Test Safari memory use, recording audio and sustained throughput on device. Next evaluate temporal smoothing against the loss of beat timing and estimate occlusion before extending to eyes.

## Studio 1.4.1 · Performance Transfer

Test both recorders on iPhone Safari and inside the app. Cancel sharing, retry, open the player, save to Files and inspect audio. Compare motion-only with copied texture on two local clips. Compare the raw target and a single eye while paused. Seek, restart and record twice. Verify the source audio and duration in Photos, then try a turn and a temporary occlusion. Measure frame rate before evaluating neural rendering on a cropped face. Check availability and licensing of model weights before redistribution.

## Studio 1.3 · Alternating movements and registered endpoints

Try different patterns on two regions with the same isolated drum stem. Seek across the missing kick, then repeat in tempo mode. Compare tapped previews with saved endpoints. On a physical phone test portrait crops, swapping A while B loads, manual alignment after a missing face, and side-by-side export. Next measure false triggers in sustained instruments and consider a sensitivity control.

## Studio 1.2 · Visual Instruments

Test the left and right brow on separate stems while driving the smile manually. Replace the portrait with a nonhuman subject. Position two regions, invert one signal and check alignment at both vertical and horizontal export ratios. On iPhone check the file picker, downloads and a short A-to-B clip in both directions. Compare the 16 sampled frames with the source near fast cuts.

Next verify an authorized live image edit after credential setup, including a failed request and a subject replacement while waiting. Review overlapping regions, saved instrument recipes and optical flow for large movements.

## Studio 1.1 · Metamorphosis

Compare the demo at 0, 50 and 100 percent, then try two portraits with different crops. On iPhone check the share sheet, returning with a saved image, model downloads, backgrounding and memory when replacing a photo. Assign two ZIP stems independently, switch languages during playback, seek, restart, export and check the roots at the temples. Verify failure on a landscape without a face retains the last valid pair.

Future work includes manual mask brushes, jaw and shoulder occlusion, and a user-authorized generation endpoint. Any paid API integration needs authenticated owner access, a server secret, request limits and an explicit choice to submit an image. Keep the local path usable without credentials.

## Studio 1.0 · Full body

Shipped controls cover both arms, head, body lift and sway, torso and two knees. Test on a physical iPhone with a tall still, a horizontal clip and a ZIP with kick and snare. Drag one knee for four beats. Compare its learned motion to the other knee on a later passage. Scrub across a cut, leave and reenter the frame, switch to face tracking and clear the file. Check 9:16 export with guides enabled. They should be absent from the recording.

Next measure frame delay and memory pressure on Safari. Evaluate a background plate for removing motion trails, then compare learned foot contact timing with held-out kick events. Keep per-frame visibility and prediction error visible in diagnostics.

## Studio 0.9.0 · Possession

Check Safari on a physical iPhone with a short, well-lit performance. Verify portrait and landscape framing, tracking after seeking, one face leaving the frame and turning Hair off and on. Review the saved video for lag at quick cuts. Compare Solo 01, Solo 02 and Duet. Tap each knee before and after a 90° camera turn and route Kick to one foot. Record a zoomed stomp without touching the stage during the take.

Next, measure tracking latency and mask stability on live footage. Investigate temporal mask smoothing and a pre-analysis pass for repeatable offline exports. Keep any generative hairstyle model separate from the current texture extension.

## Studio 0.8.0 · Embodiment

On iPhone, teach a left arm for four beats, release, listen through a break and compare React now with Predict on a later phrase. Check the original gesture against the trace. Record while already playing, stop recording, save and start another take. Test a portrait MP4 and a short generated clip across A–B boundaries. Verify lip and beat alignment on the saved file. Measure drift and dropped frames before promising exact sync.

Next experiment — compare regional effects controlled by tracked facial landmarks with the current full-frame shader. Evaluate motion transfer on a short reference clip separately from timing-sensitive postproduction.

## Studio 0.7.0 · Modulation

Compare both sweep demos on iPhone, then follow a synth stem with peak frequency and spectral centre. Verify that changing target preserves the first curve. Record a 9:16 take and check that the portrait is loaded before the first frame. Can a small regression model learn a movement curve from paired audio features and recorded gestures?

## Studio 0.6.1 · ZIP64

Check an unencrypted ZIP64 export with several MP3 stems in Safari on iPhone. Verify track selection, solo and independent motion after import. A generated regression fixture covers extended offsets and sizes without storing any recordings.

## Studio 0.6.0 · Motion

Test a real stem export on iPhone. Check the original ZIP naming and decoding, listen to each solo and reverse one arc. Record a 9:16 duet from A to B, reopen it in Photos and check the first and last transient against movement. Compare with a square solo recording. Browser codec availability, device memory and sustained frame rate still need physical testing.

## Studio 0.5.3 · Playback and multitracks

On iPhone, route the demo kick to the left brow and snare to the right. Check movement, lock and unlock the screen, then resume and test Restart audio. Check that the clock advances and assignments survive. For model evaluation, reserve unseen songs, compare both separators on identical mixes and listen for snare leakage on the kick track and false brow movements. Keep the shipped weights until a candidate proves useful.

## Studio 0.5.2 · Lite

Local INT8 mask estimation is the default. Keep the desktop HTDemucs experiment separate. Compare the same A–B selection using Lite and Quick. Check that the selected stems, listeners and gesture routing survive a switch. Next, measure peak memory and elapsed time on a physical iPhone, then compare reference stems from real multitrack recordings. Synthetic tests alone cannot establish performance on those recordings.

## Studio 0.5.1 · Model startup stability

Avoid heavy model startup on iOS, stream input slices to the worker and switch to Canvas 2D on WebGL loss. Verify on a physical iPhone whether the page stays active during quick separation and playback. Measure peak usage with the real checkpoint before reconsidering iOS support.

## Studio 0.5 · Recognition

Spectrogram selection, band-limited preview, full-track patch matching, sensitivity controls, timestamp audition and gesture snapshots. Optional HTDemucs worker with local inference and cancellation. The real checkpoint and iPhone playback remain unverified. Next, run the 12-second demo, confirm 22 initial hits, compare the two separation modes with isolated references, and measure device memory. Tests are in tests/recognition.test.cjs and tests/studio-controls.test.cjs.

## Implemented · Studio 0.4 · Perception

Local automatic separation, a drum subtree, per-source solo, A–B repeat, independent listener overrides and drag or tap routing. See tests/perception.test.cjs and tests/studio-controls.test.cjs. Next, compare estimates with multitracks on iPhone, check pointer scrolling, loop edges and peak memory, and evaluate whether the optional neural pipeline in DECISIONS.md improves isolation.

## Implemented · Studio 0.3 · Preferences

Two listeners share a song, learn from guided or free attention and retain 24 seconds of visible weight history. Compare equal starts and exchange memories. The Studio feedback effect has been removed. Run the Studio control and simulation tests. Next, check on iPhone with a local mix, repeated playback and a headset at low volume. Evaluate hierarchical drum separation as a separate experiment using the candidates in DECISIONS.md.

## Implemented · Studio 0.2 · Attention

Automatic focus, fixed playback controls and gesture easing remain available. The feedback reverb experiment ended with 0.3.

## Implemented · Studio 0.1

Compare a reflex, a three-period forecast and actual lookahead on one missing beat. Map audio features, aligned tracks or a bass prediction error to independent gestures. See tests/studio.test.cjs. Next, check file decoding, shader speed and audio alignment on an iPhone. Explore saving routing presets, automatic tempo estimation and independent timing per gesture.

## Implemented · 2.0 · Pattern lab

Follow one computation through a probe, gate, field, sound and short-time Fourier transform. Three guided experiments cover recurrence, loss of spatial information and extinction. Compare a pinned waveform with the current one. Import from each chapter and continue in 03, 08 or 09. Live spectral views in 03 and 04 read the main audio bus.

[Engine checks](../tests/atlas.test.cjs) · [Interaction checks](../tests/controls.test.cjs) · [Blood experiment plan](BLOOD.md)

Next device check on iPhone. Verify the default view and 320 px controls, rotate the screen, listen through a loop boundary and drag Symmetry with the live scope open and closed. Check for crackle, overload, lost playback and VoiceOver labels. Observe whether players can predict which projection hides a translation before reading the explanation.

## Implemented · 0.9.5 · Return to Phase

Test 04 → 03 → 04 via tabs and Back/Next on iPhone. Check a steady note at 90°, true cancellation at 180°, A only, a 2 Hz source previewed at 220 Hz, and a paused return. Automated tests cover simulated interruption, hiding the page and leaving during a pending resume. Physical listening remains open.

## Implemented · 0.9.4 · Smooth live editing

Continuous monitors in 02, 03 and 04 crossfade live waveform edits. The simulated audio graph checks rapid edits, final waveform, aligned starts and pending work on hide. Device check pending on iPhone 17. Try slow sweeps and rapid reversals in Symmetry, partial 2 and phase. Compare with the visual-only Fourier sum while holding a steady note. Check a slow pulse in 220 Hz preview, mute, pause, restart and chapter changes.

## Implemented · 0.9.3 · Symmetry and Fourier

In 03, reshape a loop and rebuild one cycle from harmonics 1–16. Compare a 25% sine with a 50% sine in 04 at 180°. Only the pure sine should cancel completely. Check touch, keyboard, 320 px layout, SV/EN switching and audio on a device.

## Frequency monitoring · 02 → 03

Automatic attenuation is active in 02. Listening check for speakers and headphones — sweep from a slow pulse through 55, 220, 440 and 880 Hz at low volume, then continue into 03. Check for sudden jumps and confirm mute stays silent.

## Implemented · 0.9.2 · Pattern sound

Slow playback, resumable stepping and a loop of the first detected period support close listening. The tone editor remembers separate mappings per detected class and can freeze the current timbre into the 03 bank. [Signal tests](../tests/pattern-sound.test.cjs) and [control tests](../tests/controls.test.cjs) cover repeat detection, rendered samples, playback controls and storage. Check on a phone whether the difference between Compare tones and Compare sounds is clear, and listen for transitions at all five speeds.

## Timbre editor · 02 to 03

The three routes from 02 preserve the selected frequency and open B as a variable-width pulse. All fifteen upper partials in the spectrum have controls. The [shape tests](../tests/shape.test.cjs) verify older mixes and the [control tests](../tests/controls.test.cjs) exercise live waveform updates, saving and reuse in 07. Check the two expanded slider groups on a phone.

## Playback follow-up · 03

Test **Shape and listen in 03** from each track in 07 with sound enabled and muted. Check the 440 Hz tone, a 2 Hz block at its source pitch and the 220 Hz audition on a phone. Automated checks cover both oscillator frequencies, zero volume, browser refusal and stopping on hide. Speaker output remains a device check.

## Implemented · 0.8 · Space

A hit row from 07 seeds an editable 8 × 8 field. Predict row four, then inspect the recorded steps. Change birth and survival counts or edge behavior. A three-cell example works without a song. Zoom, history window and playback speed are independent. Verify touch and narrow-screen layout on real devices.

## Implemented · 0.9 · Emergence

Import the observed prefix of an 08 run or simulate a numbered start field. Align two frames, then predict the next recurrence. Exact repeats, translations, symmetry, empty fields and negative results are covered by [detector tests](../tests/emergence.test.cjs). Touch and browser layout checks remain open.

## Implemented · 0.9.1 · Guided journey and field sound

The guided path opens at 01. Follow one pulse, its timbre, a sampled gate output, memory, a delayed comparison and a drum pattern into the field. The header arrow and the corresponding chapter action share handlers. See [journey tests](../tests/journey.test.cjs) for the sound mapping. The complete route is exercised in [control tests](../tests/controls.test.cjs).

## Ready · Observe a first playthrough

Ask a new player to proceed without verbal instructions. Record the first point of confusion and what they expect the arrow to carry. Compare the guided path with direct entry. In 08 try horizontal and vertical triples. In 09 check whether listeners can align seed 3210 and see why a silent grid is empty. Repeat on a phone and verify the controls with sound off. No observed user study is claimed.

## Implemented · 0.7 · Composition

Follow a column from A and B to three drum hits. Set AND on the kick, XOR on the snare and save the result. Import a timbre and a verified circuit. The explicit tempo transfer now starts in 02. Reopen a versioned song with its own copies of the sound and wiring. Each chapter has a short handoff and a Swedish/English switch. The [automated checks](../tests/composition.test.cjs) cover masks, offsets, synthesis parameters and saved data. Verify touch, listening and narrow screens on real devices.

## Implemented · 0.6 · Patterns

Choose gates for P, Q and Y. Inspect four-corner masks over the common AB domain. Compare editable rhythms or bring in A and M from the history challenge. Validate the entire truth table and package the three choices. Use the resulting function in a half adder and reuse two half adders in an eight-case full adder. Both OR and the verified XOR work on the reachable carry pairs.

## Implemented · 05b · State and history

Mark changes in one eight-bit input under two different initial states. Carry the input and delayed row into the builder. Both the prediction and the reference can be auditioned.

## Playback follow-up · 04 and 04b

The interlude now has independent A, B and Y rhythm playback, a source-sum control and an independent 440 Hz test beep. The phase lab has the same test beep. The automated [control tests](../tests/controls.test.cjs) exercise scheduling and stop behavior. Real speaker, touch and narrow-screen verification remain open.

## Implemented · 0.5 · Build a Memory

Players close two independent paths, step or run the loop, and write both bits at once. The challenges require an alternating run followed by the two stable states. Each must last eight consecutive connected transitions. Writes, disconnections and resets clear the run counter. An open input simply holds its value.

## Implemented · 0.4 · Phase, interference and resonance

The scope compares two copies of a block, their sum and the paired samples in an XY diagram. The resonance experiment models twelve impulses in a damped oscillator. Its twelve magnitudes now control the selected phase sound. Check half and whole cycles, phase cancellation, the highlighted bar and steady playback on a phone. The optional 04b interlude carries the selected source and phase into eight sampled comparisons. Its two-angle test distinguishes XOR from OR. Players can enter each chapter directly.

[Signal and state tests](../tests/phase-memory.test.cjs) · [Control tests](../tests/controls.test.cjs). Physical audio, touch and narrow-screen layout still need device checks.

## Implemented · 0.3 · The Shape of Sound

[Shape and gate tests](../tests/shape.test.cjs) · [Control tests](../tests/controls.test.cjs)

Players can open a pulse, hold the rate fixed and edit the waveform, duty cycle and partials. The original and edited curves share a phase scale. Eight versioned sound blocks are available locally. A bonus gate selects which of eight steps trigger the edited sound. A mystery gate requires a discriminating observation before accepting an answer.

## Learning path · from sound to logic

1. **Hear a rule.** Use the 0.3 bonus to compare AND, OR and XOR at fixed pitch. Point to a specific step where the outputs differ.
2. **Design a probe.** Change duty cycle to distinguish a hidden OR from XOR. Require evidence at input 11. Keep a silent path through the puzzle.
3. **Build the rule.** In Patterns, remove the XOR block. Ask players to reconstruct its rhythm from OR, NAND and AND. Reveal the four-cell mask alongside the timeline so they can test every input pair.
4. **Remember a pattern.** After Memory, use the previous bit as an input and compare two runs that share current inputs but differ in history.
5. **Teach a machine.** Label examples, let a learner propose a rule and ask which missing input would falsify it. Hold out 11 when training on OR and XOR. A perfect fit on the three other cases cannot choose between them.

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
| 1.0 · A Living Universe | Populations subject to variation and selection | Compare offspring and persistence across seeds. Retain failed runs. |

## Longer horizon

Probe a hidden gate by intervention. Train a threshold on AND and investigate why XOR needs more structure. Give an agent a predictor and compare its actions with a fixed baseline on unseen seeds. Keep self-models and subjective experience distinct research questions.

## Handoff

When completing a stage, link its tests and change, note remaining limitations and move the next concrete task to Ready. Keep only one current status per milestone.

### Director 1.9.1

Check the frame reader on mobile Safari with photo-library files and low power mode. Compare timing from the fixed-camera fallback and pose mode against hand-labelled clips. Test camera motion separately.

### Director 1.9.2

Verify the recording handoff on iOS Safari, a saved video reopened without the original tab and a silent ragdoll JSON. Compare source control peaks, manual annotations and estimated arm lifts. Check that the selected subject and A download stay current when B is replaced.

### Director 1.9.3 · Puppet to dancer

Implemented shared pose replay, photo guide export, joint dragging and adjustable gravity. Next test an asymmetric hand flick and a foot stamp on iPhone, compare both guide exports with the same Score and check recognition and timing in Kling separately. Test overlapping hands and large hip translations for seams and clipping.

### Director 1.9.4 · Batch

Shipped local multi-source preparation, clip previews, per-file checks and ZIP export. Next verify recording and Files sharing on iPhone, compare fixed time cuts with low-velocity cuts, and evaluate separate timing offsets for feet and hands across repeated renders.

### Director 2.0 · The Impossible Dance

Released three-way batch plans and a local comparison player with measured and synthetic modes. Next replicate each method across seeds, test Flash separately, and include smaller controlled head and foot impulses at multiple frame rates. Validate iPhone playback and ZIP exports before assuming frame accuracy.
