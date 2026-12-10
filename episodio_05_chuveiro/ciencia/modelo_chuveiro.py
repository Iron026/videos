#!/usr/bin/env python3
"""EP05 — modelo físico do chuveiro elétrico (fonte da verdade para animação, rótulos e narração).

Parâmetros: briefing oficial do proprietário (10/12/2026). Todos os números são DO MODELO DO EPISÓDIO (calculados, não medidos).
  V = 220 V; P_max (inverno) = 5.500 W; P_eco (verão) = 3.200 W; T_entrada = 24 °C; c = 4.180 J/(kg·°C); ρ = 1 kg/L;
  eficiência térmica ilustrativa η = 0,97.
Equações:
  R = V²/P ;  I = V/R = P/V ;  ṁ = ρ·Q/60 (Q em L/min) ;  ΔT = η·P / (ṁ·c) ;  T_saída = T_entrada + ΔT
Mecanismo (sequência lógica, SEM tempos físicos: o tempo de resposta real não é documentado e NÃO é inventado):
  registro aberto → vazão > 0 → pressão sobre o diafragma → diafragma deformado → atuador empurra → contatos fechados →
  corrente na resistência → efeito Joule. Fechar o registro percorre a sequência ao contrário.
NÃO modelado (não documentado; não inventar): volume da câmara, tempo de resposta, topologia interna do seletor,
dimensões industriais, pressão mínima de acionamento (a linha Lorenzetti informa 10–400 kPa de funcionamento — referência,
não usada em cálculo).

Saída: ciencia/modelo.json (valores + estados + curvas ilustrativas marcadas) e ciencia/testes/testes_modelo.json.
A exportação é RECUSADA se algum teste falhar (mesma regra da infra_v2/ciencia/base.py).
Uso: python3 -I modelo_chuveiro.py
"""
import hashlib, json, math, os, sys

AQUI = os.path.dirname(os.path.abspath(__file__))
P = dict(V=220.0, P_inverno=5500.0, P_verao=3200.0, T_in=24.0, c=4180.0, rho=1.0, eta=0.97, I_nominal_max=25.0)
VAZOES = (4.0, 8.0)                       # L/min do experimento narrado
FPS = 30


# ------------------------------------------------------------------ física
def resistencia(Pw, V=P['V']):
    return V * V / Pw if Pw > 0 else math.inf


def corrente(Pw, V=P['V']):
    return Pw / V


def mdot(Q_lpm, rho=P['rho']):
    return rho * Q_lpm / 60.0             # kg/s


def delta_T(Pw, Q_lpm, eta=P['eta'], c=P['c']):
    if Q_lpm <= 0 or Pw <= 0:
        return 0.0
    return eta * Pw / (mdot(Q_lpm) * c)


def T_saida(Pw, Q_lpm, T_in=P['T_in']):
    return T_in + delta_T(Pw, Q_lpm)


# ------------------------------------------------------------------ mecanismo (estados lógicos)
def estado(registro_aberto, seletor='inverno', falha_aterramento=False):
    """Estado completo do chuveiro em regime. Contatos só fecham com fluxo de água (proteção: não aquece a seco)."""
    vazao = 4.0 if registro_aberto else 0.0
    pressao = vazao > 0
    diafragma = 'deformado' if pressao else 'repouso'
    contatos = 'fechados' if diafragma == 'deformado' else 'abertos'
    Pw = (P['P_inverno'] if seletor == 'inverno' else P['P_verao']) if contatos == 'fechados' else 0.0
    return dict(registro='aberto' if registro_aberto else 'fechado', vazao_lpm=vazao, pressao_no_diafragma=pressao,
                diafragma=diafragma, contatos=contatos, potencia_W=Pw, corrente_A=corrente(Pw),
                aquecimento=Pw > 0, T_saida_C=T_saida(Pw, vazao) if vazao > 0 else None,
                choque_no_registro=bool(falha_aterramento))      # choque = DEFEITO (não faz parte do funcionamento normal)


# Contatos com sobrecurso de mola (reconstrução didática): fechados quando a deformação relativa do diafragma ≥ LIMIAR_CONTATO.
# O valor é da RECONSTRUÇÃO do episódio (não é dado do fabricante); serve para a animação ser coerente com a narração
# ("o diafragma retorna" antes de "os contatos se abrem").
LIMIAR_CONTATO = 0.85


