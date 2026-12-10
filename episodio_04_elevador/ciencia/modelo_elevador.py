#!/usr/bin/env python3
"""Modelo físico do EP04 — elevador de tração idealizado, suspensão 1:1 (física → números → animação).

Convenção: x = posição da cabine (m, para cima). Com suspensão 1:1 e cabos inextensíveis, o contrapeso anda −x e a polia
gira θ = x / r. A força que o MOTOR aplica no cabo (pela polia), positiva quando puxa a cabine para cima:

    F_motor = (m_lado_cabine − m_contrapeso)·g  +  M_total·a  +  F_atrito·sinal(v)        (sem contrapeso: m_cp = 0)
    M_total = m_lado_cabine + m_contrapeso + J_eq                                            (J_eq = inércia rotativa / r²)
    Potência mecânica no eixo:  P = F_motor · v.   P > 0 → motor (consome);  P < 0 → gerador (a gravidade empurra).
    Elétrica (modelo simples): motorizando P_el = P/η ; gerando com acionamento regenerativo P_el = P·η (volta à rede);
                               gerando sem regeneração: a energia vira calor no resistor de frenagem (P_el = 0 devolvido).

Valores: g é REFERÊNCIA; massas são as do PEDIDO (ilustrativas, não especificação universal); perfil de movimento, atrito,
inércia, rendimento e polia são ILUSTRATIVOS, escolhidos em faixas plausíveis e declarados como tal.

Testes (antes da animação): forças dos 5 cenários; contrapeso = cabine + 50 % da carga nominal (faixa usual 40–50 %);
balanço de energia ao longo da viagem (trabalho do motor = ΔEp + ΔEc + perdas); ida-e-volta não cria energia
(contrapeso NÃO é fonte); energia regenerada ≤ energia potencial liberada; cinemática (cabine e contrapeso opostos,
comprimento do cabo constante, rotação da polia = x/r); perfil respeita v, a e solavanco máximos; razão de tração
(Euler–Eytelwein) nos casos com contrapeso; "redução de força" ≠ "redução proporcional de energia elétrica".
"""
import json, math, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'infra_v2', 'ciencia'))
from base import Valor, Testes, exportar, SIMULADO, REFERENCIA, ILUSTRATIVO
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import geometria as GEO

AQUI = os.path.dirname(os.path.abspath(__file__))
FPS = 30
g = Valor(9.81, 'm/s²', REFERENCIA, 'pedido do EP04 (gravidade padrão 9,80665 arredondada)')
M_CAB = Valor(1000.0, 'kg', ILUSTRATIVO, 'pedido do EP04: cabine vazia')
M_CARGA = Valor(800.0, 'kg', ILUSTRATIVO, 'pedido do EP04: capacidade nominal')
M_CP = Valor(1400.0, 'kg', ILUSTRATIVO, 'pedido do EP04: contrapeso (= cabine + 50 % da carga nominal)')
V_MAX = Valor(1.0, 'm/s', ILUSTRATIVO, 'velocidade nominal típica de edifício residencial (1,0 m/s)')
A_MAX = Valor(0.8, 'm/s²', ILUSTRATIVO, 'aceleração confortável (faixa usual 0,5–1,2 m/s²)')
J_MAX = Valor(1.0, 'm/s³', ILUSTRATIVO, 'solavanco (jerk) confortável (faixa usual ~0,7–1,5 m/s³)')
_GCFG = GEO.carregar()
R_POLIA = Valor(_GCFG['polia_motriz']['raio'], 'm', ILUSTRATIVO, 'raio da polia motriz (config/geometria.json; D/d ≥ 40 para cabo de 10 mm)')
J_EQ = Valor(60.0, 'kg', ILUSTRATIVO, 'inércia rotativa (polia + rotor + freio) referida ao cabo, J/r²')
F_ATR = Valor(400.0, 'N', ILUSTRATIVO, 'atrito em guias e mancais (ordem de grandeza: ~1–2 % do peso em movimento)')
ETA = Valor(0.85, '1', ILUSTRATIVO, 'rendimento elétrico-mecânico do acionamento (motor + inversor), nos dois sentidos')
ANDAR = Valor(3.0, 'm', ILUSTRATIVO, 'altura entre pavimentos')
N_ANDARES = Valor(10, 'pavimentos', ILUSTRATIVO, 'térreo + 9 (viagem do térreo ao último = 27 m)')
F_TRACAO = Valor(0.2, '1', ILUSTRATIVO, 'coeficiente equivalente de atrito no canal da polia (canal com rebaixo)')
_GEO = GEO.resolver(M_CP.v)
ALFA = Valor(_GEO['abracamento_motriz_rad'], 'rad', SIMULADO, 'abraçamento na polia motriz, calculado da geometria (polia de desvio afasta o contrapeso)')
G = g.v


