#!/usr/bin/env python3
"""EP05 v8 — validação matemática da demonstração com recipientes (comparação de vazões, P17–P20).
Confere, a partir de producao/storyboard.json e de ciencia/modelo.json (nada digitado aqui):
  1) as vazões dos recipientes são as do experimento do modelo (4 e 8 L/min);
  2) volume = vazão × tempo: no MESMO intervalo, V_i = Q_i·Δt/60 (L); a altura é proporcional ao volume (mesma seção);
  3) em TODO instante a razão das alturas = Q0/Q1 = 0,5 (amostrado a 30 qps, mesma fórmula linear de cenas.js);
  4) o enchimento só começa com as duas vazões já estabelecidas no estado (vazao0 = 0,4 e vazao1 = 1,0) e termina antes do fim de P20;
  5) nenhum recipiente transborda (nível ≤ 1); os textos de vazão na tela (mL/s) = Q·1000/60 (modelo).
Controles negativos: mutações que DEVEM reprovar (vazões trocadas por 4/6, enchimento antes de «oito», nível que transborda).
Uso: python3 testar.py  → resultado.json (sai 1 se algo falhar)"""
import copy, json, os, sys
AQUI = os.path.dirname(os.path.abspath(__file__)); EP = os.path.normpath(os.path.join(AQUI, '..', '..', '..'))
SB = json.load(open(os.path.join(EP, 'producao', 'storyboard.json'), encoding='utf-8'))
MOD = json.load(open(os.path.join(EP, 'ciencia', 'modelo.json'), encoding='utf-8'))
PAL = json.load(open(os.path.join(EP, 'producao', 'voz', 'palavras.json'), encoding='utf-8')); PAL = PAL.get('palavras', PAL) if isinstance(PAL, dict) else PAL
sm = lambda x: (lambda y: y * y * (3 - 2 * y))(min(1, max(0, x)))
def K(ch, t):
    if t <= ch[0][0]: return ch[0][1]
    for (t0, a), (t1, b) in zip(ch, ch[1:]):
        if t <= t1: return a + (b - a) * sm((t - t0) / max(1e-6, t1 - t0))
    return ch[-1][1]

def avaliar(sb):
    falhas = []; P = {p['id']: p for p in sb['planos']}
    R = P['P19'].get('recipientes')
    if not R: return ['sem recipientes'], {}
    exp = sorted(round(x['Q_lpm']) for x in MOD['experimento'])
    if sorted(R['vazoes_lpm']) != sorted(q for q in exp if q in (4, 8)) or R['vazoes_lpm'] != [4, 8]: falhas.append(f"vazões {R['vazoes_lpm']} ≠ experimento do modelo (4, 8)")
    dt = R['t_fim'] - R['t_ini']
    for i, q in enumerate(R['vazoes_lpm']):
        if abs(R['volume_L'][i] - q * dt / 60) > 1e-3: falhas.append(f"volume {i}: {R['volume_L'][i]} ≠ Q·Δt = {q * dt / 60:.4f} L")
    nivel = lambda i, t: min(1, max(0, (t - R['t_ini']) / dt)) * R['vazoes_lpm'][i] / max(R['vazoes_lpm']) * R['nivel_max']
    razoes = []
    for k in range(int(R['t_ini'] * 30) + 1, int(R['t_fim'] * 30) + 1):
        t = k / 30; a, b = nivel(0, t), nivel(1, t)
        if b > 1e-9: razoes.append(a / b)
        # volume em cada instante = Q·(t − t_ini)
        vol = [q * (t - R['t_ini']) / 60 for q in R['vazoes_lpm']]
        if abs(a / max(1e-12, b) - vol[0] / vol[1]) > 1e-9 and b > 1e-9: falhas.append(f't={t:.2f}: alturas fora da proporção dos volumes'); break
    if razoes and (max(razoes) - 0.5 > 1e-9 or 0.5 - min(razoes) > 1e-9): falhas.append(f'razão das alturas varia: {min(razoes):.4f}–{max(razoes):.4f}')
    oito = min((w['s'] for w in PAL if w['w'].lower().strip('.,!?') == 'oito'), key=lambda s: abs(s - 85.22))
    E = P['P18']['estado']
    if R['t_ini'] < oito: falhas.append(f"enchimento começa ({R['t_ini']}) antes de «oito» ({oito})")
    if abs(K(E['vazao0'], R['t_ini']) - 0.4) > 1e-3 or abs(K(E['vazao1'], R['t_ini']) - 1.0) > 1e-3: falhas.append('enchimento começa antes das vazões estabelecidas')
    if R['t_fim'] > P['P20']['t1'] if 't1' in P['P20'] else False: falhas.append('enchimento passa do fim de P20')
    if max(nivel(0, R['t_fim']), nivel(1, R['t_fim'])) > 1 or R['nivel_max'] > 1: falhas.append('transborda')
    ml = {round(q * 1000 / 60) for q in R['vazoes_lpm']}
    txt = [q['texto'] for q in P['P19'].get('paineis', []) if 'mL/s' in q['texto']]
    if sorted(int(x.split()[0]) for x in txt) != sorted(ml): falhas.append(f'mL/s na tela {txt} ≠ {sorted(ml)}')
    return falhas, dict(intervalo_s=round(dt, 3), volume_L=[round(q * dt / 60, 4) for q in R['vazoes_lpm']], razao_alturas=[round(min(razoes), 6), round(max(razoes), 6)],
                        nivel_final=[round(nivel(0, R['t_fim']), 4), round(nivel(1, R['t_fim']), 4)], amostras=len(razoes))

f, med = avaliar(SB)
ctrl = {}
def mut(nome, fn):
    m = copy.deepcopy(SB); fn({p['id']: p for p in m['planos']}); ff, _ = avaliar(m); ctrl[nome] = bool(ff)
def m1(P):
    for k in ('P19', 'P20'): P[k]['recipientes'] = dict(P[k]['recipientes'], vazoes_lpm=[4, 6])
def m2(P):
    for k in ('P19', 'P20'): P[k]['recipientes'] = dict(P[k]['recipientes'], t_ini=82.0)
def m3(P):
    for k in ('P19', 'P20'): P[k]['recipientes'] = dict(P[k]['recipientes'], nivel_max=1.3)
mut('vazões 4/6 (razão errada)', m1); mut('enchimento antes de «oito»', m2); mut('transborda', m3)
res = dict(passou=not f, falhas=f, medidas=med, controles_negativos=ctrl, controles_ok=all(ctrl.values()))
json.dump(res, open(os.path.join(AQUI, 'resultado.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(json.dumps(res, ensure_ascii=False, indent=1)); sys.exit(0 if res['passou'] and res['controles_ok'] else 1)
