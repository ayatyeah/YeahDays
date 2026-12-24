#!/usr/bin/env python3
"""Музыка для учёбы в YeahMusic: восемь инструментальных треков, написанных кодом.

    python3 scripts/study-music.py [id]    # без id — все; WAV в ~/.cache/yg-music/study

Инструменты — из video-music.py (та же лоу-фай семья), партитура своя: у каждого
трека темп, тональность, гармония, рисунок ударных и зерно случайности. Мелодия
сочиняется по аккордам: сильные доли — ноты аккорда, слабые — ступени лада.
Своя музыка — никаких вопросов с правами. Трек — бесшовная петля.
"""
import importlib.util
import os
import sys
import wave

import numpy as np

spec = importlib.util.spec_from_file_location("vm", os.path.join(os.path.dirname(__file__), "video-music.py"))
vm = importlib.util.module_from_spec(spec)
spec.loader.exec_module(vm)
SR = vm.SR

MAJ, MIN = [0, 2, 4, 5, 7, 9, 11], [0, 2, 3, 5, 7, 8, 10]
# Аккорд: (корень в полутонах от тоники, состав от корня).
M9, m9, D9, m7, M7, S9 = [4, 7, 11, 14], [3, 7, 10, 14], [4, 10, 14, 21], [3, 7, 10, 12], [4, 7, 11, 12], [5, 7, 10, 14]
P = {
    "251": [(2, m9), (7, D9), (0, M9), (9, m9)],
    "mellow": [(0, M9), (9, m9), (5, M9), (7, S9)],
    "royal": [(5, M7), (7, D9), (4, m7), (9, m9)],
    "night": [(0, m9), (8, M9), (3, M9), (10, S9)],
    "drift": [(0, m9), (5, m9), (8, M9), (7, m7)],
    "hope": [(5, M9), (0, M9), (7, S9), (9, m9)],
}
# drums: 0 — без ударных, 1 — мягкий бит, 2 — ровный с хэтом, 3 — редкий.
TRACKS = {
    "night-library": dict(bpm=78, key=5, scale=MAJ, prog="251", drums=1, lead="bell", rain=0.0, bars=40),
    "first-snow": dict(bpm=66, key=0, scale=MAJ, prog="mellow", drums=0, lead="bell", rain=0.0, bars=32),
    "bus-window": dict(bpm=84, key=7, scale=MAJ, prog="royal", drums=2, lead="rhodes", rain=0.05, bars=48),
    "deadline-tomorrow": dict(bpm=92, key=9, scale=MIN, prog="night", drums=2, lead="rhodes", rain=0.0, bars=52),
    "rain-over-esil": dict(bpm=70, key=2, scale=MIN, prog="drift", drums=3, lead="bell", rain=0.16, bars=36),
    "coffee-at-seven": dict(bpm=88, key=10, scale=MAJ, prog="hope", drums=1, lead="rhodes", rain=0.0, bars=48),
    "steppe": dict(bpm=60, key=4, scale=MIN, prog="night", drums=0, lead="bell", rain=0.04, bars=30),
    "last-page": dict(bpm=74, key=3, scale=MAJ, prog="hope", drums=3, lead="bell", rain=0.03, bars=38),
}


