"""Gera producao/storyboard.json (EP04 completo, 43 planos da decupagem) a partir da tabela abaixo.

Fonte dos tempos: narração completa (voz/palavras.json, 356 palavras, nada cortado). Cada plano começa na palavra-âncora
da decupagem (decupagem/decupagem_preliminar.json), convertida para ocorrência GLOBAL na narração inteira, menos `antes_s`.
Pessoas: tempos globais (a mesma definição vale nos planos vizinhos). Cabine: sempre por perfil físico.
Uso: python3 producao/gerar_storyboard.py  (depois: infra_v2/ferramentas/storyboard.py episodio_04_elevador/producao)"""
import copy, json, os, re

AQUI = os.path.dirname(os.path.abspath(__file__))
R = os.path.dirname(AQUI)
pal = json.load(open(f'{AQUI}/voz/palavras.json', encoding='utf-8'))
dec = json.load(open(f'{R}/decupagem/decupagem_preliminar.json', encoding='utf-8'))
poc = json.load(open(f'{R}/poc_v2/storyboard.json', encoding='utf-8'))
nrm = lambda w: ''.join(c for c in w.lower() if c.isalnum())
OFF_POC = 21.45            # o trecho da PoC começa em 21,45 s da narração completa

def ocorrencia_global(palavra, ini):
    occ = [i for i, w in enumerate(pal) if nrm(w['w']) == nrm(palavra)]
    k = [j for j, i in enumerate(occ) if abs(pal[i]['s'] - ini) < 0.02]
    assert k, (palavra, ini)
    return k[0] + 1

def ancora_tempo(palavra, oc):
    occ = [w for w in pal if nrm(w['w']) == nrm(palavra)]
    return occ[oc - 1]['s']

DEC = {p['id']: p for p in dec['planos']}
POC = {p['id']: p for p in poc['planos']}

# ---------------- viagens (perfil físico) ----------------
SUBIDA = {'id': 'subida', 'sentido': 1, 'tau_em_t0': 7.15 - OFF_POC}        # a mesma viagem da PoC (começa em 14,30 s)
DESCIDA = {'id': 'descida', 'sentido': -1, 'tau_em_t0': 4.50 - OFF_POC}      # idem (P4–P5)

# ---------------- pessoas (tempos globais) ----------------
PI = 3.141592653589793
P_A = {'variante': 'homem_camisa', 'carrinho': {'recuo': 0.72}, 'yaw0': PI / 2,
       'movs': [{'de_t': -2.2, 'ate_t': 2.0, 'recuo': 0.72, 'pontos': [[-1.9, 1.6], [-1.1, 1.55], [-0.4, 1.35], [-0.22, 0.8], [-0.22, -0.12]]}]}
P_B = {'variante': 'mulher_terracota', 'yaw0': PI / 2,
       # v9: começa em −3,4 s (era −2,6; fora do quadro): cruzeiro 14 % mais lento — os pés passavam de 3 %/quadro em S01 (q19)
       'movs': [{'de_t': -3.4, 'ate_t': 2.35, 'pontos': [[-1.8, 1.95], [-0.8, 1.9], [0.2, 1.4], [0.28, 0.85], [0.28, 0.42]]}],
       # v9: giro em 1,0 s (era 0,7 s): visto de cima em S02, braço e cabelo girando passavam de 3 %/quadro (q81)
       'giros': [{'t': 2.45, 'yaw': 0.0, 'dur': 1.0}]}
HALL_LUZ = {'alvoLuz': [-0.3, 1.2, 1.6], 'solDir': [6, 5, 4], 'sombraTam': 4, 'sombraLonge': 30, 'sol': 1.2, 'env': 0.75, 'contra': 0.35, 'ceu': 0.35,
            'luzCabine': 0.9, 'pontuais': [{'pos': [-0.3, 2.45, 2.05], 'i': 1.6, 'dist': 5}, {'pos': [-1.8, 2.45, 2.05], 'i': 1.4, 'dist': 5}, {'pos': [0.0, 2.2, 0.15], 'i': 0.6, 'dist': 2.5}]}

HALL_MOD = {'corteCabine': False, 'corteX': 3.6, 'predioExt': {'x': [-7.0, 3.6], 'z': [-5.0, 5.0]}}

# ---------------- tabela de planos ----------------
# cada item: id, antes_s, cena + parâmetros (o resto vem da decupagem)
T = []
def plano(pid, cena='provisoria', antes=0.12, **kw):
    if 'ancora' in kw:   # plano acrescentado à decupagem (subdivisão): âncora explícita
        w, oc = kw.pop('ancora'); ini = {'palavra': w, 'ocorrencia': oc, 'antes_s': antes}; obj = kw.pop('objetivo')
    else:
        d = DEC[pid]; a = d['ancora']; obj = kw.pop('objetivo', d['descricao'])
        ini = {'palavra': a['palavra'].strip(',.?'), 'ocorrencia': ocorrencia_global(a['palavra'], d['ini']), 'antes_s': antes}
    p = {'id': pid, 'inicio': ini, 'cena': cena, 'objetivo': obj, 'transicao_entrada': kw.pop('transicao', 'corte')}
    p.update(kw); T.append(p); return p

plano('S01', 'elevador', antes=0.0, transicao='corte', cabine={'x': 0, 'portas': [[0, 1]]}, pessoas=[P_A, P_B], indicador=True, luz=HALL_LUZ,
      modelo=HALL_MOD,
      camera={'fov': 66, 'chaves': [{'pos': [1.25, 2.42, 2.8], 'alvo': [-0.3, 0.85, 0.55]}, {'pos': [1.15, 2.38, 2.78], 'alvo': [-0.2, 0.88, 0.45]}]})
CORTE_LUZ = lambda y, **k: dict({'alvoLuz': [0, y, -0.3], 'solDir': [6, 6, 5], 'sombraTam': 5, 'sombraLonge': 40, 'sol': 2.2, 'env': 0.85, 'contra': 0.8}, **k)
MAQ_LUZ = {'alvoLuz': [-0.2, 31.8, -0.1], 'solDir': [5, 6, 6], 'sombraTam': 3.2, 'sombraLonge': 25, 'sol': 2.4, 'env': 0.9, 'contra': 0.8, 'luzCabine': 0,
           'spot': {'i': 5, 'dist': 4, 'ang': 0.5, 'pos': [0.9, 33.6, 0.9], 'alvo': [-0.1, 31.8, -0.1]}}
plano('S02', 'elevador', antes=0.08, cabine={'x': 0, 'portas': [[0.15, 1], [1.25, 0]]}, pessoas=[P_A, P_B],
      luz=CORTE_LUZ(3, luzCabine=0.9, pontuais=HALL_LUZ['pontuais']),
      # panorâmica vertical em velocidade constante (corte → corte): com a curva suave o pico era 1,5× a média e a imagem
      # andava ~30 px/quadro (salto no verificador, q91). v11: inclinação final 6,5 → 6,28 (−5 %): no 1080 a panorâmica
      # ficava no limite de estroboscopia (3 blocos a 3,05–3,3 % da largura por quadro; 1 quadro rápido).
      camera={'fov': 62, 'curva': 'linear', 'chaves': [{'pos': [3.4, 0.55, 0.55], 'alvo': [0, 2.1, 0.15]}, {'pos': [3.3, 0.5, 0.5], 'alvo': [0, 6.28, 0.1]}]})
plano('S03', 'elevador', cabine={'sequencia': [{'t_ini': 1.0, 'sentido': 1, 'base': 0}, {'t_ini': 33.0, 'sentido': -1, 'base': 27}], 't_ref': ancora_tempo('Agora', 1) - 0.12, 'escala_tempo': 20},
      avisos=['tempo acelerado ×20'], luz={'alvoLuz': [-2, 15, 0], 'solDir': [30, 45, 30], 'sombraTam': 24, 'sombraLonge': 120, 'sol': 2.5, 'env': 0.8, 'contra': 0.6},
      camera={'fov': 40, 'chaves': [{'pos': [41, 8, 43], 'alvo': [-1.5, 15.5, 0]}, {'pos': [39, 9, 44], 'alvo': [-1.5, 15.8, 0]}]})
LUZ_S04 = {'alvoLuz': [-0.3, 32.0, -0.1], 'solDir': [-1.5, 0.35, -2.5], 'sombraTam': 3, 'sombraLonge': 25, 'sol': 2.2, 'corSol': 0xffd9a8, 'env': 0.5,
           'contra': 1.1, 'corContra': 0xffe2bd, 'contraDir': [-3, 0.5, -3.5], 'ceu': 0.0, 'luzCabine': 0, 'destaque': 0, 'exposicao': 0.95,
           'spot': {'i': 4, 'dist': 4.5, 'ang': 0.55, 'pos': [0.6, 33.7, 0.7], 'alvo': [-0.3, 31.9, -0.1]}}
