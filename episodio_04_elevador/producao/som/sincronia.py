# Efeitos sincronizados com a animação (prévia v9): passos, clique do botão (S36) e rodízio do carrinho/paleteira.
# Tudo é derivado do storyboard e da animação, não digitado à mão: se um movimento mudar, os sons mudam junto.
#
# Passos: cada passo é um trecho curto de uma gravação CC0 (registro em ../../som/registro_sfx.json) colocado no instante exato
# em que o pé da personagem pousa no chão. Os pousos vêm da MESMA marcha que anima os quadros (pousos_passos.mjs →
# modelos/v2/pessoas.js), então se a trajetória de alguém mudar no storyboard, os passos mudam junto.
#
#   python3 producao/som/sincronia.py --gerar      grava/atualiza as entradas geradas (passos_*, botao_*, rodizio_*) em mix.json
#   python3 producao/som/sincronia.py --conferir   sai com código 1 se mix.json estiver dessincronizado (usado na camada 2)
#
# Escolha das gravações (conferidas nesta sessão): sem saturação (amostras > 0,98 = 0 %) e fundo ≥ 45 dB abaixo do passo.
# Recusadas: 138071 e 138060 (3,7 % e 1,8 % das amostras saturadas: passo "rachado") e 138088 (fundo de sala a −20…−36 dB).
import json, math, os, subprocess, sys

AQUI = os.path.dirname(os.path.abspath(__file__))
MIX = os.path.join(AQUI, 'mix.json')
ANTES = 0.04        # o trecho começa 40 ms antes do pico do passo: o pico cai no quadro do pouso
DUR = 0.40          # nenhum trecho alcança o passo seguinte da gravação (todos isolados por ≥ 0,40 s)
DEDUP = 0.25        # no corte entre planos vizinhos (marcha simulada por plano) dois pousos a < 0,25 s soariam como um passo "duplo"

# gravações: (arquivo, inícios dos trechos = pico − ANTES, descrição)
SOLA_BORRACHA = ('../som/biblioteca/613723.mp3', [2.90, 4.65, 7.48, 8.44, 10.35, 11.32],
                 "613723 'Quiet footsteps indoors rubber shoes' (dynamique, CC0)")
INTERNO = ('../som/biblioteca/415301.mp3', [0.65, 2.67, 3.17, 6.78, 7.42],
           "415301 'Indoor Footsteps' (Yin_Yang_Jake007, CC0)")
CONCRETO = ('../som/biblioteca/459964.mp3', [0.29, 1.22, 5.93, 8.70, 12.66, 16.03],
            "459964 'Footsteps on concrete' (florianreichelt, CC0)")

# grupos: id, (plano, índice da pessoa) em sequência de continuidade, gravação, distância à câmera (m), teto abaixo da voz (LU)
GRUPOS = [
    ('passos_s01_homem', [('S01', 0)], SOLA_BORRACHA, 3.0, 20, 'S01'),
    ('passos_s01_mulher', [('S01', 1), ('S02', 1)], INTERNO, 3.0, 20, 'S01–S02'),
    ('passos_s14_paleteira', [('S14', 0), ('S15', 0)], CONCRETO, 4.0, 21, 'S14–S15'),
    ('passos_s28_paleteira', [('S28', 0)], CONCRETO, 4.0, 21, 'S28'),
    ('passos_s36', [('S36', 0)], SOLA_BORRACHA, 2.4, 19, 'S36'),
    ('passos_s43_mulher', [('S42', 1), ('S43', 1)], INTERNO, 3.0, 20, 'S42–S43'),
    ('passos_s43_homem', [('S42', 0), ('S43', 0)], SOLA_BORRACHA, 3.0, 20, 'S42–S43'),
]


def pousos():
    r = subprocess.run(['node', os.path.join(AQUI, 'pousos_passos.mjs')], capture_output=True, text=True, check=True)
    return json.loads(r.stdout)


