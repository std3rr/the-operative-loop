# Decision log

## Studio 3.20.1 · Continuous shots

A lyric line changes choreography independently of the recording boundary. Continuous full-body shots use song time across rows, skip transition effects and divide the song evenly within the chosen cap including handles. Swing uses opposite outward arm offsets to keep the trailing elbow clear of the torso. This is a preset correction, not collision detection.

## Studio 3.20 · Meaning

TXT alignment scores ordered segments of 40 ms vocal activity using line length, gaps, energy valleys and optional broad HeadAudio viseme counts. It estimates phrase starts without recognizing words. Backing voices, breaths and sustained notes can shift boundaries. LRC and SRT starts bypass inference. SRT ends guide line playback, while scenes run until the next cut. Local Swedish and English keyword rules suggest existing movements, expressions and camera zooms. Unmatched lines alternate body and portrait. Repeated lines share a family. Applying all creates a new section map with a separate instrumental lead-in. Draft timing changes require reapplication. No text or audio is uploaded for analysis and no external generation is requested.

## Studio 3.19 · Shot Pairs

The motion performer and target identity are independent. One local target covers the whole batch, including both cast slots. Fit the full photo, or crop around a manually selected center using camera zoom and a portrait correction factor. This is a framing estimate, not face detection. Extend short shots inside the song using the existing forced scene clock, preserving edit points and speed. Keep the unpaired and quick export paths unchanged. No target is sent to a service or included in the repository.

## 3.18 · Separate editable controls from rendered footage

Keep one section state shared by graph, compact inspector and detailed controls. Preserve song time when switching to rendered media. Link the selected camera by frame numbers in edit.json and reject gaps or changed section boundaries before committing any changes. The alternate approach of matching files by name alone loses timing when multiple cuts share one section. Retain the original checkpoint for future motion edits. A flattened clip can be reframed or tracked with Possession.

## Studio 3.16 · Ensemble & Multicam

Make camera and performer export overrides temporary. Each take uses the same song intervals and handle settings. Rendering them sequentially avoids running four WebGL renderers on a phone. MediaRecorder can drop frames, so the common edit plan does not guarantee frame-identical recordings. Keep figures in the current tab and write only the slot letter to metadata. A cancelled batch retains completed clips in the list. Keep the existing manual Kling handoff and never submit an export for paid generation.

## Studio 3.15.2 · Render failures

Keep the first observed private job failure visible after HF finalizes the job. Reuse the local matte to avoid a second segmentation model download where possible. Keep the upstream mask path for clients without a matte. Smaller animation batches trade extra calls for lower peak GPU demand while preserving the motion timeline.

## Studio 3.15 · Neural Engine

Separate the isolated HF connection form from Canvas. Seal the session to the authenticated user. Require a second explicit action for GPU billing. Use an authenticated port and a per-job capability, a fixed runtime image and an acknowledged result transfer. Keep the offline kit as an independent route.

## Studio 3.14 · Digital Twin

The local preview and LHM inputs share one sequence of pose commands. Export SMPL-X joint rotations directly from directions to avoid tracking the control video a second time. Rest axes are idealized. Fingers and expressions stay neutral. A numerical round trip tests the coordinate conversion only. Record neural output quality only after actual inference.

## Studio 3.13 · Turn to 3D

One local pose worker processes independent frames sequentially. Release each bitmap and terminate the worker before loading facial landmarks. Rank candidates using time, projected shoulder width, visibility and orientation. Fit cross sections to segmented clothing and hair, adjust head and torso depth from side spans, and refine front relief from face landmark depth. Back geometry and UVs use reversed limb correspondence. Extend confident interior colors into uncertain areas with a multi-source flood fill. This approximates hidden surfaces. It cannot infer exact patterns under occlusion, reconstruct hair strands or simulate cloth. Test with node --test tests/turn.test.cjs and verify real mobile capture separately.

## Studio 3.12 · Multiple views

Mirror both limb correspondence and ring position when projecting the reverse texture. Use thorax thickness relative to torso length for a global depth multiplier. The section depth slider remains a relative trim. Transform measured landmarks through the original image when the crop changes. Suppress animation on uncalibrated portraits instead of borrowing demo coordinates.

## Studio 3.11 · Photo to 3D

Pose landmarks and silhouette samples fit ten textured volumes to the existing robot joints. Projected front colors approximate the unseen surfaces. The rear head uses estimated hair color. Expect seams at elbows, hands and in profile. A manual template bypasses unavailable pose models. WebGL failure falls back to the robot or joint view. Keep the image, landmarks and mesh in memory only. Test simultaneous audio import and pose failure as well as manual edits and score round trips.

## Studio 3.10.1 · Interruptible image import

A pending still must not lock the transport. Decode has a 10 s deadline. Pose and face run sequentially in disposable vision workers with 20 s and 15 s limits respectively. Partition the 768 px working image in short slices and check cancellation between them. Preserve the last accepted figure until commit, ignore superseded jobs and allow early acceptance. No automatic main-thread model retry on worker failure. This trades detail at high zoom for lower working memory.

## Studio 3.10 · Anticipation

