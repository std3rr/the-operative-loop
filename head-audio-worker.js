/* HeadAudio 1.1.0, https://github.com/met4citizen/HeadAudio
   fda35c9b21197001787ddebdc877e0cd05ffc52e
   Six modules combined for a local worker, with dist/model-en-mixed.bin.
MIT License

Copyright (c) 2025 Mika Suominen

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
const HeadOffline=(()=>{

// Audio parameters
const AUDIO_SAMPLE_RATE = 16000; // Sample rate used in downsampling and processing. (16000)
const AUDIO_DOWNSAMPLE_FILTER_N = 32; // Number of taps per phase
const AUDIO_DOWNSAMPLE_PHASE_N = 64; // Number of fractional phases
const AUDIO_PREEMPHASIS_ENABLED = true; // Apply pre-emphasis to boost higher frequencies. (true)
const AUDIO_PREEMPHASIS_ALPHA = 0.97; // Pre-emphasis alpha. (0.97)

// MFCC parameters
const MFCC_SAMPLES_N = 512; // Number of samples per feature vector. (512)
const MFCC_SAMPLES_HOP = 256; // Number of sample hops, If the same as MFCC_SAMPLES_N, no overlap. (256)

const MFCC_COEFF_N = 12; // The number of MFCC coefficients ignoring log energy c0 and possible deltas. (12)
const MFCC_MEL_BANDS_N = 40; // The number of Mel bands. (40)
const MFCC_LIFTER = 22; // Lifter parameter. (22)

const MFCC_DELTAS_ENABLED = false; // Calculate and include MFCC deltas. (false)
const MFCC_DELTA_DELTAS_ENABLED = false; // Calculate and include MFCC delta-deltas. Requires that MFCC_DELTAS_ENABLED is true. (false)
const MFCC_COEFF_N_WITH_DELTAS = MFCC_COEFF_N * (MFCC_DELTAS_ENABLED ? (MFCC_DELTA_DELTAS_ENABLED ? 3 : 2 ) : 1); // Derived constant

const MFCC_COMPRESSION_ENABLED = true; // If true, apply tanh compression. (true)
const MFCC_COMPRESSION_TANH_R = 1.0; // Tanh compression range. (1.0)

// Model parameters
const MODEL_VISEMES_N = 15; // The number of visemes (15)
const MODEL_VISEME_SIL = 14; // Silence viseme ID (14)

// Binary record, 
// NOTE: Field offsets in bytes and lengths in 32-bit floats
const RECORD_HEADER_OFFSET = 0;
const RECORD_HEADER_LEN = 2;
const RECORD_MU_OFFSET = RECORD_HEADER_LEN * 4;
const RECORD_MU_LEN = MFCC_COEFF_N_WITH_DELTAS;
const RECORD_SIGMAINVLOWER_OFFSET = RECORD_MU_OFFSET + RECORD_MU_LEN * 4;
const RECORD_SIGMAINVLOWER_LEN = MFCC_COEFF_N_WITH_DELTAS * (MFCC_COEFF_N_WITH_DELTAS + 1) / 2;
const RECORD_OFFSET = RECORD_SIGMAINVLOWER_OFFSET + RECORD_SIGMAINVLOWER_LEN * 4;
const RECORD_LEN = RECORD_HEADER_LEN + RECORD_MU_LEN + RECORD_SIGMAINVLOWER_LEN;

const PARAMS={AUDIO_SAMPLE_RATE,AUDIO_DOWNSAMPLE_FILTER_N,AUDIO_DOWNSAMPLE_PHASE_N,AUDIO_PREEMPHASIS_ENABLED,AUDIO_PREEMPHASIS_ALPHA,MFCC_SAMPLES_N,MFCC_SAMPLES_HOP,MFCC_COEFF_N,MFCC_MEL_BANDS_N,MFCC_LIFTER,MFCC_DELTAS_ENABLED,MFCC_DELTA_DELTAS_ENABLED,MFCC_COEFF_N_WITH_DELTAS,MFCC_COMPRESSION_ENABLED,MFCC_COMPRESSION_TANH_R,MODEL_VISEMES_N,MODEL_VISEME_SIL,RECORD_HEADER_OFFSET,RECORD_HEADER_LEN,RECORD_MU_OFFSET,RECORD_MU_LEN,RECORD_SIGMAINVLOWER_OFFSET,RECORD_SIGMAINVLOWER_LEN,RECORD_OFFSET,RECORD_LEN}


/**
* Fixed-size ring buffer.
*
* @class 
* @author Mika Suominen
*/
class RingBuffer {

  /**
  * Create a new RingBuffer of given capacity.
  * 
  * @constructor
  * @param {number} capacity Maximum number of items the buffer can hold
  * @param {function} [fn=undefined] Populate items
  * @param {function} [full=false] If true, init as full.
  */
  constructor(capacity, fn=undefined, full=false) {
    
    this.buf = Array.from({ length: capacity }, fn );
    
    this.capacity = capacity;
    this.head = 0; // Index of oldest element
    this.tail = 0; // Index of next write
    this.count = full ? capacity : 0; // Number of valid elements
  }

