#!/usr/bin/env python3
"""EP05 — gera producao/storyboard.json (decupagem como DADOS) a partir de:
  - voz/palavras.json (tempos REAIS das 364 palavras: a narração é a referência de tempo; nada em segundos redondos);
  - ciencia/modelo.json (todos os números e estados físicos mostrados);
  - as decisões de direção abaixo (um bloco por plano: objetivo, fenômeno, ação, câmera, luz, textos, transição, som, aceitação).
Regras: chaves em TEMPO GLOBAL (s); rótulos do motor em tempo LOCAL (de_s/ate_s); painéis em tempo global.
Saídas: producao/storyboard.json e decupagem/decupagem.md (tabela legível para revisão).
Uso: python3 -I gerar_storyboard.py
"""
import json, math, os, unicodedata

AQUI = os.path.dirname(os.path.abspath(__file__)); EP = os.path.dirname(AQUI)
PAL = json.load(open(os.path.join(AQUI, 'voz', 'palavras.json'), encoding='utf-8'))
MOD = json.load(open(os.path.join(EP, 'ciencia', 'modelo.json'), encoding='utf-8'))
nrm = lambda w: ''.join(c for c in w.lower() if c.isalnum())


def ocorrencias(p):
    return [i for i, w in enumerate(PAL) if nrm(w['w']) == nrm(p)]


def A(p, perto):
    """Âncora de plano: palavra + ocorrência mais próxima do instante aproximado `perto` (s)."""
    oc = ocorrencias(p); i = min(range(len(oc)), key=lambda k: abs(PAL[oc[k]]['s'] - perto))
    return dict(palavra=p, ocorrencia=i + 1), PAL[oc[i]]['s']


def T(p, perto, fim=False):
    """Instante real (s) da palavra mais próxima de `perto` (início; ou fim com fim=True)."""
    oc = ocorrencias(p); i = min(oc, key=lambda k: abs(PAL[k]['s'] - perto))
    return round(PAL[i]['e' if fim else 's'], 3)


# ---------------- física (do modelo; nada digitado) ----------------
EXP = {round(x['Q_lpm']): x for x in MOD['experimento']}
T4, T8 = EXP[4]['T_saida_C'], EXP[8]['T_saida_C']
PV, PI = MOD['eletrica']['verao']['P_W'], MOD['eletrica']['inverno']['P_W']
TIN = MOD['parametros']['T_in']; LIM = MOD['limiar_contato']
kT = lambda Tc: (Tc - TIN) / (T4 - TIN)          # cor térmica: 0 = 24 °C (fria) … 1 = 43,1 °C (o mais quente mostrado)
TV = [x for x in MOD['seletor'] if x['posicao'] == 'verao'][0]['T_saida_4lpm_C']
ML4, ML8 = EXP[4]['mdot_kg_s'] * 1000, EXP[8]['mdot_kg_s'] * 1000     # mL/s (ρ = 1 kg/L)
br = lambda v, d=0: f"{v:,.{d}f}".replace(',', 'X').replace('.', ',').replace('X', '.')

# ---------------- banheiro: pontos de referência (iguais a modelos/banheiro.js) ----------------
REG = [0.32, 1.12, -0.62]; MAO_REG = [0.31, 1.13, -0.545]; MAO_REG_CLOSE = [0.282, 1.1, -0.538]; CHUV = [0, 1.995, -0.26]   # close: pega embaixo/à esquerda (a cruz fica visível)
PLAFON = [1.45, 2.55, 0.2]; TORNEIRA = [1.7, 0.95, -0.55]; ESPELHO = [1.7, 1.55, -0.6]; FORA = [2.2, 0, 1.6]


def cam(*chaves, fov=40, curva=None):
    return dict(fov=fov, **({'curva': curva} if curva else {}), chaves=[[t, dict(pos=p, alvo=a, **({'fov': f} if f else {}))] for t, p, a, *r in chaves for f in [r[0] if r else None]])


def cruza(ch, valor, t0, t1, sobe=True):
    """Primeiro instante em [t0, t1] em que as chaves `ch` cruzam `valor` (mesma interpolação do motor), com 1 ms de resolução."""
    def k(t):
        if t <= ch[0][0]: return ch[0][1]
        for i in range(len(ch) - 1):
            (ta, a), (tb, b) = ch[i], ch[i + 1]
            if t <= tb: x = min(1, max(0, (t - ta) / max(1e-6, tb - ta))); return a + (b - a) * x * x * (3 - 2 * x)
        return ch[-1][1]
    n = int((t1 - t0) * 1000)
    for j in range(n + 1):
        t = t0 + j / 1000
        if (k(t) >= valor) if sobe else (k(t) < valor): return round(t, 3)
    raise ValueError('não cruza')


planos = []
def plano(id_, ancora, cena, transicao, **k):
    a, t0 = ancora
    k.setdefault('fisica', dict(grandezas=[], afirmacao='sem_afirmacao'))
    planos.append(dict(id=id_, inicio=dict(a, antes_s=k.pop('antes_s', 0.0)), cena=cena, transicao_entrada=transicao, **k))
    return t0


def rot(texto, ancora, de, ate=None, t0=0.0, **k):          # rótulo do motor: tempos locais a partir de instantes globais
    r = dict(texto=texto, ancora=ancora, de_s=round(de - t0, 3)); r.update(k)
    if ate is not None: r['ate_s'] = round(ate - t0, 3)
    return r


def painel(texto, x, y, de, ate=None, **k):
    p = dict(texto=texto, x=x, y=y, de=round(de, 3)); p.update(k)
    if ate is not None: p['ate'] = round(ate, 3)
    return p


# chaves de estado usadas em vários planos
LIGADO = dict(vazao=[[0, 1]], def_=None)

# =====================================================================================================
# P01 0,00 — "Opa! Esse banho não começou muito bem!"  (gancho: choque no registro = DEFEITO)
# =====================================================================================================
t = plano('P01', A('Opa', 0), 'banheiro', 'corte',
    objetivo='Gancho: o personagem toma banho, encosta no registro e leva um choque breve e cômico; pula para trás, cabelo em pé, preocupado.',
    fenomeno='Choque = DEFEITO (falha na instalação), não funcionamento normal. Nada de faísca no circuito.',
    camera=cam([0, [0.55, 1.5, 1.75], [0.15, 1.4, -0.25]], [3.4, [0.5, 1.48, 1.5], [0.14, 1.42, -0.2]], fov=44),   # v2: rosto de frente no choque
    personagem=dict(raiz=[[0, [0.08, 0, -0.3]], [0.95, [0.08, 0, -0.3]], [1.45, [0.12, 0, -0.02]]],
                    yaw=[[0, 0.45], [0.95, 0.45], [1.6, 0.3]], gesto1=[[0, 'segura'], [0.84, 'aberta']],
                    mao1=[[0, MAO_REG], [0.78, MAO_REG], [1.05, [0.22, 1.42, -0.1]], [2.6, [0.24, 1.3, 0.05]]],
                    mao0=[[0, [-0.12, 1.0, -0.28]], [0.85, [-0.12, 1.0, -0.28]], [1.15, [-0.06, 1.38, 0.02]], [2.6, [-0.08, 1.28, 0.08]]],
                    choque=[[0, 0], [0.1, 0], [0.18, 1], [0.7, 1], [0.84, 0]], arrepio=[[0.84, 1], [2.9, 0.4]],
                    expressoes=[[0, 'relaxado'], [0.2, 'choque'], [0.95, 'susto'], [2.3, 'preocupado']],
                    olhar=[[0, [0.45, 1.55, 1.5]], [0.95, [0.28, 1.35, -0.1]], [1.5, [0.5, 1.55, 1.5]]]),
    tracos_choque='mao1',
    estado=dict(registro=[[0, 1]], vazao=[[0, 1]], vapor=[[0, 0.35]]),
    som='choque: estalo curto de gravação real (a escolher; nada sintético) + reação; água do chuveiro (ambiente)',
    aceitacao='reação legível em ≤ 1 s; choque só enquanto a mão toca o registro; cabelo arrepiado; sem faísca no chuveiro')

# P02 3,40 — "Água e eletricidade... dentro do mesmo aparelho?"
t = plano('P02', A('Água', 3.4), 'banheiro', 'fusao_0.4', antes_s=0.12,
    objetivo='A contradição: mostrar a ÁGUA (jato) e a ELETRICIDADE (fios entrando no mesmo aparelho).',
    fenomeno='Água e fios no mesmo aparelho (o chuveiro).',
    camera=cam([3.28, [0.62, 1.68, 0.82], [0.0, 1.86, -0.3]], [7.18, [0.78, 1.66, 1.05], [0.02, 1.86, -0.3]], fov=46),   # v2: sem panorâmica — jato embaixo e fios em cima no MESMO quadro vertical
    personagem=dict(raiz=[[0, FORA]], yaw=[[0, 0]], expressoes=[[0, 'neutro']]),
    estado=dict(registro=[[0, 1]], vazao=[[0, 1]], vapor=[[0, 0.3]]),
    rotulos=[rot('água', 'chuveiro_saida', T('Água', 3.4), T('dentro', 5.19), t0=3.28, d=[0, -0.28, 0.05]),
             rot('eletricidade', 'chuveiro_fios', T('eletricidade', 4.04), T('Parece', 7.18) - 0.35, t0=3.28)],
    som='água (ambiente, contínua do plano anterior)', aceitacao='"água" e "eletricidade" legíveis e presos aos objetos certos')

# P03 7,18 — "Parece uma combinação perigosa, não é?"
t = plano('P03', A('Parece', 7.18), 'banheiro', 'corte',
    objetivo='O personagem, fora do jato, olha desconfiado para o chuveiro.', fenomeno='—',
    camera=cam([7.18, [0.6, 1.62, 1.05], [0.12, 1.62, 0.0]], [9.4, [0.55, 1.62, 0.95], [0.12, 1.64, 0.0]], fov=36),
    personagem=dict(raiz=[[0, [0.2, 0, 0.08]]], yaw=[[0, 0.45]], olhar=[[0, CHUV]], arrepio=[[0, 0.4]],
                    expressoes=[[7.18, 'desconfiado'], [8.2, 'preocupado']], cabeca=[[7.18, [0, 0, 0.08]], [8.9, [0, 0, -0.06]]],
                    mao1=[[7.18, [0.3, 1.02, 0.25]]], mao0=[[7.18, [0.12, 1.05, 0.28]]]),
    estado=dict(registro=[[0, 1]], vazao=[[0, 1]], vapor=[[0, 0.3]]),
    som='água ao fundo, mais baixa (perspectiva)', aceitacao='rosto legível; olhar dirigido ao chuveiro')

# P04 9,40 — "Mas como o chuveiro elétrico consegue transformar água fria em água quente em apenas alguns segundos?"
t = plano('P04', A('Mas', 9.4), 'banheiro', 'fusao_0.4', antes_s=0.1,
    objetivo='A pergunta: entra fria, sai quente. O personagem põe a mão no jato e sorri com a água quente.',
    fenomeno='Entrada fria × saída quente (sem números aqui).',
    camera=cam([9.3, [0.9, 1.55, 1.35], [0.05, 1.68, -0.25]], [15.66, [0.78, 1.6, 1.2], [0.05, 1.72, -0.25]], fov=42),
    personagem=dict(raiz=[[0, [0.22, 0, 0.1]]], yaw=[[0, 0.75]], olhar=[[0, CHUV], [12.4, [0.02, 1.6, -0.24]]],
                    mao0=[[9.3, [0.18, 1.05, 0.3]], [12.3, [0.18, 1.05, 0.3]], [12.9, [0.03, 1.58, -0.22]]],
                    expressoes=[[9.3, 'curioso'], [12.5, 'concentrado'], [13.7, 'feliz']]),
    estado=dict(registro=[[0, 1]], vazao=[[0, 1]], vapor=[[9.3, 0.2], [15.6, 0.6]]),
    paineis=[painel('fria', 0.8, 0.12, T('fria', 12.39), cor='fria', ancora='chuveiro_braco'),   # v6: fora da cabeça no novo enquadramento do P04
             painel('quente', 0.8, 0.3, T('quente', 13.51), cor='quente', ancora='chuveiro_saida')],   # v6: a linha-guia não cruza o rosto
    som='água; mão entrando no jato (gravação real)', aceitacao='"fria" no cano de entrada e "quente" na saída; sem número')

