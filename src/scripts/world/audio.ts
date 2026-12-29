/**
 * A tiny lo-fi generator: soft electric-piano chords, a lazy beat and vinyl crackle, all synthesised
 * with WebAudio. No audio files to download and nothing to license.
 */
const CHORDS = [[50, 57, 60, 65, 69], [43, 53, 59, 62, 69], [48, 55, 59, 64, 71], [45, 55, 60, 64, 67]];
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);

export class Lofi {
  private ctx?: AudioContext;
  private master?: GainNode;
  private noise?: AudioBuffer;
  private timer = 0;
  private step = 0;
  private next = 0;
  playing = false;

  async toggle(on = !this.playing) {
    if (on === this.playing) return this.playing;
    this.playing = on;
    const ctx = (this.ctx ??= this.create());
    clearInterval(this.timer);
    this.master!.gain.cancelScheduledValues(ctx.currentTime);
    this.master!.gain.setTargetAtTime(on ? 0.5 : 0, ctx.currentTime, on ? 0.6 : 0.15);
    if (on) {
      await ctx.resume();
      this.next = ctx.currentTime + 0.1;
      this.timer = window.setInterval(() => this.schedule(), 120);
    } else setTimeout(() => !this.playing && ctx.suspend(), 900);
    return this.playing;
  }

  purr() {
    const ctx = this.ctx;
    if (!ctx || !this.playing) return; // never make noise unless the visitor asked for sound
    const o = ctx.createOscillator(), a = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
    o.type = "sawtooth"; o.frequency.value = 52; l.frequency.value = 23; lg.gain.value = 0.05; a.gain.value = 0;
    l.connect(lg).connect(a.gain);
    const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 260;
    o.connect(f).connect(a).connect(ctx.destination); o.start(); l.start(); o.stop(ctx.currentTime + 1.4); l.stop(ctx.currentTime + 1.4);
  }

  private create() {
    const ctx = new AudioContext();
    this.master = ctx.createGain(); this.master.gain.value = 0;
    const warm = ctx.createBiquadFilter(); warm.type = "lowpass"; warm.frequency.value = 2600;
    this.master.connect(warm).connect(ctx.destination);
    const n = (this.noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate)), d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const crackle = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), c = crackle.getChannelData(0);
    for (let i = 0; i < c.length; i++) c[i] = (Math.random() > 0.9996 ? (Math.random() * 2 - 1) * 0.5 : 0) + (Math.random() * 2 - 1) * 0.004;
    const s = ctx.createBufferSource(); s.buffer = crackle; s.loop = true;
    const g = ctx.createGain(); g.gain.value = 0.35; s.connect(g).connect(this.master); s.start();
    return ctx;
  }

  private env(t: number, peak: number, decay: number) {
    const g = this.ctx!.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
    g.connect(this.master!); return g;
  }
  private tone(f: number, t: number, peak: number, decay: number, type: OscillatorType = "sine") {
    const o = this.ctx!.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = Math.random() * 8 - 4;
    o.connect(this.env(t, peak, decay)); o.start(t); o.stop(t + decay + 0.05); return o;
  }
  private hiss(t: number, peak: number, decay: number, freq: number) {
    const s = this.ctx!.createBufferSource(), f = this.ctx!.createBiquadFilter(); s.buffer = this.noise!; f.type = "highpass"; f.frequency.value = freq;
    s.connect(f).connect(this.env(t, peak, decay)); s.start(t, Math.random() * 3); s.stop(t + decay + 0.05);
  }

  private schedule() {
    const ctx = this.ctx!, beat = 60 / 74 / 2;
    while (this.next < ctx.currentTime + 0.4) {
      const s = this.step % 32, chord = CHORDS[Math.floor(s / 8)], t = this.next + (s % 2 ? beat * 0.16 : 0);
      if (s % 8 === 0) chord.forEach((m, i) => { this.tone(hz(m), t + i * 0.018, 0.11, 3.2); this.tone(hz(m) * 2, t + i * 0.018, 0.018, 1.2, "triangle"); });
      if (s % 8 === 5) chord.slice(2).forEach((m) => this.tone(hz(m), t, 0.05, 1.2));
      if (Math.random() < 0.22) this.tone(hz(chord[1 + Math.floor(Math.random() * 4)] + 12), t, 0.05, 1.1);
      if (s % 8 === 0 || s % 8 === 5) this.tone(110, t, 0.42, 0.22).frequency.exponentialRampToValueAtTime(42, t + 0.12);
      if (s % 8 === 4) this.hiss(t, 0.09, 0.16, 1500);
      this.hiss(t, s % 2 ? 0.012 : 0.022, 0.05, 6500);
      this.next += beat; this.step++;
    }
  }
}
