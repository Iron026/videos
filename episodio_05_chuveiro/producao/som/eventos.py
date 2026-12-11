#!/usr/bin/env python3
"""EP05 v7 — eventos sonoros DERIVADOS da animação e do storyboard (nada digitado à mão; Manual A5 v2):
  · passos: pouso de cada pé (fim de cada passo da partitura), no tempo real do plano (retomada a 0,75 incluída);
  · registro: intervalo em que a manopla gira (estado.registro muda) — abrir, diminuir, fechar;
  · choque: evento `choque` da partitura (prólogo e a retomada no P25);
  · contatos: instante em que a deformação do diafragma cruza o limiar de contato (0,85; ciencia: LIMIAR_CONTATO);
  · seletor: chegada da alavanca a cada posição (estado.seletor);
  · água: trechos com vazão > 0 por plano (banheiro: chuveiro mostrado; corte/comparação: jatos mostrados);
  · esfregar e toalha: gestos declarados na partitura (contato com o próprio corpo; toalha nos ombros).
Também calcula a distância câmera → fonte em cada evento (perspectiva sonora).
Uso: python3 eventos.py  → imprime e grava eventos.json (usado por sincronia.py)"""
import json, math, os
AQUI = os.path.dirname(os.path.abspath(__file__)); PROD = os.path.dirname(AQUI)
sb = json.load(open(os.path.join(PROD, 'storyboard_resolvido.json'), encoding='utf-8')); fps = sb['fps']
P = sb['planos']
LIMIAR = 0.85
CHUV_COLUNA = ((0.0, 0.05, -0.26), (0.0, 1.99, -0.26))      # coluna de água do chuveiro no banheiro (cenas.js: chuveiro em (0; 1,995; −0,26))
REGISTRO = (0.32, 1.12, -0.56)

sm = lambda x: (lambda y: y * y * (3 - 2 * y))(min(1, max(0, x)))
def K(ch, t, pad=0.0):
    if not ch: return pad
    if t <= ch[0][0]: return ch[0][1]
    for (t0, a), (t1, b) in zip(ch, ch[1:]):
        if t <= t1:
            if isinstance(a, str) or isinstance(b, str): return a if t < t1 else b
            return a + (b - a) * sm((t - t0) / max(1e-6, t1 - t0))
    return ch[-1][1]
def cam(p, t):
    c = p.get('camera') or {}; ch = c.get('chaves') or []
    if not ch: return None
    tt = (p['retomada']['de'] + (t - p['t0']) * p['retomada'].get('ritmo', 1)) if p.get('retomada') else t
    if t <= ch[0][0] and not p.get('retomada'): tt = t
    e = K([[ti, 0.0] for ti, _ in ch], tt)  # só para manter a assinatura
    # interpolação igual à de cenas.js (smoothstep por trecho; 'linear' se declarado)
    lin = c.get('curva') == 'linear'
    if c.get('curva') == 'continua':   # v9: mesma Hermite/Catmull-Rom de cenas.js (KC)
        import gerar_storyboard_kc as _g
        return _g.kc(ch, tt)['pos']
    if tt <= ch[0][0]: return ch[0][1]['pos']
    for (t0, a), (t1, b) in zip(ch, ch[1:]):
        if tt <= t1:
            u = (tt - t0) / max(1e-6, t1 - t0); k = u if lin else sm(u)
            return [a['pos'][j] + (b['pos'][j] - a['pos'][j]) * k for j in range(3)]
    return ch[-1][1]['pos']
def dist(a, b): return math.dist(a, b)
def dist_coluna(c):
    (x0, y0, z0), (x1, y1, z1) = CHUV_COLUNA; y = min(max(c[1], y0), y1); return dist(c, (x0, y, z0))
def real(p, ta):
    """tempo de ação → tempo real do plano (inverso de tempoAcao em cenas.js)"""
    if p.get('retomada'): return p['t0'] + (ta - p['retomada']['de']) / p['retomada'].get('ritmo', 1)
    if p.get('inicio_acao') is not None: return p['t0'] + (ta - p['inicio_acao'])
    return ta
def visivel(p, t): return p['t0'] - 1e-6 <= t < p['t1']