# P05 15,66 — "A resposta está escondida lá dentro."
t = plano('P05', A('A', 15.66), 'banheiro', 'corte',
    objetivo='Investigação: a câmera se aproxima do chuveiro; em "dentro" a tampa sai e revela o interior funcionando.',
    fenomeno='Interior do chuveiro (reconstrução didática).',
    camera=cam([15.66, [0.55, 1.88, 0.75], [0, 2.02, -0.26]], [18.0, [0.24, 2.0, 0.24], [0, 2.04, -0.26]], fov=40),
    personagem=dict(raiz=[[0, FORA]], expressoes=[[0, 'neutro']]),
    estado=dict(registro=[[0, 1]], vazao=[[0, 1]], vapor=[[0, 0.35]], raioX=[[15.72, 0], [18.28, 0.5]],   # v3: só meio curso (o interior já fica todo visível) em 2,56 s — com curso inteiro em 1,9 s a tampa andava 6,4 %/quadro (prévia v2)
                vazaoInterna=[[0, 1]], **{'def': [[0, 1]]}, energia=[[0, 1]], calor=[[0, 0.8]]),
    fisica=dict(grandezas=['estado: ligado'], afirmacao='sem_afirmacao', estado_coerente=dict(vazao=1, defo=1, contatos='fechados', energia=1)),
    som='a tampa saindo (plástico, discreto)', aceitacao='revelação motivada pela narração; peças visíveis')

# P06 18,44 — "Tudo começa quando você abre o registro."
t = plano('P06', A('Tudo', 18.44), 'banheiro', 'fusao_0.4', antes_s=0.1,
    objetivo='Close do registro: a mão abre e a água começa a sair.', fenomeno='Registro aberto → vazão.',
    camera=cam([18.34, [0.5, 1.34, -0.02], [0.31, 1.12, -0.6]], [21.09, [0.48, 1.33, -0.06], [0.31, 1.12, -0.6]], fov=40),   # v2: só o antebraço entra pela lateral
    personagem=dict(raiz=[[0, [-0.05, 0, -0.36]]], yaw=[[0, 1.4]], olhar=[[0, REG]], expressoes=[[0, 'concentrado']], gesto1=[[0, 'segura']],
                    mao1=[[0, MAO_REG_CLOSE]]),   # v3: a mão já segura a manopla desde a fusão (entrando pela lateral andava 11 %/quadro — prévia v2)
    estado=dict(registro=[[19.7, 0], [20.85, 1]], vazao=[[20.3, 0], [20.9, 0.9], [21.0, 1]], vapor=[[0, 0]]),   # giro de 1,15 s (0,64 s era rápido na tela)
    fisica=dict(grandezas=['registro', 'vazão'], afirmacao='registro_abre_vazao'),
    som='registro girando (metal) + água começando', aceitacao='a manopla gira em "abre"; a água só sai depois')

# P07 21,09 — "A água entra no chuveiro e sua pressão deforma uma pequena membrana flexível, chamada diafragma."
T_ENTRA, T_PRESS, T_DEF, T_DIAF = T('entra', 21.66), T('pressão', 23.11), T('deforma', 23.61), T('diafragma', 26.55)
t = plano('P07', A('A', 21.09), 'corte', 'fusao_0.4', antes_s=0.1,
    objetivo='Corte: a água entra, enche a câmara do diafragma e a pressão o deforma (parcialmente).',
    fenomeno='Pressão da água deforma o diafragma.',
    camera=cam([20.99, [0.5, 0.75, 3.4], [0, 0.42, 0]], [24.6, [0.3, 0.66, 1.75], [0, 0.5, 0]], [27.56, [0.24, 0.62, 1.48], [0, 0.5, 0]], fov=32),
    estado=dict(corte=[[0, 1]], vazao=[[T_ENTRA, 0], [T_ENTRA + 0.6, 1]], cheia=[[0, 0], [T_ENTRA + 0.4, 1]], jatos=[[0, 0], [T_PRESS - 0.2, 0], [T_PRESS + 0.5, 1]],
                **{'def': [[T_PRESS, 0], [T('uma', 24.18) + 0.2, 0.6]]}, energia=[[0, 0]], calor=[[0, 0]], seletor=[[0, 1]]),
    rotulos=[rot('diafragma', 'diafragma', T_DIAF, t0=20.99)],
    fisica=dict(grandezas=['vazão', 'deformação do diafragma'], afirmacao='pressao_deforma_diafragma', estado_coerente=dict(contatos='abertos', energia=0)),
    som='água entrando (borbulhar contido)', aceitacao='membrana cede só depois da água; contatos ainda abertos (folga visível)')

# P08 27,56 — "Essa membrana movimenta um mecanismo que fecha os contatos elétricos, permitindo que a corrente atravesse a resistência."
T_FECHA, T_CONT, T_CORR, T_RES = T('fecha', 29.98), T('contatos', 30.5), T('corrente', 32.52), T('resistência', 33.64)
DEF08 = [[0, 0.6], [T_FECHA, 0.6], [T_FECHA + 0.5, 1]]; T_FECHOU = cruza(DEF08, LIM, T_FECHA, T_FECHA + 0.5)
t = plano('P08', A('Essa', 27.56), 'corte', 'corte',
    objetivo='A membrana empurra o atuador; a ponte encosta nos contatos (fecha o circuito); a resistência é energizada.',
    fenomeno='Contatos fecham ⇒ corrente na resistência.',
    camera=cam([27.56, [0.24, 0.62, 1.48], [0, 0.5, 0]], [T_FECHA, [0.22, 0.44, 1.36], [0, 0.34, 0]], [34.47, [0.34, 0.36, 1.5], [0, 0.24, 0]], fov=32),
    estado=dict(corte=[[0, 1]], vazao=[[0, 1]], cheia=[[0, 1]], jatos=[[0, 1]], **{'def': DEF08},
                energia=[[0, 0], [T_FECHOU - 0.001, 0], [T_FECHOU, 1]], calor=[[0, 0], [T_FECHOU, 0], [34.47, 0.35]], seletor=[[0, 1]]),   # corrente no INSTANTE do contato (v1 só em «corrente»: 2,2 s de contato sem corrente)
    rotulos=[rot('contatos', 'contatos', T_CONT, t0=27.56), rot('resistência', 'resistencia', T_RES, t0=27.56)],
    fisica=dict(grandezas=['deformação', 'contatos', 'corrente'], afirmacao='contatos_fecham_corrente', estado_coerente=dict(limiar=LIM)),
    som='"clique" real dos contatos (gravação), discreto', aceitacao='a ponte só encosta em "fecha"; energia só depois do contato')

# P09 34,47 — "Tudo isso acontece automaticamente!"
t = plano('P09', A('Tudo', 34.47), 'corte', 'corte',
    objetivo='Plano geral do corte com tudo funcionando sozinho: água passa, aquece e sai pelo espalhador.',
    fenomeno='Funcionamento automático.', camera=cam([34.47, [0.34, 0.36, 1.5], [0, 0.24, 0]], [37.29, [0.7, 0.55, 3.7], [0, 0.32, 0]], fov=32),
    estado=dict(corte=[[0, 1]], vazao=[[0, 1]], cheia=[[0, 1]], jatos=[[0, 1]], **{'def': [[0, 1]]}, energia=[[0, 1]], calor=[[34.47, 0.3], [37.29, 0.8]], seletor=[[0, 1]]),
    fisica=dict(grandezas=['estado ligado'], afirmacao='sem_afirmacao', estado_coerente=dict(contatos='fechados', energia=1)),
    som='água pelo espalhador', aceitacao='movimento contínuo; jatos saindo')

# P10 37,29 — "Mas por que a resistência esquenta?"
t = plano('P10', A('Mas', 37.29), 'corte', 'fusao_0.4', antes_s=0.08,
    objetivo='Close na resistência aquecida (cor térmica didática, sem brilho).', fenomeno='Resistência aquece.',
    camera=cam([37.21, [0.62, 0.34, 1.3], [0, 0.17, 0]], [39.62, [0.48, 0.28, 0.98], [0, 0.17, 0]], fov=34),
    estado=dict(corte=[[0, 1]], vazao=[[0, 1]], cheia=[[0, 1]], jatos=[[0, 1]], **{'def': [[0, 1]]}, energia=[[0, 1]], calor=[[0, 0.85], [39.62, 1]], seletor=[[0, 1]]),
    fisica=dict(grandezas=['calor'], afirmacao='sem_afirmacao'), som='—', aceitacao='resistência legível; sem incandescência')

# P11 39,62 — "Dentro do metal, os elétrons interagem com a estrutura do material, transferindo energia e aumentando sua agitação térmica."
t = plano('P11', A('Dentro', 39.62), 'joule', 'fusao_0.5', antes_s=0.1,
    objetivo='Escala atômica (ilustrativa): elétrons atravessam a rede e a agitação dos íons aumenta.',
    fenomeno='Interação elétron–rede → agitação térmica.',
    camera=cam([39.52, [0.25, 0.3, 3.4], [0, 0, 0]], [47.22, [0.8, 0.2, 3.1], [0, 0, 0]], fov=36),
    estado=dict(eletrons=[[39.52, 0], [T('elétrons', 40.94), 0.2], [T('elétrons', 40.94) + 1.2, 1]], agitacao=[[0, 0.15], [T('transferindo', 43.94), 0.2], [46.9, 1]]),
    rotulos=[rot('elétrons', 'eletron', T('elétrons', 40.94), t0=39.52), rot('íons do metal', 'ion', T('estrutura', 42.46), t0=39.52)],
    paineis=[painel('agitação térmica', 0.5, 0.16, T('agitação', 45.9), cor='quente')],
    fisica=dict(grandezas=['agitação térmica'], afirmacao='joule_microscopico', nota='ilustrativo: tamanhos, velocidades e trajetórias não estão em escala'),
    som='—', aceitacao='rótulos presos; agitação cresce junto da narração')

# P12 47,22 — "Esse fenômeno é conhecido como efeito Joule: a transformação de energia elétrica em energia térmica."
t = plano('P12', A('Esse', 47.22), 'joule', 'corte',
    objetivo='Nomear o fenômeno: efeito Joule (elétrica → térmica).', fenomeno='Efeito Joule.',
    camera=cam([47.22, [0.8, 0.2, 3.1], [0, 0, 0]], [53.78, [-0.4, 0.4, 3.0], [0, 0.05, 0]], fov=36),
    estado=dict(eletrons=[[0, 1]], agitacao=[[0, 1]]),
    paineis=[painel('Efeito Joule', 0.5, 0.15, T('efeito', 48.94), cor='destaque', px=58),
             painel('energia elétrica → energia térmica', 0.5, 0.25, T('transformação', 50.4), px=40)],
    fisica=dict(grandezas=['energia'], afirmacao='joule_eletrica_em_termica'), som='—', aceitacao='nome e conversão legíveis')

