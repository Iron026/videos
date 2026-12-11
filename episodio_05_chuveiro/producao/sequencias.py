"""EP05 v6 — sequências de atuação dos personagens, em tempo GLOBAL da narração.

Cada função devolve (partitura, estado) — a partitura vai para o plano (personagem/eletricista/banhista) e o estado traz as
chaves do registro e da vazão que a MESMA ação produz (mão e manopla no mesmo instante). Usado por gerar_storyboard.py e
pelos testes isolados (testes/v6/gerar_testes.py). Motivação de cada gesto: docs/v6/02_rig_e_atuacao.md.
"""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from acoes import Partitura, corpo, SOLTO, manipular_registro, pega_registro, REG, CHUV, JATO

AQUI = os.path.dirname(os.path.abspath(__file__))
_PAL = None


def T(palavra, perto, fim=False):
    """Instante real (s) da palavra mais próxima de `perto` (voz/palavras.json)."""
    global _PAL
    if _PAL is None:
        d = json.load(open(os.path.join(AQUI, 'voz', 'palavras.json'), encoding='utf-8'))
        _PAL = d['palavras'] if isinstance(d, dict) else d
    norm = lambda w: ''.join(c for c in w.lower() if c.isalnum())
    cand = [w for w in _PAL if norm(w.get('w') or w.get('palavra')) == norm(palavra)]
    w = min(cand, key=lambda w: abs(w['s'] - perto))
    assert abs(w['s'] - perto) < 1.0, (palavra, perto, w['s'])
    return round(w['e'] if fim else w['s'], 3)


CAMERA = dict(ref='obj', obj='camera')

# câmeras de PRODUÇÃO dos planos com personagem (fonte única: o storyboard e os testes usam estas; o "olhar para o espectador"
# mira a posição da câmera do plano — ponto fixo, sem saltar quando a câmera muda no corte)
def _c(fov, *ch, curva=None):
    d = dict(fov=fov, chaves=[[t, dict(pos=list(p), alvo=list(a))] for t, p, a in ch]); return d
CAMERAS = {
    'P01': _c(74, (0.9, (0.76, 1.42, -0.3), (0.0, 1.22, -0.17)), (1.8, (0.768, 1.435, -0.148), (-0.167, 1.235, -0.071))),   # v6: a câmera acompanha o 1º tempo do recuo (0,9–1,8 s) e para; o 2º tempo acontece no corte para o P02
    'P02': _c(46, (3.28, (0.75, 1.62, 1.25), (-0.1, 1.72, -0.12)), (7.18, (0.8, 1.62, 1.35), (-0.1, 1.72, -0.12))),   # o personagem E o chuveiro no quadro (antes o braço que aponta entrava solto pela borda)
    'P03': _c(40, (7.18, (0.62, 1.58, 0.3), (-0.25, 1.52, 0.0)), (9.3, (0.58, 1.58, 0.26), (-0.25, 1.53, 0.0))),
    'P04': _c(58, (9.3, (0.52, 2.02, -0.52), (-0.06, 1.38, 0.04)), (15.66, (0.51, 2.01, -0.5), (-0.05, 1.39, 0.04))),   # v6 rev.: mais aberta (cabeça, tronco e jato); antes, close que cortava a cabeça e punha as etiquetas sobre ela   # ponto de vista do chuveiro (fixa): o rosto olhando para cima
    'P06': _c(54, (18.34, (0.88, 1.28, 0.12), (0.28, 0.96, -0.48)), (21.09, (0.86, 1.27, 0.08), (0.28, 0.96, -0.48))),   # v6 rev.: mais aberta e mais baixa — mão, antebraço e registro no quadro desde o início do gesto (antes a mão surgia da borda e o render parava em P06)
    'P16': _c(78, (69.42, (0.74, 1.52, 0.4), (0.12, 1.28, -0.3)), (75.19, (0.73, 1.52, 0.36), (0.1, 1.3, -0.28))),   # junto ao vidro: perfil + registro na ação; rosto 3/4 quando ele se volta
    'P23': _c(54, (108.88, (0.88, 1.28, 0.12), (0.28, 0.96, -0.48)), (110.9, (0.86, 1.27, 0.08), (0.28, 0.96, -0.48))),   # mesmo enquadramento do P06
    'P26': _c(40, (121.39, (0.55, 1.52, 2.45), (0.28, 1.38, 0.7)), (124.06, (0.58, 1.52, 2.35), (0.28, 1.4, 0.72))),
    'P27': _c(44, (123.76, (0.12, 1.55, 2.55), (-0.1, 1.4, 0.25)), (126.28, (0.1, 1.55, 2.4), (-0.11, 1.41, 0.25))),   # perpendicular à linha entre os dois: os dois rostos
    'P28': _c(44, (126.28, (0.02, 1.56, 2.3), (-0.12, 1.42, 0.28)), (128.86, (0.0, 1.56, 2.2), (-0.12, 1.43, 0.28))),
    'P29': _c(40, (128.76, (0.82, 1.6, 1.25), (0.02, 1.5, -0.2)), (131.78, (0.75, 1.6, 1.12), (0.02, 1.52, -0.2))),
    'P30': _c(30, (131.78, (0.62, 2.12, 0.62), (0.0, 2.03, -0.26)), (136.38, (0.5, 2.1, 0.55), (0.0, 2.03, -0.26))),
    'P31': _c(42, (136.28, (0.85, 1.55, 1.5), (0.1, 1.48, -0.15)), (141.24, (0.8, 1.55, 1.42), (0.08, 1.48, -0.16))),
    'P32': _c(42, (141.24, (0.8, 1.55, 1.42), (0.08, 1.48, -0.16)), (146.93, (0.72, 1.56, 1.25), (0.05, 1.5, -0.18))),
}
CAMERAS['P25'] = dict(CAMERAS['P01'])   # retomada: a MESMA câmera do P01 no tempo de origem (a lembrança repete o enquadramento; antes fixa e mais fechada, o recuo atravessava o quadro)


