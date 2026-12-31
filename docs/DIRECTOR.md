# Counterpulse

## Studio 3.15 · Neural Engine

Connect before importing a photo. Inspect A, authorize one HF job and keep the tab open. Save the imported comparison from B. Use HF Jobs to check running work if the tab closes. See [the operating guide](NEURAL-ENGINE.md).

## Studio 3.14 · Digital Twin

Take from timeline freezes up to six seconds from the playhead at 30 fps. It follows body motion and the selected 3D method up to a non-3D scene, excluding transition compositing, head zoom and facial effects. Load score.json before the returned video. Step through wrist reversals and foot strikes using the shared playhead.

## Studio 3.13 · Turn to 3D

Automatic reconstruction samples 17 frames across a front-to-front turn. After scanning, use the time buttons to review front, profile and rear choices. If a view is wrong, choose a manual frame and calibrate it. Replacing the front rebuilds the figure. Use Align face if the mouth drifts or face detection fails. A rear view may be estimated. Keep the original media to rebuild after reload.

## Studio 3.12 · Multiple views

Record a slow full turn under even light with the camera fixed, the whole body visible and arms slightly apart. Choose sharp frames manually. Profile uses shoulder-to-hip distance and chest thickness. Back uses joint markers with yellow at nose height on the back of the head. Align face places green markers at the pupils, yellow at the lip center and pink at the screen-right lip corner. Use a frontal expression. Replacing the front resets calibration.

## Studio 3.11 · Photo to 3D

Choose an unobstructed front view with hands clear of the torso. Image → 3D can skip pending detection and use a template. Fit joints edits the source projection. Adjust body depth in the 3D puppet section. The existing motion lanes, expressions and camera drive the new appearance. Each newly detected song section without a method inherits the active 3D photo view. ZIP decoding leaves pending photo detection running. Use still now remains an explicit opt-out. Reopen the local photo when restoring a score.

## Studio 3.10.1 · Interruptible image import

The image status line shows decoding, pose detection, layer preparation and face detection. A stall can be cancelled at any stage. The pose and face workers have separate time limits. If face tracking is unavailable, an extracted body remains usable. A still alone cannot animate the limbs. Select the same image again to retry. Wait for the chosen result before exporting because export cancels an unfinished import.

## Studio 3.10 · Anticipation

Anticipation is stored per expression and section. Choose a stem, mix, pulse or logic source. Set 0–2000 ms in steps of 10 ms or use a quick choice. With a positive lead the selected depth is the target at each detected hit. The curve shows the selected layer before mixing, with a mint playhead, gold hit markers and a purple response. Release controls the return to neutral. With zero lead the previous level follower and its Attack setting resume. Constant mappings have no hit controls.

Try a 500 ms preparation on bass and 150 ms on snare. At high tempos overlapping ramps may leave little room to relax. Reduce the lead or release. Check the first hit after a cut because the previous scene may conceal the preparation. Selecting a film retains the local photo. Choose Find gestures to extract movement from the film.

## Studio 3.9 · Expression dynamics and personal dancers

Try Stink Face at 80% with the bass, attack 90 ms and release 450 ms. A sustained bass note holds the expression. Shorten attack for sharper entries or extend release for a slower return. Select Surprised and a snare to layer another response. Use a meter button to return to a mapping, Off to remove it or Neutral to pause the stack. Constant keeps an expression active in silence. The ordinary eye and brow patterns and vocal mouth shapes remain available.

Your image affects Dancer, Portrait and the photo look of the 3D puppet. It leaves video clips and the geometric puppet alone. For best results, keep limbs separated from the torso. Whole-body mode is a layered cutout with a replaced background. Overlapping limbs, missing pixels and extreme poses may reveal seams. Check the message below the import controls. A cropped person may yield a portrait only, and a failed face detection leaves the image unanimated in portrait mode. The photo and audio are excluded from saved scores. Load the files again after refreshing.

## Studio 3.8 · Face tracks

Face tracks has five eight-step lanes for left and right eye closure, left and right eyebrow lift and shared pupil dilation. Choose the input before programming the pattern, or tap a resting row to start with only the tapped step. A gold outline follows each lane’s most recent hit. Negative intensity reverses an accent. Zero removes the accent while retaining the base mood. The base intensity is independent of these signed controls. The scene expression slider remains the master.

Try Stink Face at 65%, kick on the left brow with negative intensity, snare on the right with positive intensity and just pad 8 on the left eye. Select a vocal for the mouth. Scrub or loop the same bar to verify the pattern. Switch to another section to create a different expression. Reopening the head tree shows the same pupil and brow sources.

## Studio 3.7 · Pulse and expression