# Clique do botão: 331212 'elevator button 3a' (Yoyodaman234, CC0) — botão mecânico real, sem bipe (tonalidade ≤ 0,03),
# fundo a −94 dB. Dois trechos: o "clique" de apertar (pico em 0,21 s do arquivo) no instante em que o dedo chega ao
# anel (alcance completo = acende) e o de soltar (pico em 0,60 s) quando a mão começa a voltar (fim do "segura").
BOTAO = ('../som/biblioteca/331212.mp3', [0.17, 0.56], "331212 'elevator button 3a' (Yoyodaman234, CC0)")
# Rodízio: trechos contínuos (sem batidas fortes isoladas) de rodas pequenas rolando, durante o movimento do carrinho
# dentro do plano. Paleteira (2 paletes, 800 kg): 488128 'PalletJack_PANNED' (mtbusler, CC0), trecho de rolagem estável
# 3–8 s. Carrinho de mão: 877389 'Manual Pallet Jack Rolling On Concrete Loop' (Nox_Sound, CC0), mais leve e mais distante.
# (início no arquivo, duração do trecho limpo). Movimento mais longo que o trecho: trechos encadeados com 0,25 s de
# sobreposição (rampas de entrada e saída de 250 ms se cruzam). 877389: rolagem estável até a 1ª batida de junta (3,0 s).
RODIZIO = {'paleteira': ('../som/biblioteca/488128.mp3', (3.0, 5.0), 4.0, 21, "488128 'PalletJack_PANNED' (mtbusler, CC0)"),
           'carrinho': ('../som/biblioteca/877389.mp3', (0.0, 2.95), 3.5, 22, "877389 'Manual Pallet Jack Rolling On Concrete Loop' (Nox_Sound, CC0)")}
GERADOS = ('passos_', 'botao_', 'rodizio_')
# v10: margem de mascaramento maior (padrão do montar.py: 12 dB) SÓ nos efeitos que cobriam palavras da narração.
# Critério: cada palavra cujo "resto" (música + efeitos, banda do celular 350 Hz–7 kHz) é dominado por um efeito fica
# ≥ 10 dB abaixo da voz na duração inteira da palavra. Na v9 os passos e o rodízio do fim (S42–S43) cobriam «vídeo»,
# «o», «escondidos», «dias» (5,6–9,8 dB). Busca da menor margem que resolve: docs/09 (relatório de mixagem).
MARGEM = {'passos_s43_homem': 16.0, 'passos_s43_mulher': 17.5, 'rodizio_s42': 15.5}


def eventos(sb):
    out = []
    pl = sb['planos']; fim = lambda p: p['t0'] + p['quadros'] / sb.get('fps', 30)
    # botão: instantes derivados de producao/cenas.js (alcance 0,55 s, segura 0,35 s por padrão) e conferidos com botao_aceso
    for p in pl:
        for d in p.get('pessoas') or []:
            b = d.get('botao')
            if not b or any(e['id'] == f"botao_{p['id'].lower()}" for e in out): continue
            toque = b['t'] + b.get('alcance', 0.55); solta = toque + b.get('segura', 0.35)
            if not (p['t0'] <= toque < fim(p)): continue          # o mesmo personagem segue no plano seguinte: o som é do plano do toque
            if p.get('botao_aceso') is not None and abs(p['botao_aceso'] - toque) > 1 / 30:
                raise SystemExit(f"{p['id']}: dedo toca em {toque:.3f} s, mas o botão acende em {p['botao_aceso']} s")
            arq, am, desc = BOTAO
            out.append({'id': f"botao_{p['id'].lower()}", 'arquivo': arq, 'amostras': am, 'dur_s': 0.3, 'fade_ms': 8, 'fade_in_ms': 3, 'fade_out_ms': 80,
                        'instantes': [round(toque - ANTES, 3), round(solta - ANTES, 3)], 'distancia_m': 1.8, 'teto_abaixo_da_voz_lu': 18,
                        'fonte': f'{desc} — apertar no toque do dedo ({toque:.2f} s = botão aceso) e soltar ({solta:.2f} s)', 'plano': p['id']})
    # rodízio: une planos consecutivos com o mesmo carrinho em movimento
    seg = {}
    for p in pl:
        for k, d in enumerate(p.get('pessoas') or []):
            if not d.get('carrinho'): continue
            tipo = d['carrinho'].get('tipo', 'carrinho'); m0 = min(m['de_t'] for m in d['movs']); m1 = max(m['ate_t'] for m in d['movs'])
            a, z = max(p['t0'], m0), min(fim(p), m1)
            if z - a < 0.4: continue
            ch = (tipo, m0, m1)
            if ch in seg and abs(seg[ch][1] - a) < 0.05: seg[ch][1] = z; seg[ch][2].append(p['id'])
            else: seg[ch] = [a, z, [p['id']]]
    for (tipo, m0, m1), (a, z, ids) in sorted(seg.items(), key=lambda kv: kv[1][0]):
        arq, (ini, dmax), dist, teto, desc = RODIZIO[tipo]
        dur = round(z - a, 3)
        base = {'id': f"rodizio_{ids[0].lower()}", 'arquivo': arq, 'fade_ms': 250, 'fade_in_ms': 300, 'fade_out_ms': 500, 'distancia_m': dist, 'teto_abaixo_da_voz_lu': teto,
                'plano': '–'.join(dict.fromkeys([ids[0], ids[-1]])),
                'fonte': f'{desc} — {tipo} em movimento de {a:.2f} a {z:.2f} s (movimento do storyboard: {m0}–{m1} s)'}
        if dur <= dmax:
            out.append(dict(base, ini_s=ini, dur_s=dur, instante_s=round(a, 3)))
        else:
            passo = dmax - 0.25; n = math.ceil((dur - 0.25) / passo); L = round((dur - 0.25) / n + 0.25, 3)   # n trechos iguais ≤ dmax
            out.append(dict(base, amostras=[ini], dur_s=L, instantes=[round(a + k * (L - 0.25), 3) for k in range(n)]))
    return out


