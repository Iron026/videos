"""Controle da verificação de velocidade em tela (visuais.py): casos que DEVEM passar e casos que DEVEM reprovar,
rodados nos DOIS modos do detector — 'normal' (atual: componente normal em blocos dominados por uma borda) e
'anterior' (correlação de fase pura, preservado para comparação). O veredito exigido vale para o modo normal; o
modo anterior é registrado ao lado para documentar as diferenças de comportamento.

Garantia de não esconder movimento real: em TODO caso que deve reprovar, o modo normal também reprova; e a
velocidade medida pelo modo normal nunca fica abaixo de 80 % da velocidade normal verdadeira (conhecida nos sintéticos).

Sintéticos (sequências 540×960 geradas aqui; limite do detector: 3 % da largura = 16,2 px/quadro):
  bordas retas
    1. borda horizontal descendo 3 px/q                                    → passa
    2. borda horizontal descendo 24 px/q (movimento normal)                → reprova
    3. borda vertical deslizando 24 px/q ao longo de si mesma             → passa (movimento invisível)
    4. borda oblíqua (30°) andando 24 px/q na normal                       → reprova
    5. borda oblíqua (30°) deslizando 24 px/q ao longo de si              → passa
  bordas uniformes (grandes áreas lisas, uma borda por bloco)
    6. degraus largos (faixas de 240 px) descendo 6 px/q                   → passa
    7. degraus largos descendo 22 px/q                                     → reprova
  movimento diagonal
    8. textura 2D em diagonal (12, 12) px/q = 17 px/q                      → reprova
    9. textura 2D em diagonal (5, 5) px/q = 7 px/q                         → passa
  objetos com textura
   10. textura 2D descendo 24 px/q (tela inteira)                          → reprova
   11. objetos texturizados (quadrados com ruído) sobre fundo liso, 24 px/q → reprova
   12. os mesmos objetos a 6 px/q                                          → passa
   13. objetos com textura listrada (padrão repetido de 20 px) a 24 px/q   → reprova
  limitações documentadas (INFO, sem veredito): o detector só mede blocos de ALTO contraste e exige ≥ 3 blocos rápidos
   L1. objetos de baixo contraste a 24 px/q    L2. um único objeto pequeno a 24 px/q
Reais (se os quadros existirem):
   14. EP04 v1 P2 (estroboscopia vista pelo usuário — controle positivo)   → reprova
   15. EP04 v2 P4                                                         → passa
Uso: python ferramentas/testes/velocidade_controle.py"""
import glob, os, sys, tempfile
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..'))
import visuais as V

W, H, N = 540, 960, 8
rng = np.random.default_rng(7)
LIM = 0.03


def seq(gerar):
    d = tempfile.mkdtemp(prefix='velctl_')
    for k in range(N):
        Image.fromarray(np.clip(gerar(k), 0, 255).astype(np.uint8)).save(f'{d}/q{k:05d}.png')
    return sorted(glob.glob(f'{d}/q*.png'))


yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
ruido = lambda: rng.normal(0, 2, (H, W))
base = gaussian_filter(rng.normal(128, 60, (H + 800, W + 800)).astype(np.float32), 3) * 4 - 384   # textura 2D grande


def textura(k, vx, vy):   # janela deslizante sobre a textura grande (movimento sub-pixel não usado: deslocamentos inteiros)
    x0, y0 = 400 - vx * k, 400 - vy * k
    return base[y0:y0 + H, x0:x0 + W]


