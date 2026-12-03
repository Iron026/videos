#!/usr/bin/env python3
"""Modelo do pêndulo da prova de conceito (física → curvas → animação).

Modelo: pêndulo SIMPLES (massa pontual, haste sem massa, sem atrito, sem escape). Declarado na tela como modelo.
  θ'' = −(g/L)·sen θ   integrado por RK4 com passo de 1/6000 s (não a aproximação de pequenos ângulos).
Testes (antes da animação):
  - período numérico × período exato T = 4·√(L/g)·K(sen(θ0/2)) (integral elíptica completa de 1ª espécie);
  - conservação de energia (variação relativa máxima);
  - isocronismo: T(15°)/T(4°) − 1 ≈ θ0²/16 (aproximação de 2ª ordem);
  - escala com o comprimento: T(L/4)/T(L) = 1/2 (pequenas amplitudes);
  - porca de regulagem: 1 volta (passo ILUSTRATIVO de 0,5 mm) encurta L e adianta ≈ 21,7 s/dia.
Exporta `curvas.json` com θ por quadro (30 qps) para cada pêndulo da decupagem.
"""
import math, os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'ciencia'))
from base import Valor, Testes, exportar, SIMULADO, REFERENCIA, ILUSTRATIVO

FPS = 30
g = Valor(9.81, 'm/s²', REFERENCIA, 'gravidade padrão arredondada (9,80665 m/s²)')
L = Valor(0.994, 'm', REFERENCIA, 'pêndulo de segundos: meia oscilação de ~1 s com g ≈ 9,81 m/s²')
A_GRANDE = Valor(15.0, '°', ILUSTRATIVO, 'amplitude escolhida para a cena')
A_PEQUENA = Valor(4.0, '°', ILUSTRATIVO, 'amplitude escolhida para a cena')
A_COMPR = Valor(10.0, '°', ILUSTRATIVO, 'amplitude da comparação de comprimentos (visível nos dois pêndulos)')
PASSO = Valor(0.5, 'mm', ILUSTRATIVO, 'passo da rosca da porca de regulagem (valor típico, não medido)')


def K(k):
    """Integral elíptica completa de 1ª espécie pela média aritmético-geométrica."""
    a, b = 1.0, math.sqrt(1 - k * k)
    for _ in range(40):
        a, b = (a + b) / 2, math.sqrt(a * b)
    return math.pi / (2 * a)


def periodo_exato(Lm, th0):
    return 4 * math.sqrt(Lm / g.v) * K(math.sin(th0 / 2))


def simular(Lm, th0, dur, dt=1 / 6000):
    """θ(t) amostrado a cada quadro; também devolve energia relativa e cruzamentos por zero (período numérico)."""
    w2 = g.v / Lm
    f = lambda th, om: (om, -w2 * math.sin(th))
    th, om, t = th0, 0.0, 0.0
    E0 = 0.5 * om * om / w2 + (1 - math.cos(th))
    amostras, emax, cruz = [], 0.0, []
    passos_q = round(1 / (FPS * dt))
    n = 0
    while t <= dur + 1e-9:
        if n % passos_q == 0:
            amostras.append(th)
        k1 = f(th, om); k2 = f(th + dt / 2 * k1[0], om + dt / 2 * k1[1])
        k3 = f(th + dt / 2 * k2[0], om + dt / 2 * k2[1]); k4 = f(th + dt * k3[0], om + dt * k3[1])
        th2 = th + dt / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0])
        om2 = om + dt / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])
        if th > 0 >= th2 or th < 0 <= th2:
            cruz.append(t + dt * th / (th - th2))
        th, om, t, n = th2, om2, t + dt, n + 1
        E = 0.5 * om * om / w2 + (1 - math.cos(th))
        emax = max(emax, abs(E - E0) / E0)
    T_num = 2 * (cruz[-1] - cruz[0]) / (len(cruz) - 1) if len(cruz) > 2 else float('nan')
    return amostras, emax, T_num


