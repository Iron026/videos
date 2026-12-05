"""Validação científica das cenas NOVAS do EP04 completo (bancada didática, guincho, forças, energia, viagens).

Duas camadas:
  1. storyboard.json × ciencia/modelo.json: cada seta, rótulo de massa/força, carga e viagem é conferido contra o modelo
     (nada de número digitado à mão: tudo tem de bater com m·g dos valores do modelo).
  2. quadros renderizados: o motor registra o início e o fim de cada seta na tela (caixas 'seta:<N>N'); medimos o
     comprimento em pixels e conferimos que setas do MESMO plano têm comprimentos proporcionais às forças (mesma escala).

Uso (na pasta infra_v2):  python3 ../episodio_04_elevador/producao/validacao_ciencia.py [--sem-render]
Saída: producao/saida/validacao_ciencia.json + resumo no terminal. Código de saída 1 se algum item falhar.
"""
import json, os, re, subprocess, sys, tempfile

AQUI = os.path.dirname(os.path.abspath(__file__))
R = os.path.dirname(AQUI)
INFRA = os.path.normpath(os.path.join(R, '..', 'infra_v2'))
mod = json.load(open(f'{R}/ciencia/modelo.json', encoding='utf-8'))
sb = json.load(open(f'{AQUI}/storyboard.json', encoding='utf-8'))
sbr = json.load(open(f'{AQUI}/storyboard_resolvido.json', encoding='utf-8'))
V = {k: v['v'] for k, v in mod['valores'].items()}
G, M_CAB, M_CP = V['g'], V['m_cabine'], V['m_contrapeso']
PALETE = 400.0
ESCALA = 2.0 / 17658                      # m por N (bancada.js)
itens = []
sys.path.insert(0, os.path.join(INFRA, 'ciencia'))
import acionamento                         # física geral do acionamento (infra_v2/ciencia/acionamento.py)
from base import Testes


def item(nome, ok, det=''):
    itens.append({'item': nome, 'ok': bool(ok), 'detalhe': det})


def kg_de(txt):
    m = re.fullmatch(r'\+?\s*([\d.]+) kg( a mais)?', txt.strip())
    return float(m.group(1).replace('.', '')) if m else None


def texto_aviso(a):
    return a if isinstance(a, str) else a['texto']


def n_de(txt):
    m = re.fullmatch(r'([\d.]+) N', txt.strip())
    return float(m.group(1).replace('.', '')) if m else None


# ---------------- camada 1: storyboard × modelo ----------------
bjs = open(f'{AQUI}/bancada.js', encoding='utf-8').read()
m = re.search(r"ESCALA_N = 2\.0 / (\d+)", bjs)
item('escala única das setas = 2,0 m ↔ 17.658 N (bancada.js)', m and int(m.group(1)) == round((M_CAB + V['m_carga_nominal']) * G), m.group(0) if m else 'não encontrada')
cor_res = re.search(r"COR_RESULTANTE = '(#[0-9a-f]+)'", bjs).group(1)
cor_en = re.search(r"COR_ENERGIA = '(#[0-9a-f]+)'", open(f'{AQUI}/cenas_extra.js', encoding='utf-8').read()).group(1)
item('força resultante com cor própria (≠ ciano da energia elétrica)', cor_res.lower() != cor_en.lower(), f'resultante {cor_res} × energia {cor_en}')

