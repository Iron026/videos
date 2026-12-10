#!/usr/bin/env python3
"""Converte testes/v6/<teste>/teste.json num storyboard mínimo (planos contíguos, mesma regra de arredondamento do
rodar_teste.py) para o medidor métrico, SEM renderizar. Uso: python3 resolver_teste.py <teste> [saida.json]"""
import json, math, os, sys
AQUI = os.path.dirname(os.path.abspath(__file__))
idx = lambda t: math.floor(t * 30 + 0.5 + 1e-6)
nome = sys.argv[1]; cfg = json.load(open(os.path.join(AQUI, '..', nome, 'teste.json'), encoding='utf-8'))
t, pl = 0.0, []
for p in cfg['planos']:
    q0 = idx(t); t += p['dur_s']; q1 = idx(t); pl.append(dict(p, q0=q0, q1=q1, t0=q0 / 30, t1=q1 / 30, quadros=q1 - q0))
saida = sys.argv[2] if len(sys.argv) > 2 else os.path.join(AQUI, '..', nome, 'medida_sb.json')
json.dump(dict(fps=30, planos=pl), open(saida, 'w'), ensure_ascii=False); print(saida)