Positive lead uses a smoothstep ramp ending at the source onset and exponential release reaching 10% at the chosen release time. Evaluate the stronger of the upcoming ramp and preceding tail to avoid early saturation. Use binary search in the sorted hit list and song time for repeatable seeking. The mix uses the existing local onset detector. Zero or absent lead preserves the original RMS response. No audio or mouth timing is advanced. Individual peaks are subject to competing expression weights, onset detection accuracy and display or export frame sampling.

Dispatch the shared media picker by MIME type with extension fallback for untyped photos. Keep separate image and movie state so either input can be replaced without clearing the other.

## Studio 3.9 · Expression dynamics and personal dancers

Measure each audio source in 10 ms RMS bins normalized to its active 95th percentile. Synthetic pulse and logic tracks drive 80 ms gates. Cache the one-pole envelope by source and settings. Attack and release specify time to cover 90% of a step change. Sample the curve by song time, including after seeks. Scale combined weights above one to preserve relative contributions. Keep the existing constant expression for older scores.

Use the existing local MediaPipe models sequentially for pose segmentation and a cropped face scan. Split a full silhouette into ten overlapping rigid layers, rotate in the source joint frames and composite the face in head coordinates. No generative fill is applied. Use a portrait when full pose is unavailable. The image is session-only and the global swap does not modify the stored choreography.

## Studio 3.8 · Face tracks

Store the new eye lanes at indices 5 and 6, keeping existing face route indices intact. Reuse the same trigger masks, beat grid and sources as the head tree. Compute the base expression plus signed lane responses at song time. Speech aperture remains separate. The photo and tracked-face shader uses local image deformation, including a nose lift. Drawn faces and 3D puppets approximate the same cues with geometric controls. Old scenes default to neutral. No new models or media assets are required.

## Studio 3.7 · Pulse and expression

Scan 60–200 BPM for weighted circular concentration of onset phase. Favor percussion, score four possible downbeats using onset energy and backbeat evidence, and flag ambiguous accents. This estimates a repeating phase under a constant 4/4 assumption. Weak or sparse input leaves the grid manual. Corrections persist with the score.

Assign each onset to its nearest quarter note before gating motion. Preserve its time, leave audio untouched and keep phase through section cuts. Apply XOR and other gates before the pad mask. A missing grid preserves legacy onset counting. The body branch reuses the current vocal, visemes and face mappings while retaining independent limb routes. The photo rig composites the existing portrait in bone space before drawing arms. The puppet moves its own geometry and camera. No extra inference model or uploaded media is required for rendering.

## Studio 3.6 · Rhythm logic

Merge two sorted onset streams before applying the eight-step loop. Pair each onset at most once with the next available onset within the inclusive 0–150 ms window. Keep the earlier time and stronger energy for a pair. XOR excludes pairs, AND keeps only pairs, OR emits pairs once and keeps singles. A minus B keeps only unmatched A. Logic tracks can reference previous tracks and have no audio buffer. Recall requires the same source tracks.

## Studio 3.5.2 · Alternate hits

Index triggers by time within the section instead of advancing a counter on each render. This keeps phase stable across seeking and repeated frames. A limb can override section defaults. Filter the motion triggers independently of audio playback and transition effects. Older scores default to all hits.

## Studio 3.5.1 · Keep the original duration

Retain the source range including handles and map the full returned duration onto it. Uniform mode uses the same inverse renderer as adaptive mode. Default to 1.5 times duration for the shortcut and keep adaptive timing selectable. Recall maps locally and confirm scene replacement because filenames and durations cannot prove which performance was rendered. No implicit uploads or credit spending.

## Studio 3.5 · An invertible clock per motion take

Use global and local luminance changes above a noise floor to score consecutive low-resolution frames. Adapt thresholds to the clip, spread peaks over adjacent poses and scale only the added time to fit the limit. The resulting strictly increasing piecewise linear map converts source time to reference time. Reference rendering samples its inverse. Returning footage samples the forward map with a duration ratio. Each render reads from the original clip for that pass, without accumulating playback-rate error.

A small AVC writer packages timestamp-ordered WebCodecs access units with a single sample table and no audio. It rejects reordered frames. Test with known frame indices before evaluating visually. A provider may invent or omit gestures even when our clock round trip is exact. This version addresses timing only. A future local warp would need consistent masks and occlusion handling.

## Studio 3.4.2 · Keep the player mounted

CSS repositions the same drawing surface and transport. A saved pin choice overrides the short landscape default. Milliseconds convert to song seconds once in the clip planner. Prioritize requested handles over an incompatible split limit. Keep the final upload and credit decision in Kling.

## Studio 3.4 · A shared mouth timeline and clean section cuts

The chosen mono stem runs through a local HeadAudio processor in a worker. Cache one byte per 16 ms hop on the track. Time lookup includes two hops of lead for classifier smoothing and an adjustable offset. Interpolate adjacent classes into aperture and spread. All three renderers read this trace independently of display frame rate and mix volume. The upstream model uses synthetic English speech. Swedish singing and separated stems require listening tests.

Section export pins a scene and its routes across handles, skips transition composition and records the existing canvas and mix. The edit list stores intended song times. MediaRecorder provides browser-native encoding with approximate timing. A future offline encoder could guarantee exact frame counts. The photo variant projects a 3D rig onto existing front-view texture pieces, limiting turns to avoid exposing missing surfaces.

## Studio 3.3 · Reusing Possession

