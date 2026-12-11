"""EP05 v6 — biblioteca de ações dos personagens (gera as "partituras" lidas por modelos/atuacao.js).

Usada pelo storyboard de produção (gerar_storyboard.py) E pelos testes isolados (testes/v6/gerar_testes.py): o que é
testado isolado é exatamente o que entra nas cenas. Tempos GLOBAIS (segundos da narração). Coordenadas de mundo em metros.

Cada gesto tem motivação (ver docs/v6/02_rig_e_atuacao.md). Ações reutilizáveis:
  manipular_registro — aproximação → contato → dedos fecham → giro preso à manopla → solta → afasta → retorno.
  mover              — dois passos com transferência de peso (pés plantados; nada desliza).
"""
import math

REG = [0.32, 1.12, -0.56]                 # centro da manopla (modelos/objetos.js)
CHUV = [0.0, 1.97, -0.26]                 # espalhador do chuveiro
JATO = [0.0, 1.45, -0.26]                 # meio do jato d'água
S_MAO = 1.0                               # escala da mão do banhista (altura 1,72 m)


def _r(v, n=4):
    return [round(x, n) for x in v] if isinstance(v, (list, tuple)) else round(v, n)


class Partitura:
    def __init__(s, nome, inicio, fim, centro, yaw, semente=1, expr0='neutro', dedos0=('relaxada', 'relaxada'), largura=0.12,
                 maos0=None, balanco=1.0):
        s.d = dict(nome=nome, inicio=inicio, fim=fim, semente=semente, balanco=balanco, pes=dict(ini=postura(centro, yaw, largura), passos=[]),
                   corpo0=dict(yaw=yaw), corpo=[], olhar=[], cabeca=[], maos=[[], []], dedos=[[], []], expr=[], expr0=expr0,
                   dedos0=list(dedos0), choque=[], respira=[], arrepio=[], piscarExtra=[], semPiscar=[])
        if maos0: s.d['maos0'] = maos0
        s.centro, s.yaw, s.largura = list(centro), yaw, largura

    def corpo(s, t, dur, curva='suave', **c): s.d['corpo'].append([_r(t, 3), _r(dur, 3), c, curva]); return s
    def cabeca(s, t, dur, curva='suave', **c): s.d['cabeca'].append([_r(t, 3), _r(dur, 3), c, curva]); return s
    def olhar(s, t, alvo, **o): s.d['olhar'].append([_r(t, 3), alvo, o]); return s
    def mao(s, i, t, dur, alvo, curva='suave', **o): s.d['maos'][i].append([_r(t, 3), _r(dur, 3), alvo, curva, o]); return s
    def dedos(s, i, t, dur, g): s.d['dedos'][i].append([_r(t, 3), _r(dur, 3), g]); return s
    def expr(s, t, dur, e): s.d['expr'].append([_r(t, 3), _r(dur, 3), e]); return s
    def respira(s, t, dur, amp=1.0, periodo=3.8): s.d['respira'].append([_r(t, 3), _r(dur, 3), dict(amp=amp, periodo=periodo), 'suave']); return s
    def choque(s, t0, dur): s.d['choque'].append([_r(t0, 3), _r(dur, 3)]); return s
    def arrepio(s, t, dur, v): s.d['arrepio'].append([_r(t, 3), _r(dur, 3), v, 'suave']); return s
    def sem_piscar(s, a, b): s.d['semPiscar'].append([_r(a, 3), _r(b, 3)]); return s
    def piscar(s, t): s.d['piscarExtra'].append(_r(t, 3)); return s

    def passo(s, t0, t1, i, alvo, alt=0.06, pre=0.12):
        """pre: quanto tempo antes de o pé sair o peso começa a ir para o outro pé (s)."""
        s.d['pes']['passos'].append([_r(t0, 3), _r(t1, 3), i, _r(alvo, 4), alt, _r(pre, 3)]); return s

    def mover(s, t0, dur, centro, yaw, primeiro=0, largura=None, curva_corpo='suave'):
        """Dois passos com transferência de peso (o pé `primeiro` sai antes); o corpo gira junto."""
        largura = largura or s.largura
        alvo = postura(centro, yaw, largura)
        outro = 1 - primeiro
        # 1º passo: o peso vai ao pé de apoio antes (~0,25 s). 2º passo: o peso passa ao pé que acabou de pousar EM VOLTA da
        # pisada (de 0,35 a 0,6 da duração) e só então o outro pé sai — nunca os dois pés no ar (antes: sobreposição de 0,1 s e
        # transferência de peso em 3 quadros, o quadril dava um tranco)
        s.passo(t0, t0 + dur * 0.45, primeiro, alvo[primeiro], pre=0.25)
        s.passo(t0 + dur * 0.6, t0 + dur, outro, alvo[outro], pre=dur * 0.25)
        s.corpo(t0, dur, curva_corpo, yaw=yaw)
        s.centro, s.yaw = list(centro), yaw
        return s

    def fim(s):
        for k in ('corpo', 'cabeca', 'expr', 'respira', 'arrepio'): s.d[k].sort(key=lambda x: x[0])
        s.d['olhar'].sort(key=lambda x: x[0]); s.d['choque'].sort(key=lambda x: x[0]); s.d['pes']['passos'].sort(key=lambda x: x[0])
        for i in (0, 1): s.d['maos'][i].sort(key=lambda x: x[0]); s.d['dedos'][i].sort(key=lambda x: x[0])
        return s.d


