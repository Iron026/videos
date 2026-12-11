#!/usr/bin/env python3
"""EP05 — auditoria temporal quadro a quadro (análise, não opinião). Para cada quadro: diferença média para o anterior
(luminância, 135×240) e o percentil 99,5 da diferença (blocos que saltam). Marca como SUSPEITO:
  - salto isolado dentro de um plano: diferença > 2,2× a mediana dos 10 vizinhos E > 1,2 (piscada, objeto que some/volta,
    mudança brusca de luz), ou mudança de luminância média > 0,35 num quadro quando os vizinhos variam < 0,1;
  - quadro idêntico ao anterior dentro de movimento (travamento): diferença < 0,02 com vizinhos > 0,4.
Nos limites de plano, lista a diferença do corte/fusão (para a revisão dos cortes).
Uso: python auditoria_quadros.py <pasta_quadros (com P01/…)> <storyboard_resolvido.json> <saida.json>"""
import json, os, sys
import numpy as np
from PIL import Image
pasta, sbf, saida = sys.argv[1:4]
sb = json.load(open(sbf, encoding='utf-8')); planos = [p for p in sb['planos'] if p['id'] != '_cauda']
dono = {}
for p in planos:
    for q in range(p['q0'], p['q1']): dono[q] = p['id']
def ler(q):
    f = os.path.join(pasta, dono[q], f'q{q:05d}.png')
    return np.asarray(Image.open(f).convert('L').resize((135, 240)), np.float32)
N = sb['quadros']; d = np.zeros(N); p99 = np.zeros(N); lum = np.zeros(N); prev = None
for q in range(N):
    im = ler(q); lum[q] = im.mean()
    if prev is not None: x = np.abs(im - prev); d[q] = x.mean(); p99[q] = np.percentile(x, 99.5)
    prev = im
limites = {p['q0'] for p in planos}
fus = {}
for p in planos:
    t = p['transicao_entrada']
    if t.startswith('fusao'): fus.update({q: p['id'] for q in range(p['q0'], p['q0'] + int(float(t.split('_')[1]) * 30) + 2)})
sus = []
for q in range(1, N):
    if q in limites: continue
    viz = [d[k] for k in range(max(1, q - 5), min(N, q + 6)) if k != q and k not in limites]
    med = float(np.median(viz)) if viz else 0
    dl = abs(lum[q] - lum[q - 1]); vl = np.median([abs(lum[k] - lum[k - 1]) for k in range(max(1, q - 5), min(N, q + 6)) if k != q])
    if (d[q] > 2.2 * med and d[q] > 1.2) or (dl > 0.35 and vl < 0.1):
        sus.append(dict(q=q, t=round(q / 30, 3), plano=dono[q], dif=round(float(d[q]), 2), mediana_viz=round(med, 2), p99=round(float(p99[q]), 1), dlum=round(float(dl), 2), em_fusao=q in fus, tipo='salto'))
    if d[q] < 0.02 and med > 0.4:
        sus.append(dict(q=q, t=round(q / 30, 3), plano=dono[q], dif=round(float(d[q]), 3), mediana_viz=round(med, 2), tipo='quadro repetido'))
cortes = [dict(q=p['q0'], t=round(p['q0'] / 30, 3), de=dono.get(p['q0'] - 1), para=p['id'], transicao=p['transicao_entrada'], dif=round(float(d[p['q0']]), 2), p99=round(float(p99[p['q0']]), 1)) for p in planos if p['q0'] > 0]
json.dump(dict(suspeitos=sus, cortes=cortes, dif=[round(float(x), 3) for x in d], lum=[round(float(x), 2) for x in lum]), open(saida, 'w'), ensure_ascii=False)
print(len(sus), 'suspeitos'); [print(s) for s in sus]
print('cortes diretos com maior diferença:'); [print(c) for c in sorted([c for c in cortes if c['transicao'] == 'corte'], key=lambda c: -c['dif'])[:20]]
