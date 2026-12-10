#!/usr/bin/env python3
"""EP05 — decupagem completa (tabela de revisão) a partir do storyboard RESOLVIDO (intervalos e falas reais).
Campos por plano (pedido do proprietário): identificador, intervalo, trecho narrado, objetivo narrativo, fenômeno, objetos em cena,
ação, estado físico, enquadramento, movimento de câmera, iluminação, legendas e indicadores, transição, efeitos sonoros, aceitação.
Enquadramento e movimento são CALCULADOS das chaves de câmera (distância ao alvo, fov, variação de posição/direção).
Uso: python3 -I gerar_decupagem.py  →  decupagem/decupagem.md"""
import json, math, os
AQUI = os.path.dirname(os.path.abspath(__file__)); EP = os.path.dirname(AQUI)
sb = json.load(open(os.path.join(EP, 'producao', 'storyboard_resolvido.json'), encoding='utf-8'))
OBJ = {'banheiro': 'banheiro (azulejo, box de vidro, prateleira, registro, chuveiro elétrico inteiro, pia/espelho)',
       'corte': 'chuveiro em corte, ampliado: entrada, câmara e diafragma, atuador, ponte e contatos, resistência plana, câmara de aquecimento, espalhador, seletor, fios',
       'joule': 'rede de íons do metal e elétrons (escala atômica ilustrativa)', 'comparacao': 'dois chuveiros iguais lado a lado, jatos',
       'quadro': 'quadro de distribuição, disjuntores, testador'}
LUZ = {'banheiro': 'luz do dia pela janela + luz quente do teto; sombras suaves', 'corte': 'estúdio: fundo da identidade (#202B57), luz-chave quente e contraluz frio',
       'joule': 'estúdio escuro (#1a2147), luz suave', 'comparacao': 'estúdio: fundo da identidade, luz-chave e contraluz', 'quadro': 'interior: luz difusa + pontual quente'}
dist = lambda c: math.dist(c['pos'], c['alvo'])


def enquadramento(p):
    c = p['camera']['chaves']; d = sum(dist(k[1]) for k in c) / len(c); fov = p['camera'].get('fov', 40)
    alt = 2 * d * math.tan(math.radians(fov / 2))                     # altura visível no alvo (m)
    esc = 7 if p['cena'] == 'corte' else 3.2 if p['cena'] == 'comparacao' else 1
    a = alt / esc if p['cena'] in ('corte', 'comparacao') else alt
    if p['cena'] == 'joule': return f'plano geral da rede (≈ {alt:.1f} m visíveis, ilustrativo)'
    if p['cena'] in ('corte', 'comparacao'): return ('close do mecanismo' if a < 0.13 else 'plano do chuveiro inteiro') + f' (≈ {a * 100:.0f} cm visíveis em escala real)'
    return ('close' if alt < 0.5 else 'plano médio' if alt < 1.3 else 'plano conjunto') + f' (≈ {alt:.2f} m visíveis)'


def movimento(p):
    c = p['camera']['chaves']
    if len(c) < 2: return 'fixa'
    a, b = c[0][1], c[-1][1]; d0, d1 = dist(a), dist(b)
    va = [y - x for x, y in zip(a['pos'], a['alvo'])]; vb = [y - x for x, y in zip(b['pos'], b['alvo'])]
    ang = math.degrees(math.acos(max(-1, min(1, sum(x * y for x, y in zip(va, vb)) / (math.hypot(*va) * math.hypot(*vb))))))
    m = []
    if d1 < d0 * 0.85: m.append(f'aproxima ({d0:.2f} → {d1:.2f} m)')
    elif d1 > d0 * 1.15: m.append(f'afasta ({d0:.2f} → {d1:.2f} m)')
    if ang > 4: m.append(f'gira {ang:.0f}°')
    if not m: m.append('deriva lenta (velocidade constante)')
    cm = p.get('_camera_max', {})
    return '; '.join(m) + (f" — máx. {cm.get('giro_grau_q', 0):.2f}°/q, {cm.get('desloc_pct_q', 0):.2f} %/q" if cm else '')


def estado(p):
    E = p.get('estado') or {}
    if not E: return '—'
    def ult(k): v = E.get(k); return v[-1][1] if v else None
    def pri(k): v = E.get(k); return v[0][1] if v else None
    s = []
    for k, nome in (('registro', 'registro'), ('vazao', 'vazão'), ('def', 'diafragma'), ('energia', 'corrente'), ('calor', 'calor'), ('seletor', 'seletor'),
                    ('agitacao', 'agitação'), ('vazao0', 'vazão 4 L/min'), ('vazao1', 'vazão 8 L/min'), ('raioX', 'interior à mostra')):
        if k in E:
            a, b = pri(k), ult(k)
            s.append(f"{nome} {a:g}" + (f"→{b:g}" if isinstance(a, (int, float)) and isinstance(b, (int, float)) and abs(a - b) > 1e-6 else ''))
    return ', '.join(s)


L = ['# EP05 — decupagem completa (gerada do storyboard resolvido)', '',
     f"Narração: 146,991 s · vídeo: {sb['quadros']} quadros a {sb['fps']} qps ({sb['duracao_s']:.2f} s) · {len(sb['planos'])} planos · hash do storyboard `{sb['hash_storyboard']}`.",
     'Tempos REAIS da narração (voz/palavras.json). Enquadramento e movimento calculados das chaves de câmera. Estados físicos do modelo (ciencia/modelo.json).', '']
for p in sb['planos']:
    txt = [f"rótulo «{r['texto']}» → {r['ancora']}" for r in p.get('rotulos', [])] + [f"painel «{q['texto']}»" for q in p.get('paineis', [])]
    L += [f"## {p['id']} · {p['t0']:.2f}–{p['t1']:.2f} s (q{p['q0']}–q{p['q1'] - 1}, {p['quadros']} quadros) · cena `{p['cena']}`", '',
          f"| Campo | Conteúdo |", '|---|---|',
          f"| Trecho narrado | «{p['falas']}» |", f"| Objetivo narrativo | {p.get('objetivo', '—')} |", f"| Fenômeno científico | {p.get('fenomeno', '—')} |",
          f"| Objetos em cena | {OBJ.get(p['cena'], '—')}" + (' + personagem' if p.get('personagem') or p.get('eletricista') or p.get('banhista') else '') + ' |',
          f"| Ação | {p.get('objetivo', '—')} |", f"| Estado físico | {estado(p)}; afirmação: `{p.get('fisica', {}).get('afirmacao', 'sem_afirmacao')}` |",
          f"| Enquadramento | {enquadramento(p)} |", f"| Movimento de câmera | {movimento(p)} |", f"| Iluminação | {LUZ.get(p['cena'], '—')} |",
          f"| Legendas e indicadores | legenda em blocos (narração); " + ('; '.join(txt) if txt else 'sem textos extras') + ' |',
          f"| Transição de entrada | {p['transicao_entrada']} |", f"| Efeitos sonoros (proposta; animatic sem efeitos) | {p.get('som', '—')} |",
          f"| Critérios de aceitação | {p.get('aceitacao', '—')} |", '']
open(os.path.join(AQUI, 'decupagem.md'), 'w', encoding='utf-8').write('\n'.join(L) + '\n')
print('decupagem.md:', len(sb['planos']), 'planos')