  /**
   * Add item.
   * 
   * @param {any} item
   */
  add(item) {
    const c = this.capacity;
    this.buf[this.tail] = item;
    this.tail = (this.tail + 1) % c;

    if (this.count < c) {
      this.count++;
    } else {
      this.head = (this.head + 1) % c;
    }
  }

  /**
   * Allocate the next item and advance.
   * 
   * @return {any} Reference to the new allocated item.
   */
  allocate() {
    const c = this.capacity;
    const item = this.buf[this.tail];
    this.tail = (this.tail + 1) % c;

    if (this.count < c) {
      this.count++;
    } else {
      this.head = (this.head + 1) % c;
    }

    return item;
  }

  /**
   * Check if at least N unread (latest) items are available
   * since the last successful `getLatestN()` call.
   *
   * @param {number} N Number of items to check for availability
   * @returns {boolean} If `true`, N items are available.
   */
  isAvailable(N) {
    return this.count >= N;
  }

  /**
   * Check if the ring buffer is full.
   *
   * @returns {boolean} If `true`, the buffer is full.
   */
  isFull() {
    return this.count === this.capacity;
  }

  /**
   * Get reference to the first item.
   *
   * @param {number} [pos=0] Position relative to the head
   * @return {any} Item.
   */
  getHead(pos=0) {
    const c = this.capacity;
    const index = (this.head + (pos % c) + c) % c;
    return this.buf[index];
  }

  /**
   * Get reference to the last item.
   *
   * @param {number} [pos=0] Position relative to the tail
   * @return {any} Item.
   */
  getTail(pos=0) {
    const c = this.capacity;
    const index = (this.tail + ((pos-1) % c) + c) % c;
    return this.buf[index];
  }

  /**
   * Copy the latest items into a provided pre-allocated buffer.
   * The number of items to fetch is (out.length). After reading,
   * the count of valid items will be (out.length - hop).
   *
   * @param {any[]} out Preallocated array to fill with items
   * @param {number} [hop=null] Hop size [0,out.length]. If null, don't update status.
   * @return {any[]|null} Input array of null if not enough items.
   */
  getLatest(out, hop=null) {
    const N = out.length;
    if ( N > this.count ) return null;

    // Calculate the starting index
    const c = this.capacity;
    this.head = (this.head + (this.count - N) ) % c;
    for (let i = 0; i < N; i++) {
      const idx = (this.head + i) % c;
      out[i] = this.buf[idx];
    }

    // Update status
    if ( hop !== null && hop >= 0 && hop <= N ) { 
      this.head = (this.head + hop ) % c;
      this.count = N - hop;
    }

    return out;
  }

  /**
  * Clear the buffer.
  * 
  * @param {number} [cnt=0] Number of items to leave.
  */
  clear( cnt = 0 ) {
    this.count = cnt;
    this.tail = (this.head + cnt) % this.capacity;
  }

}






/**
* Voice Active Detection using simple gate model.
*
* @class 
* @author Mika Suominen
*/

class VadGate {

  /**
  * Creates a new instance.
  * 
  * @constructor
  * @param {object} [options] Initial settings
  */
  constructor(options) {

    // Options
    const o = Object.assign({
      vadGateActiveDb: -40,
      vadGateActiveMs: 10,
      vadGateInactiveDb: -50,
      vadGateInactiveMs: 10,
    }, options || {});

    // Settings
    this.activeLE = o.vadGateActiveDb / 10;
    this.activeFrames = Math.max(1, Math.round(
      o.vadGateActiveMs * (PARAMS.AUDIO_SAMPLE_RATE / PARAMS.MFCC_SAMPLES_HOP) / 1000
    ));
    this.inactiveLE = o.vadGateInactiveDb / 10;
    this.inactiveFrames = Math.max(1, Math.round(
      o.vadGateInactiveMs * (PARAMS.AUDIO_SAMPLE_RATE / PARAMS.MFCC_SAMPLES_HOP) / 1000
    ));

    // Counters
    this.active = 0;
    this.inactive = 1;
    this.preActive = 0;
    this.preInactive = 0;

  }

  /**
  * Update options.
  * 
  * @param {object} options Options
  */
  update(options) {
    for (const name in options) {
      const value = options[name];
      switch(name) {
        case "vadGateActiveDb":
          this.activeLE = value / 10;
          break;

        case "vadGateActiveMs":
          this.activeFrames = value * (PARAMS.AUDIO_SAMPLE_RATE / PARAMS.MFCC_SAMPLES_HOP) / 1000;
          break;

        case "vadGateInactiveDb":
          this.inactiveLE = value / 10;
          break;

        case "vadGateInactiveMs":
          this.inactiveFrames = value * (PARAMS.AUDIO_SAMPLE_RATE / PARAMS.MFCC_SAMPLES_HOP) / 1000;
          break;
      }
    }
  }

