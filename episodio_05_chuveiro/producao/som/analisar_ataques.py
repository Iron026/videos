#!/usr/bin/env python3
"""Acha ataques isolados numa gravação (envelope RMS de 10 ms): picos ≥ −24 dB do máximo, com 150 ms antes pelo menos 15 dB
mais baixos (ataque limpo) e sem outro ataque em `isol` s depois. Imprime tempo do pico, nível e duração até cair 30 dB.
Uso: python3 analisar_ataques.py <id> [isol=0.35]"""
import os, subprocess, sys
import numpy as np
A = os.path.dirname(os.path.abspath(__file__)); SR = 48000
i = sys.argv[1]; isol = float(sys.argv[2]) if len(sys.argv) > 2 else 0.35
x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(A, 'biblioteca', f'{i}.mp3'), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32)
h = int(0.01 * SR); env = 20 * np.log10(np.sqrt(np.convolve(x ** 2, np.ones(h) / h, 'same')) + 1e-9)[::h // 2]; dt = 0.005
mx = env.max(); picos = []
for k in range(30, len(env) - 30):
    if env[k] < mx - float(os.environ.get("LIM", 24)) or env[k] < env[k - 1] or env[k] < env[k + 1]: continue
    if env[k - 30:k - 6].max() > env[k] - 15: continue
    if picos and (k * dt - picos[-1][0]) < isol: continue
    fim = next((j for j in range(k, len(env)) if env[j] < env[k] - 30), len(env) - 1)
    picos.append((k * dt, env[k], (fim - k) * dt))
print(f'{i}: {len(x) / SR:.2f} s, máx {mx:.1f} dB')
for t, l, d in picos[:40]: print(f'  pico {t:7.3f} s  {l:6.1f} dB  cai 30 dB em {d:.2f} s')
