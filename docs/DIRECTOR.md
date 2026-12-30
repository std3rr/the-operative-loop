# Counterpulse

Two hands follow independent clocks. The screen-left hand rises twice at 2.50 and 2.83 seconds. Both arms hold from 4.0 to 4.6 seconds. A simultaneous rise at 5.25 tests coordination. Feet are fixed and the camera never moves. MediaPipe Pose Full saw a body on all 180 frames of the stylized rig, yet Kling Motion Control 3.0 rejected that input during character detection. This is a local calibration experiment. It provides no evidence of transfer accuracy through Kling.

## Measuring

The scene is frontal. Hand identity follows shoulder order in the image. Never use this protocol to score turns through profile, crossing subjects or cuts. Normalize wrist height relative to shoulder by the same side shoulder-to-hip height. Read tracks at 30 Hz, blanking low confidence points. Arm a detector below −0.34 and count a rise above −0.04. A gap above 105 ms disarms it. Match inside the nearest reference event's interval within 220 ms on the same side. Report matched count and mean absolute timing error separately. Drift is maximum vertical range across the two wrists in torso units over the test hold. Noise and natural changes in body proportions also affect this measure.

## Feedback

For each arm, look ahead 310 ms in the measured trace and keep the latest relevant event for 110 ms. Advance a late event or delay an early event by 80 percent of the signed residual, clipped at 80 ms. Ignore offsets under 25 ms and change the correction by at most 12 ms per 30 Hz tick. The clock cannot run backwards. The reference hand motion is recomputed using this clock. Missing gestures get no fabricated target. Test longer gestures with the width slider. No change reaches a remote model until a person submits the clip.

## Reproduction

Render Director.draw at 648 × 864 or performer at 720 × 960 using the supplied JPEG, Canvas 2D and times i / 30 for i from 0 to 179. Encode H.264 SDR yuv420p. Measure each clip with Pose Landmarker Full, 480 px height, and pass normalized landmark triples x, y, visibility to Director.sample. The original observation arrays are in take.js. Run Director.controller on the pair, pass the resulting clock to performer, encode again and remeasure. The first pass measured 11 of 11 and 27 ms mean absolute error. All 11 corrected events matched within the same sampled frame. This small, in-sample test has 33 ms resolution. Shoulders and background seams in the articulated guide can remain visible. Rendering and tracking vary across devices. The tests replay the stored observations.

Use node --test tests/director.test.cjs for the calibration, a synthetic delay, order preservation and missing signal cases. When opening a new pair of videos use a short uninterrupted frontal take. Analysis runs locally and silently. No user video is sent to GitHub or Kling.

## 1.9.1 · Model-free arm motion

Measure two clips in order, first reference then output. The original implementation depended on worker model initialization, segmentation masks, detached video loading and seeking, with one message for every error. The new reader primes mounted muted video decoders within the user action, samples near each frame center and identifies the failing clip and stage. Optional anatomical analysis uses the main page and a canvas, with segmentation off and timestamps from the clip.

The default mode compares 240 by 320 RGB frames with the first frame in two mirrored bands covering 10–32.5 percent from each edge. Find the first eight-row window with enough changed pixels, then normalize the vertical change between the fifth and ninetieth percentiles of the observed edge. Interpret an absent edge as rest only for a side that showed sufficient movement. This assumes a fixed background and lowered arms at the start. Lighting changes, camera movement, cropping and bystanders can invalidate the estimate. The curve is a relative movement proxy. Never interpret its amplitude as an anatomical measurement.

Use the same rising-edge matcher as the pose view. A preview correction uses median matched delay rounded to 30 Hz, with two matches minimum. Raw errors stay visible. A matched count alone does not measure pose fidelity or exclude additional output gestures. Run node --test tests/arm-trace.test.cjs for silent frames, independent impulses and timing direction. On a phone verify two local H.264 clips, scrubbing with sync toggled and a second measurement after replacing a file.

## 1.9.2 · Start with A

Record a single performer in Studio and select Open recording in Director. The newest recording and a small control log are linked using same-origin blob URLs in the fragment. Keep Studio open until the receiving tab has copied the data. A page refresh or a new recording can expire a link. Save the original recording for later. No account keys are passed. If the browser isolates tabs or blocks blob access, select the saved video under A.

A plays alone at original speed. Sound is opt-in via Play. B is optional until comparison. A new reference replaces the previous prompt and clears the old comparison. Image changes update the subject download. Mark time adds an editable priority to the prompt. Rebuild regenerates it from the current clip when a manual edit is present. For a saved video without motor data, select Find arm lifts to estimate cues over the first six seconds. Review them before copying. Use manual marks for feet, face, full turns or timestamps outside that interval. Uploaded names do not enter the prompt. The frame data describes control peaks, not measured joint positions. The prompt includes up to twelve entries per cue category.

Ragdoll JSON (style 7) is rendered locally in real time using the joint simulator and canvas MediaRecorder. Keep the tab visible. The silent reconstruction uses default framing and stored stomp flags if present. Recording a video retains the actual music, camera and appearance. Verify whether the exported format needs conversion to MP4 before using Motion Control. A stylized reference may be rejected by the provider. Nothing is submitted automatically.

Once B is selected, preview both clips for their common duration. Measure A + B switches to the first six seconds for comparison. Reset demo returns to the fixed calibration.

## 1.9.3 · Rebuild A

Choose Dancer or Puppet before opening a puppet Score in A. Keep the page in front during recording. Rebuild A switches the performer using the same motion and replaces the comparison. Studio recordings handed off directly with motor metadata can also be rebuilt using the first panel. Ordinary video files contain no such sidecar. Rebuilt videos are silent. Use the original Studio audio in Full body for an export with music.

The photo guide reuses the bundled dancer and matte with articulated cutouts. Verify the hands and feet in A before saving. Motor accents in the prompt describe the inputs. Mark manual gestures as priority cues when needed. No automatic upload or external generation is involved.

## 1.9.4 · Local batch

Open Batch and select several videos or puppet Scores, or use A. If A has a puppet Score, Batch renders the dancer from its poses. Otherwise it reads the video. The 6 s and 8 s profiles keep the original speed and reserve at least 3 s for the tail. For instance, 11.53 s becomes 8 s and 3.53 s. Boundaries are time-based. Music beats and continuity across separate generations are not guaranteed.

The page keeps short MP4 files intact, including audio. Longer sources and Scores require MP4 MediaRecorder support and real-time foreground playback. New renders are silent. Duration and dimensions are checked on decoded output, with a 120 ms duration tolerance for browser recording. Check for dropped frames, SDR, full-body visibility and clean motion manually. Passing checks does not predict model acceptance. Preview each file before sending it.

The ZIP contains numbered clips, prompt.txt and manifest.json. Each job lists the one-based source number, start and end in seconds relative to the take, observed clip properties and suggested Kling Motion Control parameters. Pair each with a separate authorized subject image. The manifest is a local handoff format. An authenticated client must bind each pair and submit each generation separately. Nothing is uploaded or charged by Director. A failed source may leave earlier valid clips in the archive.