  /**
  * Update VAD statistics for a frame.
  * 
  * @param {number} logEnergy Log energy
  * @return {{active: number, inactive: number}}
  */
  process(le) {

    if ( this.active ) {
      this.active++;

      if ( le < this.inactiveLE ) {
        this.preInactive++;
        if ( this.preInactive >= this.inactiveFrames ) {
          this.active = 0;
          this.inactive = 1;
          this.preActive = 0;
        }
      } else {
        if ( this.preInactive > 0 ) {
          this.preInactive--;
        }
      }

    } else {
      this.inactive++;

      if ( le > this.activeLE ) {
        this.preActive++;
        if ( this.preActive >= this.activeFrames ) {
          this.active = 1;
          this.inactive = 0;
          this.preInactive = 0;
        }
      } else {
        if ( this.preActive > 0 ) {
          this.preActive--;
        }
      }

    }

    return {
      active: this.active, inactive: this.inactive 
    };
  }

}






/**
* MIT License
*
* Copyright (c) 2025 Mika Suominen
*
* Permission is hereby granted, free of charge, to any person obtaining a copy
* of this software and associated documentation files (the "Software"), to deal
* in the Software without restriction, including without limitation the rights
* to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
* copies of the Software, and to permit persons to whom the Software is
* furnished to do so, subject to the following conditions:
*
* The above copyright notice and this permission notice shall be included in all
* copies or substantial portions of the Software.
*
* THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
* IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
* FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
* AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
* LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
* OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
* SOFTWARE.
*/

/**
* Calculate mel-frequency cepstral coefficients (MFCC)
*
* @class 
* @author Mika Suominen
*/

class MFCC {

  /**
  * @typedef {Float32Array} Block Block of audio samples
  * @typedef {Float32Array} MFCC MFCC feature vector, 12 features
	*/

  /**
	* Creates an instance of the class.
	*
  * @constructor
	*/
  constructor(options) {

    // Options
    const o = Object.assign({
      speakerMeanHz:150
    }, options || {});

    // FFT
    this.cossin = this._buildCosSin();
    this.bitrev = this._buildBitrev();
    this.spectrum = new Float32Array(2 * PARAMS.MFCC_SAMPLES_N);  // Complex spectrum

    // MFCC
    this.powerSpec = new Float32Array( PARAMS.MFCC_SAMPLES_N / 2);
    this.melFilters = Array.from({ length: PARAMS.MFCC_MEL_BANDS_N }, () => new Float32Array(PARAMS.MFCC_SAMPLES_N / 2) );
    this._buildMelFilterbank(o.speakerMeanHz);
    this.melEnergies = new Float32Array(PARAMS.MFCC_MEL_BANDS_N);
    this.hamming = this._buildWindowHamming();
    this.dctMatrix = this._buildDCTMatrix();
    this.lifter = this._buildLifter();

  }

  // Precompute cos/sin table
  _buildCosSin() {
    const t = new Float32Array(2 * PARAMS.MFCC_SAMPLES_N);
    const theta = (-2 * Math.PI) / PARAMS.MFCC_SAMPLES_N;
    for (let i = 0; i < PARAMS.MFCC_SAMPLES_N; i++) {
      const phase = theta * i;
      t[2 * i] = Math.cos(phase);
      t[2 * i + 1] = Math.sin(phase);
    }
    return t;
  }

  // Precompute bit-reversal indices
  _buildBitrev() {
    const bitrev = new Uint32Array(PARAMS.MFCC_SAMPLES_N);
    const bits = Math.log2(PARAMS.MFCC_SAMPLES_N);
    for (let i = 0; i < PARAMS.MFCC_SAMPLES_N; i++) {
      let j = 0;
      for (let k = 0; k < bits; k++) {
        j = (j << 1) | ((i >> k) & 1);
      }
      bitrev[i] = j;
    }
    return bitrev;
  }

  // Perform in-place radix-2 Cooley–Tukey FFT on real input
  // Note: Includes hamming window
  _hammingAndFFT(realInput) {
    const cossin = this.cossin;
    const bitrev = this.bitrev;
    const hamming = this.hamming;
    const spectrum = this.spectrum;

    // Preload input directly into bit-reversed order
    // Apply hamming window in the same loop
    for (let i = 0; i < PARAMS.MFCC_SAMPLES_N; i++) {
      const idx = bitrev[i];
      spectrum[2 * idx] = realInput[i] * hamming[i];
      spectrum[2 * idx + 1] = 0.0;
    }

    // Iterative radix-2 FFT
    for (let i = 1; i < PARAMS.MFCC_SAMPLES_N; i <<= 1) {
      const step = i << 1;
      const delta = PARAMS.MFCC_SAMPLES_N / step;

      for (let k = 0; k < i; k++) {
        const twBase = 2 * (k * delta);
        const tw_r = cossin[twBase];
        const tw_i = cossin[twBase + 1];

        for (let j = k; j < PARAMS.MFCC_SAMPLES_N; j += step) {
          const i0 = j << 1;
          const i1 = (j + i) << 1;

          const s0_r = spectrum[i0];
          const s0_i = spectrum[i0 + 1];
          const s1_r = spectrum[i1];
          const s1_i = spectrum[i1 + 1];

          const v1_r = s1_r * tw_r - s1_i * tw_i;
          const v1_i = s1_r * tw_i + s1_i * tw_r;

          spectrum[i0] = s0_r + v1_r;
          spectrum[i0 + 1] = s0_i + v1_i;
          spectrum[i1] = s0_r - v1_r;
          spectrum[i1 + 1] = s0_i - v1_i;
        }
      }
    }
  }

