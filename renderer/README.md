# Neural Renderer · LivePortrait adapter

The Studio preview runs in the browser. The neural renderer runs offline on the computer that holds the target clip. The Python process loads four human LivePortrait modules and the MediaPipe face tracker. There is no hosted inference endpoint. Use media you have permission to animate. Review the [upstream code and weight terms](https://github.com/KlingAIResearch/LivePortrait) before distribution.

## Setup

Use Python 3.12, Git and FFmpeg on PATH. From this folder, in a fresh virtual environment, run the following. Choose a suitable PyTorch build for your machine first if needed.

```sh
python -m pip install -r requirements.txt
git clone https://github.com/KlingAIResearch/LivePortrait.git
git -C LivePortrait checkout 9b294b3d0536135442ea73cb01e6cb3ca7029dd3
python prepare.py
```

The downloader checks SHA-256 before using about 525 MB of model files. Keep them out of Git. CUDA is selected when available, otherwise CPU. Test a short take first with --limit 12.

## Render

In Studio save JSON after choosing the timing. Put that file, the original target video and the original music alongside this script. Substitute your filenames below. The source of audio can also be a movie. Omit --audio for silence.

```sh
python render.py --repo LivePortrait --weights weights --task weights/face.task --score operative-score.json --target target.mp4 --audio music.wav --output performance.mp4 --fps 15
```

The output starts at the score offset and ends at the last sample, rounded to video frames. Use --fit to stretch a complete target pass across the take. For accurate seeking use constant frame rate and a single unobstructed face. Use a new output name per run. A separate detection pass precedes generation. With no detected face the corresponding frame passes through unchanged.

## Scope

Target pose, canonical points, scale and expression come from the motion extractor. The adapter applies bounded Studio signals to the 21-point expression basis, then calls the appearance extractor, warping network and SPADE decoder. The generated crop is feathered back onto the moving target. Score indices follow [the score guide](../docs/PERFORMANCE_SCORE.md). Eye size and pupil cues affect eye opening, not optical pupil radius. Brows, blinks, mouth and smile are approximations. Skin, hair and body channels are ignored. Head rotation stays with the target. No model is trained on user media. Face tracking, aperture, crop alignment and rapid transitions can cause jitters or visible seams. Check outputs at normal speed and paused on accents.

## 1.8 · Private render form

After local setup above, run these commands from renderer. Keep a single worker.

```sh
python -m pip install -r portal-requirements.txt
python -m uvicorn portal:app --host 127.0.0.1 --port 7860 --no-access-log
```

Open http://127.0.0.1:7860 on the same computer. Choose the Studio JSON (up to 4 MiB), a short MP4 with a visible face (250 MiB) and optional soundtrack (100 MiB). Try the one-second test, then uncheck it for a full take. Leave the page open. The service runs one job at a time with a one-hour timeout. It analyses the entire target even for a short test. Download within 30 minutes. The process removes its input copies after rendering and schedules output cleanup. Temporary files can survive interruptions. The form token protects against cross-site form posts. The service has no user login. Never expose it publicly.

For mobile use an optional private Docker Space. Select Private, Docker, blank template and CPU Basic. Confirm account eligibility and pricing first. Keep the Space README with sdk set to docker and app_port set to 7860. Copy only Dockerfile, .dockerignore and the files listed with ! in .dockerignore to the Space root. No keys or personal files belong in Git. Once built, open the private Space in the phone browser and manually select the three inputs. Media is then processed on that host. Anyone with Space access can run jobs. The Space template is experimental and has not been deployed. The web Studio never uploads media to it automatically.