def main():
    pasta = os.path.dirname(os.path.abspath(__file__))
    te = Testes('pêndulo simples — isocronismo e regulagem')
    DUR = 30.0
    casos = {
        'grande': (L.v, math.radians(A_GRANDE.v)),
        'pequeno': (L.v, math.radians(A_PEQUENA.v)),
        'curto': (L.v / 4, math.radians(A_PEQUENA.v)),
        'longo10': (L.v, math.radians(A_COMPR.v)),
        'curto10': (L.v / 4, math.radians(A_COMPR.v)),
    }
    curvas, periodos = {}, {}
    for nome, (Lm, th0) in casos.items():
        am, emax, Tn = simular(Lm, th0, DUR)
        Tex = periodo_exato(Lm, th0)
        te.perto(f'{nome}: período numérico = exato', Tn, Tex, tol_rel=1e-5)
        te.verdade(f'{nome}: energia conservada (variação < 1e-9)', emax < 1e-9, f'{emax:.2e}')
        te.verdade(f'{nome}: amostras = quadros', len(am) == round(DUR * FPS) + 1, str(len(am)))
        curvas[nome] = dict(L_m=Lm, theta0_rad=th0, periodo_s=Tex, theta_rad=[round(x, 7) for x in am])
        periodos[nome] = Tex
    r = periodos['grande'] / periodos['pequeno'] - 1
    aprox = (math.radians(A_GRANDE.v) ** 2 - math.radians(A_PEQUENA.v) ** 2) / 16
    te.perto('isocronismo: T(15°)/T(4°) − 1 ≈ (θa² − θb²)/16', r, aprox, tol_rel=0.02)
    te.verdade('isocronismo: diferença < 0,5 %', r < 0.005, f'{r * 100:.3f} %')
    te.perto('comprimento: T(L/4)/T(L) = 1/2 (mesma amplitude)', periodos['curto'] / periodos['pequeno'], 0.5, tol_rel=1e-9)
    te.perto('comprimento a 10°: T(L/4)/T(L) = 1/2', periodos['curto10'] / periodos['longo10'], 0.5, tol_rel=1e-9)
    te.verdade('rótulos "2,0 s" e "1,0 s" corretos com 1 casa', f"{periodos['longo10']:.1f}" == '2.0' and f"{periodos['curto10']:.1f}" == '1.0',
               f"{periodos['longo10']:.4f} / {periodos['curto10']:.4f}")
    te.perto('pêndulo de segundos: T(4°) ≈ 2,00 s', periodos['pequeno'], 2.0, tol_rel=0.002)
    # regulagem
    T0 = periodo_exato(L.v, math.radians(A_PEQUENA.v))
    T1 = periodo_exato(L.v - PASSO.v / 1000, math.radians(A_PEQUENA.v))
    adianta = 86400 * (T0 / T1 - 1)
    te.perto('1 volta da porca adianta ≈ 86400·ΔL/(2L) s/dia', adianta, 86400 * (PASSO.v / 1000) / (2 * L.v), tol_rel=1e-3)
    te.verdade('narração "uns vinte segundos por dia" compatível (18–25 s)', 18 <= adianta <= 25, f'{adianta:.1f} s/dia')
    dados = dict(fps=FPS, duracao_s=DUR, curvas=curvas,
                 regulagem=dict(passo_mm=PASSO.v, adianta_s_por_dia=adianta, T0_s=T0, T1_s=T1),
                 diferenca_isocronismo_rel=r)
    valores = dict(g=g, L=L, amplitude_grande=A_GRANDE, amplitude_pequena=A_PEQUENA, amplitude_comparacao=A_COMPR, passo_rosca=PASSO,
                   adianta=Valor(round(adianta, 1), 's/dia', SIMULADO, 'modelo: 86400·(T0/T1 − 1)'))
    p, h = exportar(pasta, 'curvas', dados, te, valores)
    for i in te.itens:
        print(('OK  ' if i['ok'] else 'FALHA ') + i['nome'] + (f"  [{i.get('obtido', ''):.6g} vs {i['esperado']:.6g}]" if 'esperado' in i else f"  [{i['nota']}]"))
    print(f'T grande {periodos["grande"]:.5f} s · pequeno {periodos["pequeno"]:.5f} s · curto {periodos["curto"]:.5f} s · porca {adianta:.2f} s/dia')
    print('exportado', p, h)


if __name__ == '__main__':
    main()
