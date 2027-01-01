# Media register

## Studio 3.17 · Private characters

A OneTake.safetensors checkpoint contains a reconstructable likeness. Keep it private alongside source photos. Loading it for a new job sends character data to the renderer. The checkpoint, generated clips, personal media and access tokens do not belong in this repository.

## Studio 3.15 · Neural Engine

The GPU path sends a working JPEG and body parameters to the personal HF job only after consent. No personal inputs or credentials ship with Studio. lhm-job.py adapts the official public LHM container at runtime. Weights and upstream code remain external.

## Studio 3.14 · Digital Twin

The test dance uses procedural gesture commands. The private download contains the user photo and body data. No user photos, neural weights, tokens, rendered user clips or GPU credentials belong in this repository. A local demo fallback is labeled as a control rig.

## Studio 3.13 · Turn to 3D

The local turn scanner reuses MediaPipe Pose Landmarker Lite and Face Landmarker through vision.js. Model downloads require network access. The clip, selected frames, masks, point clouds and generated textures are processed in the browser and excluded from the score and repository. No third-party generation service is used.

## Studio 3.12 · Multiple views

Turn video stays on device. Selected frames are limited to 768 pixels on the longest side. Rear texture, profile measurements and manual face points last for this session only. No private images are bundled.

## Studio 3.11 · Photo to 3D

The demo reuses the registered dancer and mask. The browser builds geometry at runtime. Personal source images and generated textures are session-local and excluded from the repository and score.

## Studio 3.10.1 · Interruptible image import

Canvas now uses a local working copy at most 768 pixels on the longest side for still import. This supersedes the earlier 1152-pixel limit. No imported photos, masks or landmarks are packaged with the site.

## Studio 3.9 · Expression dynamics and personal dancers

User photos are decoded in the browser and resized to at most 1152 pixels on the longest side. The existing vision loader downloads the model files when needed. The image stays local, is excluded from saved scores and appears in rendered exports when selected. No personal media or new model weights are bundled.

## 3.4 · Local speech model

