# EP05 — camada 2 (por fenômeno) do validar.py da infra_v2. "Ciência na tela testada na tela" (Manual A1 v2):
#  1. testes do modelo físico (ciencia/testes/testes_modelo.json) e controles negativos;
#  2. NÚMEROS na tela (painéis/rótulos) = modelo (ciencia/modelo.json), com as mesmas regras de arredondamento;
#  3. COERÊNCIA física quadro a quadro (mesma interpolação das chaves do motor): energia só com contatos fechados
#     (def ≥ limiar) E água; o calor só sobe com energia; jatos só com vazão (ou câmara cheia escoando); choque só nos planos
#     de DEFEITO (P01, P25); no banheiro, vazão só com o registro aberto;
#  4. SINCRONIA física × narração: diafragma só cede depois de "pressão"; contatos fecham depois de "fecha" e abrem perto de
#     "abrem"; seletor muda em "verão"/"inverno";
#  5. GEOMETRIA medida no motor: a ponte de contato ENCOSTA nos contatos fixos quando há energia, e está afastada quando não há.
#  6. Controles negativos da própria verificação (mutações que DEVEM reprovar).
import json, math, os, re, subprocess
import numpy as np


def sm(x): x = min(1.0, max(0.0, x)); return x * x * (3 - 2 * x)


def K(ch, t, padrao=0.0):
    """Mesma interpolação de producao/cenas.js (K): smoothstep por trecho; string/None = degrau."""
    if not ch: return padrao
    if t <= ch[0][0]: return ch[0][1]
    for i in range(len(ch) - 1):
        (t0, a), (t1, b) = ch[i], ch[i + 1]
        if t <= t1:
            if isinstance(a, str) or isinstance(b, str) or a is None or b is None: return a if t < t1 else b
            k = sm((t - t0) / max(1e-6, t1 - t0))
            if isinstance(a, list): return [x + (y - x) * k for x, y in zip(a, b)]
            return a + (b - a) * k
    return ch[-1][1]


def choque_max(p, ts):
    """Intensidade máxima do choque no plano. v6: eventos [t0, dur] na partitura (no tempo da AÇÃO: retomada mapeada);
    v5: chaves [[t, v]]."""
    m = 0.0
    for papel in ('personagem', 'banhista', 'eletricista'):
        d = p.get(papel) or {}; ch = d.get('choque')
        if not ch: continue
        if 'pes' in d:                                                     # partitura v6
            ret = p.get('retomada')
            for t in ts:
                ta = ret['de'] + (t - p['t0']) * ret.get('ritmo', 1) if ret else t
                for t0, dur in ch:
                    if t0 - 0.01 <= ta <= t0 + dur + 0.3: m = max(m, 1.0)
        else:
            m = max(m, max(K(ch, t, 0) for t in ts))
    return m


def coerencia(sb, mod, fps):
    """Lista de violações físicas, amostrando cada plano a 30 qps nas chaves do storyboard."""
    LIM = mod['limiar_contato']; viol = []
    for p in sb['planos']:
        E = p.get('estado', {}); ts = [q / fps for q in range(p['q0'], p['q1'])]
        if p['cena'] == 'corte':
            calor_ant = None
            for t in ts:
                d, en, cal = K(E.get('def'), t, 0), K(E.get('energia'), t, 0), K(E.get('calor'), t, 0)
                vz, ch, jt = K(E.get('vazao'), t, 0), K(E.get('cheia'), t, 0), K(E.get('jatos'), t, 0)
                if en > 0.01 and (d < LIM - 1e-9 or (vz < 0.01 and ch < 0.5)) and K(E.get('corte'), t, 1) > 0.5:
                    viol.append(f"{p['id']} t={t:.2f}: energia {en:.2f} com def {d:.2f} (< {LIM}) ou sem água")
                if calor_ant is not None and cal > calor_ant + 1e-6 and en < 0.01 and K(E.get('corte'), t, 1) > 0.5:
                    viol.append(f"{p['id']} t={t:.2f}: calor sobe ({calor_ant:.3f}→{cal:.3f}) sem energia")
                if d >= LIM and (vz > 0.01 or ch > 0.5) and en < 0.99 and K(E.get('corte'), t, 1) > 0.5:   # contatos fechados com água ⇒ corrente
                    viol.append(f"{p['id']} t={t:.2f}: contatos fechados (def {d:.2f}) e água, mas energia {en:.2f}")
                if jt > 0.01 and vz < 0.01 and ch < 0.5 and K(E.get('corte'), t, 1) > 0.5:
                    viol.append(f"{p['id']} t={t:.2f}: jatos sem vazão")
                calor_ant = cal
        if p['cena'] == 'banheiro':
            for t in ts:
                if K(E.get('vazao'), t, 0) > K(E.get('registro'), t, 0) + 0.02:      # a vazão nunca passa da abertura do registro
                    viol.append(f"{p['id']} t={t:.2f}: vazão maior que a abertura do registro"); break
                if K(E.get('energia'), t, 0) > 0.01 and K(E.get('def'), t, 0) < LIM: viol.append(f"{p['id']} t={t:.2f}: interior energizado com def < limiar"); break
        chm = choque_max(p, ts)
        if chm > 0.01 and p.get('fisica', {}).get('afirmacao') not in ('sem_afirmacao', 'choque_nao_e_normal'):
            viol.append(f"{p['id']}: choque fora dos planos de defeito")
        if chm > 0.01 and p['id'] not in ('P01', 'P25'):
            viol.append(f"{p['id']}: choque num plano que não é de defeito")
    return viol


