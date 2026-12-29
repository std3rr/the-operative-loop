# Simulation and visual grammar

## Time, state and feedback

For the first puzzles use a synchronous discrete model. Read the previous state, compute all next values, then commit them together. A delayed edge stores one bit for one step. A disconnected input holds its last stored bit. Detect and explain feedback paths with no delay before running them.

| Experiment | Rule | Initial state and four updates |
| --- | --- | --- |
| One delayed inverter | q' = NOT q | 0 → 1 → 0 → 1 → 0 |
| Crossed pair | a' = NOT b, b' = NOT a | 01 → 01 → 01 → 01 → 01 |
| Other stable state | same | 10 → 10 → 10 → 10 → 10 |
| Equal initial values | same | 00 → 11 → 00 → 11 → 00 |

The equal-state cycle is a prediction of this update schedule. Physical hardware can behave differently. Write a pair atomically when demonstrating a stored bit. A future local event scheduler needs its own reference traces and a documented tie rule.

## Exact filters

Use input order 00, 01, 10, 11 with A horizontal and B vertical. A gate stores one output per input. The first character corresponds to 00. Fill active corners and show an outline for the current case. Include readable labels independent of color.

| A B | P = OR | Q = NAND | Y = AND(P,Q) |
| --- | --- | --- | --- |
| 00 | 0 | 1 | 0 |
| 01 | 1 | 1 | 1 |
| 10 | 1 | 1 | 1 |
| 11 | 1 | 0 | 0 |

Draw XOR as the band between A + B = 0.5 and A + B = 1.5. Only the four corners are defined by Boolean logic. The band is an illustration.

Distinguish the final gate's **local rule** 0001 in P,Q coordinates from its **effective mask** 0110 in A,B coordinates. For each original row i, look up the last gate at index 2P[i] + Q[i]. A visual intersection works when the last gate is AND and both masks use the same domain.

For three inputs, offer two aligned squares for C = 0 and C = 1. For a full adder the sum mask is 01101001 and carry mask is 00010111 in ascending ABC order. For larger blocks show a selected slice and its fixed inputs. Preserve internal wires when collapsing blocks. A memory block must expose current state, next state and delay.

## Trace and playback

Record the rule version, wiring, initial state, seed where applicable and inputs indexed by tick. Renderers consume the resulting trace. Keep simulation ticks, musical pulses and audio samples separate. Changing playback speed must preserve tick-indexed results. A rising edge is a change from 0 to 1. The initial value alone triggers no sound.

## From time to sound · 0.2

In a closed NOT loop the state repeats after two transitions. For a clock advancing at s steps per second the pulse frequency is f = s / 2 Hz. Its period is 1000 / f milliseconds. Counting one beat per rising edge gives 60f BPM. A clock at 4 steps/s gives 2 Hz, 500 ms and 120 BPM. Doubling 220 Hz to 440 Hz halves the period from about 4.55 to 2.27 ms.

Chapter 02 starts at 1 Hz with a closed loop. Continuing from chapter 01 transfers the rate and starts a fresh phase reference. The scope reads one pair of states from the clock engine and repeats that pair analytically. The audio renderer uses the same period with a pulse peak at phase zero. The top trace displays logical state. The lower trace shows the ideal pressure waveform before playback gain, device filtering or sampling. The slow cursor uses audio time and stops above 3 Hz, outside the four-period view, or with reduced motion.

Chapter 02 estimates monitor power by weighting each partial’s mean square by x²/(x² + 500²), with x in Hz. Divide the weighted RMS of the 55 Hz pulse by the current weighted RMS and cap gain at unity. Retuning uses 1.5 ms attenuation and 25 ms recovery time constants. This heuristic leaves slow pulses alone and cuts about 9.8 dB at 880 Hz. Hearing and speakers vary. During live transfer, cap the 03 slider at the outgoing gain and reduce further for a stronger B spectrum, using the 55 Hz reference as a floor for sparse pulses.

The renderer sums cosines with harmonic indices 1 through ceil(16d), where d = max(1, 64/f). Weight k is proportional to 0.78 raised to (k−1)/d. Normalize the weights to sum to one. At slow rates this adds higher harmonics so that distinct events remain audible. At high rates the same relative spectrum repeats faster. This design does not assert that a listener hears a sub-audio fundamental directly. Perceptual thresholds vary.

