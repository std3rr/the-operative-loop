# Neural Engine · 3.18

## 3.18 · Bringing your character back into Canvas

- **OneTake.safetensors** holds the character-specific 3D Gaussian data and pose information. The pinned renderer is still required. Use Character → LHM · model → Load LHM model, or Reuse character after a job. The camera panel opens automatically. Choose the selected section or all sections and a camera, then review the paid job. Local preview A keeps the local character.
- **LHM.mp4** is finished video. Choose To Canvas after rendering, or Character → LHM · MP4 / ZIP for a saved movie. Choose Use in selected section. Playback starts from the clip beginning and holds its last frame if needed.
- **OneTake.zip** includes silent camera views and edit.json. Load the original song with the same section boundaries. Select a camera, then place just the current section or all matching sections. To cut between angles, place the front pass first and replace individual sections with the head pass. Undo restores the previous placement. A sample with different timing can be used as individual MP4 clips. Files are local to the tab and need relinking after reload.

The import checks 30 fps coverage and allows 160 MB of extracted video per placement. It cannot verify song identity from timings. Audio comes from the current timeline. Use Possession for new face effects on video. For different body choreography, render again from the checkpoint. Face effects in Canvas are separate from neural jaw motion.

Run `node --test tests/director318.test.cjs tests/learning-ui.test.cjs tests/neural.test.cjs`. The ZIP integration test uses mock video decoding. Check actual clip seams, device memory and GPU compatibility separately.

## 3.17 · One Take

1. Load a song and choose a character. A previous MP4 is a rendered view. Only the separate OneTake.safetensors file can skip reconstruction. It contains Gaussian appearance, query points, neutral transforms and shape for the pinned LHM implementation. The renderer still runs on a paid GPU.
2. The demo has known face coordinates. On full-body photos the face may be too small to detect. Mark screen-left pupil, screen-right pupil and lip centre manually. Check the close-up in Canvas. Eye and brow effects run locally. The job receives approximate jaw motion from vocal cues or energy. A close-up uses a hip-relative estimate and can drift.
3. Choose a sample, selected section or all sections. Select front, oblique or head views. Start with a short two-camera test. The personal HF job reconstructs once or loads the checkpoint, then renders the shared movement track for each camera. It uses body motion even where Canvas shows another video.
4. Save the private model separately. For multiple views or sections open OneTake.zip and use edit.json to place the silent clips on the original soundtrack. Kling.txt contains prompts. There are no transition handles or baked transitions.

### Decisions and limits

Round boundaries on one 30 fps clock. Divide sections into balanced parts of at most 180 frames. The job accepts up to 200 input parts and 18,000 rendered frames across cameras. The 600 second job timeout includes startup and can expire before reaching those limits. Split long projects and reuse the checkpoint. Earlier single-sample instructions below refer to the legacy path.

### Verification

Run `node --test tests/learning-ui.test.cjs tests/neural.test.cjs` and `python -m unittest discover -s tests -p "test_*.py"` with NumPy and safetensors available. Local tests do not establish GPU compatibility. Check the same performance with fresh and reloaded character data before committing to a long render.

## 3.15.4 · Keep the working tab open

Play test dance immediately starts a silent six-second preview in A. Press again to restart. Use Pause and the frame controls to inspect it. The main playhead stays in place. Selecting the demo replaces the comparison sample. To use your own motion again, take it from the timeline before starting a job.

Connection opens in a separate tab with no opener. After the server confirms the session, close that tab. On return the original Studio tab checks the account without reloading. Use Check if the browser did not signal the switch. No image, motion or song is persisted by this change. Reloading, closing or browser eviction of the working tab can still lose unsaved media.

## 3.15.3 · Blackwell MP4 renderer

