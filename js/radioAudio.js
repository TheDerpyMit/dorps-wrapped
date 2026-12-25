/**
 * Multi-Station Real MP3 Desk Radio + Realistic Mechanical Foley Engine (Web Audio API)
 * --------------------------------------------------------------------------------------
 * - 8 real audio stations switchable via the physical 3D Tuning flywheel or Tune keycap
 * - Live Web Audio EQ & dynamics wired directly to the 3D radio controls:
 *     VOLUME dial -> musicGain (0..1)
 *     TONE dial   -> low-pass radioFilter (850..12000 Hz)
 *     BASS switch -> low-shelf bassFilter (+7.5 dB at 135 Hz)
 * - Real-time AnalyserNode drives the physical 3D Analog VU meter needle to the actual music
 * - Multi-transient shaped-noise mechanical Foley SFX for switches, dials, keys, tape, & desk
 */

export const RADIO_STATIONS = [
  {
    id: "its-not-enough",
    freq: "89.2 FM",
    name: "IT'S NOT ENOUGH",
    src: "./assets/audio/its-not-enough.mp3",
    needleNorm: 0.1,
    bpmMs: 620,
  },
  {
    id: "calm",
    freq: "91.8 FM",
    name: "CALM",
    src: "./assets/audio/calm.mp3",
    needleNorm: 0.22,
    bpmMs: 620,
  },
  {
    id: "love-story",
    freq: "94.4 FM",
    name: "LOVE STORY",
    src: "./assets/audio/1.ogg",
    needleNorm: 0.34,
    bpmMs: 620,
  },
  {
    id: "september",
    freq: "96.8 FM",
    name: "SEPTEMBER",
    src: "./assets/audio/2.ogg",
    needleNorm: 0.46,
    bpmMs: 620,
  },
  {
    id: "let-down",
    freq: "99.4 FM",
    name: "LET DOWN",
    src: "./assets/audio/3.ogg",
    needleNorm: 0.58,
    bpmMs: 620,
  },
  {
    id: "about-you",
    freq: "101.8 FM",
    name: "ABOUT YOU",
    src: "./assets/audio/4.ogg",
    needleNorm: 0.7,
    bpmMs: 620,
  },
  {
    id: "sakura",
    freq: "104.2 FM",
    name: "SAKURA",
    src: "./assets/audio/5.ogg",
    needleNorm: 0.82,
    bpmMs: 620,
  },
  {
    id: "cipher",
    freq: "106.8 FM",
    name: "CIPHER",
    src: "./assets/audio/6.ogg",
    needleNorm: 0.94,
    bpmMs: 620,
  },
];

export class DorpsRadioAudio {
  constructor() {
    this.ctx = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.radioFilter = null;
    this.bassFilter = null;
    this.analyser = null;
    this._vuData = null;

    this.isPlaying = false;
    this.isMuted = false;
    this.volume = 0.72;      // 0..1 physical Volume dial
    this.tone = 0.82;        // 0..1 physical Tone dial (850..14000 Hz, crisp default for real MP3s)
    this.bassBoost = false;  // physical Bass Boost toggle switch
    this.stationIndex = 0;

    // One HTMLAudioElement per station for seamless instant switching & zero CORS issues on GitHub Pages
    this.tracks = RADIO_STATIONS.map((st) => {
      const audio = new Audio(st.src);
      audio.loop = true;
      audio.preload = "metadata";
      audio.crossOrigin = "anonymous";
      return audio;
    });
    this._mediaConnected = false;
  }

  get currentStation() {
    return RADIO_STATIONS[this.stationIndex];
  }

  get currentTrack() {
    return this.tracks[this.stationIndex];
  }