# P13 53,78 — "Um chuveiro de 5.500 watts converte 5.500 joules de energia a cada segundo!"
t = plano('P13', A('Um', 53.78), 'corte', 'fusao_0.4', antes_s=0.1,
    objetivo='Potência = energia por segundo, no chuveiro funcionando.', fenomeno='5.500 W = 5.500 J/s (modelo).',
    camera=cam([53.68, [-0.6, 0.6, 3.6], [0, 0.3, 0]], [61.14, [0.6, 0.55, 3.5], [0, 0.3, 0]], fov=32),
    estado=dict(corte=[[0, 1]], vazao=[[0, 1]], cheia=[[0, 1]], jatos=[[0, 1]], **{'def': [[0, 1]]}, energia=[[0, 1]], calor=[[0, 1]], seletor=[[0, 1]]),
    paineis=[painel(f'{br(PI)} W', 0.5, 0.14, T('watts', 55.88), cor='destaque', px=60),
             painel(f'{br(PI)} J a cada segundo', 0.5, 0.23, T('joules', 58.48), px=40)],
    fisica=dict(grandezas=['potência'], afirmacao='potencia_energia_por_segundo', valores=dict(P_W=PI)),
    som='—', aceitacao='números = modelo; legíveis no celular')

# P14 61,14 — "Enquanto a água passa pela resistência, recebe grande parte dessa energia na forma de calor."
t = plano('P14', A('Enquanto', 61.14), 'corte', 'corte',
    objetivo='A água passa sobre a resistência e esquenta (partículas mudam de cor).', fenomeno='Transferência de calor para a água.',
    camera=cam([61.14, [0.62, 0.36, 1.55], [0, 0.18, 0]], [66.71, [0.4, 0.3, 1.3], [0, 0.18, 0]], fov=34),
    estado=dict(corte=[[0, 1]], vazao=[[0, 1]], cheia=[[0, 1]], jatos=[[0, 1]], **{'def': [[0, 1]]}, energia=[[0, 1]], calor=[[0, 1]], seletor=[[0, 1]]),
    rotulos=[rot('calor → água', 'camara', T('calor', 66.16) - 0.6, t0=61.14)],
    fisica=dict(grandezas=['calor'], afirmacao='calor_para_agua'), som='—', aceitacao='a cor da água muda junto da resistência')

# P15 66,71 — "Ela entra fria... e sai quente!"
t = plano('P15', A('Ela', 66.71), 'corte', 'corte',
    objetivo='Entrada fria (cano) e saída quente (jatos).', fenomeno='ΔT entre entrada e saída.',
    camera=cam([66.71, [0.4, 0.3, 1.3], [0, 0.18, 0]], [69.52, [0.72, 0.21, 3.65], [0, 0.15, 0]], fov=34),   # v3: recuo 10 % menor (2,06 %/quadro > 2 %)
    estado=dict(corte=[[0, 1]], vazao=[[0, 1]], cheia=[[0, 1]], jatos=[[0, 1]], **{'def': [[0, 1]]}, energia=[[0, 1]], calor=[[0, 1]], seletor=[[0, 1]]),
    paineis=[painel('fria', 0.3, 0.14, T('fria', 67.33), cor='fria', ancora='entrada'), painel('quente', 0.7, 0.6, T('quente', 68.69), cor='quente', ancora='saida')],
    fisica=dict(grandezas=['temperatura'], afirmacao='entra_fria_sai_quente'), som='água saindo', aceitacao='"fria" na entrada, "quente" na saída')

# P16 69,52 — "Mas você já percebeu que, quando diminui a vazão do chuveiro, a água pode ficar mais quente?"
T_DIM = T('diminui', 71.44)
t = plano('P16', A('Mas', 69.52), 'banheiro', 'fusao_0.4', antes_s=0.1,
    objetivo='No banheiro, o personagem fecha um pouco o registro: menos água, mais vapor; ele percebe.',
    fenomeno='Vazão menor → água mais quente (mesma potência).',
    camera=cam([69.42, [0.95, 1.48, 1.55], [0.12, 1.42, -0.3]], [75.19, [0.82, 1.5, 1.35], [0.12, 1.45, -0.28]], fov=42),
    personagem=dict(raiz=[[0, [0.12, 0, -0.28]]], yaw=[[0, 1.25], [73.2, 0.8]], olhar=[[0, REG], [72.6, CHUV]],
                    mao1=[[69.42, [0.24, 1.1, -0.15]], [70.6, MAO_REG], [72.4, MAO_REG], [73.25, [0.27, 1.15, -0.25]]],   # v3: volta mais curta e mais lenta (5,1 %/quadro na prévia v2)
                    expressoes=[[69.42, 'relaxado'], [T_DIM, 'concentrado'], [72.7, 'curioso'], [T('quente', 74.5), 'entendeu']]),
    estado=dict(registro=[[T_DIM, 1], [T_DIM + 0.7, 0.45]], vazao=[[T_DIM, 1], [T_DIM + 0.7, 0.45]], vapor=[[0, 0.35], [74.8, 0.85]]),
    fisica=dict(grandezas=['vazão'], afirmacao='menos_vazao_mais_quente'), som='registro (metal) + água mudando', aceitacao='jato visivelmente mais fino; vapor maior')

# trajetórias contínuas P17–P20 (definidas antes porque dependem das âncoras de P20)
T43, T34 = T('quarenta', 94.89), T('trinta', 97.58)
CAM_1720 = lambda: cam([75.09, [0, 0.5, 5.2], [0, 0.35, 0]], [76.34, [0, 0.5, 5.2], [0, 0.35, 0]], [99.44, [0, 0.1, 4.2], [0, 0.05, 0]], fov=36, curva='linear')   # v4: P17–P20 numa reta só (cópia por plano)
CALOR0_1920 = [[88.6, 0], [T43 + 0.5, kT(T4)]]
CALOR1_1920 = [[88.6, 0], [T34 + 0.5, kT(T8)]]

# P17 75,19 — "Imagine dois chuveiros funcionando com a mesma potência e recebendo água a 24 graus."
t = plano('P17', A('Imagine', 75.19), 'comparacao', 'fusao_0.5', antes_s=0.1,
    objetivo='Experimento controlado: dois chuveiros iguais, mesma potência, entrada a 24 °C.', fenomeno='Variável isolada: só a vazão muda.',
    camera=CAM_1720(),
    estado=dict(energia=[[0, 1]], vazao0=[[0, 0.55]], vazao1=[[0, 0.55]], calor0=[[0, 0]], calor1=[[0, 0]]),
    paineis=[painel(f'{br(PI)} W', 0.27, 0.13, T('potência', 77.76), cor='destaque'), painel(f'{br(PI)} W', 0.73, 0.13, T('potência', 77.76), cor='destaque'),
             painel(f'água a {br(TIN)} °C', 0.5, 0.22, T('vinte', 79.62), cor='fria')],
    fisica=dict(grandezas=['potência', 'temperatura de entrada'], afirmacao='mesma_potencia', valores=dict(P_W=PI, T_in=TIN)),
    som='dois jatos (mesma gravação, perspectiva)', aceitacao='dois chuveiros IGUAIS; textos simétricos')

# P18 80,89 — "No primeiro, passam 4 litros de água por minuto. No segundo, passam 8."
t = plano('P18', A('No', 80.89), 'comparacao', 'corte',
    objetivo='As vazões: 4 L/min (esquerda) e 8 L/min (direita).', fenomeno='Vazão diferente.',
    camera=CAM_1720(),
    estado=dict(energia=[[0, 1]], vazao0=[[T('quatro', 82.06), 0.55], [T('quatro', 82.06) + 0.6, 0.4]], vazao1=[[T('oito', 85.22) - 0.3, 0.55], [T('oito', 85.22) + 0.4, 1.0]], calor0=[[0, 0]], calor1=[[0, 0]]),
    paineis=[painel(f'{br(PI)} W', 0.27, 0.13, 0, cor='destaque'), painel(f'{br(PI)} W', 0.73, 0.13, 0, cor='destaque'),
             painel('4 L/min', 0.27, 0.62, T('quatro', 82.06), cor='papel'), painel('8 L/min', 0.73, 0.62, T('oito', 85.22), cor='papel')],
    fisica=dict(grandezas=['vazão'], afirmacao='vazoes_4_8', valores=dict(Q=[4, 8])), som='jatos (o da direita mais cheio)', aceitacao='jato da direita visivelmente maior')

# P19 85,84 — "Como a potência é a mesma, no primeiro chuveiro a energia é distribuída entre uma quantidade menor de água."
t = plano('P19', A('Como', 85.84), 'comparacao', 'corte',
    objetivo='Mesma energia por segundo, dividida por menos água na esquerda.', fenomeno='Mesma potência, massa por segundo diferente.',
    # P19→P20 é corte só de painéis: câmera e aquecimento seguem UMA trajetória contínua (sem parar na emenda; a parada
    # dupla de smoothstep em 92,26 s gerava quase-congelamento e padrão alternado de quadros repetidos — prévia v2)
    camera=CAM_1720(),
    estado=dict(energia=[[0, 1]], vazao0=[[0, 0.4]], vazao1=[[0, 1.0]], calor0=CALOR0_1920, calor1=CALOR1_1920),
    paineis=[painel(f'{br(PI)} J a cada segundo', 0.5, 0.13, T('potência', 86.3), cor='destaque', px=40),
             painel(f'{br(ML4)} mL/s', 0.27, 0.62, T('distribuída', 89.56)), painel(f'{br(ML8)} mL/s', 0.73, 0.62, T('distribuída', 89.56))],
    fisica=dict(grandezas=['potência', 'massa por segundo'], afirmacao='energia_dividida', valores=dict(mL_s=[round(ML4, 1), round(ML8, 1)])),
    som='—', aceitacao='a mesma energia para menos água (esquerda)')

# P20 92,26 — "Nesse exemplo, a água sai a aproximadamente 43 graus no primeiro, e apenas 34 no segundo!"
t = plano('P20', A('Nesse', 92.26), 'comparacao', 'corte',
    objetivo='Resultado calculado: ≈ 43 °C (4 L/min) e ≈ 34 °C (8 L/min).', fenomeno='ΔT = η·P/(ṁ·c).',
    camera=CAM_1720(),
    estado=dict(energia=[[0, 1]], vazao0=[[0, 0.4]], vazao1=[[0, 1.0]], calor0=CALOR0_1920, calor1=CALOR1_1920),
    paineis=[painel(f'≈ {br(round(T4))} °C', 0.27, 0.62, T43, cor='quente', px=56), painel(f'≈ {br(round(T8))} °C', 0.73, 0.62, T34, cor='quente', px=56),
             painel('valores calculados (modelo)', 0.5, 0.13, T('exemplo', 92.62), px=30)],
    fisica=dict(grandezas=['temperatura de saída'], afirmacao='resultado_experimento', valores=dict(T4=round(T4, 2), T8=round(T8, 2))),
    som='—', aceitacao='43 e 34 iguais ao modelo (43,14 e 33,57 arredondados); "calculados" visível')

# P21 99,44 — "O seletor de temperatura também interfere nesse processo."
t = plano('P21', A('O', 99.44), 'corte', 'fusao_0.4', antes_s=0.1,
    objetivo='Exterior do chuveiro: o seletor.', fenomeno='Seletor de potência.',
    camera=cam([99.34, [1.9, 0.55, 2.1], [0.4, 0.3, 0]], [102.97, [1.55, 0.35, 1.25], [0.52, 0.26, 0]], fov=32),
    estado=dict(corte=[[0, 0]], seletor=[[0, 1]], jatos=[[0, 1]], calor=[[0, 1]], energia=[[0, 0]]),
    rotulos=[rot('seletor', 'seletor', T('seletor', 99.63), t0=99.34)],
    fisica=dict(grandezas=['seletor'], afirmacao='sem_afirmacao'), som='—', aceitacao='seletor visível e rotulado')

