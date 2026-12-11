#!/usr/bin/env python3
"""EP05 v8 — auditoria de ritmo (146,93 s) a partir do storyboard resolvido (dados, não opinião).
Para cada instante, marca "mudança visual" quando acontece: corte ou fusão; um texto (painel/rótulo) aparece; um estado
físico muda (início de um trecho de chave: vazão, deformação, energia, calor, seletor, raioX, recipientes…); a câmera começa um
trecho de movimento novo ou se move mais que um limiar (giro ≥ 0,05°/quadro ou deslocamento ≥ 0,12 %/quadro, medidos com a
mesma interpolação do gerar_storyboard). Planos com personagem contam a atuação (partitura) como movimento contínuo.
Mede o maior intervalo SEM mudança por plano e no episódio, e lista os trechos > 4 s (meta do pedido: mudança a cada 2–4 s,
quando apropriado). Compara v7 (storyboard do último commit) × v8 (atual).
Uso: python3 auditoria_ritmo.py <storyboard_v7.json> <storyboard_v8.json>  → docs/v8/auditoria_ritmo.json e .md"""
import json, math, os, sys
AQUI = os.path.dirname(os.path.abspath(__file__)); EP = os.path.dirname(AQUI)
sm = lambda x: (lambda y: y * y * (3 - 2 * y))(min(1, max(0, x)))


import sys as _s; _s.path.insert(0, os.path.join(AQUI, 'som'))
from gerar_storyboard_kc import kc as _kc


def cam_em(ch, t, lin):
    if lin == 'continua': return _kc(ch, t)
    if t <= ch[0][0]: return ch[0][1]
    for (t0, a), (t1, b) in zip(ch, ch[1:]):
        if t <= t1:
            k = (min(1, max(0, (t - t0) / max(1e-6, t1 - t0)))) if lin else sm((t - t0) / max(1e-6, t1 - t0))
            return {c: [x + (y - x) * k for x, y in zip(a[c], b[c])] for c in ('pos', 'alvo')}
    return ch[-1][1]


def eventos(sb):
    ev = []   # (t, tipo, plano)
    for p in sb['planos']:
        if p['id'] == '_cauda': continue
        t0, t1 = p['t0'], p['t1']
        ev.append((t0, 'corte' if p['transicao_entrada'] == 'corte' else 'fusão', p['id']))
        for q in p.get('paineis', []):
            if t0 <= q['de'] < t1: ev.append((q['de'], 'texto', p['id']))
        for r in p.get('rotulos', []):
            if r['de_s'] > 0.05: ev.append((t0 + r['de_s'], 'rótulo', p['id']))
        for k, ch in (p.get('estado') or {}).items():
            for (ta, a), (tb, b) in zip(ch, ch[1:]):
                if isinstance(a, (int, float)) and isinstance(b, (int, float)) and abs(b - a) > 0.05 and t0 <= ta < t1: ev.append((ta, f'estado:{k}', p['id']))
        if p.get('recipientes'):
            R = p['recipientes']
            for tt in [R['t_ini'] + 2 * i for i in range(int((R['t_fim'] - R['t_ini']) / 2) + 1)]:
                if t0 <= tt < t1: ev.append((tt, 'recipientes enchendo', p['id']))
        ch = [[c[0], c[1]] for c in p['camera']['chaves']]; lin = 'continua' if p['camera'].get('curva') == 'continua' else p['camera'].get('curva') == 'linear'
        # câmera: mudança de ENQUADRAMENTO = giro acumulado ≥ 4° ou deslocamento acumulado ≥ 12 % da distância ao alvo
        # desde a última mudança (deriva lenta não conta: é a "sensação de repetição" que o pedido quer evitar)
        ref = cam_em(ch, t0, lin)
        for q in range(int(t0 * 30), int(t1 * 30)):
            t = q / 30; b = cam_em(ch, t, lin)
            va = [y - x for x, y in zip(ref['pos'], ref['alvo'])]; vb = [y - x for x, y in zip(b['pos'], b['alvo'])]
            na, nb = math.dist([0, 0, 0], va), math.dist([0, 0, 0], vb)
            ang = math.degrees(math.acos(max(-1, min(1, sum(x * y for x, y in zip(va, vb)) / (na * nb)))))
            dp = math.dist(ref['pos'], b['pos']) / na * 100
            if ang >= 4.0 or dp >= 12.0: ev.append((t, 'enquadramento muda', p['id'])); ref = b
        if any(k in p for k in ('personagem', 'eletricista', 'banhista')):
            for tt in [t0 + 2.0 * i for i in range(int((t1 - t0) / 2) + 1)]: ev.append((tt, 'atuação', p['id']))
    return sorted(ev)