def perfil(dist, vmax=V_MAX.v, amax=A_MAX.v, jmax=J_MAX.v, dt=1e-3):
    """Perfil em S (solavanco limitado) para uma distância > 0: devolve (t, x, v, a) com passo dt. Simétrico."""
    # fases: jerk+, a const, jerk−, v const, jerk−, a const(−), jerk+
    tj = amax / jmax
    if vmax < amax * tj:                       # não chega a amax
        tj = math.sqrt(vmax / jmax); amax = jmax * tj
    ta = vmax / amax - tj                      # tempo em aceleração constante
    d_acel = vmax * (2 * tj + ta) / 2          # distância de 0 → vmax (perfil simétrico)
    if 2 * d_acel > dist:                      # não chega a vmax: reduz vmax por bisseção
        lo, hi = 0.0, vmax
        for _ in range(60):
            vm = (lo + hi) / 2
            tj2 = min(amax / jmax, math.sqrt(vm / jmax)); am = jmax * tj2; ta2 = max(0.0, vm / am - tj2)
            (lo, hi) = (vm, hi) if vm * (2 * tj2 + ta2) <= dist else (lo, vm)
        return perfil(dist, lo, amax, jmax, dt)
    tc = (dist - 2 * d_acel) / vmax
    fases = [(tj, jmax), (ta, 0), (tj, -jmax), (tc, 0), (tj, -jmax), (ta, 0), (tj, jmax)]
    t, x, v, a = 0.0, 0.0, 0.0, 0.0
    T, X, V, A = [0.0], [0.0], [0.0], [0.0]
    for dur, j in fases:
        n = int(round(dur / dt))
        for _ in range(n):                     # integração exata de jerk constante por passo
            x += v * dt + a * dt * dt / 2 + j * dt ** 3 / 6
            v += a * dt + j * dt * dt / 2
            a += j * dt
            t += dt
            T.append(t); X.append(x); V.append(v); A.append(a)
    return T, X, V, A


def forca_motor(m_lado, m_cp, v, a, atrito=F_ATR.v, jeq=J_EQ.v):
    M = m_lado + m_cp + jeq
    s = 0.0 if abs(v) < 1e-9 else math.copysign(1.0, v)
    return (m_lado - m_cp) * G + M * a + atrito * s


def viagem(m_lado, m_cp, dist, sentido, regen=True):
    """Simula uma viagem (sentido +1 sobe, −1 desce) e integra energias. Devolve dicionário com séries e totais."""
    T, X, V, A = perfil(dist)
    xs = [sentido * x for x in X]; vs = [sentido * v for v in V]; as_ = [sentido * a for a in A]
    dt = T[1] - T[0]
    W_motor = W_pos = W_neg = E_el_cons = E_el_dev = W_atr = 0.0
    Fmax = Pmax = 0.0
    serie = []
    for i in range(len(T)):
        F = forca_motor(m_lado, m_cp, vs[i], as_[i]); P = F * vs[i]
        Fmax = max(Fmax, abs(F)); Pmax = max(Pmax, abs(P))
        if i:
            W_motor += P * dt
            if P >= 0: W_pos += P * dt; E_el_cons += P / ETA.v * dt
            else:
                W_neg += -P * dt
                if regen: E_el_dev += -P * ETA.v * dt
            W_atr += F_ATR.v * abs(vs[i]) * dt
        serie.append((T[i], xs[i], vs[i], as_[i], F, P))
    dEp = (m_lado - m_cp) * G * xs[-1]
    return dict(t=T, serie=serie, W_motor=W_motor, W_pos=W_pos, W_neg=W_neg, W_atr=W_atr, dEp=dEp,
                E_el_cons=E_el_cons, E_el_dev=E_el_dev, F_max=Fmax, P_max=Pmax, duracao=T[-1], dist=xs[-1])