def cam_pos(pid, t):
    ch = CAMERAS[pid]['chaves']
    if t <= ch[0][0]: return ch[0][1]['pos']
    for (t0, a), (t1, b) in zip(ch, ch[1:]):
        if t <= t1:
            k = (t - t0) / max(1e-6, t1 - t0); return [round(x + (y - x) * k, 3) for x, y in zip(a['pos'], b['pos'])]
    return ch[-1][1]['pos']


# ---------------------------------------------------------------------------------------------------------------- P06
def abrir_registro():
    """P06 (18,34–21,09) "Tudo começa quando você abre o registro." Ele está no box, de frente para a parede, e abre o registro
    com a mão direita: aproxima, pega, gira 1/4 de volta em "abre", solta e a mão volta; a água começa; ele olha o chuveiro."""
    t_abre = T('abre', 19.86)
    P = Partitura('abrir_registro', 18.2, 22.2, centro=[0.17, -0.2], yaw=2.85, semente=6, expr0='neutro')
    P.respira(18.2, 0.1, 0.8, 3.8)
    P.olhar(18.2, dict(ref='obj', obj='registro'), dur=0.2)
    P.expr(18.4, 0.4, 'concentrado')
    # antecipação: o tronco recua um pouco e então inclina para o alcance; o peso vai para a frente
    P.corpo(18.2, 0.25, 'suave', flexao=-0.03)
    P.corpo(18.4, 0.7, 'suave', flexao=0.08, dz=0.02, peso=0.3)   # inclina junto com a aproximação (0,85 s; antes 0,45 s — rápido demais)
    # o plano começa com a ação em andamento (abre em fusão): a mão direita já está a caminho do registro, visível no quadro
    P.d.setdefault('maos0', [dict(SOLTO), dict(SOLTO)])[0] = corpo([-0.17, 1.02, 0.24], [0.15, 0.25, 1], [0.85, 0.0, 0.2], polo=[-0.3, -1, -0.3])
    e = manipular_registro(P, 0, t_alcance=18.45, t_contato=19.4, t_gira0=t_abre + 0.02, t_gira1=t_abre + 0.78, t_solta=t_abre + 0.9,
                           r0=0, r1=1, volta=SOLTO, dur_volta=1.3)   # retorno sem pressa (acontece durante a fusão para o P07; com 0,65 s o render parava em P07 q636)
    # a água começa: ele endireita o corpo e olha para o chuveiro, satisfeito
    P.corpo(t_abre + 0.9, 0.7, 'suave', flexao=-0.03, dz=0.0, peso=0.0)          # endireita o tronco
    P.olhar(t_abre + 0.7, [0.03, 1.72, -0.3], durCabeca=0.5, piscar=True, peso=0.85)   # confere a água que começa a cair
    P.expr(t_abre + 0.75, 0.5, 'relaxado')
    estado = dict(registro=e['registro'], vazao=e['registro'], vapor=[[0, 0]])
    return P.fim(), estado


# ------------------------------------------------------------------------------------------------- utilidades de atuação
def esfregar(P, i, t0, t1, a, b, periodo=0.8, dedos=None, palma=None, polo=None):
    """Mão i esfrega (lava) entre dois pontos do corpo, ida e volta, sem parar nas pontas (curva suave por meio período).
    Declara o contato intencional com o próprio corpo (tolerância de interpenetração do teste)."""
    k, t = 0, t0
    while t < t1 - 1e-6:
        alvo = a if k % 2 else b
        P.mao(i, t, periodo / 2, corpo(alvo, dedos, palma, polo), 'suave', arco=0.0)
        t += periodo / 2; k += 1
    P.d.setdefault('contatoCorpo', []).append([round(t0 + periodo / 2, 3), round(t1, 3), i])


def mostrar(P, i, a, b):
    P.d.setdefault('mostrar', []).append([round(a, 3), round(b, 3), i])


def reflexo(P, a, b):
    P.d.setdefault('reflexo', []).append([round(a, 3), round(b, 3)])


# ------------------------------------------------------------------------------------------------ geometria auxiliar
import math as _m


def para_corpo(centro, yaw, pw):
    """ponto de mundo → referencial do corpo [lateral(+esq), altura, frente]"""
    fw, lt = (_m.sin(yaw), _m.cos(yaw)), (_m.cos(yaw), -_m.sin(yaw))
    dx, dz = pw[0] - centro[0], pw[2] - centro[1]
    return [round(dx * lt[0] + dz * lt[1], 4), round(pw[1], 4), round(dx * fw[0] + dz * fw[1], 4)]


def dir_corpo(yaw, dw):
    fw, lt = (_m.sin(yaw), _m.cos(yaw)), (_m.cos(yaw), -_m.sin(yaw))
    v = [dw[0] * lt[0] + dw[2] * lt[1], dw[1], dw[0] * fw[0] + dw[2] * fw[1]]
    n = _m.sqrt(sum(x * x for x in v)); return [round(x / n, 4) for x in v]