Four periods always occupy the normalized view. Fixed 10 ms and 1 s windows instead contain f times the duration in seconds. Above 24 periods show a density field and the count. The oscillator keeps its rate when the player zooms. Separate time and spatial views can later show the same indexed pattern as rhythm or stripes. A mapping between views is not a derivation of physical spacetime.

## The Shape of Sound · 0.3

Hold f fixed. Over phase x in cycles, add a cosine term and a sine term for each positive harmonic k at phase 2πkx. Both the two-period plot and the Web Audio periodic wave receive the same coefficients. The graph is an idealized signal before hardware filtering and volume gain. A very slow sinusoid may be inaudible.

| Preset | Nonzero weights before scaling |
| --- | --- |
| Sine | First cosine only, equivalent to a phase-shifted sine |
| Pulse | Cosine k has weight sin(πkd)/k, where d is the high fraction from 0.10 to 0.90 |
| Triangle | Odd cosines have weight 1/k² |
| Sawtooth | Sine k has weight 1/k |
| Legacy | Original adaptive pulse spectrum from chapter 02 |

The four new presets omit the DC component and stop at k = 16. The displayed width describes the ideal pulse before truncation. For a 50 percent pulse, even components vanish. Overrides for k = 2 through 16 specify magnitude relative to k = 1. Preserve the preset phase for nonzero terms. An added component at a zero starts positive. Shape or width changes clear overrides. Scale new forms to the peak on a 2048-point phase grid. Legacy edits use the sum of absolute weights. The chart shows only the first 16 terms even if an old pulse has more.

### One loop in time and frequency · 0.9.3

The table describes the centered presets. A preset click starts at 50%. The symmetry control spans 10–90%. Pulse uses the analytic duty fraction above. Sine fits a positive half-wave of duration d around phase zero and a negative half-wave in the remaining time. For triangle and saw, remap [0,d] and [d,1] linearly onto the two equal halves of the original cycle. The triangle reaches its trough at d. The saw reaches the midpoint of its ramp there. For an imported clock pulse, only warp the first 16 terms. Retain the higher terms for slow clicks.

Sample one warped cycle at x = j/1024, j = 0…1023. For each k from 1 through 16, sum the samples times cos(2πkx) and sin(2πkx) separately and multiply both sums by 2/1024. This partial discrete Fourier transform drops DC and higher bins. Truncation and sampling can shift zero crossings. Symmetry describes the input before analysis. At 50% the original coefficients are used directly.

Manual edits rescale coefficient pairs together. A slow warped clock can have stronger upper harmonics than its fundamental, so these controls allow 200% and bars scale to the largest magnitude. The green sum uses terms 1…N with their phases. The dashed gold curve uses all of B. Both use a shared vertical scale. The displayed frequency is the upper included bin. The sum leaves playback, saved data and gate timing untouched.

## Logic bonus

Sample the high fraction at the centers of four equal time slots per cycle for two cycles. For index i from 0 through 7, A is 1 when ((i mod 4) + 0.5) / 4 is less than d. B copies the preceding A with wraparound. Here A and B label gate inputs, separate from the timbre comparison. Compute Y one column at a time. Each high opens a short envelope on the edited timbre at that slot. Slots last 250 ms regardless of pitch.

| Width | A | B | AND | OR | XOR |
| --- | --- | --- | --- | --- | --- |
| 25% | 10001000 | 01000100 | 00000000 | 11001100 | 11001100 |
| 50% | 11001100 | 01100110 | 01000100 | 11101110 | 10101010 |

The first observation leaves OR and XOR indistinguishable. At 50 percent the second and sixth columns contain 11. OR returns 1 and XOR returns 0. This distinguishes the two candidate rules under the assumed wiring. It does not uniquely identify the internal circuitry.

## Phase and interference · 0.4

The two inputs are copies of one patch. A delay of θ degrees equals θ/(360f) seconds. For partial k rotate the coefficient pair (cosine, sine) by kθ. Add the resulting coefficients to the original ones. Do not normalize the sum separately. The lower trace uses half scale so that a doubled amplitude fits. The peak indicator estimates the ratio of peak absolute values over one sampled cycle. This is not a loudness meter. An exactly cancelled sum is muted. The XY curve plots simultaneous A and B values.

At zero delay an identical sine doubles. At quarter-cycle delay equal sinusoids form a circle in XY. At half-cycle delay every odd harmonic cancels and every even harmonic doubles. This explains the residual signal in a sawtooth.