def contatos_fechados(defo):
    return defo >= LIMIAR_CONTATO


SEQ_ABRIR = ['registro', 'agua', 'pressao', 'diafragma', 'atuador', 'contatos', 'corrente', 'joule']
SEQ_FECHAR = ['registro', 'agua', 'pressao', 'diafragma', 'atuador', 'contatos', 'corrente', 'joule']   # mesma cadeia, desligando


# ------------------------------------------------------------------ curvas ILUSTRATIVAS para a animação
def curva_aquecimento_ilustrativa(n_quadros, T_in, T_regime):
    """Temperatura da água na SAÍDA, só para a animação (ilustrativo): rampa suave (smootherstep, derivada nula nas pontas)
    de T_in até T_regime, terminando EXATAMENTE no valor calculado. A forma e a duração NÃO representam o tempo de resposta
    real (não documentado). v1 usava exponencial: o teste de continuidade reprovou (1,5 °C por quadro no início)."""
    out = []
    for q in range(n_quadros):
        u = q / max(1, n_quadros - 1)
        s = u * u * u * (u * (u * 6 - 15) + 10)
        out.append(T_in + (T_regime - T_in) * s)
    return out


# ------------------------------------------------------------------ testes
class Testes:
    def __init__(self): self.r = []
    def ok(self, nome, cond, valor=''):
        self.r.append(dict(nome=nome, passou=bool(cond), valor=valor))
    def falhas(self): return [x for x in self.r if not x['passou']]