def apontar_para(centro, yaw, i, alvo_w, ombro_h=1.27, dist=0.43):
    """alvo de mão (corpo) para apontar o indicador da mão i para um ponto de mundo"""
    lt, fw = (_m.cos(yaw), -_m.sin(yaw)), (_m.sin(yaw), _m.cos(yaw)); sd = 1 if i else -1
    om = [centro[0] + lt[0] * sd * 0.185, ombro_h, centro[1] + lt[1] * sd * 0.185]
    d = [alvo_w[0] - om[0], alvo_w[1] - om[1], alvo_w[2] - om[2]]; n = _m.sqrt(sum(x * x for x in d)); d = [x / n for x in d]
    mao = [om[0] + d[0] * dist, om[1] + d[1] * dist, om[2] + d[2] * dist]
    dc = dir_corpo(yaw, d)
    return corpo(para_corpo(centro, yaw, mao), dc, [-sd * 0.7, -0.7, 0.0])   # palma para dentro e para baixo (pronação natural)


def toque_registro(i, palma_c_w, dedos_w, palma_w, r):
    """toque/pegada definida em MUNDO e convertida para o referencial da manopla no estado r (giro −r·90° em z)"""
    a = r * _m.pi / 2                          # inverso do giro da manopla
    rot = lambda v: [v[0] * _m.cos(a) - v[1] * _m.sin(a), v[0] * _m.sin(a) + v[1] * _m.cos(a), v[2]]
    n = _m.sqrt(sum(x * x for x in dedos_w)); d = [x / n for x in dedos_w]
    punho = [palma_c_w[k] - d[k] * 0.04 - REG[k] for k in range(3)]
    return dict(ref='obj', obj='registro', p=[round(x, 4) for x in rot(punho)], dedos=[round(x, 4) for x in rot(d)], palma=[round(x, 4) for x in rot(palma_w)])