Use the original readFace anchor layout, face detector and fragment shader. Additional voice uniforms default to zero in the standalone editor. Scale video frames to a maximum 960-pixel edge before face processing. Preserve the unmodified source if tracking fails. Keep facial controls local to each occurrence. Derive mouth shape from a fixed PCM window so scrubbing does not require replaying an audio worklet.

Build the puppet from articulated 3D solids under perspective projection and depth testing. Keep segment lengths fixed when rotating. Separate camera-facing gesture data from authored depth, twist and spin. The browser does not need to fetch a character model. Existing demo assets are reused without new media files.

## Studio 3.2 · Transitions and scene properties

Store the incoming edge on each occurrence. Compute one visual schedule whenever tracks, cues or sections change. Keep the musical timeline and movement clocks running independently of a delayed cut. Both layers share the pose for that musical instant. Each clip has a separate muted player and local in point, including when a file repeats. The live stage, previews and recording use the same composite. Reuse two offscreen surfaces during blends.

Render the property tree from the active method. Retain hidden routes when switching methods. Export uses local MediaRecorder with format negotiation and the existing share and download helper. Tests cover timing, fallback, independent brow assignments, recall and a simulated recording. Browser-specific recording and sharing still need hardware verification.

## Studio 3.1 · Visual sources per occurrence

Scene selection is independent of gesture routing and phrase identity. Preserve the song transport on every cut. A local video is muted and follows elapsed time within the section. Keep only the current and upcoming scene videos loaded. Save file metadata and scene settings locally, then ask for the files again on reload. Face tracking is opt-in. The manual crop works without a model.

The demo exercises three rendering paths. Tests cover section boundaries, clip offset and repeat behavior, saved face routes, muted playback and releasing video resources. Device-level decoding and tracking performance require a real browser check.

## Studio 3.0.1 · ZIP playback

Prefer the decoded buffer in Web Audio on both phones and desktops. Keep a second local WAV path for a direct comparison. Use the context clock for Performer and Canvas and keep the A/B transport on the video clock. Measure output just before the destination. Never advance the song automatically to avoid silence. Expose that jump as an explicit action.

## Studio 3.0 · Occurrence routing and monitor ownership

Store the section method and per-limb overrides on the timeline occurrence. Family identity still controls phrase memory. Resolve inherited choices when rebuilding the song and reuse each limb/track plan across sections. The graph is a structured editor for those routes. Arbitrary signal wiring is outside this version.

Use one native audio element for the two Director previews. Decode before the play gesture so playback can start directly from a tap. Monitor all decodable tracks by default, even when the voice is silent. Keep WAV extraction separate. Changing the import invalidates outstanding decodes. Test transport labels, a silent vocal with a non-silent second stem, pinch geometry, branch inheritance and saved route isolation.

## Director 2.5 · Lookahead and monitor output

Use the section map to read the next opening pose and the direction just after it. The pose calculation is a pure function of song time so scrubbing, replay and capture use the same path. A repeated-family filter approximates familiarity. It does not infer a future boundary from a live microphone.

Build one peak-limited local mono monitor mix. A silent stem should not attenuate the others. Read stem features before monitor normalization. Prefer the device media player on iOS for forward song playback and use its clock for the visuals. Web Audio drives recording and short clip loops. Offer explicit switching and show a source meter. The meter cannot prove that the operating system routed audio to a speaker.

## Director 2.4 · Separate section identity from its musical label

Use local signal features and explicit families. A family owns the slice of the player's movement. Renaming a family affects its suggested movement energy and leaves links intact. A manually selected phrase overrides the energy choice. Keep edits in the existing local preset and check stem metadata plus onset summaries before restoring the section map. This approximate match is not a unique track ID.

Rebuild the local source clock at every section boundary while audio stays continuous. Return variation is a small deterministic limb rotation with a tapered envelope, independent of the learned gesture blend. Dancer and Joints ease into new phrases over 160 ms. Video keeps the cut because two different sets of background pixels cannot be joined by the pose renderer.

## Director 2.3.1 · Song time owns the edit

Plan unmodified motion passes first, then solve the time map separately per pass and body part. Map clip accents into reverse order before matching on return passes. Lock turn boundaries, including the final truncated interval. Keep the soundtrack clock continuous for repeated and learned gestures. Do not copy or reverse source media. Use the longest loaded stem as the endpoint to preserve the shared arrangement even if a shorter solo stem ends earlier. Muting does not change the duration.

## Director 2.3 · Learning from examples and independent clocks

Use phase-normalized trajectories and local segment angles for transparent, on-device grouping. Keep singletons visible and require two examples to vary. Seed the blend per hit to make scrubbing and repeated playback reproducible. Mix directions on a circle to handle angle wrap. Keep the existing memory key and load 2.2 presets with learning disabled.

Transport has a forward audio position and a body position. Bounce reflects the latter on alternate passes. Learned gestures remain driven by forward hits so accents still address the intended syllable. The A view shows the unmodified body clock. Export is bounded to one cycle even when preview loops indefinitely.

## Director 2.2 · Local limb time

Use five source clocks with separate onset assignments. At output time t, keep the current torso and attach each sampled limb relative to its current root. This gives independent timing in pose space. Use the existing photo rig to inspect motion independently of video quality. The optional local video warp is bounded to limit background damage. Prefer explicit stem selection to guessed instrument separation. Keep the saved memory local and exclude media.

