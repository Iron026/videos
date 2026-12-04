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
       'movs': [{'de_t': -2.2, 'ate_t': 2.0, 'recuo': 0.72, 'pontos': [[-3.0, 2.15], [-1.2, 2.1], [-0.3, 1.75], [-0.22, 1.0], [-0.22, -0.12]]}]}
P_B = {'variante': 'mulher_terracota', 'yaw0': PI / 2,
       'movs': [{'de_t': -2.6, 'ate_t': 2.35, 'pontos': [[-2.6, 2.3], [-1.0, 2.25], [0.25, 1.6], [0.28, 0.9], [0.28, 0.42]]}],
       'giros': [{'t': 2.45, 'yaw': 0.0, 'dur': 0.7}]}
HALL_LUZ = {'alvoLuz': [-0.3, 1.2, 1.6], 'solDir': [6, 5, 4], 'sombraTam': 4, 'sombraLonge': 30, 'sol': 1.2, 'env': 0.75, 'contra': 0.35, 'ceu': 0.35,
            'luzCabine': 0.9, 'pontuais': [{'pos': [-0.3, 2.45, 2.05], 'i': 1.6, 'dist': 5}, {'pos': [-1.8, 2.45, 2.05], 'i': 1.4, 'dist': 5}, {'pos': [0.0, 2.2, 0.15], 'i': 0.6, 'dist': 2.5}]}

HALL_MOD = {'corteCabine': False, 'corteX': 3.6, 'predioExt': {'x': [-7.0, 3.6], 'z': [-5.0, 5.0]}}

# ---------------- tabela de planos ----------------
# cada item: id, antes_s, cena + parâmetros (o resto vem da decupagem)
T = []
def plano(pid, cena='provisoria', antes=0.12, **kw):
    d = DEC[pid]; a = d['ancora']
    p = {'id': pid, 'inicio': {'palavra': a['palavra'].strip(',.?'), 'ocorrencia': ocorrencia_global(a['palavra'], d['ini']), 'antes_s': antes},
         'cena': cena, 'objetivo': d['descricao'], 'transicao_entrada': kw.pop('transicao', 'corte')}
    p.update(kw); T.append(p); return p

plano('S01', 'elevador', antes=0.0, transicao='abertura', cabine={'x': 0, 'portas': [[0, 1]]}, pessoas=[P_A, P_B], indicador=True, luz=HALL_LUZ,
      modelo=HALL_MOD,
      camera={'fov': 64, 'chaves': [{'pos': [0.8, 1.62, 2.86], 'alvo': [-0.2, 1.0, 0.5]}, {'pos': [0.7, 1.6, 2.84], 'alvo': [-0.08, 1.02, 0.4]}]})
plano('S02', 'provisoria', antes=0.08)
plano('S03', 'provisoria')
plano('S04', 'provisoria')
plano('S05', 'provisoria')
plano('S06', 'provisoria')
plano('S07', 'provisoria')
plano('S08', 'provisoria')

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
    plano(sid, 'elevador', antes=antes, cabine={'viagem': v}, luz=luz, poc_v2=pid, **q)

for sid in [f'S{k:02d}' for k in range(14, 44)]:
    plano(sid, 'provisoria')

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
    'modulos': ['../modelos/elevador_v2.js', '../modelos/v2/base.js', '../modelos/v2/texturas.js', '../modelos/v2/pessoas.js', '../modelos/v2/cargas.js', 'cenas_extra.js'],
    'revisao_usuario': [],
    'planos': T,
}
json.dump(sb, open(f'{AQUI}/storyboard.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(T), 'planos')
