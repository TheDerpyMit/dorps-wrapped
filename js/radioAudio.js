/**
 * Cozy Multi-Station Lo-Fi Radio Synth + Procedural 3D Foley Audio (Web Audio API)
 * --------------------------------------------------------------------------------
 * Zero external audio files needed.
 * - 3 distinct cozy stations switchable via the physical 3D Tune/Next button on the radio
 * - Tactile Foley SFX: packing-tape rip, cardboard flaps, wooden/paper desk thump,
 *   mechanical radio push-button clack, and brief FM tuning static burst.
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
    this.isPlaying = false;
    this.isMuted = false;
    this.stationIndex = 0;
    this.stepTimer = null;
    this.noiseNode = null;
    this.step = 0;
  }

  get currentStation() {
    return RADIO_STATIONS[this.stationIndex];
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

      this.radioFilter = this.ctx.createBiquadFilter();
      this.radioFilter.type = "lowpass";
      this.radioFilter.frequency.value = this.currentStation.cutoff;
      this.radioFilter.Q.value = 0.7;

      this.radioFilter.connect(this.musicGain);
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

    env.gain.setValueAtTime(0.18, startTime);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.22);

    osc.connect(env);
    env.connect(this.musicGain);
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
        this._playTone(freq, now + i * 0.032, 2.3, 0.065, st.wave);
      });
      this._playTone(st.bass[barIdx], now, 2.15, 0.095, "sine");
      this._playSoftKick(now);
    } else if (beatInBar === 2) {
      this._playSoftKick(now);
    }

    if (beatInBar === 1 || beatInBar === 3) {
      const note = st.melody[this.step % st.melody.length];
      if (Math.random() > 0.25) {
        this._playTone(note, now, 0.85, 0.038, "sine");
      }
    }

    this.step++;
  }

  _restartTimer() {
    if (this.stepTimer) {
      window.clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
    if (!this.isPlaying) return;
    if (this.radioFilter && this.ctx) {
      this.radioFilter.frequency.setTargetAtTime(this.currentStation.cutoff, this.ctx.currentTime, 0.08);
    }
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

  nextStation() {
    this.stationIndex = (this.stationIndex + 1) % RADIO_STATIONS.length;
    this.step = 0;
    this.playRadioTuneStatic();
    if (this.isPlaying) {
      this._restartTimer();
    }
    return this.currentStation;
  }

  setMuted(muted) {
    this.isMuted = Boolean(muted);
    this._applyGain();
    return this.isMuted;
  }

  toggleMute() {
    return this.setMuted(!this.isMuted);
  }

  _applyGain() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const musicTarget = this.isPlaying && !this.isMuted ? 0.56 : 0.0001;
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setTargetAtTime(musicTarget, now, 0.06);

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

  playRadioTuneStatic() {
    if (this.isMuted || !this._ensureContext()) return;
    const dur = 0.22;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * 0.28 * env;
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
