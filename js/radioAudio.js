/**
 * Cozy Multi-Station Lo-Fi Radio Synth + Procedural 3D Foley Audio (Web Audio API)
 * --------------------------------------------------------------------------------
 * Zero external audio files needed.
 * - 3 distinct cozy stations switchable via the physical 3D Tuning dial or Tune keycap
 * - Live analog-style physical dial controls: Volume (0..1), Tone cutoff (850..4200Hz),
 *   and Bass Boost low-shelf (+7.5dB)
 * - Live beat energy readout for driving the physical 3D analog VU meter needle
 * - Tactile Foley SFX: packing-tape rip, cardboard flaps, desk thump, keycap clack,
 *   metallic toggle-switch snap, knurled knob detent tick, and FM static burst.
 */

export const RADIO_STATIONS = [
  {
    id: "lofi",
    freq: "94.2 FM",
    name: "DORPS LO-FI",
    needleNorm: 0.31,
    bpmMs: 620,
    chords: [
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 261.63, 329.63, 392.0],  // Am7
      [293.66, 349.23, 440.0, 523.25], // Dm7
      [246.94, 329.63, 392.0, 440.0],  // G13
    ],
    bass: [130.81, 110.0, 146.83, 98.0],
    melody: [523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 493.88, 523.25],
    wave: "triangle",
    cutoff: 2100,
  },
  {
    id: "night",
    freq: "101.8 FM",
    name: "LATE NIGHT VC",
    needleNorm: 0.69,
    bpmMs: 710,
    chords: [
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [164.81, 196.0, 246.94, 293.66], // Em7
      [146.83, 174.61, 220.0, 329.63], // Dm9
      [196.0, 246.94, 293.66, 392.0],  // Gmaj
    ],
    bass: [87.31, 82.41, 73.42, 98.0],
    melody: [440.0, 523.25, 493.88, 392.0, 440.0, 329.63, 392.0, 440.0],
    wave: "sine",
    cutoff: 1650,
  },
  {
    id: "winter",
    freq: "106.4 FM",
    name: "WINTER CHILL",
    needleNorm: 0.92,
    bpmMs: 560,
    chords: [
      [196.0, 246.94, 293.66, 369.99], // Gmaj7
      [164.81, 196.0, 246.94, 369.99], // Em9
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [293.66, 369.99, 440.0, 523.25], // D9
    ],
    bass: [98.0, 82.41, 130.81, 146.83],
    melody: [587.33, 659.25, 739.99, 783.99, 739.99, 659.25, 587.33, 493.88],
    wave: "triangle",
    cutoff: 2500,
  },
];

export class DorpsRadioAudio {
  constructor() {
    this.ctx = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.radioFilter = null;
    this.bassFilter = null;
    this.isPlaying = false;
    this.isMuted = false;
    this.volume = 0.72;      // 0..1 physical Volume dial
    this.tone = 0.55;        // 0..1 physical Tone dial (850..4200 Hz)
    this.bassBoost = false;  // physical Bass Boost toggle switch
    this.stationIndex = 0;
    this.stepTimer = null;
    this.noiseNode = null;
    this.step = 0;
    this._lastPeakTime = 0;
    this._lastPeakStrength = 0;
  }

  get currentStation() {
    return RADIO_STATIONS[this.stationIndex];
  }

  get toneHz() {
    return Math.round(850 * Math.pow(4200 / 850, this.tone));
  }

  _ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.0001;

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.isMuted ? 0.0001 : 0.65;

      this.bassFilter = this.ctx.createBiquadFilter();
      this.bassFilter.type = "lowshelf";
      this.bassFilter.frequency.value = 135;
      this.bassFilter.gain.value = this.bassBoost ? 7.5 : 0;

      this.radioFilter = this.ctx.createBiquadFilter();
      this.radioFilter.type = "lowpass";
      this.radioFilter.frequency.value = this.toneHz;
      this.radioFilter.Q.value = 0.75;

      this.radioFilter.connect(this.bassFilter);
      this.bassFilter.connect(this.musicGain);
      this.musicGain.connect(this.ctx.destination);
      this.sfxGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  _startVinylCrackle() {
    if (!this.ctx || this.noiseNode) return;
    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const pop = Math.random() < 0.00055 ? (Math.random() - 0.5) * 0.45 : 0;
      data[i] = (Math.random() * 2 - 1) * 0.011 + pop;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1400;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.14;

    src.connect(bp);
    bp.connect(gain);
    gain.connect(this.musicGain);
    src.start();
    this.noiseNode = src;
  }