## Director 2.1 · Keep vocal time independent

Voice runs on the audio clock. Quantization changes the mapping from output time to source frame. A repeated motion can therefore occur under a different syllable. Manual anchors make timing inspectable before testing per-joint synthesis. Keep private recordings out of presets. Batch locally and require separate confirmation for each external face analysis and generation.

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

## 007 · Fixed pitch and editable timbre

**Adopted in v0.3.** A reference and an editable snapshot share the same frequency. Use the same signed Fourier coefficients for the ideal scope and Web Audio. Keep the current oscillator running during A/B comparisons. Peak scaling reduces clipping risk but does not guarantee equal perceived loudness. Keep v0.2 records intact in their own bank.

## 008 · A gate as a playable experiment

**Adopted in v0.3.** Apply logic to two short binary timing masks. A high output opens a brief gain envelope for the selected sound. This makes truth tables inspectable without conflating a gate with addition of audio samples. Randomly choose OR or XOR once per mystery round and keep it fixed as the player intervenes. Require at least one simultaneous high in the current probe before scoring.

## 009 · Gates as interludes

**Adopted in v0.4–0.5.** Keep auditory gate experiments in the timbre lab. Give the transferable Boolean rule a short independent interlude before it becomes a building block. Carry the waveform and phase into the interlude, label any standardized probe and allow direct navigation. One sound question can motivate a logic experiment without making hearing a prerequisite.

## 010 · Separate resonance, superposition and storage

**Adopted in v0.5.** Summing delayed copies demonstrates interference. Repeated forcing of a damped oscillator demonstrates resonance. Crossed NOT gates with an explicit one-step delay demonstrate bistability. Avoid implying that resonance or a property of the audio renderer is required for memory.

## 011 · Transfer a circuit rather than a label

**Adopted in v0.6.** A verified XOR retains all three gate choices. Reopening it reconstructs the exact branch order. Reuse its evaluator inside both adders. Compare numeric outputs across the complete input domain instead of prescribing a single layout. The carry combiner is a useful case where two different functions fit the reachable data.

## 012 · Make silence diagnosable

**Adopted in v0.6.** Navigation stops chapter audio. The gate interlude provides its own playback controls. A constant test beep separates device playback from cancellation and zero masks. Scheduled rhythm events use audio time. The UI playhead samples that clock independently.

## 013 · Carry the construction across chapters

Use a short question or observation above the experiment. Keep the full signal path visible in 07. Players can bring their own inputs, tempo and sound into a working example without completing every lesson. Copy the recipes on save so later changes to the bank cannot rewrite a song.

## 014 · Keep language separate from the simulation

Use Swedish source labels and an English dictionary for visible text, live feedback and accessibility labels. Preserve the active controls when changing language. Store the preference separately from all versioned data. Test new dynamic phrases in both directions.

## 015 · Distinguish alternation from tempo

The player closes a feedback path in 01. The simulator supplies step duration. The old shortcut silently treated that duration as an eighth note. Retire it. Offer an explicit one-pulse-per-beat mapping in 02 and retain independent tempo in 07. Existing saved BPM values remain valid.

## 016 · Turn order into adjacency

The same eight bits identify successive moments in 07 and neighboring positions in 08. Keep the source row orange, label its time trace and let the player predict one update. The grid and its neighborhood are assumptions supplied by the game. A returning pattern is an observation within that model.

## 017 · Make a claim about identity inspectable

Start with equivalence of complete fields under translation. This needs no shape library, bounding boxes or hand-assigned particle labels. It deliberately misses some local motion. Distinguish a unique offset from a symmetry and exclude empty frames. A recurring configuration cannot establish continuity of an individual.

Let the player align two frames, see residual differences and test the offset on a third. Keep examples of failure alongside successful runs. If local tracking is added later, require explicit rules for splits, mergers, boundaries and occlusion.

## 018 · Follow one construction across the labs

Keep a guided path and direct tabs. Show concrete values as they cross a boundary. Preserve constant rows even when the resulting rhythm is silent. Offer an explicit alternative. The two memory cells hold two bits while the game retains the longer recording separately. Make this distinction visible in the transfer.

## 019 · Listen to the geometry

Map position to onset, pitch and stereo placement. A horizontal triple becomes a sequence and its vertical successor becomes a chord. Reuse the same mapping for both sides of an alignment. Listening offers a hypothesis that can be checked against the exact 64-bit comparison.

## 020 · Separate shape recurrence from audible recurrence

Keep spatial scans available for exact alignment. The second comparison uses the chosen sound mapping, which can discard position. Use two recorded cycles for the audible return measurement and avoid claiming that a short observation proves indefinite recurrence. Save one frame as a conventional 03 sound block so the player can reuse it in 07.


## 0.9.3 · Symmetry is a construction parameter

A spectrum edited by hand need not match any single preset symmetry. Keep the last construction setting visible while redrawing B from the actual coefficients. Choosing a new symmetry clears overrides. Reset mix restores the chosen symmetry. Keep the Fourier comparison visual so changing N cannot silently alter a saved block or a playing track.