  // Pre-compute Hamming window
  _buildWindowHamming() {
    return Float32Array.from({ length: PARAMS.MFCC_SAMPLES_N }, (_, i) =>
      0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (PARAMS.MFCC_SAMPLES_N - 1))
    );
  }

  // Pre-compute Mel filter banks
  _buildMelFilterbank(f0 = 150) {
    const filters = this.melFilters;

    // Reference values
    const f0_ref = 150; // average adult reference
    const warp = Math.min(Math.max(f0 / f0_ref, 0.6), 1.8); // smooth limit

    // Frequency range
    const lowFreq = 30;
    const highFreq = 7800;

    // Mel scale conversion functions
    const mel = f => 2595 * Math.log10(1 + f / 700);
    const melInv = m => 700 * (Math.pow(10, m / 2595) - 1);

    const melLow = mel(lowFreq);
    const melHigh = mel(highFreq);

    // Generate warped mel points
    const melRange = melHigh - melLow;
    const melPoints = Float32Array.from({ length: PARAMS.MFCC_MEL_BANDS_N + 2 }, (_, i) => {
      const m = melLow + (melRange / (PARAMS.MFCC_MEL_BANDS_N + 1)) * i;
      // Warp the mel scale — higher f0 expands, lower compresses
      const mWarped = melLow + (m - melLow) * warp;
      return melInv(mWarped);
    });

    const bin = melPoints.map(f => Math.floor((f / PARAMS.AUDIO_SAMPLE_RATE) * PARAMS.MFCC_SAMPLES_N));

    // Build triangular filters
    for (let i = 0; i < PARAMS.MFCC_MEL_BANDS_N; i++) {
      const fbank = filters[i];
      for (let k = bin[i]; k < bin[i + 1]; k++)
        fbank[k] = (k - bin[i]) / (bin[i + 1] - bin[i]);
      for (let k = bin[i + 1]; k < bin[i + 2]; k++)
        fbank[k] = (bin[i + 2] - k) / (bin[i + 2] - bin[i + 1]);
    }
  }

  // Precompute DCT matrix
  _buildDCTMatrix() {
    const mat = [];
    const scale = Math.sqrt(2 / PARAMS.MFCC_MEL_BANDS_N);
    for (let i = 0; i <= PARAMS.MFCC_COEFF_N; i++) {
      const row = new Float32Array(PARAMS.MFCC_MEL_BANDS_N);
      for (let j = 0; j < PARAMS.MFCC_MEL_BANDS_N; j++) {
        row[j] = scale * Math.cos((Math.PI * i * (j + 0.5)) / PARAMS.MFCC_MEL_BANDS_N);
      }
      mat.push(row);
    }
    return mat;
  }

  // Pre-compute lifter coefficients, C0 skipped
  _buildLifter() {
    const lifter = new Float32Array(PARAMS.MFCC_COEFF_N);
    for (let i = 1; i <= PARAMS.MFCC_COEFF_N; i++) {
      lifter[i-1] = 1 + (PARAMS.MFCC_LIFTER / 2) * Math.sin((Math.PI * i) / PARAMS.MFCC_LIFTER);
    }
    return lifter;
  }

  /**
  * Update options.
  * 
  * @param {object} options Options
  */
  update(options) {
    for (const name in options) {
      if ( name === "speakerMeanHz" ) {
        const value = options[name];
        this._buildMelFilterbank(value);
      }
    }
  }

  /**
	* Compute MFCC feature vector.
	* 
	* @param {Block} block Sample block
  * @param {MFCC} [out] Pre-allocated MFCC feature vector (12 features, excluding log energy)
	* @return {Object} Log energy and the mfcc feature vector { le, mfcc }
	*/
  compute(block, out) {

    const N2 = PARAMS.MFCC_SAMPLES_N / 2;

    // Hamming window + FFT, output will be in this.spectrum
    this._hammingAndFFT(block);

    // Compute power spectrum (first N/2 bins)
    const spectrum = this.spectrum;
    const power = this.powerSpec;
    let totalEnergy = 0;
    for (let k = 0; k < N2; k++) {
      const re = spectrum[2 * k];
      const im = spectrum[2 * k + 1];
      power[k] = (re * re + im * im) / PARAMS.MFCC_SAMPLES_N; // Note: normalize by N
      totalEnergy += power[k];
    }

    // Log energy
    const le = Math.log10(totalEnergy + 1e-10);

    // Apply Mel filters
    const filters = this.melFilters;
    const energies = this.melEnergies;
    for (let m = 0; m < PARAMS.MFCC_MEL_BANDS_N; m++) {
      const f = filters[m];
      const len = f.length;
      let sum = 0;
      for (let k = 0; k < len; k++) {
        sum += power[k] * f[k];
      }
      energies[m] = Math.log10(sum + 1e-10);
    }

    // DCT + lifter to MFCC feature vector
    const dct = this.dctMatrix;
    const mfcc = out || new Float32Array(PARAMS.MFCC_COEFF_N);
    const lifter = this.lifter;
    for (let i = 0; i < PARAMS.MFCC_COEFF_N; i++) {
      const row = dct[i+1];
      let sum = 0;
      for (let j = 0; j < PARAMS.MFCC_MEL_BANDS_N; j++) {
        sum += row[j] * energies[j];
      }
      mfcc[i] = sum * lifter[i];
    }

    return { le, mfcc };
  }

}