plano('S04', 'elevador', cabine={'x': 0}, freio=[[0, 0]],
      # v11 (pedido do usuário: "cena muito escura em 00:07"): a casa de máquinas continua com a luz quente rasante e o contraluz
      # (mesma direção e cor), mas com ambiente, exposição e um foco suave de teto sobre motor/polia/cabos — só neste plano.
      # Antes: env 0,04, exposição 0,62, sol 1,6, sem foco (motor quase em silhueta).
      luz=LUZ_S04, objetivo='Casa de máquinas com luz quente rasante e foco suave de teto: motor, polia e cabos legíveis — a expectativa de algo enorme.',
      camera={'fov': 40, 'chaves': [{'pos': [1.75, 32.35, 1.95], 'alvo': [-0.35, 32.0, -0.1]}, {'pos': [1.35, 32.28, 1.55], 'alvo': [-0.3, 32.0, -0.1]}]})
HALL_CAM0 = {'pos': [1.25, 2.42, 2.8], 'alvo': [-0.3, 0.85, 0.55]}
plano('S05', 'elevador', cabine={'x': 0, 'portas': [[0, 0]]}, pessoas=[P_A, P_B], indicador=True, luz=HALL_LUZ, modelo=HALL_MOD,
      camera={'fov': 50, 'chaves': [{'pos': [2.95, 1.66, 2.76], 'alvo': [-0.25, 1.2, 1.0]}, {'pos': [2.25, 1.6, 2.62], 'alvo': [-0.15, 1.15, 0.9]}]})
plano('S05b', 'elevador', transicao='fusao_0.5', ancora=('segredo', 1), antes=0.1, cabine={'x': 0, 'portas': [[0, 0]]}, pessoas=[P_A, P_B],
      luz=dict(HALL_LUZ, sol=1.8, pontuais=[{'pos': [-0.3, 2.45, 2.05], 'i': 0.8, 'dist': 4}, {'pos': [-1.8, 2.45, 2.05], 'i': 0.8, 'dist': 4}]), objetivo='A parede ao lado da porta "se abre": o corte revela o poço e a cabine com os passageiros.',
      camera={'fov': 50, 'chaves': [{'pos': [2.25, 1.6, 2.62], 'alvo': [-0.15, 1.15, 0.9]}, {'pos': [3.05, 1.75, 2.25], 'alvo': [-0.05, 1.2, 0.25]}]})
plano('S06', 'elevador', cabine={'viagem': SUBIDA}, pessoas=[P_A, P_B], luz=CORTE_LUZ(2.5, luzCabine=0.9),
      rotulos=[{'texto': 'elevador de tração', 'ancora': 'cabine.centro', 'de_s': 0.9, 'lado': -1, 'd': [0.27, 0.9, -0.36]}],
      camera={'fov': 48, 'chaves': [{'pos': [3.3, 1.9, 2.5], 'alvo': {'ancora': 'cabine.centro', 'd': [0, -0.1, 0]}}, {'pos': [3.1, 3.0, 2.3], 'alvo': {'ancora': 'cabine.centro', 'd': [0, 0.1, 0]}}]})
plano('S07', 'elevador', cabine={'viagem': SUBIDA}, pessoas=[P_A, P_B], luz=CORTE_LUZ(6, luzCabine=0.9),
      rotulos=[{'texto': '5 cabos de aço', 'ancora': 'cabine.topo', 'de_s': 0.5, 'lado': 1, 'd': [0, 0.55, 0.0]}],
      # posição da câmera presa ao teto da cabine (sobe com ela desde o 1º quadro). Antes era fixa no início da curva
      # suave e o teto vinha de encontro à lente (salto no verificador, q518). Mesmos pontos inicial e final de antes:
      # teto em y = x + 3,0 com x = 1,747 → 3,958 m no plano.
      # Giro total reduzido (~150° → ~55°; curva suave: lento perto do guarda-corpo, mais rápido só diante das paredes): começa quase na horizontal sobre os terminais e molas
      # e termina olhando os cabos subirem; o giro de cima para baixo inteiro em 2,2 s saltava no verificador.
      # Prévia completa: o olhar passou a ser AO LONGO do movimento (de cima para o teto, câmera subindo pelos cabos). Olhando para o
      # lado, a parede do poço a ~1–1,5 m passa a 1 m/s (velocidade real da viagem nesse trecho) = 4–7 % da largura por quadro: a
      # falha de velocidade em tela do verificador (46 q). Olhando ao longo do poço, a parede só aparece rasante (≤ ~1,5 %/quadro).
      # Câmera atrás dos cabos (lado do contrapeso), olhando para baixo e para a frente: o lado +x do poço é o corte aberto do
      # modelo e não entra no quadro; cabos, guias, paredes e guarda-corpo ficam a ≥ 0,5 m da lente (regra de proximidade;
      # do lado das portas a parede frontal ficava a 0,26 m).
      # v9: com as paredes limpas (juntas nítidas) a parede no alto do quadro passava a 3,2–3,5 %/quadro (q553–556): a câmera
      # sobe menos que antes além da cabine (+0,6 m em vez de +0,85 m no plano) e olha um pouco mais para baixo.
      camera={'fov': 56, 'chaves': [{'pos': {'ancora': 'cabine.topo', 'd': [-0.2, 0.75, -0.53]}, 'alvo': {'ancora': 'cabine.topo', 'd': [-0.1, -0.68, -0.05]}},
                                    {'pos': {'ancora': 'cabine.topo', 'd': [-0.2, 1.35, -0.53]}, 'alvo': {'ancora': 'cabine.topo', 'd': [-0.1, -0.68, 0.0]}}]})
plano('S08', 'elevador', cabine={'viagem': SUBIDA}, luz=MAQ_LUZ,
      rotulos=[{'texto': 'polia', 'ancora': 'polia_motriz', 'de_s': 0.2, 'ate_s': 1.25, 'lado': 1}, {'texto': 'motor elétrico', 'ancora': 'motor', 'de_s': 1.4, 'lado': -1}],
      camera={'fov': 42, 'chaves': [{'pos': [0.88, 32.52, 1.38], 'alvo': [-0.15, 31.94, -0.1]}, {'pos': [0.66, 32.62, 1.43], 'alvo': [-0.3, 32.04, -0.1]}, {'pos': [0.35, 32.7, 1.45], 'alvo': [-0.5, 32.15, -0.1]}]})
# S09–S13: planos aprovados da PoC V2, com os mesmos tempos relativos e as mesmas viagens (deslocadas para o tempo global)
for sid, pid in [('S09', 'P1'), ('S10', 'P2'), ('S11', 'P3'), ('S12', 'P4'), ('S13', 'P5')]:
    q = copy.deepcopy(POC[pid])
    cena_poc = q.pop('cena'); q.pop('id'); q.pop('inicio'); q.pop('objetivo', None)
    v = q.pop('viagem'); v = dict(v, tau_em_t0=round(v['tau_em_t0'] - OFF_POC, 6))
    if 'revelacao_t' in q: q['revelacao_t'] = round(q['revelacao_t'] + OFF_POC, 6)
    q['transicao'] = q.pop('transicao_entrada', 'corte')
    antes = POC[pid]['inicio'].get('antes_s', 0.1)
    luz = {'maquina': {'alvoLuz': [-0.2, 31.8, -0.1], 'solDir': [5, 6, 6], 'sombraTam': 3.2, 'sombraLonge': 25, 'sol': 2.4, 'env': 0.9, 'contra': 0.8, 'destaque': 0, 'luzCabine': 0,
                       'spot': {'i': 5, 'dist': 4, 'ang': 0.5, 'pos': [0.9, 33.6, 0.9], 'alvo': [-0.1, 31.8, -0.1]}},
           'descida_ao_contrapeso': {'alvoLuz': [0, 19, -0.6], 'solDir': [7, 9, 3], 'sombraTam': 6, 'sombraLonge': 40, 'sol': 2.0, 'env': 0.8, 'contra': 0.9,
                                     'spot': {'i': 9, 'dist': 5, 'ang': 0.42, 'ancora': 'contrapeso.centro', 'pos_rel': [1.9, 1.6, 1.42], 'revelacao': True}},
           'corte_lateral': {'alvoLuz': [0, 15, -0.3], 'solDir': [6, 6, 5], 'sombraTam': 5, 'sombraLonge': 40, 'sol': 2.2, 'env': 0.85, 'contra': 0.8},
           'tres_quartos': {'alvoLuz': [0, 14.5, -0.5], 'solDir': [6, 8, -2], 'sombraTam': 5, 'sombraLonge': 40, 'sol': 2.2, 'env': 0.85, 'contra': 0.9},
           'predio_inteiro': {'alvoLuz': [-2, 15, 0], 'solDir': [30, 45, 30], 'sombraTam': 24, 'sombraLonge': 120, 'sol': 2.5, 'env': 0.8, 'contra': 0.6}}[cena_poc]
    if cena_poc == 'predio_inteiro': q['camera']['log'] = True
    if sid == 'S11':
        # v9: na 1ª aparição (0,25–0,72 s) o texto "contrapeso" ficava sobre a parede da cabine (verificador de rótulos
        # no definitivo, cobertura 94 %). Aponta para a parte do contrapeso ACIMA do teto da cabine; o texto fica no
        # vão sobre a cabine. A 2ª aparição (abaixo da cabine) não muda.
        # A cabine sobe e alcança esse vão no fim do fade: o 1º par ("cabine" e "contrapeso") sai 0,1 s antes (ate_s
        # 0,72 → 0,62), juntos como antes.
        r0, r1 = q['rotulos'][0], q['rotulos'][1]
        assert r0['texto'] == 'cabine' and r1['texto'] == 'contrapeso' and r0['ate_s'] == r1['ate_s'] == 0.72
        r1['d'] = [0, 0.75, 0]; r0['ate_s'] = r1['ate_s'] = 0.62
    plano(sid, 'elevador', antes=antes, cabine={'viagem': v}, luz=luz, poc_v2=pid, **q)