  get toneHz() {
    return Math.round(850 * Math.pow(14000 / 850, this.tone));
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
      this.radioFilter.Q.value = 0.65;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.72;
      this._vuData = new Uint8Array(this.analyser.frequencyBinCount);

      this.radioFilter.connect(this.bassFilter);
      this.bassFilter.connect(this.analyser);
      this.analyser.connect(this.musicGain);
      this.musicGain.connect(this.ctx.destination);
      this.sfxGain.connect(this.ctx.destination);
    }

    if (!this._mediaConnected) {
      this._mediaConnected = true;
      this.tracks.forEach((audio) => {
        try {
          const src = this.ctx.createMediaElementSource(audio);
          src.connect(this.radioFilter);
        } catch {
          // If browser blocks duplicate source attachment, fail gracefully
        }
      });
    }

    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  _pauseAllTracks(resetTime = false) {
    this.tracks.forEach((audio) => {
      try {
        audio.pause();
        if (resetTime) audio.currentTime = 0;
      } catch {
        // Ignore media state errors
      }
    });
  }

  _playActiveTrack() {
    const track = this.currentTrack;
    if (!track) return;
    const p = track.play();
    if (p && typeof p.catch === "function") {
      p.catch(() => {});
    }
  }

  getVuLevel() {
    if (!this.isPlaying || this.isMuted || this.volume <= 0.02 || !this.analyser || !this._vuData) {
      return 0;
    }
    this.analyser.getByteTimeDomainData(this._vuData);
    let sumSq = 0;
    for (let i = 0; i < this._vuData.length; i++) {
      const v = (this._vuData[i] - 128) / 128;
      sumSq += v * v;
    }
    const rms = Math.sqrt(sumSq / this._vuData.length);
    const boosted = rms * (this.bassBoost ? 3.9 : 3.2) * (0.4 + this.volume * 0.75);
    return Math.min(1, Math.max(0, boosted));
  }

  play() {
    if (!this._ensureContext()) return;
    if (this.isPlaying) return;
    this.isPlaying = true;
    this._pauseAllTracks(false);
    this._applyTone();
    this._applyGain();
    this._playActiveTrack();
  }

  pause() {
    this.isPlaying = false;
    this._pauseAllTracks(false);
    this._applyGain();
  }