/**
* Gaussian prototype model with Mahalanobis classifier.
* 
* @class 
* @author Mika Suominen
*/
class Classifier {

	/**
	* Creates an instance of the class.
	*
	* @constructor
  * @param {object} [options] Initialization data
	*/
	constructor(options) {

    // Options
    const o = Object.assign({
      silSensitivity: 1.2
    }, options || {});

    // Model, must be loaded separately
    this.prototypes = [];
    this.prototypesN = 0;

    // Pre-allocated diff array and index lookup table
    this.vectorDiff = new Float32Array(PARAMS.MFCC_COEFF_N_WITH_DELTAS);
    this.indexSigmaInvLower = this._buildSigmaInvLowerLookup();

    // Predictions
    this.ringPredictions = new RingBuffer(6, () => PARAMS.MODEL_VISEME_SIL, true);
    this.counts = Array(PARAMS.MODEL_VISEMES_N).fill(0);
    this.predictionLast = PARAMS.MODEL_VISEME_SIL;
    this.silSensitivity = o.silSensitivity;

  }

  // Precompute cos/sin table
  _buildSigmaInvLowerLookup() {
    const lookup = Array.from({ length: PARAMS.MFCC_COEFF_N_WITH_DELTAS }, () => new Uint16Array(PARAMS.MFCC_COEFF_N_WITH_DELTAS));
    let index = 0;
    for (let i = 0; i < PARAMS.MFCC_COEFF_N_WITH_DELTAS; i++) {
      for (let j = 0; j <= i; j++) {
        lookup[i][j] = index;
        lookup[j][i] = index;
        index++;
      }
    }
    return lookup;
  }

  clear() {
    this.prototypes = [];
    this.prototypesN = 0;
  }

  /**
  * Import a new Gaussian prototype model (binary).
  * 
  * @param {Object} data Model event data.
  */
  import(data) {
    
    // Reset?
    if ( data?.reset ) {
      this.clear();
    }

    // Model
    const model = data?.model;
    const N = model?.length || 0;

    // Remove old prototypes
    const groups = [];
    for( let i=0; i<N; i++ ) {
      const p = model[i];
      if ( p.hasOwnProperty("group") ) {
        groups.push(p.group);
      }
    }
    if ( groups.length ) {
      this.prototypes = this.prototypes.filter( x => !groups.includes(x.group) ); 
    }

    // Add new prototypes
    for( let i=0; i<N; i++ ) {
      const p = model[i];
      this.prototypes.push(p);
    }

    // Update model parameters
    this.prototypesN = this.prototypes.length;
    this.distances = Array(this.prototypesN).fill(Infinity);
  }

  /**
  * Update options.
  * 
  * @param {object} options Options
  */
  update(options) {
    for (const name in options) {
      if ( name === "silSentivity" ) {
        const value = options[name];
        this.silSensitivity = value;
      }
    }
  }

  /**
  * Mahalanobis distance for Gaussian prototype.
  * 
  * @param {Float32Array} v Feature vector
  * @param {Float32Array} mu
  * @param {Float32Array} sigmaInvLower
  * @return {number} Mahalanobis distance.
  */
  distanceMahalanobis(v, mu, sigmaInvLower) {

    let d = 0;
    const convert = this.indexSigmaInvLower;
    const diff = this.vectorDiff;

    // Compute diff once
    for (let i = 0; i < PARAMS.MFCC_COEFF_N_WITH_DELTAS; ++i) {
      diff[i] = v[i] - mu[i];
    }

    // Main accumulation loop
    for (let i = 0; i < PARAMS.MFCC_COEFF_N_WITH_DELTAS; ++i) {
      const ii = convert[i][i];
      const diff_i = diff[i];
      let sum = sigmaInvLower[ii] * diff_i * diff_i;

      // Accumulate symmetric cross terms
      for (let j = 0; j < i; ++j) {
        const ij = convert[i][j];
        sum += 2 * sigmaInvLower[ij] * diff_i * diff[j];
      }

      d += sum;
    }

    return d;
  }


