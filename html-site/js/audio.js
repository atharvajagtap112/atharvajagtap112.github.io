// Synthesized city ambience: low-passed brown noise for the sea (gently
// swelling) plus a deeper hum for the distant city. Off until toggled.

export const AmbientAudio = {
  ctx: null,
  master: null,
  enabled: false,
  toggle() {
    this.enabled = !this.enabled;
    try { this.enabled ? this.start() : this.fadeOut(); } catch { this.enabled = false; }
    return this.enabled;
  },
  start() {
    const ctx = this.ctx || (this.ctx = new (window.AudioContext || window.webkitAudioContext)());
    ctx.resume();
    if (this.master) { this.master.gain.setTargetAtTime(1, ctx.currentTime, 0.8); return; }
    const master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    master.gain.setTargetAtTime(1, ctx.currentTime, 0.8);
    this.master = master;
    const rate = ctx.sampleRate | 0;
    const buf = ctx.createBuffer(1, rate * 2, rate);
    const data = buf.getChannelData(0);
    let brown = 0;
    for (let i = 0; i < data.length; i++) {
      brown = Math.max(-1, Math.min(1, brown + (Math.random() * 2 - 1) * 0.02));
      data[i] = brown;
    }
    const layer = (cutoff, gain) => {
      const src = ctx.createBufferSource();
      src.buffer = buf; src.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = cutoff;
      const g = ctx.createGain(); g.gain.value = gain;
      src.connect(f); f.connect(g); g.connect(master);
      src.start(0);
      return g;
    };
    const sea = layer(420, 0.12);
    layer(110, 0.05);
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lg = ctx.createGain(); lg.gain.value = 0.07;
    lfo.connect(lg); lg.connect(sea.gain);
    lfo.start(0);
  },
  fadeOut() {
    if (!this.ctx || !this.master) return;
    this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.5);
  },
};