for p in sb['planos']:
    if p['cena'] != 'bancada':
        continue
    pid, B = p['id'], p['bancada']
    rigs = [dict(B, dy=0)] + B.get('empilhar', [])
    estado = []
    for r in rigs:
        n_pal = len(r.get('cargas', []))
        estado.append({'cab': M_CAB + PALETE * n_pal, 'cp': M_CP if r.get('contrapeso') else 0.0, 'guincho': bool(r.get('guincho'))})
    suf = lambda anc: (int(re.search(r'(\d)', anc.split('.')[0]).group(1)) - 1) if re.search(r'\d', anc.split('.')[0]) else 0
    # setas
    for i, s in enumerate(p.get('setas3d', [])):
        e = estado[suf(s['ancora'])]
        if s.get('dinamica') == 'aceleracao':
            mm = s['massa_movimento']; esp = e['cab'] + e['cp'] + V['inercia_eq']
            item(f'{pid} seta{i}: massa em movimento = cabine + carga + contrapeso + inércia_eq', abs(mm - esp) < 1e-6, f'{mm} kg × esperado {esp} kg')
            item(f'{pid} seta{i}: parcela constante = atrito do modelo', abs(s['forca'] - V['atrito']) < 1e-6, f"{s['forca']} N")
            item(f'{pid}: lados equilibrados durante o movimento (só inércia e perdas)', abs(e['cab'] - e['cp']) < 1e-6, f"cabine {e['cab']} × contrapeso {e['cp']}")
            mv = B['movimento']
            item(f'{pid}: aceleração e velocidade da bancada dentro dos limites do modelo', mv['a'] <= V['a_max'] and mv['v'] <= V['v_max'], f"a {mv['a']} ≤ {V['a_max']}, v {mv['v']} ≤ {V['v_max']}")
            continue
        alvo = s['ancora'].split('.')[0].rstrip('0123456789')
        if s['cor'] == 'resultante':
            esp_kg = abs(e['cab'] - e['cp'])
            lado_pesado = 'contrapeso' if e['cp'] > e['cab'] else 'cabine'
            item(f'{pid} seta{i} (resultante) = |cabine − contrapeso|', abs(s['massa_kg'] - esp_kg) < 1e-6, f"{s['massa_kg']} kg × {esp_kg} kg")
            item(f'{pid} seta{i} (resultante) aponta para baixo do lado mais pesado', s['dir'] == -1 and alvo == lado_pesado, f"{alvo}, dir {s['dir']}")
        elif alvo == 'cabine':
            item(f'{pid} seta{i}: peso da cabine = 1.000 kg + paletes a bordo', abs(s['massa_kg'] - e['cab']) < 1e-6 and s['dir'] == -1, f"{s['massa_kg']} × {e['cab']}")
        elif alvo == 'contrapeso':
            item(f'{pid} seta{i}: peso do contrapeso (presente na cena)', e['cp'] > 0 and abs(s['massa_kg'] - e['cp']) < 1e-6 and s['dir'] == -1, f"{s['massa_kg']} × {e['cp']}")
        item(f'{pid} seta{i}: força = massa × g', abs(s['forca'] - s['massa_kg'] * G) < 1e-6, f"{s['forca']} N")
    # rótulos de massa e força presos a setas ou à cabine
    setas = p.get('setas3d', [])
    for r in p.get('rotulos', []):
        kg, nn = kg_de(r['texto']), n_de(r['texto'])
        if kg is None and nn is None:
            continue
        anc = r['ancora']
        if anc.startswith('seta'):
            s = setas[int(re.match(r'seta(\d+)', anc).group(1))]
            ok = (kg is not None and abs(kg - s['massa_kg']) < 1e-6) or (nn is not None and abs(nn - round(s['forca'])) < 1e-6)
            item(f"{pid} rótulo '{r['texto']}' corresponde à seta {anc}", ok, f"seta {s['massa_kg']} kg / {s['forca']:.0f} N")
        elif r['texto'].strip().startswith('+'):
            n_pal = len(p.get('pessoas', [{}])[0].get('carrinho', {}).get('paletes', [])) if p.get('pessoas') else 0
            item(f"{pid} rótulo '{r['texto']}' = paletes entrando × 400 kg", abs(kg - PALETE * n_pal) < 1e-6, f'{n_pal} palete(s)')
        else:
            e = estado[0] if not anc.startswith('contrapeso') else None
            esp = e['cab'] if e else M_CP
            item(f"{pid} rótulo '{r['texto']}' = massa atual ({anc})", abs((kg if kg is not None else nn / G) - esp) < 1e-6, f'esperado {esp}')
    # guincho: visor = m·g em velocidade constante (sem contrapeso)
    for k, rg in enumerate(rigs):
        if rg.get('guincho'):
            mc = rg.get('massa_cabine', 1800)
            item(f'{pid} guincho[{k}]: massa no visor = cabine + paletes; sem contrapeso', abs(mc - estado[k]['cab']) < 1e-6 and not rg.get('contrapeso'), f'{mc} kg')
            if rg.get('movimento'):
                item(f'{pid} guincho[{k}]: subida em velocidade constante (visor = m·g = 17.658 N)', rg['movimento']['tipo'] == 'constante', rg['movimento']['tipo'])