### Resonant forcing

The swing is a separate linear model in normalized phase coordinates. Between impulses rotate by 2π times the interval measured in natural periods and scale the state by 0.86 raised to that interval. Each impulse adds one unit along the first axis. Plot the magnitude immediately after each impulse. Whole-period spacing reinforces each push. Half-period spacing alternates reinforcement and opposition. The damping and impulse strength are supplied by the model.

For listening, one model cycle maps to 300 ms. A second gain stage after the selected phase signal targets half of each plotted magnitude. A fixed scale preserves the contrast between trials. Each pulse approaches its target with a 6 ms time constant and releases after 45% of its interval. The twelve values repeat in order. The audio clock drives the bar marker. Moving the spacing control reschedules the sounding pulse and the following ones without restarting the carrier. Exact cancellation stays silent. The steady tone bypasses this envelope.

### Interlude 04b

Sample at (i + 0.5)/8 of one period. Values above 1e-10 count as 1, all others as 0. Evaluate AND, OR or XOR on the resulting bits. For the sine probe at 180° the sum is zero but XOR gives 11111111. OR also passes that test. At 0° OR produces four ones and XOR produces zero. The test only distinguishes the available gates. The live display follows the user's chosen waveform.

## Cross-coupled state · 0.5

The first link drives A from NOT B. The second drives B from NOT A. Both read a snapshot and commit simultaneously. A write sets both bits without advancing time. Trace position zero is the initial pair. After eight ticks the trace becomes a rolling window of nine states. A partial connection holds its undriven destination and cannot complete a challenge. See the reference table above for the four fully connected trajectories.

## State and history · 05b

The guided path uses the 04b output as A and starts with memory A from 05. The standalone example uses A = 00110100. Before the first sample, M holds the player's seed. At each step compare A and M for inequality, then copy A into M. The expected Y is 00101110 from seed 0 and 10101110 from seed 1. Only the first answer changes. The history puzzle supplies a one-bit delay as an abstraction of the preceding memory chapter.

## Patterns and arithmetic · 06

A circuit is an ordered triple of gate names. P and Q read A and B in parallel. Y reads P and Q. The three displayed maps all use the original AB coordinates, with 01 and 11 above 00 and 10. The mask string remains in ascending binary order. An unset gate yields an unknown output. Test all four input pairs even if the editable eight-step tracks happen to agree. Only two of the 27 triples over AND, OR and NAND yield 0110. They differ by exchanging P and Q.

The saved function is evaluated from its three gate names every time the chip runs. A half adder returns sum S and carry C. Its required invariant is 2C + S = A + B. For the full adder, run the first half on A and B and the second on S₁ and the incoming carry. Use S₂ for the sum and combine C₁ and C₂. When C₁ is high, S₁ is zero, so C₂ cannot be high. OR and XOR agree on every reachable carry pair despite differing on 11. Check all eight triples against 2C + S = A + B + carry-in.

## Mask sonification

The sum in the phase interlude uses the source spectrum and phase. A rhythm is a different representation. Schedule an independent 440 Hz sine with a short envelope for each 1, using 250 ms slots. Silence on a zero row and cancellation of an analog sum have different causes. Display an explicit explanation for each. The independent single-pulse test requires neither a nonzero mask nor an audible source.

## Composition · 07

A bar contains eight eighth notes. Step duration is 30/BPM seconds. Chapter 01 constructs a period of two transitions. The simulator provides the transition rate. Chapter 02 allows one pulse per beat for 0.5–4 Hz, setting BPM to round(60f) on explicit transfer. The drum machine also has its own BPM control. The simulator supplies the step order. No running clock is required in another chapter.

At output index j read both inputs at (j − offset + 8) mod 8. Select A, B, AND, OR, NAND, XOR or evaluate the saved three-gate circuit. Display the resulting mask even when muted. With A = 10101010 and B = 10001000, AND gives 10001000 and XOR gives 00100010 at zero offset. Flip B at step 3 and these become 10101000 and 00000010.

A hit mixes the block spectrum with deterministic differenced noise. The oscillator ends at max(42 Hz, block frequency) and starts at min(3600 Hz, end × 2^(drop/12)). Pitch falls exponentially over the shorter of 110 ms and 55% of the decay time. Each component attacks for 3 ms then decays exponentially. The graph sketches relative pitch drop and amplitude over 800 ms. The audio clock schedules hits ahead of the visible cursor. Silent mode advances the cursor from elapsed time. Neither timing path changes the bit masks.