# ------------------------------------------------------------------------------------------------ P01–P05 (0 – 18,34)
def abertura():
    """P01 "Opa! Esse banho não começou muito bem!": ele toma banho, relaxado, esfregando o braço; a mão esquerda vai ao
    registro para ajustar a água; ao encostar leva um CHOQUE (defeito): contração breve, a mão recua num reflexo, ele sai da
    água com um passo, olha a mão, gira para o chuveiro, preocupado; em "bem!" olha para o espectador.
    P02–P04: fora da água, observa o chuveiro com cautela e curiosidade. P05: continua olhando para cima."""
    C0, Y0 = [0.0, -0.16], 1.6            # de frente para o vidro; o registro fica à frente-esquerda (o braço alcança para a frente)
    P = Partitura('abertura', 0.0, 18.4, centro=C0, yaw=Y0, semente=3, expr0='relaxado',
                  maos0=[corpo([-0.11, 1.2, 0.165], [0.7, 0.65, 0.1], [0, 0, -1]), 'TOQUE_PRE'])
    P.respira(0.0, 0.1, 0.9, 4.2)
    P.cabeca(0.0, 0.1, pitch=-0.12, roll=0.05)
    esfregar(P, 0, 0.0, 0.45, [-0.11, 1.2, 0.165], [-0.07, 1.12, 0.155], periodo=0.9, dedos=[0.7, 0.65, 0.1], palma=[0, 0, -1])   # ensaboa o próprio peito (não cruza o corpo)
    P.d['contatoCorpo'].append([0.0, 0.5, 0])
    # a mão esquerda já ia ao registro (ajustar a água): aproxima e encosta, palma para baixo sobre o braço da cruz
    toque = toque_registro(1, [0.272, 1.152, -0.548], [0.8, -0.35, -0.5], [0.0, -1.0, 0.0], r=1)
    pre = dict(toque, p=[toque['p'][0], toque['p'][1], toque['p'][2] + 0.09])
    P.d['maos0'][1] = pre                                          # o vídeo começa com a mão já a caminho do registro
    P.olhar(0.0, dict(ref='obj', obj='registro'), durCabeca=0.35)
    P.dedos(1, 0.0, 0.2, 'aberta')
    P.mao(1, 0.08, 0.32, toque, 'suave', arco=0.0)   # parte e chega sem tranco
    P.dedos(1, 0.32, 0.1, 'relaxada')
    # CHOQUE (defeito) em 0,42 s: contração breve; a mão recua num reflexo; a outra vai ao peito
    tc = 0.42
    P.choque(tc, 0.3); reflexo(P, tc - 0.02, tc + 0.6); P.sem_piscar(tc - 0.1, tc + 0.7)
    P.expr(tc + 0.02, 0.4, 'choque'); P.cabeca(tc, 0.35, 'suave', pitch=0.05, roll=0.0)   # reação escalonada: contração → rosto → mãos (ação sobreposta; sem salto de imagem em close)
    P.mao(1, tc + 0.05, 0.7, corpo([0.14, 1.24, 0.26], [0.15, 0.45, 1], [-0.4, -0.1, 1], polo=[0.3, -1, 0.5]), 'suave', arco=0.0)   # recuo reto para o peito, cotovelo para baixo (longe da parede)
    P.dedos(1, tc + 0.05, 0.12, 'aberta')
    P.mao(0, tc + 0.3, 0.75, corpo([0.03, 1.3, 0.2], [0.35, 0.55, 0.5], [0.2, 0, -1]), 'suave')   # depois do reflexo da outra mão (sobreposição, não simultâneo)
    P.d['contatoCorpo'].append([tc + 0.3, 2.2, 0])
    P.corpo(tc, 0.2, 'sai', flexao=-0.07)
    # recua, saindo da água: dois passos para trás e para a direita (pés plantados, peso transferido). Dali o chuveiro fica
    # 40° à esquerda e o espectador 40° à direita: ele olha um e outro sem girar o corpo (o rosto continua visível)
    C1 = [-0.25, 0.0]
    P.expr(0.8, 0.3, 'susto')
    Cm = [-0.19, -0.04]                  # recuo em DOIS tempos: passo reflexo logo após o choque e, depois do balanço de cabeça, mais um
    P.mover(0.82, 0.9, Cm, 1.6, primeiro=0)   # (22 + 8 cm: o 1º já o tira de baixo do jato; um só de 30 cm em 1 s, em close, estroboscopava na tela)
    P.mover(2.95, 0.9, C1, 1.6, primeiro=0)   # 2º tempo depois do balanço de cabeça; atravessa o corte para o P02 (plano aberto)
    P.corpo(1.0, 0.4, 'suave', flexao=0.04)
    # olha a própria mão (o que foi isso?) e sacode de leve o formigamento
    P.olhar(1.4, dict(ref='corpo', p=[0.15, 1.22, 0.28]), durCabeca=0.6, piscar=True)
    for k, (x, y) in enumerate([(0.17, 1.2), (0.14, 1.24), (0.16, 1.22)]):
        P.mao(1, 1.45 + 0.22 * k, 0.22, corpo([x, y, 0.26], [0.15, 0.45, 1], [-0.4, -0.1, 1], polo=[0.3, -1, 0.5]), 'suave')
    P.expr(1.7, 0.6, 'preocupado')
    # olha o chuveiro (à esquerda), desconfiado
    Y1 = 1.6
    P.olhar(1.85, dict(ref='corpo', p=[0.3, 1.55, 0.4]), durCabeca=0.5, peso=0.8)          # virada grande em DUAS etapas (como uma pessoa):
    P.olhar(2.2, [0.0, 1.84, -0.26], durCabeca=0.6, atrasoCabeca=0.03, peso=0.85)           # o alvo nunca sai do alcance dos olhos e o giro é suave
    P.mao(0, 1.95, 0.75, corpo([0.13, 1.2, 0.22], [0.9, -0.2, 0.3], [0, 0.3, -1]), 'suave')   # segura o antebraço esquerdo
    P.mao(1, 2.05, 0.75, corpo([0.2, 1.15, 0.2], [0.1, 0.3, 1], [-0.6, 0.3, 0.6]), 'suave')
    # "não começou muito bem!": balança a cabeça devagar, olhando o chuveiro (desaprovação)
    tb = T('muito', 2.38)
    P.cabeca(tb + 0.25, 0.7, roll=-0.06); P.expr(tb + 0.3, 0.5, 'desconfiado')   # sem balançar a cabeça (sobreposto ao olhar, estroboscopava): inclina e desaprova com as sobrancelhas   # balanço lento (antes 0,3 s: a cabeça 'pulava' em close)
    # P02 "Água e eletricidade...": olha o jato; em "eletricidade" sobe o olhar ao chuveiro (fios)
    P.olhar(T('Água', 3.4) - 0.1, JATO, durCabeca=0.7, peso=0.8, piscar=True)
    P.expr(T('Água', 3.4), 0.5, 'atento')
    P.mao(1, 3.3, 0.8, SOLTO, 'suave'); P.dedos(1, 3.4, 0.4, 'relaxada')
    P.mao(0, 3.9, 0.8, SOLTO, 'suave'); P.dedos(0, 4.0, 0.4, 'relaxada')   # depois do 2º passo do recuo (durante ele o cotovelo saltava)
    P.olhar(T('eletricidade', 4.04) + 0.05, [0.02, 2.02, -0.3], durCabeca=0.75, peso=0.9)
    P.corpo(T('eletricidade', 4.04), 0.6, 'suave', flexao=-0.05)
    P.expr(T('eletricidade', 4.04) + 0.3, 0.5, 'desconfiado')
    P.cabeca(4.6, 0.6, roll=-0.1)
    # "dentro do mesmo aparelho?": aponta o chuveiro com a mão ESQUERDA (o chuveiro está à esquerda) e baixa
    ta = T('aparelho', 6.14)
    P.mao(1, ta - 1.95, 1.8, apontar_para(C1, Y1, 1, CHUV, dist=0.35), 'suave'); P.dedos(1, ta - 0.95, 0.4, 'apontar')   # v9: subida em 1,8 s e braço menos estendido (dist 0,35): em 1,0 s o braço subia a > 3 %/quadro no 1080
    mostrar(P, 1, ta - 0.15, ta + 0.4)
    P.mao(1, ta + 0.4, 1.4, SOLTO, 'suave'); P.dedos(1, ta + 0.45, 0.4, 'relaxada')
    # P03 "Parece uma combinação perigosa, não é?": vira-se para o espectador (giro no lugar), preocupado; dá de ombros
    # (P03: a câmera fica à frente dele — não precisa girar)
    P.olhar(T('Parece', 7.18) - 0.25, cam_pos('P03', 7.4), durCabeca=0.7, piscar=True)
    P.expr(T('perigosa', 8.09), 0.4, 'preocupado'); P.cabeca(T('perigosa', 8.09), 0.3, roll=0.08)
    tn = T('não', 8.82)
    P.corpo(tn - 0.15, 0.28, 'suave', elev=[0.16, 0.16]); P.corpo(tn + 0.35, 0.45, 'suave', elev=[0.0, 0.0])
    P.mao(0, tn - 0.25, 0.35, corpo([-0.25, 1.0, 0.17], [0, -0.1, 1], [0.15, 1, 0]), 'suave'); P.mao(1, tn - 0.25, 0.35, corpo([0.25, 1.0, 0.17], [0, -0.1, 1], [-0.15, 1, 0]), 'suave')
    P.dedos(0, tn - 0.2, 0.3, 'aberta'); P.dedos(1, tn - 0.2, 0.3, 'aberta')
    P.mao(0, tn + 0.45, 0.55, SOLTO, 'suave'); P.mao(1, tn + 0.5, 0.55, SOLTO, 'suave')
    P.dedos(0, tn + 0.5, 0.3, 'relaxada'); P.dedos(1, tn + 0.55, 0.3, 'relaxada')
    # P04 "Mas como o chuveiro elétrico consegue...": aproxima-se (sem entrar na água) e observa, curioso; mão no queixo
    C2, Y2 = [0.0, 0.03], 3.1            # dois passos curtos em direção ao chuveiro (fora da água: 29 cm do jato)
    P.olhar(T('Mas', 9.4), CHUV, durCabeca=0.55, peso=0.9, piscar=True)
    P.mover(9.4, 1.5, C2, Y2, primeiro=1)
    P.expr(T('como', 9.79), 0.5, 'curioso'); P.cabeca(10.2, 0.6, roll=0.14)
    # mão no queixo com a ESQUERDA (lado oposto à câmera do P04, que fica acima e à direita dele): o braço direito subindo passava
    # perto da lente (cotovelo a 6 %/quadro na tela). A direita vai à cintura depois (escalonado).
    P.mao(1, 10.2, 1.6, corpo([0.02, 1.41, 0.13], [-0.15, 0.95, 0.1], [-0.2, 0.1, -1], polo=[0.15, -1, 0.2]), 'suave', arco=0.0)   # no queixo, trajeto reto; cotovelo embaixo, junto ao corpo (sem polo ia para fora na altura do ombro)
    P.dedos(1, 10.6, 0.45, 'punho')
    P.mao(0, 11.5, 1.2, corpo([-0.215, 0.99, 0.0], [-0.25, -0.7, 0.65], [1, 0, 0]), 'suave')     # mão na cintura (pose de quem pensa)
    P.d['contatoCorpo'] += [[11.4, 15.7, 1], [12.3, 15.7, 0]]
    # "água fria em água quente": acompanha a água descendo e volta ao chuveiro
    P.olhar(T('fria', 12.39) - 0.3, [0.0, 1.5, -0.26], durCabeca=0.9, peso=0.5)   # os olhos descem mais que a cabeça: vista do chuveiro, o rosto continua legível (antes: 1,3 m e 0,6 s trocavam o rosto pelo topo da cabeça e o render parava em P04 q374)
    P.olhar(T('quente', 13.51) - 0.15, [0.0, 1.86, -0.26], durCabeca=0.75, peso=0.75)   # a saída do jato: um pouco menos para cima; os olhos fazem mais
    P.expr(T('quente', 13.51), 0.5, 'atento'); P.cabeca(13.4, 0.9, roll=-0.06)
    # "em apenas alguns segundos?": olha o espectador, intrigado
    P.olhar(T('segundos', 14.75) - 0.25, cam_pos('P04', 14.6), durCabeca=0.5, piscar=True)
    P.expr(T('segundos', 14.75), 0.4, 'curioso')
    P.olhar(16.0, CHUV, durCabeca=0.6, peso=0.9)                                             # P05: volta ao chuveiro
    return P.fim(), dict(registro=[[0, 1]], vazao=[[0, 1]])