# continuidade das cargas: a paleteira deixa as paletes exatamente onde o plano seguinte as mostra
P = {p['id']: p for p in sb['planos']}
for a, b in [('S15', 'S16'), ('S28', 'S29')]:
    pal = P[a]['pessoas'][0]['carrinho']['paletes']; fim = P[a]['pessoas'][0]['movs'][-1]['pontos'][-1]
    pos_fim = sorted(round(-z, 4) for z in pal)          # garfos apontam para −z: z local +0,31 → z mundo −0,31
    pos_b = sorted(round(c['pos'][1], 4) for c in P[b]['bancada'].get('cargas', []))
    item(f'continuidade {a}→{b}: paletes deixadas onde o plano seguinte as mostra', pos_fim == pos_b and abs(fim[0] - 0.8) < 1e-9 and abs(fim[1]) < 1e-9, f'{pos_fim} × {pos_b}')

# viagens no prédio: regeneração só quando a gravidade favorece; carga coerente
for pid in ['S33', 'S34', 'S35']:
    p = P[pid]; n = len(p.get('cargas_cabine') or []); v = p['cabine']['viagem']
    cab = M_CAB + PALETE * n
    item(f'{pid}: cabine cheia ({cab:.0f} kg > contrapeso) descendo → motor como gerador', cab > M_CP and v['sentido'] == -1, f'{n} paletes, sentido {v["sentido"]}')
for pid in ['S26', 'S39']:
    p = P[pid]; n = len(p.get('cargas_cabine') or []); v = p['cabine']['viagem']
    item(f'{pid}: cabine vazia ({M_CAB + PALETE * n:.0f} kg < contrapeso) subindo → gravidade favorece', M_CAB + PALETE * n < M_CP and v['sentido'] == 1, f'sentido {v["sentido"]}')
p = P['S31']; n = len(p.get('cargas_cabine') or [])
item('S31: cabine + 400 kg = contrapeso (equilíbrio)', abs(M_CAB + PALETE * n - M_CP) < 1e-6, f'{n} palete(s)')
txt_reg = ' '.join(' '.join(texto_aviso(a) for a in P[i].get('avisos') or []) + ' ' + ' '.join(r['texto'] for r in P[i].get('rotulos') or []) for i in ['S32', 'S34'])
item('regeneração mostrada como motor-gerador + inversor regenerativo', 'gerador' in txt_reg and 'inversor regenerativo' in txt_reg, txt_reg)

# ---------------- camada 1b: dinâmica das viagens (massa × sentido × v × a × torque × potência × modo) ----------------
# Por que existe (prévia v8): os itens acima só conferiam "cabine > contrapeso e sentido −1" nos DADOS do S33. Nenhum
# relacionava o que a TELA afirma (rótulos de massa, setas, texto de gerador/energia) com a dinâmica da viagem, e o
# rótulo "1.400 kg" do contrapeso, sozinho na tela e projetado por cima da cabine, passou. Agora:
#   - toda cena de viagem com rótulo de massa, seta na cabine/contrapeso ou afirmação de energia TEM bloco 'fisica';
#   - massas do bloco = paletes desenhadas; rótulos de massa = massas do bloco; setas = sentido do movimento;
#   - o rótulo do contrapeso nunca fica sozinho: sempre junto do da cabine (a comparação é o que a cena afirma);
#   - a dinâmica é calculada em CADA quadro do plano com acionamento.estado() e tem de confirmar o que o plano afirma;
#   - controles negativos: cópias adulteradas do storyboard (e o S33 congelado da v8) TÊM de ser recusadas.
import copy

PV = mod['perfil_viagem']
FPS = sbr.get('fps') or sb.get('fps') or 30
FIS_KW = dict(g=G, atrito=V['atrito'], inercia_eq=V['inercia_eq'], r_polia=V['r_polia'], eta=V['rendimento'])
RE_SOMA = re.compile(r'([\d.]+) \+ ([\d.]+) kg')
PALAVRAS_ENERGIA = ('gerador', 'regenera', 'energia volta', 'devolv')
EXTRAS_ENERGIA = ('energia_motor', 'energia_predio')
TEMPOS = {p['id']: (p['q0'] / FPS, (p['q0'] + p['quadros'] - 1) / FPS) for p in sbr['planos']}
num = lambda x: float(x.replace('.', ''))
raiz = lambda anc: anc.split('.')[0]


def textos(p):
    return [texto_aviso(a) for a in p.get('avisos') or []] + [r['texto'] for r in p.get('rotulos') or []]