Version 7 stores BPM, A, B, optional gate wiring and three independent tracks. Each track stores a patch, gate, offset, pitch drop, decay, noise, level and mute flag. Master volume and play state stay outside the song.

## Space · 08

Use a row-major 64-bit string. Place the eight output bits of the selected 07 track at indices 24–31, including its offset. Track mute, timbre and BPM have no effect on that mask. Elsewhere start at zero. The initial import copies the data once.

Count live cells in the eight surrounding positions, excluding the center. Outside cells are zero by default. Wrap mode reduces both coordinates modulo eight. Read one immutable field, then commit all 64 results together. A dead cell becomes live at a selected birth count. A live cell remains live at a selected survival count. All other results are zero.

The default B3/S23 rule takes row four from 00111000 to 00010000 and back. On the first update the cells above and below column four each have three neighbors. The center survives with two. The end cells die with one each.

A rule change starts again at the seed. Editing a cell replaces the seed with the edited frame. Rewind preserves the recording. The cursor reads recorded frames before computing new ones up to step 2048. Row history shows the latest visible time first. Zoom, playback speed and history depth never enter the update function.

## Timbre monitoring · 03

The audition path uses a shared audio context with a bounded resume attempt. At source frequencies below 20 Hz the default playback transposes A and B to 220 Hz. In this mode the oscillator uses the existing coefficients up to 15 kHz at the preview pitch with browser normalization. The model, shape display, saved block and downstream instruments retain the original frequency. The independent 440 Hz beep bypasses the selected waveform and chapter volume.

When entering through the 07 editor button, copy the selected track patch. For this handoff only, preview fundamentals below 100 Hz at 220 Hz to make the kick easier to hear. The selected track, master and studio levels must all be positive and the track and transport unmuted to start playback. Source switching in 03 continues an active tone. The 02 handoff continues an audible pulse. Ordinary chapter navigation stays silent.

## Emergence · 09

The only detector inputs are a sequence of 64-bit frames and the edge policy. Each numbered trial starts with 64 draws from x ← (1664525x + 1013904223) mod 2³², initialized with the displayed seed. A cell starts alive if x < 2³⁰. Run 32 simultaneous B3/S23 updates on the wrapped 8 × 8 grid. The example seeds were selected after simulation. They never enter the detection rule.

Scan frames in time order. Skip empty frames, then prefer an identical earlier field. A gap of one means persistence, a larger gap means periodic return. On wrapped grids only, test the 63 remaining translations when a previous live count matches. Compare all cells exactly. Stop at the first return. Several matching offsets make movement ambiguous. The coordinates represent displacement modulo eight, written from −3 to +4, with right and down positive. A half-width shift cannot identify a physical direction of travel.

For a match F(t+p) = shift(F(t), d), test F(t+2p) = shift(F(t+p), d). Extend a short recording with the copied rule when needed. This is a consistency check of deterministic dynamics. Arbitrary manual comparisons may span several periods. An exact whole-field comparison can miss local recurrence among independently changing structures.

| Seed | First pair | Observation |
| --- | --- | --- |
| 3210 | 2 → 6 | (+1,+1) every four updates, confirmed again at 10 |
| 5 | 8 → 9 | Fixed |
| 4 | 7 → 9 | Period two |
| 2 | None | Empty by step 32 |
| 1 | None | Still populated at step 32 |

The 08 transfer copies the prefix ending at the cursor. At zero it uses the start field to generate 32 updates under the original rules. Review retains up to twelve recipes or snapshots in page memory. A failed search is evidence about the observed window only.

## 0.9.1 · Transport and sound

The header carries values at the time of the transfer. The 01 simulator rate divided by two initializes 02. The 03 edit is copied for later use in 07. The phase lab can switch to a sine for a controlled test. The actual source and angle at transfer determine the sampled 04b rows. The first two Y bits initialize the crossed inverters. The full Y row is preserved separately. Memory A determines which of the two seeds is tested first in 05b. The builder receives the input and its one-step delay. The composition receives both tracks and uses the saved circuit or an explicit built-in XOR at offset zero.

