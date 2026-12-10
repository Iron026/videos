"""Geometria resolvida do elevador do EP04 (a partir de config/geometria.json).

Calcula o que o motor 3D precisa e o que os testes conferem:
- níveis dos pavimentos, poço, última altura livre, casa de máquinas;
- polia motriz e polia de desvio; tangente externa entre elas; ângulos de abraçamento;
- comprimento do cabo (constante para qualquer posição da cabine);
- contrapeso: número de chapas de ferro fundido que fecha a massa pedida;
- posições da cabine e do contrapeso em função de x (posição da cabine);
- folgas em todo o curso (cabine × contrapeso × polia × lajes × fundo do poço).

Plano dos cabos: x = 0. Coordenadas no plano: (z, y). A cabine fica do lado +z da polia motriz;
o cabo sobe pelo lado +z, passa por cima da polia motriz, desce em diagonal até a polia de desvio,
passa por cima dela e desce pelo lado −z até o contrapeso.
"""
import json
import math
import os

AQUI = os.path.dirname(os.path.abspath(__file__))
CFG = os.path.join(AQUI, '..', 'config', 'geometria.json')


def carregar():
    return json.load(open(CFG, encoding='utf-8'))


def tangente_externa_superior(c1, r1, c2, r2):
    """Tangente comum externa pelo lado de cima de dois círculos no plano (z, y).
    Devolve (n, p1, p2): normal unitária (igual nos dois círculos), ponto em c1 e ponto em c2."""
    dz, dy = c2[0] - c1[0], c2[1] - c1[1]
    L = math.hypot(dz, dy)
    phi = math.atan2(dy, dz)
    k = math.acos((r1 - r2) / L)
    melhores = []
    for b in (phi + k, phi - k):
        n = (math.cos(b), math.sin(b))
        if n[1] > 0:
            melhores.append(n)
    n = max(melhores, key=lambda v: v[1])
    p1 = (c1[0] + r1 * n[0], c1[1] + r1 * n[1])
    p2 = (c2[0] + r2 * n[0], c2[1] + r2 * n[1])
    return n, p1, p2


