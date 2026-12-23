/**
 * Cozy Lo-Fi Radio Synth (Web Audio API — zero external assets needed)
 * --------------------------------------------------------------------
 * Plays a warm nostalgic Rhodes-style chord progression with subtle vinyl warmth
 * when the user presses Play on the 3D radio. Supports smooth mute/unmute.
 */

export class DorpsRadioAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.isPlaying = false;
    this.isMuted = false;
    this.stepTimer = null;
    this.noiseNode = null;
    this.step = 0;

    // Warm nostalgic 4-bar lo-fi jazz chord progression (Cmaj7 -> Am7 -> Dm9 -> G13)
    this.chords = [
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 261.63, 329.63, 392.0],  // Am7
      [293.66, 349.23, 440.0, 523.25], // Dm7
      [246.94, 329.63, 392.0, 440.0],  // G13-ish voicing
    ];
    this.bassNotes = [130.81, 110.0, 146.83, 98.0];
    this.melodyNotes = [523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 493.88, 523.25];
  }

  _ensureContext() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioCtx();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.0001;

    // Warm low-pass filter so everything sounds like a cozy vintage desk radio
    this.radioFilter = this.ctx.createBiquadFilter();
    this.radioFilter.type = "lowpass";
    this.radioFilter.frequency.value = 2100;
    this.radioFilter.Q.value = 0.7;

    this.radioFilter.connect(this.masterGain);
    this.masterGain.connect(this.ctx.destination);
  }

  _startVinylCrackle() {
    if (!this.ctx || this.noiseNode) return;
    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      // Soft warm tape hiss + occasional gentle vinyl pop
      const pop = Math.random() < 0.00055 ? (Math.random() - 0.5) * 0.45 : 0;
      data[i] = (Math.random() * 2 - 1) * 0.012 + pop;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const hp = this.ctx.createBiquadFilter();
    hp.type = "bandpass";
    hp.frequency.value = 1400;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.14;

    src.connect(hp);
    hp.connect(gain);
    gain.connect(this.masterGain);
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
    env.connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + 0.24);
  }

  _tick() {
    if (!this.isPlaying || !this.ctx) return;
    const now = this.ctx.currentTime;
    const barIdx = Math.floor(this.step / 4) % this.chords.length;
    const beatInBar = this.step % 4;

    if (beatInBar === 0) {
      // Strum warm lo-fi Rhodes chord
      this.chords[barIdx].forEach((freq, i) => {
        this._playTone(freq, now + i * 0.032, 2.35, 0.065, "triangle");
      });
      this._playTone(this.bassNotes[barIdx], now, 2.2, 0.095, "sine");
      this._playSoftKick(now);
    } else if (beatInBar === 2) {
      this._playSoftKick(now);
    }

    // Gentle sparse melody sparkle on off-beats
    if (beatInBar === 1 || beatInBar === 3) {
      const note = this.melodyNotes[this.step % this.melodyNotes.length];
      if (Math.random() > 0.25) {
        this._playTone(note, now, 0.85, 0.038, "sine");
      }
    }

    this.step++;
  }

  play() {
    this._ensureContext();
    if (this.ctx.state === "suspended") {
      this.ctx.resume();
    }
    if (this.isPlaying) return;

    this.isPlaying = true;
    this._startVinylCrackle();
    this._applyGain();
    this._tick();
    this.stepTimer = window.setInterval(() => this._tick(), 620); // ~96 BPM cozy groove
  }

  pause() {
    this.isPlaying = false;
    if (this.stepTimer) {
      window.clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
    this._applyGain();
  }

  togglePlay() {
    if (this.isPlaying) {
      this.pause();
    } else {
      this.play();
    }
    return this.isPlaying;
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
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const target = this.isPlaying && !this.isMuted ? 0.55 : 0.0001;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(target, now, 0.06);
  }
}