def numeros(sb, mod):
    """Todo número com unidade nos textos da tela confere com o modelo (formatação pt-BR)."""
    br = lambda v, d=0: f"{v:,.{d}f}".replace(',', 'X').replace('.', ',').replace('X', '.')
    exp = {round(x['Q_lpm']): x for x in mod['experimento']}
    validos = {br(mod['eletrica']['inverno']['P_W']) + ' W', br(mod['eletrica']['verao']['P_W']) + ' W', br(mod['eletrica']['inverno']['P_W']) + ' J',
               br(mod['parametros']['T_in']) + ' °C', '4 L/min', '8 L/min', br(exp[4]['mdot_kg_s'] * 1000) + ' mL/s', br(exp[8]['mdot_kg_s'] * 1000) + ' mL/s',
               '≈ ' + br(round(exp[4]['T_saida_C'])) + ' °C', '≈ ' + br(round(exp[8]['T_saida_C'])) + ' °C', '0 W'}
    achados, ruins = [], []
    for p in sb['planos']:
        for txt in [q['texto'] for q in p.get('paineis', [])] + [r['texto'] for r in p.get('rotulos', [])]:
            for m in re.finditer(r'(≈ )?\d[\d.,]*\s?(W|J|°C|L/min|mL/s)', txt):
                achados.append((p['id'], m.group(0)))
                if m.group(0) not in validos: ruins.append((p['id'], m.group(0)))
    return achados, ruins


def sincronia(sb, mod, fps, pal):
    LIM = mod['limiar_contato']; err = []
    T = lambda w, perto: min((x['s'] for x in pal if ''.join(c for c in x['w'].lower() if c.isalnum()) == w), key=lambda s: abs(s - perto))
    P = {p['id']: p for p in sb['planos']}
    def cruzamento(p, chave, lim, sobe=True):
        E = p['estado']; ts = [q / fps for q in range(p['q0'], p['q1'])]
        for t in ts:
            v = K(E.get(chave), t, 0)
            if (v >= lim) if sobe else (v < lim): return t
        return None
    tf = cruzamento(P['P08'], 'def', LIM)
    if tf is None or tf < T('fecha', 29.98): err.append(f"P08: contatos fecham em {tf} (antes de «fecha» {T('fecha', 29.98):.2f})")
    td = cruzamento(P['P07'], 'def', 0.01)
    if td is None or td < T('pressão', 23.11): err.append(f"P07: diafragma cede em {td} (antes de «pressão»)")
    ta = cruzamento(P['P24'], 'def', LIM, sobe=False)
    if ta is None or abs(ta - T('abrem', 113.86)) > 0.5: err.append(f"P24: contatos abrem em {ta} (≠ «abrem» {T('abrem', 113.86):.2f} ± 0,5 s)")
    tv = cruzamento(P['P22'], 'seletor', 0.5, sobe=False); ti = None
    E = P['P22']['estado']
    for q in range(P['P22']['q0'], P['P22']['q1']):
        t = q / fps
        if tv and t > tv + 0.5 and K(E['seletor'], t, 0) >= 0.5: ti = t; break
    if tv is None or abs(tv - T('verão', 103.56)) > 0.5: err.append(f"P22: seletor em verão em {tv}")
    if ti is None or abs(ti - T('inverno', 107.08)) > 0.6: err.append(f"P22: seletor em inverno em {ti}")
    return err, dict(contatos_fecham=tf, diafragma_cede=td, contatos_abrem=ta, verao=tv, inverno=ti)