# ---------------- atos 2–3 (bancada de forças: planos S14–S25, S28–S30 — cena 'bancada', construída à parte) ----------------
ROT_VALOR = lambda txt, anc, de, lado, **k: {kk: vv for kk, vv in dict({'texto': txt, 'ancora': anc, 'de_s': de, 'lado': lado, 'estilo': 'valor'}, **k).items() if vv is not None}
# Forças (N) sempre derivadas de modelo.json; uma única escala de setas (bancada.js: 2,0 m ↔ 17.658 N)
MOD = json.load(open(f'{R}/ciencia/modelo.json', encoding='utf-8'))
VAL = {k: v['v'] for k, v in MOD['valores'].items()}
G = VAL['g']; M_CAB = VAL['m_cabine']; M_CARGA = VAL['m_carga_nominal']; M_CP = VAL['m_contrapeso']
N = lambda kg: round(kg * G, 6)
CEN = MOD['cenarios']
assert abs(CEN['c1_cheia_sem_contrapeso']['forca_resultante_N'] - N(M_CAB + M_CARGA)) < 1e-6
assert abs(CEN['c2_cheia_com_contrapeso']['forca_resultante_N'] - N(M_CAB + M_CARGA - M_CP)) < 1e-6
assert abs(CEN['c3_vazia_com_contrapeso']['forca_resultante_N'] - N(M_CAB - M_CP)) < 1e-6
assert abs(CEN['c4_400kg_equilibrio']['forca_resultante_N'] - N(M_CAB + 400 - M_CP)) < 1e-6
PALETE_KG = 400                                     # 1 palete = 400 kg (2 paletes = carga nominal de 800 kg)
assert 2 * PALETE_KG == M_CARGA
fmt_kg = lambda kg: f'{int(round(kg)):,}'.replace(',', '.') + ' kg'
fmt_N = lambda n: f'{int(round(n)):,}'.replace(',', '.') + ' N'
SETA = lambda anc, kg, dirc, cor, de, **k: dict({'ancora': anc, 'forca': N(abs(kg)), 'massa_kg': abs(kg), 'dir': dirc, 'cor': cor, 'de_s': de}, **k)
ROT = lambda txt, anc, de, lado, **k: dict({'texto': txt, 'ancora': anc, 'de_s': de, 'lado': lado}, **k)
DUAS = [{'pos': [0.0, -0.31], 'semente': 11}, {'pos': [0.0, 0.31], 'semente': 12}]      # 800 kg (mesma posição do fim da entrega)
UMA = [{'pos': [0.0, -0.31], 'semente': 21}]                                         # 400 kg
def paleteira(de_t, ate_t, paletes):
    return {'variante': 'homem_camisa', 'yaw0': PI / 2, 'carrinho': {'tipo': 'paleteira', 'recuo': 1.25, 'inclina': 0.12, 'paletes': paletes},
            'movs': [{'de_t': de_t, 'ate_t': ate_t, 'recuo': 1.25, 'pontos': [[-3.2, 2.5], [-1.2, 2.4], [0.3, 1.9], [0.78, 1.2], [0.8, 0.6], [0.8, 0.0]]}]}
BAN_LUZ = {'alvoLuz': [0, 2.4, 0], 'solDir': [5, 8, 7], 'sol': 1.85}
def CAM_FRENTE(z0, z1, y=2.5, ay=1.5, x=0.3, ax=0.1, k=1.0, dy=0.0):
    # k: afasta a câmera do alvo (mesma direção); dy: desce câmera e alvo juntos (o quadro sobe na tela).
    # Usados para manter as setas de força acima da faixa de legenda e dentro da área segura (camada 1 da validação).
    ch = [([x, y, z0], [ax, ay, 0]), ([x, y - 0.05, z1], [ax, ay - 0.03, 0])]
    return {'fov': 40, 'chaves': [{'pos': [round(a + (p - a) * k + (dy if i == 1 else 0), 4) for i, (p, a) in enumerate(zip(pos, alvo))],
                                   'alvo': [round(a + (dy if i == 1 else 0), 4) for i, a in enumerate(alvo)]} for pos, alvo in ch]}

plano('S14', 'bancada', bancada={'portas': [[0, 1]]}, luz=BAN_LUZ, avisos=['modelo didático'],
      pessoas=[paleteira(35.0, 40.75, [0.31, -0.31])],
      rotulos=[ROT_VALOR(fmt_kg(M_CAB), 'cabine.centro', 2.15, 1, d=[0, 0.5, 0])],
      camera={'fov': 40, 'chaves': [{'pos': [2.6, 2.0, 6.2], 'alvo': [0.75, 1.45, 0]}, {'pos': [2.35, 1.95, 5.5], 'alvo': [0.75, 1.4, 0]}]})
# v9: a paleteira parte 1,0 s antes (35,0 s, ainda fora do quadro): cruzeiro 17 % mais lento (q1173–1177 a 3,0–3,1 %/quadro)
plano('S15', 'bancada', bancada={'portas': [[0, 1]]}, luz=BAN_LUZ, pessoas=[paleteira(35.0, 40.75, [0.31, -0.31])],
      rotulos=[ROT_VALOR('+ ' + fmt_kg(M_CARGA), 'cabine.centro', 0.75, 1, d=[0, 0.7, 0])],
      camera={'fov': 42, 'chaves': [{'pos': [4.7, 2.5, 3.9], 'alvo': [0.75, 0.95, 0.55]}, {'pos': [4.45, 2.45, 3.6], 'alvo': [0.75, 0.95, 0.45]}]})
plano('S16', 'bancada', bancada={'portas': [[0, 1], [1.1, 0]], 'cargas': DUAS}, luz=BAN_LUZ, avisos=['modelo didático'],
      setas3d=[SETA('cabine.centro', M_CAB + M_CARGA, -1, 'papel', 1.9)],
      rotulos=[ROT(fmt_kg(M_CAB + M_CARGA), 'seta0', 2.35, 1)],
      camera=CAM_FRENTE(9.0, 8.2, y=2.3, ay=1.0, x=1.6, ax=0.55, k=1.16, dy=-0.75))
plano('S17', 'bancada', bancada={'guincho': True, 'cargas': DUAS, 'movimento': {'tipo': 'constante', 'v': 0.08, 't0': 44.5}, 'massa_cabine': M_CAB + M_CARGA},
      luz=BAN_LUZ, avisos=['experimento simplificado', 'sem contrapeso'],
      setas3d=[SETA('cabine.centro', M_CAB + M_CARGA, -1, 'papel', 0.0)],
      rotulos=[ROT(fmt_N(N(M_CAB + M_CARGA)), 'seta0', 0.3, 1)],
      camera=CAM_FRENTE(12.8, 12.0, y=3.1, ay=2.55, x=0.2, ax=-0.15, k=1.08, dy=-1.75))
