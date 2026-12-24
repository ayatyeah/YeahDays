/** Чиптюн без файлов: эффекты и музыка собираются осцилляторами. */
import { rng } from "./pixel";

type Sfx = "swing" | "hit" | "ting" | "hurt" | "dash" | "coin" | "read" | "ok" | "bad" | "door" | "shoot" | "boom" | "step" | "win" | "die" | "talk" | "crack" | "heal" | "pick";
const N = (n: number) => 440 * 2 ** ((n - 69) / 12);

class Chip {
  private ac: AudioContext | null = null;
  private master!: GainNode; private mus!: GainNode; private fx!: GainNode; private noise!: AudioBuffer;
  private timer = 0; private step = 0; private at = 0; private tune = ""; private rnd = rng(1);
  private lead: (number | null)[] = [];
  vol = { music: 0.5, sfx: 0.7 };

  /** Звук разрешён только после жеста человека. */
  unlock() {
    if (!this.ac) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      const ac = this.ac = new AC();
      this.master = ac.createGain(); this.master.gain.value = 0.55;
      const comp = ac.createDynamicsCompressor(); this.master.connect(comp); comp.connect(ac.destination);
      this.mus = ac.createGain(); this.fx = ac.createGain(); this.mus.connect(this.master); this.fx.connect(this.master);
      this.noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.apply();
    }
    if (this.ac.state === "suspended") void this.ac.resume();
    if (this.tune && !this.timer) this.start();
  }
  set(music: number, sfx: number) { this.vol = { music, sfx }; this.apply(); }
  private apply() { if (!this.ac) return; this.mus.gain.value = this.vol.music * 0.42; this.fx.gain.value = this.vol.sfx; }

  private tone(out: AudioNode, type: OscillatorType, f0: number, f1: number, t: number, dur: number, v: number) {
    const ac = this.ac!, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.02);
  }
  private hiss(out: AudioNode, t: number, dur: number, v: number, freq: number, type: BiquadFilterType = "lowpass") {
    const ac = this.ac!, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = this.noise; f.type = type; f.frequency.value = freq;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }

  play(k: Sfx) {
    if (!this.ac || this.ac.state !== "running" || !this.vol.sfx) return;
    const t = this.ac.currentTime, o = this.fx, T = this.tone.bind(this, o), H = this.hiss.bind(this, o);
    switch (k) {
      case "swing": H(t, 0.09, 0.22, 2600, "bandpass"); break;
      case "hit": T("square", 320, 90, t, 0.09, 0.2); H(t, 0.07, 0.25, 1800); break;
      case "ting": T("square", 1400, 1100, t, 0.07, 0.1); break;
      case "hurt": T("sawtooth", 260, 70, t, 0.24, 0.26); H(t, 0.14, 0.2, 900); break;
      case "dash": H(t, 0.16, 0.2, 1400, "highpass"); break;
      case "coin": T("square", 988, 988, t, 0.05, 0.1); T("square", 1319, 1319, t + 0.05, 0.16, 0.1); break;
      case "pick": T("square", 520, 780, t, 0.08, 0.12); break;
      case "read": [72, 76, 79].forEach((n, i) => T("triangle", N(n), N(n), t + i * 0.06, 0.2, 0.22)); break;
      case "ok": [67, 72, 76, 79].forEach((n, i) => T("square", N(n), N(n), t + i * 0.055, 0.18, 0.12)); break;
      case "bad": T("sawtooth", 180, 110, t, 0.18, 0.2); T("sawtooth", 140, 70, t + 0.14, 0.28, 0.2); break;
      case "door": T("triangle", 140, 420, t, 0.3, 0.3); H(t, 0.3, 0.12, 700); break;
      case "shoot": T("square", 880, 300, t, 0.09, 0.09); break;
      case "boom": H(t, 0.42, 0.5, 480); T("sine", 120, 36, t, 0.36, 0.5); break;
      case "crack": H(t, 0.2, 0.4, 3400, "highpass"); [84, 79, 91].forEach((n, i) => T("square", N(n), N(n - 12), t + i * 0.05, 0.22, 0.12)); break;
      case "heal": [60, 67, 72].forEach((n, i) => T("sine", N(n), N(n), t + i * 0.08, 0.28, 0.3)); break;
      case "step": H(t, 0.03, 0.04, 900); break;
      case "talk": T("square", 300 + Math.random() * 120, 280, t, 0.03, 0.045); break;
      case "win": [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => T("square", N(n), N(n), t + i * 0.09, 0.34, 0.13)); break;
      case "die": [64, 60, 55, 48].forEach((n, i) => T("triangle", N(n), N(n - 1), t + i * 0.16, 0.4, 0.3)); break;
    }
  }

  /** Мелодия по имени: hub, d<номер главы>, boss<номер>. */
  music(name: string) {
    if (name === this.tune) return;
    this.tune = name; this.stop();
    if (this.ac && name) this.start();
  }
  stop() { if (this.timer) { clearInterval(this.timer); this.timer = 0; } }
  /** Полная остановка при уходе со страницы. */
  close() { this.stop(); this.tune = ""; void this.ac?.close().catch(() => {}); this.ac = null; }
  private start() {
    this.rnd = rng([...this.tune].reduce((a, c) => a * 31 + c.charCodeAt(0), 7));
    const boss = this.tune.startsWith("boss"), penta = [0, 3, 5, 7, 10, 12, 15];
    let p = 3;
    // мелодия-мотив на два такта, повторяется с вариацией
    this.lead = Array.from({ length: 32 }, (_, i) => { if (this.rnd() > (i % 4 === 0 ? 0.85 : boss ? 0.5 : 0.3)) return null; p = Math.max(0, Math.min(6, p + Math.floor(this.rnd() * 5) - 2)); return penta[p]; });
    this.step = 0; this.at = this.ac!.currentTime + 0.08;
    this.timer = window.setInterval(() => this.tick(), 60);
  }
  private tick() {
    const ac = this.ac; if (!ac || ac.state !== "running") return;
    if (this.at < ac.currentTime - 0.5) this.at = ac.currentTime + 0.05;
    const boss = this.tune.startsWith("boss"), num = parseInt(this.tune.replace(/\D/g, "")) || 0;
    const spb = 60 / (boss ? 148 + num : 92 + (num % 4) * 5) / 4, root = 45 + [0, 3, -2, 5, 2, -4, 1][num % 7];
    const prog = boss ? [0, 0, -4, -2] : [0, -4, 3, -2];
    while (this.at < ac.currentTime + 0.2) {
      const s = this.step, t = this.at, bar = Math.floor(s / 16) % 4, i = s % 16, base = root + prog[bar], o = this.mus;
      const minor = bar === 0 || (boss && bar === 1);
      if (boss ? i % 2 === 0 : i % 8 === 0 || i === 6) this.tone(o, "triangle", N(base - 12 + (boss && i % 4 === 2 ? 12 : 0)), N(base - 12), t, spb * (boss ? 1.6 : 5), 0.42);
      const arp = [0, minor ? 3 : 4, 7, 12];
      if (boss || i % 2 === 0) this.tone(o, "square", N(base + 12 + arp[(boss ? i : i / 2) % 4]), N(base + 12 + arp[(boss ? i : i / 2) % 4]), t, spb * 1.4, 0.05);
      const l = this.lead[(s + (Math.floor(s / 64) % 2) * 8) % 32];
      if (l !== null && l !== undefined && Math.floor(s / 32) % 4 !== 3) this.tone(o, "square", N(root + 24 + l), N(root + 24 + l), t, spb * 2.6, 0.075);
      if (boss) { if (i % 8 === 0) { this.tone(o, "sine", 130, 40, t, 0.13, 0.5); } if (i % 8 === 4) this.hiss(o, t, 0.12, 0.2, 2000, "highpass"); if (i % 2) this.hiss(o, t, 0.03, 0.07, 7000, "highpass"); }
      else if (num && i % 8 === 4) this.hiss(o, t, 0.05, 0.06, 5000, "highpass");
      this.at += spb; this.step++;
    }
  }
}
export const chip = new Chip();