A manual scan reads columns 0–7 in order, at one eighth note per column capped at 300 ms in 08 and 240 ms in 09. A live scan fits the step duration. The field snapshot includes the 07 timbre and BPM. Each active cell excites the first 16 terms of that timbre at the row pitch. Row 0 is highest. Row frequencies in Hz are 659.255, 554.365, 440, 369.994, 329.628, 277.183, 220 and 184.997. The row sets pitch independently of the original drum tuning. The column sets stereo position from −0.7 to +0.7 with equal-power panning. A short attack and cubic decay let adjacent notes overlap. Empty fields generate silence.

In 09 the manual comparison plays the translated earlier field followed by the later one. Both use the same waveform, timing and phase reset. Matching fields produce identical PCM. The detector never uses the audio as evidence. The visual cursor follows the audio clock. Audio is opt-in and cancelled when leaving the chapter or hiding the page.

## 0.9.2 · Pattern tone

Step duration ranges from 4 seconds to 250 ms. A loop visits the half-open interval [from, to) of the first match. For translating shapes this replays the observed positions. It does not extrapolate motion. Changing speed never changes the rule or the recorded frames.

Choose a mapping from the classification of the recording. Each live cell contributes to one bin by row, column or count of live neighbors using the selected edge policy. Counts of seven and eight share the last bin. Normalize by the largest bin, multiply by each player weight and round to whole percentages. Bins control partials 2–9 of a sine patch. A nonempty frame always has a fundamental. Empty frames are silent.

Base frequency is 55–440 Hz. Fixed pitch uses that value unchanged. Height uses a factor of 2 raised to mean row height divided by 7, with the bottom at zero. Population uses 2 raised to the fraction of occupied cells. Period divides the base by the detected period or by one for an unmatched run. Clamp to 55–880 Hz. Rendering uses the 03 coefficients with a short attack and release. A saved block keeps the pitch and spectrum.

The tone period display examines two consecutive recorded shape periods starting at the first match origin. It reports the smallest positive gap up to the shape period with equal pitch and overtone parameters throughout that window. No match or insufficient history is reported separately. For seed 3210, the first two shape cycles have a four-step translation and a two-step neighbor-based tone pattern. A different mapping may distinguish the same frames. Audio settings never affect detection.


## Continuous playback during edits · 0.9.4

The 02–04 monitors start two oscillators together and route them through complementary gains to one shared volume control. Both receive the same frequency changes. When the spectrum changes, load the replacement into the muted oscillator. Schedule a 16 ms linear crossfade on the audio clock with 4 ms scheduling lead and a 3 ms guard after completion before reusing a slot. Keep only the latest pending spectrum. Animation frames check readiness, while gain automation runs on the audio timeline. Stop cancels queued edits and releases both oscillators. The ideal plot, logic, saved coefficients and single-shot rhythm events stay independent of these playback transitions.


## 0.9.5 · Phase monitoring

The phase plot, delay, gates and saved recipe always use source frequency. During 220 Hz monitoring the oscillator plays up to 68 partials. A and A+B share one scale so a near cancellation stays quiet. Moving a playing tone from 03 caps the phase gain at half the outgoing gain to allow for constructive addition. A source change while playing rebuilds the monitor. Navigation invalidates pending audio starts. After an interruption the next playback tap retries the audio context.


## 2.0 · Pattern lab

One experiment snapshots a version 3 input patch, delay, gate, optional 64-bit seed, birth/survival digits, edge policy and the same mapping parameters used in 09. The current frame, playback and comparison pin are transient. A stored recipe is validated and recalculated.

1. Delay B using the full harmonic series. Sample A and B at eight bin centers, rotating the existing probe by four positions so the default positive lobe sits in the middle. Threshold above 1e-10. AND, OR or XOR produces Y. Insert Y in row 4, or use an imported field directly. Editing the gate or phase switches back to Y.
2. Record frames 0 through 15 with simultaneous local updates. The default B3/S23 rule wraps both axes. The detector from 09 checks the entire field. A period is a detected return inside this observation window. Empty fields do not count as stable objects.
3. For each frame, use the 09 mapping to construct the fundamental and up to eight more partials. The default is 220 Hz with rows mapped to harmonics 2 through 9. Empty frames give zero samples. The ring radius is 34 + 22 times the signed sample at 256 evenly spaced phases. Rays show relative harmonic magnitude clockwise from 1 through 16. The symbol omits absolute pitch. The label supplies it.
4. Synthesize 4,500 mono samples at 12 kHz per step, including attack and release. One 72,000-sample buffer supplies both audio and the static spectrogram. Repeat the six-second recording for playback. The jump from 15 to 0 is a player loop, never evidence for recurrence.
5. The 320 columns each use a 512-sample Hann window centered on the column midpoint with zero padding outside the recording. A radix-2 FFT supplies magnitudes divided by 128, reported as 20 log10 relative to a unit sine. Clamp the color scale at −84 and 0 dB. The vertical scale covers 62.5–4,000 Hz logarithmically. Frequency bins are 23.4375 Hz apart. A 220 Hz tone therefore often reads near 211 Hz. Tapping reports a bin, not a pitch estimate.

