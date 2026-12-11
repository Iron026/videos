#!/usr/bin/env python3
"""Prova de preservação (Manual A6): vídeo × vídeo por plano (masters sem legendas). Diferença média de luminância por quadro
(270×480); um plano 'não mudou' quando todos os quadros ficam no nível do ruído do codificador (≤ 0,6, o mesmo limite do
validar.py para o resíduo fora da legenda). Uso: python3 comparar_versoes.py <master_antes.mp4> <master_depois.mp4> [saida.json]"""
import json, os, subprocess, sys
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__))
sb = json.load(open(os.path.join(AQUI, 'storyboard_resolvido.json'), encoding='utf-8'))
def frames(f):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-vf', 'scale=270:480', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True).stdout
    return np.frombuffer(r, np.uint8).reshape(-1, 480, 270).astype(np.float32)
a, b = frames(sys.argv[1]), frames(sys.argv[2]); n = min(len(a), len(b)); d = np.abs(a[:n] - b[:n]).reshape(n, -1).mean(1)
res = []
for p in sb['planos']:
    if p['id'] == '_cauda': continue
    dd = d[p['q0']:p['q1']]; mud = int((dd > 0.6).sum())
    res.append(dict(plano=p['id'], cena=p['cena'], quadros=len(dd), mudaram=mud, dif_max=round(float(dd.max()), 2), dif_media=round(float(dd.mean()), 3)))
    print(f"{p['id']} {p['cena']:10s} {mud:4d}/{len(dd):4d} quadros mudaram (máx {dd.max():.2f}, média {dd.mean():.3f})")
if len(sys.argv) > 3: json.dump(dict(antes=os.path.basename(sys.argv[1]), depois=os.path.basename(sys.argv[2]), limite_ruido=0.6, planos=res), open(sys.argv[3], 'w'), ensure_ascii=False, indent=1)