plano('S18', 'bancada', bancada={'guincho': True, 'cargas': DUAS, 'movimento': {'tipo': 'constante', 'v': 0.08, 't0': 44.5}, 'massa_cabine': M_CAB + M_CARGA},
      luz=dict(BAN_LUZ, alvoLuz=[-1.0, 0.8, 0]), avisos=['peso a vencer: ' + fmt_N(N(M_CAB + M_CARGA))],
      camera={'fov': 40, 'chaves': [{'pos': [0.2, 2.0, 2.9], 'alvo': [-1.3, 0.8, -0.15]}, {'pos': [0.0, 1.95, 2.55], 'alvo': [-1.3, 0.82, -0.15]}]})
CP_ENTRA = {'entra_t': 49.0, 'de': 1.5, 'dur': 1.2}
plano('S19', 'bancada', bancada={'contrapeso': CP_ENTRA, 'cargas': DUAS}, luz=BAN_LUZ, avisos=['modelo didático'],
      rotulos=[ROT('contrapeso', 'contrapeso.centro', 0.9, -1)],
      camera=CAM_FRENTE(11.8, 11.2, y=3.5, ay=2.9, x=-0.1, ax=-0.15))
plano('S20', 'bancada', bancada={'contrapeso': CP_ENTRA, 'cargas': DUAS}, luz=BAN_LUZ, avisos=['cabos tensos dos dois lados'],
      rotulos=[ROT_VALOR(fmt_kg(M_CP), 'contrapeso.centro', 0.15, -1)],
      camera={'fov': 40, 'chaves': [{'pos': [-1.4, 4.0, 7.4], 'alvo': [-0.3, 3.35, 0]}, {'pos': [-1.1, 4.05, 6.9], 'alvo': [-0.25, 3.45, 0]}]})
plano('S21', 'bancada', bancada={'contrapeso': True, 'cargas': DUAS}, luz=BAN_LUZ,
      setas3d=[SETA('cabine.centro', M_CAB + M_CARGA, -1, 'papel', 0.15), SETA('contrapeso.centro', M_CP, -1, 'destaque', 0.35)],
      rotulos=[ROT(fmt_kg(M_CAB + M_CARGA), 'seta0.ponta', 0.5, 1, d=[0, 0.2, 0]), ROT_VALOR(fmt_kg(M_CP), 'seta1', 0.7, -1, d=[0, 0.5, 0])],
      avisos=['o contrapeso compensa o peso'],
      camera=CAM_FRENTE(10.6, 10.0, y=2.6, ay=1.5, x=-0.2, ax=-0.35, k=1.2, dy=-0.9))
# v9: "sem contrapeso" aponta para o topo da cabine de cima (antes: para cima e à esquerda da polia de cima). Na polia o
# texto cobria metade dela e encostava no aviso do topo (folga 0 px no 1080); no S23 a polia fica sob o aviso.
SC_A, SC_D, SC_SUBIR = 'cabine2.centro', [0.3, 0.55, 0], 2.2    # texto acima do ponto (sem espaço ao lado, deslizava sobre ele)
# v10: "com contrapeso" no vão entre a polia de baixo e o topo da cabine de baixo (como o "sem contrapeso" na bancada de
# cima), apontando para o cabo do lado do contrapeso, à esquerda do texto. Antes ficava logo abaixo da ponta da seta de
# 17.658 N, que encostava nele no 1080 com o enquadramento mais aberto; no 1080 o texto ocupa ~48 % da largura e não cabe
# ao lado da seta.
CC_D = [-0.75, -1.5, 0]
# comparação: duas bancadas empilhadas (formato vertical). Em cima: sem contrapeso (guincho); embaixo: com contrapeso.
EMP = {'contrapeso': True, 'cargas': DUAS, 'compacta': True, 'empilhar': [{'dy': 7.6, 'guincho': True, 'compacta': True, 'cargas': DUAS, 'massa_cabine': M_CAB + M_CARGA}]}
SET_EMP = lambda de_cima, de_baixo: [SETA('cabine2.centro', M_CAB + M_CARGA, -1, 'resultante', de_cima, papel='resultante sem contrapeso'),
                                     SETA('cabine.centro', M_CAB + M_CARGA - M_CP, -1, 'resultante', de_baixo, papel='resultante com contrapeso')]
CAM_EMP = lambda z0, z1, dy=0.0: {'fov': 40, 'chaves': [{'pos': [0.45, 6.9 + dy, z0], 'alvo': [0.45, 6.8 + dy, 0]}, {'pos': [0.45, 6.9 + dy, z1], 'alvo': [0.45, 6.8 + dy, 0]}]}
plano('S22', 'bancada', bancada=EMP, luz=dict(BAN_LUZ, alvoLuz=[0, 6.5, 0], sombraTam=10), avisos=['força que o motor precisa vencer'],
      setas3d=SET_EMP(0.35, 99), setas_espessura=1.7,
      rotulos=[ROT('sem contrapeso', SC_A, 0.2, 1, d=SC_D, subir=SC_SUBIR, fixo=True), ROT('com contrapeso', 'polia', 0.2, 1, d=CC_D, fixo=True),
               ROT(fmt_kg(M_CAB + M_CARGA), 'seta0', 1.75, 1)],
      # v10: enquadramento ~12 % mais aberto e 0,44 m mais alto (S22 e S23): a viga do pórtico de cima (topo y 14,2) e a polia
      # de cima (topo 13,6) ficavam sob o aviso do topo (faixa 8–12,5 % da altura). Agora viga ≥ 14,6 % e polia ≥ 16 % da
      # altura; no S23 a ponta da seta de 3.924 N fica acima de 86 % (área segura). O fim do S22 = início do S23 (antes o
      # corte também saltava 0,75 m na altura da câmera); o S23 abre devagar em vez de fechar.
      camera=CAM_EMP(26.6, 26.0, dy=0.44))
# S23: abertura da v11 (0,4 m) + deriva diagonal de 0,2 m em x e y, em velocidade constante. Ver o comentário no plano.
DERIVA_S23 = 0.2
CAM_S23 = CAM_EMP(26.0, 26.4, dy=0.44)
CAM_S23['chaves'][1] = {k: [v[0] + DERIVA_S23, v[1] + DERIVA_S23, v[2]] for k, v in CAM_S23['chaves'][1].items()}
plano('S23', 'bancada', bancada=EMP, luz=dict(BAN_LUZ, alvoLuz=[0, 6.5, 0], sombraTam=10), avisos=['mesma escala de força'],
      setas3d=SET_EMP(-1, 0.45), setas_espessura=1.7,
      rotulos=[ROT('sem contrapeso', SC_A, -1, 1, d=SC_D, subir=SC_SUBIR, fixo=True), ROT('com contrapeso', 'polia', -1, 1, d=CC_D, fixo=True),
               ROT(fmt_kg(M_CAB + M_CARGA), 'seta0', -1, 1), ROT(fmt_N(N(M_CAB + M_CARGA)), 'seta0.ponta', 1.2, -1),
               ROT(fmt_kg(M_CAB + M_CARGA - M_CP), 'seta1', 0.9, 1), ROT(fmt_N(N(M_CAB + M_CARGA - M_CP)), 'seta1.ponta', 1.3, -1)],
      # v11: deriva em velocidade constante (curva linear), como no S02. Com a curva suave a câmera partia do repouso logo
      # após o corte (≈ 0,2 px/quadro no 1080) e a borda clara da viga avançava em degraus (padrão alternado no definitivo).
      # v11b: + deriva diagonal de 0,2 m (x e y), mantendo a abertura de 0,4 m. Com só a abertura, a diferença entre quadros
      # (0,07–0,25 em cinza 270×480) ficava em cima do limiar 0,15 do detector de quadros repetidos: a v11 passou por 0,003 e o
      # re-render da v11b reprovou (q1802–1810) só pela codificação. Abrir mais (1,3 m) resolvia isso, mas no fim do plano os
      # rótulos "com contrapeso" e "400 kg" se encostavam (24 pares). A deriva desloca a imagem inteira sem mudar a escala:
      # os rótulos ficam no arranjo aprovado e a diferença mínima entre quadros vai a 0,233 (0 quadros rápidos, máx 1,4 %).
      camera=dict(CAM_S23, curva='linear'))