	/**
	* Predict the viseme.
	* 
  * NOTE: Distances are rewritten on the subsequent call.
  * 
	* @param {Float32Array} vector Feature vector
	* @return {Object} { viseme, distances }.
	*/
	predict(vector) {

    const N = this.prototypesN;
    
    // If no model, return null
    if ( N === 0 ) {
      return {
        viseme: null,
        distances: []
      };
    }

    // Calculate Mahalanobis distances
    const prototypes = this.prototypes;
    const distances = this.distances;
    let minD = Infinity; // Distance
    let minP = 0; // Prototype  
    for( let i = 0; i < N; i++ ) {
      const p = prototypes[i];
      let d = this.distanceMahalanobis(vector, p.mu, p.sigmaInvLower);

      // Silence sensitivity
      if ( p.viseme === PARAMS.MODEL_VISEME_SIL ) {
        d /= this.silSensitivity;
      }

      distances[i] = d;
      if ( d <= minD ) {
        minD = d;
        minP = i;
      }
    }

    // Majority vote
    const ring = this.ringPredictions;
    const minV = prototypes[ minP ].viseme;
    ring.add( minV );
    const M = ring.capacity;
    const counts = this.counts.fill(0);
    for( let i=0; i<M; i++ ) {
      counts[ring.buf[i]]++;
    }
    let viseme = 0;
    let maxCount = 0;
    for( let i=0; i<PARAMS.MODEL_VISEMES_N; i++ ) {
      const count = counts[i];
      if ( count >= maxCount ) {
        viseme = i;
        maxCount = count;
      }
    }

    // Prediction
    if ( (viseme === this.predictionLast && viseme === PARAMS.MODEL_VISEME_SIL) ) {
      viseme = null;
    } else {
      this.predictionLast = viseme;
    }

    return { viseme, distances };

	}

}











/**
* Audio processor for handling audio-driven viseme detection.
* 
* @class 
* @author Mika Suominen
*/
class Processor {

  /**
  * Creates a new instance of the audio processor.
  * 
  * @constructor
  * @param {object} [options] Initialization data
  * @param {object} [worklet=null] Audio worket processor.
  */
  constructor(options, worklet=null) {

    // Options
    const po = Object.assign({
      vadEventsEnabled: false,
      frameEventsEnabled: false,
      featureEventsEnabled: false,
      visemeEventsEnabled: false
    }, options?.processorOptions || {});
    const pd = Object.assign({
      vadMode: 1,
      vadGateActiveDb: -40,
      vadGateActiveMs: 10,
      vadGateInactiveDb: -50,
      vadGateInactiveMs: 10,
      silMode: 1,
      silCalibrationWindowSec: 3.0,
      silSensitivity: 1.2 
    }, options?.parameterData || {});

    // Worklet, use dummy for testing
    this.worklet = worklet || {
      port: {
        onmessage: null,
        postMessage: (o) => {}
      }
    };

    // Can be overridden for training
    this.sampleRate = options.sampleRate;
    this.samplesN = options.samplesN || PARAMS.MFCC_SAMPLES_N;
    this.samplesHop = options.samplesHop || PARAMS.MFCC_SAMPLES_HOP;

    // Pre-emphasis
    this.preemphasisPrevValue = 0;

    // Downsample
    this.downsampleRatio = this.sampleRate / PARAMS.AUDIO_SAMPLE_RATE;
    this.downsamplePhaseAccumulator = 0;
    this.downsamplePolyFilter = this.designPolyphaseFilter(); // Precompute polyphase filter table
    this.ringPolyFilter = new RingBuffer(PARAMS.AUDIO_DOWNSAMPLE_FILTER_N, () => 0, true); // Circular buffer

    // Block
    this.ringSamples = new RingBuffer( this.samplesN, () => 0 );
    this.block = new Float32Array(this.samplesN);

    // MFCC
    this.mfcc = new MFCC(options);

    // Vector = MFCC + delta
    this.ringVectors = new RingBuffer( 3, () => new Float32Array(PARAMS.MFCC_COEFF_N_WITH_DELTAS), true );
    this.vectorDuration = this.samplesN / PARAMS.AUDIO_SAMPLE_RATE;

    // VAD
    this.vadMode = pd.vadMode;
    this.vadGate = new VadGate(pd);
    this.isRunning = true;
    this.isSpeaking = false;

    // Silence
    this.silMode = pd.silMode;
    const calibrationWindowN = Math.max( 100, Math.floor( pd.silCalibrationWindowSec * PARAMS.MFCC_SAMPLES_HOP / PARAMS.AUDIO_SAMPLE_RATE ));
    this.ringCalibration = new RingBuffer( calibrationWindowN );
    this.isCalibrationRunning = false;

    // Events
    this.frameEventsEnabled = !!po.frameEventsEnabled;
    this.vadEventsEnabled = !!po.vadEventsEnabled;
    this.featureEventsEnabled = !!po.featureEventsEnabled;
    this.visemeEventsEnabled = !!po.visemeEventsEnabled;

    // Frame events (support for testing, Node.js only)
    if ( this.frameEventsEnabled ) {
      this.ringFrame = new RingBuffer( 128 );
    }

    // Timing
    this.sampleCount = 0;

    // Gaussian prototype classifier
    this.classifier = new Classifier(pd);

  }

  /**
  * Event handler.
  * 
  * @param {Object} message Message from main thread.
  */
  _onmessage(message) {
    const data = message.data;

    switch (data.event) {
      case 'stop':
        this.isRunning = false;
        if ( this.isSpeaking ) {
          this.isSpeaking = false;
          const t = this.sampleCount / PARAMS.AUDIO_SAMPLE_RATE; // Seconds
          this.worklet.port.postMessage({ event: 'end', t });
        }
        this.ringVectors.clear(); // Clear ring buffer
        break;

      case "start":
        this.isRunning = true;
        break;

      case "calibrate":
        this.ringCalibration.clear();
        this.isCalibrationRunning = true;
        break;

      case 'model':
        this.classifier.import( data );
        break;

      case 'reset':
        this.ringSamples.clear();
        this.ringVectors.clear();
        this.sampleCount = 0;
        break;

      default:
        console.warn("Processor received an unknown message: '" + data.event + "'." );
    }
  }