# P22 102,97 — "Na posição verão, o chuveiro utiliza menos potência. Na posição inverno, utiliza mais."
T_VER, T_INV = T('verão', 103.56), T('inverno', 107.08)
t = plano('P22', A('Na', 102.97), 'corte', 'corte',
    objetivo='Seletor: verão (menos potência) × inverno (mais potência).', fenomeno='P verão < P inverno.',
    camera=cam([102.97, [1.55, 0.35, 1.25], [0.52, 0.26, 0]], [108.98, [1.45, 0.3, 1.15], [0.52, 0.24, 0]], fov=32),
    estado=dict(corte=[[0, 0]], seletor=[[T_VER - 0.2, 1], [T_VER + 0.4, 0], [T_INV - 0.2, 0], [T_INV + 0.4, 1]], jatos=[[0, 1]], energia=[[0, 0]],
                calor=[[T_VER, 1], [T_VER + 1.5, kT(TV)], [T_INV, kT(TV)], [T_INV + 1.5, 1]]),
    paineis=[painel(f'Verão: {br(PV)} W', 0.5, 0.15, T_VER + 0.2, T_INV - 0.4, cor='papel', px=46),
             painel(f'Inverno: {br(PI)} W', 0.5, 0.15, T_INV + 0.2, cor='destaque', px=46)],
    fisica=dict(grandezas=['potência'], afirmacao='seletor_potencia', valores=dict(verao_W=PV, inverno_W=PI)),
    som='clique do seletor (gravação real), discreto', aceitacao='alavanca muda junto da palavra; potências = modelo')

# P23 108,98 — "E quando você fecha o registro,"
t = plano('P23', A('E', 108.98), 'banheiro', 'fusao_0.4', antes_s=0.1,
    objetivo='A mão fecha o registro; a água para.', fenomeno='Registro fechado → vazão zero.',
    camera=cam([108.88, [0.5, 1.34, -0.02], [0.31, 1.12, -0.6]], [110.9, [0.48, 1.33, -0.06], [0.31, 1.12, -0.6]], fov=40),
    personagem=dict(raiz=[[0, [-0.05, 0, -0.36]]], yaw=[[0, 1.4]], olhar=[[0, REG]], expressoes=[[0, 'concentrado']], mao1=[[108.88, MAO_REG_CLOSE]], gesto1=[[0, 'segura']]),
    estado=dict(registro=[[T('fecha', 109.82) - 0.1, 1], [T('fecha', 109.82) + 1.0, 0]], vazao=[[T('fecha', 109.82) - 0.1, 1], [T('fecha', 109.82) + 1.0, 0]], vapor=[[0, 0.2]]),   # vazão ≤ abertura; giro de 1,1 s
    fisica=dict(grandezas=['registro', 'vazão'], afirmacao='registro_fecha_vazao'), som='registro (metal); água parando', aceitacao='a água para depois da manopla')

# P24 110,90 — "o diafragma retorna, os contatos elétricos se abrem e o aquecimento é interrompido automaticamente."
T_RET, T_ABR, T_INT = T('retorna', 111.62), T('abrem', 113.86), T('interrompido', 115.28)
DEF24 = [[T_RET, 1], [T_RET + 0.8, 0.86], [T_ABR - 0.05, 0.86], [T_ABR + 0.5, 0]]; T_ABRIU = cruza(DEF24, LIM, T_ABR - 0.05, T_ABR + 0.5, sobe=False)
t = plano('P24', A('diafragma', 111.02), 'corte', 'fusao_0.4', antes_s=0.12,
    objetivo='Sem pressão o diafragma volta; com ele (sobrecurso) os contatos abrem em "abrem"; a resistência esfria.',
    fenomeno='Desligamento automático (contatos abertos ⇒ 0 W).',
    camera=cam([110.78, [0.3, 0.62, 1.7], [0, 0.45, 0]], [T_ABR, [0.22, 0.44, 1.38], [0, 0.34, 0]], [117.28, [0.5, 0.5, 2.8], [0, 0.3, 0]], fov=32),
    estado=dict(corte=[[0, 1]], vazao=[[110.78, 1], [T_RET + 0.4, 0]], cheia=[[0, 1], [T_ABR + 1.0, 1], [T_ABR + 1.1, 0]], jatos=[[110.78, 1], [111.6, 0]],
                **{'def': DEF24},
                energia=[[0, 1], [T_ABRIU - 0.001, 1], [T_ABRIU, 0]], calor=[[T_ABRIU, 1], [117.2, 0.15]], seletor=[[0, 1]]),   # energia some no INSTANTE em que a ponte se afasta
    rotulos=[rot('diafragma', 'diafragma', T_RET, T_ABR - 0.3, t0=110.78), rot('contatos abertos', 'contatos', T_ABR + 0.15, t0=110.78)],
    paineis=[painel('0 W', 0.5, 0.14, T_INT, cor='papel', px=56)],
    fisica=dict(grandezas=['deformação', 'contatos', 'potência'], afirmacao='desligamento_automatico', estado_coerente=dict(limiar=LIM)),
    som='clique de abertura dos contatos (gravação real, distinta da do fechamento)', aceitacao='energia some exatamente quando a ponte se afasta')

# P25 117,28 — "Mas atenção! Levar choque durante o banho não é normal."
t = plano('P25', A('Mas', 117.28), 'banheiro', 'fusao_0.4', antes_s=0.1,
    objetivo='Aviso: lembrar o choque do início — e deixar claro que NÃO é normal.', fenomeno='Choque = defeito.',
    camera=cam([117.18, [0.55, 1.5, 1.75], [0.15, 1.4, -0.25]], [121.39, [0.62, 1.52, 1.9], [0.15, 1.4, -0.25]], fov=44),
    personagem=dict(raiz=[[0, [0.08, 0, -0.3]], [T('choque', 118.94) + 0.7, [0.08, 0, -0.3]], [T('choque', 118.94) + 1.2, [0.12, 0, -0.04]]], yaw=[[0, 0.45], [T('choque', 118.94) + 0.8, 0.3]], gesto1=[[0, 'aberta'], [T('choque', 118.94) - 0.3, 'segura'], [T('choque', 118.94) + 0.62, 'aberta']],
                    mao1=[[0, [0.24, 1.2, -0.15]], [T('choque', 118.94) - 0.5, MAO_REG], [T('choque', 118.94) + 0.55, MAO_REG], [T('choque', 118.94) + 0.85, [0.22, 1.42, -0.1]]],
                    choque=[[0, 0], [T('choque', 118.94), 0], [T('choque', 118.94) + 0.08, 1], [T('choque', 118.94) + 0.5, 1], [T('choque', 118.94) + 0.62, 0]],
                    arrepio=[[T('choque', 118.94) + 0.62, 1], [121.3, 0.5]],
                    expressoes=[[117.18, 'neutro'], [T('choque', 118.94) + 0.06, 'choque'], [T('choque', 118.94) + 0.7, 'susto'], [T('normal', 120.73), 'preocupado']],
                    olhar=[[0, REG], [120.2, [0.6, 1.6, 1.4]]]),
    tracos_choque='mao1', estado=dict(registro=[[0, 1]], vazao=[[0, 1]], vapor=[[0, 0.3]]),
    paineis=[painel('Atenção!', 0.5, 0.13, T('atenção', 117.53), cor='destaque', px=56), painel('Não é normal', 0.5, 0.22, T('normal', 120.73), cor='papel', px=46)],
    fisica=dict(grandezas=[], afirmacao='choque_nao_e_normal'), som='mesmo estalo do P01, mais baixo', aceitacao='mensagem de segurança clara; nada ensina reparo')

# P26 121,39 — "Se isso acontecer, interrompa o uso"
t = plano('P26', A('Se', 121.39), 'banheiro', 'corte',
    objetivo='Ele fecha o registro e sai do box.', fenomeno='Interromper o uso.',
    camera=cam([121.39, [0.62, 1.52, 1.9], [0.15, 1.4, -0.25]], [124.06, [0.9, 1.45, 2.1], [0.4, 1.3, 0.3]], fov=44),
    personagem=dict(raiz=[[0, [0.12, 0, -0.04]], [122.6, [0.1, 0, -0.22]], [123.6, [0.1, 0, -0.22]], [124.06, [0.35, 0, 0.35]]], yaw=[[0, 0.6], [122.4, 1.3], [123.6, 1.3], [124.06, 0.4]],
                    mao1=[[121.39, [0.22, 1.35, -0.05]], [122.6, MAO_REG], [123.5, MAO_REG], [124.0, [0.3, 1.1, 0.2]]],
                    expressoes=[[0, 'preocupado'], [T('interrompa', 122.92), 'concentrado']], olhar=[[0, [0.6, 1.6, 1.4]], [122.2, REG]], arrepio=[[0, 0.5], [124, 0.2]]),
    estado=dict(registro=[[T('interrompa', 122.92), 1], [T('interrompa', 122.92) + 0.5, 0]], vazao=[[T('interrompa', 122.92), 1], [T('interrompa', 122.92) + 0.5, 0]], vapor=[[0, 0.3], [124, 0.1]]),
    paineis=[painel('Interrompa o uso', 0.5, 0.13, T('interrompa', 122.92), cor='papel', px=46)],
    fisica=dict(grandezas=[], afirmacao='interromper_uso'), som='registro fechando; água parando', aceitacao='fecha o registro antes de sair')

# P27 124,06 — "e procure um profissional qualificado."
t = plano('P27', A('procure', 124.06), 'quadro', 'fusao_0.4', antes_s=0.3,
    objetivo='Um profissional qualificado examina a instalação (quadro de distribuição) com um testador. Nada de passo a passo de reparo.',
    fenomeno='Correção por profissional.',
    camera=cam([123.76, [1.2, 1.5, 2.3], [0.25, 1.35, -0.2]], [126.28, [1.0, 1.48, 2.0], [0.28, 1.38, -0.25]], fov=40),
    eletricista=dict(raiz=[[0, [0.15, 0, 0.05]]], yaw=[[0, 3.0]], olhar=[[0, [0.35, 1.45, -0.4]]], expressoes=[[0, 'concentrado']],
                     mao1=[[0, [0.32, 1.38, -0.22]]], mao0=[[0, [0.1, 1.1, -0.05]]]),
    banhista=dict(raiz=[[0, [-0.85, 0, 0.55]]], yaw=[[0, 1.0]], olhar=[[0, [0.3, 1.4, -0.3]]], expressoes=[[0, 'preocupado']], arrepio=[[0, 0.3]]),
    paineis=[painel('Profissional qualificado', 0.5, 0.13, T('profissional', 124.59), cor='destaque', px=46)],
    fisica=dict(grandezas=[], afirmacao='procurar_profissional'), som='ambiente interno discreto', aceitacao='profissional identificável; nenhum passo de reparo')