Older version 3 non-pulse blocks could retain an unused pulse width. Only apply a non-pulse warp when the optional warp flag is true. Unmarked blocks reopen centered. Pulse widths and storage keys stay unchanged. The phase challenge checks the resulting spectrum for upper harmonics before accepting a pure sine.


## 0.9.4 · Smooth live waveform edits

Replacing an audible periodic wave can cause a discontinuity at the current phase. Use two synchronized slots and linear gains summing to one so identical waveforms maintain the same level. Bound the work during fast drags by replacing a pending edit with the latest settings. This trades a short monitoring delay and one additional oscillator for smoother transitions. Automated checks cover scheduling and cleanup. Actual device dropouts require a listening test.


## 0.9.5 · Remember listening across a visit to Timbre

Stop the old audio graph on navigation and remember active Phase playback for a direct visit to Timbre. Rebuild the graph on the return gesture. Respect pause, mute and page hiding. An unchanged tab visit preserves the Phase source. Next explicitly transfers B. Preserve the angle and cancellation because silence at 180° can be the intended observation.


## 2.0 · Let a change of representation become a puzzle

Start with an observable two-step return. Hold the underlying field constant and change only its reading. Players can demonstrate that identical sound does not imply identical state. A waveform contour and a magnitude ring make phase and harmonic strength visible separately. Use the original chapter engines for both the guided experiment and chapter handoffs. Imports are explicit snapshots. The mapping attached to an exported 09 run belongs to that run and does not replace the player's saved class mapping.

Keep the offline HTML release and its audio graph. Evaluate a possible Blood implementation against identical deterministic inputs before changing the browser runtime. See [the comparison plan](BLOOD.md).

## Studio 0.1 · Let players assign causes

Keep Studio beside the pattern lab so a musical experiment can run independently of chapter state. Make the prediction error a routable signal in its own right. Compare the same silent beat under three modes. Manual BPM keeps the tested interval visible. Independent instrument control uses local synchronized stems, since overlapping filters cannot reliably recover isolated instruments. Keep imported samples out of storage and source control.

## Studio 0.2 · Make selection visible

The gaze, rim color and default nod share the selected channel. Separate the score from the amplitude so a missing beat can attract attention without inventing sound. A manual lock gives a comparison against Auto during the same playback. The model is a deterministic heuristic, with no training or claim of awareness.

Use a persistent transport inside Studio. Live edits keep the source playing and reverb gains ramp over 24 ms. Tempo and lead analysis waits 90 ms after the last edit. Loading a new mix, changing to the demo or hiding the page stops playback. Studio and the chapter player remain separate pages. Give Look ahead explicit future access for interpolation and keep the other curves causal on the prepared envelopes.

## Studio 0.3 · Separate attention from preference

Expose a deterministic intervention with two initial listening histories and identical learning rules. Swap just the learned weights during playback. Preserve history charts and keep guidance visible. Do not assign a hidden, permanent favorite to either listener. Tests compare equal histories, brief convergence, silent guidance, freeze and exchange.

Remove the entire Studio reverb path after a sustained tone was reported. Each play uses one buffer source, one compressor and a master gain with no feedback connections. Demo repeat is on. A newly loaded mix plays once by default. Consider a finite impulse response with a bounded tail in Space and Emergence separately.

### Candidate stem tree