# ------------------------------------------------------------------------------------------------ P16 (69,42 – 75,1)
def ajuste_vazao():
    """P16 "Mas você já percebeu que, quando diminui a vazão do chuveiro, a água pode ficar mais quente?": no banho, ele se
    vira para a parede e fecha um pouco o registro com a mão direita (a MESMA ação de contato validada no T02/T02b) em
    "diminui"; o jato fica mais fino; volta-se, sente a água na palma, curioso, e em "quente?" entende e sorri."""
    C, Y = [0.0, -0.16], 1.6
    CR, YR = [0.15, -0.2], 2.85                                                                     # diante do registro (como no P06)
    P = Partitura('ajuste_vazao', 69.3, 75.3, centro=C, yaw=Y, semente=8, expr0='sereno',
                  maos0=[corpo([-0.11, 1.2, 0.165], [0.7, 0.65, 0.1], [0, 0, -1]), None])
    P.respira(69.3, 0.1, 1.1, 4.4)
    esfregar(P, 0, 69.3, 69.75, [-0.11, 1.2, 0.165], [-0.07, 1.12, 0.155], periodo=0.7, dedos=[0.7, 0.65, 0.1], palma=[0, 0, -1])
    P.d['contatoCorpo'].append([69.3, 69.85, 0])
    td = T('diminui', 71.44)
    P.olhar(69.6, dict(ref='obj', obj='registro'), durCabeca=0.7, piscar=True)
    P.mover(69.7, 1.35, CR, YR, primeiro=1)                                                          # vira-se para o registro (1,35 s; antes 0,8 s junto com o alcance: apressado, parava o render e estroboscopava em P16)
    P.expr(70.5, 0.45, 'concentrado')
    e = manipular_registro(P, 0, t_alcance=70.5, t_contato=td - 0.06, t_gira0=td + 0.06, t_gira1=td + 0.72, t_solta=td + 0.84, r0=1, r1=0.45,
                           volta=SOLTO, dur_volta=1.05)
    tv = td + 1.66                                                                                  # baixa o braço e SÓ ENTÃO gira (braço estendido girando com o corpo varria o quadro)
    P.mover(tv, 1.35, C, Y, primeiro=0)                                                             # volta-se para a água
    P.olhar(tv + 0.25, dict(ref='corpo', p=[0.08, 1.24, 0.34]), durCabeca=0.7, piscar=True)
    P.mao(1, tv + 0.85, 0.65, corpo([0.08, 1.22, 0.3], [0.25, 0.1, 1], [0, 1, 0], [0.3, -1, -0.3]), 'suave'); P.dedos(1, tv + 0.9, 0.4, 'aberta')
    P.expr(T('água', 73.34) - 0.2, 0.75, 'curioso')
    # (sem reajuste da mão: ela chega à água depois do giro, em "água… mais quente")
    tq = T('quente', 74.5)
    P.olhar(tq - 0.2, cam_pos('P16', tq), durCabeca=0.7, piscar=True)
    P.expr(tq, 0.45, 'entendeu')
    P.mao(1, tq + 0.3, 1.0, SOLTO, 'suave'); P.dedos(1, tq + 0.4, 0.4, 'relaxada')
    reg = [[69.0, 1]] + e['registro']
    return P.fim(), dict(registro=reg, vazao=reg, vapor=[[0, 0.35], [74.8, 0.85]])