# P28 126,28 — "Pronto! Com o problema resolvido,"
t = plano('P28', A('Pronto', 126.28), 'quadro', 'corte',
    objetivo='O profissional fecha o quadro e faz sinal de positivo; o personagem fica aliviado.', fenomeno='Problema resolvido.',
    camera=cam([126.28, [-0.15, 1.5, 2.75], [-0.33, 1.32, 0.2]], [128.86, [-0.22, 1.5, 2.6], [-0.38, 1.32, 0.2]], fov=46),
    eletricista=dict(raiz=[[0, [0.15, 0, 0.05]]], yaw=[[126.28, 3.0], [126.9, 4.3]], olhar=[[0, [-0.85, 1.5, 0.55]]], expressoes=[[126.28, 'concentrado'], [126.8, 'feliz']],
                     mao0=[[126.28, [0.1, 1.1, -0.05]], [126.9, [-0.12, 1.42, 0.28]]], gesto0=[[126.28, 'aberta'], [126.9, 'polegar']], mao1=[[0, [0.32, 1.3, -0.1]]]),
    banhista=dict(raiz=[[0, [-0.85, 0, 0.55]], [128.0, [-0.6, 0, 0.6]]], yaw=[[0, 1.0]], olhar=[[0, [0.15, 1.55, 0.05]]], expressoes=[[126.28, 'preocupado'], [127.3, 'feliz']]),
    fisica=dict(grandezas=[], afirmacao='problema_resolvido'), som='—', aceitacao='alívio legível')

# P29 128,86 — "finalmente podemos aproveitar um banho tranquilo."
t = plano('P29', A('finalmente', 128.86), 'banheiro', 'fusao_0.5', antes_s=0.1,
    objetivo='De volta ao banheiro: o mesmo personagem toma banho feliz e relaxado.', fenomeno='Funcionamento normal.',
    camera=cam([128.76, [0.6, 1.58, 1.45], [0.05, 1.56, -0.18]], [131.78, [0.5, 1.6, 1.25], [0.05, 1.58, -0.18]], fov=40),
    personagem=dict(raiz=[[0, [0.04, 0, -0.2]]], yaw=[[128.76, 0.25], [130.2, -0.1], [131.78, 0.15]], cabeca=[[0, [0, -0.25, 0.08]], [130.4, [0, -0.3, -0.06]]],
                    expressoes=[[0, 'riso'], [130.2, 'relaxado']], mao0=[[0, [-0.12, 1.75, -0.12]]], mao1=[[0, [0.14, 1.78, -0.1]]]),
    estado=dict(registro=[[0, 1]], vazao=[[0, 1]], vapor=[[0, 0.55]]),
    som='só a água do chuveiro (sem voz extra)', aceitacao='mesma pessoa; expressão relaxada')

# P30 131,78 — "E pensar que tanta ciência estava escondida dentro de um simples chuveiro."
T_ESC = T('escondida', 133.84)
t = plano('P30', A('E', 131.78), 'banheiro', 'corte',
    objetivo='A câmera sobe ao chuveiro; o interior aparece de relance (funcionando) e se fecha.', fenomeno='Retoma a abertura com nova compreensão.',
    camera=cam([131.78, [0.62, 2.12, 0.62], [0, 2.03, -0.26]], [136.38, [0.5, 2.1, 0.55], [0, 2.03, -0.26]], fov=30),   # v3: abre já no chuveiro (alto, fov fechado): nenhuma mão em primeiro plano
    personagem=dict(raiz=[[0, [0.04, 0, -0.2]]], yaw=[[0, 0.15]], expressoes=[[0, 'relaxado']], mao0=[[0, [-0.14, 1.42, -0.08]]], mao1=[[0, [0.18, 1.42, -0.06]]], cabeca=[[0, [0, -0.25, 0.05]]]),
    estado=dict(registro=[[0, 1]], vazao=[[0, 1]], vapor=[[0, 0.55]], raioX=[[T_ESC - 0.6, 0], [T_ESC + 0.8, 1], [T('chuveiro', 135.53) - 0.9, 1], [T('chuveiro', 135.53) + 0.6, 0]],
                vazaoInterna=[[0, 1]], **{'def': [[0, 1]]}, energia=[[0, 1]], calor=[[0, 1]]),
    fisica=dict(grandezas=['estado ligado'], afirmacao='sem_afirmacao', estado_coerente=dict(contatos='fechados', energia=1)),
    som='—', aceitacao='a revelação não esconde o personagem de forma brusca')

# olho desenhado no vidro embaçado: o MESMO traçado de modelos/banheiro.js (pintarVidro); a mão segue o traço
VID = dict(x=0.762, yc=1.45, zc=0.1, L=0.7)
def ponto_vidro(u, v): return [VID['x'], round(VID['yc'] + (0.5 - v) * VID['L'], 4), round(VID['zc'] + (u - 0.5) * VID['L'], 4)]
tra = [ponto_vidro(0.2 + 0.6 * k / 8, 0.5 - 0.17 * math.sin(math.pi * k / 8)) for k in range(9)] + \
      [ponto_vidro(0.8 - 0.6 * k / 8, 0.5 + 0.17 * math.sin(math.pi * k / 8)) for k in range(1, 9)] + \
      [ponto_vidro(0.5 + 0.085 * math.cos(a), 0.5 + 0.085 * math.sin(a)) for a in [k / 6 * 2 * math.pi for k in range(7)]]
T_SIGA, T_FIM_DES = T('siga', 142.45) + 0.25, T('redor', 146.35) - 0.4   # 3,25 s de desenho (v3: começa 0,15 s depois: o alcance até o vidro fica mais lento)
mao_des = [[141.35, [0.3, 1.0, 0.2]]] + [[round(T_SIGA + (T_FIM_DES - T_SIGA) * k / (len(tra) - 1), 3), p] for k, p in enumerate(tra)] + [[T_FIM_DES + 0.85, [0.55, 1.3, 0.16]]]   # v4: volta do vidro mais curta e lenta (3,8 %/quadro na prévia v3)
# P31→P32 é corte na MESMA cena: pose contínua (v3). Antes a raiz saltava 23 cm e a mão direita surgia erguida no corte, o
# polegar subia em 0,36 s e o giro de 1,15 rad durava 0,55 s (P32 com 5–8 %/quadro na prévia v2).
YAW_CH = [[140.3, 0.9], [141.15, 0.3], [141.55, 0.3], [T_SIGA, 1.3], [T_FIM_DES + 0.3, 1.3], [T_FIM_DES + 0.9, 0.35]]
MAO0_CH = [[140.3, [0.0, 1.05, 0.22]], [141.15, [0.06, 1.42, 0.36]], [141.55, [0.06, 1.42, 0.36]], [T_SIGA, [0.22, 1.08, 0.12]]]   # v4: polegar junto do rosto (em x = −0,02 saía cortado na borda)
GESTO0_CH = [[140.3, 'aberta'], [140.8, 'polegar'], [141.9, 'aberta']]

# P31 136,38 — "Quantas outras coisas do seu cotidiano escondem mecanismos que você nunca imaginou?"
t = plano('P31', A('Quantas', 136.38), 'banheiro', 'fusao_0.4', antes_s=0.1,
    objetivo='O personagem, curioso, olha para outros objetos do banheiro (luminária, torneira, espelho).', fenomeno='Curiosidade (pergunta aberta).',
    camera=cam([136.28, [0.62, 1.5, 1.95], [0.22, 1.45, 0.0]], [141.24, [0.55, 1.5, 1.85], [0.25, 1.45, 0.0]], fov=44),   # plano médio: ele olha ao redor (objetos fora do quadro)
    personagem=dict(raiz=[[0, [0.15, 0, 0.0]]], olhar=[[0, PLAFON], [T('cotidiano', 137.85), TORNEIRA], [T('mecanismos', 138.85), ESPELHO], [T('imaginou', 140.33), [0.75, 1.5, 1.9]]],
                    expressoes=[[0, 'curioso'], [T('imaginou', 140.33), 'entendeu']], yaw=YAW_CH, mao0=MAO0_CH, gesto0=GESTO0_CH, mao1=[[0, [0.3, 1.0, 0.2]]]),
    estado=dict(registro=[[0, 0]], vazao=[[0, 0]], vapor=[[0, 0.35]], embacado=[[0, 0.4], [141.2, 0.9]]),
    som='—', aceitacao='o olhar acompanha as palavras')

# P32 141,24 — "Curta este vídeo e siga o De Olho no Invisível para descobrir a ciência escondida ao seu redor!"
t = plano('P32', A('Curta', 141.24), 'banheiro', 'corte',
    objetivo='Chamada integrada à cena: polegar para cima em "Curta"; em "siga" ele desenha um olho no vidro embaçado ("De Olho"); sorri para a câmera. Sem vinheta.',
    fenomeno='—',
    camera=cam([141.24, [0.55, 1.5, 1.85], [0.25, 1.45, 0.0]], [143.9, [0.12, 1.5, 1.75], [0.6, 1.42, 0.08]], [146.93, [0.05, 1.5, 1.85], [0.58, 1.42, 0.08]], fov=46),
    personagem=dict(raiz=[[141.35, [0.15, 0, 0.0]], [T_SIGA - 0.1, [0.38, 0, 0.12]]], yaw=YAW_CH,
                    mao0=MAO0_CH, gesto0=GESTO0_CH,
                    mao1=mao_des, gesto1=[[T_SIGA - 0.3, 'apontar'], [T_FIM_DES + 0.4, 'aberta']],
                    olhar=[[141.24, [0.75, 1.5, 1.9]], [T_SIGA - 0.4, [0.79, 1.45, 0.1]], [T_FIM_DES + 0.4, [0.3, 1.5, 2.0]]],
                    expressoes=[[141.24, 'riso'], [T_SIGA - 0.3, 'concentrado'], [T_FIM_DES + 0.3, 'feliz']]),
    estado=dict(registro=[[0, 0]], vazao=[[0, 0]], vapor=[[0, 0.35]], embacado=[[0, 0.9]], desenho=[[T_SIGA, 0], [T_FIM_DES, 1]]),
    som='dedo no vidro (gravação real, discreta)', aceitacao='polegar em "Curta"; olho completo antes do fim; sem tela final desconectada')

# ---------------------------------------------------------------- v6: atuação dos personagens (revisão estrutural)
# As chaves de personagem da v5 (pontos soltos no mundo, smoothstep por chave) são SUBSTITUÍDAS pelas partituras de
# producao/sequencias.py (rig hierárquico + atuacao.js), testadas isoladamente em testes/v6 (T01–T10). Ciência, narração,
# legendas e tempos não mudam; mudam a atuação, as câmeras dos planos com personagem e o estado do registro/vazão gerado
# pela MESMA ação de contato (mão e manopla no mesmo instante).
import copy as _copy
import sequencias as SEQ
_ab, _ab_est = SEQ.abertura(); _reg, _reg_est = SEQ.abrir_registro(); _vz, _vz_est = SEQ.ajuste_vazao()
_fe, _fe_est = SEQ.fechar_registro(); _in, _in_est = SEQ.interrompe(); _bf, _bf_est = SEQ.banho_feliz()
_el, _mo = SEQ.eletricista(), SEQ.morador()
_P = {p['id']: p for p in planos}
def _v6(pid, papel=None, partitura=None, camera=None, estado=None, **extra):
    p = _P[pid]
    if partitura is not None: p[papel or 'personagem'] = partitura
    if camera is not None: p['camera'] = _copy.deepcopy(camera)
    if estado: p.setdefault('estado', {}).update(_copy.deepcopy(estado))
    p.update(extra)
for pid in ('P01', 'P02', 'P03', 'P04', 'P05'):
    _v6(pid, partitura=_ab, camera=SEQ.CAMERAS.get(pid), rosto_em_quadro=pid in ('P01', 'P03', 'P04'))