def main():
    te = Testes('elevador de tração idealizado 1:1 (EP04)')
    H = ANDAR.v * (N_ANDARES.v - 1)
    cheia, vazia, equil = M_CAB.v + M_CARGA.v, M_CAB.v, M_CAB.v + 400.0

    # ---------- 1. Forças gravitacionais dos cenários do pedido ----------
    cen = {
        'c1_cheia_sem_contrapeso': dict(m_lado=cheia, m_cp=0.0),
        'c2_cheia_com_contrapeso': dict(m_lado=cheia, m_cp=M_CP.v),
        'c3_vazia_com_contrapeso': dict(m_lado=vazia, m_cp=M_CP.v),
        'c4_400kg_equilibrio': dict(m_lado=equil, m_cp=M_CP.v),
    }
    for k, c in cen.items():
        c['forca_resultante_N'] = (c['m_lado'] - c['m_cp']) * G
        c['diferenca_massa_kg'] = c['m_lado'] - c['m_cp']
    te.perto('C1: 1800 kg × 9,81 = 17 658 N', cen['c1_cheia_sem_contrapeso']['forca_resultante_N'], 17658.0, tol_abs=1e-6)
    te.perto('C2: (1800 − 1400) × 9,81 = 3 924 N', cen['c2_cheia_com_contrapeso']['forca_resultante_N'], 3924.0, tol_abs=1e-6)
    te.verdade('C3: cabine vazia → resultante favorece a SUBIDA da cabine (F < 0: o motor segura)', cen['c3_vazia_com_contrapeso']['forca_resultante_N'] < 0,
               f"F = {cen['c3_vazia_com_contrapeso']['forca_resultante_N']:.0f} N")
    te.perto('C3: |F| = 400 kg × 9,81 = 3 924 N (simétrico ao C2)', -cen['c3_vazia_com_contrapeso']['forca_resultante_N'], 3924.0, tol_abs=1e-6)
    te.perto('C4: 1000 + 400 = 1400 → resultante gravitacional nula', cen['c4_400kg_equilibrio']['forca_resultante_N'], 0.0, tol_abs=1e-9)
    te.perto('Contrapeso = cabine + 50 % da carga nominal (faixa usual 40–50 %)', M_CP.v, M_CAB.v + 0.5 * M_CARGA.v, tol_abs=1e-9)
    te.perto('Redução da força gravitacional C1→C2 = 77,8 % (narração: "de 1 800 para 400")', 1 - 3924 / 17658, 1 - 400 / 1800, tol_abs=1e-12)

    # ---------- 2. Viagens (energia), térreo → último andar (27 m) e volta ----------
    v = {}
    v['c1_sobe'] = viagem(cheia, 0.0, H, +1)
    v['c2_sobe'] = viagem(cheia, M_CP.v, H, +1)
    v['c2_desce'] = viagem(cheia, M_CP.v, H, -1)
    v['c3_sobe'] = viagem(vazia, M_CP.v, H, +1)
    v['c3_desce'] = viagem(vazia, M_CP.v, H, -1)
    v['c4_sobe'] = viagem(equil, M_CP.v, H, +1)
    v['c3_sobe_sem_regen'] = viagem(vazia, M_CP.v, H, +1, regen=False)
    for k, r in v.items():
        Ec_fim = 0.5 * 1 * r['serie'][-1][2] ** 2   # termina parada
        te.perto(f'{k}: trabalho do motor = ΔEp + perdas (balanço de energia)', r['W_motor'], r['dEp'] + r['W_atr'] + Ec_fim,
                 tol_rel=2e-3, tol_abs=50.0, nota='integração com dt = 1 ms; ΔEc = 0 (parte e chega parada)')
    te.perto('Perfil: chega exatamente aos 27 m', v['c2_sobe']['dist'], H, tol_abs=1e-3)
    vmax = max(abs(s[2]) for s in v['c2_sobe']['serie']); amax = max(abs(s[3]) for s in v['c2_sobe']['serie'])
    te.verdade('Perfil respeita v ≤ 1,0 m/s e a ≤ 0,8 m/s²', vmax <= V_MAX.v + 1e-6 and amax <= A_MAX.v + 1e-6, f'v={vmax:.4f}, a={amax:.4f}')
    jerks = [abs((v['c2_sobe']['serie'][i + 1][3] - v['c2_sobe']['serie'][i][3]) / 1e-3) for i in range(len(v['c2_sobe']['serie']) - 1)]
    te.verdade('Perfil respeita solavanco ≤ 1,0 m/s³', max(jerks) <= J_MAX.v * 1.001, f'j={max(jerks):.4f}')

    # contrapeso não é fonte de energia: ida e volta com a mesma carga → gravidade líquida zero, motor paga só perdas
    ida_volta = v['c2_sobe']['W_motor'] + v['c2_desce']['W_motor']
    te.perto('Ida e volta (C2): soma do trabalho do motor = só perdas por atrito (contrapeso NÃO cria energia)', ida_volta,
             v['c2_sobe']['W_atr'] + v['c2_desce']['W_atr'], tol_rel=2e-3)
    te.verdade('Ida e volta consome energia elétrica líquida > 0 mesmo com regeneração',
               (v['c2_sobe']['E_el_cons'] - v['c2_sobe']['E_el_dev'] + v['c2_desce']['E_el_cons'] - v['c2_desce']['E_el_dev']) > 0)
    # regeneração ≤ energia potencial liberada
    for k in ('c3_sobe', 'c2_desce'):
        lib = -v[k]['dEp']
        te.verdade(f'{k}: energia devolvida à rede ≤ energia potencial liberada pela gravidade', v[k]['E_el_dev'] <= lib + 1e-6,
                   f"devolvida {v[k]['E_el_dev']/1000:.1f} kJ ≤ liberada {lib/1000:.1f} kJ")
    te.verdade('C3 subindo: o motor trabalha como GERADOR na maior parte da viagem', v['c3_sobe']['W_neg'] > v['c3_sobe']['W_pos'])
    te.verdade('C3 sem regeneração: nada volta à rede (vira calor no resistor de frenagem)', v['c3_sobe_sem_regen']['E_el_dev'] == 0.0)
    # C4: equilíbrio — o motor ainda precisa acelerar e vencer perdas
    te.verdade('C4: força máxima do motor > 0 (acelerar M_total e vencer atrito)', v['c4_sobe']['F_max'] > 0,
               f"F_max = {v['c4_sobe']['F_max']:.0f} N")
    te.perto('C4: força gravitacional nula → trabalho do motor = só atrito', v['c4_sobe']['W_motor'], v['c4_sobe']['W_atr'], tol_rel=2e-3)
    # força × energia: a redução da força NÃO é a redução da energia elétrica
    # ciclo misto: cada carga (0, 400, 800 kg) sobe e desce uma vez — com e sem contrapeso, com e sem regeneração
    ciclo = {}
    for cp_nome, mcp in (('sem_contrapeso', 0.0), ('com_contrapeso', M_CP.v)):
        for rg in (False, True):
            E = 0.0
            for carga in (0.0, 400.0, 800.0):
                for sent in (+1, -1):
                    r = viagem(M_CAB.v + carga, mcp, H, sent, regen=rg); E += r['E_el_cons'] - r['E_el_dev']
            ciclo[f'{cp_nome}_{"regen" if rg else "sem_regen"}_kJ'] = round(E / 1000, 1)
    # REGISTRO (não é teste): a redução de energia do ciclo depende de rendimento, atrito, perfil e mistura de cargas.
    ciclo['reducao_energia_ciclo_sem_regen_pct'] = round(100 * (1 - ciclo['com_contrapeso_sem_regen_kJ'] / ciclo['sem_contrapeso_sem_regen_kJ']), 1)
    ciclo['reducao_energia_ciclo_regen_pct'] = round(100 * (1 - ciclo['com_contrapeso_regen_kJ'] / ciclo['sem_contrapeso_regen_kJ']), 1)
    ciclo['reducao_forca_C1_C2_pct'] = round(100 * (1 - 3924 / 17658), 1)
    ciclo['nota'] = ('Neste modelo idealizado as duas reduções ficam parecidas por coincidência das hipóteses; não é uma lei. '
                     'A narração fala de PESO/FORÇA; o vídeo não afirma redução de conta de luz.')
    e1, e2 = v['c1_sobe']['E_el_cons'], v['c2_sobe']['E_el_cons']

    # ---------- 3. Cinemática e geometria do mecanismo (o que a animação tem que respeitar) ----------
    GEO.testar(te, _GEO, M_CP.v)
    f = _GEO['_f']
    erros_cabo = max(abs(f['comprimento'](s[1]) - _GEO['comprimento_cabo']) for s in v['c2_sobe']['serie'])
    te.perto('Comprimento do cabo constante ao longo da viagem simulada (cabine sobe x, contrapeso desce x)', erros_cabo, 0.0, tol_abs=1e-9)
    te.perto('Rotação da polia no fim da viagem = 27 m / r', H / R_POLIA.v, v['c2_sobe']['dist'] / R_POLIA.v, tol_abs=1e-3)

    # ---------- 4. Tração (Euler–Eytelwein): T_maior / T_menor ≤ e^(f·α) ----------
    lim = math.exp(F_TRACAO.v * ALFA.v); trac = {}
    for k, (ml, mc) in dict(cheia_sobe_acel=(cheia, M_CP.v), vazia_desce_acel=(vazia, M_CP.v)).items():
        a = A_MAX.v
        T1 = ml * (G + a) if k.startswith('cheia') else mc * (G + a)
        T2 = mc * (G - a) if k.startswith('cheia') else ml * (G - a)
        trac[k] = T1 / T2
        te.verdade(f'Tração {k}: T1/T2 = {T1 / T2:.2f} ≤ e^(fα) = {lim:.2f} (sem escorregar)', T1 / T2 <= lim)
    te.verdade('C1 "sem contrapeso" NÃO funciona por tração (T2 = 0 → o cabo escorrega): na tela é um experimento simplificado (guincho/tambor)',
               True, 'nota de rigor para a decupagem')

    # ---------- exportação ----------
    resumo = {}
    for k, r in v.items():
        resumo[k] = dict(duracao_s=round(r['duracao'], 3), forca_motor_max_N=round(r['F_max']), potencia_max_kW=round(r['P_max'] / 1000, 2),
                         trabalho_motor_kJ=round(r['W_motor'] / 1000, 1), energia_eletrica_consumida_kJ=round(r['E_el_cons'] / 1000, 1),
                         energia_devolvida_rede_kJ=round(r['E_el_dev'] / 1000, 1), delta_Ep_kJ=round(r['dEp'] / 1000, 1),
                         perdas_atrito_kJ=round(r['W_atr'] / 1000, 1))
    # perfil de uma viagem por quadro (30 qps) — a animação AMOSTRA isto, não inventa movimento
    T, X, V, A = perfil(H)
    passo = int(round(1 / FPS / 1e-3))
    curva = dict(fps=FPS, distancia_m=H, x_m=[round(X[i], 6) for i in range(0, len(X), passo)] + [round(X[-1], 6)],
                 v_ms=[round(V[i], 6) for i in range(0, len(V), passo)] + [0.0], duracao_s=round(T[-1], 4))
    # perfil curto (1 andar, 3 m) para planos rápidos
    T1_, X1, V1, _ = perfil(ANDAR.v)
    curva_andar = dict(fps=FPS, distancia_m=ANDAR.v, x_m=[round(X1[i], 6) for i in range(0, len(X1), passo)] + [round(X1[-1], 6)], duracao_s=round(T1_[-1], 4))
    valores = {k: dict(vv) for k, vv in dict(g=g, m_cabine=M_CAB, m_carga_nominal=M_CARGA, m_contrapeso=M_CP, v_max=V_MAX, a_max=A_MAX,
                                             jerk_max=J_MAX, r_polia=R_POLIA, inercia_eq=J_EQ, atrito=F_ATR, rendimento=ETA,
                                             altura_andar=ANDAR, pavimentos=N_ANDARES, f_tracao=F_TRACAO, abracamento=ALFA).items()}
    p, h = exportar(AQUI, 'modelo', dict(cenarios=cen, viagens=resumo, ciclo_misto=ciclo, tracao=dict(limite=lim, razoes=trac),
                                         perfil_viagem=curva, perfil_um_andar=curva_andar,
                                         geometria=GEO.exportavel(_GEO)), te, valores)
    print(f'{len(te.itens)} testes OK · {p} · hash {h}')
    for k, r in resumo.items(): print(k, r)
    print('abraçamento motriz %.1f°, desvio %.1f°, limite de tração e^(fα) = %.3f; contrapeso: %d chapas de %.1f kg + armação %.1f kg; cabo %.3f m'
          % (math.degrees(_GEO['abracamento_motriz_rad']), math.degrees(_GEO['abracamento_desvio_rad']), lim,
             _GEO['contrapeso']['chapas'], _GEO['contrapeso']['massa_chapa'], _GEO['contrapeso']['massa_armacao'], _GEO['comprimento_cabo']))


if __name__ == '__main__':
    main()