  _playTone(freq, startTime, duration, volume, type = "triangle") {
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.exponentialRampToValueAtTime(volume, startTime + 0.045);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(env);
    env.connect(this.radioFilter);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.04);
  }

  _playSoftKick(startTime) {
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(118, startTime);
    osc.frequency.exponentialRampToValueAtTime(42, startTime + 0.14);

    env.gain.setValueAtTime(0.19, startTime);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.22);

    osc.connect(env);
    env.connect(this.bassFilter);
    osc.start(startTime);
    osc.stop(startTime + 0.24);
  }

  _tick() {
    if (!this.isPlaying || !this.ctx) return;
    const st = this.currentStation;
    const now = this.ctx.currentTime;
    const barIdx = Math.floor(this.step / 4) % st.chords.length;
    const beatInBar = this.step % 4;

    if (beatInBar === 0) {
      st.chords[barIdx].forEach((freq, i) => {
        this._playTone(freq, now + i * 0.032, 2.3, 0.068, st.wave);
      });
      this._playTone(st.bass[barIdx], now, 2.15, 0.098, "sine");
      this._playSoftKick(now);
      this._lastPeakTime = performance.now();
      this._lastPeakStrength = 0.95;
    } else if (beatInBar === 2) {
      this._playSoftKick(now);
      this._lastPeakTime = performance.now();
      this._lastPeakStrength = 0.72;
    } else {
      const note = st.melody[this.step % st.melody.length];
      if (Math.random() > 0.25) {
        this._playTone(note, now, 0.85, 0.04, "sine");
        this._lastPeakTime = performance.now();
        this._lastPeakStrength = 0.52;
      }
    }

    this.step++;
  }

  getVuLevel() {
    if (!this.isPlaying || this.isMuted || this.volume <= 0.02) return 0;
    const age = (performance.now() - this._lastPeakTime) / 1000;
    const decay = Math.exp(-age * 3.8) * this._lastPeakStrength;
    const floor = 0.26 + Math.sin(performance.now() * 0.007) * 0.06;
    const bassLift = this.bassBoost ? 0.14 : 0;
    return Math.min(1, Math.max(0, (floor + decay * 0.65 + bassLift) * (0.35 + this.volume * 0.75)));
  }

  _restartTimer() {
    if (this.stepTimer) {
      window.clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
    if (!this.isPlaying) return;
    this._applyTone();
    this._tick();
    this.stepTimer = window.setInterval(() => this._tick(), this.currentStation.bpmMs);
  }

  play() {
    if (!this._ensureContext()) return;
    if (this.isPlaying) return;
    this.isPlaying = true;
    this._startVinylCrackle();
    this._applyGain();
    this._restartTimer();
  }

  pause() {
    this.isPlaying = false;
    if (this.stepTimer) {
      window.clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
    this._applyGain();
  }

  stop() {
    this.step = 0;
    this.pause();
  }

  togglePlay() {
    if (this.isPlaying) {
      this.pause();
    } else {
      this.play();
    }
    return this.isPlaying;
  }

  setStation(index, playStatic = true) {
    const wrapped = ((index % RADIO_STATIONS.length) + RADIO_STATIONS.length) % RADIO_STATIONS.length;
    if (wrapped === this.stationIndex && !playStatic) return this.currentStation;
    this.stationIndex = wrapped;
    this.step = 0;
    if (playStatic) this.playRadioTuneStatic();
    if (this.isPlaying) {
      this._restartTimer();
    }
    return this.currentStation;
  }

  nextStation() {
    return this.setStation(this.stationIndex + 1, true);
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, Number(val)));
    if (this.volume > 0.02 && this.isMuted) {
      this.isMuted = false;
    }
    this._applyGain();
    return this.volume;
  }

  setTone(val) {
    this.tone = Math.max(0, Math.min(1, Number(val)));
    this._applyTone();
    return this.tone;
  }

  setBassBoost(enabled) {
    this.bassBoost = Boolean(enabled);
    if (this.bassFilter && this.ctx) {
      this.bassFilter.gain.setTargetAtTime(this.bassBoost ? 7.5 : 0, this.ctx.currentTime, 0.05);
    }
    return this.bassBoost;
  }

  toggleBassBoost() {
    return this.setBassBoost(!this.bassBoost);
  }

  setMuted(muted) {
    this.isMuted = Boolean(muted);
    this._applyGain();
    return this.isMuted;
  }

  toggleMute() {
    return this.setMuted(!this.isMuted);
  }

  _applyTone() {
    if (!this.radioFilter || !this.ctx) return;
    this.radioFilter.frequency.setTargetAtTime(this.toneHz, this.ctx.currentTime, 0.05);
  }

  _applyGain() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const musicTarget = this.isPlaying && !this.isMuted ? Math.max(0.0001, this.volume * 0.78) : 0.0001;
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setTargetAtTime(musicTarget, now, 0.05);

    const sfxTarget = this.isMuted ? 0.0001 : 0.65;
    this.sfxGain.gain.cancelScheduledValues(now);
    this.sfxGain.gain.setTargetAtTime(sfxTarget, now, 0.04);
  }

  // ---- Tactile 3D Foley Sound Effects ----

  playButtonClick(pressedDown = true) {
    if (this.isMuted || !this._ensureContext()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(pressedDown ? 1350 : 980, now);
    osc.frequency.exponentialRampToValueAtTime(pressedDown ? 260 : 420, now + 0.032);
    env.gain.setValueAtTime(0.24, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.038);
    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  playSwitchFlip(on = true) {
    if (this.isMuted || !this._ensureContext()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(on ? 2200 : 1650, now);
    osc.frequency.exponentialRampToValueAtTime(on ? 680 : 420, now + 0.024);
    env.gain.setValueAtTime(0.16, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  playKnobTick() {
    if (this.isMuted || !this._ensureContext()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(1750, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.015);
    env.gain.setValueAtTime(0.085, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.018);
    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.022);
  }

  playRadioTuneStatic(short = false) {
    if (this.isMuted || !this._ensureContext()) return;
    const dur = short ? 0.09 : 0.22;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * (short ? 0.18 : 0.28) * env;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(1100, this.ctx.currentTime);
    bp.frequency.exponentialRampToValueAtTime(2900, this.ctx.currentTime + dur);
    bp.Q.value = 1.6;
    src.connect(bp);
    bp.connect(this.sfxGain);
    src.start();
  }

  playTapePeelStep(intensity = 0.6) {
    if (this.isMuted || !this._ensureContext()) return;
    const clamped = Math.max(0.15, Math.min(1, intensity));
    const dur = 0.055;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const env = Math.sin(t * Math.PI) * (0.55 + 0.45 * Math.sin(t * 48));
      data[i] = (Math.random() * 2 - 1) * 0.24 * clamped * env;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 2600 + clamped * 1400;
    bp.Q.value = 1.25;
    src.connect(bp);
    bp.connect(this.sfxGain);
    src.start();
  }

  playTapeRip() {
    if (this.isMuted || !this._ensureContext()) return;
    const dur = 0.34;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const t = i / len;
      const env = Math.sin(t * Math.PI) * (0.65 + 0.35 * Math.sin(t * 75));
      data[i] = (Math.random() * 2 - 1) * 0.32 * env;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const hp = this.ctx.createBiquadFilter();
    hp.type = "bandpass";
    hp.frequency.setValueAtTime(2400, this.ctx.currentTime);
    hp.frequency.linearRampToValueAtTime(3800, this.ctx.currentTime + dur);
    hp.Q.value = 0.9;
    src.connect(hp);
    hp.connect(this.sfxGain);
    src.start();
  }

  playCardboardOpen() {
    if (this.isMuted || !this._ensureContext()) return;
    const dur = 0.28;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.pow(1 - i / len, 1.4);
      data[i] = (Math.random() * 2 - 1) * 0.24 * env;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 520;
    src.connect(lp);
    lp.connect(this.sfxGain);
    src.start();
  }

  playDeskThump(heavy = true) {
    if (this.isMuted || !this._ensureContext()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(heavy ? 128 : 165, now);
    osc.frequency.exponentialRampToValueAtTime(heavy ? 44 : 68, now + 0.11);
    env.gain.setValueAtTime(heavy ? 0.34 : 0.22, now);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(env);
    env.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.16);
  }
}