_P['P02'].pop('personagem_fora', None)
_v6('P01', tracos_choque='mao1', objetivo='Gancho: ele toma banho, tranquilo; a mão esquerda vai ao registro e ele leva um choque breve (defeito): contração, a mão recua num reflexo, ele sai da água e olha a mão, preocupado.',
    aceitacao='banho natural antes do incidente; contração breve (não "dança"); afastamento da água; preocupação legível')
_v6('P06', partitura=_reg, camera=SEQ.CAMERAS['P06'], estado=_reg_est, objetivo='Close do registro: a mão aproxima, pega a manopla, gira 1/4 de volta em "abre" (a mão acompanha o giro), solta e volta; a água começa.',
    aceitacao='aproximação → contato → dedos fecham → giro preso à manopla → soltura → retorno')
_v6('P16', partitura=_vz, camera=SEQ.CAMERAS['P16'], estado=_vz_est, rosto_em_quadro=True, rosto_janelas=[[69.42, 70.5], [73.0, 75.2]],   # na manipulação do registro o que importa é a mão e o objeto
    objetivo='No banho, ele se vira e fecha um pouco o registro (mesma ação de contato) em "diminui"; o jato afina; ele sente a água e entende em "quente?".')
_v6('P23', partitura=_fe, camera=SEQ.CAMERAS['P23'], estado=_fe_est, objetivo='Close do registro: a mesma ação de contato, fechando 1/4 de volta em "fecha"; a água para.')
_v6('P25', partitura=_ab, camera=SEQ.CAMERAS['P25'], estado=dict(registro=[[0, 1]], vazao=[[0, 1]], vapor=[[0, 0]]), retomada=dict(de=0.0, ritmo=0.75),
    tracos_choque='mao1', rosto_em_quadro=True,
    objetivo='RETOMADA (lembrança) do incidente do início, com tratamento visual de lembrança (sem cor, tom quente, moldura): o choque NÃO acontece de novo no presente.',
    aceitacao='claramente uma lembrança do começo; nada sugere que ele voltou a usar o chuveiro defeituoso')
_v6('P26', partitura=_in, camera=SEQ.CAMERAS['P26'], estado=_in_est, rosto_em_quadro=True,
    objetivo='Presente: ele já saiu do box (toalha nos ombros, chuveiro desligado) — interrompeu o uso; não toca de novo no registro; em "interrompa" faz o gesto de "pare".',
    som='—', aceitacao='interrompeu o uso; não volta ao chuveiro defeituoso')
for pid in ('P27', 'P28'):
    _v6(pid, papel='eletricista', partitura=_el, camera=SEQ.CAMERAS[pid], testador_mao=0)
    _v6(pid, papel='banhista', partitura=_mo)
_v6('P27', rosto_em_quadro=True, rosto_janelas=[[125.4, 126.27]])   # antes disso o profissional trabalha de frente para o quadro
_v6('P28', rosto_em_quadro=True)
_v6('P28', objetivo='O profissional vira-se para o morador e faz sinal de positivo em "Pronto!"; o morador sente alívio (ombros caem, sorriso).')
for pid in ('P29', 'P30', 'P31', 'P32'):
    _v6(pid, partitura=_bf, camera=SEQ.CAMERAS[pid], estado=_bf_est, rosto_em_quadro=pid in ('P29', 'P31', 'P32'))
_P['P32']['estado'].pop('desenho', None); _P['P32']['estado']['embacado'] = [[0, 0]]; _P['P31']['estado']['embacado'] = [[0, 0]]
_v6('P29', objetivo='Banho tranquilo (problema resolvido): rosto na água, olhos semicerrados, sorriso, ombros relaxados, respiração lenta; ensaboa o peito.',
    aceitacao='alívio e conforto; nada de braços erguidos')
_v6('P32', objetivo='Chamada dentro do banho: positivo breve em "Curta" e aceno em "siga"; volta a se banhar, tranquilo, até o último quadro. Sem desenho no vidro, sem símbolo, sem vinheta.',
    som='—', aceitacao='último quadro: banho feliz; nenhum símbolo do canal')

# ---------------------------------------------------------------- v8: ritmo visual (planos de detalhe e comparação)
# Auditoria de ritmo (docs/v8/auditoria_ritmo.md): os planos técnicos longos (6–8 s com uma só aproximação lenta) e a comparação
# (24 s numa única reta de câmera) eram os trechos com menos evolução visual. Cada plano novo DIVIDE um plano existente numa
# palavra da narração e mostra a peça de que a frase fala (escala geral → detalhe). Nada muda no roteiro, na narração, nos tempos
# físicos nem nos estados: o plano novo herda o estado (chaves em tempo global) do plano de origem. Os planos usados pelos
# testes de sincronia física (P07 «pressão», P08 «fecha», P22 verão/inverno, P24 «abrem») continuam contendo esses instantes.
def _dividir(pid, novo, palavra, perto, cam_pai, cam_novo, objetivo, aceitacao, som='—', fisica=None):
    p = _P[pid]; (anc, ts) = A(palavra, perto)
    q = _copy.deepcopy(p)
    for k in ('rotulos', 'paineis', 'personagem', 'rosto_em_quadro', 'rosto_janelas', '_camera_max'): q.pop(k, None)
    q.update(id=novo, inicio=dict(anc, antes_s=0.0), transicao_entrada='corte', camera=cam_novo, objetivo=objetivo, aceitacao=aceitacao, som=som, _t0=round(ts, 3))
    q['fisica'] = fisica or dict(grandezas=list(p.get('fisica', {}).get('grandezas', [])), afirmacao='sem_afirmacao')
    if 'estado_coerente' in p.get('fisica', {}) and not fisica: q['fisica']['estado_coerente'] = _copy.deepcopy(p['fisica']['estado_coerente'])
    p['camera'] = cam_pai
    # painéis (tempo global) com início depois da divisão vão para o plano novo; rótulos (tempo local) idem, convertidos
    pt0 = p['_t0']
    q['paineis'] = [x for x in p.get('paineis', []) if x['de'] >= ts]; p['paineis'] = [x for x in p.get('paineis', []) if x['de'] < ts]
    rq = []
    for r in list(p.get('rotulos', [])):
        g = pt0 + r['de_s']
        if g >= ts:
            r2 = dict(r, de_s=round(g - ts, 3));
            if 'ate_s' in r: r2['ate_s'] = round(pt0 + r['ate_s'] - ts, 3)
            rq.append(r2); p['rotulos'].remove(r)
    q['rotulos'] = rq
    for k in ('paineis', 'rotulos'):
        if not p.get(k): p.pop(k, None)
        if not q.get(k): q.pop(k, None)
    planos.insert(planos.index(p) + 1, q); _P[novo] = q
    return q
# início de cada plano (palavra − antes_s), para converter rótulos locais
for _p in planos: _p['_t0'] = round(PAL[ocorrencias(_p['inicio']['palavra'])[_p['inicio']['ocorrencia'] - 1]]['s'] - _p['inicio'].get('antes_s', 0.0), 3)

_dividir('P07', 'P07b', 'deforma', 23.6,
    cam([20.99, [0.5, 0.75, 3.4], [0, 0.42, 0]], [23.605, [0.34, 0.7, 2.25], [0, 0.46, 0]], fov=32),
    cam([23.605, [-0.36, 0.64, 1.22], [0, 0.5, 0]], [27.56, [-0.29, 0.6, 1.02], [0, 0.49, 0]], fov=30),
    'Detalhe: a membrana (diafragma) cedendo à pressão da água, de perto e de lado.', 'a flecha do diafragma é legível; a ponte ainda afastada')
_dividir('P08', 'P08b', 'permitindo', 31.78,
    cam([27.56, [0.26, 0.56, 1.36], [0, 0.42, 0]], [T_FECHA, [0.22, 0.45, 1.2], [0, 0.34, 0]], [31.78, [0.2, 0.43, 1.12], [0, 0.34, 0]], fov=32),
    cam([31.78, [0.56, 0.33, 1.26], [0, 0.17, 0]], [34.47, [0.46, 0.29, 1.06], [0, 0.17, 0]], fov=34),
    'Detalhe: com o circuito fechado, a corrente chega à resistência (ela passa a aquecer).', 'a resistência é o assunto do quadro em «resistência»')
_dividir('P11', 'P11b', 'transferindo', 43.94,
    cam([39.52, [0.25, 0.3, 3.4], [0, 0, 0]], [43.94, [0.5, 0.25, 3.25], [0, 0, 0]], fov=36),
    cam([43.94, [-1.15, 0.5, 2.25], [0, 0, 0]], [47.22, [-0.95, 0.42, 1.98], [0, 0, 0]], fov=36),
    'Escala atômica, outro ângulo e mais perto: a agitação dos íons cresce enquanto os elétrons passam.', 'a agitação crescente é visível de perto')
_dividir('P12', 'P12b', 'transformação', 50.4,
    cam([47.22, [0.8, 0.2, 3.1], [0, 0, 0]], [50.4, [0.25, 0.28, 3.05], [0, 0.02, 0]], fov=36),
    cam([50.4, [-0.62, -0.32, 2.62], [0, 0, 0]], [53.78, [-0.42, 0.38, 3.0], [0, 0.05, 0]], fov=36),
    'A conversão (elétrica → térmica) com a rede vista de baixo, subindo: revelação lenta.', 'texto da conversão legível; movimento suave')
_dividir('P13', 'P13b', 'converte', 56.35,
    cam([53.68, [-0.6, 0.6, 3.6], [0, 0.3, 0]], [56.35, [-0.05, 0.58, 3.45], [0, 0.3, 0]], fov=32),
    cam([56.35, [0.95, -0.02, 1.6], [0, 0.16, 0]], [61.14, [0.78, 0.04, 1.36], [0, 0.17, 0]], fov=38),
    'A resistência inteira vista de baixo (contra-plongée), com a água saindo: é ela que converte a energia a cada segundo.', 'números = modelo; resistência no centro')
_dividir('P14', 'P14b', 'recebe', 63.7,
    cam([61.14, [0.62, 0.36, 1.55], [0, 0.18, 0]], [63.7, [0.52, 0.34, 1.44], [0, 0.18, 0]], fov=34),
    cam([63.7, [-0.52, 0.23, 1.2], [0, 0.2, 0]], [66.71, [-0.42, 0.25, 1.06], [0, 0.2, 0]], fov=32),
    'A água passando sobre a resistência, de perto e do outro lado: a cor da água esquenta.', 'a mudança de cor da água é legível')
_dividir('P24', 'P24b', 'aquecimento', 114.5,
    cam([110.78, [0.3, 0.62, 1.7], [0, 0.45, 0]], [T_ABR, [0.22, 0.44, 1.38], [0, 0.34, 0]], [114.5, [0.22, 0.42, 1.3], [0, 0.33, 0]], fov=32),
    cam([114.5, [0.58, 0.32, 1.3], [0, 0.17, 0]], [117.28, [0.66, 0.38, 1.6], [0, 0.18, 0]], fov=34),
    'Detalhe: sem corrente, a resistência deixa de aquecer (a cor térmica some aos poucos).', '«0 W» junto do esfriamento',
    fisica=dict(grandezas=['potência'], afirmacao='sem_afirmacao', estado_coerente=dict(contatos='abertos', energia=0)))

