/*! © 2026 David Kao｜CC BY-NC-ND 4.0｜https://creativecommons.org/licenses/by-nc-nd/4.0/deed.zh-hant */
/** audio.js — Tone.js 即時合成：海浪、夜間蟲鳴、車流、施工機具、雨聲與介面回饋音 */
import { clamp } from './util.js';
export class Ambience {
  constructor() { this.ready = false; this.on = true; this.vol = 0.7; this.duck = 1; this.acc = 0; this.tm = 1; }
  load() { return (this._p ??= window.Tone ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = './vendor/Tone.js'; s.onload = ok; s.onerror = no; document.head.append(s); })); }
  async start() {
    if (this.ready || this.busy) return; this.busy = true;
    try {
      await this.load(); const T = (this.T = window.Tone); await T.start(); const M = (this.master = new T.Gain(0).toDestination()), rev = new T.Reverb({ decay: 3, wet: 0.3 }).connect(M);
      const layer = (type, f, kind, Q = 0.7) => { const g = new T.Gain(0).connect(M), fl = new T.Filter({ frequency: f, type: kind, Q }).connect(g); new T.Noise(type).connect(fl).start(); return { g, fl }; };
      // 海浪：兩層噪音，以不同週期的 LFO 起伏
      this.wave = [[0.11, 'brown', 700], [0.077, 'pink', 1300]].map(([hz, n, f]) => { const g = new T.Gain(0).connect(M), a = new T.Gain(0.5).connect(g), fl = new T.Filter(f, 'lowpass').connect(a); new T.Noise(n).connect(fl).start(); new T.LFO(hz, 0.15, 1).connect(a.gain).start(); new T.LFO(hz, f * 0.45, f * 1.7).connect(fl.frequency).start(); return g; });
      this.wind = layer('pink', 400, 'bandpass', 0.8); this.rain = layer('white', 4800, 'highpass', 0.4); this.car = layer('brown', 260, 'lowpass', 0.8); this.dig = layer('brown', 130, 'lowpass', 1.4); new T.LFO(11, 0.3, 1).connect((this.digAm = new T.Gain(1)).gain).start(); this.dig.g.disconnect(); this.dig.g.connect(this.digAm); this.digAm.connect(M);
      // 蟲鳴：高頻正弦以快速顫音開關
      this.bug = [[4300, 17, 0.7], [5150, 23, 0.45], [3650, 13, 0.55]].map(([f, r, w], i) => { const g = new T.Gain(0).connect(new T.Panner(i * 0.8 - 0.8).connect(M)), slow = new T.Gain(0).connect(g), am = new T.Gain(0).connect(slow); new T.Oscillator(f, 'sine').connect(am).start(); new T.LFO({ frequency: r, min: 0, max: 1, type: 'square' }).connect(am.gain).start(); new T.LFO({ frequency: 0.21 + i * 0.13, min: 0, max: w }).connect(slow.gain).start(); return g; });
      this.bell = new T.PolySynth(T.Synth, { oscillator: { type: 'triangle' }, envelope: { attack: 0.005, decay: 0.3, sustain: 0, release: 0.4 } }).connect(new T.Gain(0.16).connect(rev)); this.pad = new T.PolySynth(T.Synth, { oscillator: { type: 'sine' }, envelope: { attack: 2.4, decay: 1, sustain: 0.6, release: 4.5 } }).connect(new T.Gain(0.05).connect(rev)); this.ready = true; this.apply();
    } catch (e) { console.warn('環境音無法啟動', e); } finally { this.busy = false; }
  }
  apply() { if (this.ready) this.master.gain.rampTo(this.on ? this.vol * this.duck : 0, 0.4); }
  setDuck(v) { if (v !== this.duck) { this.duck = v; this.apply(); } }
  notes(list, gap = 0.08, len = 0.14, v = 0.6) { if (!this.ready || !this.on) return; const t = this.T.now() + 0.01; list.forEach((n, i) => this.bell.triggerAttackRelease(n, len, t + i * gap, v)); }
  tap() { this.notes(['E5'], 0, 0.06, 0.35); }
  good() { this.notes(['C5', 'E5', 'G5', 'C6']); }
  bad() { this.notes(['A3', 'F3'], 0.13, 0.2); }
  release() { const t = performance.now(); if (t - (this._r ?? 0) < 900) return; this._r = t; this.notes(['G5', 'B5', 'D6', 'G6'], 0.06, 0.1, 0.22); }
  thud() { const t = performance.now(); if (t - (this._k ?? 0) < 1200) return; this._k = t; this.notes(['C3', 'B2'], 0.09, 0.18, 0.5); }
  update(dt, { shore, car, dig, night, storm, high }) {
    if (!this.ready || !this.on || (this.acc += dt) < 0.25) return; const d = this.acc; this.acc = 0; const n = Math.exp(-shore / 90); this.wave[0].gain.rampTo(0.5 * n + 0.08 + storm * 0.2, 0.5); this.wave[1].gain.rampTo(0.13 * n + 0.012, 0.5); this.wind.g.gain.rampTo(0.02 + clamp(high / 160) * 0.09 + storm * 0.16, 0.6); this.rain.g.gain.rampTo(storm * 0.1, 0.8);
    this.car.g.gain.rampTo(car * 0.55, 0.25); this.car.fl.frequency.rampTo(180 + car * 420, 0.25); this.dig.g.gain.rampTo(dig * 0.8, 0.4); for (const b of this.bug) b.gain.rampTo(night * (1 - storm) * 0.022 * clamp(1.2 - high / 160), 0.8);
    if ((this.tm -= d) <= 0) { const S = [['D3', 'A3', 'F4'], ['Bb2', 'F3', 'D4'], ['G2', 'D3', 'Bb3'], ['A2', 'E3', 'C4']]; this.k = ((this.k ?? -1) + 1) % 4; this.pad.triggerAttackRelease(S[this.k], 6, undefined, 0.45); this.tm = 9; }
  }
}