plano('S24', 'bancada', bancada={'contrapeso': True, 'portas': [[0, 0], [1.7, 0], [2.7, 1]]}, luz=BAN_LUZ, avisos=['modelo didático'],
      rotulos=[ROT_VALOR(fmt_kg(M_CAB), 'cabine.centro', 2.75, 1, d=[0, 0.5, 0])],
      camera={'fov': 40, 'chaves': [{'pos': [1.6, 1.75, 5.4], 'alvo': [0.8, 1.35, 0]}, {'pos': [1.4, 1.7, 4.7], 'alvo': [0.8, 1.32, 0]}]})
plano('S25', 'bancada', bancada={'contrapeso': True, 'portas': [[0, 1]]}, luz=BAN_LUZ, avisos=['agora o contrapeso pesa mais'],
      setas3d=[SETA('cabine.centro', M_CAB, -1, 'papel', 0.1), SETA('contrapeso.centro', M_CP, -1, 'destaque', 0.1),
               SETA('contrapeso.centro', M_CP - M_CAB, -1, 'resultante', 1.1, d=[-0.62, 0, 0.95], papel='resultante (lado do contrapeso)')],
      # v9: com o texto maior, o "1.400 kg" alcançava a seta da cabine; agora fica colado à ponta da seta do contrapeso
      rotulos=[ROT(fmt_kg(M_CAB), 'seta0', 0.4, -1), ROT_VALOR(fmt_kg(M_CP), 'seta1.ponta', 0.5, 1, afastar=0.4), ROT(fmt_kg(M_CP - M_CAB) + ' a mais', 'seta2', 1.4, -1, d=[0, 0.45, 0])],
      camera=CAM_FRENTE(10.8, 10.2, y=2.6, ay=1.5, x=-0.1, ax=-0.25, dy=-0.3))

# cruzamentos no meio do plano (τ do cruzamento: subida 14,85 s; descida 14,20 s — os mesmos da PoC)
meio = lambda pid: None
def tau_cruza(sentido, t_meio): return round((14.85 if sentido > 0 else 14.20) - t_meio, 4)
# bloco físico de cada cena de viagem (validacao_ciencia.py + extras de energia): massas que a cena AFIRMA mostrar, coerentes
# com as paletes desenhadas na cabine (400 kg cada). 'afirma' é o que a narração/cena diz que acontece; a validação calcula
# a dinâmica quadro a quadro (massa × sentido × v × a × torque × potência) e recusa o plano se a física não confirmar.
def FIS(cargas, afirma):
    return {'m_cabine': M_CAB + PALETE_KG * len(cargas or []), 'm_contrapeso': M_CP, 'm_carga': PALETE_KG * len(cargas or []), 'afirma': afirma}
# enquadramento lateral comum às demonstrações de massa (S26, S31, S33): cabine à esquerda, contrapeso à direita, os dois
# inteiros no cruzamento; o total da cabine aponta para dentro dela (à esquerda) e o contrapeso para fora (à direita).
# A soma (1.000 + carga) vai no aviso do topo: dois rótulos lado a lado não cabiam sem cobrir o outro objeto.
# v9 (amostras 1080): os rótulos de massa são 'fixo' — nunca trocam de lado; sem espaço, deslizam para dentro da área
# segura. No definitivo o "1.400 kg" do contrapeso não cabia à direita, trocava de lado e caía sobre a cabine.
CAM_MASSAS = lambda y: {'fov': 44, 'chaves': [{'pos': [9.4, y + 1.9, -1.37], 'alvo': [0.0, y, -0.72]}, {'pos': [8.9, y + 1.65, -1.32], 'alvo': [0.0, y - 0.05, -0.72]}]}
plano('S26', 'elevador', cabine={'viagem': {'sentido': 1, 'tau_em_t0': tau_cruza(1, 69.85)}}, luz=CORTE_LUZ(15), fisica=FIS([], 'gravidade_favorece'),
      objetivo='Cabine VAZIA subindo, contrapeso (mais pesado) descendo: a gravidade ajuda a cabine a subir.',
      setas={'de_s': 0.2, 'tam': 0.085, 'itens': [{'ancora': 'cabine.centro', 'd': [0, 0, 1.25], 'dir': 1, 'cor': 'papel'}, {'ancora': 'contrapeso.centro', 'd': [0, 0, -0.6], 'dir': -1, 'cor': 'destaque'}]},
      rotulos=[ROT_VALOR(fmt_kg(M_CAB), 'cabine.centro', 0.3, -1, d=[0, 0.4, -0.7], fixo=True), ROT_VALOR(fmt_kg(M_CP), 'contrapeso.centro', 1.2, 1, d=[0, -0.6, 0], fixo=True)],
      avisos=['cabine vazia: o contrapeso pesa mais'],
      # v9: enquadramento lateral das demonstrações de massa (S26, S31, S33): cabine à esquerda, contrapeso à direita. Na v8
      # o close deixava o rótulo do contrapeso sem espaço, ele virava para a esquerda e cobria a cabine (validação de tela)
      camera=CAM_MASSAS(14.55)),
plano('S27', 'elevador', cabine={'viagem': {'sentido': 1, 'tau_em_t0': tau_cruza(1, 69.85)}}, luz=MAQ_LUZ, extra='torque', freio=[[0, 1]],
      objetivo='O motor segura o movimento (torque contrário ao giro) e o freio fica pronto; velocidade limitada.',
      torque={'itens': [{'de_s': 0.25, 'sentido': 1, 'cor': 'papel', 'raio': 1.17, 'a0': 2.95, 'arco': 0.84}, {'de_s': 1.0, 'sentido': -1, 'cor': 'energia', 'raio': 1.17, 'a0': 4.95, 'arco': 0.85}]},   # metade de cima da polia: fora da faixa de legenda
      rotulos=[{'texto': 'motor segura', 'ancora': 'motor', 'de_s': 1.0, 'lado': -1}, {'texto': 'freio pronto', 'ancora': 'freio', 'de_s': 1.9, 'lado': 1, 'd': [0, 0.25, 0]}],
      avisos=['velocidade máxima: 1,0 m/s'],
      camera={'fov': 40, 'chaves': [{'pos': [1.55, 32.3, 1.3], 'alvo': [-0.2, 31.95, -0.1]}, {'pos': [1.35, 32.35, 1.15], 'alvo': [-0.25, 32.0, -0.1]}]})
plano('S28', 'bancada', bancada={'contrapeso': True, 'portas': [[0, 1]]}, luz=BAN_LUZ, pessoas=[paleteira(72.0, 76.2, [0.31])],
      rotulos=[ROT_VALOR('+ ' + fmt_kg(PALETE_KG), 'cabine.centro', 1.2, 1, d=[0, 0.7, 0])], avisos=['modelo didático'],
      camera={'fov': 42, 'chaves': [{'pos': [4.7, 2.5, 3.9], 'alvo': [0.75, 0.95, 0.55]}, {'pos': [4.45, 2.45, 3.6], 'alvo': [0.75, 0.95, 0.45]}]})
plano('S29', 'bancada', bancada={'contrapeso': True, 'cargas': UMA, 'portas': [[0, 1], [0.9, 0]]}, luz=BAN_LUZ, avisos=['diferença de peso: 0 kg'],
      setas3d=[SETA('cabine.centro', M_CAB + PALETE_KG, -1, 'papel', 0.05), SETA('contrapeso.centro', M_CP, -1, 'destaque', 0.05)],
      rotulos=[ROT(fmt_kg(M_CAB + PALETE_KG), 'seta0.ponta', 0.3, 1, d=[0, 0.15, 0]), ROT_VALOR(fmt_kg(M_CP), 'seta1', 0.45, -1, d=[0, 0.5, 0])],
      camera=CAM_FRENTE(10.6, 10.0, y=2.6, ay=1.5, x=-0.2, ax=-0.35, k=1.2, dy=-0.9))
# o motor só acelera o sistema e vence as perdas: F = (m_cab + 400 + m_cp + inércia_eq)·a(t) + atrito (modelo.json)
MOV30 = {'tipo': 'suave', 'a': 0.3, 'v': 0.2, 't0': 78.65, 'rampa': 0.25}
plano('S30', 'bancada', bancada={'contrapeso': True, 'cargas': UMA, 'movimento': MOV30}, luz=BAN_LUZ, avisos=['só inércia e perdas'],
      setas3d=[{'ancora': 'cabine.centro', 'forca': VAL['atrito'], 'dir': 1, 'cor': 'resultante', 'de_s': 0.1, 'd': [0.0, 0.0, 0.95],
                'dinamica': 'aceleracao', 'massa_movimento': M_CAB + PALETE_KG + M_CP + VAL['inercia_eq'], 'papel': 'força do motor: inércia + atrito'}],
      rotulos=[ROT('força pequena', 'seta0', 0.6, 1, d=[0, 0.1, 0])],
      camera={'fov': 40, 'chaves': [{'pos': [0.6, 3.0, 11.4], 'alvo': [0.0, 2.4, 0]}, {'pos': [0.5, 2.9, 10.6], 'alvo': [0.05, 2.35, 0]}]})