def fenomeno(ctx):
    item, run, sb, proj, INFRA, perfil, fps, geo = (ctx[k] for k in ('item', 'run', 'sb', 'proj', 'INFRA', 'perfil', 'fps', 'geo'))
    ep = os.path.dirname(proj)
    tm = json.load(open(os.path.join(ep, 'ciencia', 'testes', 'testes_modelo.json'), encoding='utf-8'))
    item(2, f"modelo físico: {tm['total']} testes + {len(tm['controles_negativos'])} controles negativos", tm['passou'] and tm['controles_ok'],
         'todos passaram' if tm['passou'] and tm['controles_ok'] else str(tm['falhas'])[:200])
    mod = json.load(open(os.path.join(ep, 'ciencia', 'modelo.json'), encoding='utf-8'))
    pal = json.load(open(os.path.join(proj, sb['voz']['palavras']), encoding='utf-8'))
    ach, ruins = numeros(sb, mod)
    item(2, f'números na tela = modelo ({len(ach)} ocorrências)', not ruins and len(ach) > 0, f'{len(ruins)} divergentes', 0, str(ruins[:5]) if ruins else ', '.join(sorted({a for _, a in ach})))
    v = coerencia(sb, mod, fps)
    item(2, 'coerência física quadro a quadro (energia × contatos × água × calor × choque)', not v, f'{len(v)} violações', 0, '; '.join(v[:4]))
    e, inst = sincronia(sb, mod, fps, pal)
    item(2, 'sincronia física × narração (pressão, fecha, abrem, verão, inverno)', not e, 'ok' if not e else '; '.join(e), '', json.dumps({k: round(x, 2) if x else x for k, x in inst.items()}))
    # ---- controles negativos da própria verificação ----
    import copy
    neg = []
    m1 = copy.deepcopy(sb); [p for p in m1['planos'] if p['id'] == 'P08'][0]['estado']['energia'] = [[0, 1]]          # energia antes de fechar
    neg.append(('energia antes do contato', bool(coerencia(m1, mod, fps))))
    m2 = copy.deepcopy(sb); [p for p in m2['planos'] if p['id'] == 'P20'][0]['paineis'][0]['texto'] = '≈ 34 °C'; m2['planos'][[p['id'] for p in m2['planos']].index('P20')]['paineis'][1]['texto'] = '≈ 44 °C'
    neg.append(('número fora do modelo (≈ 44 °C)', bool(numeros(m2, mod)[1])))
    m3 = copy.deepcopy(sb); _p29 = [p for p in m3['planos'] if p['id'] == 'P29'][0]; _p29['personagem']['choque'] = [[_p29['t0'] + 0.5, 0.3]] if 'pes' in _p29['personagem'] else [[0, 1]]
    neg.append(('choque no banho normal (P29)', bool(coerencia(m3, mod, fps))))
    m4 = copy.deepcopy(sb); [p for p in m4['planos'] if p['id'] == 'P08'][0]['estado']['def'] = [[0, 1]]
    neg.append(('contatos fechados antes de «fecha»', bool(sincronia(m4, mod, fps, pal)[0])))
    item(2, f'controles negativos da verificação científica ({len(neg)} mutações devem reprovar)', all(r for _, r in neg), f"{sum(r for _, r in neg)}/{len(neg)} reprovaram", '', '; '.join(f"{n}: {'reprovou' if r else 'NÃO reprovou'}" for n, r in neg))
    # ---- v7: efeitos sonoros sincronizados com a ANIMAÇÃO (passos no pouso do pé, registro no giro, choque, contatos no
    #      limiar, seletor no encaixe, água pela vazão): som/sincronia.py --conferir reprova se a animação mudar e o mix não ----
    import subprocess as _sp, sys as _sys
    r = _sp.run([_sys.executable, os.path.join(proj, 'som', 'sincronia.py'), '--conferir'], capture_output=True, text=True, cwd=proj)
    try:
        sc = json.loads(r.stdout.strip().splitlines()[-1])
        item(2, f"sons sincronizados com a animação (sincronia.py: {sc['efeitos']} efeitos, {sc['passos']} passos)", sc['ok'] and r.returncode == 0,
             'mix.json = eventos atuais da animação' if sc['ok'] else f"faltam {sc['faltam']}; sobram {sc['sobram']}"[:300])
    except Exception as e:
        item(2, 'sons sincronizados com a animação (sincronia.py)', False, f'não executou: {e}; {r.stderr[-300:]}')
    # ---- v6: testes métricos da ANIMAÇÃO dos personagens (mesmo código das cenas, em Node) + controles negativos ----
    met = os.path.join(ep, 'testes', 'v6', 'metricas')
    if os.path.exists(os.path.join(met, 'medir.mjs')):
        saida = os.path.join(proj, 'saida', f'animacao_{perfil}.json')
        run(['node', os.path.join(met, 'medir.mjs'), os.path.join(proj, 'storyboard_resolvido.json'), saida], cwd=met)
        am = json.load(open(saida, encoding='utf-8'))
        n = len(am['planos']); cortes = am.get('cortes', [])
        item(2, f'animação dos personagens: testes métricos v6 ({n} plano×papel; {len(cortes)} cortes na mesma cena)', am['passou'],
             f"{len(am['falhas'])} falhas", 0, '; '.join(am['falhas'][:4]) if am['falhas'] else 'comprimentos, limites, contato, interpenetração, pés, equilíbrio, saltos, expressão, olhar, piscar, enquadramento, pureza: ok')
        r = run(['node', os.path.join(met, 'controles_negativos.mjs')], cwd=met)
        cn = json.load(open(os.path.join(met, 'controles_negativos.json'), encoding='utf-8'))
        item(2, f"controles negativos dos testes de animação ({cn['total']} defeitos propositais devem reprovar)", cn['reprovaram'] == cn['total'], f"{cn['reprovaram']}/{cn['total']} reprovaram")
        if am['avisos']: item(4, 'animação: avisos de silhueta (gesto sobre o tronco)', None, f"{len(am['avisos'])}", '', '; '.join(am['avisos'][:3]))
    # ---- geometria: ponte × contatos fixos medidos na geometria exportada pelo motor ----
    P = {p['id']: p for p in sb['planos']}
    insts = [(pid, round(t, 3)) for pid, t in (('P08', P['P08']['q1'] / fps - 0.5), ('P24', (P['P24']['q1'] - 6) / fps), ('P07', P['P07']['q0'] / fps + 1.5), ('P13', P['P13']['q0'] / fps + 3.0))]
    run(['node', os.path.join(INFRA, 'ferramentas/captura.mjs'), 'geometria', f"projeto=/{sb['projeto']}/&perfil={perfil}", geo, ','.join(f'{t:.4f}' for _, t in insts)], cwd=INFRA)
    res, ruins = [], []
    for pid, t in insts:
        d = os.path.join(geo, f't{t:.2f}'); cj = json.load(open(os.path.join(d, 'cena.json')))
        Y = lambda nome: [np.fromfile(os.path.join(d, m['arquivo']), np.float32).reshape(-1, 12)[:, 1] for m in cj['materiais'] if m['nome'] == nome]
        ponte, fixos = Y('ponte_contato'), Y('contato_fixo')
        if not ponte or not fixos: ruins.append(f'{pid}: peças não exportadas'); continue
        gap = float(ponte[0].min() - max(f.max() for f in fixos))           # unidades do mundo (modelo ampliado na cena de corte)
        en = K(P[pid]['estado'].get('energia'), t, 0)
        esc = 7.0
        gap_mm = gap / esc * 1000
        res.append(f'{pid} t={t:.2f}: folga {gap_mm:+.2f} mm (escala real), energia {en:.2f}')
        if en > 0.01 and abs(gap_mm) > 0.05: ruins.append(f'{pid}: energia {en:.2f} mas folga {gap_mm:.2f} mm')
        if en <= 0.01 and gap_mm < 0.5: ruins.append(f'{pid}: sem energia mas a ponte encosta (folga {gap_mm:.2f} mm)')
    item(2, 'contato medido na geometria do motor (ponte encosta ⇔ energia)', not ruins and len(res) == len(insts), '; '.join(res), '|folga| ≤ 0,05 mm com energia; ≥ 0,5 mm sem', '; '.join(ruins))