def eh_rotulo_massa(r):
    return raiz(r['ancora']) in ('cabine', 'contrapeso') and (kg_de(r['texto']) is not None or RE_SOMA.fullmatch(r['texto'].strip()) is not None)


def janela(r, dur):        # intervalo (tempo local) em que o rótulo está inteiro na tela (mesma regra de desenharRotulos)
    return r.get('de_s', 0) + 0.35, (r['ate_s'] if 'ate_s' in r else dur)


def verificar_viagens(planos, tempos):
    """Devolve [(nome, ok, detalhe)] para os planos de viagem da cabine no prédio."""
    out = []
    add = lambda n, ok, d='': out.append((n, bool(ok), d))
    for p in planos:
        pid, via = p['id'], (p.get('cabine') or {}).get('viagem')
        if p.get('cena') != 'elevador' or not via:
            continue
        rm = [r for r in p.get('rotulos') or [] if eh_rotulo_massa(r)]
        setas = [s_ for s_ in (p.get('setas') or {}).get('itens', []) if raiz(s_['ancora']) in ('cabine', 'contrapeso')]
        energia = p.get('extra') in EXTRAS_ENERGIA or any(w in t.lower() for t in textos(p) for w in PALAVRAS_ENERGIA)
        F = p.get('fisica')
        if not (rm or setas or energia or F):
            continue
        add(f'{pid}: viagem com massa/seta/energia na tela declara bloco físico', F is not None, 'sem bloco fisica' if F is None else F.get('afirma', '?'))
        if F is None:
            continue
        n = len(p.get('cargas_cabine') or [])
        add(f'{pid}: bloco físico = 1.000 kg + {n} palete(s) desenhada(s) × contrapeso {M_CP:.0f} kg',
            abs(F['m_cabine'] - (M_CAB + PALETE * n)) < 1e-6 and abs(F['m_contrapeso'] - M_CP) < 1e-6, f"{F['m_cabine']} × {F['m_contrapeso']} kg")
        # rótulos de massa = massas do bloco
        for r in rm:
            t, lado = r['texto'].strip(), raiz(r['ancora'])
            m = RE_SOMA.fullmatch(t)
            if lado == 'cabine' and m:
                a, b = num(m.group(1)), num(m.group(2))
                ok = abs(a - M_CAB) < 1e-6 and abs(b - PALETE * n) < 1e-6 and abs(a + b - F['m_cabine']) < 1e-6
                add(f"{pid}: rótulo '{t}' = cabine vazia + carga a bordo", ok, f"{a:.0f} + {b:.0f} × {M_CAB:.0f} + {PALETE * n:.0f}")
            elif lado == 'cabine':
                add(f"{pid}: rótulo '{t}' = massa total da cabine", not t.startswith('+') and abs(kg_de(t) - F['m_cabine']) < 1e-6, f"esperado {F['m_cabine']:.0f} kg")
            else:
                add(f"{pid}: rótulo '{t}' = massa do contrapeso", abs(kg_de(t) - F['m_contrapeso']) < 1e-6, f"esperado {F['m_contrapeso']:.0f} kg")
        # somas escritas em avisos ("cabine cheia: 1.000 + 800 kg"): parcelas = cabine vazia + carga desenhada
        for t in [texto_aviso(a_) for a_ in p.get('avisos') or []]:
            for m in RE_SOMA.finditer(t):
                a, b = num(m.group(1)), num(m.group(2))
                add(f"{pid}: aviso '{t}' = cabine vazia + carga a bordo", abs(a - M_CAB) < 1e-6 and abs(b - PALETE * n) < 1e-6, f"{a:.0f} + {b:.0f} × {M_CAB:.0f} + {PALETE * n:.0f}")
        # o rótulo do contrapeso nunca fica sozinho: em todo instante em que ele está inteiro, o total da cabine também está
        t0, t1 = tempos[pid]; dur = t1 - t0 + 1 / FPS
        jc = [janela(r, dur) for r in rm if raiz(r['ancora']) == 'cabine' and not RE_SOMA.fullmatch(r['texto'].strip())]
        jp = [janela(r, dur) for r in rm if raiz(r['ancora']) == 'contrapeso']
        if jp:
            sos = [round(k / 20, 2) for k in range(int(dur * 20) + 1) if any(a <= k / 20 <= b for a, b in jp) and not any(a <= k / 20 <= b for a, b in jc)]
            add(f'{pid}: rótulo do contrapeso sempre acompanhado do total da cabine', not sos, f'sozinho em {sos[0]}–{sos[-1]} s' if sos else '')
        # dinâmica quadro a quadro
        sent = via['sentido']; base = via.get('base', 0.0 if sent > 0 else PV['distancia_m'])
        ser = acionamento.serie(PV['x_m'], PV['fps'], sent, base, via['tau_em_t0'] + t0, via['tau_em_t0'] + t1, 1 / FPS)
        est = [acionamento.estado(F['m_cabine'], F['m_contrapeso'], v, a, **FIS_KW) for _, _, v, a in ser]
        mov = [(s_, e) for s_, e in zip(ser, est) if e['modo'] != 'parado']
        Ps = [e['P_mec'] for e in est]; vs = [s_[2] for s_ in ser]; as_ = [s_[3] for s_ in ser]
        resumo = (f"Δm {F['m_cabine'] - F['m_contrapeso']:+.0f} kg · v {min(vs):+.2f}…{max(vs):+.2f} m/s · a {min(as_):+.2f}…{max(as_):+.2f} m/s² · "
                  f"F {min(e['F'] for e in est):+.0f}…{max(e['F'] for e in est):+.0f} N · T {min(e['torque'] for e in est):+.0f}…{max(e['torque'] for e in est):+.0f} N·m · "
                  f"P {min(Ps):+.0f}…{max(Ps):+.0f} W · modos {sorted(set(e['modo'] for e in est))}")
        # setas presas aos objetos: sentido do movimento (cabine = sinal de v; contrapeso = oposto)
        sv = {(1 if s_[2] > 0 else -1) for s_, _ in mov}
        for k, s_ in enumerate(setas):
            esp = None if len(sv) != 1 else (next(iter(sv)) if raiz(s_['ancora']) == 'cabine' else -next(iter(sv)))
            add(f"{pid}: seta {k} ({raiz(s_['ancora'])}) no sentido do movimento", esp is not None and s_['dir'] == esp, f"dir {s_['dir']} × esperado {esp}")
        af = F.get('afirma')
        if af == 'regeneracao':
            add(f'{pid}: cabine em movimento no plano inteiro (regeneração exige movimento)', len(mov) == len(est), f'{len(est) - len(mov)} quadros parados')
            add(f'{pid}: motor como GERADOR com regeneração sustentada em todos os quadros', mov and all(e['modo'] == 'gerador' and e['regen_sustentada'] for _, e in mov), resumo)
            if mov:
                e = min((e for _, e in mov), key=lambda e: abs(e['F_inercia']))
                add(f'{pid}: potência devolvida à instalação (v constante) = |P|·η', e['P_eletrica'] < 0, f"P_mec {e['P_mec']:+.0f} W → rede {e['P_eletrica']:+.0f} W (η {V['rendimento']})")
        elif af == 'gravidade_favorece':
            add(f'{pid}: o lado mais pesado desce (a gravidade entrega potência ao eixo)', mov and all(e['lado_pesado_desce'] and e['P_gravidade_ao_eixo'] > 0 for _, e in mov), resumo)
        elif af == 'equilibrio':
            add(f'{pid}: lados equilibrados (força gravitacional resultante nula, sem regeneração sustentada)',
                all(abs(e['F_grav']) < 1e-6 and not e['regen_sustentada'] for e in est), resumo)
        elif af == 'sem_afirmacao':
            add(f'{pid}: dinâmica calculada (o plano não afirma regime de energia)', True, resumo)
        else:
            add(f'{pid}: afirmação física conhecida', False, f'afirma = {af!r}')
        add(f'{pid}: energia devolvida / motor-gerador só em plano cuja física afirma regeneração', not energia or af == 'regeneracao',
            f"extra {p.get('extra')}, afirma {af}")
    return out


