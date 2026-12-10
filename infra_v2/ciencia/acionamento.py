"""Estado de operação do acionamento de um elevador de tração com contrapeso — regra GERAL (qualquer episódio).

Por que existe (EP04, prévia v8): a validação conferia massas e sentidos no storyboard, mas nenhum teste relacionava
massa × sentido × velocidade × aceleração × torque × potência × modo do motor. Uma cena de "motor como gerador" com
os lados equilibrados (ou com um rótulo de massa que faz a cena PARECER equilibrada) passaria. Este módulo dá a
física única que as validações de cada episódio usam para decidir se uma regeneração é fisicamente possível.

Convenção: x = posição da cabine, para CIMA; v e a são da cabine (o contrapeso tem −v e −a, cabo inextensível 1:1).
Força que o motor aplica ao sistema, no sentido de subir a cabine (referida ao cabo):
    F = (m_cab − m_cp)·g + (m_cab + m_cp + J/r²)·a + atrito·sinal(v)
Potência mecânica que o MOTOR entrega ao sistema: P = F·v.  P > 0 → motor (consome);  P < 0 → gerador (o sistema
devolve energia ao eixo; com acionamento regenerativo, parte dela, P·η, vai para a rede do prédio).
Torque no eixo da polia: T = F·r;  P = T·ω com ω = v/r.

Regeneração SUSTENTADA (em velocidade constante) só existe se a gravidade fornece mais potência que o atrito consome:
    P(a = 0) = (m_cab − m_cp)·g·v + atrito·|v| < 0  ⇔  o lado mais pesado desce e (Δm·g) > atrito.
Com os lados equilibrados (Δm = 0) a velocidade constante, P = atrito·|v| ≥ 0: NÃO há regeneração gravitacional —
só pode haver regeneração passageira na frenagem (energia cinética, a·v < 0), que acaba quando a cabine para.
"""
import math

G_PADRAO = 9.81


def estado(m_cab, m_cp, v, a=0.0, g=G_PADRAO, atrito=0.0, inercia_eq=0.0, r_polia=None, eta=1.0, tol_w=1.0, v_parado=1e-3):
    """Estado do acionamento num instante. Devolve dicionário com F, torque, potências e modo."""
    sv = 0.0 if abs(v) < v_parado else math.copysign(1.0, v)
    dm = m_cab - m_cp
    F_grav = dm * g                                     # parcela da gravidade (constante)
    F_in = (m_cab + m_cp + inercia_eq) * a              # parcela inercial
    F_at = atrito * sv
    F = F_grav + F_in + F_at
    P = F * v
    P_cte = (F_grav + F_at) * v                         # a mesma situação em velocidade constante (a = 0)
    if sv == 0:
        modo = 'parado'
    elif P > tol_w:
        modo = 'motor'
    elif P < -tol_w:
        modo = 'gerador'
    else:
        modo = 'neutro'
    # de onde vem a energia devolvida, quando há: gravidade (sustentável) e/ou energia cinética (só na frenagem)
    P_grav_ao_eixo = -F_grav * v                        # > 0: a gravidade entrega potência ao eixo
    P_cin_ao_eixo = -F_in * v                           # > 0: a frenagem entrega energia cinética ao eixo
    regen_sustentada = sv != 0 and P_cte < -tol_w
    return dict(
        F=F, F_grav=F_grav, F_inercia=F_in, F_atrito=F_at,
        torque=None if r_polia is None else F * r_polia,
        omega=None if r_polia is None else v / r_polia,
        P_mec=P, P_mec_v_constante=P_cte,
        P_eletrica=(P / eta if P > 0 else P * eta),     # > 0: consumida da rede; < 0: devolvida à rede
        modo=modo,
        lado_mais_pesado='cabine' if dm > 0 else 'contrapeso' if dm < 0 else 'equilibrado',
        lado_pesado_desce=(dm > 0 and v < 0) or (dm < 0 and v > 0),
        P_gravidade_ao_eixo=P_grav_ao_eixo, P_cinetica_ao_eixo=P_cin_ao_eixo,
        regen_sustentada=regen_sustentada,
        regen_so_frenagem=(modo == 'gerador' and not regen_sustentada),
    )


def serie(perfil_x, fps, sentido, base, t_ini, t_fim, passo=None):
    """(t, x, v, a) de uma viagem amostrada na mesma regra das cenas: x = base + sentido·s(τ), s em perfil_x a fps.
    t_ini e t_fim em τ (tempo da viagem). Derivadas por diferença central na própria curva (o que a animação mostra)."""
    n = len(perfil_x)
    def s(tau):
        u = tau * fps
        if u <= 0: return perfil_x[0]
        if u >= n - 1: return perfil_x[-1]
        i = int(u); f = u - i
        return perfil_x[i] + (perfil_x[i + 1] - perfil_x[i]) * f
    h = 1.0 / fps; passo = passo or h; out = []
    k = 0
    while True:
        tau = t_ini + k * passo
        if tau > t_fim + 1e-9: break
        x = base + sentido * s(tau)
        v = sentido * (s(tau + h) - s(tau - h)) / (2 * h)
        a = sentido * (s(tau + h) - 2 * s(tau) + s(tau - h)) / (h * h)
        out.append((tau, x, v, a)); k += 1
    return out