A 45° delay on the default sine with AND yields 00011100. The horizontal and vertical triples have distinct row histograms and identical neighbor histograms. Their field period stays two. The rendered parameter period changes from two to one. The choice of measurement discards information.

The spectrograms in 03 and 04 instead sample the outgoing monitor through a parallel Web Audio analyser with FFT size 2,048 and smoothing 0.24. They show post-gain levels on the same displayed frequency range. Columns advance with display frames at up to about 21 readings per second. They are unsuitable for precise timing. No microphone is used.

## Studio 0.1 · The missing beat

Analysis runs at 100 frames per second on the mean of the first two channels. Filters at 150, 550 and 3000 Hz produce overlapping bands. Each band uses a 10 ms RMS envelope with a whole-file 99th percentile reference and a noise floor. Attack sums positive changes over 30 ms. Aligned A and B files contribute full-band envelopes only. The mix controls duration. Longer stems are cropped and shorter ones are padded with silence.

For a target frame, read the three preceding values at intervals of round(6000/BPM) frames. Forecast = 0.65 × minimum + 0.35 × mean. Prediction starts after three intervals of evidence and can advance this guess by up to 280 ms. Only Look ahead advances the actual envelope. Prediction uses past **normalized** frames, with full-file calibration as noted above. Surprise is the absolute residual for bass at the target, available in all modes. Reflex skips anticipatory movement. For both anticipatory modes the early impulse is scaled by 0.77 and combined with actual input using maximum.

Memory takes the maximum of recent impulses weighted by a quadratic decay. Each movement applies its own gain and clips at one. Replay reconstructs the same pose from the playhead, including after seeking. Loops restart the history. Idle drift, lighting and membrane oscillation use playback time. The creature has no learned anatomy or persistent model. This experiment illustrates expectation without assuming subjective experience.

## Studio 0.2 · Attention

Use the normalized 10 ms control frames from Studio 0.1. Four bands and up to two isolated instrument tracks compete. A running mean tracks the local level with coefficient 0.035. Before three beat intervals are available it also supplies the reference. Subsequently take the minimum of the three preceding same-phase amplitudes to detect recurrent events.

For each candidate compute 0.64 × absolute deviation from reference + 0.38 × positive rise above local mean + 0.17 × current amplitude. Keep the larger of this value and the previous score multiplied by 0.953. Bars show these scores clipped to one. The winner must exceed 0.052 and overcome a switching margin of 0.38 for the first 230 ms after a change, then 0.095. The caption describes the last peak for that band. This can flag a missing sound. A lock selects a channel while the automatic scores continue. Focus routes the selected amplitude, which can be zero even at a large prediction error. Surprise remains the separate bass residual.

Each step in a gesture contributes a transition from its old value to its new one over 0–600 ms. Overlapping changes add using differences of consecutive easing weights. Linear uses t, Ease in uses t², Ease out uses 2t − t², Ease in-out uses 3t² − 2t³. Step bypasses smoothing. Reflex and Prediction use available gesture targets. Look ahead places the end of the transition at the target, so the transition duration adds to the explicit lead. The focus indicator always reports the current analysis frame. Complete file normalization remains a preprocessing step.

Six damped feedback delays between 29.7 and 79.7 ms form the room. Feedback per delay d is 0.001 raised to d/T for nominal decay T in seconds. High frequencies decay faster. Wet RMS from the analyser drives the violet light before master mute. Pause and seeking clear delay memory. Unlike the gesture trace the glow depends on audio playback history.

## Studio 0.3 · Preferences

Two independent listeners share the mix and observe the same salience scores. Each starts at zero. Split start directs listener 01 to bass and listener 02 to treble for 300 control frames. Same start lets both select immediately. No personality is hardcoded. Per-channel selection is deterministic. Fixed ties use channel order. Auto releases guidance for the selected listener, even during the introduction.

