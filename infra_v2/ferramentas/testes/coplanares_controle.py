"""Controle negativo do varredor de faces coplanares (modo --triangulos, infra v2 / EP04).
Gera cenas sintéticas no formato exportado pelo motor (cena.json + .bin, 12 floats/vértice) e confere que:
  · defeitos reais (faces coplanares de mesma orientação com área comum) são REPROVADOS nos dois critérios;
  · a união de peças com vazio (caixa envolvente cobre o vazio, sem área comum real) só é aprovada no modo por triângulo;
  · contato lado a lado e sobreposição abaixo do limiar (0,05 mm) são aprovados.
Uso: python3 ferramentas/testes/coplanares_controle.py   (sai com código 1 se algum caso falhar)"""
import json, os, subprocess, sys, tempfile
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__))
VARREDOR = os.path.join(AQUI, '..', 'herdadas', 'varrer_faces_coplanares.py')

def caixa(x0, x1, y0, y1, z0, z1):
    V = []
    def quad(a, b, c, d, n):
        for t in ((a, b, c), (a, c, d)):
            for p in t: V.append(list(p) + list(n) + [0] * 6)
    quad((x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1), (1, 0, 0)); quad((x0, y0, z0), (x0, y0, z1), (x0, y1, z1), (x0, y1, z0), (-1, 0, 0))
    quad((x0, y1, z0), (x0, y1, z1), (x1, y1, z1), (x1, y1, z0), (0, 1, 0)); quad((x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1), (0, -1, 0))
    quad((x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1), (0, 0, 1)); quad((x0, y0, z0), (x0, y1, z0), (x1, y1, z0), (x1, y0, z0), (0, 0, -1))
    return np.array(V, np.float32)

# nome: (malhas, pares esperados pela caixa da união, pares esperados por triângulo)
CASOS = {
    'sobrepostas':          ([caixa(0, 1, 0, 1, 0, 1), caixa(0.5, 1.5, 0, 1, 0, 1)], 4, 4),
    'lado_a_lado':          ([caixa(0, 1, 0, 1, 0, 1), caixa(1, 2, 0, 1, 0, 1)], 0, 0),
    'uniao_com_vazio':      ([np.concatenate([caixa(0, 0.1, 0, 1, 0, 1), caixa(0.9, 1, 0, 1, 0, 1)]), caixa(0.4, 0.6, 0, 1, 0, 1)], 4, 0),
    'uniao_com_toque_real': ([np.concatenate([caixa(0, 0.1, 0, 1, 0, 1), caixa(0.9, 1, 0, 1, 0, 1)]), caixa(0.05, 0.6, 0, 1, 0, 1)], 4, 4),
    'abaixo_do_limiar':     ([caixa(0, 1, 0, 1, 0, 1), caixa(0.99995, 2, 0, 1, 0, 1)], 0, 0),
}
falhas = 0
with tempfile.TemporaryDirectory() as tmp:
    for nome, (malhas, esp_caixa, esp_tri) in CASOS.items():
        d = os.path.join(tmp, nome); os.makedirs(d); mats = []
        for i, m in enumerate(malhas): m.tofile(os.path.join(d, f'm{i}.bin')); mats.append({'nome': f'peca{i}', 'arquivo': f'm{i}.bin'})
        json.dump({'materiais': mats}, open(os.path.join(d, 'cena.json'), 'w'))
        n = lambda *a: int(subprocess.run([sys.executable, VARREDOR, d, '--mesma-orientacao', *a], capture_output=True, text=True, check=True).stdout.strip().splitlines()[-1].split()[0])
        cx, tr = n(), n('--triangulos'); ok = cx == esp_caixa and tr == esp_tri; falhas += not ok
        print(f"{'OK   ' if ok else 'FALHA'} {nome:22s} caixa da união: {cx} (esperado {esp_caixa}) · por triângulo: {tr} (esperado {esp_tri})")
print(f'{len(CASOS) - falhas}/{len(CASOS)} casos corretos'); sys.exit(1 if falhas else 0)
