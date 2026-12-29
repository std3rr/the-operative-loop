# Studio Lite · Local separation

Lite estimates six source masks from a mono spectrum. The browser runs a small feedforward network entirely in a worker. Training is offline. No user audio enters training. The model was trained from scratch on synthetic signals. It shares no weights with HTDemucs.

## Reproduce

From the repository root, use Python with NumPy and SciPy for training and evaluation, and Node 22 or later for inference and tests.

- Run `OPENBLAS_NUM_THREADS=1 python training/train.py` to replace lite-weights.js. The seeded generator makes 450 two-second synthetic mixtures. Training uses 430 mixtures with 20 held out. Numeric results may vary by platform.
- Run `OPENBLAS_NUM_THREADS=1 python -B training/compare.py` to compare both shipped JavaScript separators on 20 further synthetic mixtures with a different seed. This reads the bundled model without retraining.
- Run `node --test tests/*.cjs` to check worker imports, signal reconstruction, iOS controls, switching and fallback.

## Result on held-out synthetic mixtures

Pooled signal-to-error ratio in dB uses 10 log10 of total reference energy divided by total squared reconstruction error. Higher is better. There is no gain alignment. The pooled result combines energies before taking the logarithm.

| Target | Quick | Lite |
|---|---:|---:|
| Kick | 4.91 | 8.90 |
| Snare | −4.84 | 4.07 |
| Hi-hat | 2.84 | 9.70 |
| Bass | 4.49 | 8.17 |
| Voice-like lead | 0.99 | 9.54 |
| Other | 1.03 | 7.49 |
| Pooled | 1.83 | 8.28 |

The test generator follows the same distribution as training. Voice-like leads use harmonic oscillators and formant filters. No human vocal recordings or commercial mixes were used. This is a controlled comparison only. It does not predict vocal isolation quality, phone throughput or memory limits.

## Inference

A 1024-sample sine-window FFT advances 256 samples per frame. A 19-frame ring provides temporal context. Each bin gets 29 features covering frequency, nearby spectral and temporal contrast, harmonic relationships and band energy changes. Two ReLU layers of 32 and 20 units feed a six-way softmax. Weights and biases use 1,746 signed bytes plus six scales. The bundled script includes Base64 encoding. Inference expands parameters to float32. Each mask multiplies the complex spectrum, retaining phase. The overlap-add outputs are signed 16-bit mono samples. The three percussion stems sum to the Drums parent.

Memory for the model and context is fixed. The decoded recording, recognition analysis and output tracks still scale with duration. At 22.05 kHz the six output arrays alone require about 15.9 MB per minute. Start with a short clip on mobile. Switching methods temporarily retains the previous stems to avoid interrupting playback.