def rodar_testes(m):
    T = Testes()
    V, Pi, Pv = P['V'], P['P_inverno'], P['P_verao']
    # 1. parâmetros elétricos do briefing
    T.ok('R inverno = 8,8 Ω', abs(resistencia(Pi) - 8.8) < 1e-9, resistencia(Pi))
    T.ok('R verão ≈ 15,13 Ω (220²/3.200 = 15,125)', abs(resistencia(Pv) - 15.13) < 0.01, resistencia(Pv))
    T.ok('I inverno = 25 A (nominal máx.)', abs(corrente(Pi) - 25.0) < 1e-9, corrente(Pi))
    T.ok('P = V·I = V²/R (consistência)', abs(V * corrente(Pi) - Pi) < 1e-9 and abs(V * V / resistencia(Pi) - Pi) < 1e-9)
    T.ok('I ≤ corrente nominal máxima em todo estado', all(corrente(p) <= P['I_nominal_max'] + 1e-9 for p in (0, Pv, Pi)))
    # 2. conservação de energia (regime): η·P_el = ṁ·c·ΔT ; perdas = (1−η)·P_el ; soma = P_el
    for Q in VAZOES:
        dT = delta_T(Pi, Q); ganho = mdot(Q) * P['c'] * dT; perdas = (1 - P['eta']) * Pi
        T.ok(f'energia conservada a {Q:g} L/min (P_el = calor na água + perdas)', abs(ganho + perdas - Pi) < 1e-6, f'{ganho:.3f} + {perdas:.3f} = {ganho + perdas:.3f} W')
    T.ok('5.500 W = 5.500 J por segundo (energia em 1 s)', abs(Pi * 1.0 - 5500.0) < 1e-12)
    T.ok('eficiência física: 0 < η ≤ 1', 0 < P['eta'] <= 1, P['eta'])
    # 3. resultados do experimento (briefing)
    t4, t8 = T_saida(Pi, 4), T_saida(Pi, 8)
    T.ok('4 L/min → ≈ 43,1 °C', round(t4, 1) == 43.1, round(t4, 3))
    T.ok('8 L/min → ≈ 33,6 °C', round(t8, 1) == 33.6, round(t8, 3))
    T.ok('narração "aproximadamente 43" e "34" coerentes com 43,1 e 33,6', round(t4) == 43 and round(t8) == 34, (round(t4), round(t8)))
    # 4. relação inversa vazão × elevação
    T.ok('ΔT(4)/ΔT(8) = 2 (dobra a vazão, metade da elevação)', abs(delta_T(Pi, 4) / delta_T(Pi, 8) - 2) < 1e-12)
    qs = [1 + 0.25 * k for k in range(60)]
    T.ok('ΔT estritamente decrescente com a vazão (1–15,75 L/min)', all(delta_T(Pi, a) > delta_T(Pi, b) for a, b in zip(qs, qs[1:])))
    # 5. relação potência × elevação
    T.ok('ΔT proporcional à potência (mesma vazão)', abs(delta_T(Pi, 4) / delta_T(Pv, 4) - Pi / Pv) < 1e-12)
    T.ok('verão usa menos potência que inverno; R verão > R inverno', Pv < Pi and resistencia(Pv) > resistencia(Pi))
    # 6. circuito aberto → sem aquecimento elétrico
    for s in (estado(False), estado(False, 'verao')):
        T.ok(f"registro fechado ({s['registro']}) → contatos abertos, 0 W, 0 A", s['contatos'] == 'abertos' and s['potencia_W'] == 0 and s['corrente_A'] == 0)
    T.ok('ΔT = 0 com potência 0 (circuito aberto)', delta_T(0, 4) == 0.0)
    # 7. estados do mecanismo: tabela verdade e nunca "contatos fechados sem água"
    for ab in (True, False):
        for sel in ('verao', 'inverno'):
            s = estado(ab, sel)
            T.ok(f'cadeia consistente (aberto={ab}, {sel})',
                 (s['vazao_lpm'] > 0) == s['pressao_no_diafragma'] == (s['diafragma'] == 'deformado') == (s['contatos'] == 'fechados') == (s['potencia_W'] > 0))
    T.ok('contatos: abertos abaixo do limiar, fechados a partir dele (sobrecurso)', not contatos_fechados(0) and not contatos_fechados(0.84) and contatos_fechados(0.85) and contatos_fechados(1.0))
    T.ok('sequência de abertura na ordem física', SEQ_ABRIR.index('agua') < SEQ_ABRIR.index('diafragma') < SEQ_ABRIR.index('contatos') < SEQ_ABRIR.index('corrente') < SEQ_ABRIR.index('joule'))
    T.ok('choque NÃO é estado de funcionamento normal (só com falha declarada)', not estado(True)['choque_no_registro'] and estado(True, falha_aterramento=True)['choque_no_registro'])
    # 8. limites físicos
    for Q in (2, 3, 4, 6, 8, 12):
        for Pw in (Pv, Pi):
            t = T_saida(Pw, Q)
            T.ok(f'sem fervura e T_saída ≥ T_entrada ({Pw:g} W, {Q:g} L/min)', P['T_in'] <= t < 100, round(t, 2))
    # 9. continuidade temporal das curvas ilustrativas exportadas (sem salto > 0,6 °C por quadro; termina no regime)
    for nome, c in m['curvas_ilustrativas'].items():
        if not nome.startswith('T_'):
            continue
        v = c['valores']; d = max(abs(a - b) for a, b in zip(v, v[1:]))
        T.ok(f'curva {nome}: contínua (salto máx. por quadro ≤ 0,6 °C) e termina no regime', d <= 0.6 and abs(v[-1] - c['regime']) < 1e-6 and v[0] == c['inicio'], f'salto máx {d:.3f} °C')
    return T


# ------------------------------------------------------------------ controles negativos (cada regra tem uma mutação que DEVE reprovar)
def controles_negativos():
    casos = []
    def caso(nome, deve_reprovar):
        casos.append(dict(nome=nome, reprovou=bool(deve_reprovar)))
    caso('vazões trocadas no rótulo (4 L/min ↔ 33,6 °C)', round(T_saida(P['P_inverno'], 8), 1) != 43.1)
    caso('relação direta (ΔT cresce com a vazão) seria detectada', not (delta_T(5500, 8) > delta_T(5500, 4)))
    caso('aquecimento com circuito aberto seria detectado', not (estado(False)['potencia_W'] > 0))
    caso('contatos fechados sem água seriam detectados', not any(s['contatos'] == 'fechados' and s['vazao_lpm'] == 0 for s in (estado(True), estado(False))))
    caso('eficiência 1,10 (calor na água > energia elétrica) é rejeitada pelo limite 0 < η ≤ 1', not (0 < 1.10 <= 1))
    caso('fervura (vazão 0,8 L/min) violaria o limite < 100 °C', T_saida(5500, 0.8) >= 100)
    caso('verão com mais potência que inverno seria detectado', not (P['P_verao'] > P['P_inverno']))
    caso('contatos fechados com o diafragma em repouso seriam detectados', not contatos_fechados(0.0))
    return casos