def entradas():
    P = pousos(); out = []
    for gid, membros, (arq, amostras, desc), dist, teto, plano in GRUPOS:
        ts = []
        for pid, k in membros:
            d = P[f'{pid}#{k}']
            ts += [t for t in d['pousos'] if d['t0'] <= t < d['t1']]        # só pousos dentro do plano (nada atravessa o corte)
        ts = sorted(ts); uniq = []
        for t in ts:
            if not uniq or t - uniq[-1] > DEDUP: uniq.append(t)
        if not uniq: raise SystemExit(f'{gid}: nenhum pouso nos planos {membros}')
        out.append({'id': gid, 'arquivo': arq, 'amostras': amostras, 'dur_s': DUR, 'fade_ms': 15, 'fade_in_ms': 5, 'fade_out_ms': 160,
                    'instantes': [round(t - ANTES, 3) for t in uniq], 'distancia_m': dist, 'teto_abaixo_da_voz_lu': teto,
                    'fonte': f'{desc} — {len(uniq)} passos, cada um no pouso do pé calculado pela marcha (producao/som/sincronia.py)',
                    'plano': plano})
    sb = json.load(open(os.path.join(AQUI, '..', 'storyboard_resolvido.json'), encoding='utf-8'))
    out = out + eventos(sb)
    for e in out:
        if e['id'] in MARGEM: e['margem_mascara_db'] = MARGEM[e['id']]
    return out


def main():
    modo = sys.argv[1] if len(sys.argv) > 1 else '--conferir'
    mix = json.load(open(MIX, encoding='utf-8'))
    novas = entradas()
    atuais = {e['id']: e for e in mix['efeitos'] if e['id'].startswith(GERADOS)}
    if modo == '--gerar':
        outros = [e for e in mix['efeitos'] if not e['id'].startswith(GERADOS)]
        mix['efeitos'] = sorted(outros + novas, key=lambda e: e.get('instante_s', (e.get('instantes') or [0])[0]))
        json.dump(mix, open(MIX + '.tmp', 'w', encoding='utf-8'), ensure_ascii=False, indent=1); os.replace(MIX + '.tmp', MIX)
        print(json.dumps({e['id']: e.get('instantes') or [e['instante_s'], e['dur_s']] for e in novas}, ensure_ascii=False))
        return 0
    dif = []
    for e in novas:
        a = atuais.get(e['id'])
        if a is None: dif.append(f"{e['id']}: ausente em mix.json"); continue
        ta = a.get('instantes') or [a['instante_s'], a['instante_s'] + a['dur_s']]
        te = e.get('instantes') or [e['instante_s'], e['instante_s'] + e['dur_s']]
        if len(ta) != len(te) or max(abs(x - y) for x, y in zip(ta, te)) > 1 / 60:
            dif.append(f"{e['id']}: instantes em mix.json ≠ animação atual")
    for k in set(atuais) - {e['id'] for e in novas}: dif.append(f'{k}: grupo sem definição em passos.py')
    print(json.dumps({'ok': not dif, 'efeitos': len(novas), 'passos': sum(len(e['instantes']) for e in novas if e['id'].startswith('passos_')),
                      'diferencas': dif}, ensure_ascii=False))
    return 0 if not dif else 1


if __name__ == '__main__':
    sys.exit(main())