for n_, ok_, d_ in verificar_viagens(sb['planos'], TEMPOS):
    item(n_, ok_, d_)

# testes gerais do acionamento (com controles negativos de física pura), com os valores do modelo deste episódio
TA = acionamento.testes(Testes('acionamento'), g=G, atrito=V['atrito'], inercia_eq=V['inercia_eq'], r=V['r_polia'], eta=V['rendimento'])
for it in TA.itens:
    item('acionamento: ' + it['nome'], it['ok'], f"{it['obtido']:.3f} × {it['esperado']:.3f}" if 'obtido' in it else it.get('nota', ''))

# controles negativos sobre o STORYBOARD: cada adulteração tem de produzir ao menos uma falha
def mutar(pid, f):
    pl = copy.deepcopy(sb['planos']); f(next(x for x in pl if x['id'] == pid)); return pl


def _uma_palete(q, corrigir_fisica=True):
    q['cargas_cabine'] = q['cargas_cabine'][:1]
    if corrigir_fisica:
        q['fisica']['m_cabine'] = M_CAB + PALETE; q['fisica']['m_carga'] = PALETE
    for r in q.get('rotulos') or []:          # rótulos coerentes com a carga adulterada: só a física pode recusar
        if raiz(r['ancora']) == 'cabine' and RE_SOMA.fullmatch(r['texto'].strip()): r['texto'] = '1.000 + 400 kg'
        elif raiz(r['ancora']) == 'cabine' and kg_de(r['texto']) is not None: r['texto'] = '1.400 kg'
    q['avisos'] = [RE_SOMA.sub('1.000 + 400 kg', a_) if isinstance(a_, str) else dict(a_, texto=RE_SOMA.sub('1.000 + 400 kg', a_['texto'])) for a_ in q.get('avisos') or []]


