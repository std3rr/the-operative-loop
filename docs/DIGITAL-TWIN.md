# Digital Twin comparison protocol

## Rehearse locally

Select Digital Twin in Canvas. Play runs a silent 180-frame test with two seconds each of a wave, robot locks and stomps. To test your own timing, put the playhead inside a 3D section and take a sample from the timeline. This freezes the body controls independently of playback FPS. Return to the main player for music.

## Run separately on a GPU

1. Load a front image and choose Image → 3D. Choose Create LHM kit and save the ZIP privately. Browser exports use the working photo resolution. Treat the files as personal data.
2. Use a configured [aigc3d/LHM environment](https://github.com/aigc3d/LHM/tree/4f88aaeb3629249fbbddb4d0784a06962d9e1338). Check GPU, PyTorch and extension compatibility first. The kit contains neither model weights nor an installer.
3. Extract to a fresh directory with no spaces. Review run.py. From the LHM repository root run `python /absolute/path/to/run.py`. For a CPU serialization check alone use `--prepare-only` in a separate clean copy. This emits consecutively numbered JSON files using the upstream video2motion schema. It does not run LHM.
4. Save the unedited 30 fps MP4 from the output path printed by LHM. On the phone, load the same photo and score.json, then Load result. The video clock drives A while playing. Use ±1 when paused. Review the duration warning before judging timing. Browser seeks are approximate.
5. Check arm side and camera first. Compare wrist direction changes during seconds 2–4 and knee peaks during seconds 4–6. Count misses, compare the frame offset of matched peaks and record changes in clothing, face and silhouette separately. A difference of one frame is about 33 ms. The uploaded clip has no automatic provenance check.

## Limits and hosting

The runner is experimental. GPU inference and parity are unverified. The local rig uses 15 points and a simplified skeleton. The exported angles assume ideal rest axes. No face or hand detail, cloth simulation or anatomical joint limits are inferred from the source dance. A saved score replays motion commands on the currently loaded proportions.

For occasional renders consider [Hugging Face Jobs](https://huggingface.co/docs/hub/jobs-pricing). Use a prepared private container, bounded runtime, an authenticated submission route, a fixed image and hardware allowlist, one concurrent job and private short-lived input and output storage. Keep any [fine-grained token](https://huggingface.co/docs/hub/security-tokens) in a server secret. Never pass a broad submission token into an untrusted job. A GPU service has not been provisioned and the local studio makes no paid calls.
