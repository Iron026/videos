# Camada 2 (por fenômeno) da validação do EP04 COMPLETO — chamada por infra_v2/ferramentas/validar.py.
# Mesmos testes da PoC V2 (poc_v2/validacao.py), agora sobre todos os planos do prédio com viagem, e mais a validação
# científica do storyboard e das setas medidas nos quadros (validacao_ciencia.py, executada de novo aqui).
# Tudo é MEDIDO na geometria exportada pelo motor (mesmo código que gera os quadros) e comparado com ciencia/modelo.json.
import json, math, os, subprocess, sys
import numpy as np

TOL_POS = 0.001          # 1 mm
TOL_ANG = math.radians(0.01)
PEN = 0.001              # interpenetração de caixas envolventes acima de 1 mm em x, y e z ao mesmo tempo


def _carregar(d):
    cj = json.load(open(os.path.join(d, 'cena.json')))
    return [(m['nome'], np.fromfile(os.path.join(d, m['arquivo']), np.float32).reshape(-1, 12)[:, :3].astype(np.float64)) for m in cj['materiais']]


def _aabb(P): return np.concatenate([P.min(0), P.max(0)])


def fenomeno(ctx):
    item, run, sb, proj, INFRA, perfil, fps, geo = (ctx[k] for k in ('item', 'run', 'sb', 'proj', 'INFRA', 'perfil', 'fps', 'geo'))
    rel = {}
    # ---- 1. modelo físico ----
    tm = json.load(open(os.path.normpath(os.path.join(proj, '../ciencia/testes_modelo.json')), encoding='utf-8'))
    item(2, f"modelo físico + geometria: {tm['total']} testes numéricos", tm['passou'], 'todos passaram' if tm['passou'] else str(tm['falhas'])[:200])

    # ---- 2. ciência do storyboard e setas medidas nos quadros (refeita agora, não lida de execução anterior) ----
    r = subprocess.run([sys.executable, os.path.join(proj, 'validacao_ciencia.py')], capture_output=True, text=True, cwd=proj)
    try:
        vc = json.load(open(os.path.join(proj, 'saida', 'validacao_ciencia.json'), encoding='utf-8'))
        item(2, f"ciência do episódio (storyboard × modelo; setas medidas nos quadros): {vc['total']} verificações", vc['ok'] and r.returncode == 0,
             'todas passaram' if vc['ok'] else str(vc['falhas'])[:300])
    except Exception as e:
        item(2, 'ciência do episódio (validacao_ciencia.py)', False, f'não executou: {e}; {r.stderr[-300:]}')

    # ---- 2b. efeitos sincronizados com a animação (passos no pouso do pé, clique no toque do botão, rodízio no movimento) ----
    r = subprocess.run([sys.executable, os.path.join(proj, 'som', 'sincronia.py'), '--conferir'], capture_output=True, text=True, cwd=proj)
    try:
        sc = json.loads(r.stdout.strip().splitlines()[-1])
        item(2, f"sons sincronizados com a animação (sincronia.py: {sc['efeitos']} efeitos, {sc['passos']} passos)", sc['ok'] and r.returncode == 0,
             'mix.json = pousos/toques/movimentos atuais' if sc['ok'] else '; '.join(sc['diferencas'])[:300])
    except Exception as e:
        item(2, 'sons sincronizados com a animação (sincronia.py)', False, f'não executou: {e}; {r.stderr[-300:]}')

    # ---- 2c. rótulos na prévia × no definitivo (a prévia tem de prever o 1080: mesmo lado, mesma posição; área segura,
    #          sobreposição e rótulo × outro objeto conferidos também no perfil final) ----
    saida_rp = os.path.join(proj, 'saida', 'rotulos_perfis.json')
    r = subprocess.run([sys.executable, os.path.join(INFRA, 'ferramentas', 'rotulos_perfis.py'), proj, '--json', saida_rp], capture_output=True, text=True, cwd=INFRA)
    try:
        rp = json.load(open(saida_rp, encoding='utf-8'))
        item(2, f"rótulos prévia × definitivo ({rp['quadros']} quadros, {rp['rotulos_comparados']} rótulos; {rp['caixas_final']} caixas no 1080)",
             rp['ok'] and r.returncode == 0, 'mesmo lado e posição; área segura, sobreposição e objetos OK no 1080' if rp['ok'] else str(rp['falhas'])[:300])
    except Exception as e:
        item(2, 'rótulos prévia × definitivo (rotulos_perfis.py)', False, f'não executou: {e}; {r.stderr[-300:]}')

    # ---- 3. geometria medida nos planos do prédio com viagem ----
    mod = json.load(open(os.path.normpath(os.path.join(proj, sb['ciencia'])), encoding='utf-8'))
    G, PV = mod['geometria'], mod['perfil_viagem']
    viag = {p['id']: (p.get('cabine') or {}).get('viagem') or p.get('viagem') for p in sb['planos'] if p['cena'] == 'elevador'}
    viag = {k: v for k, v in viag.items() if v and not v.get('perfil')}

    def x_esp(pid, t):                       # mesma regra de producao/cenas.js (posicaoCabine)
        v = viag[pid]; tau = (v['tau_em_t0'] + t) * v.get('escala_tempo', 1)
        s = float(np.interp(tau * PV['fps'], np.arange(len(PV['x_m'])), PV['x_m']))
        base = v.get('base', 0 if v['sentido'] > 0 else PV['distancia_m'])
        return base + (s if v['sentido'] > 0 else -s)

    planos = [p for p in sb['planos'] if p['id'] in viag]
    inst = []
    for p in planos:
        t0, t1 = p['q0'] / fps, p['q1'] / fps
        inst += [(p['id'], t0 + (k + 0.5) * (t1 - t0) / 3) for k in range(3)]
    yc_cab = lambda x: x + 1.2
    yc_cp = lambda x: G['y_alca_contrapeso_0'] - x - G['contrapeso']['altura'] / 2
    for p in planos:                          # cruzamento cabine × contrapeso, quando acontece no plano
        ts = np.arange(p['q0'], p['q1']) / fps
        dif = [abs(yc_cab(x_esp(p['id'], t)) - yc_cp(x_esp(p['id'], t))) for t in ts]
        k = int(np.argmin(dif))
        if dif[k] < 0.5: inst.append((p['id'], float(ts[k])))
    vistos, lista = set(), []
    for pid, t in inst:
        tag = f'{t:.2f}'
        if tag not in vistos: vistos.add(tag); lista.append((pid, round(t, 2)))
    out = run(['node', os.path.join(INFRA, 'ferramentas/captura.mjs'), 'geometria', f"projeto=/{sb['projeto']}/&perfil={perfil}", geo,
               ','.join(f'{t:.2f}' for _, t in lista)], cwd=INFRA)
    if out.returncode != 0:
        item(2, 'exportação de geometria para os testes', False, out.stdout.decode()[-300:] + out.stderr.decode()[-300:]); return

    R, Rd = G['polia_motriz']['raio'], G['polia_desvio']['raio']
    cm, cd = np.array(G['polia_motriz']['centro']), np.array(G['polia_desvio']['centro'])
    e = {k: [] for k in ('cabine', 'contrapeso', 'ponta_cab', 'ponta_cp', 'topo_cab', 'topo_cp', 'ang_m', 'ang_d')}
    Ls, colis, fora, cab_rel, sem, amb_poco = [], [], [], [], [], []
    P0 = G['poco']
    for pid, t in lista:
        ms = _carregar(os.path.join(geo, f't{t:.2f}'))
        x = x_esp(pid, t)
        by = lambda n: [P for nm, P in ms if nm == n]
        if not by('CAB:plataforma') or not by('CP:travessa_cp_sup'): sem.append((pid, t)); continue
        e['cabine'].append(abs(by('CAB:plataforma')[0][:, 1].max() + 0.02 - x))
        y_cp = G['y_alca_contrapeso_0'] - x
        e['contrapeso'].append(abs(by('CP:travessa_cp_sup')[0][:, 1].max() + 0.12 - y_cp))
        vc, vp = by('cabo_lado_cabine'), by('cabo_lado_contrapeso')
        if vc and vp:
            e['ponta_cab'] += [abs(P[:, 1].min() - (x + G['cabine']['arcada_altura'])) for P in vc]
            e['ponta_cp'] += [abs(P[:, 1].min() - y_cp) for P in vp]
            e['topo_cab'] += [abs(P[:, 1].max() - cm[1]) for P in vc]
            e['topo_cp'] += [abs(P[:, 1].max() - cd[1]) for P in vp]
            Ls.append(np.mean([P[:, 1].max() - P[:, 1].min() for P in vc]) + np.mean([P[:, 1].max() - P[:, 1].min() for P in vp]))
        for nome, c, r_, chave in (('marca_polia_motriz', cm, R, 'ang_m'), ('marca_polia_desvio', cd, Rd, 'ang_d')):
            if not by(nome): continue
            q = by(nome)[0].mean(0) - c
            th = math.atan2(q[2], q[1]); d = (th - (-x / r_) + math.pi) % (2 * math.pi) - math.pi
            e[chave].append(abs(d))
        nomes = [nm for nm, _ in ms]; B = np.array([_aabb(P) for _, P in ms])
        mov = lambda nm: nm.startswith('CAB:') or nm.startswith('CP:')
        # ambientes (entorno urbano ENT:, halls AMB:, usos dos andares USO:) são fundidos em malhas que cobrem muitos andares
        # ou a cidade inteira: a caixa envolvente deles não representa a peça. Ficam fora deste teste de caixas e têm o
        # teste próprio abaixo (nenhum vértice dentro do poço), medido triângulo a triângulo.
        amb = lambda nm: nm.startswith('ENT:') or nm.startswith('AMB:') or nm.startswith('USO:')
        Px, Pz = G['poco']['x'], G['poco']['z']
        for nm, P in ms:
            if not amb(nm): continue
            dentro = (P[:, 0] > Px[0] + PEN) & (P[:, 0] < Px[1] - PEN) & (P[:, 2] > Pz[0] + PEN) & (P[:, 2] < Pz[1] - PEN) & (P[:, 1] > G['fundo_poco'] - 0.3) & (P[:, 1] < G['teto_poco'])
            if dentro.any(): amb_poco.append((pid, t, nm, int(dentro.sum())))
        idx_m = [i for i, nm in enumerate(nomes) if mov(nm)]
        idx_s = [i for i, nm in enumerate(nomes) if not mov(nm) and not nm.startswith('cabo') and not amb(nm)]
        for i in idx_m:
            o = np.minimum(B[i, 3:], B[idx_s, 3:]) - np.maximum(B[i, :3], B[idx_s, :3])
            for j in np.nonzero((o > PEN).all(1))[0]: colis.append((pid, t, nomes[i], nomes[idx_s[j]], round(float(o[j].min()) * 1000, 1)))
            if nomes[i].startswith('CAB:'):
                outros = [k for k in idx_m if nomes[k].startswith('CP:')]
                o = np.minimum(B[i, 3:], B[outros, 3:]) - np.maximum(B[i, :3], B[outros, :3])
                for j in np.nonzero((o > PEN).all(1))[0]: colis.append((pid, t, nomes[i], nomes[outros[j]], round(float(o[j].min()) * 1000, 1)))
            b = B[i]
            if b[0] < P0['x'][0] - 1e-4 or b[3] > P0['x'][1] + 1e-4 or b[2] < P0['z'][0] - 1e-4 or b[5] > P0['z'][1] + 1e-4: fora.append((pid, t, nomes[i]))
        idx_c = [i for i, nm in enumerate(nomes) if nm.startswith('cabo_lado')]
        idx_f = [i for i, nm in enumerate(nomes) if not mov(nm) and not nm.startswith('cabo') and not nm.startswith('polia_') and not amb(nm)]
        for i in idx_c:
            o = np.minimum(B[i, 3:], B[idx_f, 3:]) - np.maximum(B[i, :3], B[idx_f, :3])
            for j in np.nonzero((o > PEN).all(1))[0]: colis.append((pid, t, nomes[i], nomes[idx_f[j]], round(float(o[j].min()) * 1000, 1)))
        cab_rel.append(dict(plano=pid, t=t, x_esperado=round(x, 5)))

    mx = lambda k: max(e[k]) if e[k] else float('nan')
    n = len(cab_rel)
    item(2, f'instantes medidos nos planos do prédio com viagem ({len(planos)} planos)', n > 0 and not sem, f'{n} instantes' + (f'; sem cabine/contrapeso exportados: {sem[:4]}' if sem else ''))
    item(2, 'cabine segue o perfil físico (plataforma medida × x(t) do modelo)', mx('cabine') < TOL_POS, f'erro máx {mx("cabine") * 1000:.3f} mm em {n} instantes', '< 1 mm')
    item(2, 'contrapeso = y_alça₀ − x (cabo inextensível 1:1)', mx('contrapeso') < TOL_POS, f'erro máx {mx("contrapeso") * 1000:.3f} mm', '< 1 mm')
    item(2, 'cabos presos nas alças (cabine e contrapeso)', max(mx('ponta_cab'), mx('ponta_cp')) < TOL_POS,
         f'erro máx {max(mx("ponta_cab"), mx("ponta_cp")) * 1000:.3f} mm em {len(e["ponta_cab"]) + len(e["ponta_cp"])} pernas', '< 1 mm')
    item(2, 'cabos chegam ao centro das polias (tangência vertical)', max(mx('topo_cab'), mx('topo_cp')) < TOL_POS,
         f'erro máx {max(mx("topo_cab"), mx("topo_cp")) * 1000:.3f} mm', '< 1 mm')
    dL = (max(Ls) - min(Ls)) if Ls else float('nan')
    item(2, 'comprimento das pernas verticais constante (soma medida)', dL < TOL_POS, f'variação {dL * 1000:.3f} mm em {len(Ls)} instantes', '< 1 mm')
    item(2, 'polia motriz gira sem escorregar (θ medido × −x/r)', mx('ang_m') < TOL_ANG, f'erro máx {math.degrees(mx("ang_m")):.4f}° em {len(e["ang_m"])} instantes', '< 0,01°')
    item(2, 'polia de desvio gira sem escorregar (θ medido × −x/r)', mx('ang_d') < TOL_ANG, f'erro máx {math.degrees(mx("ang_d")):.4f}° em {len(e["ang_d"])} instantes', '< 0,01°')
    item(2, 'sem interpenetração: peças móveis × estrutura, cabine × contrapeso, cabos × lajes (caixas envolventes, > 1 mm)', not colis,
         f'{len(colis)} pares', 0, '; '.join(f'{c[0]} t={c[1]} {c[2]} × {c[3]} ({c[4]} mm)' for c in colis[:4]))
    item(2, 'cabine e contrapeso dentro do poço (planta)', not fora, f'{len(fora)} peças fora', 0, str(fora[:3]))
    item(2, 'ambientes (entorno, halls, usos) fora do poço: vértices dentro do volume interno do poço', not amb_poco, f'{len(amb_poco)} malhas', 0, str(amb_poco[:3]))
    rel.update(instantes=cab_rel, erros_m={k: mx(k) for k in e}, variacao_comprimento_m=dL, colisoes=colis[:50], fora_do_poco=fora[:50], ambientes_no_poco=amb_poco[:50], sem_exportar=sem)
    os.makedirs(os.path.join(proj, 'saida'), exist_ok=True)
    f = os.path.join(proj, 'saida', f'validacao_fenomeno_{perfil}.json')
    json.dump(rel, open(f + '.tmp', 'w'), ensure_ascii=False, indent=1); os.replace(f + '.tmp', f)