CONTROLES = [
    ('S33 equilibrado (1 palete: 1.400 × 1.400 kg) descendo e afirmando regeneração', mutar('S33', _uma_palete)),
    ('S34 equilibrado (1.400 × 1.400 kg) com o motor como gerador', mutar('S34', _uma_palete)),
    ('S35 equilibrado (1.400 × 1.400 kg) devolvendo energia ao prédio', mutar('S35', _uma_palete)),
    ('S31 equilibrado com o texto "motor como gerador"', mutar('S31', lambda q: q.setdefault('avisos', []).append('motor como gerador'))),
    ('S31 equilibrado afirmando regeneração', mutar('S31', lambda q: q['fisica'].update(afirma='regeneracao'))),
    ('S33 com 1 palete desenhada e bloco físico ainda em 1.800 kg', mutar('S33', lambda q: _uma_palete(q, False))),
    ('S33 cheio SUBINDO e afirmando regeneração', mutar('S33', lambda q: q['cabine']['viagem'].update(sentido=1))),
    ('S33 com "1.400 kg" no total da cabine', mutar('S33', lambda q: [r.update(texto='1.400 kg') for r in q['rotulos'] if raiz(r['ancora']) == 'cabine' and r.get('estilo') == 'valor'])),
    ('S33 com o total da cabine sumindo antes do rótulo do contrapeso', mutar('S33', lambda q: [r.update(ate_s=0.9) for r in q['rotulos'] if raiz(r['ancora']) == 'cabine'])),
    ('S33 com a seta da cabine para cima', mutar('S33', lambda q: q['setas']['itens'][0].update(dir=1))),
    ('S35 sem bloco físico', mutar('S35', lambda q: q.pop('fisica'))),
]
fx = json.load(open(f'{R}/ciencia/controles/viagens_previa_v8.json', encoding='utf-8'))
CONTROLES.append(('S33 da prévia v8 (congelado em ciencia/controles/)', [x for x in fx['planos'] if x['id'] == 'S33']))
# o mesmo S33 da v8 COM o bloco físico correto: tem de cair na regra do rótulo do contrapeso sozinho (a causa real do erro)
_v8 = copy.deepcopy(next(x for x in fx['planos'] if x['id'] == 'S33')); _v8['fisica'] = copy.deepcopy(P['S33']['fisica'])
CONTROLES.append(('S33 da prévia v8 com bloco físico correto (rótulos da v8)', [_v8]))
# o controle só conta falhas NOVAS do plano adulterado (uma falha de outro plano, já presente no storyboard real, não
# pode "aprovar" o controle — foi o que aconteceu na primeira versão destes testes)
BASE_FAL = {n_ for n_, ok_, _ in verificar_viagens(sb['planos'], TEMPOS) if not ok_}
for nome, pl in CONTROLES:
    pid_m = nome.split()[0]
    fal = [n_ for n_, ok_, _ in verificar_viagens([x for x in pl if x['id'] == pid_m], TEMPOS) if not ok_ and n_ not in BASE_FAL]
    item(f'CONTROLE NEGATIVO recusado: {nome}', len(fal) > 0, ' | '.join(fal[:3]) if fal else 'NENHUMA falha — o validador aceitou uma cena errada')