On ZIP or audio import, the grid reports a BPM estimate and the downbeat in seconds. Check the first and fifth indicators against two consecutive bars. If a pickup or a break confuses the estimate, pause on a clear downbeat and choose Set 1 here. Correct BPM separately if the grid drifts. Restore estimate resets both. Turn off sync to count each instrument's own hits per section.

Open Head on Dancer or 3D puppet to route mouth, pupils, brows and head expression without changing the body method. The photographic dancer reuses the portrait shader in local head coordinates. The 3D puppet uses the same mouth width, aperture and expression values on its own geometry. Head zoom (1–7×) follows the moving joint. Select a vocal for HeadAudio, adjust timing by up to 200 ms, and keep the original mix audible. Missing model data falls back to spectral mouth estimates. Zoom and motion are part of the rendered frame.

## Studio 3.6 · Rhythm logic

Try a kick and snare with XOR. Start at 50 ms and compare the resulting hit count with AND. Add the derived track and select it on a limb in Repeat. Tap 1, 4 and 7 on an empty pattern to move on those events in each cycle of eight. Each new section resets the count. The 120 BPM default drives the pulse grid. Audio stems supply detected onsets independently of the manual grid.

## Studio 3.5.2 · Alternate hits

Choose every hit, odd hits (1, 3, 5), even hits (2, 4, 6), every third (1, 4, 7) or every fourth (1, 5, 9). The eight indicators preview the pattern. For a clear test, select Repeat and drive both arms from the same drum with opposite phases. Sync can still show the original movement between selected accents. Use the 3D preset selector for puppet motion. Audio and lip sync continue uninterrupted.

## 3.5.1 · Kling