  stop() {
    this.isPlaying = false;
    this._pauseAllTracks(true);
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

  setStation(index, playStatic = true) {
    const wrapped = ((index % RADIO_STATIONS.length) + RADIO_STATIONS.length) % RADIO_STATIONS.length;
    if (wrapped === this.stationIndex && !playStatic) return this.currentStation;
    const wasPlaying = this.isPlaying;
    this._pauseAllTracks(false);
    this.stationIndex = wrapped;
    if (playStatic) this.playRadioTuneStatic();
    if (wasPlaying) {
      this._ensureContext();
      this._applyTone();
      this._applyGain();
      this._playActiveTrack();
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
    const musicTarget = this.isPlaying && !this.isMuted ? Math.max(0.0001, this.volume * 0.92) : 0.0001;
    this.musicGain.gain.cancelScheduledValues(now);
    this.musicGain.gain.setTargetAtTime(musicTarget, now, 0.05);

    const sfxTarget = this.isMuted ? 0.0001 : 0.65;
    this.sfxGain.gain.cancelScheduledValues(now);
    this.sfxGain.gain.setTargetAtTime(sfxTarget, now, 0.04);
  }

  // ---- Realistic Mechanical & Acoustic Foley Engine (No Synth Pop/Beep Oscillators!) ----

  _getNoiseBuffer() {
    if (this._noiseBuf && this._noiseBuf.sampleRate === this.ctx.sampleRate) {
      return this._noiseBuf;
    }
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this._noiseBuf = buf;
    return buf;
  }

  _triggerFilteredNoise({
    delay = 0,
    duration = 0.02,
    filterType = "bandpass",
    freq = 2400,
    freqEnd = null,
    q = 1.4,
    gain = 0.25,
    attack = 0.001,
  }) {
    const start = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this._getNoiseBuffer();
    const offset = Math.random() * Math.max(0.1, this._noiseBuf.duration - duration - 0.05);

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, start);
    if (freqEnd !== null) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), start + duration);
    }
    filter.Q.value = q;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(gain, start + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    src.connect(filter);
    filter.connect(env);
    env.connect(this.sfxGain);
    src.start(start, offset, duration + 0.02);
  }

  /** Chunky vintage cassette-deck push keycap (plastic contact + mechanical latch clunk) */
  playButtonClick(pressedDown = true) {
    if (this.isMuted || !this._ensureContext()) return;
    this._triggerFilteredNoise({
      delay: 0,
      duration: 0.016,
      filterType: "bandpass",
      freq: pressedDown ? 1950 : 1450,
      q: 1.6,
      gain: 0.34,
      attack: 0.0008,
    });
    this._triggerFilteredNoise({
      delay: 0.002,
      duration: 0.032,
      filterType: "lowpass",
      freq: 260,
      q: 0.8,
      gain: 0.42,
      attack: 0.0015,
    });
    this._triggerFilteredNoise({
      delay: 0.015,
      duration: 0.014,
      filterType: "bandpass",
      freq: pressedDown ? 3200 : 2300,
      q: 2.2,
      gain: pressedDown ? 0.28 : 0.18,
      attack: 0.0006,
    });
  }

  /** Crisp spring-loaded metal bat-handle toggle switch (pre-click + sharp metallic snap) */
  playSwitchFlip(on = true) {
    if (this.isMuted || !this._ensureContext()) return;
    this._triggerFilteredNoise({
      delay: 0,
      duration: 0.007,
      filterType: "highpass",
      freq: 4200,
      q: 1.0,
      gain: 0.14,
      attack: 0.0005,
    });
    this._triggerFilteredNoise({
      delay: 0.009,
      duration: 0.013,
      filterType: "bandpass",
      freq: on ? 3850 : 3100,
      q: 2.8,
      gain: 0.45,
      attack: 0.0005,
    });
    this._triggerFilteredNoise({
      delay: 0.009,
      duration: 0.018,
      filterType: "highpass",
      freq: 6400,
      q: 0.9,
      gain: 0.24,
      attack: 0.0004,
    });
    this._triggerFilteredNoise({
      delay: 0.01,
      duration: 0.024,
      filterType: "lowpass",
      freq: 340,
      q: 0.9,
      gain: 0.34,
      attack: 0.001,
    });
  }

  /** Weighted knurled aluminum rotary dial (dry tactile micro-detent + greased pot brush) */
  playKnobTick() {
    if (this.isMuted || !this._ensureContext()) return;
    const jitter = 0.92 + Math.random() * 0.16;
    this._triggerFilteredNoise({
      delay: 0,
      duration: 0.009,
      filterType: "bandpass",
      freq: 2550 * jitter,
      q: 2.6,
      gain: 0.22,
      attack: 0.0005,
    });
    this._triggerFilteredNoise({
      delay: 0.002,
      duration: 0.024,
      filterType: "bandpass",
      freq: 920 * jitter,
      q: 1.1,
      gain: 0.075,
      attack: 0.003,
    });
  }

  /** Analog FM inter-station static burst while scrubbing the tuning flywheel */
  playRadioTuneStatic(short = false) {
    if (this.isMuted || !this._ensureContext()) return;
    const dur = short ? 0.085 : 0.22;
    this._triggerFilteredNoise({
      delay: 0,
      duration: dur,
      filterType: "bandpass",
      freq: short ? 1850 : 1250,
      freqEnd: short ? 2750 : 3200,
      q: 1.4,
      gain: short ? 0.16 : 0.24,
      attack: 0.012,
    });
  }

  /** Real-time sticky BOPP packing tape micro-tear crackle proportional to manual pull speed */
  playTapePeelStep(intensity = 0.6) {
    if (this.isMuted || !this._ensureContext()) return;
    const clamped = Math.max(0.18, Math.min(1, intensity));
    const jitter = 0.88 + Math.random() * 0.28;
    this._triggerFilteredNoise({
      delay: 0,
      duration: 0.048,
      filterType: "bandpass",
      freq: (3100 + clamped * 1500) * jitter,
      freqEnd: (4400 + clamped * 1200) * jitter,
      q: 1.5,
      gain: 0.2 * clamped,
      attack: 0.004,
    });
    this._triggerFilteredNoise({
      delay: 0.006,
      duration: 0.036,
      filterType: "bandpass",
      freq: 1450 * jitter,
      q: 1.1,
      gain: 0.1 * clamped,
      attack: 0.005,
    });
  }

  /** Final crisp snap as the last bit of packing tape clears the box edge */
  playTapeRip() {
    if (this.isMuted || !this._ensureContext()) return;
    this._triggerFilteredNoise({
      delay: 0,
      duration: 0.18,
      filterType: "bandpass",
      freq: 2900,
      freqEnd: 5200,
      q: 1.1,
      gain: 0.26,
      attack: 0.008,
    });
    this._triggerFilteredNoise({
      delay: 0.06,
      duration: 0.08,
      filterType: "highpass",
      freq: 4600,
      q: 0.8,
      gain: 0.16,
      attack: 0.004,
    });
  }

  /** Dry corrugated kraft cardboard flaps rubbing & folding open */
  playCardboardOpen() {
    if (this.isMuted || !this._ensureContext()) return;
    this._triggerFilteredNoise({
      delay: 0,
      duration: 0.24,
      filterType: "bandpass",
      freq: 520,
      freqEnd: 340,
      q: 0.9,
      gain: 0.28,
      attack: 0.02,
    });
    this._triggerFilteredNoise({
      delay: 0.03,
      duration: 0.18,
      filterType: "bandpass",
      freq: 1350,
      freqEnd: 920,
      q: 1.2,
      gain: 0.14,
      attack: 0.025,
    });
  }

  /** Solid damped thud of wooden radio cabinet or thick magazine landing flat on cutting mat */
  playDeskThump(heavy = true) {
    if (this.isMuted || !this._ensureContext()) return;
    this._triggerFilteredNoise({
      delay: 0,
      duration: heavy ? 0.095 : 0.068,
      filterType: "lowpass",
      freq: heavy ? 175 : 240,
      freqEnd: heavy ? 72 : 110,
      q: 0.9,
      gain: heavy ? 0.58 : 0.36,
      attack: 0.002,
    });
    this._triggerFilteredNoise({
      delay: 0,
      duration: heavy ? 0.024 : 0.032,
      filterType: "bandpass",
      freq: heavy ? 680 : 1150,
      q: 1.1,
      gain: heavy ? 0.24 : 0.22,
      attack: 0.001,
    });
  }

  /** Heavy parcel crash thud onto cutting mat (used by box throw landing) */
  playDeskThud(strength = 0.7) {
    if (this.isMuted || !this._ensureContext()) return;
    const s = Math.max(0.25, Math.min(1.2, strength));
    const ctx = this.ctx;
    const t = ctx.currentTime;

    // Sub-bass punch
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(118, t);
    osc.frequency.exponentialRampToValueAtTime(36, t + 0.14);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.45 * s, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.19);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.21);

    // Corrugated cardboard body thump
    this._triggerFilteredNoise({
      delay: 0,
      duration: 0.14,
      filterType: "lowpass",
      freq: 220,
      freqEnd: 78,
      q: 0.85,
      gain: 0.52 * s,
      attack: 0.002,
    });
  }

  /** Warm two-tone doorbell chime + two muted wooden courier knocks */
  playDoorbell() {
    if (this.isMuted || !this._ensureContext()) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const notes = [
      { f: 659.25, start: 0.02, dur: 0.42 }, // E5
      { f: 523.25, start: 0.28, dur: 0.68 }, // C5
    ];
    for (const n of notes) {
      const osc = ctx.createOscillator();
      const harm = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      harm.type = "triangle";
      osc.frequency.setValueAtTime(n.f, t + n.start);
      harm.frequency.setValueAtTime(n.f * 2, t + n.start);
      const hg = ctx.createGain();
      hg.gain.setValueAtTime(0.16, t + n.start);
      g.gain.setValueAtTime(0.0001, t + n.start);
      g.gain.linearRampToValueAtTime(0.2, t + n.start + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0008, t + n.start + n.dur);
      osc.connect(g);
      harm.connect(hg);
      hg.connect(g);
      g.connect(this.masterGain);
      osc.start(t + n.start);
      harm.start(t + n.start);
      osc.stop(t + n.start + n.dur + 0.02);
      harm.stop(t + n.start + n.dur + 0.02);
    }
    // Two soft wooden knocks after chime
    for (const knockDelay of [0.78, 0.96]) {
      this._triggerFilteredNoise({
        delay: knockDelay,
        duration: 0.045,
        filterType: "bandpass",
        freq: 380,
        freqEnd: 220,
        q: 2.2,
        gain: 0.34,
        attack: 0.002,
      });
    }
  }

  /** Punchy rubber ink-stamp slam ("DELIVERED") */
  playStampThump() {
    if (this.isMuted || !this._ensureContext()) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(165, t);
    osc.frequency.exponentialRampToValueAtTime(52, t + 0.085);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.42, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.13);

    this._triggerFilteredNoise({
      delay: 0,
      duration: 0.055,
      filterType: "bandpass",
      freq: 920,
      freqEnd: 420,
      q: 1.0,
      gain: 0.35,
      attack: 0.002,
    });
  }

  /** Retractable utility knife click + crisp BOPP tape blade slice */
  playBladeSlice(intensity = 0.75) {
    if (this.isMuted || !this._ensureContext()) return;
    const s = Math.max(0.25, Math.min(1, intensity));
    // Metallic blade hiss
    this._triggerFilteredNoise({
      delay: 0,
      duration: 0.06,
      filterType: "highpass",
      freq: 4200,
      freqEnd: 6800,
      q: 1.2,
      gain: 0.22 * s,
      attack: 0.003,
    });
    // Crisp tape split
    this._triggerFilteredNoise({
      delay: 0.008,
      duration: 0.05,
      filterType: "bandpass",
      freq: 2600,
      freqEnd: 3900,
      q: 1.8,
      gain: 0.18 * s,
      attack: 0.003,
    });
  }

  /** Mechanical brass desk-lamp toggle click */
  playLampSwitch(isNight = true) {
    if (this.isMuted || !this._ensureContext()) return;
    this._triggerFilteredNoise({
      delay: 0,
      duration: 0.018,
      filterType: "bandpass",
      freq: isNight ? 2400 : 3100,
      q: 3.2,
      gain: 0.34,
      attack: 0.001,
    });
    this._triggerFilteredNoise({
      delay: 0.022,
      duration: 0.014,
      filterType: "bandpass",
      freq: isNight ? 1600 : 2100,
      q: 2.6,
      gain: 0.22,
      attack: 0.001,
    });
  }

  /** Soft aged-paper unfold & crinkle sweep when pulling out the hidden personal note */
  playPaperUnfold() {
    if (this.isMuted || !this._ensureContext()) return;
    this._triggerFilteredNoise({
      delay: 0,
      duration: 0.22,
      filterType: "bandpass",
      freq: 1400,
      freqEnd: 2900,
      q: 0.9,
      gain: 0.2,
      attack: 0.025,
    });
    this._triggerFilteredNoise({
      delay: 0.12,
      duration: 0.16,
      filterType: "highpass",
      freq: 2600,
      freqEnd: 1800,
      q: 0.7,
      gain: 0.14,
      attack: 0.015,
    });
  }
}
