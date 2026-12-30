# Counterpulse

Two hands follow independent clocks. The screen-left hand rises twice at 2.50 and 2.83 seconds. Both arms hold from 4.0 to 4.6 seconds. A simultaneous rise at 5.25 tests coordination. Feet are fixed and the camera never moves. MediaPipe Pose Full saw a body on all 180 frames of the stylized rig, yet Kling Motion Control 3.0 rejected that input during character detection. This is a local calibration experiment. It provides no evidence of transfer accuracy through Kling.

## Measuring

The scene is frontal. Hand identity follows shoulder order in the image. Never use this protocol to score turns through profile, crossing subjects or cuts. Normalize wrist height relative to shoulder by the same side shoulder-to-hip height. Read tracks at 30 Hz, blanking low confidence points. Arm a detector below −0.34 and count a rise above −0.04. A gap above 105 ms disarms it. Match inside the nearest reference event's interval within 220 ms on the same side. Report matched count and mean absolute timing error separately. Drift is maximum vertical range across the two wrists in torso units over the test hold. Noise and natural changes in body proportions also affect this measure.

## Feedback

For each arm, look ahead 310 ms in the measured trace and keep the latest relevant event for 110 ms. Advance a late event or delay an early event by 80 percent of the signed residual, clipped at 80 ms. Ignore offsets under 25 ms and change the correction by at most 12 ms per 30 Hz tick. The clock cannot run backwards. The reference hand motion is recomputed using this clock. Missing gestures get no fabricated target. Test longer gestures with the width slider. No change reaches a remote model until a person submits the clip.

## Reproduction

Render Director.draw at 648 × 864 or performer at 720 × 960 using the supplied JPEG, Canvas 2D and times i / 30 for i from 0 to 179. Encode H.264 SDR yuv420p. Measure each clip with Pose Landmarker Full, 480 px height, and pass normalized landmark triples x, y, visibility to Director.sample. The original observation arrays are in take.js. Run Director.controller on the pair, pass the resulting clock to performer, encode again and remeasure. The first pass measured 11 of 11 and 27 ms mean absolute error. All 11 corrected events matched within the same sampled frame. This small, in-sample test has 33 ms resolution. Shoulders and background seams in the articulated guide can remain visible. Rendering and tracking vary across devices. The tests replay the stored observations.

Use node --test tests/director.test.cjs for the calibration, a synthetic delay, order preservation and missing signal cases. When opening a new pair of videos use a short uninterrupted frontal take. Analysis runs locally and silently. No user video is sent to GitHub or Kling.
