// Synthesized sound for Moonvault: no audio files, everything is WebAudio
// oscillators and filtered noise. Guard footsteps pan and swell with distance
// so you can hear a patrol coming around a corner; a rising string figure
// tracks the worst detection meter; the alarm is a proper sting.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.tension = null;
  }

  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    // A quiet night pad: two detuned triangles through a slow filter.
    const padGain = this.ctx.createGain(); padGain.gain.value = 0.035;
    const filter = this.ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 520;
    for (const f of [110, 164.8, 220.5]) {
      const o = this.ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f;
      o.connect(filter); o.start();
    }
    filter.connect(padGain); padGain.connect(this.master);
    const lfo = this.ctx.createOscillator(); lfo.frequency.value = 0.07;
    const lfoGain = this.ctx.createGain(); lfoGain.gain.value = 180;
    lfo.connect(lfoGain); lfoGain.connect(filter.frequency); lfo.start();
  }

  tone(freq, dur, { type = 'sine', gain = 0.15, slide = 0, pan = 0, delay = 0 } = {}) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    let node = g;
    if (pan && this.ctx.createStereoPanner) {
      const p = this.ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan));
      g.connect(p); node = p;
    }
    o.connect(g); node.connect(this.master);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }

  noise(dur, { gain = 0.1, freq = 900, pan = 0, delay = 0 } = {}) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, (dur * this.ctx.sampleRate) | 0);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.9;
    const g = this.ctx.createGain(); g.gain.value = gain;
    let node = g;
    if (pan && this.ctx.createStereoPanner) {
      const p = this.ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan));
      g.connect(p); node = p;
    }
    src.connect(f); f.connect(g); node.connect(this.master);
    src.start(t0);
  }

  footstep(pan, loudness) { this.noise(0.07, { gain: 0.05 * loudness, freq: 320, pan }); }
  playerStep(sprinting) { this.noise(0.05, { gain: sprinting ? 0.05 : 0.018, freq: 480 }); }
  pebbleThrow() { this.noise(0.16, { gain: 0.03, freq: 1800 }); }
  smoke() { this.noise(0.7, { gain: 0.11, freq: 900 }); this.noise(0.45, { gain: 0.06, freq: 2400, delay: 0.08 }); }
  closeCall() { this.tone(1568, 0.16, { gain: 0.07 }); this.tone(2093, 0.24, { gain: 0.07, delay: 0.09 }); }
  pebbleLand(pan) { this.tone(2100, 0.09, { gain: 0.06, pan }); this.tone(1500, 0.12, { gain: 0.04, pan, delay: 0.09 }); }
  loot() { this.tone(1320, 0.12, { gain: 0.08 }); this.tone(1980, 0.18, { gain: 0.07, delay: 0.07 }); }
  gem() { [880, 1174, 1568, 2093].forEach((f, i) => this.tone(f, 0.35, { gain: 0.09, delay: i * 0.09 })); }
  suspicious() { this.tone(660, 0.16, { type: 'triangle', gain: 0.1, slide: 220 }); }
  alarm() {
    for (let i = 0; i < 3; i++) {
      this.tone(880, 0.22, { type: 'square', gain: 0.07, delay: i * 0.26 });
      this.tone(659, 0.22, { type: 'square', gain: 0.07, delay: i * 0.26 + 0.13 });
    }
  }
  caught() { this.tone(392, 0.5, { type: 'sawtooth', gain: 0.08, slide: -260 }); this.noise(0.3, { gain: 0.08, freq: 240 }); }
  hackTick() { this.tone(1560, 0.05, { type: 'square', gain: 0.03 }); }
  hacked() { [1046, 1318, 1760].forEach((f, i) => this.tone(f, 0.16, { type: 'square', gain: 0.045, delay: i * 0.07 })); }
  laserTrip() { this.tone(2400, 0.3, { type: 'sawtooth', gain: 0.06, slide: -1600 }); }
  win() { [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.5, { gain: 0.09, delay: i * 0.12 })); }
  click() { this.tone(980, 0.06, { gain: 0.05 }); }

  // Continuous tension voice: pitch and volume follow the detection meter.
  setTension(amount) {
    if (!this.ctx || this.muted) return;
    if (!this.tension) {
      const o = this.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 196;
      const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700;
      const g = this.ctx.createGain(); g.gain.value = 0;
      o.connect(f); f.connect(g); g.connect(this.master); o.start();
      this.tension = { o, g };
    }
    const t = this.ctx.currentTime;
    this.tension.o.frequency.setTargetAtTime(196 + amount * 392, t, 0.08);
    this.tension.g.gain.setTargetAtTime(amount > 0.03 ? 0.012 + amount * 0.05 : 0, t, 0.08);
  }
}