Evaluate [HT Demucs](https://github.com/facebookresearch/demucs) on a full mix, then [LarsNet](https://github.com/polimi-ispl/larsnet) on the drums only. Keep the parent drums available. LarsNet groups toms together, crash and ride together, and open and closed hats together. The pretrained weights have a CC BY-NC 4.0 license. Check licensing and compare onset timing and leakage against isolated recordings before integration. Studio 0.3 only accepts two user-supplied aligned tracks. It neither downloads models nor sends audio to an inference service.

## Studio 0.4 · Keep listening and driving motion independent

The first tree uses a local, deterministic spectral estimator so that the demo and imported music work without a model service or uploading media. No Demucs or LarsNet weights are distributed. The tree labels describe intended sources, with explicit uncertainty on the page. Audition a stem, then restore the mix while leaving its motion active. A/B boundaries are independent of instrument tracks A and B. Pointer capture supports a drag to a named gesture and the same controls accept a two-tap or keyboard alternative. The two dancers can follow different instruments while the user hears a third.

A future quality comparison needs real isolated references, timing and bleed measurements, mobile memory checks and a license review before offering neural separation. The synthetic reconstruction test checks conservation, not perceptual isolation.

## Studio 0.5 · Match before assigning

Separate audition from assignment so the listener can check a hit before using it as a cause of movement. Keep each assigned signal in memory even when a new template is drawn. A similarity threshold and a temporal exclusion window make false positives and close repetitions inspectable. Pitch or time-warp invariant matching is deferred.

Offer an opt-in HTDemucs download alongside the fast signal estimator. Leave quick estimates active until a complete inference succeeds. A separate worker allows cancellation. The bundled tests verify the adapter using synthetic stereo outputs and simulated success and failure messages. They do not execute the external checkpoint. The next verification must measure runtime, peak memory and source leakage with the real model on target browsers.

## 0.5.1 · Black screen on model start

The entire page went black after the download reached 100 percent. The transition from download to model initialization is the leading suspect. No device log established whether WebGL loss or page termination occurred. Pause HTDemucs on iPhone and iPad while retaining quick estimates and imported stems. Switch a lost WebGL canvas to 2D and request a new frame. Desktop model loading now reads a known-size download into one buffer and requests bounded audio slices only after initialization. The decoded track, output stems and model still require memory. A three-minute inactivity timeout terminates stalled workers. Simulated tests cover these device and rendering paths without the real model.

## 0.5.2 · Small local model for mobile

Train a compact six-mask network on generated signals. Bundle signed 8-bit parameters with the app and use standard JavaScript arithmetic. Lite avoids initializing the large ONNX runtime and model on iOS. The desktop option remains available. Keep Quick for comparison and worker failure recovery. The [evaluation](LITE.md) compares both actual JavaScript paths and states why real multitrack validation is still required.

## 0.5.3 · Use the audio clock as evidence of playback

The demo showed Pause with a stationary clock after routing kick and snare to opposite brows. The device cause is unknown. Check elapsed audio time every 1.6 seconds during playback. When it stops advancing, retire the context, preserve position and routing, and invite a new user gesture. Ignore stale resume errors. Tests simulate both a stationary clock and a pending resume.

Split local recordings by song before augmentation. Each training target comes from the same scaled sources as the input mix. Keep recordings and candidate weights private and separate from the published browser bundle.

## 0.6.0 · Motion

Keep eight motion channels across styles. Invert the interpolated unit value before applying strength. An explicitly disabled route stays off. Microscope uses a double membrane, transmitted light and moving vacuoles. It is an artistic visualization. Orbits maps the first two channels to opposite halves of a ring family. Both models reuse the existing audio clock.

ZIP imports use channels 11–17 as independent named stems. Decode entries sequentially and retain mono signed 16-bit samples. Skip separation and derive the listening mix and motion envelopes from the same material. Equal durations cannot establish synchronization. The user supplies aligned starts.

Capture the existing canvases at panel resolution and the post-volume audio bus through MediaRecorder. The duet stacks in portrait and sits side by side otherwise. Stop at a transport change, a hidden tab or the first recording limit. The limit bounds recording length. Actual frame pacing and codec support depend on the browser. Node tests use a simulated recorder.

## 0.6.1 · ZIP64 exports

Some audio apps always use ZIP64, even for small archives. Resolve directory offsets through the locator and extended end record. Read per-entry extended values only for fields marked as missing in the standard header. Keep the existing size limits and reject multi-volume archives and unsafe integer offsets. The regression test constructs its own archive in memory.

## 0.7 · Measure a sweep, share a motion curve

Read the existing 96-band spectrogram every 20 ms. The peak is the strongest band centre. The spectral centre is the mean band frequency weighted by power. Both use a user-selected frequency interval. These measures can jump between harmonics. Neither estimates a fundamental reliably in a dense mix.

Map frequency logarithmically to a unit interval. Silence drives the target toward zero. Smooth with a one-pole filter at 100 Hz, independent of display frame rate. The alternative sinusoidal control uses playback time. Store each binding as an independent snapshot and apply strength and inversion at the destination. This is a fixed mapping. Regression would require fitting a relationship to examples.

The portrait uses a textured depth surface with local brow, cheek and smile controls, a radial pupil shader and limited head rotation. The puppet integrates angular springs, damping and gravity in substeps up to 1/120 s. Seeking backwards or jumping over 400 ms reinitializes the motors. The rendered pose depends on recent motion.

## 0.8 · Teach a gesture and test anticipation

Sample the vertical control on the audio clock at 100 Hz, interpolating between pointer events. Each control learns an independent ridge regression. Features comprise a bias and log RMS levels for the mix and four bands at nine delays spanning 10 to 1010 ms. Use the unnormalized measurements before track-wide normalization. Pair the history at time t with the demonstrated position at t plus the requested horizon. Evaluate with the same historical features, clamp to a unit interval and bypass the separate beat predictor. Changes in future audio cannot affect earlier predictions given fixed weights. A fit on the demonstration itself does not establish accuracy on unseen music. The synthetic timing test reserves later cycles.

Video FX uses a local muted loop. The music clock sets the loop phase, correcting drift over 140 ms during playback. Motion slots drive WebGL uniforms directly. This accepts rendered video from an external generator without sending media outside the browser. The shader does not track objects or anatomy.

A recording owns the capture stream and its branch of the volume bus. It attaches to active playback without stopping or starting a second source. Stopping capture leaves transport alone. A six-second finalization timeout releases the controls if a browser omits the stop event. A timed-out clip may be lost. Tests simulate that failure and check that another recording can start.

## 0.9 · Possession

Use a single Face Landmarker and an optional hair segmenter on frames reduced to a maximum edge of 480 pixels. Start models on explicit request. A worker runs at most one inference at a time. A lower-rate main-thread fallback supports browsers without a working worker path. Model assets are remote and inference stays local. Losing the face clears both anchors and mask. Large time jumps discard stale results. Fast motion and cuts can still expose tracking lag.

Screen-space left and right are sorted by iris position. Use eye separation and orientation to define a local frame. Brow distortion, iris-centred magnification and lip expansion are independent. The skin shader uses a feathered oval excluding facial features. A binary hair mask controls growth and waves by resampling the source texture. The system does not generate a new haircut or recognize identity. The portrait uses calibrated controls before activation. Imported footage stays unmodified without a detected face.

One view skips rendering the other canvas unless requested for export. The puppet uses the same camera transform for rendering and hit testing. Stomping replaces spring motion on the chosen leg with a two-link inverse kinematics solution. A strong input extends the leg toward the floor. The camera follows the chosen control and rotates in the stage plane.

Local verification included native inference with both model files on three horizontally offset portrait inputs, checking 478 landmarks per frame and a nonempty mask. The WebGL shader was compiled and rendered with these outputs separately. This does not verify end-to-end video inference on Safari.

## 1.0 · Full body

Use one local Pose Landmarker Lite instance with a person mask. Face and body modes release each other's model. Stills reuse the detected pose across audio frames. A bundled fictional dancer includes precomputed landmarks and a mask for immediate interaction. The detector supplies joint locations. Gesture learning only changes motion controls.

The video texture and segmentation map must come from the same frame. Double-buffer input frames, retain the last matched image during inference and discard results more than 450 ms from the playhead. This trades video frame rate for coherent edges. The audio clock runs independently. No hidden surface can be recovered reliably from one view. Estimate the background from adjacent unmasked pixels and keep the original frame when tracking fails.

Checks included five shifted inputs to native Pose Landmarker, an offscreen GLES render of three poses and simulated photo import, point selection, stem routing and training. Browser and physical iPhone playback remain unverified.

## 1.1 · Register portraits before changing hair

Keep A as the reference face. Only the hair region of aligned B contributes to the WebGL effect. A row-wise silhouette map drives geometric interpolation, with a rounded depth profile to separate lock motion. This keeps the demo small and works with uncalibrated stills. The depth profile is a rendering assumption. It cannot reveal hidden geometry or recover the background behind hair.

The static client offers a prompt, manual file sharing and import. It has no generation endpoint and never requests an API key. Opening the page from ChatGPT gives the page no implicit permission to use a chat session. Keep generated images under the user's control.

Verification covered eye registration, contour packing, manual override and instrument routing, native model inference on the built-in pair and offscreen GLES checks at three blend positions. Browser preview and physical iPhone sharing remain unverified.

## 1.2 · Visual Instruments

A slot consists of a name, a normalized ellipse, an effect or media pair and an existing audio route. The subject can be a face, an object or an abstract texture. Only the demo assumes facial coordinates. Ellipses keep placement explicit and offer a soft boundary. They do not follow a moving subject.

The local editor computes endpoint images on demand. A short video supplies intermediate samples when endpoint blending produces double contours. A separate authenticated server handler can request an image edit. The paid action requires confirmation and is unavailable without a server credential. The per-isolate cooldown reduces accidental repeats and is not an account spending limit. Automated tests stub the upstream edit. No image generation key is included in source or browser storage.

## 1.3 · Count attacks and preserve expressions

Use track-relative counters so playback speed and animation frame drops never change the selected beat. Offer an explicit BPM alternative for rests. Prefer a rigid similarity fit over deforming lips and brows to match A. Test the transform on an edited smile, scaled to 90%, rotated 7 degrees and shifted on a 512 px frame. Mean anchor distance fell from 20.67 px to 0.66 px in native inference. This single fixture does not establish accuracy on unrelated faces. The bundled smile is already framed, so loading the demo alone does not download the detector.

## 1.3.1 · Reuse endpoints across slots

Selecting Images A/B in a slot without media takes a snapshot of the last available pair, falling back to the first populated slot. An explicit selector handles multiple sources. Share read-only image buffers and copy alignment parameters so later edits are independent. If the detector is still running, request a fit for the destination using the same cached landmarks. Keep the destination region and audio mapping. No new generation request is made.

## 1.4 · Transfer expressions between local clips

Open a dedicated Studio view so the main scene and audio can remain loaded in their tab. Two independent MediaPipe trackers estimate eye and lip centers. Normalize patches by eye spacing and roll, match low frequency color with a six by six light map and feather the transferred details. This copies source appearance as well as motion. It works best with similar faces and viewpoints. Missing landmarks show the target frame. No neural face synthesis is bundled.

Clip 01 owns time and audio. Scale 02 to fit at 0.5–2 times normal speed, otherwise loop a shorter clip or truncate a longer one. Real-time canvas recording caps the long edge at 1280 pixels. Native detector traces and a canvas fixture exercise placement separately from live inference. Test real device decoding, simultaneous playback and recorded sound before claiming Safari support.

## 1.4.1 · Save a local file and transfer motion by default

Both recorders prepare a File before the save tap and share it during user activation. Keep an inline player and separate open and download links even when sharing fails or is cancelled. Never interpret share completion as proof of saving to Photos. Browser support and embedding permissions vary.

Eye aperture, brow height, lip separation and corner elevation are measured in units of eye spacing after roll compensation. Apply bounded differences as smooth displacements of the destination only. This preserves local illumination and texture at the cost of missing detail when the target mouth is closed. Source patch compositing remains optional. Test the motion renderer with fixed landmarks separately from live tracking and file export.

## 1.5 · Fit lighting inside a moving aperture

Keep the target-only displacement field. When the source mouth opens, sample between ten pairs of inner-lip segments, registered to the displaced target. Use a soft edge and retain the shape of the upper tooth row relative to the corners. The driver supplies visible detail. Missing samples, a folded contour or a closed mouth leave the motion-only result in place.

Fit a deterministic 2–6–3 tanh network in memory per active frame, predicting log RGB gain from coordinates relative to the mouth. Fit up to 25 paired face patches with 16 clipped-gradient updates. No weights or media are stored. No generative model is used. A single clip-pair experiment used 75 active frames of 290. Holding out every fourth patch and using 7 by 7 sample means and unrotated normalized positions, mean absolute log ratio error was 0.154 versus 0.253 for a frame-wide mean offset. This measures a lighting proxy on skin, not tooth accuracy, perceived realism or live phone speed. The browser uses roll correction and sparse samples. Synthetic tests cover spatial adaptation, zero strength, closed lips, containment and reversed contours.

## 1.6 · Capture the controls before rasterization

Store the selected actor's eight evaluated values on the audio timeline. A rendered video can discard the distinction between an iris change and an eyelid change. A score preserves the original control amplitudes for manual remapping. Reuse Studio audio, target-only tracking, the Possession shader and the movie recorder. The original two-video transfer path stays separate. JSON does not contain media. Keep one local snapshot with explicit file import and export.

Use absolute timestamps and binary search so seeking does not accumulate drift. Linear interpolation fills display frames between captured samples. The geometry is a model of the input, so test numeric equality separately from the rendered image. On a 320 px portrait shader fixture the centers of changed pixels for separate eye expansion were near x=123 and x=198. Physical device timing and share-sheet handling remain to be tested.

## 1.7 · Separate the score clock from source video time

A reversal changes only the frame being observed. Voice, music and movement controls continue forward. Reuse the Studio tempo and store the crop and direction in score JSON. A three-sample median rejects isolated wrist spikes. The extrema cover observed frames of the current film and require visible shoulder and wrist. Multiple gestures, camera cuts and missed detections can select the wrong interval. Reset and crop manually when needed.

Offer genuine LivePortrait inference as a separate desktop pass. The site does not send files to an inference service. The browser remains an interactive geometry preview. A two-clip test used a score estimated from eye brightness in fixed portrait regions and face landmark mouth aperture. This is a fixture-specific approximation and does not recover the original control channels. Keep all personal media and estimates out of the repository.

Browser QA used 375 px Chromium and local copies of the MediaPipe runtime and model files. Checked animation, restart, language switching and body detection with all three tiers. Check iPhone Safari and network access to the model hosts separately.

## Studio 1.8 · One clock for the film

One joint drives the whole clip. Keep playback ordered within each pass. Match events greedily to nearby audio onsets or grid beats, skipping conflicts. Preserve the endpoints. This permits anticipation without moving body pixels independently. Sample joint offsets in torso lengths relative to shoulder or hip, smooth with a three-sample kernel, skip visibility below 0.65 and break traces at gaps over 320 ms. Acceleration uses finite differences in image space. A turn requires a change above about 102 degrees. Camera motion, cropping and undersampling can create false peaks. The four-second example is an analytic arm trajectory. LivePortrait takes a portable time map, keeping user media out of shared hosting.

## Studio 1.9 · Closed loop between takes

Keep the score as the reference clock. Use independent bounded time corrections per arm. Correct only measured drift, preserve ordering and report missing events separately. The controller runs on a previous take and never spends render credits. A 30 Hz motion sample, a video frame and a neural denoising step are different units. An internal intervention would require a model exposing its inference loop. The hosted renderer exposes submission and completed clips.

## Director 1.9.1 · Separate timing from pose

Use a lightweight frame comparison by default for fixed frontal takes. Keep anatomical tracking opt-in. Show the failing phase and clip instead of attributing every failure to occlusion. Preserve the observed timing when previewing offset compensation. No user media or measurements belong in fixtures.

## Director 1.9.2 · Reference before comparison

Separate the reference transport from A/B analysis. Keep playback independent of pose model availability. Use transient browser blob links for Studio recordings. A saved file remains the portable route. Rebuild the Kling instruction from cue data and the active reference. Preserve hand edits during analysis and subject changes. The fixed calibration controller stays limited to its own rig.

## 1.9.3 · Save visible motion alongside controls

Eight motor channels omit touch constraints, gravity history and settling. Record 15 planar points at the same timestamps. Studio and Director share a sampler and a photo rig. Preserve the target's segment lengths and partially blend angles toward its rest pose to limit seams. Fixed depth ordering and a single view cannot reconstruct occluded surfaces. This is a local motion guide. Acceptance by an external service is a separate measurement.

## 1.9.4 · Separate local preparation and paid rendering

Use eight seconds as a convenient preset within both Motion Control 3.0 orientation limits. A successful short take does not identify which change resolved earlier failures. Keep subject files outside the archive. Include one explicit job per clip and make no remote calls from the batch interface. Retain the source timeline and leave any timing correction to review.

## 2.0 · Keep measurement and presentation separate

Use the same reference for all three jobs. Distinguish the motion-reference prompt from subject replacement. Report raw and aligned correlation, velocity, matched turns and local changes in velocity separately. A high correlation can coexist with softened stops. Keep private recordings and measurements outside the published project. Ship deterministic practice signals for reproducible checks. Expose Flash as an optional fourth preparation preset without automatically spending credits.