# continuidade narrativa equilíbrio → regeneração: S31 (1 palete, lados iguais) → S33 (2 paletes, cabine mais pesada
# descendo) → S34/S35 continuam A MESMA viagem do S33 (mesma carga, mesmo sentido, mesmo instante da viagem)
P31, P33 = P['S31'], P['S33']
item('continuidade S31 → S33: equilíbrio com 1 palete, depois regeneração com 2 paletes (carga visível muda junto com a massa)',
     len(P31.get('cargas_cabine') or []) == 1 and len(P33.get('cargas_cabine') or []) == 2
     and (P31.get('fisica') or {}).get('afirma') == 'equilibrio' and (P33.get('fisica') or {}).get('afirma') == 'regeneracao',
     f"S31 {len(P31.get('cargas_cabine') or [])} palete(s) {(P31.get('fisica') or {}).get('afirma')} → S33 {len(P33.get('cargas_cabine') or [])} {(P33.get('fisica') or {}).get('afirma')}")
for pid in ('S34', 'S35'):
    q = P[pid]
    item(f'continuidade S33 → {pid}: mesma viagem e mesma carga (a energia mostrada vem da descida do S33)',
         q['cabine']['viagem'] == P33['cabine']['viagem'] and len(q.get('cargas_cabine') or []) == 2 and q.get('fisica') == P33.get('fisica'),
         f"{q['cabine']['viagem']} × {P33['cabine']['viagem']}")

# ---------------- camada 2: comprimento das setas medido nos quadros ----------------
if '--sem-render' not in sys.argv:
    Q = {p['id']: p for p in sbr['planos']}
    alvo = [('S16', 0.95), ('S21', 0.95), ('S23', 0.95), ('S25', 0.95), ('S29', 0.95)]
    qs = [Q[i]['q0'] + int(f * Q[i]['quadros']) for i, f in alvo]
    with tempfile.TemporaryDirectory() as td:
        out = subprocess.run(['node', 'ferramentas/captura.mjs', 'quadros', 'projeto=/episodio_04_elevador/producao/&perfil=previa', td, ','.join(map(str, qs)), '-', 'png'],
                             cwd=INFRA, capture_output=True, text=True, timeout=900).stdout
    linhas = [json.loads(l) for l in out.splitlines() if l.startswith('{"q"')]
    for ln in linhas:
        st = [c for c in ln.get('caixas', []) if str(c.get('texto', '')).startswith('seta:')]
        med = [(float(c['texto'][5:-1]), c['y1'] - c['y0']) for c in st]
        if len(med) < 2:
            item(f"{ln['plano']} q{ln['q']}: setas medidas no quadro", len(med) >= 1, f'{len(med)} seta(s)')
            continue
        k_ref = max(range(len(med)), key=lambda k: med[k][0]); ref_f, ref_px = med[k_ref]
        for k, (f, px) in enumerate(med):
            if k == k_ref: continue
            esp = ref_px * f / ref_f; err = abs(px - esp) / esp
            item(f"{ln['plano']} q{ln['q']}: seta {f:.0f} N na mesma escala da de {ref_f:.0f} N (±4 %)", err <= 0.04, f'{px:.1f} px × esperado {esp:.1f} px (erro {err*100:.1f} %)')