# comparação: câmeras por plano (cortes com movimento contínuo dentro de cada plano) e RECIPIENTES transparentes que enchem no
# MESMO intervalo de tempo. Volume = vazão × tempo (validado em testes/v8/t_recipientes): a altura da água é proporcional à vazão
# (mesma seção), logo o da esquerda (4 L/min) fica com a METADE do da direita (8 L/min) em todo instante.
T_ENCHE0, T_ENCHE1 = T('Como', 85.84), 98.9    # recipientes entram no corte para P19 (vazões já estabelecidas em 85,62 s)
RECIP = dict(t_ini=T_ENCHE0, t_fim=T_ENCHE1, vazoes_lpm=[4, 8], nivel_max=0.86, raio=0.36, altura=0.62,
             volume_L=[round(q * (T_ENCHE1 - T_ENCHE0) / 60, 4) for q in (4, 8)], nota='nível = vazão × tempo / seção; a seção é igual nos dois')
# câmeras com movimento MOTIVADO (auditoria estrita: P17–P20 tinham até 7 s sem mudança de enquadramento): P17 aproxima dos dois
# chuveiros iguais; P18 desce para os jatos (4 × 8 L/min); P19 aproxima dos recipientes enchendo; P20 sobe dos recipientes às
# temperaturas. Velocidades conferidas pelo verificador de câmera abaixo (≤ 0,6°/quadro e ≤ 2 %/quadro).
for pid, c in (('P17', cam([75.09, [0, 0.55, 5.4], [0, 0.32, 0]], [80.89, [0, 0.4, 4.3], [0, 0.22, 0]], fov=36)),
               ('P18', cam([80.89, [0, 0.25, 4.9], [0, 0.0, 0]], [85.84, [0, -0.1, 4.1], [0, -0.38, 0]], fov=44)),
               ('P19', cam([85.84, [0.0, -0.22, 4.6], [0, -0.56, 0]], [92.26, [0.0, -0.42, 3.55], [0, -0.72, 0]], fov=50)),
               ('P20', cam([92.26, [0, -0.35, 4.2], [0, -0.62, 0]], [99.44, [0, 0.2, 4.6], [0, 0.12, 0]], fov=46))):
    _P[pid]['camera'] = c
    if pid in ('P19', 'P20'): _P[pid]['recipientes'] = RECIP
for _q in _P['P19']['paineis']:
    if 'mL/s' in _q['texto']: _q['y'] = 0.40      # v8: acima dos recipientes (em 0,62 cobriam a água)
_P['P22']['camera'] = cam([102.97, [1.62, 0.4, 1.05], [0.52, 0.26, 0]], [108.98, [1.05, 0.22, 1.62], [0.5, 0.24, 0]], fov=32)   # v8: órbita lenta (5,9 s parado na auditoria)
_P['P19'].setdefault('paineis', []).append(painel('mesmo tempo', 0.5, 0.22, T('distribuída', 89.56) - 0.8, px=34, cor='papel'))
_P['P18']['objetivo'] += ' v8: câmera baixa: o jato da direita fica visivelmente mais cheio.'
_P['P19']['objetivo'] += ' v8: no corte, um recipiente transparente igual sob cada chuveiro; enchem no mesmo tempo: o da esquerda recebe metade da água do da direita.'
_P['P20']['objetivo'] += ' v8: a câmera sobe dos recipientes (½ e cheio) aos chuveiros, junto das temperaturas.'
# ---------------------------------------------------------------- v9: continuidade (auditoria final)
# Cortes entre planos técnicos da MESMA cena trocavam de lado e de escala de uma vez (00:24, 00:28, 00:32, 00:44, 00:47, 00:50,
# 01:21, 01:32, 01:54). Cada sequência vira UMA trajetória contínua (curva 'continua' = Hermite/Catmull-Rom, velocidade contínua,
# aceleração e desaceleração naturais nas pontas) compartilhada pelos planos dela: os planos (e seus textos, tempos e estados)
# continuam, mas o corte entre eles fica invisível. A parada durante a fusão de entrada é declarada nas próprias chaves.
# Cortes mantidos de propósito: troca de cena (banheiro ↔ interior), olhar do personagem (P04→P05), entrada dos recipientes
# (P18→P19: montagem nova do experimento) e lembrança → presente (P25→P26).
def _cadeia(ids, chaves, fov):
    c = dict(fov=fov, curva='continua', chaves=[[t, dict(pos=p, alvo=a)] for t, p, a in chaves])
    for pid in ids: _P[pid]['camera'] = _copy.deepcopy(c)
_cadeia(('P07', 'P07b', 'P08', 'P08b', 'P09'), [
    (20.99, [0.5, 0.75, 3.4], [0, 0.42, 0]), (22.24, [0.5, 0.75, 3.4], [0, 0.42, 0]),           # fusão de entrada (parada)
    (24.6, [0.12, 0.67, 1.75], [0, 0.5, 0]),                                                     # a água entra; aproxima
    (26.9, [-0.24, 0.6, 1.1], [0, 0.49, 0]),                                                     # «diafragma» de perto
    (29.98, [0.04, 0.46, 1.18], [0, 0.35, 0]),                                                   # «fecha»: desce aos contatos
    (31.9, [0.24, 0.4, 1.12], [0, 0.3, 0]),
    (33.7, [0.5, 0.3, 1.18], [0, 0.18, 0]),                                                      # «resistência»
    (37.21, [0.7, 0.55, 3.7], [0, 0.32, 0])], 32)                                                # «automaticamente»: plano geral
_cadeia(('P11', 'P11b', 'P12', 'P12b'), [
    (39.52, [0.25, 0.3, 3.4], [0, 0, 0]), (40.77, [0.25, 0.3, 3.4], [0, 0, 0]),
    (43.94, [-0.3, 0.36, 2.9], [0, 0, 0]), (47.22, [-1.0, 0.45, 2.15], [0, 0, 0]),
    (50.4, [-0.72, -0.18, 2.45], [0, 0, 0]), (53.78, [-0.42, 0.38, 3.0], [0, 0.05, 0])], 36)
_cadeia(('P13', 'P13b', 'P14', 'P14b', 'P15'), [
    (53.68, [-0.6, 0.6, 3.6], [0, 0.3, 0]), (54.93, [-0.6, 0.6, 3.6], [0, 0.3, 0]),
    (57.6, [0.05, 0.4, 2.5], [0, 0.22, 0]), (60.4, [0.78, 0.06, 1.45], [0, 0.17, 0]),            # a resistência inteira, de baixo
    (63.7, [0.58, 0.3, 1.38], [0, 0.18, 0]), (66.3, [0.4, 0.24, 1.1], [0, 0.2, 0]),             # a água sobre a resistência
    (69.42, [0.64, 0.22, 3.1], [0, 0.15, 0])], 34)                                               # «fria… quente»: recua
_cadeia(('P17', 'P18'), [
    (75.09, [0, 0.55, 5.4], [0, 0.32, 0]), (76.34, [0, 0.55, 5.4], [0, 0.32, 0]),
    (80.9, [0, 0.4, 4.75], [0, 0.18, 0]), (85.84, [0, 0.18, 4.35], [0, -0.08, 0])], 38)
_cadeia(('P19', 'P20'), [
    (85.84, [0, -0.5, 3.15], [0, -0.78, 0]), (92.26, [0, -0.32, 3.95], [0, -0.58, 0]),
    (99.34, [0, 0.2, 4.6], [0, 0.12, 0])], 46)
_cadeia(('P21', 'P22'), [                                                                       # v9: aproxima do seletor e orbita, sem corte (01:43)
    (99.34, [1.9, 0.55, 2.1], [0.4, 0.3, 0]), (100.19, [1.9, 0.55, 2.1], [0.4, 0.3, 0]),
    (102.97, [1.58, 0.37, 1.2], [0.52, 0.26, 0]), (108.98, [1.05, 0.22, 1.62], [0.5, 0.24, 0])], 32)
_cadeia(('P24', 'P24b'), [
    (110.78, [0.3, 0.62, 1.7], [0, 0.45, 0]), (112.03, [0.3, 0.62, 1.7], [0, 0.45, 0]),         # «retorna»: o diafragma
    (113.86, [0.2, 0.46, 1.32], [0, 0.34, 0]),                                                   # «abrem»: os contatos
    (115.4, [0.4, 0.31, 1.2], [0, 0.19, 0]),                                                     # «interrompido»: a resistência
    (117.28, [0.62, 0.42, 1.75], [0, 0.22, 0])], 32)
# P24: a água da câmara escoa em 1,2 s depois que os contatos abrem (antes sumia em 0,1 s: "objeto desaparecendo")
_P['P24']['estado']['cheia'] = [[0, 1], [round(T_ABR + 0.6, 3), 1], [round(T_ABR + 1.8, 3), 0]]
_P['P24b']['estado']['cheia'] = _copy.deepcopy(_P['P24']['estado']['cheia'])
# P30: a tampa ia a 1,0 e voltava sem pausa; em ≥ 0,98 o modelo a esconde → sumia por 7 quadros (a "piscada" de 02:14).
# Agora abre até 0,62 (interior todo visível, tampa sempre em quadro), segura 0,45 s e fecha, sem tocar no limite.
_P['P30']['estado']['raioX'] = [[133.0, 0], [134.5, 0.62], [134.95, 0.62], [136.15, 0]]
# P21–P22: o seletor só muda com o chuveiro DESLIGADO (registro fechado, sem jatos), como pedem os fabricantes; aviso discreto
for pid in ('P21', 'P22'):
    _P[pid]['estado']['jatos'] = [[0, 0]]; _P[pid]['estado']['calor'] = [[0, 0]]
_P['P22'].setdefault('paineis', []).append(painel('mude o seletor com o chuveiro desligado', 0.5, 0.235, round(T_VER - 0.25, 3), px=30, cor='papel'))
_P['P22']['objetivo'] += ' v9: com o chuveiro desligado (sem jatos): o seletor não deve ser mudado com o registro aberto.'

# textos que entram perto do fim do plano continuam no plano seguinte da cadeia (mesmo lugar, já visíveis) e saem depois:
# senão ficariam < 1 s na tela (ex.: «contatos abertos» 0,02 s, «5.500 W» 0,1 s)
def _leva(pa, pb, texto, ate):
    for q in _P[pa].get('paineis', []):
        if q['texto'] == texto: _P[pb].setdefault('paineis', []).insert(0, dict(q, ate=ate)); return
    for r in _P[pa].get('rotulos', []):
        if r['texto'] == texto:
            r2 = {k: v for k, v in r.items() if k not in ('de_s', 'ate_s')}; r2.update(de_s=-0.4, ate_s=round(ate - _P[pb]['_t0'], 3))
            _P[pb].setdefault('rotulos', []).insert(0, r2); return
    raise KeyError(texto)
_leva('P07b', 'P08', 'diafragma', 28.6); _leva('P08', 'P08b', 'contatos', 32.4); _leva('P08b', 'P09', 'resistência', 35.3)
_leva('P11b', 'P12', 'agitação térmica', 48.4); _leva('P12', 'P12b', 'Efeito Joule', 52.6); _leva('P13', 'P13b', '5.500 W', 57.6)
_leva('P14b', 'P15', 'calor → água', 67.4); _leva('P17', 'P18', 'água a 24 °C', 81.9); _leva('P24', 'P24b', 'contatos abertos', 115.0)
# textos nas cadeias: o corte agora é invisível, então o texto de um plano não pode sumir de uma vez no limite. Sai em fade
# (0,3 s) terminando 0,05 s antes do limite — salvo quando o plano seguinte mostra o MESMO texto no mesmo lugar (continua).
for _cad in (('P21', 'P22'), ('P07', 'P07b', 'P08', 'P08b', 'P09'), ('P11', 'P11b', 'P12', 'P12b'), ('P13', 'P13b', 'P14', 'P14b', 'P15'), ('P17', 'P18'), ('P19', 'P20'), ('P24', 'P24b')):
    for a, b in zip(_cad, _cad[1:]):
        pa, pb = _P[a], _P[b]; fim = pb['_t0']
        for q in pa.get('paineis', []):
            segue = any(r['texto'] == q['texto'] and r['x'] == q['x'] and r['y'] == q['y'] and r['de'] <= fim + 0.01 for r in pb.get('paineis', []))
            if not segue and ('ate' not in q or q['ate'] > fim - 0.35): q['ate'] = round(fim - 0.35, 3)
        for r in pa.get('rotulos', []):
            segue = any(x['texto'] == r['texto'] and x['de_s'] <= 0.01 for x in pb.get('rotulos', []))
            if not segue and ('ate_s' not in r or pa['_t0'] + r['ate_s'] > fim - 0.35): r['ate_s'] = round(fim - 0.35 - pa['_t0'], 3)
