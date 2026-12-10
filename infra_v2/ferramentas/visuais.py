"""Verificações visuais acrescentadas na PoC v2 do EP04 (pedido do usuário: estroboscopia no P2 e objetos perto demais da câmera).

1. proximidade(pasta_cena): menor distância entre a câmera e a geometria VISÍVEL no enquadramento, a partir da exportação do
   motor (cena.json + .bin, com a câmera do instante). Para cada triângulo, o ponto mais próximo da câmera (distância exata
   ponto–triângulo); conta só se esse ponto, ou um vértice do triângulo, cai dentro do tronco de visão.
2. velocidade_tela(quadros): quanto as regiões de ALTO CONTRASTE andam na tela por quadro. Correlação de fase por blocos
   entre quadros consecutivos (janela de Hann), em fração da largura. Bordas nítidas andando muito por quadro "pulam"
   (estroboscopia/judder) em 30 fps; padrões repetidos (suportes a cada 2,5 m, juntas) pioram o efeito.

Uso avulso:
  python3 ferramentas/visuais.py proximidade <pasta_cena> [...]
  python3 ferramentas/visuais.py velocidade <pasta_quadros_do_plano> [--anterior | --comparar]"""
import json, os, sys, glob
import numpy as np


def _ponto_triangulo(p, a, b, c):
    # ponto mais próximo de p em cada triângulo (a, b, c: (n,3)); algoritmo de Ericson (Real-Time Collision Detection 5.1.5)
    ab, ac, ap = b - a, c - a, p - a
    d1, d2 = (ab * ap).sum(1), (ac * ap).sum(1)
    bp = p - b; d3, d4 = (ab * bp).sum(1), (ac * bp).sum(1)
    cp = p - c; d5, d6 = (ab * cp).sum(1), (ac * cp).sum(1)
    va, vb, vc = d3 * d6 - d5 * d4, d5 * d2 - d1 * d6, d1 * d4 - d3 * d2
    den = va + vb + vc; den = np.where(np.abs(den) < 1e-18, 1e-18, den)
    v, w = vb / den, vc / den
    r = a + ab * v[:, None] + ac * w[:, None]                               # interior
    def usa(m, q):
        nonlocal r; r = np.where(m[:, None], q, r)
    with np.errstate(divide='ignore', invalid='ignore'):
        usa((va <= 0) & (d4 - d3 >= 0) & (d5 - d6 >= 0), b + (c - b) * np.nan_to_num((d4 - d3) / ((d4 - d3) + (d5 - d6)))[:, None])
        usa((vb <= 0) & (d2 >= 0) & (d6 <= 0), a + ac * np.nan_to_num(d2 / (d2 - d6))[:, None])
        usa((vc <= 0) & (d1 >= 0) & (d3 <= 0), a + ab * np.nan_to_num(d1 / (d1 - d3))[:, None])
    usa((d6 >= 0) & (d5 <= d6), c); usa((d3 >= 0) & (d4 <= d3), b); usa((d1 <= 0) & (d2 <= 0), a)
    return r


def proximidade(pasta, ignorar=('parede_sombra',)):
    c = json.load(open(os.path.join(pasta, 'cena.json')))
    cam = c.get('camera')
    if not cam: raise SystemExit(f'{pasta}: exportação sem câmera (motor antigo)')
    p = np.array(cam['pos']); V = np.array(cam['vista']).reshape(4, 4).T; Pm = np.array(cam['projecao']).reshape(4, 4).T
    def dentro(X):
        h = np.concatenate([X, np.ones((len(X), 1))], 1) @ (Pm @ V).T
        w = h[:, 3]; ok = w > cam['perto']
        n = h[:, :3] / np.where(np.abs(w) < 1e-9, 1e-9, w)[:, None]
        return ok & (np.abs(n[:, 0]) <= 1) & (np.abs(n[:, 1]) <= 1)
    melhor = (np.inf, None)
    for m in c['materiais']:
        if not m.get('arquivo') or m['nome'] in ignorar: continue
        T = np.fromfile(os.path.join(pasta, m['arquivo']), np.float32).reshape(-1, 3, 12)[:, :, :3].astype(float)
        if not len(T): continue
        q = _ponto_triangulo(p, T[:, 0], T[:, 1], T[:, 2]); d = np.linalg.norm(q - p, axis=1)
        vis = dentro(q) | dentro(T[:, 0]) | dentro(T[:, 1]) | dentro(T[:, 2])
        if vis.any():
            k = np.argmin(np.where(vis, d, np.inf))
            if d[k] < melhor[0]: melhor = (float(d[k]), m['nome'])
    return melhor