def render(name, t):
    rng = np.random.default_rng(sum(map(ord, name)) * 7919)
    vm.rng = rng
    beat = 60 / t["bpm"]
    bar, bars = 4 * beat, t["bars"] // 4 * 4
    n = vm.N = int(round(bars * bar * SR))
    parts = {k: np.zeros((2, n)) for k in ("keys", "pads", "low", "drums", "lead")}
    human = lambda: rng.normal(0, 0.007)
    lead_fn = vm.bell if t["lead"] == "bell" else vm.rhodes
    motifs = {}

    def motif(tag, chord_i):
        """Мелодия на такт; одинаковый tag — та же ритмика и контур, чтобы фраза узнавалась."""
        if (tag, chord_i) not in motifs:
            root, shape = P[t["prog"]][chord_i]
            tones = sorted({(root + s) % 12 for s in shape})
            scale = [s % 12 for s in t["scale"]]
            rhythm = [[0, 1.5, 2.5], [0.5, 1, 2, 3], [0, 0.5, 1.5, 3], [1, 2, 2.5], [0, 2]][rng.integers(5)]
            out, prev = [], 76
            for b in rhythm:
                pool = tones if b % 1 == 0 else scale
                cand = [o + t["key"] + p for o in (60, 72, 84) for p in pool if 69 <= o + t["key"] + p <= 86]
                w = np.array([np.exp(-abs(c - prev) / 2.6) * (0.25 if c == prev else 1) for c in cand])
                prev = int(rng.choice(cand, p=w / w.sum()))
                out.append((b, prev, float(rng.choice([0.5, 1.0, 1.5]))))
            motifs[(tag, chord_i)] = out
        return motifs[(tag, chord_i)]

    phrases = bars // 4
    for b in range(bars):
        at, ph, ci = b * bar, b // 4, b % 4
        root, shape = P[t["prog"]][ci]
        bass = 36 + (t["key"] + root) % 12
        if bass < 38:
            bass += 12
        voic = []
        for s in shape:  # голоса в средний регистр, без скачков
            m = 48 + (t["key"] + root + s) % 12
            voic.append(m + 12 if m < 55 else m)
        voic.sort()
        intro, outro = ph == 0, ph == phrases - 1
        brk = ph == phrases // 2  # середина — передышка без бита
        for bt, dur, vel in vm.COMP[(b + ph) % 2]:
            for k, m in enumerate(voic):
                vm.add(parts["keys"], at + bt * beat + k * 0.009 + human(), vm.rhodes(m, dur * beat, vel * rng.uniform(0.8, 1.0)), pan=-0.2 + 0.12 * k)
        vm.add(parts["pads"], at, vm.pad([m + 12 for m in voic[1:]], bar))
        if not intro:
            vm.add(parts["low"], at + human(), vm.bass(bass, 1.6 * beat))
            vm.add(parts["low"], at + 2.5 * beat + human(), vm.bass(bass + (7 if b % 2 else 0), 1.1 * beat))
        d = t["drums"]
        if d and not intro and not brk and not (outro and ci > 1):
            vm.add(parts["drums"], at + human(), vm.kick() * 0.42)
            if d != 3:
                vm.add(parts["drums"], at + (2.5 if b % 2 else 2.25) * beat + human(), vm.kick() * 0.3)
            for s in ((1, 3) if d != 3 else (2,)):
                vm.add(parts["drums"], at + s * beat + 0.014 + human(), vm.snare() * rng.uniform(0.65, 0.85), pan=0.06)
            for e in range(8 if d != 3 else 4):
                q = vm.swing(e) if d != 3 else e
                vm.add(parts["drums"], at + q * beat + human(), vm.hat() * (3.2 if e % 2 == 0 else 1.9) * rng.uniform(0.75, 1), pan=-0.3)
        if not intro and not outro and ph % 4 != 0:
            for bt, m, dur in motif("AB"[(ph // 2) % 2], ci):
                if rng.random() < 0.9:
                    vm.add(parts["lead"], at + bt * beat + human(), lead_fn(m, dur * beat) * rng.uniform(0.75, 1), pan=0.25)

    def impulse(seed):
        r, tt = np.random.default_rng(seed), np.arange(int(2.6 * SR)) / SR
        ir = r.standard_normal(len(tt)) * np.exp(-tt / 0.6)
        ir[: int(0.014 * SR)] = 0
        ir = vm.spectral(np.pad(ir, (0, n - len(ir))), lambda f: vm.lowpass(f, 4800))
        return ir / np.sqrt(np.sum(ir ** 2))

    k = parts
    send = 0.5 * k["keys"] + 0.7 * k["pads"] + 0.85 * k["lead"] + 0.2 * k["drums"]
    wet = np.stack([np.fft.irfft(np.fft.rfft(send[c]) * np.fft.rfft(impulse(31 + c)), n) for c in (0, 1)])
    lead_g = 0.24 if t["lead"] == "bell" else 0.3
    pad_g = 0.2 if t["drums"] else 0.32
    mix = 0.5 * k["keys"] + pad_g * k["pads"] + 0.3 * k["low"] + 0.32 * k["drums"] + lead_g * k["lead"] + 0.26 * wet
    mix /= np.max(np.abs(mix))
    if t["rain"]:  # дождь: шум с медленным дыханием, целое число волн на петлю
        tt = np.arange(n) / n
        for c in (0, 1):
            noise = vm.spectral(rng.standard_normal(n), lambda f: vm.lowpass(f, 5200, 1) * vm.highpass(f, 500, 1))
            mix[c] += t["rain"] * noise / np.std(noise) * 0.33 * (1 + 0.25 * np.sin(2 * np.pi * (3 * tt + 0.3 * c)))
    mix = np.stack([vm.spectral(mix[c], lambda f: vm.lowpass(f, 7200) * vm.highpass(f, 45)) for c in (0, 1)])
    mix = np.tanh(1.3 * mix / np.max(np.abs(mix))) / np.tanh(1.3)
    return mix * 0.89 / np.max(np.abs(mix))


if __name__ == "__main__":
    out = os.path.expanduser("~/.cache/yg-music/study")
    os.makedirs(out, exist_ok=True)
    for name, t in TRACKS.items():
        if len(sys.argv) > 1 and sys.argv[1] != name:
            continue
        pcm = (np.clip(render(name, t).T, -1, 1) * 32767).astype("<i2")
        with wave.open(f"{out}/{name}.wav", "wb") as w:
            w.setnchannels(2), w.setsampwidth(2), w.setframerate(SR)
            w.writeframes(pcm.tobytes())
        print(f"{name}: {len(pcm) / SR:.0f} с")