# ------------------------------------------------------------------------------------------------ P23 (108,88 – 110,9)
def fechar_registro():
    """P23 "E quando você fecha o registro,": o mesmo contato do T02, no sentido inverso (mão direita, 1/4 de volta)."""
    tf = T('fecha', 109.82)
    P = Partitura('fechar_registro', 108.6, 111.6, centro=[0.17, -0.2], yaw=2.85, semente=9, expr0='relaxado')
    P.respira(108.7, 0.1, 0.9, 4.0)
    P.olhar(108.75, dict(ref='obj', obj='registro'), durCabeca=0.4)
    P.expr(108.95, 0.4, 'concentrado')
    P.corpo(108.9, 0.5, 'suave', flexao=0.07, dz=0.02, peso=0.3)
    P.d.setdefault('maos0', [dict(SOLTO), dict(SOLTO)])[0] = corpo([-0.17, 1.02, 0.24], [0.15, 0.25, 1], [0.85, 0.0, 0.2], polo=[-0.3, -1, -0.3])   # começa com a mão a caminho (como no P06)
    e = manipular_registro(P, 0, t_alcance=108.9, t_contato=tf - 0.25, t_gira0=tf + 0.02, t_gira1=tf + 0.76, t_solta=tf + 0.88, r0=1, r1=0, volta=SOLTO, dur_volta=1.3)   # retorno sem pressa (durante a fusão para o P24), como no P06
    P.corpo(tf + 0.9, 0.6, 'suave', flexao=0.0, dz=0.0, peso=0.0)
    reg = [[108.0, 1]] + e['registro']
    return P.fim(), dict(registro=reg, vazao=reg, vapor=[[0, 0.35], [tf + 0.8, 0.1]])


# ------------------------------------------------------------------------------------------------ P26 (121,4 – 123,77)
def interrompe():
    """P26 "Se isso acontecer, interrompa o uso e": ele JÁ saiu do box (toalha nos ombros, chuveiro desligado — não volta a
    tocar no registro que deu choque); olha o chuveiro com cautela e, em "interrompa", vira-se para o espectador e levanta a
    palma ("pare"), balançando de leve a cabeça."""
    C, Y = [0.3, 0.85], 0.1
    P = Partitura('interrompe', 121.2, 124.2, centro=C, yaw=Y, semente=11, expr0='preocupado',
                  maos0=[corpo([-0.07, 1.2, 0.17], [0.1, 1, 0.1], [0, 0, -1]), corpo([0.07, 1.2, 0.17], [-0.1, 1, 0.1], [0, 0, -1])])
    P.d['toalha'] = True
    P.dedos(0, 121.2, 0.1, 'punho'); P.dedos(1, 121.2, 0.1, 'punho')                              # segura as pontas da toalha
    P.d['contatoCorpo'] = [[121.2, 122.7, 0], [121.2, 124.2, 1]]
    P.respira(121.2, 0.1, 1.0, 3.4)
    ti = T('interrompa', 122.92)
    P.olhar(121.3, cam_pos('P26', ti), durCabeca=0.5, piscar=True)                                # fala com o espectador
    P.expr(ti - 0.2, 0.4, 'concentrado')
    P.mao(0, ti - 0.3, 0.5, corpo([-0.05, 1.24, 0.31], [0.05, 1, 0.2], [0.25, 0.05, 1], [-0.3, -1, 0.0]), 'suave'); P.dedos(0, ti - 0.25, 0.3, 'aberta')   # palma: "pare" (cotovelo para baixo)
    mostrar(P, 0, ti + 0.1, ti + 0.85)
    P.cabeca(ti + 0.1, 0.25, yaw=-0.1); P.cabeca(ti + 0.35, 0.25, yaw=0.1); P.cabeca(ti + 0.6, 0.3, yaw=0.0)
    P.mao(0, ti + 0.95, 0.5, corpo([-0.07, 1.2, 0.17], [0.1, 1, 0.1], [0, 0, -1]), 'suave'); P.dedos(0, ti + 1.0, 0.3, 'punho')
    return P.fim(), dict(registro=[[0, 0]], vazao=[[0, 0]], vapor=[[0, 0]])


