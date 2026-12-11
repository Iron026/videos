#!/usr/bin/env python3
"""EP05 v7 — automação de volume LOCAL da trilha (prática comum de mixagem), só sob palavras em que a música, sozinha,
ficou a menos de 16 dB da voz na banda do celular (350 Hz–7 kHz) depois do abaixamento do montar.py. Não mexe na narração
nem na infraestrutura: gera uma cópia da trilha (…_auto.flac) com ganhos locais declarados em automacao_musica.json.
Rampa de descida 60 ms antes da palavra; volta em 400 ms depois dela (sem "bombear" o acorde). Uso: python3 automacao_musica.py [automacao_musica_v8.json]"""
import json, os, subprocess
import numpy as np, soundfile as sf
A = os.path.dirname(os.path.abspath(__file__))
import sys
cfg = json.load(open(os.path.join(A, sys.argv[1] if len(sys.argv) > 1 else 'automacao_musica.json'), encoding='utf-8'))
x, sr = sf.read(os.path.join(A, cfg['entrada']), always_2d=True)
g_db = np.zeros(len(x))
for p in cfg['pontos']:
    a, b, db = p['ini_s'], p['fim_s'], p['ganho_db']
    t = np.arange(len(x)) / sr
    env = np.zeros(len(x))
    desce = (t >= a - 0.06) & (t < a); env[desce] = 0.5 - 0.5 * np.cos(np.pi * (t[desce] - (a - 0.06)) / 0.06)
    env[(t >= a) & (t <= b)] = 1.0
    volta = (t > b) & (t <= b + 0.4); env[volta] = 0.5 + 0.5 * np.cos(np.pi * (t[volta] - b) / 0.4)
    g_db = np.minimum(g_db, db * env)
y = x * (10 ** (g_db / 20))[:, None]
saida = os.path.join(A, cfg['saida']); sf.write(saida, y, sr, subtype='PCM_24')
h = subprocess.run(['sha256sum', saida], capture_output=True, text=True).stdout.split()[0]
print(f"{cfg['saida']}: {len(cfg['pontos'])} pontos; menor ganho {g_db.min():.1f} dB; SHA-256 {h}")