1. In [Canvas](../memory.html?v=351#canvas) select a section and press Kling. The shortcut takes that section plus the current handles, regardless of the standard export range. It leaves the original scene in place while preparing a silent MP4. Keep the tab visible during recording and encoding.
2. Uniform timing is the default. It targets 1.5 times the duration and limits the reference to 30 seconds. For variable speed select Elastic Time in the Kling panel before preparation. Source takes including handles must be 3–30 seconds. Shorten longer sections or use the existing split export and prepare each clip separately.
3. Save the prepared clip. Open Kling and choose Motion Control. Supply a subject image and this clip, keep its full duration and start the generation there. Canvas cannot submit a paid request through a chat session. For long clips check the provider's limit for the chosen orientation.
4. Use Import from Kling to select the full returned video. Select the corresponding prepared take first when working on several clips. The browser remembers timing metadata for up to twelve takes. It does not store their videos. Back up the JSON from settings before switching device or browser.
5. The return renderer uses actual duration, including small encoder length differences. For example, 248 returned frames for 166 source frames at the same rate imply a factor of 248/166. The reference length check rejects a discrepancy above 15 percent. Equal lengths alone cannot identify a take.
6. Save the timed clip or choose Use in Canvas. Check the section shown in the confirmation. The section start and length must still match. The restored clip skips its leading handle and the original mix remains on the song timeline. Independently prepared files without section metadata apply to the currently selected section.

The standard video export remains separate. The older Elastic Time notes below describe the adaptive path now under settings.

## 3.5 · Elastic Time

1. Open [Canvas](../memory.html?v=350#canvas) over HTTPS. Expand Elastic Time under Export. Use a local 3–30 second video or choose Use export. For a batch, select the take in the Kling panel first. Choose a cap at least as long as your source, leaving room for expansion. Start with 2.5× and 10 s for a short clip.
2. Make Kling clip scans at 30 samples per second. The chart follows source time. Higher bars mean more time given to the motion and orange marks stretch above 1.5×. The duration limit scales down extra time. Change the slider to see a forecast, then render again. Keep the tab visible throughout.
3. Save both MP4 and JSON. Recent maps are cached on this browser, subject to storage availability. Send the silent reference to your motion service with your subject image. Keep the entire performance intact without cuts or new lead-ins. The site does not submit a generation.
4. Verify the active map name or open the matching JSON. Opening the returned clip starts restoration. The restore button can repeat the operation after changing the map. The full returned duration maps to the full reference duration. A difference over 15% prompts a check. This guard cannot detect a different take of similar length, inserted frames or a service changing the choreography.
5. Save the restored MP4, or select a Canvas section and confirm replacement with the restored video. The original mix stays on the Canvas clock. Takes prepared directly from an export retain the leading trim and section boundaries. Join split takes in an editor before replacing a whole section. Files imported independently lack section trim metadata.

The local encoder requires WebCodecs with H.264 and a decodable input. It renders a silent, single-track MP4 with a target short edge of 720 and long edge up to 1280 pixels. Results use approximately 30 fps with exact track duration to the nearest 1/90000 second. No original audio is embedded. The time warp affects the whole image. Lighting and camera changes can trigger it. Stretching repeats existing poses and cannot create missing intermediate poses.

Run `node --test tests/elastic.test.cjs tests/learning-ui.test.cjs`. For manual QA check an isolated hand accent, a still hold, a shorter cap, saving and reloading the JSON, cancellation, and a return clip with a different duration. Test a round trip with the reference itself before comparing a generated performance. The browser test uses simulated codecs. Playback and hardware encoding still need device checks.

## 3.4.2 · Mobile playback and export

Use Pin video on the player or graph. In portrait the video stays above the editor with transport at the bottom. Landscape uses the left pane for both and scrolls the controls on the right. Short landscape windows start pinned unless you saved another choice. Pinning keeps the same playback clock and recording surface.

After export, select the take under Kling Motion Control. Copy the editable prompt, save the clip, then open Kling and supply both the subject image and motion reference. Confirm generation in Kling. Batch archives contain Kling.txt with the initial prompts and edit.json with planned trim times. Editing a prompt changes the clipboard version only. The site has no motion generation credentials and never forwards the files automatically.

## 3.4 · Lip Sync

1. Open [Canvas](../memory.html?v=342#canvas) via HTTP. A worker loads from the same origin. Import synchronized stems in one ZIP. Names such as lead-vocals, vox, voice, sång or röst suggest a mouth source. Check Mouth input in each section, especially when lead and harmonies share the archive. Keep the mix audible for playback.
2. Choose Portrait or Face. For Possession, also select a clip, allow the face tracker to load and check that it finds a face. Face tracking needs a network connection on first use. Missing tracking leaves the original frame. HeadAudio runs locally on the chosen stem. The mix and grid use the existing spectral or level response. Model errors show the fallback. Advance the mouth by a positive number of milliseconds or delay it with a negative value.
3. Scrub across a sustained vowel and a pause. The visible class and the picture should return to the same point. The model estimates mouth shapes from sound. It does not read lyrics. The shader deforms lips and shades an opening. It cannot reconstruct hidden teeth or replace a competing performance perfectly.
4. Node cards show duration in seconds. Select a node for the exact start and end. The small poster updates with sampled frames during playback and stays in memory. Reselect local files after reload.
5. For a dancing reference choose 3D puppet, then Wave, Robot lock, Stomp, Swing, Box or Turn. The BPM grid phases each move from the scene in point. Twist and knee tracks add accents. Movement tree restores the underlying pose. Photo dancer projects the same joints onto the existing cutout with limited yaw. Use the solid puppet for full turns.
6. In Export choose Whole film for transitions, Selected section for a clean take or All sections for a ZIP. Adjust Before and After independently from 0 to 5000 ms, initially 400 ms each. Splitting reserves one second of room for the scene. When a limit cannot fit both handles, the editor switches to Keep length. Handles stop at song boundaries. Each take uses its own scene and the forward soundtrack. Pose samples reflect at section edges. A looping clip can wrap before its in point. Hold clamps at the source boundaries.
7. Optional 8 or 10 second targets divide long sections evenly, allowing space for handles. Multiple takes include edit.json with planned times in seconds. Align each take at from, trim by trimIn and trimOut for a straight cut, then open the handles for a dissolve. Use one continuous soundtrack to avoid doubling audio. For an 8 second cut with 400 ms per side the first take ends at 8.4 and the second starts at 7.6. Keep the page in front. MediaRecorder works in real time, so encoded boundaries and frame counts can vary. Check duration and container before sending to a motion service. Some browsers produce WebM. ZIP assembly uses local memory and ZIP32.

Run `node --test tests/lip-sync.test.cjs tests/learning-ui.test.cjs`. The controls use simulated browser APIs. Check timing, audio, saving and memory separately in Safari with a short vocal and two overlapping takes.

## 3.3 · Embodied Canvas

[Open Canvas](../memory.html#canvas). The silent demo uses the existing fictional dancer for both the full figure and the close-up. The portrait uses a 234 × 312 crop from the same texture with hand-placed facial anchors. This sets an upper limit on visible detail.

### Play a face

1. Load a song or ZIP before assigning scenes. Select a song node, then Possession in the scene menu. Use Choose clips under the scene to select a local film with a visible face. The separate movement-analysis input above the stage serves a different purpose.
2. The first selection loads the existing MediaPipe model. Wait for Face found. Use Start tracking after a failed download. The video stays on the device. The detector follows one face. If it loses landmarks the original frame remains visible. Clips play muted and follow the song timeline.
3. Auto-assign tracks reads file names for vocal, hi-hat, kick, bass and snare. Unmatched vocal uses the mix and missing instruments use grid pulses. This action replaces the five routes for the current occurrence only. To change one route, tap a brow, pupils, mouth or head in the graph and select another track. Both pupils share one control. The brow labels use screen coordinates.
4. Adjust Expression to compare with the original. The motion choice maps arm and head gestures. The shader deforms existing pixels and shades a mouth opening. It cannot reconstruct unseen teeth or tongue. Accurate phoneme recognition is outside this version.
5. The drawn face, portrait and video share a short spectral analysis window at the song playhead. Four resonators near 300, 850, 2400 and 5000 Hz control openness and width. A bass-heavy pulse rounds the mouth, brighter midrange energy spreads it. A solo vocal is preferable for singing. Grid pulses drive aperture alone. No speech model is loaded.

### Turn a puppet

Choose 3D puppet. Drag sideways on the stage or its thumbnail, or use Rotation and Spin. The body tree keeps ordinary limb routing. Twist, arm reach and knee bend give the projected pose depth. Select independent Twist input and Knee input sources. Depth is synthesized from the controls. It is not a measurement of the original performer's 3D pose.

Preview and export use the same stage. Save remembers routing and scene controls. Reopen local files after a reload. WebGL is required for portrait deformation and the 3D mesh. The visual fallback shows the source or joint rig.

Run `node --test tests/embodied.test.cjs tests/learning-ui.test.cjs`. Verify a real portrait video on iPhone, face loss and reacquisition, a 90 degree turn, then a full export. Automated tests simulate detector output and recording.

## 3.2 · Transitions

[Open Canvas](../memory.html#canvas). The silent example morphs into the face at 8 seconds. At 120 BPM the next Zoom starts on the second quarter-note pulse of the break, at 16.5 seconds. For your own project, load the song or ZIP first. Each occurrence can have its own scene and incoming transition.

1. Select the orange node between two scenes. The number on it is the resolved start in seconds. Use Fit to see the sequence, then Focus to center a selection.
2. Choose Cut for an instant change, Zoom for a push into the outgoing image and a pull back out of the incoming image, or Morph for a geometric warp and blend. Morph bends horizontal bands of the two rendered images. It does not infer corresponding faces or generate missing frames.
3. Choose Section start or select an instrument or pulse and the first, second, third or fourth hit inside the incoming section. Its start is inclusive and its end exclusive. The previous visual continues until the hit. Missing hits revert to the section start with an on-screen notice. Song playback and musical section boundaries stay in place.
4. Choose 0.25 to 4 beats for a continuous transition. Length follows the BPM control and is shortened if necessary to finish inside the incoming section. Preview transition starts up to 0.8 seconds early. Done returns to scene editing.
5. The face tree routes mouth, pupils, left brow, head and right brow independently. Assign different tracks to the two brows. Motion restores the pose-driven brow or head. On video nodes choose a clip, in point, end behavior or framing. Close-up adds tracking. Dancer and Joints keep limb routing. Save stores the settings locally. Reload the same stems in the same order and reselect local video files before exporting a recalled project.

### Export video

Tap **Export video** above the graph or below the stage. Recording starts at the beginning of the song when Fill entire song is enabled. Keep the tab visible and let it finish, or choose **Finish and save** for a shorter take. Playback controls and seeking can end a recording early. Choose **Save or share** and use Save Video or Save to Files on iPhone. The resulting panel also offers Open video and Download file. Export uses the browser recorder at 600 × 800 and a requested 30 fps. MP4 is preferred with WebM fallback. The active mix is included. Scene clips remain muted. The example has no audio track. The browser determines format and frame delivery.

Run `node --test tests/transitions.test.cjs tests/learning-ui.test.cjs`. Verify the second hit, a missing hit, a change of scene tree and a complete export on the target device. Export tests simulate the recorder. Check the saved file's audio and the share sheet on an actual phone.

## 3.1 · Scenes

Open [Canvas](../memory.html#canvas) and choose a song occurrence. The scene selector is beside a live preview under the graph. The selected view and clip belong to this occurrence, including when two choruses share a phrase. Import the song before configuring the scenes because importing a new song replaces its section list.

- **Global** follows the stage view, including the original movement analysis film. Dancer and Joints use the current motion routes.
- **Face** animates a drawn character. Head angle and eyebrows follow the head and arms. Mouth opening follows the selected stem, pulse or mix amplitude. It does not infer phonemes.
- **Video** shows the whole frame. Add several clips at once. The first is assigned immediately. Pick another section and choose a clip from the shared list. Each occurrence starts at its own in point in seconds. By default the remaining clip loops. Hold last frame freezes it instead.
- **Close-up** crops a clip to the stage aspect ratio. Tap the thumbnail to set the center, then drag Zoom. Follow face downloads the existing landmark model on request. Tracking runs locally. Re-enable tracking after reloading the page. A close-up is a camera operation and leaves the original facial expression intact.

Video scenes play the footage as filmed. They do not retarget limb motion. Use the main film input and Find gestures for motion analysis. Scene videos are muted. Music drives the clock and the recorder captures the stage. Slow decoding can delay the first frame or a loop. A missing clip falls back to the dancer or joints. Save stores scene settings and local file references. Choose the same files again after reopening. Media bytes stay out of presets.

Run `node --test tests/scenes.test.cjs tests/learning-ui.test.cjs`. Verify two portrait clips on iPhone, a seek into a repeated chorus, recording and a cut across an audible beat.

## 3.0 · Canvas

[Open Canvas](../memory.html#canvas). The same Studio menu appears in Director, Canvas, Studio, Dance and Transfer. Switching between Canvas, Section Memory, Anticipation and Gesture Learning on the same page keeps the session. To move from Director to Canvas with files, use Canvas 3.0 and allow the new tab. Video and soundtrack travel via a same-origin message. Select Find gestures for the new video. Other page changes can discard unsaved work.

1. Choose ZIP / audio or use the silent example. Fill entire song enables the graph. The detector proposes boundaries. Correct them under Edit song sections or split a single long section.
2. Tap a song node to seek. Its branch leads to a method and five body parts. Tap the middle node to collapse or unfold, or to return from a limb to the whole section. Change the method below the graph.
3. Pick an arm, leg or head to override its method and track. The number beside the method indexes the track menu. The text below shows the effective track and method. Inherit restores the section or global setting. Sync retimes motion, Repeat replays the chosen gesture, Vary uses the learned family. Missing examples fall back to Sync. Original keeps that limb on the underlying film clock.
4. Pinch around a point, pan with one finger, or use + and −. Fit shows the song. Focus or a double tap on blank space centers the current branch. Use the section strip for small nodes. Drag outside the graph to scroll the page.
5. Play or pause from the graph, stage or pocket player. Section choices affect preview and recording. Save stores the graph with the poses. Load the same soundtrack in the same order before recalling. The two choruses share a phrase by default and can use independent routes.

[Performer / ZIP](../director.html#perform) reads up to 12 tracks and prepares a local 32 kHz mono monitor. Wait for the track count. Play in Performer covers the song, Director Play follows the video length and speed. The video sound is muted during mix playback. Choose a voice track to solo it, or switch back to Mix. Analyse + create WAV prepares the selected voice for batch use. Silent or unreadable files show a message. The built-in visual demos are silent.

## 2.5 · Anticipation

[Preview the silent transition](../memory.html#anticipation). The example opens at 5.8 seconds and the first chorus starts at 8 seconds. Use Preview transition to play from just before preparation until two seconds into the chorus. Toggle Anticipate chorus to compare. Returns only skips the first occurrence of each chorus family. In the example the next qualifying chorus begins at 28 seconds.

Select up to 8.0 seconds of lead in 0.1 second steps. The initial setting is 1.5 seconds. Zero bypasses anticipation. The effective window cannot extend before the previous section. The countdown shows remaining time. For a personal song, enable Fill entire song and Remember sections, then check that the desired family is labelled Chorus under Edit song sections. The section preset retains the lead, toggle and return preference. A/B original bypasses the choreography effects.

The body eases towards the upcoming phrase entry. Midway it lowers the hips and shifts against the coming movement. Arm and head counter-rotation use the next 240 ms of available motion. The existing post-cut blend is skipped on prepared entries. Music stays on its own timeline. This reads future samples from a known recording. A source-video cut can remain visible, especially with a moving camera. Dancer and Joints show the pose more directly.

### ZIP monitoring

The demo contains no soundtrack. Import a supported audio file or ZIP. The full audio length is selected on import, even for short tracks. Unreadable entries are listed beside the mix when other entries succeed. The local mix includes enabled stems only and limits the peak to 0.86 with at most fourfold gain. Near-total cancellation falls back to the strongest channel or stem. Check enabled stems under Mix and onsets. Play from first sound starts playback just before the first clear signal. Normal Play preserves leading silence.

As of 3.0.1, Canvas and Director prefer Web Audio. Out samples the live signal before the audio device. File level reads the source. Neither confirms the physical speaker output. Use Switch player and play to audition the same position through the local WAV player. Clip loops and recording use Web Audio. The WAV and decoded buffers require local memory. Reload a smaller ZIP when troubleshooting resource limits. No media or credentials are sent to an audio service.

Run node --test tests/anticipation.test.cjs tests/monitor.test.cjs tests/learning-ui.test.cjs. Tests include timing limits, returns, pose endpoints, preset recall and a ZIP with a silent stem and an unreadable entry. The UI tests simulate decoding and playback. A real device test is still needed.

## 2.4 · Section Memory

[Play the 36-second silent example](../memory.html#sections). Its section labels are predefined to illustrate movement recall. Compare B at 8 and 28 seconds using Next return. A uses the same source interval at 0 and 20 seconds. C is a short break. The automatic detector runs on audio import.

1. Choose a film, find gestures and load a song or ZIP. The detector considers all loaded stems before muting. Multiple proposed sections turn on Fill entire song and Remember sections. With a single segment enable Fill to edit manually. Disable Remember sections to return to the continuous 2.3.1 arrangement.
2. Tap a section to seek. Each letter shares one movement phrase. The counter shows its occurrence and the source readout shows the interval in the original film. The variation slider affects later visits only. At zero the added rotations disappear. Differences from local instrument timing, pose transitions or active gesture settings can remain.
3. In Edit song sections, change a group label or source window, link a passage to an existing letter or give it its own group. Different groups can share a label. Scrub to a boundary and split, move the nearest internal boundary or join the previous section. Leave 0.5 s on either side. Restore suggestions discards section edits. Save memory replaces one local slot. Reload the same stems in the same order before Recall. Raw recordings are excluded.
4. Record in real time as before. Dancer and Joints interpolate briefly across changes. Video switches source positions and may show cuts or seek latency. Select a manual source interval if the automatic movement choice is unsuitable.

Every 0.5 s the detector measures RMS, relative stem levels, envelope modulation, frequency bands and pitch classes from windowed FFTs. It compares neighbourhoods of up to four seconds on either side, retaining prominent changes and sustained quiet stretches. Similarity uses both average and quarter-by-quarter profiles. The highest-energy recurring group is a chorus candidate, other recurring groups are verse candidates and low-level intervals can be breaks. Unmatched material may remain Other. These are editable hypotheses. A loud bridge, a quiet chorus or different lyrics over identical backing can lead to incorrect labels. Detection does not use lyrics or a cloud model.

The motion planner ranks overlapping windows of the chosen source interval by joint travel. Each family reuses one window on every visit. Bounce or loop fills the section before part-specific timing is solved against that passage's instrument hits. At 100% return variation the extra rotations stay below eight degrees. Stem playback is not restarted at section boundaries.

Run node --test tests/sections.test.cjs tests/learning-ui.test.cjs. Tests include synthetic repeated audio, identical tone with changing pulse density, silence, irregular onsets, manual corrections and preset recall. The synthetic tests do not establish accuracy on commercial songs.

## 2.3.1 · Fill entire song

Choose a clip and Find gestures. Select a film interval using In and Out. Load a song or ZIP. When the longest stem is longer than the selection, Fill entire song activates automatically. Once becomes Bounce. You can choose Loop to go forward each time. With Fill disabled, the previous short preview modes remain available. Choosing Once exits Fill.

The full-song seek bar follows music time. The lane diagrams show the current pass in chronological order. Previous and Next jump between passes. In and Out use the original source position shown beside the direction arrow. To edit the range outside the current selection use Full first. Toggle A/B to compare the repeated source with the synchronized take. For straightforward timing correction disable Vary and Repeat on that part, select a stem and raise Sync. Vary and Repeat instead trigger gestures using absolute song hits.

An eight-second clip and 35 seconds of sound create four complete passes and one three-second ending. The track is played once, forward, regardless of pass direction. Each pass has its own mapping to that section of the selected instrument. Original movement anchors match eligible onsets within 280 ms. Endpoints remain fixed. The last pass is cut at the end of the music. Record follows the whole song in real time. Keep the page in front. File length, decoded audio size and available memory may limit long sessions. The film tracker still samples up to 30 seconds. Monitor audio is mono at 16 kHz. Keep the original mix for finishing.

Run node --test tests/song.test.cjs tests/learning-ui.test.cjs for independent forward/reverse alignment, partial passes, navigation and uninterrupted playback across the former 30-second limit.

## 2.3 · Gesture Learning

Open [Gesture Learning](../memory.html). The silent demo enables variation on the first arm. The body and instrument selectors, pose analysis, ZIP import and camera guidance from 2.2 below still apply.

1. Record several examples of the same movement in a frontal clip, keeping wrists and feet visible. Choose the clip and Find gestures. Choose a part by tapping its name. For real footage, variation is opt-in.
2. Select a family. Coloured lines show tip height relative to the local root over normalized time. White is the mean height, distinct from the generated joint angles. Pick a timestamp to inspect a source example and use Audition for its original window. Raise tolerance to accept less similar trajectories. Lower it to separate groups that combine unrelated actions.
3. Choose a stem or grid and enable Vary on hits. At least two examples and an onset in the interval are needed. Variation at zero uses circular average angles. Raise it for seeded mixtures and small angle offsets influenced by onset level. New take changes the seed. The body part slider controls how much of that motion is applied. Repeat on hits switches back to one exact example. A/B compares with the original. The mobile preview beside the controls mirrors the stage.
4. Scrub and set In and Out, at least 0.2 s apart. Loop replays this selection. Bounce alternates forward and reverse body motion while the same audio section repeats forward. During return, the orange cursor indicates body time and white indicates sound. Single-play uses the full clip. Full resets the selection. With Fill disabled, Record captures one forward pass or a full round trip for Bounce. Disable Original trace for a clean recording. Reverse video uses seeking and may drop frames. Dancer and Joints read pose samples directly.
5. Save memory stores the examples, per-part tolerance, variation, selection, seed and playback region locally. Recall restores the dancer. Reopen matching stems to recover the same soundtrack. Raw media remains outside the preset.

Each event supplies 17 samples centred on its detected accent. Compare normalized two-dimensional paths relative to the root and the angular difference at the accent. A candidate joins the nearest family only if it is close enough to every member. This greedy procedure depends on event order. It estimates similarity within a single take and does not infer a gesture name or intent. Visibility gaps, perspective changes and missed accents can split or merge families. Motion synthesis samples a common phase, blends segment directions and follows the current limb lengths before mixing back into the base pose. The video view still caps displacement.

Run node --test tests/learning*.cjs and node --test tests/*.cjs. The synthetic timing test uses two related gestures and an inverted example. Check a second take manually in both A/B views, then test an asymmetric instrument pattern through both halves of a bounce.

## 2.2 · Movement Memory

Open [Movement Memory](../memory.html) directly for a silent eight-second synthetic performance. Alternatively choose A in Director and open Movement Memory from its link. A same-origin handshake passes the selected file to the new tab. If popups are blocked, open the page directly and select the file there.

1. Choose a short frontal clip with one visible body. Find gestures loads the existing MediaPipe pose model, then samples up to 30 seconds locally at about 15 Hz. Allow the model download and leave the tab visible. Left and right refer to the screen at the first pose. The tracker keeps that assignment through the take.
2. Select a ZIP or up to 12 isolated audio tracks. Keep a common start and leading silence. Tracks are decoded sequentially to 16 kHz mono for a lightweight monitor mix. Version 2.3.1 keeps the full audio duration. Use short files on mobile. A mixed file counts as one source. Check the initial assignments from filenames. Muting in Mix keeps its onset data available.
3. Choose an instrument or grid and strength on each row. The original accents are short coloured ticks, the adjusted accents are dots and the targets are white lines. The count shows matched versus detected events. Toggle A/B to hear the same mix as you compare poses. BPM affects grids only.
4. Select a row or tap an accent. Audition plays the original window. Repeat reuses that gesture around every selected hit with a short return to the underlying performance. At zero strength the limb stays original. Save memory replaces one local slot. Recall restores the skeleton, settings and derived gesture bank. Load matching sound files before recall to rebind stems. The source film is excluded.
5. Choose Dancer for retargeting, Joints for direct inspection, or Video after analysing a clip. Video uses a bounded WebGL inverse displacement around joints. Large jumps, crossed limbs and occlusion can distort the background. Disable Original trace before recording a clean canvas. Real-time capture includes enabled stems, excludes the source movie audio and requires MediaRecorder. The result can be selected as A in Director for the voice workflow.

The detector uses the existing Choreo extrema, acceleration and reversal rules on wrist, ankle and nose paths relative to their roots. It rejects weak tip observations and merges nearby cues. Each bank entry stores an accent with up to 420 ms either side, shortened near its neighbours. Pose gaps are interpolated and can hide motion. Events are kinematic candidates, not semantic action labels. No finger recognition in this version.

Targets come from a 10 ms RMS envelope and onset threshold or a regular grid. Each interior event can move to a unique hit within 280 ms. Nearest pairs win without crossings. The endpoints stay fixed. Strength interpolates the output anchor time and the inverse map samples the source. Unmatched regions follow interpolation. Discrete camera frames and the display refresh rate limit visible precision.

Run node --test tests/memory.test.cjs tests/reference.test.cjs. Verify silence, a single impulse, independent limbs, repeat at time zero and recovery after the last hit. On a phone test a portrait clip, compare both views and replay a downloaded recording.

## 2.1 · The Performer

Open [The Performer](../director.html#perform). The silent demo supplies synthetic controls. Load one isolated vocal or select an entry in a ZIP. Keep silence and set an audio offset if needed. Analyse decodes locally to 32 kHz mono. Voice Batch writes PCM16 WAV files and a manifest for one source timeline, using Director jobs or segments of 2 to 8 seconds. Use a short excerpt on memory-constrained phones. The preview plays the continuous vocal from the offset. The batch manifest cuts WAV exports only.

Every 20 ms, RMS drives the jaw, a rough periodicity estimate drives brow height and positive level changes drive twitches with 80 ms of anticipation. This is expressive animation. It does not infer phonemes. Under Your clips choose A, then Use A. Tap the face centre and adjust size for local displacements. Follow face optionally downloads the existing MediaPipe model and runs on device. Keep a frontal face visible. The preview uses approximate regions and can drift or blur. Record captures the canvas and optional voice in real time. Seeking can drop frames. The original film audio is muted.

Clear the demo anchors and mark an accent at 0.39 seconds at 120 BPM with quarter notes. Move Sync from zero to full and scrub to 0.50 seconds. Source time should read 0.39. The closest marker wins a beat collision. Ends stay fixed. Only interior beats are eligible. Timing is linear between anchors. The entire frame is retimed. Mark a repeat window on the output timeline and enable repeat to keep singing past the loop. The film wraps if shorter than the vocal. Save stores one local preset with duration, mode, marks, repeat bounds and controls. Reopen the same source before recall.

### Optional Kling connection

Serve lips-api.mjs as /api/lips via lipsAPI(request, env) behind trusted authentication which replaces the oai-authenticated-user-id header. Configure KLING_ACCESS_KEY, KLING_SECRET_KEY and KLING_USER_ID as private server secrets. Never expose them in static files. Static hosts retain all local features. The authenticated worker checks the owner, origin and explicit action header. GET reports readiness only. A successful configuration check does not verify provider credentials or balance.

Use a Kling API video_id for a matching clip. Confirm face detection, select a face ID and the corresponding WAV, then approve one paid submission. Keep the task ID for status checks. Audio starts at zero in each clip. Check at least two seconds of overlap. No automatic retries or multi-job spending. This path does not upload a local video. The adapter has mock coverage only. Verify provider access, region, detected face and result on one short clip before scaling up. Run node --test tests/perform.test.cjs tests/reference.test.cjs locally.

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

## 2.0 · The Impossible Dance

Run the practice player at dance.html. Its four tracks are synthetic examples of a delay, a lead and different amounts of smoothing. No personal media, measured user trajectories, credentials or job identifiers ship with the site. Open a local Dance.json and the matching Dance-R.mp4, Dance-A.mp4, Dance-B.mp4 and Dance-C.mp4 in one selection. Local files remain on the device. A track without a movie drives a schematic figure. This player consumes measurements and does not infer a body from arbitrary uploads.

Batch offers A (3.0 Motion Control), B (4.0 Omni motion reference), C (4.0 Omni video edit), a combined A+B+C plan and a separate 4.0 Flash reference plan. B and C use different instructions on the same endpoint. For cross-model tests use one frontal eight-second SDR clip with at least 700 pixels on the shorter edge. The browser targets 720 on undersized clips when rendering for Omni. Select one subject image separately. Ask for the same speed and duration, 720p, a static full-body framing and no audio. Verify returned aspect, frame rate, duration and audio before comparing. Both input and output duration affect Omni billing. The manifest is a preparation aid and never submits jobs.

### Measurement contract

The eight-second file has tracks and optionally head, each a list of four arrays in R,A,B,C order. Each array holds 240 finite horizontal coordinates sampled at i / 30 seconds from the start. Interpolate source positions at native frame timestamps. An upsampled trajectory does not supply additional observations. Each track uses its own 5th to 95th percentile range. This tests shape independently of framing and absolute distance. Static signals have undefined correlation.

Compare Pearson correlation over samples 12–227 inclusive, searching integer offsets of −8 to +8 samples. A negative offset means the output leads. Velocity uses a symmetric difference over two samples. Turns require at least 15% excursion on both sides within four samples. Match one turn of the same direction within two samples after alignment, without reuse. Inspect misses with Next miss. The align toggle changes playback, position and velocity columns. Timing, turn count and sharpness retain their original definitions.

Sharpness is the median signed ratio of output to input second differences with a two-sample stride at the eight strongest source changes separated by at least six samples. It depends on sampling phase, motion blur, lag and silhouette thresholds. Values over 100% can reflect overshoot. Treat it as exploratory. Frame stepping uses a 30 Hz clock. Browser playback can drift during decode. A single take cannot establish a model ranking or identify which joint caused a pixel change.