  /**
  * Generates a polyphase low-pass filter table for downsampling. Each phase
  * contains a Hamming-windowed sinc filter shifted by a fractional offset.
  *
  * @returns {Float32Array[]} Array of filter coefficient arrays, one per phase.
  */
  designPolyphaseFilter() {
    const table = [];
    const mid = (PARAMS.AUDIO_DOWNSAMPLE_FILTER_N - 1) / 2;
    const cutoff = 0.45; // normalized to Nyquist of output

    for (let p = 0; p < PARAMS.AUDIO_DOWNSAMPLE_PHASE_N; p++) {
      const phase = p / PARAMS.AUDIO_DOWNSAMPLE_PHASE_N;
      const coeffs = new Float32Array(PARAMS.AUDIO_DOWNSAMPLE_FILTER_N);
      for (let i = 0; i < PARAMS.AUDIO_DOWNSAMPLE_FILTER_N; i++) {
        const x = i - mid - phase;
        coeffs[i] = x === 0 ? 2 * cutoff : Math.sin(2 * Math.PI * cutoff * x) / (Math.PI * x);
        coeffs[i] *= 0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (PARAMS.AUDIO_DOWNSAMPLE_FILTER_N - 1)); // Hamming
      }
      table.push(coeffs);
    }
    return table;
  }

  /**
  * Update options.
  * 
  * @param {object} options Options
  */
  update(options) {

    for (const name in options) {
      const value = options[name];
      switch(name) {
        case "vadMode":
          this.vadMode = value;
          break;

        case "silMode":
          this.silMode = value;
          break;

        case "silSensitivity":
          this.silSensitivity = value;
          break;
        
        case "silCalibrationWindowSec":
          const calibrationWindowN = Math.max( 100, Math.floor( value * PARAMS.MFCC_SAMPLES_HOP / PARAMS.AUDIO_SAMPLE_RATE ));
          this.ringCalibration = new RingBuffer( calibrationWindowN );
          break;
        
        case "speakerMeanHz":
          this.mfcc.update({ speakerMeanHz: value });
          break;
        
        case "timerReset":
          this.sampleCount = 0;
          break;

        default:
          if ( name.startsWith("vadGate") ) {
            const o = {};
            o[name] = value;
            this.vadGate.update(o);
          }
      }
    }

  }

  /**
  * Called by the AudioWorklet to process audio data.
  *
  * @param {Float32Array} data Mono samples
  */
  process(data) {

    // Data to process?
    const M = data.length;
    if ( M === 0 ) {
      return;
    }

    // Frame event preparation
    if ( this.frameEventsEnabled ) {
      this.ringFrame.clear();
    }

    for (let i = 0; i < M; i++) {

      // Original sample
      let d0 = data[i];

      // Pre-emphasis
      if ( PARAMS.AUDIO_PREEMPHASIS_ENABLED ) {
        const dOrig = d0;
        d0 -= PARAMS.AUDIO_PREEMPHASIS_ALPHA * this.preemphasisPrevValue;
        this.preemphasisPrevValue = dOrig;
      }

      // Downsample
      this.ringPolyFilter.add(d0);
      this.downsamplePhaseAccumulator += 1 / this.downsampleRatio;
      while (this.downsamplePhaseAccumulator >= 1) {
        const phaseFraction = (this.downsamplePhaseAccumulator - 1) * PARAMS.AUDIO_DOWNSAMPLE_PHASE_N;
        const phaseIndex = Math.floor(phaseFraction);
        const coeffs = this.downsamplePolyFilter[phaseIndex];
        
        // Downsampled sample
        let d1 = 0;
        const filter = this.ringPolyFilter;
        for (let j = 0; j < PARAMS.AUDIO_DOWNSAMPLE_FILTER_N; j++) {
          d1 += filter.getHead(j) * coeffs[j];
        }

        this.downsamplePhaseAccumulator -= 1;

        // Frames
        if ( this.frameEventsEnabled ) {
          this.ringFrame.add(d1);
        }

        // Add sample to ring
        this.ringSamples.add(d1);
        this.sampleCount++;

        // If we have enough samples, calculate MFCC
        if ( this.isRunning && this.ringSamples.isFull() ) {

          // Time
          const t = this.sampleCount / PARAMS.AUDIO_SAMPLE_RATE; // Seconds

          // Get block
          const block = this.block;
          this.ringSamples.getLatest(block, this.samplesHop);

          // Calculate feature vector
          const v = this.ringVectors.allocate();
          const { le } = this.mfcc.compute(block, v);

          // Tanh compression
          if ( PARAMS.MFCC_COMPRESSION_ENABLED ) {
            const scale = 1.0 / PARAMS.MFCC_COMPRESSION_TANH_R;
            for (let j = 0; j < PARAMS.MFCC_COEFF_N; ++j) {
              const y = v[j] * scale;
              v[j] = PARAMS.MFCC_COMPRESSION_TANH_R * Math.tanh(y);
            }
          }

          // Calculate deltas
          if ( PARAMS.MFCC_DELTAS_ENABLED ) {
            const vLag2 = this.ringVectors.getTail(-2);

            if ( PARAMS.MFCC_DELTA_DELTAS_ENABLED )  {
              for( let j=0; j<PARAMS.MFCC_COEFF_N; j++ ) {
                v[j+PARAMS.MFCC_COEFF_N] = (v[j] - vLag2[j]) / 2;
                v[j+PARAMS.MFCC_COEFF_N+PARAMS.MFCC_COEFF_N] = (v[j+PARAMS.MFCC_COEFF_N] - vLag2[j+PARAMS.MFCC_COEFF_N]) / 2;
              }
            } else {
              for( let j=0; j<PARAMS.MFCC_COEFF_N; j++ ) {
                v[j+PARAMS.MFCC_COEFF_N] = (v[j] - vLag2[j]) / 2;
              }
            }

          }

          // Silence calibration
          if ( this.isCalibrationRunning && this.silMode === 1 ) {
            const w = v.slice();
            const r = this.ringCalibration;

            r.add(w);
            if ( r.isFull() ) {
              this.worklet.port.postMessage({ event: 'calibrated', vs: r.buf });
              this.isCalibrationRunning = false;
            }
          }

          // VAD gate
          if ( this.vadMode === 1 ) {
            const { active, inactive } = this.vadGate.process(le);

            // Send VAD event
            if ( this.vadEventsEnabled ) {
              this.worklet.port.postMessage({
                event: 'vad',
                active,
                inactive,
                db: 10 * le,
                t
              });
            }

            // If silence detected, we skip the rest
            if ( inactive ) {
              if ( this.isSpeaking ) {
                this.isSpeaking = false;
                this.worklet.port.postMessage({ event: 'ended', t });
              }
              continue;
            }
          }

          // Send feature event
          if ( this.featureEventsEnabled ) {
            this.worklet.port.postMessage({
              event: 'feature',
              vector: v,
              le: le,
              t: t - this.vectorDuration / 2,
              d: this.vectorDuration
            });
          }

          // Predict
          const { viseme, distances } = this.classifier.predict( v );

          // Start/stop speaking
          if ( this.isSpeaking ) {
            if ( viseme === PARAMS.MODEL_VISEME_SIL ) {
              this.isSpeaking = false;
              this.worklet.port.postMessage({ event: 'ended', t });
            }
          } else {
            if ( viseme !== null && viseme !== PARAMS.MODEL_VISEME_SIL ) {
              this.isSpeaking = true;
              this.worklet.port.postMessage({ event: 'started', t });
            }
          }
          
          // Viseme message
          if ( this.isSpeaking ) {
            let message = {
              event: 'viseme',
              viseme: viseme,
              t: t - this.vectorDuration / 2,
              d: this.vectorDuration
            };
            if ( this.visemeEventsEnabled ) {
              message.vector = v;
              message.distances = distances;
            }
            this.worklet.port.postMessage(message);
          }

        }
        
      }

    }

    // Send downsampled frame
    if ( this.frameEventsEnabled ) {
      const t = this.sampleCount / PARAMS.AUDIO_SAMPLE_RATE; // Seconds
      const frame = new Float32Array(this.ringFrame.count);
      this.ringFrame.getLatest(frame);
      this.worklet.port.postMessage({ event: 'frame', frame, t });
    }
  }

}