def testes(T, g=G_PADRAO, atrito=400.0, inercia_eq=60.0, r=0.25, eta=0.85):
    """Testes numéricos do módulo, com CONTROLES NEGATIVOS (casos que o sistema TEM de recusar).
    T: base.Testes. Valores de massa do caso típico (1.000 kg de cabine, 800 kg de carga, 1.400 kg de contrapeso)."""
    e = lambda mc, mp, v, a=0.0, **k: estado(mc, mp, v, a, g=g, atrito=k.get('atrito', atrito), inercia_eq=inercia_eq, r_polia=r, eta=eta)
    # positivo: cabine cheia (1.800) descendo a 1 m/s, contrapeso 1.400 subindo
    s = e(1800, 1400, -1.0)
    T.perto('Δm·g = 400 kg × 9,81 = 3.924 N', s['F_grav'], 3924.0, tol_abs=1e-6)
    T.perto('cheia descendo, v constante: P_mec = −(3.924 − 400)·1 = −3.524 W', s['P_mec'], -3524.0, tol_abs=1e-6)
    T.verdade('cheia descendo, v constante: motor como GERADOR, regeneração sustentada', s['modo'] == 'gerador' and s['regen_sustentada'])
    T.perto('torque = F·r (881 N·m) e P = T·ω', s['torque'] * s['omega'], s['P_mec'], tol_abs=1e-6)
    T.perto('potência devolvida à rede = |P|·η = 2.995 W', -s['P_eletrica'], 3524.0 * eta, tol_abs=1e-6)
    # vazia subindo: contrapeso (mais pesado) desce → também gera
    s = e(1000, 1400, +1.0)
    T.verdade('vazia subindo, v constante: GERADOR (o contrapeso mais pesado desce)', s['modo'] == 'gerador' and s['regen_sustentada'] and s['lado_pesado_desce'])
    # CONTROLES NEGATIVOS — o sistema TEM de recusar regeneração gravitacional
    s = e(1400, 1400, -1.0)
    T.verdade('CONTROLE NEGATIVO: equilibrado (1.400 × 1.400) descendo a v constante → NÃO regenera (motor vence o atrito)',
              s['modo'] == 'motor' and not s['regen_sustentada'] and s['lado_mais_pesado'] == 'equilibrado')
    s = e(1400, 1400, +1.0)
    T.verdade('CONTROLE NEGATIVO: equilibrado subindo a v constante → NÃO regenera', s['modo'] == 'motor' and not s['regen_sustentada'])
    s = e(1400, 1400, -1.0, atrito=0.0)
    T.verdade('CONTROLE NEGATIVO: equilibrado e SEM atrito → potência nula, nada a regenerar', s['modo'] == 'neutro' and not s['regen_sustentada'])
    s = e(1800, 1400, +1.0)
    T.verdade('CONTROLE NEGATIVO: cheia SUBINDO → motor consome (P > 0)', s['modo'] == 'motor' and s['P_mec'] > 0 and not s['regen_sustentada'])
    s = e(1000, 1400, -1.0)
    T.verdade('CONTROLE NEGATIVO: vazia DESCENDO → motor consome', s['modo'] == 'motor' and not s['regen_sustentada'])
    s = e(1800, 1400, -0.1, atrito=400.0)
    T.verdade('cheia descendo devagar: ainda gera (3.924 N > 400 N de atrito)', s['regen_sustentada'])
    s = e(1440, 1400, -1.0)
    T.verdade('CONTROLE NEGATIVO: Δm = 40 kg (392 N) < atrito 400 N → NÃO há regeneração sustentada', not s['regen_sustentada'] and s['modo'] == 'motor')
    # frenagem: regeneração PASSAGEIRA (energia cinética), nunca sustentada
    s = e(1400, 1400, -1.0, a=+0.8)
    T.verdade('equilibrado freando na descida: gerador só na frenagem (energia cinética), não sustentado',
              s['modo'] == 'gerador' and s['regen_so_frenagem'] and not s['regen_sustentada'] and s['P_cinetica_ao_eixo'] > 0)
    # parado
    s = e(1800, 1400, 0.0)
    T.verdade('parado: modo "parado" (freio segura; nenhuma potência)', s['modo'] == 'parado' and s['P_mec'] == 0)
    # balanço de energia numa viagem inteira (perfil trapezoidal simples): ∫P dt = ΔEp + atrito·distância (ΔEc = 0)
    for mc, sent in [(1800, -1), (1400, -1), (1000, +1), (1800, +1)]:
        dt, vmax, acel, dist = 1e-3, 1.0, 0.8, 27.0
        t_ac = vmax / acel; d_ac = vmax * t_ac / 2; t_cte = (dist - 2 * d_ac) / vmax; tot = 2 * t_ac + t_cte
        W = 0.0; x = 0.0; t = 0.0
        while t < tot:
            if t < t_ac: vv, aa = acel * t, acel
            elif t < t_ac + t_cte: vv, aa = vmax, 0.0
            else: vv, aa = vmax - acel * (t - t_ac - t_cte), -acel
            vv, aa = sent * vv, sent * aa
            W += estado(mc, 1400, vv, aa, g=g, atrito=atrito, inercia_eq=inercia_eq)['P_mec'] * dt
            x += vv * dt; t += dt
        esp = (mc - 1400) * g * x + atrito * abs(x)
        T.perto(f'balanço {mc} kg ({"sobe" if sent > 0 else "desce"}): ∫P dt = ΔEp + atrito·d', W, esp, tol_rel=2e-3, tol_abs=50)
    return T


if __name__ == '__main__':
    import json, os, sys
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from base import Testes
    T = testes(Testes('acionamento'))
    for i in T.itens: print(('OK   ' if i['ok'] else 'FALHA') + ' ' + i['nome'])
    print(f"{sum(i['ok'] for i in T.itens)}/{len(T.itens)}")
    sys.exit(0 if T.ok else 1)
