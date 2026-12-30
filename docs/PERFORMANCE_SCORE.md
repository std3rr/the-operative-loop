# Performance Score · Studio 1.6

Open [the score scene](../studio.html?scene=score). Select one performer or the active member of a duet. Choose Record motion and change a control over several beats. Finish and save, pause or let the current loop wrap. A new valid take replaces the latest local take. Download JSON to keep more than one.

Choose Target video and select a local clip with a clear face. Wait for tracking and press Play. Apply to stage uses the existing clip or the built-in portrait. Tap or drag the eight-lane timeline to inspect a timestamp. From score start uses the global transport. Loop take sets the Studio A–B selection to the saved interval. Exit A–B in the transport. Export video uses the existing recorder with the current audio mix. Back to live restores audio routing in Possession.

## What is preserved

The audio playhead supplies time in seconds. Each rendered frame contributes one sample for the selected performer, after routing, attention, anticipation, easing, inversion and manual input. Visual Instruments also applies the signed endpoint range for procedural effects. Disabled features are silent. A/B and clip tracks carry the blend value, not imagery. A sample at the same time replaces the previous sample. Seeking, pausing, a backwards wrap or changing performer or style ends the take. The limits are 90 seconds or 12,000 samples.

The target video follows Studio time modulo its duration and is muted. The music remains loaded in the current tab. In a new session load the original audio and the JSON. A shorter audio timeline can truncate replay. The most recent take uses localStorage key operative.score.v1 where storage is available. If storage is blocked, export before closing the tab. Files include feature names, which may contain personal text. Only import a file you intend to use.

## Format version 1

- format is operative.score. version is 1. style and actor are the original numeric style and zero-based performer.
- start is an absolute offset in seconds. frames is a strictly time-ordered array of rows with the time and eight signed values in the interval [-1, 1]. names gives the eight source labels.
- map lists a zero-based source channel or -1 for each target control in order. The order is left brow, right brow, left pupil, right pupil, mouth, skin, hair length, hair wave, left blink, right blink, smile, left eye size and right eye size. Left means screen left. Hair requires the existing optional hair mask.
- Sample lookup returns original numeric values at saved timestamps. Between them it uses linear interpolation. Before or after the interval the face rests. No unrendered beats are reconstructed.

## Reproduction checks

Run node --test tests/*.cjs. The simulated Studio test exercises saved manual and negative values, reload, target video selection, seeking, looping and return to live. For a device check use an asymmetric pulse, assign only the left eye, then repeat on the right. Verify in portrait orientation with a moving head and an exported movie. Try changing language, hiding the page and cancelling the share sheet. Face effects require WebGL and the existing tracker download for custom media.

The score controls geometry. It does not contain face pixels, a tracking mesh, audio or newly generated teeth. Different target anatomy, rendering frame rates and tracking latency can change perceived motion. A custom visual region may need manual routing.

## 1.7 · Optional transport

The optional transport object stores bpm (45–200), beats (0, 1, 2, 4, 8, 16 or 32 per direction), lo and hi as normalized video bounds, and the bounce and ease flags. Zero beats uses the duration of the selected clip. Beat zero is Studio time zero. Use a known BPM. This is a grid and does not infer a song's first downbeat. Save JSON after changing timing.

For a span of N beats, phase equals t × BPM / (60 × N). Fold the fractional phase on odd passes for bounce. Optional smoothstep gives zero slope at each end. Map the result into the source range. A two-second selection over four beats at 120 BPM takes two seconds out and two seconds back. Browser reverse uses seeking, so a difficult codec may skip frames. The offline renderer samples the same curve using the output frame clock. See [renderer setup](../renderer/README.md).

## 1.8 · Choreography

Optional transport.knots stores [absolute audio seconds, position within selected film interval, optional event type]. Position ranges from zero to one. Event codes 0–3 correspond to high point, low point, acceleration peak and sharp turn. Consecutive passes may share a boundary timestamp. Take the last value there. Interpolate linearly between anchors instead of applying global easing. A normal loop may jump to zero. A bounce preserves the boundary. Audio always advances. Save JSON after analysis. Select the same target clip for replay. Old files still use the previous transport. The renderer follows these anchors unless --fit overrides them. The file stores the resolved timing, not the pose history or an editable routing preset.

## Director · 1.9

Export a studio performance to a video and choose that video as A in [The Director](../director.html). Choose the generated clip as B. The first six seconds of common time define the analysis window. The Director estimates visible wrist signals from the media. It leaves the eight saved channels intact. The calibrated controller currently drives only the bundled arm rig.

### Ragdoll handoff

For a style 7 recording, choose Ragdoll → Director or load the exported JSON as A. Frame times are rebased to the take start. New ragdoll files include an optional pair of stomp flags. A score stores no soundtrack. To keep the music, use the video export handoff.

## Puppet poses in 1.9.3

Style 7 may include one bones row per frame, 30 finite values in alternating x and y, in puppet units. Screen-left shoulder, elbow and hand come first, then screen-right arm, screen-left hip, knee and foot, screen-right leg, head, neck and pelvis. Time comes from the matching control row. Interpolate each coordinate between frames. The optional gravity multiplier ranges from zero to two. Old files reconstruct approximate poses by simulating motors at 60 Hz with recorded stamp flags. They cannot recover unsaved touch motion.

In Full body, loading a puppet JSON selects body playback. The Full body button also activates the last saved puppet take. Load the original audio separately to preserve the timeline and record a video with sound. Choose Live to release control. The face mapping remains available separately.