for _p in planos: _p.pop('_t0', None)

# ---------------------------------------------------------------- regras de transição (Manual A4 v2.2)
# 1) Fusão entre cenas de conteúdo muito diferente: 0,6 s (a 0,4 s o verificador do render acusou salto no P02, corr 0,910).
# 2) Durante a fusão a câmera do plano que ENTRA fica parada (o movimento começa depois): fusão + movimento somados geravam
#    a maior diferença entre quadros. O limite do verificador NÃO foi alterado.
# 3) Fusão entre ambientes de LUMINÂNCIA diferente (claros: banheiro, quadro; escuros: corte, joule, comparação): 1,0 s — a 0,6 s a
#    dissolução corte→joule deu 10 níveis de diferença por quadro (P11 q1199). Mesma regra para todas as trocas claro↔escuro.
CLARO = {'banheiro', 'quadro'}
for i, p in enumerate(planos):
    m = p['transicao_entrada']
    if m.startswith('fusao_'):
        f = max(float(m.split('_')[1]), 0.6)
        if i and ((planos[i - 1]['cena'] in CLARO) != (p['cena'] in CLARO) or {planos[i - 1]['cena'], p['cena']} == {'corte', 'joule'}): f = 1.0
        p['transicao_entrada'] = f'fusao_{f:g}'
        ch = p['camera']['chaves']; t_ini = ch[0][0]
        if len(ch) > 1 and ch[1][0] > t_ini + f + 0.05 and p['camera'].get('curva') != 'continua':
            ch.insert(1, [round(t_ini + f + 0.25, 3), dict(ch[0][1])])
sb = dict(
    projeto='episodio_05_chuveiro/producao',
    nota='EP05 — animatic/prévia de produção (NÃO é o render definitivo). Narração original intacta (146,99 s). Chaves em tempo global.',
    voz=dict(arquivo='voz/narracao_completa.wav', palavras='voz/palavras.json', atraso_s=0.0,
             licenca='ElevenLabs, plano pago (informado pelo proprietário em 10/12/2026); evidência do plano na data da geração PENDENTE'),
    identidade=dict(fundo='#202B57', papel='#F6F4EC', destaque='#F3B544', fonte='Montserrat',
                    personagem='personagem original do EP05 (modelos/personagem.js), sem recursos de terceiros', amostras_fundo=[]),
    formato=dict(fps=30, largura=1080, altura=1920, previa=[540, 960], zona_legenda=[0.7, 0.79], area_segura=dict(x=[0.06, 0.94], y=[0.06, 0.86]),
                 rotulos=dict(escala=1.14, escala_valor=1.12, fundo='rgba(14,18,34,0.52)', linha=1.25, conter=True), avisos=dict(escala=1.16), fusao_textos_saem=True),
    roteiro='../roteiro/roteiro_oficial.txt', ciencia='../ciencia/modelo.json',
    modulos=['../modelos/personagem.js', '../modelos/expressoes.js', '../modelos/banheiro.js', '../modelos/chuveiro.js'],
    fim=dict(apos_ultima_palavra_s=0.25),
    validacao=dict(coplanares='mesma_orientacao+triangulos', proximidade_min_m=0.15,
                   nota_proximidade='o banheiro tem closes reais de objetos pequenos (registro, mão) a < 0,5 m; o mínimo foi baixado a 0,15 m APENAS para não cortar geometria na lente (near = 5 mm)'),
    legendas=dict(estilo='blocos_acompanhados', max_palavras=4, max_car=24, max_s=1.8,
                  destaques=['diafragma', 'contatos', 'resistência', 'joule', 'vazão', 'potência', 'seletor'],
                  substituicoes=[['cinco mil e quinhentos', '5.500'], ['vinte e quatro', '24'], ['quarenta e três', '43'], ['trinta e quatro', '34'], ['quatro litros', '4 litros'], ['oito', '8']],
                  destaque_contorno=['&H00140C08&', 2]),
    revisao_usuario=[
        'Choque do início: breve, cômico, legível e claramente um DEFEITO (não funcionamento normal)?',
        'Personagem: carismático, expressivo e coerente do início ao fim (susto, curiosidade, alegria)?',
        'Banheiro: reconhecível como banheiro residencial brasileiro; luz agradável?',
        'Mecanismo: entrada → diafragma → atuador → contatos → resistência → espalhador legível e na ordem da narração?',
        'Efeito Joule (escala atômica): claro, sem parecer "eletricidade como fluido"?',
        'Comparação 4 × 8 L/min: dois chuveiros iguais; números (43 e 34 °C) legíveis e marcados como calculados?',
        'Seletor verão × inverno e desligamento automático compreensíveis?',
        'Aviso de segurança: responsável, sem ensinar reparo; profissional reconhecível?',
        'Final: banho feliz até o último quadro (alívio, sem erguer os braços); chamada com positivo e aceno, SEM desenho no vidro, sem símbolo, sem vinheta?',
        'Animação v6: braços e mãos com peso e intenção (nada de "cilindros soltos"); gestos sem repetição mecânica?',
        'Registro (P06, P16, P23): aproximação → contato → dedos fecham → giro junto com a manopla → solta → volta, convincente?',
        'Abertura: banho natural antes do incidente; reação ao choque (surpresa, contração, afastamento, preocupação) sem parecer dança?',
        'Aviso (P25–P26): a retomada se lê como lembrança do incidente (não um segundo choque) e ele interrompe o uso?',
        'Ritmo: alguma mudança visual a cada 2–4 s; nada parado demais?',
    ],
    planos=planos,
)
# 'def' é palavra reservada em Python: os estados foram passados com **{'def': ...}; confere que nenhum plano ficou sem.
# ---------------------------------------------------------------- verificação: velocidade da câmera (antes do render)
# Amostra as chaves a 30 qps com a MESMA interpolação do motor (smoothstep por trecho) e mede, por quadro, o giro da direção de
# visão (°) e o deslocamento relativo da posição (Δpos / distância ao alvo). Limites do EP05 (conservadores, abaixo do 3 %/quadro
# do validador de velocidade em tela): giro ≤ 0,6°/quadro e Δpos/dist ≤ 2 %/quadro (aproximação sem giro muda só a escala).
def _sm(x): x = min(1, max(0, x)); return x * x * (3 - 2 * x)
def _kc(ch, t):
    """Hermite cúbica com tangentes de Catmull-Rom não uniformes (= cenas.js KC)."""
    n = len(ch)
    if t <= ch[0][0]: return ch[0][1]
    if t >= ch[-1][0]: return ch[-1][1]
    def tang(k, c, j):
        if k == 0 or k == n - 1 or ch[k][1] == ch[k - 1][1] or ch[k][1] == ch[k + 1][1]: return 0.0
        return (ch[k + 1][1][c][j] - ch[k - 1][1][c][j]) / (ch[k + 1][0] - ch[k - 1][0])
    i = 0
    while i + 1 < n and t > ch[i + 1][0]: i += 1
    (t0, a), (t1, b) = ch[i], ch[i + 1]; h = max(1e-6, t1 - t0); s = (t - t0) / h
    h00, h10, h01, h11 = 2 * s ** 3 - 3 * s ** 2 + 1, s ** 3 - 2 * s ** 2 + s, -2 * s ** 3 + 3 * s ** 2, s ** 3 - s ** 2
    return {c: [h00 * a[c][j] + h10 * h * tang(i, c, j) + h01 * b[c][j] + h11 * h * tang(i + 1, c, j) for j in range(3)] for c in ('pos', 'alvo')}
def _k(ch, t, lin=False):
    if t <= ch[0][0]: return ch[0][1]
    for i in range(len(ch) - 1):
        (t0, a), (t1, b) = ch[i], ch[i + 1]
        if t <= t1:
            k = (lambda x: min(1, max(0, x)) if lin else _sm(x))((t - t0) / max(1e-6, t1 - t0)); return {c: [x + (y - x) * k for x, y in zip(a[c], b[c])] for c in ('pos', 'alvo')}
    return ch[-1][1]
rapidos = []
for p in planos:
    ch = p['camera']['chaves']; t0 = ch[0][0]; t1 = ch[-1][0]; pior = (0, 0, 0)
    n = int((t1 - t0) * 30)
    for q in range(1, n + 1):
        cv = p['camera'].get('curva'); lin = cv == 'linear'
        a, b = ((_kc(ch, t0 + (q - 1) / 30), _kc(ch, t0 + q / 30)) if cv == 'continua' else (_k(ch, t0 + (q - 1) / 30, lin), _k(ch, t0 + q / 30, lin)))
        va = [y - x for x, y in zip(a['pos'], a['alvo'])]; vb = [y - x for x, y in zip(b['pos'], b['alvo'])]
        na, nb = math.sqrt(sum(x * x for x in va)), math.sqrt(sum(x * x for x in vb))
        ang = math.degrees(math.acos(max(-1, min(1, sum(x * y for x, y in zip(va, vb)) / (na * nb)))))
        dp = math.sqrt(sum((x - y) ** 2 for x, y in zip(a['pos'], b['pos']))) / na * 100
        if max(ang / 0.6, dp / 1.2) > max(pior[0] / 0.6, pior[1] / 1.2): pior = (ang, dp, round(t0 + q / 30, 2))
    p['_camera_max'] = dict(giro_grau_q=round(pior[0], 3), desloc_pct_q=round(pior[1], 3), t=pior[2])
    if pior[0] > 0.6 or pior[1] > 2.0: rapidos.append((p['id'], round(pior[0], 2), round(pior[1], 2), pior[2]))
for r in rapidos: print('CÂMERA RÁPIDA', r)
open(os.path.join(AQUI, 'storyboard.json'), 'w', encoding='utf-8').write(json.dumps(sb, ensure_ascii=False, indent=1))
# decupagem legível
L = ['# EP05 — decupagem (gerada de producao/gerar_storyboard.py)', '',
     '| Plano | Início (palavra) | Cena | Transição | Objetivo | Fenômeno | Textos | Som (proposta) | Aceitação |', '|---|---|---|---|---|---|---|---|---|']
for p in planos:
    txt = '; '.join([r['texto'] for r in p.get('rotulos', [])] + [q['texto'] for q in p.get('paineis', [])]) or '—'
    L.append(f"| {p['id']} | «{p['inicio']['palavra']}» #{p['inicio']['ocorrencia']} | {p['cena']} | {p['transicao_entrada']} | {p['objetivo']} | {p.get('fenomeno', '—')} | {txt} | {p.get('som', '—')} | {p.get('aceitacao', '—')} |")
os.makedirs(os.path.join(EP, 'decupagem'), exist_ok=True)
open(os.path.join(EP, 'decupagem', 'resumo_planos.md'), 'w', encoding='utf-8').write('\n'.join(L) + '\n')
print(len(planos), 'planos →', os.path.join(AQUI, 'storyboard.json'))