def postura(centro, yaw, largura=0.12):
    """Pés: direito (0) e esquerdo (1), com a ponta levemente para fora."""
    lt = (math.cos(yaw), -math.sin(yaw))
    x, z = centro
    return [[round(x - lt[0] * largura, 4), round(z - lt[1] * largura, 4), round(yaw - 0.1, 4)],
            [round(x + lt[0] * largura, 4), round(z + lt[1] * largura, 4), round(yaw + 0.1, 4)]]


# ---------------------------------------------------------------------------------------------------------- alvos de mão
def corpo(p, dedos=None, palma=None, polo=None):
    a = dict(ref='corpo', p=_r(p))
    if dedos: a['dedos'] = _r(dedos)
    if palma: a['palma'] = _r(palma)
    if polo: a['polo'] = _r(polo)
    return a


SOLTO = dict(ref='solto')


def pega_registro(i, frente=0.0):
    """Pegada da manopla em cruz no referencial da MANOPLA (que gira): dedos apontando para a parede, envolvendo o cubo e os
    braços da cruz; antebraço alinhado ao eixo do giro → girar a manopla é pronação/supinação (a mão acompanha sem forçar o
    punho). Palma voltada para o cubo, inclinada 30° para baixo (pronada) no fechado: o 1/4 de volta de abertura leva à palma
    quase para cima (supinação de 90°, dentro do limite). Mão direita (0) e esquerda (1) espelhadas. O alvo do IK é o PUNHO,
    4 cm atrás do centro da palma. `frente` afasta a mão (pré-contato e saída)."""
    sd = 1 if i else -1
    palma = [(0.866 if i else -0.866), -0.5, 0.0]
    dedos = [0.0, 0.0, -1.0]
    palma_c = [-palma[0] * 0.022, -palma[1] * 0.022, 0.05 + frente]
    punho = [palma_c[0] - dedos[0] * 0.04, palma_c[1] - dedos[1] * 0.04, palma_c[2] - dedos[2] * 0.04]
    return dict(ref='obj', obj='registro', p=_r(punho), dedos=_r(dedos), palma=_r(palma))


def manipular_registro(P, i, t_alcance, t_contato, t_gira0, t_gira1, t_solta, r0, r1, volta, dur_volta=0.6, pega=None):
    """Ação completa de contato com o registro. Devolve as chaves de estado do registro e da vazão (a física do episódio:
    vazão = abertura do registro) — a mão e a manopla usam o MESMO instante."""
    P.olhar(t_alcance - 0.25, dict(ref='obj', obj='registro'), dur=0.12, piscar=True)
    pg = pega or pega_registro(i)
    pre = dict(pg, p=[pg['p'][0], pg['p'][1], round(pg['p'][2] + 0.07, 4)])                          # 7 cm à frente (eixo da manopla)
    sai = dict(pg, p=[pg['p'][0], pg['p'][1], round(pg['p'][2] + 0.06, 4)])
    P.mao(i, t_alcance, max(0.25, t_contato - 0.3 - t_alcance), pre, 'suave')                       # aproximação (arco)
    P.dedos(i, t_alcance + 0.1, 0.3, 'aberta')
    P.mao(i, t_contato - 0.3, 0.3, pg, 'suave', arco=0.0)                                                   # contato: parte e chega com velocidade zero (com 'sai' havia tranco: a aproximação termina parada)
    P.dedos(i, t_contato - 0.04, 0.16, 'segura')                                                           # dedos fecham
    # giro: entre t_gira0 e t_gira1 a manopla gira e a mão vai junto (o alvo é o referencial da manopla)
    P.dedos(i, t_solta, 0.14, 'aberta')                                                                    # solta
    P.mao(i, t_solta + 0.05, 0.25, sai, 'suave', arco=0.0)                                                  # sai reto, sem arrastar (sem tranco)
    P.mao(i, t_solta + 0.3, dur_volta, volta, 'suave')                                                    # retorno natural
    P.dedos(i, t_solta + 0.3, 0.35, 'relaxada')
    return dict(registro=[[_r(t_gira0, 3), r0], [_r(t_gira1, 3), r1]])
