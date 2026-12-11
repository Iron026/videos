#!/usr/bin/env python3
"""Confere gravações antes do uso (Manual A5): saturação (% de amostras > 0,98), fundo (percentil 10 do RMS em janelas de
100 ms × percentil 95 = dinâmica evento/fundo), tom contínuo (maior pico espectral estacionário sobre a mediana, dB) e duração.
Uso: python3 conferir_gravacoes.py <id> [<id> ...]   (arquivos em biblioteca/<id>.mp3) → imprime e grava conferencia_gravacoes.json"""
import json, os, subprocess, sys
import numpy as np
A = os.path.dirname(os.path.abspath(__file__)); SR = 48000
def dec(f):
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32)
saida = os.path.join(A, 'conferencia_gravacoes.json'); reg = json.load(open(saida)) if os.path.exists(saida) else {}
for i in sys.argv[1:]:
    x = dec(os.path.join(A, 'biblioteca', f'{i}.mp3'))
    sat = float(np.mean(np.abs(x) > 0.98) * 100)
    j = int(min(0.1, len(x) / SR / 8) * SR); rms = np.sqrt(np.array([np.mean(x[k:k + j] ** 2) for k in range(0, len(x) - j, j)]) + 1e-12)
    din = 20 * np.log10(np.percentile(rms, 95) / np.percentile(rms, 10))
    n = min(8192, 2 ** int(np.log2(max(256, len(x) // 2)))); F = np.mean([np.abs(np.fft.rfft(x[k:k + n] * np.hanning(n))) for k in range(0, len(x) - n, n)], 0); fr = np.fft.rfftfreq(n, 1 / SR)
    m = (fr > 40) & (fr < 12000); Fd = 20 * np.log10(F[m] + 1e-9); med = np.median(Fd); k = int(np.argmax(Fd - med))
    reg[i] = dict(duracao_s=round(len(x) / SR, 2), saturacao_pct=round(sat, 3), dinamica_db=round(float(din), 1), pico_rms_dbfs=round(float(20 * np.log10(rms.max())), 1),
                  tom_db=round(float(Fd[k] - med), 1), tom_hz=round(float(fr[m][k]), 1))
    print(i, reg[i])
json.dump(reg, open(saida, 'w'), indent=1)
