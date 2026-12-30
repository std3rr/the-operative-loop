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