plano('S31', 'elevador', cabine={'viagem': {'sentido': 1, 'tau_em_t0': tau_cruza(1, 83.57)}}, luz=CORTE_LUZ(14.5, solDir=[6, 8, -2], contra=0.9),
      cargas_cabine=UMA, fisica=FIS(UMA, 'equilibrio'),
      objetivo='Cabine com 400 kg × contrapeso: lados equilibrados (1.400 kg × 1.400 kg) cruzando-se no poço.',
      # v9: o total da cabine fica na tela o plano inteiro (antes sumia em 1,5 s e o rótulo do contrapeso ficava sozinho)
      rotulos=[ROT_VALOR(fmt_kg(M_CAB + PALETE_KG), 'cabine.centro', 0.3, -1, d=[0, 0.4, -0.7], fixo=True), ROT_VALOR(fmt_kg(M_CP), 'contrapeso.centro', 1.2, 1, d=[0, 0.7, 0], fixo=True)],
      avisos=[f'cabine: {fmt_kg(M_CAB)[:-3]} + {fmt_kg(PALETE_KG)} = contrapeso'],
      # v9: mesmo enquadramento lateral da regeneração (S33) — cabine à esquerda, contrapeso à direita, rótulos sem cruzar
      # (na v8 o rótulo do contrapeso, sem espaço à direita, virava para a esquerda e caía em cima da cabine)
      camera=CAM_MASSAS(14.55))
plano('S32', 'elevador', cabine={'x': 0}, luz=dict(MAQ_LUZ, spot={'i': 4, 'dist': 4, 'ang': 0.55, 'pos': [-0.4, 33.4, -0.2], 'alvo': [-1.3, 32.2, -1.5]}),
      modelo={'quadroAberto': True}, ancoras_extra={'inversor': [-1.3, 32.45, -1.62]},
      rotulos=[{'texto': 'inversor', 'ancora': 'inversor', 'de_s': 0.6}], avisos=['quadro com inversor regenerativo'],
      camera={'fov': 44, 'chaves': [{'pos': [-1.0, 32.8, 0.4], 'alvo': [-1.28, 32.3, -1.55]}, {'pos': [-1.12, 32.62, 0.02], 'alvo': [-1.3, 32.3, -1.6]}]})
plano('S33', 'elevador', cabine={'viagem': {'sentido': -1, 'tau_em_t0': tau_cruza(-1, 89.83)}}, luz=CORTE_LUZ(14.2),
      cargas_cabine=DUAS, fisica=FIS(DUAS, 'regeneracao'),
      objetivo='Cabine cheia (1.000 kg + 800 kg = 1.800 kg) descendo, contrapeso (1.400 kg) subindo: a diferença de 400 kg '
               '(3.924 N) favorece o movimento.',
      setas={'de_s': 0.2, 'tam': 0.085, 'itens': [{'ancora': 'cabine.centro', 'd': [0, 0, 1.25], 'dir': -1, 'cor': 'papel'}, {'ancora': 'contrapeso.centro', 'd': [0, 0, -0.6], 'dir': 1, 'cor': 'destaque'}]},
      # v9 (correção científica): na v8 o rótulo da cabine sumia em 1,6 s e o "1.400 kg" do contrapeso, projetado por cima
      # da cabine num close, parecia ser a massa da cabine. Agora: enquadramento lateral com os dois lados inteiros (o
      # mesmo da demonstração de equilíbrio, S31), o total da cabine o plano todo, a soma no aviso e a diferença em newtons.
      # v9: total da cabine entra em 0,45 s (era 0,2): no fade-in ele ficava a 5 px do aviso do topo (cabine ainda no alto)
      rotulos=[ROT_VALOR(fmt_kg(M_CAB + 2 * PALETE_KG), 'cabine.centro', 0.45, -1, d=[0, 0.4, -0.7], fixo=True), ROT_VALOR(fmt_kg(M_CP), 'contrapeso.centro', 1.0, 1, d=[0, -0.7, 0], fixo=True)],
      avisos=[f'cabine cheia: {fmt_kg(M_CAB)[:-3]} + {fmt_kg(2 * PALETE_KG)}', {'texto': f'diferença: {fmt_kg(2 * PALETE_KG + M_CAB - M_CP)} → {fmt_N(N(2 * PALETE_KG + M_CAB - M_CP))}', 'de_s': 1.6}],
      camera=CAM_MASSAS(14.3))
DESC_33 = {'sentido': -1, 'tau_em_t0': tau_cruza(-1, 89.83)}
plano('S34', 'elevador', cabine={'viagem': DESC_33}, cargas_cabine=DUAS, fisica=FIS(DUAS, 'regeneracao'), luz=MAQ_LUZ, extra='energia_motor', modelo={'quadroAberto': True}, fluxo={'de_s': 0.35, 'crescer': 1.1},
      ancoras_extra={'inversor': [-1.3, 32.45, -1.62]},
      # v9: o texto não cabe de nenhum lado do motor e deslizava por cima do próprio ponto e da alavanca vermelha (1080):
      # sobe acima do motor, e a linha-guia desce até ele
      rotulos=[{'texto': 'motor como gerador', 'ancora': 'motor', 'de_s': 0.15, 'lado': -1, 'subir': 5}, {'texto': 'inversor', 'ancora': 'inversor', 'de_s': 1.3}],
      camera={'fov': 50, 'chaves': [{'pos': [1.2, 33.1, 1.4], 'alvo': [-0.7, 32.2, -0.8]}, {'pos': [1.0, 33.15, 1.2], 'alvo': [-0.8, 32.25, -0.9]}]})
plano('S35', 'elevador', cabine={'viagem': DESC_33}, cargas_cabine=DUAS, fisica=FIS(DUAS, 'regeneracao'), extra='energia_predio', modelo={'quadroAberto': True}, fluxo={'de_s': 0.2, 'crescer': 1.8},
      ancoras_extra={'quadro_geral': [-1.3, 1.3, -1.45]},
      luz={'alvoLuz': [-2, 15, 0], 'solDir': [30, 45, 30], 'sombraTam': 24, 'sombraLonge': 120, 'sol': 2.3, 'env': 0.8, 'contra': 0.6},
      rotulos=[{'texto': 'quadro geral', 'ancora': 'quadro_geral', 'de_s': 1.4}], avisos=['parte da energia volta ao prédio'],
      # grua em velocidade constante (pico 2/3 do da curva suave): o padrão repetitivo dos andares saltava no verificador
      camera={'fov': 34, 'curva': 'linear', 'chaves': [{'pos': [26, 29, 22], 'alvo': [-1.3, 22, -1]}, {'pos': [28.2, 22.5, 26.5], 'alvo': [-1.3, 13, -1]}]})
P_C = {'variante': 'homem_verde', 'yaw0': 1.4,
       # chega junto à parede das portas (z ≈ 1,9), longe da câmera (z ≈ 2,2–2,75): passava rente à lente (salto)
       # passo calmo (pico ≈ 1,15 m/s): começa a andar ainda fora de cena
       # prévia completa: começa 0,7 s antes (pico ≈ 0,95 m/s): a 1,15 m/s as pernas davam quadros rápidos no verificador
       # v9: começa em 93,4 s (era 94,9; mesma chegada): pico ≈ 0,66 m/s e, no trecho visível, já na rampa de desaceleração.
       # A 0,95 m/s, a 1 m da lente, cabeça e pernas passavam de 3 %/quadro (q2932–2942)
       'movs': [{'de_t': 93.4, 'ate_t': 98.85, 'pontos': [[-2.3, 1.95], [-0.6, 1.88], [0.47, 1.56]]}],
       'giros': [{'t': 98.6, 'yaw': PI, 'dur': 0.55}],
       # mão do lado do botão (0); alvo = ponta do dedo no anel (y 1,07; o dedo chegava ~5 cm acima com o alvo no centro)
       'botao': {'t': 98.83, 'mao': 0, 'alvo': [0.61, 12 + 1.02, 1.19 + 0.04], 'segura': 0.3}}