1. For each raw attention score s of at least 0.052, compute s × (1 + 1.3w) + 0.24w, where w is the learned weight. The current focus receives a bonus of 0.21 for its first 20 frames and 0.045 thereafter. Pick the maximum unless guided. With no candidate, rest.
2. Every 10 ms of playback multiply all weights by 0.99938. For the attended channel add (1 − w) × 0.013 × sqrt(amplitude). Repeated listening raises its influence on future selection. Guided silence earns nothing. Freeze skips both decay and reinforcement.
3. Retain one sample every 100 ms for 24 seconds. Percentages are independent strengths, so they need not sum to 100. The two charts retain their owners when weights are exchanged. Swap clears short-term focus inertia and keeps manual guidance attached to its owner.
4. The transport clock advances experience, including repeats. Pause and seeking add no experience for skipped time. New mixes, start condition changes and Clear reset learning. Restart only seeks. Listening history lives in the current page. Focus drives the current channel's envelope with the same motion settings for both bodies. The shader palette identifies the listener independently of learned behavior.

In the 24 kHz test loop with 120 BPM and Split start, focus differs for 760 of the 900 unguided frames. At 4.30 s both choose treble. Compare Same start and avoid manual guidance for the control. This models reinforcement of exposure, not evidence of subjective enjoyment.

## Studio 0.4 · Perception

The mix plays in its original channel layout. The estimator takes the mean of the first two channels and uses a box average and integer decimation to approximately 23 kHz. A worker runs 1024-sample sine windows every 256 samples. When workers are unavailable a chunked fallback includes 4096 samples of context on either side.

For each Fourier bin the separator compares median persistence over nine spaced frames with spectral spread over nine adjacent bins and a positive transient residual. A soft mask divides percussive and sustained energy. The percussive mask splits into kick, snare and hat estimates with overlapping crossovers at 155 and 3450 Hz. They sum to the Drums parent. The harmonic mask uses two ranges of fundamental candidates, scored from aligned partials. Low fundamentals and their partials feed Bass line. The dominant upper harmonic series feeds Melody. Remaining sustained energy goes to Other. Six masks sum to one. Inverse transforms retain input phase. The overlap-add outputs are stored as signed 16-bit samples. Summation approximates the reduced mono input up to rounding and clipping.

This is a signal model. A sharp guitar attack can enter Snare, a long kick can enter Bass line, and Melody can follow a synthesizer or singing. There is no trained vocal separator. Center cancellation can remove out-of-phase material. External A/B tracks offer direct control and must be aligned with the mix.

Each branch has its own 10 ms RMS envelope normalized to its peak with a floor. Solo changes the audio monitor and timeline. It leaves motion routes untouched. Dropping on a pad sets a direct route shared by both dancers. The selectors under 01 and 02 override only Focus gestures and gaze. Manual override suspends weight updates for that listener. Auto restores selection on the original band and external-track scores. Section playback wraps audio and experience at B and returns to A. Gesture smoothing uses the original track context around each sample.

## Studio 0.5 · Recognition

Choose the full mix, one of the available stem estimates or an aligned external track. The worker reduces the input to roughly 23 kHz, measures a 1024-sample sine-window FFT every 20 ms, and groups bins by power into 96 logarithmically spaced bands spanning 0–10,240 Hz. The display pools peaks when zoomed out. A selection specifies duration and physical frequency bounds. Preview uses the original reduced signal with an FFT band mask, inverse overlap-add and 5 ms fades.

Search compares the selected magnitude patch at each possible start in the entire source. Long patches use a temporal stride. Cosine similarity tolerates gain changes but expects approximately the same pitch and duration. Reject silence and patches with less than 0.25% of reference energy. Keep the original patch first, then accept the strongest non-overlapping candidates and present in time order. Percentages describe similarity rather than probability. The demo's initial 30–175 Hz region at 0.48 s yields 22 matches including itself at 84%. No hit is generated for the omitted beat at 7.5 s.

Each assignment snapshots a 100 Hz control signal. Each hit starts a pulse at its score, falling over the smaller of 120 ms and the template duration. Motion curves, memory and prediction still apply. New searches do not overwrite existing assignments. A new mix or page reload clears them.

### Neural separation