const encoded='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'
function analyse(samples,rate=16000){
 const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))
 if(bytes.length%RECORD_OFFSET)throw Error('HeadAudio model')
 const model=[]
 for(let i=0;i<bytes.length;i+=RECORD_OFFSET){
  const header=new DataView(bytes.buffer,i)
  model.push({viseme:header.getUint8(7),group:header.getUint8(5),
   mu:new Float32Array(bytes.buffer,i+RECORD_MU_OFFSET,RECORD_MU_LEN),
   sigmaInvLower:new Float32Array(bytes.buffer,i+RECORD_SIGMAINVLOWER_OFFSET,RECORD_SIGMAINVLOWER_LEN)})
 }
 const stream=new Uint8Array(Math.ceil(samples.length/rate/.016)+1).fill(14)
 const engine=new Processor({sampleRate:rate,parameterData:{vadGateActiveDb:-46,vadGateInactiveDb:-55}},{port:{postMessage(o){
  if(o.event==='viseme')stream[Math.max(0,Math.round(o.t/.016))]=o.viseme
 }}})
 engine.classifier.import({model})
 for(let i=0;i<samples.length;i+=4096)engine.process(samples.subarray(i,i+4096))
 engine.process(new Float32Array(1024))
 return stream
}
return {analyse}
})()
if(typeof module!=='undefined')module.exports=HeadOffline
else self.onmessage=({data})=>{
 try{const stream=HeadOffline.analyse(data.samples,data.rate);self.postMessage({stream},[stream.buffer])}
 catch(e){self.postMessage({error:e.message})}
}

