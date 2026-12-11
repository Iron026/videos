#!/usr/bin/env python3
"""Inteligibilidade palavra a palavra (mesma métrica da camada 4 do validar.py: voz − resto na banda do celular, 350 Hz–7 kHz,
duração inteira de cada palavra ≥ 80 ms) com ATRIBUIÇÃO por camada: resto = música, só efeitos, ou os dois.
Uso: python3 inteligibilidade.py <pasta_com_stems>"""
import json, math, os, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfiltfilt
SR = 48000; A = os.path.dirname(os.path.abspath(__file__)); PROD = os.path.dirname(A)
def au(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32)
d = sys.argv[1]; sos = butter(4, [350, 7000], 'bandpass', fs=SR, output='sos')
sv = sosfiltfilt(sos, au(os.path.join(d, 'stem_voz.flac'))); sm = sosfiltfilt(sos, au(os.path.join(d, 'stem_musica.flac'))); se = sosfiltfilt(sos, au(os.path.join(d, 'stem_efeitos.flac')))
pal = json.load(open(os.path.join(PROD, 'voz', 'palavras.json'), encoding='utf-8')); pal = pal.get('palavras', pal) if isinstance(pal, dict) else pal
rms = lambda x: np.sqrt(np.mean(x ** 2)) + 1e-9
res = []
for w in pal:
    a0, a1 = int(w['s'] * SR), int(w['e'] * SR)
    if a1 - a0 < int(0.08 * SR) or a1 > len(sv): continue
    v = rms(sv[a0:a1]); res.append((20 * math.log10(v / rms(sm[a0:a1] + se[a0:a1])), 20 * math.log10(v / rms(sm[a0:a1])), 20 * math.log10(v / rms(se[a0:a1])), w['w'], round(w['s'], 2)))
r = np.array([x[0] for x in res]); jan = int(0.4 * SR); dif = []
so = sm + se
for k in range(0, len(sv) - jan, jan // 2):
    ev = np.sqrt(np.mean(sv[k:k + jan] ** 2)); eo = np.sqrt(np.mean(so[k:k + jan] ** 2)) + 1e-9
    if ev > 10 ** (-40 / 20): dif.append(20 * math.log10(ev / eo))
print(f'janelas p5 {np.percentile(dif, 5):.1f} dB · palavras: mín {r.min():.1f} · p5 {np.percentile(r, 5):.1f} · {int((r < 10).sum())} < 10 dB')
for t, tm, te, p, s in sorted(res)[:30]:
    if t >= 10: break
    print(f'  «{p}» {s:7.2f} s  total {t:5.1f}  só música {tm:5.1f}  só efeitos {te:5.1f}  → {"música" if tm < te else "efeitos"}')