P_C2 = dict(P_C, olhar=[0, 12 + 2.48, 1.2], olhar_de=100.2)
SUB_C = {'sentido': 1, 'tau_em_t0': -95.5}
plano('S36', 'elevador', andar=4, cabine={'viagem': SUB_C}, pessoas=[P_C], indicador=True, botao_aceso=99.38, luz=dict(HALL_LUZ, alvoLuz=[-0.3, 13.2, 1.6], pontuais=[{'pos': [-0.3, 14.45, 2.05], 'i': 1.6, 'dist': 5}, {'pos': [-1.8, 14.45, 2.05], 'i': 1.4, 'dist': 5}]), modelo=HALL_MOD,
      # plano médio → aproximação até mão + botão (antes: close extremo no botão, o braço entrava pela borda do quadro e o
      # toque não aparecia). O dedo toca o anel quando ele acende (99,38 s).
      camera={'fov': 64, 'atraso_s': 1.0, 'chaves': [{'pos': [1.75, 13.85, 2.75], 'alvo': [0.3, 13.0, 1.4]}, {'pos': [1.5, 13.65, 2.45], 'alvo': [0.45, 13.03, 1.35], 'fov': 56},
                                    {'pos': [1.3, 13.5, 2.2], 'alvo': [0.52, 13.05, 1.3], 'fov': 50}]})
plano('S37', 'elevador', andar=4, cabine={'viagem': SUB_C}, pessoas=[P_C2], indicador=True, botao_aceso=99.38, luz=dict(HALL_LUZ, alvoLuz=[-0.3, 13.2, 1.6], pontuais=[{'pos': [-0.3, 14.45, 2.05], 'i': 1.6, 'dist': 5}, {'pos': [-1.8, 14.45, 2.05], 'i': 1.4, 'dist': 5}]), modelo=HALL_MOD,
      camera={'fov': 52, 'chaves': [{'pos': [1.6, 12.75, 2.8], 'alvo': [0.0, 14.2, 1.15]}, {'pos': [1.5, 12.8, 2.75], 'alvo': [0.0, 14.3, 1.15]}]})
plano('S38', 'elevador', cabine={'viagem': {'sentido': 1, 'tau_em_t0': round(8.0 - 101.83, 3)}}, fisica=FIS([], 'sem_afirmacao'), luz={'alvoLuz': [-2, 15, 0], 'solDir': [30, 45, 30], 'sombraTam': 24, 'sombraLonge': 120, 'sol': 2.5, 'env': 0.8, 'contra': 0.6},
      setas={'de_s': 0.3, 'tam': 0.06, 'itens': [{'ancora': 'cabine.centro', 'd': [0, 0, 2.2], 'dir': 1, 'cor': 'papel'}, {'ancora': 'contrapeso.centro', 'd': [0, 0, -2.2], 'dir': -1, 'cor': 'destaque'}]},
      camera={'fov': 32, 'chaves': [{'pos': [42.5, 19.5, 32.0], 'alvo': [-2.6, 16.5, -0.4]}, {'pos': [41.0, 19.8, 34.0], 'alvo': [-2.6, 16.5, -0.4]}]})
plano('S39', 'elevador', cabine={'viagem': {'sentido': 1, 'tau_em_t0': round(16.0 - 103.57, 3)}}, luz=MAQ_LUZ, fisica=FIS([], 'sem_afirmacao'),
      setas={'de_s': 0.3, 'tam': 0.075, 'itens': [{'ancora': 'polia_motriz', 'd': [0, -0.75, 0.28], 'dir': -1, 'cor': 'papel'}, {'ancora': 'polia_desvio', 'd': [0, -0.55, -0.05], 'dir': -1, 'cor': 'destaque'}]},
      avisos=['a gravidade age nos dois lados'],
      camera={'fov': 46, 'chaves': [{'pos': [1.65, 32.05, 0.95], 'alvo': [0, 31.45, -0.3]}, {'pos': [1.5, 31.95, 0.85], 'alvo': [0, 31.35, -0.32]}]})
# volta ao hall do térreo: a cabine chega (descida termina em ~109,65 s), portas abrem, CTA, as pessoas saem
DESC_FIM = {'sentido': -1, 'tau_em_t0': -80.6}
P_A2 = {'variante': 'homem_camisa', 'carrinho': {'recuo': 0.72}, 'yaw0': 0.0,
        # saída em passo normal (pico ≈ 1,3 m/s; começava em 114,75 s e chegava a ~1,5 m/s com passada longa demais)
        # prévia completa: passo calmo (pico ≈ 0,75 m/s, quem empurra carrinho carregado no fim do episódio); a 1,3 m/s as pernas perto da
        # câmera davam quadros rápidos no verificador (S43). Termina depois do fim do vídeo: sai do quadro andando.
        'movs': [{'de_t': 112.2, 'ate_t': 122.2, 'recuo': 0.72,   # 0,3 s antes (era 114,2): fora do quadro antes do fade final (q3529 reprovava no render)
                  # reto e centrado na porta (carrinho de 0,5 m numa abertura de 0,8 m) e só vira depois de sair: a curva antiga
                  # começava dentro da cabine e o carrinho/braço tocavam o painel frontal (validação v4, S43)
                  # v9: saída junto à parede das portas (z ≈ 1,8; era 2,35–2,4, a ~0,4 m do plano da câmera em z 2,78) e
                  # movimento de 112,2 a 121,8 s (era 113,9–120,7): passava rente à lente a > 3 %/quadro (q3484–3515). Tempos
                  # escolhidos por busca numérica (trajetórias de pessoas.js): sai do quadro em ≈ 117,35 s (antes do escurecimento
                  # final, 117,63 s), velocidade angular máx. 0,36 rad/s (era 0,63) e o carrinho nunca a menos de 0,68 m da mulher em movimento
                  # (na v8/v9 inicial chegava a 0,14–0,28 m: as caixas atravessavam as pernas dela na porta, q3448–3462)
                  'pontos': [[-0.25, -0.31], [-0.08, 0.3], [-0.05, 1.0], [-0.07, 1.6], [-0.35, 1.73], [-1.4, 1.8], [-3.2, 1.85]]}]}
P_B2 = {'variante': 'mulher_terracota', 'yaw0': 0.0,
        # sai pela esquerda, à frente do homem, na faixa junto à parede das portas (z ≈ 1,55; a câmera está em z ≈ 2,8).
        # Antes: saía pela direita rente à câmera (salto em S43). Começa ainda no CTA (a cena segue rodando), em passo normal
        # (pico ≈ 1,3 m/s; a 1,7 m/s numa curva fechada a passada ficava exagerada) e com a curva mais aberta.
        # prévia completa: pico ≈ 0,9 m/s (era 1,1 m/s; mesmas razões do homem acima)
        # v9: anda de 110,9 s (a porta termina de abrir em 111,0 s) a 119,0 s, até x −2,6 (fora do quadro já em x ≈ −0,5):
        # sai da cabine bem antes do carrinho (folga ≥ 0,68 m) e mais devagar de frente para a câmera (q3440–3444 a 3,2 %/quadro);
        # curva mais aberta ao virar na porta (o giro da cabeça passava de 4 %/quadro em q3407)
        'movs': [{'de_t': 110.9, 'ate_t': 119.0, 'pontos': [[0.19, 0.5], [0.12, 0.88], [0.04, 1.2], [-0.12, 1.47], [-0.5, 1.62], [-1.0, 1.66], [-2.6, 1.66]]}]}
HALL_FIM = dict(cabine={'viagem': DESC_FIM, 'portas': [[0, 0]]}, pessoas=[P_A2, P_B2], indicador=True, luz=HALL_LUZ, modelo=HALL_MOD)
plano('S40', 'elevador', **HALL_FIM, camera={'fov': 66, 'chaves': [HALL_CAM0, {'pos': [1.18, 2.4, 2.79], 'alvo': [-0.24, 0.87, 0.5]}]})
plano('S41', 'elevador', **dict(HALL_FIM, cabine={'viagem': DESC_FIM, 'portas': [[0.2, 0], [1.25, 1]]}),
      camera={'fov': 66, 'chaves': [{'pos': [1.18, 2.4, 2.79], 'alvo': [-0.24, 0.87, 0.5]}, {'pos': [1.1, 2.37, 2.78], 'alvo': [-0.18, 0.9, 0.46]}]})
# nome do canal: o 'De' de "siga o De Olho no Invisível" (o primeiro 'De' DEPOIS de 'siga'). Antes: ancora_tempo('De', 2) = 6,38 s
# (o 2º 'de' do episódio inteiro) → o nome aparecia junto com o cartão, antes da fala.
CTA = {'curta': ancora_tempo('Curta', 1), 'siga': ancora_tempo('siga', 1),
       'nome': min(w['s'] for w in pal if nrm(w['w']) == 'de' and w['s'] > ancora_tempo('siga', 1)), 'y': 0.14}
