#!/usr/bin/env python3
"""Evento × fundo (Manual A5: fundo ≥ 45 dB abaixo do evento): pico do RMS de 10 ms do evento contra o piso (percentil 5 do
RMS de 10 ms na gravação inteira). Uso: python3 fundo_evento.py <id> [<id>...]"""
import os, subprocess, sys
import numpy as np
A = os.path.dirname(os.path.abspath(__file__)); SR = 48000
for i in sys.argv[1:]:
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(A, 'biblioteca', f'{i}.mp3'), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32)
    h = int(0.01 * SR); r = np.array([np.sqrt(np.mean(x[k:k + h] ** 2)) + 1e-9 for k in range(0, len(x) - h, h)])
    print(i, f'evento {20*np.log10(r.max()):.1f} dBFS · fundo {20*np.log10(np.percentile(r, 5)):.1f} dBFS · diferença {20*np.log10(r.max()/np.percentile(r, 5)):.1f} dB')
