/*! © 2026 David Kao｜CC BY-NC-ND 4.0｜https://creativecommons.org/licenses/by-nc-nd/4.0/deed.zh-hant */
/**
 * narration.js — 語音導覽（Web Speech API，預設台灣華語 zh-TW）
 * 逐句朗讀，可暫停、續播、調速；裝置沒有中文語音時改用字幕計時播放。
 */
export class Narrator {
  constructor(hooks) {
    Object.assign(this, { hooks, synth: window.speechSynthesis, rate: 1, enabled: true, voice: null, voices: [], parts: [], i: 0, state: 'idle', token: 0 });
    const load = () => { this.voices = (this.synth?.getVoices() ?? []).filter(v => /^(zh|cmn)/i.test(v.lang)).sort((a, b) => this.score(b) - this.score(a)); if (!this.voices.includes(this.voice)) this.voice = this.voices.find(v => v.voiceURI === this.prefer) ?? this.voices[0] ?? null; hooks.voices?.(this.voices, this.voice); };
    this.reload = load; load(); this.synth?.addEventListener?.('voiceschanged', load);
  }
  /** 台灣語音優先，其次自然語音 */
  score(v) { const l = v.lang.replace('_', '-').toLowerCase(); return (l.includes('tw') || l.includes('hant') ? 100 : l.includes('hk') ? 5 : 20) + (/natural|online|neural/i.test(v.name) ? 12 : 0) + (/曉臻|hsiaochen|曉雨|google|mei-?jia|美佳/i.test(v.name) ? 6 : 0) + (v.localService && !navigator.onLine ? 40 : 0); }
  play(text, done) { this.stop(); this.parts = text.split(/(?<=[。！？])/).map(s => s.trim()).filter(Boolean); this.i = 0; this.done = done; this.state = 'playing'; this.speak(); }
  pause() { if (this.state !== 'playing') return; this.state = 'paused'; this.cancel(); this.emit(); }
  resume() { if (this.state !== 'paused') return; this.state = 'playing'; this.speak(); }
  stop() { this.cancel(); this.state = 'idle'; this.parts = []; this.done = null; }
  cancel() { this.token++; clearTimeout(this.timer); this.synth?.cancel(); }
  refresh() { if (this.state === 'playing') { this.cancel(); this.speak(); } }
  emit() { this.hooks.change?.(this.state, this.parts[this.i] ?? '', this.i, this.parts.length); }
  speak() {
    if (this.i >= this.parts.length) { const d = this.done; this.state = 'done'; this.done = null; this.emit(); d?.(); return; }
    const token = ++this.token, text = this.parts[this.i], next = () => { if (token !== this.token) return; clearTimeout(this.timer); this.i++; this.timer = setTimeout(() => token === this.token && this.speak(), 200); }, est = (text.length / (4.2 * this.rate)) * 1000 + 500; this.emit();
    if (!this.enabled || !this.synth || !this.voice) { this.timer = setTimeout(next, est); return; }
    const u = new SpeechSynthesisUtterance(text); u.voice = this.voice; u.lang = this.voice.lang.replace('_', '-') || 'zh-TW'; u.rate = this.rate; const t0 = performance.now();
    u.onend = () => { if (token !== this.token) return; const spent = performance.now() - t0; if (spent < est * 0.25) { clearTimeout(this.timer); this.timer = setTimeout(next, est - spent); } else next(); };
    u.onerror = e => { if (token !== this.token || e.error === 'canceled' || e.error === 'interrupted') return; clearTimeout(this.timer); this.timer = setTimeout(next, est); };
    this._keep = u; setTimeout(() => token === this.token && this.synth.speak(u), 40); this.timer = setTimeout(next, est * 2.2 + 5000);
  }
}