[HeadAudio 1.1.0](https://github.com/met4citizen/HeadAudio/tree/fda35c9b21197001787ddebdc877e0cd05ffc52e) by Mika Suominen, MIT. [head-audio-worker.js](../head-audio-worker.js) retains the notice and combines parameters, ringbuffer, vadgate, mfcc, classifier and processor with the base64 data from dist/model-en-mixed.bin. The wrapper reads the record headers, means and inverse covariance factors and collects viseme events at 16 kHz. No new character images or audio recordings are bundled. The same fictional dancer texture supplies the portrait and projected body.

The Studio portrait is bundled for local rendering.

Use `audio/` for short MP3 or Ogg playback files, `images/` for optimized WebP or PNG images and `icons/` for self-contained SVGs. Prefer lowercase descriptive names. Keep large editing masters and frequent binary revisions outside normal Git history. Evaluate [Git LFS](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-git-large-file-storage) for large files that need versioning.

## Before publishing

- Check permission for public distribution of the actual file, including use in forks. Record attribution and any restrictions separately from the code license. Keep receipts and private account information out of Git.
- For generated audio, note the service, creation date, plan at creation and source material. Check [Suno's usage guidance](https://help.suno.com/en/articles/2410177-can-i-distribute-my-songs-to-spotify-etc) and applicable terms. Commercial playback permission alone does not establish a right to relicense the audio. Use a link or a placeholder if rights remain unclear.
- Confirm SVGs contain no scripts or remote dependencies. Remove private image metadata. Provide text labels for icons and a visual equivalent for sound cues.
- Add a row for each shipped asset. Include a credit file if its terms require one.

| File | Creator and source | Date and plan if applicable | Terms and evidence | Required credit | Use in game |
| --- | --- | --- | --- | --- | --- |
| [smile.webp](images/smile.webp) | OpenAI image generation, edit of the bundled fictional Iris portrait | 2026-12-29 | Broad natural smile with teeth and lifted cheeks, matching original framing. No user photographs | No external credits supplied | Visual Instruments smile endpoint |
| [iris-wave.webp](images/iris-wave.webp) | OpenAI image generation, edit of the bundled fictional Iris portrait | 2026-12-29 | Same framing and expression, fuller copper-lit waves on both sides. No user photos. MediaPipe eye centres and mask runs for both stills in morph-demo.js | No external credits supplied | Metamorphosis B |
| [dancer.webp](images/dancer.webp) | OpenAI image generation, original fictional adult dancer | 2026-12-29 | Text prompt for this project, no user media. Derived landmarks and mask runs in dancer.js | No external credits supplied | Full body demo |
| [iris.webp](images/iris.webp) | OpenAI image generation, original fictional adult portrait | 2026-12-29 | Generated for this project from text, no reference photographs or user media | No external credits supplied | WebGL facial mesh texture and still fallback |

## Generated during play · v0.2

No external audio or images are needed. The clock click, logic trace and pulse waveform come from the game code. The pulse bank uses the local key `operative-loop.pulses.02`. Example recipe for A3:

```json
{"model":"delayed-not","steps":2,"voice":"pulse-adaptive-v1","hz":220}
```

The [simulation rules](../docs/SIMULATION.md) specify the conversion from clock to waveform. Only finite frequencies between 0.5 and 880 Hz and recognized model versions load. The bank retains the latest four distinct frequencies. Volume and audio permissions are separate from the recipe.

## Timbre recipes · v0.3

The key `operative-loop.shapes.03` stores the latest eight distinct patches in this browser on this origin. Opening an older pulse reads its rate and adaptive voice without replacing the original record. No uploaded audio is involved. Example with the third partial at 50 percent:

```json
{"version":3,"hz":220,"form":"sine","width":50,"partials":[null,50,null,null,null,null,null,null,null,null,null,null,null,null,null]}
```

Forms are `legacy`, `pulse`, `sine`, `triangle` and `saw`. Width is an integer percent from 10 to 90. New mixes have fifteen entries for partials 2–16. Earlier seven-entry mixes for partials 2–8 are also valid. The editor appends eight null values to a copy when opening an old mix. Null inherits the preset. An integer from 0 to 100 overrides the magnitude in percent of the fundamental. Versions and ranges are validated on load. The stored recipe excludes transient gain, playback and puzzle state. Clearing site data removes local blocks.

## Phase and memory · v0.4–0.5

The phase lab reads v0.2 and v0.3 banks without writing them. It also accepts the in-progress chapter 03 edit. The second voice is a phase-shifted copy calculated in memory. Curves, threshold cells and circuit diagrams are generated locally. Phase, gate probes and memory circuit state last for the current page session only. No external media or storage migration is required.

## Logic recipes and test sounds · v0.6

The local key `operative-loop.xor.06` stores a verified ordered triple such as `["OR","NAND","AND"]`. Validate the gate names and all four outputs before accepting a saved value. A fresh draft does not overwrite the saved circuit. Copying history to the eight-step tracks takes a snapshot. The adders and custom tracks last for the current page session. Existing timbre and pulse storage keys are unchanged.

The test tone and bit auditions use synthesized 440 Hz pulses. The A + B control uses the selected phase lab source. No external audio is loaded.

## 07 · Procedural percussion

The kick, snare and hi-hat use the existing oscillator and a seeded noise buffer generated in the browser. The envelope and step diagrams are inline graphics. No recording or external sample pack is distributed. The instrument bank and song snapshots use operative-loop.voices.07 and operative-loop.songs.07 in local storage. Neither key sends player work to the repository.

## 08 · Space

Grid cells and row traces use browser controls and CSS. The starting pattern is a copy of eight logic results or a locally generated field. No audio sample, external artwork or network service is required.

## 09 · Emergence

Both views use the same binary field data. Orange outlines, mint cells and overlap rings are CSS. Numbered examples are generated locally from seeds. The code includes no imported sprites or predefined object templates.

## 08–09 · Field sounds

The browser builds transient stereo buffers from a 2,048-sample table derived from the chosen drum waveform. The grid supplies all note positions. No imported recording or external music file is used. Experiment history keeps copies of the sound recipe and tempo in page memory.

## 09 · Pattern mappings

The local key `operative-loop.mapping.09` stores a base frequency, pitch rule, bin rule and eight weights for each recording class. Opening the editor validates stored values and falls back to defaults for invalid entries. A saved frame uses the existing 03 bank and its eight-slot retention policy. The game synthesizes the sound locally.

## Studio 0.1

motion.js synthesizes a seeded 12-second percussion test at 24 kHz. render.js draws a procedural amoeba with WebGL and a Canvas fallback. No third-party recordings or textures are bundled. File inputs are decoded locally and discarded on reload.

## Studio 0.2 · Attention

The local calibration loop adds a 320 ms, 5200 Hz sine burst at 4.18 s. Reverb is synthesized in Web Audio without sampled impulse responses. Color, gaze and violet light are generated by render.js. No media leaves the browser.

## Studio 0.3 · Preferences

Reuse the Studio 0.2 calibration loop and generate both creatures and weight traces locally. Reverb and its visual glow have been removed. No model checkpoints or additional recordings are bundled.

## Studio 0.4 · Perception

The calibration demo adds gated 94 Hz and 470 Hz test tones with a partial to the existing percussion. The same estimator runs on the demo and user files. Branch samples, imported tracks and motion envelopes stay in memory on the device. No recordings, external dependencies or model weights are bundled. The 0.3 attention regression uses the original percussion fixture.

## Studio 0.5 · Recognition

The default path requires no model download. Load AI requests [ONNX Runtime Web 1.22.0](https://github.com/microsoft/onnxruntime) and [demucs-web 1.0.2](https://github.com/timcsy/demucs-web) from jsDelivr. The default [HTDemucs ONNX export](https://huggingface.co/timcsy/demucs-web-onnx/tree/main) is hosted by timcsy on Hugging Face. A compatible local htdemucs_embedded.onnx file replaces the weight download, while the JavaScript and WASM runtime still require network access. No model or third-party code is vendored. The worker passes audio to the local inference session without uploading the track.

## Studio 0.5.2 · Lite

lite-weights.js contains locally trained INT8 parameters. training/train.py generates original synthetic calibration signals and weights. training/compare.py uses a separate seed. No external model weights, training recordings or user uploads were included. See docs/LITE.md.

## Studio 0.9 · Runtime model dependencies

The app loads these resources on demand. No model binaries or private videos are committed.

- [MediaPipe Tasks Vision 0.10.14](https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs) and its matching WASM runtime.
- [Pose Landmarker Lite float16 v1](https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task) for one body and the foreground mask. The model weights are fetched on demand.
- [Face Landmarker float16 v1](https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task) for a single face.
- [Hair Segmenter float32](https://storage.googleapis.com/mediapipe-models/image_segmenter/hair_segmenter/float32/latest/hair_segmenter.tflite) for the optional hair mask. Category 1 represents hair.

The bundled portrait remains the local visual reference. The shader uses the detected hair pixels as source material.

## Director · 1.9

All three silent six-second clips were made for this project at 30 fps. No personal media or generated Kling output is bundled.

- images/counterpulse.jpg is a JPEG conversion of dancer.webp for motion transfer.
- video/counterpulse.mp4 is the analytic rig in director.js.
- video/counterpulse-human.mp4 uses performer.js with the dancer texture and the same clock.
- video/counterpulse-next.mp4 uses the measured two-channel timing correction. See [calibration](../docs/DIRECTOR.md).
- New local measurements load Pose Landmarker Full float16 v1 through vision.js.