def resolver(m_contrapeso):
    G = carregar()
    pr, po, cab, cp = G['predio'], G['poco'], G['cabine'], G['contrapeso']
    H = pr['altura_andar'] * (pr['pavimentos'] - 1)
    niveis = [round(pr['altura_andar'] * k, 6) for k in range(pr['pavimentos'])]
    teto_poco = H + pr['ultima_altura_livre']                    # face inferior da laje da casa de máquinas
    piso_cm = teto_poco + pr['casa_maquinas_laje']               # piso da casa de máquinas
    fundo = -pr['poco_fundo']

    ci = cab['interno']
    ext_x = ci['largura'] / 2 + cab['parede']
    z_frente = cab['centro_z'] + ci['profundidade'] / 2 + cab['parede']
    z_fundo = cab['centro_z'] - ci['profundidade'] / 2 - cab['parede']

    # polias
    rm, rd = G['polia_motriz']['raio'], G['polia_desvio']['raio']
    zc_cabo_cab = cab['centro_z']                               # cabo da cabine preso no centro da arcada
    cm = (zc_cabo_cab - rm, piso_cm + G['polia_motriz']['altura_eixo_sobre_laje'])
    zc_cabo_cp = cp['centro_z']
    cd = (zc_cabo_cp + rd, G['polia_desvio']['y_eixo'])       # o cabo desce pelo lado −z da polia de desvio
    n, p1, p2 = tangente_externa_superior(cm, rm, cd, rd)
    beta = math.atan2(n[1], n[0])                               # ângulo da normal no ponto de saída (rad)
    abr_motriz = beta                                           # de 0 (lado +z) até beta, por cima
    abr_desvio = math.pi - beta                                 # de beta até π (lado −z), por cima
    seg = math.dist(p1, p2)

    # contrapeso: chapas que fecham a massa pedida, armação no intervalo declarado
    ch = cp['chapa']
    m_chapa = ch['x'] * ch['z'] * ch['espessura'] * ch['densidade']
    n_chapas = round((m_contrapeso - 0.5 * (cp['massa_armacao_min'] + cp['massa_armacao_max'])) / m_chapa)
    m_armacao = m_contrapeso - n_chapas * m_chapa
    h_cp = n_chapas * ch['espessura'] + cp['altura_extra_armacao']

    # posições em função de x (piso da cabine = x; x = 0 no térreo)
    alca_cab = lambda x: x + cab['arcada_altura']
    y_alca_cp0 = cd[1] - rd - G['folgas_minimas']['contrapeso_polia_desvio'] - 1e-3   # contrapeso no alto com a cabine no térreo
    # comprimento do cabo com a cabine no térreo
    comp = (cm[1] - alca_cab(0.0)) + rm * abr_motriz + seg + rd * abr_desvio + (cd[1] - y_alca_cp0)
    alca_cp = lambda x: y_alca_cp0 - x

    def comprimento(x):
        return (cm[1] - alca_cab(x)) + rm * abr_motriz + seg + rd * abr_desvio + (cd[1] - alca_cp(x))

    return dict(
        H=H, niveis=niveis, teto_poco=teto_poco, piso_casa_maquinas=piso_cm, fundo_poco=fundo,
        laje=pr['laje'], laje_casa_maquinas=pr['casa_maquinas_laje'], pe_direito_cm=pr['casa_maquinas_pe_direito'],
        poco=po, cabine=dict(cab, ext_x=ext_x, z_frente=z_frente, z_fundo=z_fundo),
        guias=G['guias'], cabos=G['cabos'],
        polia_motriz=dict(G['polia_motriz'], centro=[0.0, cm[1], cm[0]]),
        polia_desvio=dict(G['polia_desvio'], centro=[0.0, cd[1], cd[0]]),
        tangente=dict(normal=n, p_motriz=p1, p_desvio=p2, comprimento=seg),
        abracamento_motriz_rad=abr_motriz, abracamento_desvio_rad=abr_desvio,
        contrapeso=dict(cp, massa_chapa=m_chapa, chapas=n_chapas, massa_armacao=m_armacao, altura=h_cp,
                        z_frente=cp['centro_z'] + cp['espessura_z'] / 2, z_fundo=cp['centro_z'] - cp['espessura_z'] / 2),
        y_alca_cabine_0=alca_cab(0.0), y_alca_contrapeso_0=y_alca_cp0, comprimento_cabo=comp,
        folgas_minimas=G['folgas_minimas'],
        _f=dict(comprimento=comprimento, alca_cab=alca_cab, alca_cp=alca_cp),
    )


