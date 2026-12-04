"""Controle da verificação de velocidade em tela (visuais.py): casos que DEVEM passar e casos que DEVEM reprovar.

Sintéticos (sequências 540×960 geradas aqui):
  1. borda reta horizontal descendo 3 px/quadro (0,6 % da largura)      → passa  (caso do falso positivo do P4 da v2)
  2. textura 2D (ruído suavizado) descendo 24 px/quadro (4,4 %)         → reprova
  3. borda reta horizontal descendo 24 px/quadro (movimento normal)      → reprova (a projeção não pode esconder pulo real)
  4. borda reta vertical deslizando ao longo de si mesma 24 px/quadro    → passa  (movimento invisível)
Reais (se os quadros existirem):
  5. EP04 v1 P2 (estroboscopia vista pelo usuário)                       → reprova
  6. EP04 v2 P4                                                           → passa
Uso: python ferramentas/testes/velocidade_controle.py"""
import glob, os, sys, tempfile
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
import visuais as V

W, H, N = 540, 960, 8
rng = np.random.default_rng(7)


def seq(gerar):
    d = tempfile.mkdtemp(prefix='velctl_')
    for k in range(N):
        Image.fromarray(np.clip(gerar(k), 0, 255).astype(np.uint8)).save(f'{d}/q{k:05d}.png')
    return sorted(glob.glob(f'{d}/q*.png'))


yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
def faixas_h(k, v):   # bordas horizontais a cada 160 px (cada bloco tem uma borda dominante), descendo v px/quadro
    return np.where(((yy - v * k) // 80) % 2 == 0, 40.0, 200.0) + rng.normal(0, 2, (H, W))
base = rng.normal(128, 60, (H + 400, W)).astype(np.float32)
from scipy.ndimage import gaussian_filter
base = gaussian_filter(base, 3) * 4 - 384
def textura(k, v): return base[200 - v * k:200 - v * k + H]
def faixas_v(k, v):   # bordas verticais a cada 90 px + textura fraca (~6 % do contraste) deslizando v px/quadro ao longo delas
    return np.where((xx // 45) % 2 == 0, 40.0, 200.0) + 0.05 * (textura(k, v) - 128)


def avalia(fs):
    r = V.resumo_velocidade(V.velocidade_tela(fs)); return r, len(r['quadros_rapidos']) > 0


casos = [('borda horizontal lenta (3 px/q)', seq(lambda k: faixas_h(k, 3)), False),
         ('textura 2D rápida (24 px/q)', seq(lambda k: textura(k, 24)), True),
         ('borda horizontal rápida (24 px/q)', seq(lambda k: faixas_h(k, 24)), True),
         ('borda vertical deslizando ao longo de si (24 px/q)', seq(lambda k: faixas_v(k, 24)), False)]
raiz = os.path.join(os.path.dirname(__file__), '..', '..', '..', 'episodio_04_elevador')
for nome, pasta, esperado in [('EP04 v1 P2 (real)', 'poc/quadros/previa/P2', True), ('EP04 v2 P4 (real)', 'poc_v2/quadros/previa/P4', False)]:
    fs = sorted(glob.glob(os.path.join(raiz, pasta, 'q*.png')))
    if fs: casos.append((nome, fs, esperado))
    else: print(f'(pulado: {nome} — quadros ausentes)')

ok = 0
for nome, fs, esperado in casos:
    r, reprovou = avalia(fs)
    certo = reprovou == esperado; ok += certo
    print(f"{'OK ' if certo else 'ERRO'} {nome:52s} esperado {'reprovar' if esperado else 'passar':8s} → "
          f"{'reprovou' if reprovou else 'passou':8s} (p95 {100 * r['p95']:.2f} %, máx {100 * r['max']:.2f} %, {len(r['quadros_rapidos'])} q)")
print(f'{ok}/{len(casos)} casos corretos'); sys.exit(0 if ok == len(casos) else 1)
