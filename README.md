# The Operative Loop

## Studio 3.20.1 · Continuous shots

In [Canvas](memory.html?v=3201#canvas) select All sections · ZIP → Full body · continuous shots. Choose 8 or 10 seconds and zero handles for adjacent shots. Use the same dancer throughout. The original per-section export remains available.

## Studio 3.20 · Meaning

Open [Director Canvas](memory.html?v=3200#canvas) → Lyrics · Meaning. For a silent test choose Example, Build scenes from lines, then Play. For audio, load a ZIP with a lead vocal stem. Add one TXT phrase per line, repeating choruses in full. Paste or open the text, or include it in the ZIP. A unique highest priority file wins (LRC, SRT, named lyrics TXT, other TXT). Choose the vocal if necessary. Press Sync after pasting. Tap a card to seek, play the line, adjust by 100 ms or set it at the playhead. Save LRC before leaving. Apply to one selected section or rebuild the arrangement and fine-tune its nodes. Restore previous scenes returns to the pre-Meaning arrangement for this song in this tab. The regular save includes applied scenes and their lyric labels.

## Studio 3.19 · Shot Pairs

Open memory.html → Video export → Batch. Select a full-body target, tap the face in the left preview and fine-tune the portrait. Use Dancer or 3D puppet for dual cameras. Choose As staged for one view per section. Record and save Canvas.zip. Pair each movie with the identically named JPG and TXT. Use edit.json trimIn and trimOut in seconds before joining the shots. This does not submit a generation.

## Studio 3.18 · Director Canvas

[Open Director Canvas](memory.html?v=3180#canvas). Tap a section, then Character, Camera, Instrument or Expression. Try routing alternate steps to the left and right brows. The close-up and live monitor show changes on the current section. The detailed editors remain available below.

Use Character → LHM · MP4 / ZIP to bring a completed shot or a camera pass back into the song. For new poses load the private character checkpoint in One Take. See the [round-trip guide](docs/NEURAL-ENGINE.md).

## Studio 3.17 · One Take

[Open One Take](memory.html?v=3170&engine=1#canvas). Import a song and select a full-body photo. For close-ups, mark the two pupils from screen left to right and the centre of the mouth. Try the alternating eyebrow preset in Canvas. Pick a short sample and two cameras before attempting all sections.

One Hugging Face Job can now render multiple camera passes from one reconstruction. Save the private character checkpoint separately from the rendered clips. Read the [Neural Engine guide](docs/NEURAL-ENGINE.md) for limits and differences between Canvas and GPU output.

## Studio 3.16 · Ensemble & Multicam

[Open Canvas](memory.html?v=3160#canvas). Select a section, choose Dancer or 3D puppet, then Apply scene to all sections. Undo restores the previous scene settings. Body routing, beat patterns and movement methods are optional. Section boundaries, families and transitions remain independent.

Use Batch · full body + head in video export. Choose a close-up scale, handles and optional split length. Export video records sequentially, so keep the tab visible. The results list includes previews, individual downloads, editable Kling prompts and copy buttons. The ZIP contains the original Kling.txt and edit.json with planned trim times. Download current prompts separately after editing. No remote generation starts automatically.

For two characters choose 3D from image, store one fitted figure in A, then load another and store B. Enable both to render separate takes using the same motion. Two cameras and two performers produce four takes per part. These local characters live only in this tab. The head camera follows the rig in the local renderer. Imported LHM movies are flat video files. Use the existing video close-up controls for those.

## Studio 3.15 · Neural Engine

Open [Neural Engine](memory.html?v=3150&engine=1#canvas) on the authenticated deployment. Rehearse locally for free. Connect a personal Jobs token only for [the experimental GPU workflow](docs/NEURAL-ENGINE.md). Static mirrors support local and manual comparison only.

## Studio 3.14 · Digital Twin

Open [Digital Twin in Canvas](memory.html?v=3140#canvas). Choose Digital Twin and Play for a silent six-second test. A renders the local dancer or control rig. B only displays a clip you import. For a private GPU handoff, load a full-body photo, use Image → 3D and create a kit. See [the comparison protocol](docs/DIGITAL-TWIN.md).

## Studio 3.13 · Turn to 3D

Open [Canvas](memory.html?v=3130#canvas), choose Turn video → 3D, select a clip, then Auto build. Start and end facing forward, turn once over 10–15 seconds with arms slightly apart and keep head and feet visible. Use a fixed camera and even light. Press Play to animate the result. Add ZIP audio for music.

## Studio 3.12 · Multiple views

Open More views in [Canvas](memory.html#canvas). Start with a front photo or select Front from a paused turn video. Scrub to a profile and a back view, or import separate photos. Apply each view before moving on. Use Align face to verify the mouth before a close-up.

## Studio 3.11 · Photo to 3D

In [Canvas](memory.html#canvas), load a full-body photo, add a ZIP of stems and press Play. Image → 3D assigns the photo to the puppet. Drag to turn it. If alignment fails, use Fit joints and adjust the markers before applying.

## Studio 3.10.1 · Interruptible image import

In [Canvas](memory.html#canvas), Choose image or video keeps playback available during image analysis. Use still now skips the remaining models. Use body now keeps the extracted dancer without waiting for face tracking. Cancel image import retains the previous figure.

## Studio 3.10 · Anticipation

In [Canvas](memory.html#canvas), use Choose image or video for a local photo or a gesture reference film. A second selection can supply the other input. For music, use ZIP / audio. Under Face tracks, choose Stink Face, select a bass stem and tap 150 ms. Scrub across a gold onset marker to see the expression rise ahead of it. Add a different lead time for each mapped expression. Off restores level following with Attack and Release.

## Studio 3.9 · Expression dynamics and personal dancers

In [Canvas](memory.html#canvas), choose Your image at the top to replace the bundled dancer locally. For motion, use one front-facing person including hands and feet. Restore dancer reverses the swap without resetting the song or movements. In Face tracks, choose Stink Face, select a bass stem and adjust attack and release. A second expression can follow a different stem in the same section.

## Studio 3.8 · Face tracks

In [Canvas](memory.html#canvas), choose a dancer, puppet, portrait, tracked face or drawn face. Use Eyes, brows and expression to jump to Face tracks below the limb lanes. Choose Stink Face and adjust the base intensity. Tap an unassigned eyelid pad to start with a quarter-note pulse, or choose an instrument or logic track. Each section remembers its own settings.

## Studio 3.7 · Pulse and expression

Import an audio ZIP in [Canvas](memory.html#canvas). Motion tracks estimates BPM and a downbeat for steady 4/4. The eight pads span two bars, including silent beats. Choose Pulse 1/4 to trigger every selected beat or pick an instrument to gate its detected attacks. Pause and use Set 1 here to correct the estimate.

Select Dancer or 3D puppet, then open Head in the body tree. Pick Mouth and an isolated vocal. Use the head zoom and expression sliders while playing. Return via the Body heading to adjust the original head movement. Reopen the same tracks before recalling a saved project.

## Studio 3.6 · Rhythm logic

Tap the eight numbered pads to loop a custom sequence. Under Motion tracks, combine two sources with XOR, AND, OR or A without B. Add the result and select it for any limb. The audio mix is unchanged.

## Studio 3.5.2 · Alternate hits

Select a section or a limb in Canvas and choose Anslag (Hits). Try the same drum on both arms with alternating starts on 1 and 2. Each section starts counting again. Playback and export use the same selection.

### [Canvas 3.5.1 · Kling](memory.html?v=351#canvas)

Choose a section and press Kling. Save the prepared reference and generate in Kling. Import the result to restore its timing, then use it in Canvas with the original mix. [Instructions](docs/DIRECTOR.md#351--kling).

### [Studio 3.5 · Elastic Time](memory.html?v=350#canvas)

Open Elastic Time under Export. Import a motion clip or use a freshly exported take, then make a silent MP4 and save its matching JSON clock. Import the generated performance in the same panel to recover the source timing. [Workflow, tests and limits](docs/DIRECTOR.md#35--elastic-time).

### [Studio 3.4.2 · Mobile playback](memory.html?v=342#canvas)

Pin the preview, rotate into split view and set independent export handles up to five seconds. Each take includes a motion prompt for manual use in Kling.

### [Studio 3.4 · Lip Sync](memory.html?v=340#canvas)

Import a ZIP with an isolated vocal. Choose Portrait for the demo dancer or Possession for your own video. Watch the mouth label while seeking. Section cards show duration and a miniature. Export one scene or a ZIP with overlapping handles for editing. Choose 3D puppet to try six beat-driven gestures and the front-facing photo dancer. [Instructions and limitations](docs/DIRECTOR.md#34--lip-sync).

### [Studio 3.3 · Embodied Canvas](memory.html#canvas)

The dancer becomes a close-up portrait at 8 seconds, then a rotating 3D puppet at 16.5 seconds in the silent demo. Choose Possession for an uploaded video. Assign stems to facial features and try a separate kick track for the puppet's knee. [Setup and limitations](docs/DIRECTOR.md#33--embodied-canvas).

### [Studio 3.2 · Transitions](memory.html#canvas)

Tap an orange node between two scenes. Pick Cut, Morph or Zoom. Use a section boundary, a grid pulse or an imported instrument hit as the cue. Preview the transition and export the stage with its soundtrack. The example is silent and shows the first morph at 8 seconds. [Controls, timing and video export](docs/DIRECTOR.md#32--transitions).

### [Studio 3.1 · Scenes](memory.html#canvas)

Watch the silent example cut from a dancer to a face at 8 seconds, then to joints at 16 seconds. Pick a song node and use Scene below the graph to choose a different view or add local videos. Load a song or ZIP for sound. [Scene controls and limitations](docs/DIRECTOR.md#31--scenes).

### [Studio 3.0 · Canvas](memory.html#canvas)

Pick the last chorus, tap the right arm, choose Repeat and set its pulse. Compare the first chorus. Load your own stems for sound. The example uses a silent 36-second timeline. The Studio menu connects the editors. [Canvas controls and Director monitoring](docs/DIRECTOR.md#30--canvas).

### [Director 2.5 · Anticipation](memory.html#anticipation)

Preview the first chorus of the silent example. Move the lead slider between 0 and 8 seconds, try Returns only, and compare the same transition with anticipation off. Load a song or ZIP for an audible performance. [Cue timing and audio troubleshooting](docs/DIRECTOR.md#25--anticipation).

### [Director 2.4 · Section Memory](memory.html#sections)

Try the silent A–B–break–A–B demo. Jump to the next return, adjust variation, then load a song or ZIP to detect section candidates locally. [Edit boundaries, link phrases and learn how the detector works](docs/DIRECTOR.md#24--section-memory).

### [Director 2.3.1 · Fill entire song](memory.html)

Load an isolated track or stem ZIP longer than the motion. Fill entire song enables Bounce by default when starting from Once. Playback traverses the song once, fitting gestures independently to each forward and reverse pass. [Timing and export](docs/DIRECTOR.md#231--fill-entire-song).

### [Director 2.3 · Gesture Learning](memory.html)

Play the silent demo or load a frontal clip and your stems. Choose an arm, leg or head, compare similar gestures and vary them on each hit. Mark a range for Loop or Bounce. [Learning, playback and export](docs/DIRECTOR.md#23--gesture-learning).

### [Director 2.2 · Movement Memory](memory.html)

Try the silent demo, tap an accent and repeat it on a second rhythm. Choose a film or open Movement Memory with A loaded in Director. Analyse locally and assign separate stems to each limb and the head. [Workflow and limitations](docs/DIRECTOR.md#22--movement-memory).

### [Director 2.1 · The Performer](director.html#perform)

Try the silent expression demo, load a voice or ZIP, and choose Use A for a local video. Mark accents at zero sync, turn up Sync and repeat a gesture under a continuing vocal. [Voice Batch, presets, recording and optional Kling setup](docs/DIRECTOR.md#21--the-performer).

### [Director 2.0 · The Impossible Dance](dance.html)

Play a synthetic timing exercise or open a local eight-second comparison. Switch between original and aligned timing, step through reversals and loop a single accent. [Director Batch](director.html#batch) prepares the same motion for three generation methods. See [measurements and limitations](docs/DIRECTOR.md).

### [Director 1.9.4 · Batch](director.html#batch)

Prepare multiple puppet Scores and videos locally. Choose a six or eight second profile, check each preview and save the clips, shared prompt and job manifest together as a ZIP. Add a subject image separately for generation. See [batch limitations](docs/DIRECTOR.md).

### [Director 1.9.3 · Puppet to dancer](director.html)

Record a Performance Score in [Puppet](studio.html?scene=stamp). Drag hands, elbows, knees or feet while the music plays and adjust gravity. Open the take in Director or load its JSON into A. The default photo dancer follows the motion. Save A as a silent guide. For music, [Full body](studio.html?scene=body) can replay the Score over the original Studio track. See [pose data](docs/PERFORMANCE_SCORE.md) and [export notes](docs/DIRECTOR.md).

### [Director 1.9.2 · Start with your own movement](director.html)

In Studio record a video, stop recording and choose Open recording in Director. Keep the studio tab open until A is ready. For a saved recording select A in Director. Play at normal speed with the original sound and mark accents before generating. A ragdoll Score can also be opened as a silent video. Add B later for playback and comparison. See [the workflow](docs/DIRECTOR.md).

### [Director 1.9.1 · Compare two clips](director.html)

Choose a reference and an output, then Measure. Arm motion works offline with a fixed camera, arms initially down and the performer centered. Wrists uses MediaPipe for anatomical estimates. Sync preview applies a median offset without changing either file or the measured timestamps.

### [Studio 1.9 · The Director](director.html)

Play Counterpulse at half speed. Jump to the screen-left double pop and step through the 600 ms hold. Select the remeasured take to compare the local feedback pass with the original. Use the export panel to save a new silent guide. For a transfer, download Dancer and Subject and choose video orientation in Motion Control. The prompt is editable. Upload the two clips to Measure your clips for a local wrist comparison. The website has no Kling credential and cannot spend credits. See [the experiment](docs/DIRECTOR.md).

### [Studio 1.8 · Choreography](studio.html?scene=choreography)

Press Play to see an example arm trajectory. Choose an instrument or alternating beats for each event. The upper trace shows joint height and the lower strip marks musical matches. Load a short video under Full body, let tracking see a complete movement, choose a wrist, knee or ankle and press Analyse. Screen sides follow initial detection. Adjust tempo and bounds in Move to the beat. Unlink returns to normal timing. Use the [score guide](docs/PERFORMANCE_SCORE.md) and [private render form](renderer/README.md) for offline playback.

### [Studio 1.7 · Neural Renderer](studio.html?scene=neural)

Record or load a score, then select Target video. In Move to the beat select the number of beats per direction, set the shared tempo, choose the clip boundaries and enable Bounce to reverse every second pass. Ease at turns slows the image at both ends. The audio and score always advance. The web preview uses WebGL. Use the [offline LivePortrait renderer](renderer/README.md) with the exported JSON and original media for neural output.

Full body offers MediaPipe Lite, Full or Heavy. Play a visible arm movement, choose the hand and select Find extremes. Studio takes the sampled wrist height relative to the shoulder and sets a bouncing interval. Edit the interval to correct missed poses. The hand selector follows the screen side at initial detection.

### [Studio 1.6 · Performance Score](studio.html?scene=score)

Record eight timed controls and apply them to another face. Choose Record motion, Finish and save, then Target video. Press Play after tracking starts. Try Loop take or remap a single pulse from a pupil to a whole eye. The latest take stays locally where available. Export JSON to keep additional takes. [Format and replay guide](docs/PERFORMANCE_SCORE.md).

## From Logic to Consciousness

A browser puzzle game about building a clock, memory and eventually a learning agent from small local operations. The central question is what a player can construct from rules they can inspect.

**v2.0 · Pattern lab** is playable in Swedish and English. Choose SV or EN in the header. The browser remembers the choice when storage is available. Download [index.html](index.html) and open it directly in a modern browser. It works offline and requires no installation. For a local web server run `python3 -m http.server 8000` in the repository root and visit http://localhost:8000.

## [Studio 1.5 · Performance Transfer](transfer.html)

Choose a performance with sound in 01 and the destination video in 02. Use a single visible face in each. Wait for the tracker, then play. Pause at a smile. Switch Method between Hybrid (default), Motion only and Copy image details. Hybrid uses real detail inside the mouth from 01, adapted to local light by a tiny network fitted in memory. Motion only keeps all pixels from 02. Copy image details uses broader source patches. Compare each eye and the mouth with the original by moving its slider to zero. Record restarts from the beginning. Keep the tab visible and use Share / save after stopping. On iPhone choose Save Video or Save to Files. A local player, Open video and Download file are also available in both recording views. Keep the tab open until you have saved the clip. Format follows the browser (MP4 or WebM). Local files stay in the tab. Tracking requires access to the existing MediaPipe runtime and model hosts.

## [The Operative Studio 1.3.1 · Visual Instruments](studio.html?scene=visual)

- **Reuse a pair.** Load or generate A, B or both in slot 1. Switch to an empty slot and choose **Images A/B**. It copies the last visited pair with its alignment and follows the destination sound. Use **Copy A/B from** to pick another source explicitly. Each slot keeps its own region, sound, beat settings and prompts. Replacing, clearing or adjusting one copy leaves the others intact. Files live in the current tab until reset or reload.
- **Shape and extremes** shows two close-ups of the selected region. Tap A or B to audition just that endpoint, then choose **Follow audio**. Use **Size and motion** to change the bounds or the local effect range.
- For alternating eyebrows select **Kick** for both. Choose **Every second**, starting on 1, 3, 5 for one and 2, 4, 6 for the other. The selection filters motion only. Detected hits follow the source, including gaps. Tempo counts from track time zero at the shared BPM. Try both on the missing beat at 7.5 seconds in the demo.
- Import or generate B to align it to A. If A is empty the original is used. A single frontal face in each image works best. The face model downloads on demand and compares stills on the device. Toggle matching off for nonhuman subjects. Fine-tune horizontal and vertical shift, scale and rotation under **Fine-tune B**. Reset sliders keeps the automatic fit. Align again clears manual adjustments and repeats the fit. Large changes of viewpoint or facial shape can still produce doubled edges.

## [The Operative Studio 1.2 · Visual Instruments](studio.html?scene=visual)

1. Press Play or drag the feature slider silently. Start with the smile. Select one eyebrow and choose a different source. **Follow audio** releases the selected control without stopping the track. Use the existing sound tree to solo a source, load music or import aligned ZIP stems.
2. Select one of eight slots and name it. Tap the image to move its centre or drag across the desired area. Adjust the ellipse in **Shape and extremes**. The outline is a guide and stays out of exports. **New subject** replaces all eight regions and their images. Save any edits first.
3. Choose a local effect, set A and B amounts and audition each end. Save A or B to render a still of that feature alone. For arbitrary changes, import one or two images. Keep A framed like the original. A missing endpoint uses the original. The Prompt buttons copy instructions for manual editing in ChatGPT. Use **Save original** for a clean reference.
4. Import a short muted transformation clip such as a Kling export. The first frame corresponds to 0%, the last sampled frame to 100%. Drag backwards or invert a sound. A 16-frame sample grid keeps memory bounded. Large motions may show double edges.
5. Recording uses the existing export controls. Session settings and media live in the tab. Local deformation and endpoint rendering require WebGL. Without it, imported images and clips use a simpler ellipse composite.

### Optional image generation

The static checkout works without credentials. A protected host can mount [visual-api.mjs](visual-api.mjs) at `/api/visual` with a server-only secret and a trusted, platform-supplied visitor identity. The deployed Studio uses the existing restricted Site audience. Never trust a client-supplied identity on an unprotected server. Do not expand access without reviewing authorization and spend limits.

The Generate buttons appear only when the server reports availability. Each confirmed action sends a JPEG of the entire subject and the selected instruction to OpenAI for one paid edit. The response is held in the tab. The local renderer applies only the selected area. The clip, audio and other endpoints are excluded. Controls for imported files remain available without this integration.

## [The Operative Studio 1.1 · Metamorphosis](studio.html?scene=morph)

1. Drag **A → B** in silence to compare the bundled portrait and its alternate hairstyle. The slider temporarily overrides all sound controls. Press **Follow audio** and Play to hear the demo. Bass changes the shape and treble moves the locks.
2. Select **Image A** and **Image B**. Use two stills of the same person with a similar angle, crop and background. Keep both eyes visible. The face comes from A, even at 100% B. Matching the eyes corrects small changes in position, scale and roll. A very different pose or fringe can produce seams. **Demo pair** restores both originals.
3. For a new B, expand **Create image B in ChatGPT**. Edit and copy the prompt, save or share A, attach A to the chat and paste the prompt. Save the generated image and choose it as B, or use Paste B when supported. Sharing is explicit. Opening ChatGPT does not transfer a picture or sign the site into an API. No API credentials are required or stored.
4. Choose **Load music** or a ZIP of aligned stems. Try Kick for **Hair A → B** and Snare for **Wind in hair**. The wider routing table also controls tips, volume, waves, shine, warmth and rim light. Use inversion to make a hit return to A, or change the motion curve. Audio and images stay in memory until replaced or reloaded.

The built-in pair has precomputed masks. Custom photos require the MediaPipe face and hair models over the network. The browser processes one photo at a time locally. WebGL provides the hair effect. The 2D fallback crossfades whole aligned portraits. This style is for stills. Select Possession or Full body for video.

## [The Operative Studio 1.0 · Full body](studio.html?scene=body)

1. Press Play. In the demo the left foot lands on the kick. Tap the other knee or ankle, then choose **Kick → stomp**. Try assigning a snare manually to the second knee. Toggle **Show joints** to hide the handles. They never enter video exports.
2. Drag a knee vertically for several beats and release. In stomp mode drag down on each hit, then up between hits. The local model learns how you move from recent changes in the selected sound. Repeat to add examples. **Kick → stomp** starts at zero lead. Compare a longer prediction horizon under **Teach the body**. Use **Forget** to recover the direct sound route.
3. Choose **My photo** or **Video**. Tracking starts on import in Full body or Possession. Keep one person in frame with hips, knees and ankles visible. A still needs only one detection. Choose **Track face** for portraits or select **Video · FX** to process the entire image. Videos loop silently against the Studio soundtrack. Load your own audio or ZIP separately.
4. For clean hits use a ZIP containing a named kick stem. The shortcut prefers Kick, then Drums, then the bass band. Check the source dropdown. Estimated stems can contain other sounds. Import music before teaching because changing the mix clears lessons.

Body motion requires WebGL and a browser that can decode your file. Tracking loads MediaPipe and its weights over the network. The demo has built-in pose data. Your files stay on the device. Fast motion, crossings and busy backgrounds can expose outlines or gaps. Try shorter clips, a still or lower movement strength on mobile.

### Possession and Ragdoll

- Open [Possession](studio.html?scene=face) and press Play to experiment with the portrait. Its built-in anchors work without downloading the tracker. Choose a target and sound below the stage or use Map sounds for a starting assignment. Map sounds replaces all eight routes and resets strength and inversion.
- Load your own music or ZIP, then a clip with **Video**. Choose **Track face**. If tracking was stopped, choose **Start tracking**. Use a well-lit frontal shot of one person. Screen left and right control separate brows and pupils. Other destinations are mouth, skin, hair length and hair wave. These controls also accept learned gestures and frequency sweeps.
- With Hair checked, the segmenter supplies a mask for expanding and waving existing hair. Effects require WebGL. Tracking needs internet access to load MediaPipe Tasks Vision 0.10.14 from jsDelivr and model weights from Google Storage. The app processes frames locally. Turn off tracking to release the models. Leave Hair unchecked for a lighter session.
- Open [Stomp](studio.html?scene=stamp). Press Play and tap a knee, foot, arm, head or torso. Choose its sound below the stage. For either knee, toggle **Stomp** and try Kick. Zoom follows the selected control, Rotation turns the camera in the image plane and Reset view restores the framing. Both legs support stomping independently.
- Choose **01**, **02** or **Duet** in the stage toolbar. The initial view is 01. The choice sets the default export cast. Export can still override the cast. The two attention histories continue to evolve.

### Embodiment

Start with Ragdoll. In **Teach the body**, choose Left arm and drag vertically in time with the music for several beats. Touch starts playback. Release to fit a small local regression model. Repeat on a different passage to add examples. With the pad focused, Space starts and ends a take and the arrow keys change its height. The amber line shows your last gesture and mint shows model output at the same playback times. Try a later passage you did not demonstrate.

- **React now** estimates your movement from recent input levels.
- **Predict** estimates your movement 0–400 ms ahead. The default horizon is 150 ms. The model learns regularities and can miss unexpected events.
- **My gesture** plays recorded values at their original positions and returns to zero elsewhere. The latest take wins where gestures overlap.
- **Play from take** jumps to the last example. **Forget** clears the selected control. The model retains up to six takes per control, 0.6–30 seconds each. Lessons live in memory until a mix change or reload. Each style shares the same eight control slots.

Use **Video** to open a local MP4 or another browser-supported clip, including a downloaded Kling export. The clip loops muted against Studio time. Select Twist, Waves, RGB split, Zoom, Pan, Lift, Mirror or Glow in the teaching panel, or route a stem to that effect. Set other routes to Off to isolate one effect. The default export for footage is performer 01. The Video FX style processes the whole frame. Switch to Possession for tracked local effects. The 2D fallback offers zoom and rotation. No video or music is sent to a generation service.

### Modulation

Try [Portrait](studio.html?sweep=face) or [Ragdoll](studio.html?sweep=body). Press Play. A quiet test tone travels from 120 to 1920 Hz and back over 12 seconds. The first two controls follow opposite directions of the same sweep. Switch styles to compare the motion. Serve the repository over HTTP for the WebGL portrait texture.

In Recognition, select a stem, then open Modulation. Choose peak frequency for an isolated tone or spectral centre for changing brightness. Enter lower and upper Hz limits, or take the frequency bounds of the spectrogram selection. These limits apply across the entire stem. Preview the curve and adjust smoothing. Select a target and press Route curve. The route stores a snapshot until a new mix loads. Adjust the settings and press Route curve again to update it. Reuse an existing curve in other routing menus and use ± for complementary motion. Each curve has its own smoothing and bypasses beat prediction. LFO uses playback position with a period of 1–60 seconds.

Portrait uses a fictional face on a WebGL relief mesh. It supports small turns and expressions. The 2D fallback shows a still portrait. Ragdoll is a planar articulated puppet with damped joint motors and gravity. It has no ground collision solver.

Select Microscope to drive two vacuoles and a nucleus, Nacre for an iridescent face or Orbits for an abstract instrument. Route Kick and Snare to the first two controls. Tap ± beside one control to reverse its response. The strength slider still sets its maximum.

Use **Open ZIP of stems** and select 2–7 aligned recordings. Exclude the master mix. The sound tree uses those recordings directly for solo, manual focus, motion and spectrogram search. Use an unencrypted single-volume ZIP or ZIP64 archive with stored or Deflate entries. Choose browser-decodable audio such as WAV or MP3, up to 120 MB and five minutes per file. Start with short clips on mobile. Durations must match the first stem within 250 ms. The studio pads short tails and plays a 24 kHz mono mix. The files stay local. Teaching with a stem selected uses its envelope in memory. It does not update the separation model.

In **Export video**, choose 9:16, 1:1, 16:9 or 4:5 and either performer or both. Start recording during playback to capture from the current playhead. Pause first to capture a whole A–B section. Keep the page visible. Stop recording leaves the music running. Pause ends both. Choose Save video once encoding completes. Real-time capture includes the current monitor output, volume and mute. Changing solo or seeking ends the take. Recording requires canvas capture, Web Audio and MediaRecorder. The browser selects MP4 or WebM, up to 90 seconds. Save before recording again.

If playback stalls, press Play again when prompted or choose Restart audio. Your routes and position are preserved. [Train a candidate locally](docs/LITE.md#aligned-recordings) from your own multitracks. The browser still uses the original Lite weights.

[Open the studio](https://operative-loop-clock-std3rr.tileddot128.chatgpt.site/studio.html) or serve the repository as described above. Keep studio.html, motion.js, render.js, separate.js, perception.js, recognition.js, recognition-ui.js, neural.js, lite.js, lite-weights.js and studio.js together. Use a local HTTP server for the worker.

### On-device separation

Lite · INT8 starts automatically on the demo and imported mixes, including on iPhone. In Sound tree, wait for the six stems and press Solo. Switch Local separation to Quick to compare the previous method on the same passage. No model service, ONNX runtime or external weight download is needed for Lite. If the worker fails, the studio reports the fallback to Quick. Use isolated source tracks when you need clean recordings. The synthetic training set targets percussion, bass and pitched sounds. Singing and melodic instruments may overlap.

See [Lite training and evaluation](docs/LITE.md) for reproduction commands, measured results and limits.

### Recognition

Select a source above the spectrogram. Drag horizontally for time and vertically for frequency. Use the pan slider and zoom buttons to isolate a short sound in a longer recording. Preview pauses playback and plays only the highlighted band. Find similar searches the entire selected track. Tap a timestamp to audition a result. Adjust Similarity and choose a body part with Route matches. Each binding keeps a separate snapshot until replaced or the mix changes. Try the default demo selection on one eyebrow and select a high transient for the other.

### Optional HTDemucs

On iPhone and iPad the full model is paused following a black screen report. Lite, Quick, recognition and external stems remain available. On desktop use Load AI after local separation. Allow approximately 181 MB for the model plus runtime downloads. Music stays on the device. A compatible local model file can replace the checkpoint download. The WebAssembly worker can be slow or exceed phone memory. Try a short clip first. Look for an active HTDemucs status and Vocals in place of Melody. Without successful inference the existing local estimator remains active. See [recognition and model details](docs/SIMULATION.md#studio-05--recognition).

### Local estimates and listening

1. Press Solo on Kick, Snare or Hi-hat. Use Drums for the parent and Full mix to restore the original. The studio estimates six mono stems automatically from the demo or a local file. Expect bleed, especially on dense mixes. Melody is an estimate of a dominant pitched part and can include voice and instruments.
2. Drag a sound name to a labeled body part or select the name and tap the destination. Both dancers use direct assignments. To compare different instruments, leave body, sway and nod on Focus and select independent sources under 01 and 02. Choose Auto for free attention.
3. Set A and B to repeat a passage. Solo other branches without resetting the section. Full track removes the section. The demo repeats by default and imported mixes play once.
4. Open Auto to observe learning, freeze or swap memories. Load aligned isolated tracks A and B for manual comparison. Use supported files up to 100 MB and ten minutes each. Start with shorter clips on phones because decoding and separation can be memory intensive. The session resets on reload.

See [the signal model](docs/SIMULATION.md#studio-04--perception) for the separation assumptions and [design decisions](docs/DECISIONS.md) for limitations.

## Play

The game opens in **◎ 2.0 · Pattern lab**. Step twice. The cells turn, the green contour changes, and the spectrogram alternates between two groups of bands. Play the six-second loop or animate silently. Switch from Rows to Neighbors, pin one step and advance once. Can two different fields make the same sound? Use Next trial for a guided experiment, then find the gate that makes the field go quiet. Try motion when the last puzzle is solved.

Tap the spectrogram to inspect the nearest frequency bin and level. The purple radial marks show harmonic strength. The green outline wraps one waveform around a circle. Orange shows a pinned comparison. Use the slider or Step for keyboard navigation. Changing the model pauses playback. Save trial keeps one recipe in local browser storage. Loading it recalculates the entire run.

The **◎ 2.0** button returns from every chapter. Import reads the selected chapter when pressed. Earlier chapters supply waveforms or bits, 07 supplies the selected track mask, 08 supplies the current field and rules, and 09 supplies a frame, its rules and sound mapping. Send the inspected tone to 03, the inspected field to 08 or all 16 frames and the mapping to 09. The chapter speed controls remain independent. In 03 and 04 the live spectrogram scrolls while the main tone plays. Close that panel to stop its analysis.

For the guided route, select **Start with the clock** to begin in **01**. Follow the arrow to carry your work forward. The chapter tabs let you explore freely. The short line under the guide shows what crossed the chapter boundary. Switch between Swedish and English at any point.

### 01–03 · Build a pulse and shape its sound

In **01 · Klocka**, begin with one bit. Select **Koppla ihop** or drag UT to BIT. Choose **Stega** to advance once or **Starta** to run. After two periods select **Byt fas** to solve the puzzle from the opposite initial bit. **Fortsätt till frekvens** carries the clock rate into chapter 02. The shortcuts below apply to chapter 01.

| Shortcut | Action |
| --- | --- |
| B | Set the opposite bit and start a fresh trace |
| K | Connect or disconnect feedback |
| S | Pause and advance one tick |
| Space | Run or pause when outside a focused control |
| R | Reset the puzzle |

To design a different source, open **02 · Frekvens** and choose **Forma klangen** after tuning. Select **Spela ljud** at a low volume or work silently. Set one pulse per beat at 120 BPM. Use the slider or type a value in Hz, then press **Kontrollera**. Find A3 and double its frequency to discover the octave. Compare the four-period view with a fixed 10 ms window.

Watch **Automatisk dämpning** while doubling 220 Hz to 440 Hz. The monitor reduces gain as pitch rises. The graph and saved pulse keep the original waveform. Continuing into 03 during playback can lower the volume slider there to ease the transition.

**Spara puls** keeps up to four local recipes. Select a saved frequency to recall it. Nothing is uploaded. If browser storage is blocked, blocks last for this session only.

In **03 · Klang**, pick a saved pulse or a demo. The dashed amber curve is A, the reference. The solid green curve is B, the edit. When you enter 03 from 02 through Shape, Next or the chapter tab, A keeps the original waveform and B starts as a 50% pulse at the same frequency. Adjust the width immediately. Try 25% and compare the even harmonics. Expand the two groups under the spectrum to edit harmonics 4–8 and 9–16. Each slider shows its source frequency. Set symmetry before mixing. A new symmetry regenerates the preset spectrum and clears manual edits. Select **Återställ B** for an exact copy of A. Compare A and B at low volume or work silently.

**Live editing in 02–04.** At low volume, play a 220 Hz pulse and sweep Symmetry between 10% and 90%. Listen for a smooth change in timbre. Repeat with harmonic 2 and the phase dial in 04. During a fast drag, audio follows the latest requested shape through a short crossfade. The graph and saved block use the selected settings immediately.

**Try Fourier in 03.** Pick Sine at 50% symmetry. In the one-cycle plot, move the sum to 1. The green trace already covers the gold trace. Move symmetry to 25%. Harmonic 2 appears at about 30% of the fundamental. Increase the sum to 16, then lower harmonic 2 to zero. Can you see what it contributed? The sum slider only changes the comparison plot. The harmonic sliders update the full B waveform and its sound during playback. Reset the mix to undo individual edits or return to 50% to recover a pure sine. Try the same steps on Triangle and Sawtooth.

If Klang seems silent, press **Testton · 440 Hz** for an independent beep. Press **Spela ljud** for the selected waveform. Blocks below 20 Hz start in 220 Hz preview mode. The monitor switch plays the alternate pitch. It leaves the original display and saved recipe intact. Check the volume and audio status before changing system volume.

1. Choose **Puls** and narrow it to a quarter of a period. Check your answer.
2. Select **Sinus**. Set the third partial to half the amplitude of the fundamental and check again.
3. Save the sound. Select the new block to make it an editable reference. The last eight distinct timbres are kept separately from chapter 02.
4. In **Logisk rytm**, try the three gates and play the eight-step pattern. Open **Avslöja en dold grind** and find an input that distinguishes OR from XOR.

### Listening in 04 and 04b

Use **Testton** for an independent short 440 Hz beep. The sum of two identical sines at 180° is silent by design. In **04b · Grindar**, select XOR and **Rytm Y** to hear eight pulses even when the sum is zero. **Rytm A** and **Rytm B** isolate the inputs. The rhythm carrier has its own fixed level. The sum shares the volume in **04 · Fas**. A row of zeros has no triggers. If the test beep is silent, check the device output, media volume and tab permissions, then try the standalone page.

**Returning to Phase.** Start listening in 04 at 90°, visit 03 and return via the tab. The phase monitor resumes at the same angle. Use Next to bring B explicitly. Playing B or editing it also sends it through the 04 tab. Pause before leaving to keep playback off. For a slow source, try the 220 Hz preview switch. The displayed delay still describes the original period.

In **04 · Fas**, try the sine demo at 0°, 90° and 180°. Compare the upper pair of traces, the lower sum and the XY figure. Use **Enbart A** and **A + B** to compare without changing the level. Try a saved timbre or pass the current edit from chapter 03. In the resonance experiment press **Spela knuffarna**. Compare half a cycle with a full cycle. The orange bar marks the current pulse. Moving the spacing slider during phase playback engages the same effect. **Jämn ton** restores a steady tone. If the sum cancels at 180°, choose **Enbart A** in the experiment to hear the envelope. Volume and waveform come from the phase lab.

**04b · Grindar** is a short interlude. Read the signs of the same two signals at eight points. Find a gate that gives eight ones in opposition and eight zeros in phase. The challenge checks a pure sine at both angles even when the lab contains a different sound.

### 05–06 · Give a row a history

The first two gate outputs set the memory pair. Keep the entire row for 05b. Memory A becomes the initial value for the first comparison. If all eight bits are identical, try the original A samples or the example. Follow the arrow to copy the row and its delayed version into the circuit builder.

In **05 · Minne**, connect both wires and run eight steps. Then write 01 and later 10, running again after each write. Use **Stega** to inspect a single update. The two paths each read the previous state. **Börja om** clears the circuit and lesson progress.

In **05b · Historik**, start with sound off. Mark Y wherever A differs from M, the previous bit. Check your answer, then change the initial memory and adjust your prediction. The three playback buttons let you compare the input, prediction and target without relying on color.

In **06 · Bygg**, choose the two parallel gates and a final gate. Follow the selected AB pair through all three maps. Try the editable eight-step tracks or copy the challenge from 05b. **Spara XOR** checks all four cases and saves the actual circuit in this browser. Reuse **Min XOR** to build a half adder. Combine two copies to handle carry-in. Select a row to inspect the two stages. **Öppna min XOR** reopens the gates. **Ny konstruktion** starts a fresh draft and leaves the saved chip intact until another circuit passes.

### 07 · Turn differences into hits

The guided import uses your 03 timbre when available, A and B from 06 and your verified XOR. Without a saved circuit the app labels a built-in XOR. Undo import restores the previous song in the current chapter. Use the tabs to revisit a workspace without repeating a guided import.

For a separate exercise, choose the starter beat in **07 · Composition** and set a tempo. Press Play or follow the bits silently. Select the kick and change its gate from A to AND. Four hits become two. Now flip B at step 3. Which instrument gains a hit? Try XOR on the snare with zero offset. A shared 1 triggers AND while XOR rests.

- 01 builds an alternating bit. Its steps per second control the simulator. In 07 each beat has two steps.
- Select a drum and choose a saved block from 02 or 03. Select **Shape and listen in 03** to hear the selected drum’s underlying waveform while editing. Noise, pitch drop and decay remain in 07. The kick previews at 220 Hz while its source stays at 62 Hz. Use **Använd klangen i 07** to apply your changes. Muted tracks and zero levels open the editor silently. Adjust pitch drop, decay and noise. Preview a hit before saving an instrument.
- Import the current A and B tracks from 06. If you saved an XOR, the selected drum receives its wiring and starts at zero offset.
- Save in one of four song slots. The six most recent instruments and song slots live in this browser on this origin. Keep the same address and browser profile to reuse earlier work. A separate local copy has its own storage.

### 08 · Hear the field

Choose **Hear the grid** for one scan. Each column plays in order from left to right. Higher rows make higher notes. Try three cells in a row and advance once. Three successive notes become a chord. Choose **Hear each step** and **Run** to listen as the field evolves. The selected drum supplies the waveform and the speed of the manual scan follows the tempo within a listening range.

In **08 · Space**, try three cells in a row. Predict the next orange row by marking the cells you expect to live. Press Check, then Step. Three horizontal cells become a vertical line. Step again to see the starting row return. Try removing 3 from the birth rule. Which two cells stop appearing?

- Select a drum in **07** and open its row in **08**. The first step becomes the leftmost cell of row four. You can also import any current track directly in 08. To start from a saved song, load it in 07 first.
- Tap any cell to start a new experiment from the edited field. Compare empty surroundings with wraparound edges. Rewind or scrub through recorded generations. Zoom, history window and playback speed change only the view. A run pauses at 2,048 updates. The field lasts for this session.

### 09 · Hear a return

Playback starts at one generation per second. Change speed from ¼× to 4× while playing. Pause and resume from the current frame. The rewind button returns to the start. Loop period repeats the detected interval, excluding the duplicate endpoint. Use Play with sound for the tone synthesizer. Playback stays silent until you opt in.

Try seed 3210 and choose **Compare tones** under **From pattern to timbre** before aligning the fields. With fixed pitch and neighbor counts, frames 2 and 6 sound alike. Switch to columns and compare again. The same translation now changes the spectrum. Reset sound restores the selected pattern type’s defaults.

- Choose a base frequency from 55 to 440 Hz. Link pitch to height, population or period. Adjust the weighting of harmonics 2–9.
- Live settings follow the detected pattern type and are kept in this browser when storage is available. The orange period readout compares the first two recorded shape cycles.
- **Save sound in 03** copies the current frame’s pitch and partials into the local sound bank. The saved timbre is a snapshot. The moving pattern remains in 09.
- Select **Grid** to bring back the spatial step sound. **Compare sounds** always compares spatial scans, even when the tone synth is active.

Choose **Compare sounds** on seed 3210. First you hear the orange outline, then the later field. Move the outline right one step and down one step and compare again. The same alignment gives the same stereo samples. The exact test still compares the cells. Live sound is optional and turns off on chapter change or when the page is hidden.

Can a shape return even when every step changes it? The orange cells on the left show an earlier frame. The right grid overlays its outline on the later mint cells. Use the four arrows to align them. Rings mark overlap. When all cells agree, choose **Test next period** to check a third frame.

- **Play from start** shows how seed 3210 evolved. **Show match** returns to the first detected pair. Scrub or pin another reference to test your own comparison.
- Try seeds 5, 4, 3210, 2 and 1. They demonstrate a stationary state, periodic return, displacement, extinction and no match within 32 steps, respectively. Recent runs keeps twelve trials in the current page session.
- For your own experiment, choose a track in 07, open it in 08, then select **Inspect in 09**. At step zero the game simulates 32 updates. Otherwise it copies only the recorded history through the cursor, including the rule and boundary choice.

The detector compares entire fields. A match establishes a repeating configuration under the selected comparison. Whether we call that the same object is an open question.

## Verify

The [journey tests](tests/journey.test.cjs) compare pitch, placement, silence and aligned audio buffers. The [control tests](tests/controls.test.cjs) walk the complete route and check cancellation on navigation. For a first-play session, ask a player to explain each transfer unaided and note the first unexpected change. Check speakers, headphones, touch and keyboard in both languages.

Run `node --test tests/*.cjs` with Node.js 22 or later. These dependency-free tests exercise the engine and simulated controls. For browser QA, test at 320 px and desktop width with sound off. Check drag and tap, both start values, pause on tab switch, restart and the bonus. Enable sound and check that only rising edges click in chapter 01. In chapter 02 check 0.5, 2, 220 and 440 Hz, pause, adjust volume and change chapters. Check stored blocks after reloading. The automated tests mock the browser and audio graph. They cannot establish output quality on a device.

For GitHub Pages, the repository owner can select **Deploy from a branch**, **main**, **/ (root)** in [Pages settings](https://github.com/std3rr/the-operative-loop/settings/pages). The game needs no build step.

For chapter 03, verify that a saved 02 block survives the upgrade on the same origin. Check that the A/B switch keeps pitch stable, symmetry reshapes every preset, and a custom mix survives reload. Listen to a gate mask and compare it with Y. Hide the tab mid-pattern and check that sound stops.

For chapters 04–05, test audio comparison and silence at 180°, then move to the interlude during playback. Check the inherited masks. Test all four writes, a broken connection, interruption by hiding the page and restart. Include touch and keyboard at 320 px. See [phase and memory tests](tests/phase-memory.test.cjs) for numeric expectations.

For 05b and 06, solve both starting states with sound off. Check a deliberately wrong circuit, build and reload the real XOR, and inspect 11 + carry-in. Exercise the phase test tone, silence, mask audition and navigation during playback on a real device. [Builder tests](tests/build.test.cjs) cover the truth tables. The audio tests check scheduled events, not speaker output.

For 07, inspect [composition tests](tests/composition.test.cjs) and [language tests](tests/language.test.cjs). Switch language during playback, check new hints and reload a song after editing the original timbre. Verify silent playback, speaker output and touch targets on a phone.

For 08, run the [neighborhood tests](tests/space.test.cjs) and [control tests](tests/controls.test.cjs). Check the orange row against the source drum pattern. Try editing and scrolling the enlarged grid on a phone. Compare both languages, narrow screens and keyboard navigation.

For 09, run the [detector tests](tests/emergence.test.cjs) and compare #3210 at steps 2, 6 and 10. Check the arrow controls, pause, narrow screens and the English and Swedish labels. Verify that #1 remains inspectable after opening another seed.

## First experiment

Start with a dark point at 0. Connect its inverted output back to itself through a one-step delay. Advance four times. The point should visit `0 → 1 → 0 → 1 → 0`. Use the rising edges to drive a second device. The player has built a clock relative to the simulator's event order.

## Explore the project

- [Agent instructions](AGENTS.md) guide each development session.
- [Roadmap](docs/ROADMAP.md) defines the next playable task and how to verify it.
- [Simulation](docs/SIMULATION.md) defines the logic, visual language and reference traces.
- [Decisions](docs/DECISIONS.md) tracks assumptions and unresolved questions.
- [Media register](assets/README.md) records permission and attribution for each asset.

## Contribute

Pick a small observable behavior. Describe the starting state, action, expected trace and actual trace in the issue or pull request.

The project is public. A code license remains to be chosen. Check individual media terms before reuse.