# ---------------- camada 2b: rótulo de massa × objeto NA TELA (o erro da v8 só existia na imagem) ----------------
# O motor registra a caixa projetada da cabine e do contrapeso em cada quadro ('obj:cabine', 'obj:contrapeso') e cada
# rótulo registra a âncora e o ponto apontado. Regras, em quadros amostrados de todo plano com rótulo de massa:
#   a) o ponto apontado por um rótulo do contrapeso não cai dentro da cabine (contrapeso escondido atrás dela) e vice-versa;
#   b) o texto de um rótulo de massa não fica por cima do OUTRO objeto (≤ 15 % da área do texto);
#   c) rótulo do contrapeso inteiro na tela ⇒ total da cabine também inteiro (quando a cabine aparece).
#   Roda nos DOIS perfis (prévia e definitivo): na v9 o "1.400 kg" do contrapeso só caía sobre a cabine no 1080 — a
#   fonte arredondada em pixels fazia o rótulo trocar de lado só lá, e esta camada, que rodava só na prévia, não viu.
if '--sem-render' not in sys.argv:
    Q = {p['id']: p for p in sbr['planos']}
    alvos2 = [p['id'] for p in sb['planos'] if p.get('fisica') and any(eh_rotulo_massa(r) for r in p.get('rotulos') or [])]
    qs2 = sorted({Q[i]['q0'] + min(Q[i]['quadros'] - 1, int(f * Q[i]['quadros'])) for i in alvos2 for f in (0.12, 0.3, 0.45, 0.6, 0.75, 0.9, 0.99)})
    # objetos registram 'partes' (caixa projetada de cada peça): ponto e cobertura são medidos sobre as partes — a caixa
    # única do objeto inclui o vazio entre peças finas em close (mesmas funções de ferramentas/rotulos_perfis.py)
    sys.path.insert(0, os.path.join(INFRA, 'ferramentas')); from rotulos_perfis import dentro_obj, cobertura
    dentro = lambda pt, b: dentro_obj(pt, b)
    for perfil in ('previa', 'final'):
        with tempfile.TemporaryDirectory() as td:
            out = subprocess.run(['node', 'ferramentas/captura.mjs', 'quadros', f'projeto=/episodio_04_elevador/producao/&perfil={perfil}', td, ','.join(map(str, qs2)), '-', 'png'],
                                 cwd=INFRA, capture_output=True, text=True, timeout=3600).stdout
        linhas = [json.loads(l) for l in out.splitlines() if l.startswith('{"q"')]
        item(f'tela ({perfil}): quadros de rótulo × objeto renderizados', len(linhas) == len(qs2), f'{len(linhas)}/{len(qs2)} quadros de {alvos2}')
        ruins = {k: [] for k in 'abc'}; n_rot = 0
        for ln in linhas:
            cx = ln.get('caixas', []); obj = {c['texto'][4:]: c for c in cx if c.get('objeto')}
            rots = [c for c in cx if c.get('ancora') and raiz(c['ancora']) in ('cabine', 'contrapeso') and c['alfa'] >= 0.5
                    and (kg_de(c['texto']) is not None or RE_SOMA.fullmatch(c['texto'].strip()))]
            for c in rots:
                n_rot += 1; meu = raiz(c['ancora']); outro = 'contrapeso' if meu == 'cabine' else 'cabine'; o = obj.get(outro)
                tag = f"{ln['plano']} q{ln['q']} '{c['texto']}'"
                if o and dentro(c['ponto'], o) and not (obj.get(meu) and dentro(c['ponto'], obj[meu]) and meu == 'cabine'):
                    ruins['a'].append(tag)
                if o:
                    cob = cobertura(c, o)
                    if cob > 0.15: ruins['b'].append(f'{tag} {100 * cob:.0f} %')
            cp_inteiro = any(raiz(c['ancora']) == 'contrapeso' and c['alfa'] >= 0.99 for c in rots)
            cab_total = any(raiz(c['ancora']) == 'cabine' and c['alfa'] >= 0.99 and kg_de(c['texto']) is not None for c in rots)
            if cp_inteiro and 'cabine' in obj and not cab_total: ruins['c'].append(f"{ln['plano']} q{ln['q']}")
        item(f'tela ({perfil}): rótulo de massa não aponta para um objeto escondido atrás do outro ({n_rot} rótulos)', not ruins['a'], '; '.join(ruins['a'][:4]))
        item(f'tela ({perfil}): texto de massa não cobre o OUTRO objeto (≤ 15 %) ({n_rot} rótulos)', not ruins['b'], '; '.join(ruins['b'][:4]))
        item(f'tela ({perfil}): rótulo do contrapeso nunca sozinho (total da cabine junto)', not ruins['c'], '; '.join(ruins['c'][:6]))

ok = all(i['ok'] for i in itens)
os.makedirs(f'{AQUI}/saida', exist_ok=True)
json.dump({'ok': ok, 'total': len(itens), 'falhas': [i for i in itens if not i['ok']], 'itens': itens}, open(f'{AQUI}/saida/validacao_ciencia.json', 'w'), ensure_ascii=False, indent=1)
for i in itens:
    print(('OK   ' if i['ok'] else 'FALHA') + ' ' + i['item'] + ('' if i['ok'] and 'px' not in i['detalhe'] else '  → ' + i['detalhe']))
print(f"\n{sum(i['ok'] for i in itens)}/{len(itens)} itens aprovados")
sys.exit(0 if ok else 1)