def testar(te, geo, m_contrapeso):
    """Testes geométricos em todo o curso (passo de 1 cm)."""
    f = geo['_f']
    H, cab, cp, fm = geo['H'], geo['cabine'], geo['contrapeso'], geo['folgas_minimas']
    xs = [k * 0.01 for k in range(int(round(H * 100)) + 1)]

    te.perto('Cabo: comprimento constante em todo o curso (0–27 m)',
             max(abs(f['comprimento'](x) - geo['comprimento_cabo']) for x in xs), 0.0, tol_abs=1e-9)
    te.perto('Cabo da cabine desce na vertical da polia motriz (tangente lado +z = centro da arcada)',
             geo['polia_motriz']['centro'][2] + geo['polia_motriz']['raio'], cab['centro_z'], tol_abs=1e-12)
    te.perto('Cabo do contrapeso desce na vertical da polia de desvio (tangente lado −z = centro do contrapeso)',
             geo['polia_desvio']['centro'][2] - geo['polia_desvio']['raio'], cp['centro_z'], tol_abs=1e-12)
    n = geo['tangente']['normal']
    d = (geo['tangente']['p_desvio'][0] - geo['tangente']['p_motriz'][0], geo['tangente']['p_desvio'][1] - geo['tangente']['p_motriz'][1])
    te.perto('Trecho entre polias é tangente às duas (normal ⟂ trecho)', n[0] * d[0] + n[1] * d[1], 0.0, tol_abs=1e-9)
    te.verdade('Polia de desvio abaixo da laje da casa de máquinas',
               geo['polia_desvio']['centro'][1] + geo['polia_desvio']['raio'] < geo['teto_poco'],
               f"topo da polia {geo['polia_desvio']['centro'][1] + geo['polia_desvio']['raio']:.2f} m < laje {geo['teto_poco']:.2f} m")
    te.verdade('Polia motriz acima do piso da casa de máquinas',
               geo['polia_motriz']['centro'][1] - geo['polia_motriz']['raio'] > geo['piso_casa_maquinas'])
    te.verdade('Relação D/d da polia motriz ≥ 40 (EN 81-20)',
               2 * geo['polia_motriz']['raio'] / geo['cabos']['diametro'] >= 40, f"D/d = {2 * geo['polia_motriz']['raio'] / geo['cabos']['diametro']:.0f}")
    te.verdade('Relação D/d da polia de desvio ≥ 40 (EN 81-20)',
               2 * geo['polia_desvio']['raio'] / geo['cabos']['diametro'] >= 40, f"D/d = {2 * geo['polia_desvio']['raio'] / geo['cabos']['diametro']:.0f}")

    # massa do contrapeso
    m = cp['chapas'] * cp['massa_chapa'] + cp['massa_armacao']
    te.perto('Contrapeso: chapas + armação = massa do modelo', m, m_contrapeso, tol_abs=1e-9)
    te.verdade('Contrapeso: massa da armação em faixa plausível',
               cp['massa_armacao_min'] <= cp['massa_armacao'] <= cp['massa_armacao_max'], f"{cp['massa_armacao']:.1f} kg")

    # folgas em planta (constantes no curso)
    te.verdade('Planta: cabine × contrapeso (z)', cab['z_fundo'] - cp['z_frente'] >= fm['cabine_contrapeso'],
               f"{cab['z_fundo'] - cp['z_frente']:.3f} m")
    te.verdade('Planta: contrapeso × parede do fundo (z)', cp['z_fundo'] - geo['poco']['z'][0] >= fm['contrapeso_parede'],
               f"{cp['z_fundo'] - geo['poco']['z'][0]:.3f} m")
    gc = geo['guias']['cabine']
    x_guia = cab['ext_x'] + gc['folga_lateral'] + gc['alma'] + 0.01   # costas da base da guia
    te.verdade('Planta: guia da cabine + suporte cabem até a parede lateral (x)', x_guia + 0.05 <= geo['poco']['x'][1],
               f"costas da guia {x_guia:.3f} m, parede {geo['poco']['x'][1]:.2f} m")
    te.verdade('Planta: frente da cabine × parede das portas (z)', geo['poco']['z'][1] - cab['z_frente'] >= fm['cabine_parede'],
               f"{geo['poco']['z'][1] - cab['z_frente']:.3f} m")
    te.verdade('Planta: contrapeso cabe entre as guias laterais da cabine (x)',
               cp['largura_x'] / 2 + geo['guias']['contrapeso']['folga_lateral'] + geo['guias']['contrapeso']['alma'] < cab['ext_x'] + gc['folga_lateral'])

    # folgas verticais no curso
    topo_arcada_max = max(f['alca_cab'](x) for x in xs)
    te.verdade('Vertical: arcada da cabine no último andar abaixo da laje do topo',
               geo['teto_poco'] - topo_arcada_max >= fm['arcada_laje_topo'], f"{geo['teto_poco'] - topo_arcada_max:.2f} m")
    cp_topo_max = max(f['alca_cp'](x) for x in xs)
    te.verdade('Vertical: contrapeso no alto abaixo da polia de desvio',
               geo['polia_desvio']['centro'][1] - geo['polia_desvio']['raio'] - cp_topo_max >= fm['contrapeso_polia_desvio'],
               f"{geo['polia_desvio']['centro'][1] - geo['polia_desvio']['raio'] - cp_topo_max:.2f} m")
    cp_base_min = min(f['alca_cp'](x) - cp['altura'] for x in xs)
    te.verdade('Vertical: contrapeso embaixo acima do fundo do poço', cp_base_min - geo['fundo_poco'] >= fm['contrapeso_fundo_poco'],
               f"{cp_base_min - geo['fundo_poco']:.2f} m")
    cab_base_min = min(x - cab['piso'] for x in xs)
    te.verdade('Vertical: cabine no térreo acima do fundo do poço', cab_base_min - geo['fundo_poco'] >= fm['cabine_fundo_poco'],
               f"{cab_base_min - geo['fundo_poco']:.2f} m")
    te.verdade('Cabine e contrapeso se cruzam no meio do curso sem colidir (separados em planta)',
               cab['z_fundo'] - cp['z_frente'] > 0)


def exportavel(geo):
    return {k: v for k, v in geo.items() if not k.startswith('_')}
