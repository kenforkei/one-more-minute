class SoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.reverb = null;
    this.musicOn = true;
    this.sfxOn = true;
    this.duck = 1.0;
    this.started = false;
    this.chapter = 0;
    this.loopTimer = null;
    this.ambienceNodes = null;
    this.stepIdx = 0;
    this.phoneTimer = null;
    this.tickTimer = null;

    // semitones from C4
    this.palettes = [
      [[-7, 0, 4, 7, 11], [-3, 0, 4, 7, 12]],
      [[0, 7, 11, 14, 16], [-3, 4, 7, 11, 14]],
      [[-7, 0, 4, 9, 12], [-10, -3, 2, 5, 9]],
      [[-5, 2, 6, 9, 14], [-8, -1, 4, 7, 11]],
      [[-10, -3, 2, 6, 9], [-1, 2, 6, 9, 14]],
      [[-3, 4, 7, 11, 14], [-7, 0, 4, 7, 11]],
      [[-7, 0, 4, 11, 14], [-5, 2, 7, 11, 14]]
    ];
  }

  init() {
    if (this.started) {
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;

    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.85;
    this.master.connect(this.ctx.destination);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = this.musicOn ? 0.42 : 0;

    this.sfxGain = this.ctx.createGain();
    this.sfxGain.gain.value = this.sfxOn ? 0.65 : 0;

    this.reverb = this.createReverb(2.1, 2.6);
    const revGain = this.ctx.createGain();
    revGain.gain.value = 0.36;

    this.musicGain.connect(this.master);
    this.musicGain.connect(this.reverb);
    this.sfxGain.connect(this.master);
    this.sfxGain.connect(this.reverb);
    this.reverb.connect(revGain);
    revGain.connect(this.master);

    this.startAmbience();
    this.started = true;
    this.setChapter(this.chapter);
  }

  createReverb(duration, decay) {
    const rate = this.ctx.sampleRate;
    const len = Math.floor(rate * duration);
    const buf = this.ctx.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
      }
    }
    const conv = this.ctx.createConvolver();
    conv.buffer = buf;
    return conv;
  }

  midiFreq(semisFromC4) {
    return 261.6256 * Math.pow(2, semisFromC4 / 12);
  }

  setMusicOn(on) {
    this.musicOn = on;
    if (this.musicGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.musicGain.gain.cancelScheduledValues(now);
      this.musicGain.gain.setTargetAtTime(on ? 0.42 * this.duck : 0, now, 0.25);
    }
  }

  setSfxOn(on) {
    this.sfxOn = on;
    if (this.sfxGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.sfxGain.gain.cancelScheduledValues(now);
      this.sfxGain.gain.setTargetAtTime(on ? 0.65 : 0, now, 0.15);
    }
  }

  setDuck(factor) {
    this.duck = factor;
    if (this.musicGain && this.ctx && this.musicOn) {
      this.musicGain.gain.setTargetAtTime(0.42 * factor, this.ctx.currentTime, 0.3);
    }
  }

  startAmbience() {
    if (!this.ctx) return;
    const len = this.ctx.sampleRate * 3;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const out = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      out[i] = (b0 + b1 + b2 + white * 0.02) * 0.4;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 650;
    filter.Q.value = 0.7;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.015;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start();

    this.ambienceNodes = { filter, gain };
  }

  setChapter(ch) {
    this.chapter = ch;
    if (!this.started || !this.ctx) return;

    if (this.ambienceNodes) {
      const now = this.ctx.currentTime;
      if (ch === 3) {
        this.ambienceNodes.filter.frequency.setTargetAtTime(360, now, 0.8);
        this.ambienceNodes.gain.gain.setTargetAtTime(0.055, now, 0.8);
      } else if (ch === 1 || ch === 2) {
        this.ambienceNodes.filter.frequency.setTargetAtTime(820, now, 0.8);
        this.ambienceNodes.gain.gain.setTargetAtTime(0.03, now, 0.8);
      } else {
        this.ambienceNodes.filter.frequency.setTargetAtTime(520, now, 0.8);
        this.ambienceNodes.gain.gain.setTargetAtTime(0.012, now, 0.8);
      }
    }

    if (this.loopTimer) clearInterval(this.loopTimer);
    this.stepIdx = 0;

    this.playPhrase(ch);

    const interval = ch === 3 ? 1750 : ch === 4 ? 1280 : 1480;
    this.loopTimer = setInterval(() => {
      if (!this.ctx || this.ctx.state !== "running" || !this.musicOn) return;
      const chords = this.palettes[this.chapter] || this.palettes[0];
      const chord = chords[Math.floor(this.stepIdx / 5) % chords.length];
      const note = chord[this.stepIdx % chord.length];
      const isHarp = this.chapter === 4 && this.stepIdx % 2 === 1;
      const isRoot = this.stepIdx % 5 === 0;
      this.playTone(note, isRoot ? 0.16 : 0.105, isHarp ? 2.6 : 3.2, isHarp ? "harp" : "piano", this.musicGain);
      if (isRoot) {
        this.playTone(chord[0] - 12, 0.085, 3.8, "piano", this.musicGain);
      }
      this.stepIdx++;
    }, interval);
  }

  playPhrase(ch) {
    if (!this.ctx || !this.musicOn) return;
    const phrases = [
      [0, 4, 7, 11],
      [0, 7, 14, 12],
      [4, 7, 14, 16, 12],
      [-5, 2, 7, 9, 4],
      [2, 9, 14, 16, 9],
      [-3, 4, 11, 14, 7],
      [-7, 0, 4, 9, 14, 12]
    ];
    const p = phrases[ch] || phrases[0];
    p.forEach((n, i) => {
      setTimeout(() => {
        if (!this.musicOn) return;
        this.playTone(n, 0.13, 2.3, i % 2 === 1 ? "harp" : "piano", this.musicGain);
      }, i * 320);
    });
  }

  playTone(semis, volume, duration, voice = "piano", dest = null) {
    if (!this.ctx || this.ctx.state !== "running") return;
    const target = dest || this.sfxGain;
    const now = this.ctx.currentTime;
    const freq = this.midiFreq(semis);

    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const filt = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    if (voice === "harp") {
      osc.type = "triangle";
      osc2.type = "sine";
      osc.frequency.value = freq;
      osc2.frequency.value = freq * 2;
      filt.type = "lowpass";
      filt.frequency.setValueAtTime(freq * 4.5, now);
      filt.frequency.exponentialRampToValueAtTime(Math.max(400, freq * 1.4), now + duration);
    } else if (voice === "bell") {
      osc.type = "sine";
      osc2.type = "sine";
      osc.frequency.value = freq;
      osc2.frequency.value = freq * 3.003;
      filt.type = "lowpass";
      filt.frequency.value = 3200;
    } else {
      osc.type = "triangle";
      osc2.type = "sine";
      osc.frequency.value = freq;
      osc2.frequency.value = freq * 1.0015;
      filt.type = "lowpass";
      filt.frequency.setValueAtTime(Math.min(2400, freq * 3.2), now);
      filt.frequency.exponentialRampToValueAtTime(Math.max(260, freq * 1.15), now + duration * 0.9);
    }

    const g2 = this.ctx.createGain();
    g2.gain.value = voice === "bell" ? 0.18 : voice === "harp" ? 0.25 : 0.45;

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(volume, now + (voice === "harp" ? 0.015 : 0.032));
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filt);
    osc2.connect(g2);
    g2.connect(filt);
    filt.connect(g);
    g.connect(target);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + duration + 0.06);
    osc2.stop(now + duration + 0.06);
  }

  playClick() {
    if (!this.started || !this.sfxOn) return;
    this.playTone(14, 0.06, 0.22, "harp", this.sfxGain);
  }

  playSoftTick() {
    if (!this.started || !this.sfxOn || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.03);
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  playGearTurn() {
    if (!this.started || !this.sfxOn) return;
    this.playSoftTick();
    this.playTone(-5, 0.05, 0.18, "piano", this.sfxGain);
  }

  playReward() {
    if (!this.started || !this.sfxOn) return;
    [4, 11, 14, 19].forEach((n, i) => {
      setTimeout(() => this.playTone(n, 0.14, 1.5, "harp", this.sfxGain), i * 115);
    });
  }

  playPhoneRing() {
    if (!this.started || !this.sfxOn) return;
    [16, 12, 16].forEach((n, i) => {
      setTimeout(() => this.playTone(n, 0.08, 0.28, "bell", this.sfxGain), i * 130);
    });
  }

  playCountdownBeat(secLeft) {
    if (!this.started || !this.sfxOn) return;
    const map = [12, 9, 7, 4, 2, 0, 4, 2, 0, -5];
    const n = map[Math.max(0, Math.min(9, 10 - secLeft))];
    this.playTone(n, 0.16, 0.9, "piano", this.sfxGain);
  }

  playMidnightChord() {
    if (!this.started) return;
    [-12, -5, 0, 7, 11, 14].forEach((n, i) => {
      setTimeout(() => this.playTone(n, 0.16, 3.8, i > 2 ? "harp" : "piano", this.musicGain), i * 65);
    });
  }

  playFireworkLaunch() {
    if (!this.started || !this.sfxOn || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(340 + Math.random() * 140, now);
    osc.frequency.exponentialRampToValueAtTime(1120 + Math.random() * 320, now + 0.65);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.032, now + 0.15);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.68);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.72);
  }

  playFireworkBurst() {
    if (!this.started || !this.sfxOn || !this.ctx) return;
    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.65);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filt = this.ctx.createBiquadFilter();
    filt.type = "bandpass";
    filt.frequency.setValueAtTime(1100 + Math.random() * 600, now);
    filt.Q.value = 0.85;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);

    src.connect(filt);
    filt.connect(g);
    g.connect(this.sfxGain);
    src.start(now);

    for (let i = 0; i < 4; i++) {
      setTimeout(() => {
        const pitch = 18 + Math.floor(Math.random() * 14);
        this.playTone(pitch, 0.025, 0.25, "harp", this.sfxGain);
      }, 90 + i * 95 + Math.random() * 60);
    }
  }

  playVinylChord(notes) {
    if (!this.started) return;
    notes.forEach((n, i) => {
      setTimeout(() => this.playTone(n, 0.13, 1.4, "harp", this.sfxGain), i * 110);
    });
  }
}

window.sound = new SoundEngine();