def _fase(a, b):
    # deslocamento de b em relação a a (correlação de fase, precisão de 1 px) e nitidez do pico
    F = np.fft.fft2(a) * np.conj(np.fft.fft2(b)); F /= np.abs(F) + 1e-9
    r = np.fft.ifft2(F).real; k = np.unravel_index(np.argmax(r), r.shape)
    dy, dx = [(k[i] if k[i] <= r.shape[i] // 2 else k[i] - r.shape[i]) for i in (0, 1)]
    return dx, dy, r[k]


# Modos do detector: 'normal' (v2c, componente normal em blocos 1D) e 'anterior' (correlação de fase pura, como na PoC V2
# até a correção). O modo anterior é preservado para comparação: razao_1d = 0 desliga a projeção e reproduz o antigo exatamente.
MODOS = {'normal': 0.15, 'anterior': 0.0}


def velocidade_tela(arquivos, tiles=(6, 10), contraste_min=14.0, pico_min=0.12, escala=0.5, razao_1d=0.15, modo=None):
    if modo is not None: razao_1d = MODOS[modo]
    """Para cada par de quadros consecutivos: velocidade (fração da largura por quadro) de cada bloco de alto contraste.
    Devolve lista por par: [(velocidade, bloco)] e o tamanho do bloco."""
    from PIL import Image
    L = lambda f: np.asarray(Image.open(f).convert('L').resize((int(540 * escala * 2) // 2, int(960 * escala * 2) // 2)), np.float32)
    a = L(arquivos[0]); H, W = a.shape; th, tw = H // tiles[1], W // tiles[0]
    jan = np.outer(np.hanning(th), np.hanning(tw)).astype(np.float32)
    res = []
    for f in arquivos[1:]:
        b = L(f); vs = []
        for j in range(tiles[1]):
            for i in range(tiles[0]):
                A = a[j * th:(j + 1) * th, i * tw:(i + 1) * tw]; B = b[j * th:(j + 1) * th, i * tw:(i + 1) * tw]
                if A.std() < contraste_min or B.std() < contraste_min: continue
                dx, dy, pk = _fase((A - A.mean()) * jan, (B - B.mean()) * jan)
                if pk < pico_min: continue
                d = np.hypot(dx, dy)
                # problema da abertura: num bloco dominado por UMA borda reta, só o movimento perpendicular a ela é
                # observável (e só ele é visto como "pulo"); o componente ao longo da borda sai arbitrário da correlação.
                # Medido no P4 da v2 (q283→284): fase (−8, −2) px × busca exaustiva (0, 2) px; borda real 0,65 %/quadro.
                gy, gx = np.gradient(A); w = jan
                jxx, jyy, jxy = (w * gx * gx).sum(), (w * gy * gy).sum(), (w * gx * gy).sum()
                tr, det = jxx + jyy, jxx * jyy - jxy * jxy
                l1 = tr / 2 + np.sqrt(max(tr * tr / 4 - det, 0)); l2 = tr - l1
                if razao_1d > 0 and tr > 0 and l2 < razao_1d * l1:
                    nx, ny = (jxy, l1 - jxx) if abs(jxy) > 1e-9 else ((1.0, 0.0) if jxx >= jyy else (0.0, 1.0))
                    d = abs(dx * nx + dy * ny) / np.hypot(nx, ny)
                vs.append((float(d / W), (i, j)))
        res.append(vs); a = b
    return res


def resumo_velocidade(res, limite=0.03, minimo_blocos=3, persistencia=0.8):
    # quadros em que ao menos `minimo_blocos` blocos de alto contraste andam mais que `limite` da largura por quadro.
    # Persistência: movimento real é contínuo; um bloco só conta se o MESMO bloco também passar de persistencia × limite
    # num par vizinho. Picos isolados são erros da correlação de fase (padrões repetidos, borda entrando no bloco):
    # medido no P3 da v2 (q224: 4,8 % medido × ~1,5 % real, conferido a olho no recorte).
    vel = [dict((t, v) for v, t in vs) for vs in res]
    todas = [v for vs in res for v, _ in vs]
    def conta(k):
        n = 0
        for t, v in vel[k].items():
            if v > limite and any(0 <= j < len(vel) and vel[j].get(t, 0) > persistencia * limite for j in (k - 1, k + 1)): n += 1
        return n
    ruins = [k for k in range(len(res)) if conta(k) >= minimo_blocos]
    return {'p95': float(np.percentile(todas, 95)) if todas else 0.0, 'max': max(todas) if todas else 0.0, 'quadros_rapidos': ruins}


if __name__ == '__main__':
    if sys.argv[1] == 'proximidade':
        for d in sys.argv[2:]: print(d, proximidade(d))
    else:
        fs = sorted(glob.glob(os.path.join(sys.argv[2], 'q*.png')))
        for modo in (['normal', 'anterior'] if '--comparar' in sys.argv else ['anterior'] if '--anterior' in sys.argv else ['normal']):
            r = resumo_velocidade(velocidade_tela(fs, modo=modo)); print(modo, {k: (v if k != 'quadros_rapidos' else len(v)) for k, v in r.items()})