A legacy run finished the Gaussian forward pass and raised ValueError before the first animation batch completed. The old log omits the traceback. The [Space requirements](https://huggingface.co/spaces/3DAIGC/LHM/blob/8f600e1a23e3803b26358065dc939353a7a4d8f8/requirements.txt) select a Blackwell rasterizer that returns RGB and radii. The [renderer](https://huggingface.co/spaces/3DAIGC/LHM/blob/8f600e1a23e3803b26358065dc939353a7a4d8f8/LHM/models/rendering/gs_renderer.py#L894) unpacks four values. Replaying those two Python expressions reproduced the unpacking error without GPU compute.

For opaque MP4 only, preserve RGB already composited on white by supplying unit coverage and an unused zero depth plane. Neither is a measured channel. Never use these planes for cutouts, geometry or depth effects. Native four-output builds keep their actual channels. Run `python tests/test_lhm.py` from the repository root. The next paid validation should check for the 3.15.3 adapter marker and a completed animation batch, then verify MP4 playback and timing. No automatic retries.

## 3.15.2 · Render diagnostics

The old ERROR_RENDER covered everything after model loading, including opening the MP4. Check the existing job log for “Studio failed at” before spending more. Do not share photos, credentials or full logs. A completed legacy job could still have failed internally.

New jobs isolate pose detection, masking, cropping, motion loading, reconstruction, animation, composition, encoding and MP4 checks. ERROR_POSE_BODY indicates that the detector could not confirm one full body. An OOM suffix indicates memory exhaustion. The adapter reports exception class and upstream line numbers, waits 15 seconds for polling, then exits unsuccessfully. The UI retains a received error and job link in the current page. If the tab sleeps or the process is killed, use HF Jobs. There is no automatic paid retry.

The adapter uses the actual input path for the face crop, uses a 256 × 256 subject matte when available and renders up to six frames per GPU batch. A mocked 13-frame run checks 6 + 6 + 1 and stage order. This does not verify the live GPU result or identify the failure in a legacy run.

## 3.15.1 · Mobile connection forms

Choose Custom under Presets to reveal the Jobs controls. A form origin error occurs before the Hugging Face permission check. Reopen the connection page to obtain a fresh form. The page uses a same-origin referrer policy. If the browser supplies a null or missing Origin, only this connection form may use same-origin Fetch Metadata plus a 15-minute proof bound to the authenticated viewer and site. Other origins are rejected. Job operations still require the exact origin and the Studio action header.

## Connect a personal Hugging Face account

Open Neural Engine in the signed-in Studio, then Connect in new tab. Leave the original tab open. Use a dedicated [fine-grained token](https://huggingface.co/settings/tokens/new?tokenType=fineGrained&displayName=Operative-Studio&ownUserPermissions=job.read&ownUserPermissions=job.write) with only personal Jobs read and manage access. Check the selection before creating it. Never paste credentials into chat, a GitHub issue or a project file. The isolated form submits to the Studio Worker. It checks identity and the jobs list without starting compute.

The session lasts one hour. Its encrypted HttpOnly cookie is scoped to the signed-in viewer and the neural API. The underlying HF credential outlives the session. Disconnect to clear this browser session and revoke the token on HF when finished. Do not share devices with a session open. No repository write, organization or Inference Provider permission is requested.

## Run one comparison

1. Load a front photo, select Image → 3D and inspect the six-second dance in A. Optionally take a shorter sample from a 3D scene.
2. Check the selected motion and save the local kit if necessary. Only start after reviewing the charge and transfer notice. The browser sends the working JPEG, optional subject matte and up to 180 SMPL-X poses. No ZIP music is submitted.
3. Stay on the page. The job starts an authenticated HF Jobs port, then accepts a single input. If the private proxy rejects the token, cancel immediately. Inspect the HF Jobs console before retrying. Never make the port public.
4. Save the returned MP4 from B before leaving. The worker requests shutdown after the file reaches the browser. Closing the tab does not cancel paid work. Use Cancel or [the HF Jobs console](https://huggingface.co/jobs). A reload can lose pending input or output. Keep your local kit.

## Runtime and limits

The Worker uses a fixed public 3DAIGC/LHM container digest, a pinned app.py checksum, a non-interactive adapter and the LHM-500M-HF model. The adapter extracts the inference function from the upstream demo and supplies Studio poses. The upstream UI and ZeroGPU decorator are excluded. It requires the public prior and model downloads plus working CUDA dependencies. Treat the first actual render as an experiment. Check logs for setup, weights, model or render failures. HTTP mocks cannot establish GPU compatibility.

The chosen RTX PRO 6000 matches the Blackwell wheel target of the inspected Space. The server checks the current hardware rate and refuses prices above USD 0.046/min. One attempt, 180 s scheduling timeout and 600 s job timeout. Ten billed minutes cost about USD 0.46 at the checked rate. Timeouts are not a hard currency cap. Starting time and failed runs can be billable. A filtered account check discourages duplicate jobs but cannot atomically lock simultaneous starts across regions. No automatic resubmission.

## Deployment

Bundle neural-api.mjs and lhm-job.py server-side. Pass the Python file contents as the fourth argument to neuralAPI(request, env, fetch, runner) for /api/neural/* only. Serve through trusted authenticated hosting that supplies oai-authenticated-user-id and strips spoofed user headers. Set NEURAL_SESSION_KEY as a high-entropy server secret. Rotation invalidates sessions. Never expose this key, session cookies or upstream authorization headers in diagnostics. The script and job configuration are fixed on the server. No HF token is included in the Docker command, job environment, Studio download or model input.

References include [Jobs configuration](https://huggingface.co/docs/hub/jobs-configuration), [rates](https://huggingface.co/docs/hub/jobs-pricing), [token controls](https://huggingface.co/docs/hub/security-tokens) and [the inspected upstream source](https://huggingface.co/spaces/3DAIGC/LHM/tree/8f600e1a23e3803b26358065dc939353a7a4d8f8).