def faixas(k, periodo, v, ang=0.0, ao_longo=False):
    # listras de largura periodo/2; ang = ângulo da borda com a horizontal; v px/q na normal (ou ao longo da borda)
    a = np.deg2rad(ang); n = (-np.sin(a) * xx + np.cos(a) * yy); t = (np.cos(a) * xx + np.sin(a) * yy)
    fase = n - (0 if ao_longo else v * k)
    img = np.where((fase // (periodo / 2)) % 2 == 0, 40.0, 200.0)
    if ao_longo:   # textura fraca (6 %) que desliza ao longo da borda: a correlação "vê" o deslizamento
        img = img + 0.05 * map_coordinates(base, [np.clip(n + 400, 0, H + 799), np.clip(t - v * k + 400, 0, W + 799)], order=1) - 0.05 * 128
    return img + ruido()


obj_pos = [(rng.integers(40, H - 160), rng.integers(30, W - 150)) for _ in range(12)]
obj_tex = [np.clip((gaussian_filter(rng.normal(0, 1, (110, 110)), 2.0) / 0.14) * 70 + 140, 0, 255) for _ in obj_pos]   # alto contraste
obj_tex_baixo = [gaussian_filter(rng.normal(128, 70, (110, 110)), 1.5) for _ in obj_pos]                                # baixo contraste
listra = np.where((np.arange(110) // 10) % 2 == 0, 60.0, 220.0)[None, :].repeat(110, 0)


def objetos(k, v, listrado=False, baixo=False, n=None, fundo=40.0):
    img = np.full((H + 400, W), 110.0 if baixo else fundo)
    for (y, x), tx in list(zip(obj_pos, obj_tex_baixo if baixo else obj_tex))[:n]:
        y2 = y + v * k
        if y2 + 110 < img.shape[0]: img[y2:y2 + 110, x:x + 110] = listra if listrado else tx
    return img[:H] + ruido()


casos = [  # (grupo, nome, sequência, deve_reprovar, velocidade normal verdadeira em px/q ou None)
    ('bordas retas', 'horizontal lenta (3 px/q)', seq(lambda k: faixas(k, 160, 3)), False, 3),
    ('bordas retas', 'horizontal rápida na normal (24 px/q)', seq(lambda k: faixas(k, 160, 24)), True, 24),
    ('bordas retas', 'vertical deslizando ao longo de si (24 px/q)', seq(lambda k: faixas(k, 90, 24, 90, True)), False, 0),
    ('bordas retas', 'oblíqua 30° rápida na normal (24 px/q)', seq(lambda k: faixas(k, 160, 24, 30)), True, 24),
    ('bordas retas', 'oblíqua 30° deslizando ao longo de si (24 px/q)', seq(lambda k: faixas(k, 160, 24, 30, True)), False, 0),
    ('bordas uniformes', 'degraus largos lentos (6 px/q)', seq(lambda k: faixas(k, 480, 6)), False, 6),
    ('bordas uniformes', 'degraus largos rápidos (22 px/q)', seq(lambda k: faixas(k, 480, 22)), True, 22),
    ('diagonal', 'textura em diagonal (12,12) = 17 px/q', seq(lambda k: textura(k, 12, 12)), True, 17.0),
    ('diagonal', 'textura em diagonal (5,5) = 7 px/q', seq(lambda k: textura(k, 5, 5)), False, 7.1),
    ('textura', 'textura 2D rápida (24 px/q)', seq(lambda k: textura(k, 0, 24)), True, 24),
    ('textura', 'objetos texturizados sobre fundo liso (24 px/q)', seq(lambda k: objetos(k, 24)), True, 24),
    ('limitação', 'objetos de BAIXO contraste (24 px/q)', seq(lambda k: objetos(k, 24, baixo=True)), None, None),
    ('limitação', 'UM objeto texturizado pequeno (24 px/q)', seq(lambda k: objetos(k, 24, n=1)), None, None),
    ('textura', 'objetos texturizados sobre fundo liso (6 px/q)', seq(lambda k: objetos(k, 6)), False, 6),
    ('textura', 'objetos listrados, padrão de 20 px (24 px/q)', seq(lambda k: objetos(k, 24, True)), True, 24),
]
raiz = os.path.join(os.path.dirname(__file__), '..', '..', '..', 'episodio_04_elevador')
for nome, pasta, esperado in [('EP04 v1 P2 (controle positivo)', 'poc/quadros/previa/P2', True), ('EP04 v2 P4', 'poc_v2/quadros/previa/P4', False)]:
    fs = sorted(glob.glob(os.path.join(raiz, pasta, 'q*.png')))
    if fs: casos.append(('real', nome, fs, esperado, None))
    else: print(f'(pulado: {nome} — quadros ausentes)')

ok = 0; tabela = []
print(f"{'':4s} {'grupo':16s} {'caso':50s} {'esperado':9s} | {'NORMAL (atual)':30s} | {'ANTERIOR':30s}")
for grupo, nome, fs, esperado, vreal in casos:
    rn = V.resumo_velocidade(V.velocidade_tela(fs, modo='normal'))
    ra = V.resumo_velocidade(V.velocidade_tela(fs, modo='anterior'))
    rep_n, rep_a = len(rn['quadros_rapidos']) > 0, len(ra['quadros_rapidos']) > 0
    certo = True if esperado is None else rep_n == esperado
    # garantia: o modo normal não pode medir muito abaixo da velocidade normal verdadeira (não esconde movimento real)
    if vreal and vreal / W > LIM and rn['max'] < 0.8 * vreal / W: certo = False
    ok += certo
    fmt = lambda r, rep: f"{'reprovou' if rep else 'passou':8s} máx {100 * r['max']:5.2f} % {len(r['quadros_rapidos']):3d} q"
    rot = 'INFO' if esperado is None else ('OK ' if certo else 'ERRO')
    print(f"{rot:4s} {grupo:16s} {nome:50s} {'—' if esperado is None else 'reprovar' if esperado else 'passar':9s} | {fmt(rn, rep_n):30s} | {fmt(ra, rep_a):30s}"
          + ('   ← modos divergem' if rep_n != rep_a else ''))
nv = sum(1 for c in casos if c[3] is not None); ok -= sum(1 for c in casos if c[3] is None)
print(f'{ok}/{nv} casos corretos (veredito exigido do modo normal); INFO = limitação documentada, sem veredito'); sys.exit(0 if ok == nv else 1)