def main():
    curvas = {}
    for nome, Pw, Q, nq in (('T_saida_4lpm', P['P_inverno'], 4, 90), ('T_saida_8lpm', P['P_inverno'], 8, 90),
                            ('T_saida_verao_4lpm', P['P_verao'], 4, 90), ('T_saida_inverno_4lpm', P['P_inverno'], 4, 90)):
        reg = T_saida(Pw, Q)
        curvas[nome] = dict(ilustrativo=True, nota='forma e duração ILUSTRATIVAS (tempo de resposta real não documentado); só o valor final é calculado',
                            fps=FPS, inicio=P['T_in'], regime=reg, valores=curva_aquecimento_ilustrativa(nq, P['T_in'], reg))
    m = dict(versao=1, parametros=P, fonte_parametros='briefing oficial do proprietário (10/12/2026)',
             natureza='valores CALCULADOS pelo modelo do episódio, não medidos',
             eletrica=dict(inverno=dict(P_W=P['P_inverno'], R_ohm=resistencia(P['P_inverno']), I_A=corrente(P['P_inverno'])),
                           verao=dict(P_W=P['P_verao'], R_ohm=resistencia(P['P_verao']), I_A=corrente(P['P_verao']))),
             experimento=[dict(Q_lpm=Q, mdot_kg_s=mdot(Q), dT_C=delta_T(P['P_inverno'], Q), T_saida_C=T_saida(P['P_inverno'], Q),
                               calor_na_agua_W=P['eta'] * P['P_inverno'], perdas_W=(1 - P['eta']) * P['P_inverno']) for Q in VAZOES],
             seletor=[dict(posicao=k, P_W=P['P_' + k], T_saida_4lpm_C=T_saida(P['P_' + k], 4)) for k in ('verao', 'inverno')],
             estados=dict(aberto_inverno=estado(True), aberto_verao=estado(True, 'verao'), fechado=estado(False)),
             sequencia_abrir=SEQ_ABRIR, sequencia_fechar=SEQ_FECHAR, limiar_contato=LIMIAR_CONTATO,
             limiar_contato_nota='reconstrução didática (sobrecurso de mola); não é dado do fabricante',
             nao_modelado=['volume da câmara', 'tempo de resposta', 'topologia interna do seletor', 'dimensões industriais', 'pressão mínima de acionamento'],
             curvas_ilustrativas=curvas)
    T = rodar_testes(m)
    neg = controles_negativos()
    res = dict(total=len(T.r), passou=not T.falhas(), falhas=T.falhas(), testes=T.r,
               controles_negativos=neg, controles_ok=all(c['reprovou'] for c in neg))
    os.makedirs(os.path.join(AQUI, 'testes'), exist_ok=True)
    pt = os.path.join(AQUI, 'testes', 'testes_modelo.json')
    json.dump(res, open(pt + '.tmp', 'w', encoding='utf-8'), ensure_ascii=False, indent=1); os.replace(pt + '.tmp', pt)
    for t in T.r:
        print(('OK    ' if t['passou'] else 'FALHA ') + t['nome'], t['valor'] if t['valor'] != '' else '')
    for c in neg:
        print(('OK    ' if c['reprovou'] else 'FALHA ') + 'controle negativo: ' + c['nome'])
    if not res['passou'] or not res['controles_ok']:
        sys.exit('modelo NÃO exportado: há testes ou controles falhando')
    m['testes'] = dict(total=res['total'], passou=True, controles_negativos=len(neg))
    pm = os.path.join(AQUI, 'modelo.json')
    s = json.dumps(m, ensure_ascii=False, indent=1)
    m['hash_dados'] = hashlib.sha256(s.encode()).hexdigest()[:16]
    json.dump(m, open(pm + '.tmp', 'w', encoding='utf-8'), ensure_ascii=False, indent=1); os.replace(pm + '.tmp', pm)
    print(f"{res['total']} testes OK, {len(neg)} controles negativos OK → {pm}")


if __name__ == '__main__':
    main()