# ------------------------------------------------------------------------------------------- P27–P28 (123,76 – 128,77)
CAB_ELETR = [0.25, 1.62, 0.12]; CAB_BANH = [-0.35, 1.58, 0.45]
def eletricista():
    """P27 "procure um profissional qualificado.": no quadro de distribuição, o profissional confere com o testador (mão
    direita; sem tocar em fios nem ensinar procedimento); em "qualificado" vira-se para o morador (corpo aberto para a câmera:
    os dois rostos visíveis) e acena, confiante. P28 "Pronto!": abaixa o testador e faz sinal de positivo com a mão do lado da
    câmera (esquerda)."""
    C, Y = [0.32, 0.05], 3.1
    P = Partitura('eletricista', 123.6, 129.0, centro=C, yaw=Y, semente=21, expr0='atento',
                  maos0=[corpo([-0.1, 1.3, 0.3], [0.2, 0.75, 0.6], [0.9, 0, 0.3]), SOLTO])
    P.d['dedos0'] = ['segura', 'relaxada']
    P.respira(123.6, 0.1, 0.8, 3.8)
    P.olhar(123.6, [0.33, 1.47, -0.4], durCabeca=0.45, peso=0.8)                                  # o quadro
    P.mao(0, 124.0, 0.8, corpo([-0.06, 1.36, 0.34], [0.2, 0.75, 0.6], [0.9, 0, 0.3]), 'suave')  # aproxima o testador do quadro
    P.olhar(124.5, dict(ref='corpo', p=[-0.06, 1.42, 0.36]), durCabeca=0.4, piscar=True)       # lê o testador
    P.expr(124.4, 0.4, 'concentrado')
    tq = T('qualificado', 125.14)
    P.mover(tq - 0.45, 1.3, [0.25, 0.1], 5.6, primeiro=1)                                          # vira-se para o morador pela esquerda (131°), aberto à câmera
    P.olhar(tq - 0.2, CAB_BANH, durCabeca=0.55, piscar=True, peso=0.85)
    P.mao(0, tq - 0.1, 0.8, corpo([-0.2, 1.05, 0.12], [0, -0.6, 0.8], [1, 0, 0]), 'suave')      # abaixa o testador
    P.expr(tq + 0.3, 0.4, 'confiante'); P.cabeca(tq + 0.6, 0.25, pitch=0.12); P.cabeca(tq + 0.85, 0.3, pitch=0.0)   # aceno
    tp = T('Pronto', 126.28)
    P.mao(1, tp - 0.55, 0.7, corpo([0.2, 1.33, 0.27], [0, 0.35, 1], [-0.9, 0.2, 0]), 'suave'); P.dedos(1, tp - 0.45, 0.35, 'polegar')   # positivo
    mostrar(P, 1, tp + 0.2, tp + 1.2)
    P.expr(tp, 0.35, 'feliz')
    P.mao(1, tp + 1.35, 0.6, SOLTO, 'suave'); P.dedos(1, tp + 1.4, 0.35, 'relaxada')
    P.expr(tp + 1.4, 0.5, 'confiante')
    return P.fim()


def morador():
    """P27–P28: o morador (toalha nos ombros), preocupado, acompanha o profissional; quando ele o olha, acena esperançoso;
    em "Pronto!" sente alívio: ombros caem, solta o ar, sorri e solta a toalha."""
    C, Y = [-0.35, 0.45], 1.35
    P = Partitura('morador', 123.6, 129.0, centro=C, yaw=Y, semente=22, expr0='preocupado',
                  maos0=[corpo([-0.07, 1.22, 0.17], [0.1, 1, 0.1], [0, 0, -1]), corpo([0.07, 1.22, 0.17], [-0.1, 1, 0.1], [0, 0, -1])])
    P.d['toalha'] = True; P.d['dedos0'] = ['punho', 'punho']
    P.d['contatoCorpo'] = [[123.6, 127.4, 0], [123.6, 127.4, 1]]
    P.respira(123.6, 0.1, 1.0, 3.4)
    P.olhar(123.6, [0.33, 1.47, -0.4], durCabeca=0.5, peso=0.7)
    P.corpo(123.6, 0.1, 'suave', elev=[0.06, 0.06])
    P.olhar(124.6, CAB_ELETR, durCabeca=0.5, peso=0.75)
    tq = T('qualificado', 125.14)
    P.expr(tq + 0.2, 0.4, 'atento'); P.cabeca(tq + 0.35, 0.25, pitch=0.1); P.cabeca(tq + 0.6, 0.3, pitch=0.0)
    tp = T('Pronto', 126.28)
    P.expr(tp + 0.25, 0.5, 'alivio'); P.respira(tp + 0.15, 0.6, 1.8, 3.0); P.respira(tp + 1.2, 0.8, 0.9, 4.0)
    P.corpo(tp + 0.2, 0.6, 'suave', elev=[-0.06, -0.06], flexao=0.04)                            # ombros caem (alívio)
    P.mao(0, tp + 0.6, 0.6, SOLTO, 'suave'); P.mao(1, tp + 0.7, 0.6, SOLTO, 'suave')
    P.dedos(0, tp + 0.6, 0.3, 'relaxada'); P.dedos(1, tp + 0.7, 0.3, 'relaxada')
    P.expr(T('resolvido', 127.64), 0.5, 'feliz')
    P.cabeca(127.4, 0.3, pitch=0.1); P.cabeca(127.7, 0.3, pitch=0.0)
    return P.fim()