def analisar(sb):
    ev = eventos(sb); fim = sb['duracao_s']; ts = [e[0] for e in ev] + [fim]
    gaps = []
    for a, b in zip(ts, ts[1:]):
        if b - a > 0: gaps.append((round(b - a, 2), round(a, 2), round(b, 2)))
    planos = []
    for p in sb['planos']:
        if p['id'] == '_cauda': continue
        e = [x for x in ev if p['t0'] <= x[0] < p['t1']]; tt = [p['t0']] + [x[0] for x in e] + [p['t1']]
        mg = max(b - a for a, b in zip(tt, tt[1:]))
        tipos = sorted({x[1].split(':')[0] for x in e})
        planos.append(dict(plano=p['id'], cena=p['cena'], dur_s=round(p['t1'] - p['t0'], 2), mudancas=len(e), maior_intervalo_sem_mudanca_s=round(mg, 2), tipos=tipos))
    longos = sorted([g for g in gaps if g[0] > 4.0], reverse=True)
    cut = [x for x in ev if x[1] in ('corte', 'fusão')]
    # critério estrito: só corte/fusão ou mudança de enquadramento (o que muda a COMPOSIÇÃO do quadro)
    tq = sorted(x[0] for x in ev if x[1] in ('corte', 'fusão', 'enquadramento muda')) + [fim]
    gq = sorted([(round(b - a, 2), round(a, 2), round(b, 2)) for a, b in zip(tq, tq[1:]) if b - a > 0], reverse=True)
    return dict(composicao_maior_intervalo_s=gq[0][0], composicao_trechos_acima_de_4s=[g for g in gq if g[0] > 4.0],
                composicao_trechos_acima_de_5s=len([g for g in gq if g[0] > 5.0]), planos=planos, n_planos=len(planos), cortes_e_fusoes=len(cut), duracao_media_plano_s=round(fim / len(planos), 2),
                maior_intervalo_sem_mudanca_s=max(g[0] for g in gaps), trechos_acima_de_4s=longos, eventos=len(ev))


if __name__ == '__main__':
    v7, v8 = (json.load(open(f, encoding='utf-8')) for f in sys.argv[1:3])
    A, B = analisar(v7), analisar(v8)
    out = os.path.join(EP, 'docs', 'v8'); os.makedirs(out, exist_ok=True)
    json.dump(dict(v7=A, v8=B), open(os.path.join(out, 'auditoria_ritmo.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    L = ['# EP05 v8 — auditoria de ritmo (dados do storyboard)', '',
         'Gerado por `producao/auditoria_ritmo.py`. "Mudança visual" = corte/fusão, texto que aparece, mudança de estado físico, mudança de enquadramento (giro acumulado ≥ 4° ou deslocamento ≥ 12 % desde a última) ou atuação do personagem (marcada a cada 2 s). Mede o maior intervalo sem nenhuma delas. **Medir ritmo não substitui assistir**: a avaliação final é sua.', '',
         '| medida | v7 | v8 |', '|---|---|---|',
         f"| planos | {A['n_planos']} | {B['n_planos']} |", f"| cortes e fusões | {A['cortes_e_fusoes']} | {B['cortes_e_fusoes']} |",
         f"| duração média do plano (s) | {A['duracao_media_plano_s']} | {B['duracao_media_plano_s']} |",
         f"| maior intervalo sem mudança visual (s) | {A['maior_intervalo_sem_mudanca_s']} | {B['maior_intervalo_sem_mudanca_s']} |",
         f"| trechos > 4 s sem mudança | {len(A['trechos_acima_de_4s'])} | {len(B['trechos_acima_de_4s'])} |",
         f"| **critério estrito** (só corte/fusão ou mudança de enquadramento): maior intervalo (s) | {A['composicao_maior_intervalo_s']} | {B['composicao_maior_intervalo_s']} |",
         f"| **critério estrito**: trechos > 4 s | {len(A['composicao_trechos_acima_de_4s'])} | {len(B['composicao_trechos_acima_de_4s'])} |",
         f"| **critério estrito**: trechos > 5 s | {A['composicao_trechos_acima_de_5s']} | {B['composicao_trechos_acima_de_5s']} |", '',
         '## Por plano (v8)', '', '| plano | cena | duração (s) | mudanças | maior intervalo sem mudança (s) | tipos |', '|---|---|---|---|---|---|']
    for p in B['planos']: L.append(f"| {p['plano']} | {p['cena']} | {p['dur_s']} | {p['mudancas']} | {p['maior_intervalo_sem_mudanca_s']} | {', '.join(p['tipos'])} |")
    L += ['', '## Critério estrito: trechos > 4 s sem corte nem mudança de enquadramento', '', '| versão | duração (s) | de | até |', '|---|---|---|---|']
    for nome, X in (('v7', A), ('v8', B)):
        for g in X['composicao_trechos_acima_de_4s']: L.append(f'| {nome} | {g[0]} | {g[1]} | {g[2]} |')
    L += ['', '## Trechos com mais de 4 s sem mudança', '', '| versão | duração (s) | de | até |', '|---|---|---|---|']
    for nome, X in (('v7', A), ('v8', B)):
        for g in X['trechos_acima_de_4s']: L.append(f'| {nome} | {g[0]} | {g[1]} | {g[2]} |')
        if not X['trechos_acima_de_4s']: L.append(f'| {nome} | nenhum | — | — |')
    open(os.path.join(out, 'auditoria_ritmo.md'), 'w', encoding='utf-8').write('\n'.join(L) + '\n')
    print('estrito v7', A['composicao_trechos_acima_de_4s']); print('estrito v8', B['composicao_trechos_acima_de_4s'])
    print(json.dumps({k: (A[k], B[k]) for k in ('composicao_maior_intervalo_s', 'composicao_trechos_acima_de_5s', 'n_planos', 'cortes_e_fusoes', 'duracao_media_plano_s', 'maior_intervalo_sem_mudanca_s')}, ensure_ascii=False))
    print('v7 >4s:', A['trechos_acima_de_4s']); print('v8 >4s:', B['trechos_acima_de_4s'])
    for p in B['planos']:
        if p['maior_intervalo_sem_mudanca_s'] > 3.0: print('  v8 plano com intervalo > 3 s:', p)