ev = dict(passos=[], registro=[], choque=[], contatos=[], seletor=[], agua=[], esfregar=[], toalha=[])
# ---- personagens: passos, choque, esfregar, toalha
for p in P:
    for papel in ('personagem', 'banhista', 'eletricista'):
        part = p.get(papel)
        if not part or not part.get('pes'): continue
        quem = 'eletricista' if papel == 'eletricista' else 'banhista'
        for (t0, t1, i, *_r) in part['pes']['passos']:
            t = real(p, t1)
            if visivel(p, t):
                pe = _r[0] if _r else None; c = cam(p, t); d = dist(c, (pe[0], 0.05, pe[1])) if (c and pe) else 2.5
                ev['passos'].append(dict(plano=p['id'], quem=quem, pe=i, t=round(t, 3), dist_m=round(d, 2), fonte='pouso do pé (fim do passo da partitura)'))
        for (t0, d) in part.get('choque', []):
            t = real(p, t0)
            if visivel(p, t): c = cam(p, t); ev['choque'].append(dict(plano=p['id'], t=round(t, 3), dur=round(d / (p['retomada']['ritmo'] if p.get('retomada') else 1), 3),
                                                                       dist_m=round(dist(c, REGISTRO), 2) if c else 1.5, retomada=bool(p.get('retomada'))))
        for (a, b, i) in part.get('contatoCorpo', []):
            ra, rb = real(p, a), real(p, b); ra, rb = max(ra, p['t0']), min(rb, p['t1'])
            if rb - ra > 0.25: ev['esfregar'].append(dict(plano=p['id'], ini=round(ra, 3), fim=round(rb, 3), mao=i))
        if part.get('toalha'):
            for i, ks in enumerate(part.get('maos', [])):
                for k in ks:
                    t = real(p, k[0])
                    if visivel(p, t) and k[1] >= 0.3: ev['toalha'].append(dict(plano=p['id'], quem=quem, t=round(t, 3), dur=round(k[1], 3), mao=i))
# ---- estado: registro, contatos, seletor, água
def transicoes(ch):
    out = []
    for (t0, a), (t1, b) in zip(ch, ch[1:]):
        if not isinstance(a, str) and abs(b - a) > 1e-6: out.append((t0, t1, a, b))
    return out
for p in P:
    e = p.get('estado', {})
    for (t0, t1, a, b) in transicoes(e.get('registro', [])):
        if p['cena'] == 'banheiro' and (visivel(p, t0) or visivel(p, t1)):
            c = cam(p, (t0 + t1) / 2); ev['registro'].append(dict(plano=p['id'], ini=round(t0, 3), fim=round(t1, 3), de=a, para=b, dist_m=round(dist(c, REGISTRO), 2) if c else 1.5))
    for (t0, t1, a, b) in transicoes(e.get('def', [])):
        if (a - LIMIAR) * (b - LIMIAR) < 0:
            # instante exato do cruzamento (smoothstep)
            lo, hi = t0, t1
            for _ in range(50):
                m = (lo + hi) / 2; v = a + (b - a) * sm((m - t0) / (t1 - t0))
                if (v - LIMIAR) * (a - LIMIAR) > 0: lo = m
                else: hi = m
            t = round((lo + hi) / 2, 3)
            if visivel(p, t) and p['cena'] == 'corte': ev['contatos'].append(dict(plano=p['id'], t=t, fecham=b > a))
    for (t0, t1, a, b) in transicoes(e.get('seletor', [])):
        if visivel(p, t1): ev['seletor'].append(dict(plano=p['id'], t=round(t1, 3), para='verão' if b < 0.5 else 'inverno', ini_mov=round(t0, 3)))
    # água: vazão do plano (banheiro: estado.vazao; corte: estado.jatos; comparação: vazao0/vazao1); segmentos > 0
    chave = {'banheiro': ['vazao'], 'corte': ['jatos'], 'comparacao': ['vazao0', 'vazao1']}.get(p['cena'], [])
    if chave:
        amostras = [(t, max(K(e.get(k), t, 0) for k in chave)) for t in [p['t0'] + j / fps for j in range(p['quadros'])]]
        c = cam(p, (p['t0'] + p['t1']) / 2)
        d = dist_coluna(c) if p['cena'] == 'banheiro' and c else {'corte': 6.0, 'comparacao': 6.5}.get(p['cena'], 4.0)
        ev['agua'].append(dict(plano=p['id'], cena=p['cena'], t0=p['t0'], t1=p['t1'], dist_m=round(d, 2), retomada=bool(p.get('retomada')),
                               vazao=[(round(t, 3), round(v, 3)) for t, v in amostras[::3]] + [(round(amostras[-1][0], 3), round(amostras[-1][1], 3))]))
json.dump(ev, open(os.path.join(AQUI, 'eventos.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
if __name__ == '__main__':
    for k, v in ev.items():
        print(f'== {k}: {len(v)}')
        for x in v[:40]:
            print('  ', {kk: vv for kk, vv in x.items() if kk != 'vazao'}, (f"vazão {min(a[1] for a in x['vazao'])}–{max(a[1] for a in x['vazao'])}" if 'vazao' in x else ''))