# ------------------------------------------------------------------------------------------- P29–P32 (128,76 – 146,93)
def banho_feliz():
    """P29 "finalmente podemos aproveitar um banho tranquilo": de volta ao banho (consertado): rosto na água, olhos
    semicerrados, sorriso natural, ombros relaxados, respiração lenta; ensaboa o peito devagar; uma vez passa a mão no cabelo.
    P30: continua (a câmera está no chuveiro). P31: abre os olhos, curioso, olha a luz, a torneira e o espelho (lá fora) e
    sorri em "imaginou?". P32 "Curta... siga...": breve sinal de positivo para o espectador e um aceno; volta a se banhar,
    tranquilo, até o último quadro. Nada de braços erguidos, desenho no vidro ou símbolo."""
    C, Y = [0.02, -0.2], 0.9
    P = Partitura('banho_feliz', 128.6, 147.2, centro=C, yaw=Y, semente=31, expr0='sereno',
                  maos0=[corpo([-0.11, 1.2, 0.165], [0.7, 0.65, 0.1], [0, 0, -1]), SOLTO])
    P.respira(128.6, 0.1, 1.4, 4.8)
    P.corpo(128.6, 0.1, 'suave', elev=[-0.05, -0.05])                                              # ombros relaxados
    P.cabeca(128.6, 0.1, pitch=-0.18, roll=0.04)                                                   # rosto na água
    P.olhar(128.6, [0.41, 2.08, 0.11], durCabeca=0.5, peso=0.5)
    P.expr(129.2, 0.6, dict(palpebra=0.78, sorriso=0.85, boca=0.06, bocaForma='D', sobrancelha=[0.2, 0.2], sobrancelhaAng=[0.15, 0.15], pupila=1.0, arrepio=0))
    esfregar(P, 0, 128.6, 136.3, [-0.11, 1.2, 0.165], [-0.07, 1.12, 0.155], periodo=1.3, dedos=[0.7, 0.65, 0.1], palma=[0, 0, -1])
    P.d['contatoCorpo'].append([128.6, 136.4, 0])
    # a mão esquerda ensaboa a barriga, do mesmo lado, num ritmo defasado (nada cruza o corpo, nada acima dos ombros)
    P.mao(1, 129.4, 0.8, corpo([0.1, 1.12, 0.15], [-0.35, 0.9, 0.1], [0, 0, -1]), 'suave'); P.dedos(1, 129.5, 0.4, 'esfrega')
    esfregar(P, 1, 130.2, 135.8, [0.1, 1.12, 0.15], [0.07, 1.03, 0.145], periodo=1.6, dedos=[-0.35, 0.9, 0.1], palma=[0, 0, -1])
    P.mao(1, 135.8, 0.7, SOLTO, 'suave'); P.dedos(1, 135.9, 0.4, 'relaxada')
    P.d['contatoCorpo'].append([129.9, 135.9, 1])
    # P31: curiosidade — olha a luz, a torneira e o espelho (fora do box) e sorri
    P.expr(136.5, 0.5, 'curioso'); P.cabeca(136.4, 0.5, pitch=0.0, roll=0.0)
    P.mao(0, 136.4, 0.7, SOLTO, 'suave'); P.dedos(0, 136.5, 0.4, 'relaxada')
    P.olhar(T('coisas', 137.07), [1.45, 2.5, 0.2], durCabeca=0.55, peso=0.8, piscar=True)
    P.olhar(T('cotidiano', 137.85), [1.7, 0.98, -0.55], durCabeca=0.55, peso=0.8)
    P.olhar(T('mecanismos', 138.85), [1.7, 1.55, -0.58], durCabeca=0.5, peso=0.8)
    ti = T('imaginou', 140.33)
    P.olhar(ti - 0.1, cam_pos('P31', ti), durCabeca=0.5, piscar=True)
    P.expr(ti, 0.45, 'entendeu')
    # P32: positivo breve em "Curta" (mão direita, à altura do peito, dentro do quadro) e aceno em "siga"
    tc = T('Curta', 141.24)
    P.mao(0, tc - 0.62, 0.68, corpo([-0.2, 1.36, 0.27], [0, 0.35, 1], [0.9, 0.2, 0]), 'suave'); P.dedos(0, tc - 0.5, 0.35, 'polegar')
    mostrar(P, 0, tc + 0.1, tc + 0.9)
    P.olhar(tc - 0.3, cam_pos('P32', tc), durCabeca=0.4)
    P.expr(tc - 0.1, 0.35, 'feliz')
    P.mao(0, tc + 1.0, 0.95, corpo([-0.11, 1.2, 0.165], [0.7, 0.65, 0.1], [0, 0, -1]), 'suave'); P.dedos(0, tc + 1.05, 0.35, 'relaxada')   # volta ao peito sem pressa
    tsg = T('siga', 142.45)
    P.cabeca(tsg, 0.25, pitch=0.12); P.cabeca(tsg + 0.25, 0.3, pitch=0.0)
    # volta ao banho tranquilo até o fim: rosto na água, olhos semicerrados, ensaboando o peito
    P.olhar(143.3, [0.41, 2.08, 0.11], durCabeca=0.7, peso=0.5)
    P.cabeca(143.3, 0.8, pitch=-0.18, roll=0.04)
    P.expr(143.4, 0.7, dict(palpebra=0.78, sorriso=0.85, boca=0.06, bocaForma='D', sobrancelha=[0.2, 0.2], sobrancelhaAng=[0.15, 0.15], pupila=1.0, arrepio=0))
    esfregar(P, 0, 143.2, 147.2, [-0.11, 1.2, 0.165], [-0.07, 1.12, 0.155], periodo=1.3, dedos=[0.7, 0.65, 0.1], palma=[0, 0, -1])
    P.d['contatoCorpo'].append([143.1, 147.2, 0])
    return P.fim(), dict(registro=[[0, 1]], vazao=[[0, 1]], vapor=[[0, 0.35]], embacado=[[0, 0]])


# ------------------------------------------------------------------------------------------------ T01 (só teste)
def neutro_respira(t0=0.0, t1=5.0, variante='banhista'):
    P = Partitura('neutro', t0, t1, centro=[0.0, 0.0], yaw=0.0, semente=41, expr0='neutro')
    P.respira(t0, 0.1, 1.0, 3.8)
    P.olhar(t0, [0.0, 1.55, 2.0], durCabeca=0.5)
    P.olhar(t0 + 2.2, [0.6, 1.5, 2.0], durCabeca=0.6, piscar=True)
    P.olhar(t0 + 3.6, [0.0, 1.55, 2.0], durCabeca=0.6)
    return P.fim()