The optional module worker resamples the two input channels to 44.1 kHz. As of 0.5.1 each six-second block has 0.9 seconds of context at each side and a minimum padded length of 343,980 samples. HTDemucs supplies drums, bass, other and vocals. Downmix the estimates to 22.05 kHz mono for the tree. Divide only the drum estimate with complementary filters at 155 Hz and 3450 Hz. The drum children are approximations, not independent neural outputs. Switching to neural results recomputes the tree envelopes. Prior gesture snapshots still refer to the search that created them.

## Studio 0.5.2 · Lite

[Lite](LITE.md) supplies six estimates to the same drum parent, solo controls, normalized envelopes and gesture routes as Quick. Switching estimators leaves listener memory and existing recognition snapshots intact. Reanalyze a stem before assigning a new match. The worker result is accepted only for the current job.

## Studio 1.0 · Pose and gesture

Reduce 33 landmarks to 13 joint anchors and shoulder and hip midpoints. Assign screen sides at acquisition and preserve them until tracking is lost. Rotate limbs in estimated depth about the observed joints. Project the posed skeleton and blend nearby bone transforms on a masked 112 × 112 mesh. The overlay and hit test use the projected coordinates and the same aspect fit. Invisible joints have no handles. A hidden hip, knee or ankle disables flexion for that leg.

Stamp lift equals 1 − min(1, 1.35 × drive). A strong hit restores the filmed stance. This assumes a planted foot in the source. Direct stomp bypasses the normal anticipation and easing path. A finger drag controls a scalar per joint, sampled at 100 Hz.

For a routed frequency band, attack, external track or stem, use its level, positive and negative first differences and two exponential averages with update fractions 0.2 and 0.04. Other routes use mix features. Ridge regression sees nine past offsets up to 1.01 s. The horizon shifts the target forward. Source separation and normalization may use the complete file. This experiment predicts movement within the loaded track. Replacing the input and demonstrating again starts a new set of examples for that joint.

## Studio 1.1 · Hair morph

Use the similarity transform mapping the pupil centres of B onto A. Apply it to the photo and mask together. For each mask row measure the furthest hair pixel on each side of the eye midpoint. Smooth the distances along the vertical axis and encode the four radii in a one-pixel-wide RGBA texture. Interpolate the radii, then inverse-map each fragment to both source images relative to the anchored inner radius. Blend the sampled colors within the union of the masks, protecting the centre of the face. Suppress contributions beyond the texture boundaries.

Distances are in eye spacings. A rounded procedural cross section modulates perspective, highlights and wind. Movement varies with distance from the roots, the mapped input envelopes and playback time. The eight slots drive interpolation, wind, tip swing, volume, ripple, sheen, warmth and rim lighting. Manual audition replaces the first value and sets the other seven to zero. Follow audio restores all eight. Changing images does not restart playback.

## Studio 1.2 · Visual Instruments

Map pointer input into the aspect-fitted source rectangle. Reject touches in the margins. Evaluate eight existing routes at the Studio clock. A manual value replaces only the selected route. For a local transformation the amount is (A + (B − A) × drive) / 100. Inverse sampling changes the pixels inside each ellipse. The coverage fades between normalized radius 0.59 and 1. Later active slots paint over earlier ones in overlapping areas.

For an image pair, interpolate aligned image coordinates using the drive. The user supplies matching framing. For clips, seek 16 times from zero to 25 ms before the end and pack a four by four texture. The long edge per frame is 320 pixels. Given p = 15 × drive, use frames floor(p) and min(15, floor(p) + 1), weighted by the fractional part of p. No video clock or audio from this clip enters playback.

## Studio 1.3 · Counting and alignment

Each slot passes every Nth detected attack or tempo interval, where N is 1, 2, 3, 4 or 8. Count from the track start, even when seeking or entering a section. At 100 Hz, interval index = floor(frame × BPM / 6000). Hit mode requires level 0.09 or more, at least 100 ms between attacks, a trough and a renewed rise. Filter the source envelope before prediction, easing and memory so the previous tail can decay across a skipped event. Inversion operates on the result. The audio monitor remains unchanged.

Detect each still independently. Fit the least-squares translation, uniform scale and rotation from 11 eye-corner, nasal and cheek landmarks in B to A. Apply manual corrections around A's centre. Fill uncovered pixels with A. The untouched B remains available for refitting. Close-ups render the single selected slot at both endpoints through the same shader as playback.