plano('S42', 'elevador', **dict(HALL_FIM, cabine={'viagem': DESC_FIM, 'portas': [[0, 1]]}), extra='cta', cta=CTA,
      camera={'fov': 66, 'chaves': [{'pos': [1.1, 2.37, 2.78], 'alvo': [-0.18, 0.9, 0.46]}, {'pos': [1.02, 2.34, 2.77], 'alvo': [-0.13, 0.92, 0.43]}]})
plano('S43', 'elevador', **dict(HALL_FIM, cabine={'viagem': DESC_FIM, 'portas': [[0, 1]]}), extra='cta', cta=CTA,
      camera={'fov': 66, 'curva': 'linear', 'chaves': [{'pos': [1.02, 2.34, 2.77], 'alvo': [-0.13, 0.92, 0.43]}, {'pos': [0.94, 2.3, 2.76], 'alvo': [-0.08, 0.95, 0.4]}]})
      # alvo final y 0,94 → 0,95 (≈0,2°): com 0,94 um canto da parede_frontal (y = 3 m) caía exatamente no plano da câmera
      # em q3519 (|w| < 5e-6) e o SwiftShader recortava errado o triângulo (concreto por cima do hall em 1 quadro)

# ---------------- ambientes (direção de arte: o mecanismo dentro de um prédio real numa cidade real) ----------------
# Todas as cenas 'elevador' recebem o entorno (modelos/v2/entorno.js: céu, bairro, ruas, vegetação, veículos, entrada
# integrada ao terreno) e os halls ambientados por andar. Planos externos ganham pedestres nas calçadas.
# A bancada (S14–S25, S28–S30) mantém o fundo neutro da identidade DE PROPÓSITO: é o experimento didático (modelo
# simplificado fora do prédio), e o fundo limpo concentra a leitura nas forças.
for _p in T:
    if _p['id'] in ('S13', 'S35', 'S38'): _p['entorno'] = {'pedestres': 8}
    # S03 é time-lapse (×20): trânsito e pedestres em tempo real contradiriam o rótulo → cidade parada (carros estacionados)
    if _p['id'] == 'S03': _p['entorno'] = {'vida': False}
    # planos da PoC (S09–S13) com viagem e setas na cabine/contrapeso: bloco físico para a validação dinâmica (só dados;
    # não muda o desenho). Cabine vazia; não afirmam regime de energia.
    if _p.get('poc_v2') and (_p.get('cabine') or {}).get('viagem'): _p['fisica'] = FIS(_p.get('cargas_cabine'), 'sem_afirmacao')

# ---------------- montagem do storyboard ----------------
base = {k: v for k, v in poc.items() if k not in ('planos', 'projeto', 'nota', 'voz', 'revisao_usuario', 'identidade')}
sb = {
    'projeto': 'episodio_04_elevador/producao',
    'nota': 'EP04 completo — prévia de produção (NÃO é o render definitivo). Narração completa e intacta (118,10 s). Padrão visual: PoC V2 aprovada. '
            'Planos S09–S13 = P1–P5 da PoC V2, mesmas viagens (deslocadas +21,45 s).',
    'voz': {'arquivo': 'voz/narracao_completa.wav', 'palavras': 'voz/palavras.json', 'atraso_s': 0.0,
            'licenca': 'ElevenLabs (narração do canal). Licença comercial A CONFIRMAR pelo usuário antes de publicar.'},
    'identidade': dict(poc['identidade'], personagem='pessoas estilizadas geradas no projeto (modelos/v2/pessoas.js), sem recursos de terceiros',
                       amostras_fundo=[], nota_amostras='definidas depois da revisão dos quadros'),
    **base,
    'modulos': ['../modelos/elevador_v2.js', '../modelos/v2/base.js', '../modelos/v2/texturas.js', '../modelos/v2/pessoas.js', '../modelos/v2/cargas.js', 'cenas_extra.js', 'bancada.js', '../modelos/v2/entorno.js', '../modelos/v2/estilo.js', '../modelos/v2/texturas_estilo.js', '../modelos/v2/coplanares.js', '../modelos/v2/transito.js', '../../infra_v2/motor/src/acionamento.js'],
    # v10: checklist da camada 5 específico do EP04 (antes: lista vazia → validar.py caía nos itens da PoC).
    'revisao_usuario': [
        'Narração intacta: legendas, cortes e ações batem com a fala em todo o episódio (nada adiantado nem atrasado)?',
        'Direção de arte: texturas limpas e simples, materiais acetinados, paleta coerente entre planos, iluminação agradável (sem sujeira nem ultrarrealismo)?',
        'Personagens simples e reconhecíveis; caminhada natural, pés sem deslizar, sem pulos de quadril (S01, S02, S36, S42, S43)?',
        'Ambientes contextualizados: rua e fachada, hall dos andares, interior da cabine, casa de máquinas — cada um reconhecível sem narração?',
        'S22/S23: a comparação "sem contrapeso" × "com contrapeso" é entendida no celular, com os rótulos longe das polias e das setas?',
        'S26, S31, S33–S35: massas, setas, estado do motor e fluxo de energia batem com a narração (equilíbrio não regenera; cabine cheia descendo regenera)?',
        'Rótulos, valores e avisos legíveis no celular (1080×1920), dentro da área segura e sem cobrir a peça que explicam?',
        'Passos, rodas, botão e portas soam no instante da ação, discretos para a distância, sem mascarar palavras?',
        'Sem música de fundo (removida na v11): voz e efeitos limpos, sem chiado constante, clique ou ruído de codificação; nenhum som que o canal detesta (whoosh, impacto, grave sintético)?',
        'Ritmo dos cortes e fusões; encerramento na conclusão científica, sem vinheta após a narração?',
    ],
    'planos': T,
}
# v9 (legibilidade em celular): números e rótulos um pouco maiores, pílula escura translúcida atrás do texto (contraste sobre
# metal, concreto ou céu) e linha-guia um pouco mais grossa. O motor só usa estes blocos quando presentes (PoC V2 intacta).
sb['formato'] = dict(sb['formato'], rotulos={'escala': 1.14, 'escala_valor': 1.12, 'fundo': 'rgba(14,18,34,0.52)', 'linha': 1.25, 'conter': True}, avisos={'escala': 1.16})
# v11b (pedido do usuário: "troca de cenas mais suave, com transição mais fluida"): todo corte seco vira fusão curta de 0,4 s
# (12 quadros), inclusive a abertura em preto do S09. O S05b mantém a fusão de 0,5 s que já tinha; o S01 abre o episódio.
# As trocas continuam nos mesmos quadros (mesmo ritmo, mesma sincronia com a narração): a fusão começa no primeiro quadro do
# plano novo e o plano anterior continua a própria animação por baixo. Os textos do plano que sai somem na primeira metade da
# fusão; texto presente nos dois planos não pisca (formato.fusao_textos_saem, só deste projeto).
# Exceções (medidas na validação da v11b):
# · continuações do MESMO plano de câmera (a primeira chave de câmera do plano = a última do anterior: S22→S23, S40→S41→S42→S43)
#   ficam em corte, que ali é invisível. Na fusão, o plano que sai continua a PRÓPRIA animação e o que entra começa a dele:
#   pessoas e carrinho em movimento apareciam duplicados por alguns quadros (S42→S43: 1 quadro rápido no detector de velocidade,
#   fantasma das pernas visível na folha); no S22→S23 as setas de força dos dois planos se sobrepunham.
# · S14→S15 (pessoa empurrando a paleteira nos dois planos, posições diferentes): fusão de 0,6 s. Com 0,4 s a troca de contraste
#   dava 1 quadro rápido (q1182); com 0,6 s, nenhum.
FUSAO = 'fusao_0.4'
CONTINUACAO = {'S23', 'S41', 'S42', 'S43'}
FUSAO_PLANO = {'S15': 'fusao_0.6'}
for k, pl in enumerate(T):
    if k > 0 and pl['transicao_entrada'] in ('corte', 'abertura') and pl['id'] not in CONTINUACAO:
        pl['transicao_entrada'] = FUSAO_PLANO.get(pl['id'], FUSAO)
sb['formato'] = dict(sb['formato'], fusao_textos_saem=True)
json.dump(sb, open(f'{AQUI}/storyboard.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(T), 'planos')
