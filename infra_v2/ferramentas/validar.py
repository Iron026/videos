#!/usr/bin/env python3
"""Validação em camadas (infra v2). Rápida, sem burocracia: cada item mede uma coisa e diz passou/falhou com o número.

Camadas:
  1 OBRIGATÓRIA (todo vídeo): integridade do MP4, contagem/duração, quadros pretos fora das fusões declaradas, quadros
    repetidos (ferramenta herdada do Ep. 02), áudio medido NO AAC (−14 LUFS ±0,5, ≤ −1,5 dBTP, mono, silêncio no fim,
    cliques), sincronia (voz no MP4 × stem; legendas × palavras), master = mesmos quadros sem legendas e mesmo áudio,
    legibilidade/área segura/faixa de legenda (caixas registradas no render), cor de fundo da identidade.
  2 POR FENÔMENO: testes do modelo físico passaram; a animação segue a curva (ângulo medido na geometria exportada).
  3 POR CENA: faces coplanares (ferramenta herdada), interpenetração declarada, cintilação (algoritmo do Ep. 02),
    emendas de bloco do render.
  4 EXPLORATÓRIA (só registra): voz − resto no celular simulado, LRA.
  5 REVISÃO ARTÍSTICA DO USUÁRIO: lista o que só uma pessoa avalia (não é automatizável).
Uso: .venv/bin/python ferramentas/validar.py <projeto> [--perfil previa|final] [--rapido]
"""
import glob, hashlib, json, math, os, subprocess, sys, tempfile
import numpy as np
from PIL import Image

INFRA = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 48000
R = []


def item(camada, nome, ok, valor='', limite='', nota=''):
    R.append(dict(camada=camada, nome=nome, ok=bool(ok) if ok is not None else None, valor=valor, limite=limite, nota=nota))
    print(f"[{camada}] {'OK   ' if ok else ('INFO ' if ok is None else 'FALHA')} {nome}: {valor} {('(limite ' + str(limite) + ')') if limite != '' else ''} {nota}")


def run(cmd, **k): return subprocess.run(cmd, capture_output=True, **k)


def audio(f, canais=1, ini=None, dur=None):
    c = ['ffmpeg', '-v', 'error'] + (['-ss', str(ini)] if ini is not None else []) + (['-t', str(dur)] if dur else []) + ['-i', f, '-map', '0:a', '-ac', str(canais), '-ar', str(SR), '-f', 'f32le', '-']
    a = np.frombuffer(run(c).stdout, np.float32)
    return a.reshape(-1, canais) if canais > 1 else a


def video_cinza(f, W=135, H=240):
    r = run(['ffmpeg', '-v', 'error', '-i', f, '-vf', f'scale={W}:{H}', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'])
    return np.frombuffer(r.stdout, np.uint8).reshape(-1, H, W).astype(np.float32)


def ebur(f, filtro=''):
    t = run(['ffmpeg', '-v', 'info', '-i', f, '-map', '0:a', '-af', (filtro + ',' if filtro else '') + 'ebur128=peak=true', '-f', 'null', '-']).stderr.decode(errors='ignore').split('Summary:')[-1]
    g = lambda k, u: float(t.split(k)[1].split(u)[0])
    return g('I:', 'LUFS'), g('Peak:', 'dBFS'), g('LRA:', 'LU')


def main():
    a = sys.argv[1:]; proj = os.path.join(INFRA, a[0]); perfil = a[a.index('--perfil') + 1] if '--perfil' in a else 'previa'
    rapido = '--rapido' in a
    sb = json.load(open(os.path.join(proj, 'storyboard_resolvido.json'), encoding='utf-8'))
    mont = json.load(open(os.path.join(proj, 'saida', f'montagem_{perfil}.json'), encoding='utf-8'))
    fps, N = sb['fps'], sb['quadros']
    final = os.path.join(proj, 'saida', f"{sb['projeto'].replace('/', '_')}_{perfil}_com_legendas.mp4")
    master = os.path.join(proj, 'saida', f"{sb['projeto'].replace('/', '_')}_{perfil}_master_sem_legendas.mp4")
    pq = os.path.join(proj, 'quadros', perfil)
    W, H = (sb['formato']['previa'] if perfil == 'previa' else [sb['formato']['largura'], sb['formato']['altura']])

    # ================= 1. OBRIGATÓRIA =================
    for nome, f in (('final', final), ('master', master)):
        pr = json.loads(run(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_type,width,height,nb_frames,duration,r_frame_rate', '-of', 'json', f]).stdout)['streams']
        v = [s for s in pr if s['codec_type'] == 'video'][0]; au = [s for s in pr if s['codec_type'] == 'audio'][0]
        item(1, f'{nome}: resolução e fps', v['width'] == W and v['height'] == H and v['r_frame_rate'] == f'{fps}/1', f"{v['width']}×{v['height']} @ {v['r_frame_rate']}", f'{W}×{H} @ {fps}')
        item(1, f'{nome}: quadros = storyboard', int(v['nb_frames']) == N, v['nb_frames'], N)
        item(1, f'{nome}: áudio termina no último quadro', abs(float(au['duration']) - N / fps) <= 1 / fps, f"{float(au['duration']):.3f} s", f'{N / fps:.3f} ± 1 quadro')
        err = run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'null', '-']).stderr.decode().strip()
        item(1, f'{nome}: decodifica inteiro sem erro', not err, 'sem erros' if not err else err[:200])
    g = video_cinza(master)
    fade_ini = {q for p in sb['planos'] if p.get('transicao_entrada') == 'abertura' for q in range(p['q0'], p['q0'] + int(0.5 * fps) + 1)}
    fade_fim = set(range(N - int(0.6 * fps) - 1, N))
    pretos = [q for q in range(len(g)) if g[q].mean() < 8 and q not in fade_ini and q not in fade_fim]
    item(1, 'quadros pretos fora das fusões declaradas', not pretos, len(pretos), 0, f'{pretos[:10]}' if pretos else '')
    rep = run([sys.executable, os.path.join(INFRA, 'ferramentas/herdadas/detectar_quadros_repetidos.py'), master]).stdout.decode()
    n_alt = int(rep.strip().splitlines()[-1].split()[0])
    item(1, 'padrão alternado de quadros repetidos (herdada Ep. 02)', n_alt == 0, n_alt, 0, rep.strip().splitlines()[0])
    # áudio no AAC
    I, TP, LRA = ebur(final)
    item(1, 'loudness integrada no AAC', abs(I + 14) <= 0.5, f'{I} LUFS', '−14 ± 0,5')
    item(1, 'pico verdadeiro no AAC', TP <= -1.5, f'{TP} dBTP', '≤ −1,5')
    Im, _, _ = ebur(final, 'pan=mono|c0=0.5*c0+0.5*c1')
    item(1, 'compatibilidade mono (perda de loudness L+R)', (I - Im) <= 3.5, f'{I - Im:.2f} LU', '≤ 3,5 (estéreo idêntico ≈ 3,0)')
    st = audio(final, 2); d_lr = 20 * math.log10(np.abs(st[:, 0] - st[:, 1]).max() + 1e-12)
    item(1, 'diferença L−R (fonte de cancelamento em mono)', None, f'{d_lr:.1f} dBFS', '', 'música é estéreo; voz e efeito são centrais')
    fim = audio(final, 1, N / fps - 0.5); nf = 20 * math.log10(np.sqrt(np.mean(fim[-int(0.05 * SR):] ** 2)) + 1e-12)
    item(1, 'silêncio no fim (últimos 50 ms)', nf < -50, f'{nf:.1f} dBFS', '< −50')
    m = audio(final, 1); d2 = np.abs(np.diff(m, 2)); rms = np.sqrt(np.convolve(m ** 2, np.ones(480) / 480, 'same'))[1:-1] + 1e-4
    cliques = np.where((d2 > 0.25) & (d2 > 12 * rms))[0]
    item(1, 'cliques (salto de 2ª diferença > 12× RMS local e > 0,25)', len(cliques) == 0, len(cliques), 0, f'{(cliques[:5] / SR).round(3).tolist()}' if len(cliques) else '')
    # sincronia: voz do MP4 × stem de voz (correlação cruzada na região de fala)
    vstem = audio(os.path.join(proj, 'saida', 'stem_voz.flac'), 1)
    seg = slice(int(1 * SR), int(6 * SR)); x = m[seg] - m[seg].mean(); y = vstem[seg] - vstem[seg].mean()
    c = np.fft.irfft(np.fft.rfft(x, 2 * len(x)) * np.conj(np.fft.rfft(y, 2 * len(y)))); lag = int(np.argmax(c)); lag = lag - 2 * len(x) if lag > len(x) else lag
    item(1, 'sincronia voz no MP4 × stem de voz', abs(lag) <= int(0.002 * SR), f'{lag / SR * 1000:.2f} ms', '≤ 2 ms')
    pal = json.load(open(os.path.join(proj, sb['voz']['palavras']), encoding='utf-8')); atraso = sb['voz'].get('atraso_s', 0)
    starts = sorted(w['s'] + atraso for w in pal)
    desv = [min(abs(l['inicio'] - s) for s in starts) for l in mont['legendas']]
    item(1, 'legenda começa na palavra (tempo real)', max(desv) <= 1 / fps, f'máx {max(desv) * 1000:.1f} ms em {len(desv)} legendas', '≤ 1 quadro')
    cob = sum(1 for w in pal if any(l['inicio'] - 1e-3 <= w['s'] + atraso < l['fim'] for l in mont['legendas']))
    item(1, 'toda palavra aparece em alguma legenda', cob == len(pal), f'{cob}/{len(pal)}')
    if all('palavras' in l for l in mont['legendas']):        # estilo em blocos: palavra isolada só como exceção
        iso = sum(1 for l in mont['legendas'] if l['palavras'] == 1); n_l = len(mont['legendas'])
        item(1, 'legendas em blocos curtos, sem excesso de palavras isoladas', iso <= max(1, 0.15 * n_l) and max(len(l['texto']) for l in mont['legendas']) <= 30,
             f'{iso} de {n_l} blocos com 1 palavra · maior bloco {max(len(l["texto"]) for l in mont["legendas"])} caracteres', '≤ 15 % · ≤ 30 car.')
    # master × final: mesmo áudio; master = quadros fonte; final difere só na faixa de legenda
    aa, ab = audio(master, 2), audio(final, 2)
    item(1, 'master e final com o MESMO áudio', aa.shape == ab.shape and np.array_equal(aa, ab), 'idêntico' if np.array_equal(aa, ab) else 'diferente')
    gf = video_cinza(final)
    z0, z1 = int(sb['formato']['zona_legenda'][0] * 240) - 6, int(sb['formato']['zona_legenda'][1] * 240) + 6
    fora = np.concatenate([np.abs(gf - g)[:, :z0], np.abs(gf - g)[:, z1:]], 1).mean()
    dentro = np.abs(gf - g)[:, z0:z1].mean()
    item(1, 'final difere do master só na faixa da legenda', fora < 0.6 and dentro > 3 * fora, f'fora {fora:.2f} · dentro {dentro:.2f}', 'fora < 0,6 (ruído do codificador)')
    # Master = quadros renderizados. PSNR na LUMINÂNCIA (Y, BT.601): a subamostragem de cor 4:2:0 (formato obrigatório de
    # entrega) sozinha limita o PSNR em RGB de imagens com detalhe saturado (medido no EP04 v2: 36,5 dB codificando SEM perda).
    # Índice provado à parte: o quadro q do master casa melhor com o renderizado q do que com q−1 e q+1 (em quadros com movimento).
    amostras = [0, N // 4, N // 2, 3 * N // 4, N - 1]
    psnr = lambda X, Y_: 99 if ((X - Y_) ** 2).mean() == 0 else 10 * math.log10(255 ** 2 / ((X - Y_) ** 2).mean())
    luma = lambda X: X @ np.array([0.299, 0.587, 0.114], np.float32)
    quadro = lambda q: np.asarray(Image.open(glob.glob(os.path.join(pq, '*', f'q{q:05d}.png'))[0]).convert('RGB'), np.float32)
    ps, prgb, indice_ruim = [], [], []
    for q in amostras:
        A = quadro(q)
        B = np.frombuffer(run(['ffmpeg', '-v', 'error', '-i', master, '-vf', f'select=eq(n\\,{q})', '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']).stdout, np.uint8).reshape(H, W, 3).astype(np.float32)
        ps.append(psnr(luma(A), luma(B))); prgb.append(psnr(A, B))
        for v in (q - 1, q + 1):
            if 0 <= v < N:
                V_ = quadro(v)
                if psnr(luma(A), luma(V_)) < 60 and psnr(luma(V_), luma(B)) >= ps[-1]: indice_ruim.append((q, v))
    item(1, 'master = quadros renderizados (PSNR em luminância nas amostras; índice: q casa melhor com q que com q±1)', min(ps) > 35 and not indice_ruim,
         f'mín {min(ps):.1f} dB (Y) · índice {len(amostras) - len({q for q, _ in indice_ruim})}/{len(amostras)}', '> 35 dB (só codificação)',
         f'RGB mín {min(prgb):.1f} dB (inclui a subamostragem de cor 4:2:0)' + (f' · índice suspeito {indice_ruim}' if indice_ruim else ''))
    # caixas (rótulos, gráfico, avisos) dentro da área segura e fora da faixa de legenda; tamanho do texto
    AS, ZL = sb['formato']['area_segura'], sb['formato']['zona_legenda']
    ruins, n_cx = [], 0
    for p in sb['planos']:
        man = json.load(open(os.path.join(pq, p['id'], '_manifesto.json')))
        for q, e in man['quadros'].items():
            for cx in e.get('caixas', []):
                if cx['alfa'] < 0.99: continue
                n_cx += 1
                if cx['x0'] < AS['x'][0] * W - 1 or cx['x1'] > AS['x'][1] * W + 1 or cx['y0'] < AS['y'][0] * H - 1 or cx['y1'] > AS['y'][1] * H + 1 \
                        or (cx['y1'] > ZL[0] * H and cx['y0'] < ZL[1] * H):
                    ruins.append((int(q), cx['texto']))
    item(1, 'textos dentro da área segura e fora da faixa de legenda', not ruins, f'{len(ruins)} de {n_cx} caixas', 0, f'{sorted(set(t for _, t in ruins))} q{ruins[0][0]}…' if ruins else '')
    # textos/setas sobrepostos entre si no mesmo quadro (rótulos que se cruzam com o movimento) — acrescentado na PoC v2
    sobre = []
    for p in sb['planos']:
        man = json.load(open(os.path.join(pq, p['id'], '_manifesto.json')))
        for q, e in man['quadros'].items():
            cs = [c for c in e.get('caixas', []) if c['alfa'] >= 0.3 and not c.get('aviso')]
            for i_ in range(len(cs)):
                for j_ in range(i_ + 1, len(cs)):
                    A_, B_ = cs[i_], cs[j_]
                    if min(A_['x1'], B_['x1']) - max(A_['x0'], B_['x0']) > 0 and min(A_['y1'], B_['y1']) - max(A_['y0'], B_['y0']) > 0:
                        sobre.append((int(q), A_['texto'], B_['texto']))
    item(1, 'textos e setas sem sobreposição entre si (alfa ≥ 0,3)', not sobre, f'{len(sobre)} pares', 0, str(sorted(sobre)[:4]) if sobre else '')
    # cor da identidade no fundo (amostrar longe das bordas: a vinheta escurece as bordas de propósito)
    fundo = sb['identidade']['fundo'].lstrip('#'); alvo = np.array([int(fundo[i:i + 2], 16) for i in (0, 2, 4)])
    erros = []
    for amo in sb['identidade'].get('amostras_fundo', []):
        im = np.asarray(Image.open(glob.glob(os.path.join(pq, '*', f"q{amo['quadro']:05d}.png"))[0]).convert('RGB'))
        px = im[int(amo['y'] * H), int(amo['x'] * W)].astype(int); erros.append(int(np.abs(px - alvo).max()))
    item(1, 'cor de fundo = identidade (#' + fundo + ')', (max(erros) <= 3) if erros else None, f'erro máx {max(erros) if erros else "?"} níveis em {len(erros)} amostras', '≤ 3',
         '' if erros else 'sem amostras declaradas no storyboard (identidade.amostras_fundo)')

    # ================= 2. POR FENÔMENO =================
    # Cada projeto pode trazer <projeto>/validacao.py com fenomeno(ctx) → testes do seu fenômeno; sem ele, os do pêndulo.
    geo = tempfile.mkdtemp()
    plug = os.path.join(proj, 'validacao.py')
    if os.path.exists(plug):
        import importlib.util
        spec = importlib.util.spec_from_file_location('validacao_projeto', plug); modp = importlib.util.module_from_spec(spec); spec.loader.exec_module(modp)
        modp.fenomeno(dict(item=item, run=run, sb=sb, proj=proj, INFRA=INFRA, perfil=perfil, fps=fps, geo=geo))
    else:
        fenomeno_pendulo(item, run, sb, proj, perfil, fps, geo)
    camada3(item, run, sb, proj, perfil, fps, geo, rapido, pq, g, W, H)
    camada45(item, sb, proj, LRA, R)
    concluir(sb, proj, perfil, R)


def fenomeno_pendulo(item, run, sb, proj, perfil, fps, geo):
    tc = json.load(open(os.path.join(proj, 'ciencia', 'testes_curvas.json'), encoding='utf-8'))
    item(2, f"modelo físico: {tc['total']} testes numéricos", tc['passou'], 'todos passaram' if tc['passou'] else tc['falhas'])
    cur = json.load(open(os.path.join(proj, sb['ciencia']), encoding='utf-8'))
    inst = [p['q0'] / fps + 0.37 + k * 0.91 for p in sb['planos'] if p['cena'] in ('dois_pendulos', 'comprimentos') for k in range(4)]
    inst = [t for t in inst if any(p['q0'] / fps <= t < p['q1'] / fps for p in sb['planos'] if p['cena'] in ('dois_pendulos', 'comprimentos'))]
    out = run(['node', os.path.join(INFRA, 'ferramentas/captura.mjs'), 'geometria', f"projeto=/{sb['projeto']}/&perfil={perfil}", geo, ','.join(f'{t:.4f}' for t in inst)], cwd=INFRA).stdout.decode()
    errs = []
    for t in inst:
        d = os.path.join(geo, f't{t:.2f}'); cj = json.load(open(os.path.join(d, 'cena.json')))
        p = [p for p in sb['planos'] if p['q0'] / fps <= t < p['q1'] / fps][0]
        mapa = {'grande': ('grande', 0), 'pequeno': ('pequeno', 0), 'longo': ('longo10', 1), 'curto': ('curto10', 1)}
        for m in cj['materiais']:
            if not m['nome'].endswith('.peso'): continue
            nome = m['nome'].split('.')[0]; cnome, local = mapa[nome]
            pv = [x for x in cj['materiais'] if x['nome'] == nome + '.pino'][0]
            P = np.fromfile(os.path.join(d, m['arquivo']), np.float32).reshape(-1, 12)[:, :3].mean(0)
            Q = np.fromfile(os.path.join(d, pv['arquivo']), np.float32).reshape(-1, 12)[:, :3].mean(0)
            ang = math.atan2(P[0] - Q[0], -(P[1] - Q[1]))
            tt = (t - p['q0'] / fps) if local else t
            th = np.interp(tt * fps, np.arange(len(cur['curvas'][cnome]['theta_rad'])), cur['curvas'][cnome]['theta_rad'])
            errs.append(abs(math.degrees(ang - th)))
    item(2, 'animação segue a simulação (ângulo medido na geometria × curva)', errs and max(errs) < 0.05, f'erro máx {max(errs):.4f}° em {len(errs)} medidas', '< 0,05°')
    # interpenetração: pesos do P1 nunca se tocam (curvas + posições dos pivôs do cenas.js)
    xa, xb, R_ = -0.26, 0.24, 0.06; Lg = cur['curvas']['grande']['L_m']
    dmin = min(math.hypot((xb + Lg * math.sin(b)) - (xa + Lg * math.sin(a_)), Lg * (math.cos(a_) - math.cos(b)))
               for a_, b in zip(cur['curvas']['grande']['theta_rad'], cur['curvas']['pequeno']['theta_rad']))
    item(2, 'P1: pesos não se interpenetram (distância mínima entre centros)', dmin > 2 * R_ + 0.01, f'{dmin * 100:.1f} cm', f'> {(2 * R_ + 0.01) * 100:.0f} cm')



def camada3(item, run, sb, proj, perfil, fps, geo, rapido, pq, g, W, H):
    # ================= 3. POR CENA =================
    tot = 0; cop_txt = []
    insts = [(p['q0'] + p['q1']) / 2 / fps for p in sb['planos']]
    run(['node', os.path.join(INFRA, 'ferramentas/captura.mjs'), 'geometria', f"projeto=/{sb['projeto']}/&perfil={perfil}", geo, ','.join(f'{t:.4f}' for t in insts)], cwd=INFRA)
    # 'coplanares' no storyboard: 'mesma_orientacao' e/ou 'triangulos' (ex.: "mesma_orientacao+triangulos"); padrão = critério do Ep. 02
    modo = sb.get('validacao', {}).get('coplanares', '')
    extra = (['--mesma-orientacao'] if 'mesma_orientacao' in modo else []) + (['--triangulos'] if 'triangulos' in modo else [])
    n_caixa = 0
    for t, p in zip(insts, sb['planos']):
        o = run([sys.executable, os.path.join(INFRA, 'ferramentas/herdadas/varrer_faces_coplanares.py'), os.path.join(geo, f't{t:.2f}')] + extra).stdout.decode().strip().splitlines()
        k = int(o[-1].split()[0]); tot += k
        if '--triangulos' in extra: n_caixa += int(o[-2].split('triângulo: ')[1].split()[0])
        if k: cop_txt.append(f"{p['id']}: {o[0].strip()}")
    # proximidade da câmera (acrescentado na PoC v2): início, meio e fim de cada plano
    import visuais
    lim_prox = sb.get('validacao', {}).get('proximidade_min_m', 0.5)
    inst_px = sorted({round(x, 2) for p in sb['planos'] for x in (p['q0'] / fps + 0.05, (p['q0'] + p['q1']) / 2 / fps, (p['q1'] - 1) / fps - 0.05)} - {round(t, 2) for t in insts})
    run(['node', os.path.join(INFRA, 'ferramentas/captura.mjs'), 'geometria', f"projeto=/{sb['projeto']}/&perfil={perfil}", geo, ','.join(f'{t:.4f}' for t in inst_px)], cwd=INFRA)
    prox = []
    for t in sorted(set(inst_px) | {round(t, 2) for t in insts}):
        d_, nome = visuais.proximidade(os.path.join(geo, f't{t:.2f}'))
        pid = [p['id'] for p in sb['planos'] if p['q0'] / fps <= t + 1e-6 < p['q1'] / fps][0]
        prox.append((d_, pid, t, nome))
    pior = min(prox)
    porp = {}
    for d_, pid, t, nome in prox: porp[pid] = min(porp.get(pid, (9e9,)), (d_, nome))
    item(3, 'nada perto demais da câmera (menor distância câmera × geometria visível)', pior[0] >= lim_prox,
         f'mín {pior[0]:.2f} m ({pior[1]} t={pior[2]:.2f} {pior[3]})', f'≥ {lim_prox} m', ' · '.join(f'{k}: {v[0]:.2f} m {v[1]}' for k, v in sorted(porp.items())))
    rot = ' — ' + ', '.join(x for x, f in (('mesma orientação', '--mesma-orientacao'), ('área real por triângulo', '--triangulos')) if f in extra) if extra else ''
    nota = '; '.join(cop_txt[:3]) + (f" (pela caixa da união, critério anterior: {n_caixa} candidatos; nenhum com área comum real)" if '--triangulos' in extra and tot == 0 else (f" (candidatos pela caixa da união: {n_caixa})" if '--triangulos' in extra else ''))
    item(3, 'faces coplanares entre peças (herdada Ep. 02, geometria exportada do motor)' + rot, tot == 0, f'{tot} pares', 0, nota)
    if not rapido:
        # Triagem de cintilação (algoritmo do Ep. 02). Limitação medida neste PoC: traços FINOS que andam mais que a própria
        # largura por quadro (haste de 5 mm, linhas-guia e texto que acompanham o objeto, dígitos que mudam) também "vão e
        # voltam" em 3 quadros. Por isso o item não reprova sozinho: gera uma folha com os blocos marcados para conferência;
        # a causa-raiz do z-fighting (faces coplanares) é reprovada acima, pela geometria exportada.
        from PIL import ImageDraw
        piores, folha = [], []
        for p in sb['planos']:
            fs = [os.path.join(pq, p['id'], f'q{q:05d}.png') for q in range(p['q0'], p['q1'])]
            L = lambda f: np.asarray(Image.open(f).convert('L').resize((540, 960)), np.float32)
            a_, b_ = L(fs[0]), L(fs[1]); melhor = (0, None, None); nq = 0
            for k in range(1, len(fs) - 1):
                c_ = L(fs[k + 1]); d1, d2 = b_ - a_, c_ - b_
                alt = (np.abs(d1) > 30) & (np.abs(d2) > 30) & (np.sign(d1) != np.sign(d2))
                bl = alt[:960, :528].reshape(60, 16, 33, 16).mean((1, 3)) >= 0.25
                nq += bool(bl.sum())
                if bl.sum() > melhor[0]: melhor = (int(bl.sum()), k, bl)
                a_, b_ = b_, c_
            piores.append((p['id'], melhor[0], nq))
            if melhor[1] is not None:
                im = Image.open(fs[melhor[1]]).convert('RGB').resize((540, 960)); dr = ImageDraw.Draw(im)
                for by, bx in zip(*np.nonzero(melhor[2])): dr.rectangle([bx * 16, by * 16, bx * 16 + 15, by * 16 + 15], outline=(255, 0, 0), width=2)
                dr.text((10, 10), f"{p['id']} q{p['q0'] + melhor[1]}", fill=(255, 255, 255)); folha.append(im)
        fcin = os.path.join(proj, 'saida', f'cintilacao_{perfil}.png')
        if folha:
            F = Image.new('RGB', (540 * len(folha), 960))
            for i, im in enumerate(folha): F.paste(im, (540 * i, 0))
            F.resize((270 * len(folha), 480)).save(fcin)
        item(3, 'cintilação — triagem (algoritmo do Ep. 02; confirmar na folha)', None,
             ' · '.join(f'{i}: pior {b} blocos, {n} quadros' for i, b, n in piores), '', f'folha: {os.path.relpath(fcin, INFRA)}' if folha else 'nenhum bloco')
        # velocidade em tela (estroboscopia/judder) — acrescentado na PoC v2: bordas de alto contraste andando > 3 % da largura
        # por quadro em ≥ 3 blocos, persistentes (o mesmo bloco > 2,4 % num quadro vizinho). Calibração: acusa o P2 da v1, que o
        # usuário viu "piscar"; nenhum outro plano da v1.
        import visuais
        vel_txt, vel_ruins, vel_ant = [], 0, 0
        for p in sb['planos']:
            fs_v = [os.path.join(pq, p['id'], f'q{q:05d}.png') for q in range(p['q0'], p['q1'])]
            r = visuais.resumo_velocidade(visuais.velocidade_tela(fs_v))
            ra = visuais.resumo_velocidade(visuais.velocidade_tela(fs_v, modo='anterior'))     # detector anterior, só para comparação
            vel_ruins += len(r['quadros_rapidos']); vel_ant += len(ra['quadros_rapidos'])
            vel_txt.append(f"{p['id']}: p95 {r['p95'] * 100:.1f} %, máx {r['max'] * 100:.1f} %, {len(r['quadros_rapidos'])} q (anterior {len(ra['quadros_rapidos'])} q)")
        item(3, 'velocidade em tela sem estroboscopia (blocos de alto contraste ≤ 3 % da largura por quadro)', vel_ruins == 0, f'{vel_ruins} quadros rápidos', 0,
             ' · '.join(vel_txt) + f' · detector anterior (só comparação, sem veredito): {vel_ant} q')
        # emendas de bloco: a diferença entre o último quadro de um bloco e o primeiro do seguinte não destoa das vizinhas
        bloco = json.load(open(os.path.join(INFRA, 'config/perfis.json')))['verificacao']['bloco']; sus = []
        for p in sb['planos']:
            for b0 in range(p['q0'] + bloco, p['q1'], bloco):
                # vizinhas: até 3 de cada lado; perto do fim do vídeo só as que existem (bloco curto final)
                dd = [np.abs(g[q] - g[q - 1]).mean() for q in range(b0 - 3, min(b0 + 4, len(g)))]
                viz = np.median(dd[:3] + dd[4:])
                if dd[3] > 3 * viz + 0.5: sus.append((p['id'], b0, round(dd[3], 2), round(viz, 2)))
        item(3, 'emendas entre blocos de render (diferença na emenda × vizinhas)', not sus, f'{len(sus)} suspeitas', 0, str(sus[:4]))



def camada45(item, sb, proj, LRA, R):
    # ================= 4. EXPLORATÓRIA =================
    from scipy.signal import butter, sosfiltfilt
    sos = butter(4, [350, 7000], 'bandpass', fs=SR, output='sos')
    sv = sosfiltfilt(sos, audio(os.path.join(proj, 'saida', 'stem_voz.flac'), 1))
    so = sosfiltfilt(sos, audio(os.path.join(proj, 'saida', 'stem_musica.flac'), 1) + audio(os.path.join(proj, 'saida', 'stem_efeitos.flac'), 1))
    jan = int(0.4 * SR); dif = []
    for k in range(0, len(sv) - jan, jan // 2):
        ev = np.sqrt(np.mean(sv[k:k + jan] ** 2)); eo = np.sqrt(np.mean(so[k:k + jan] ** 2)) + 1e-9
        if ev > 10 ** (-40 / 20): dif.append(20 * math.log10(ev / eo))
    item(4, 'voz − resto no celular simulado (mono 350 Hz–7 kHz), janelas com fala', None, f'p5 {np.percentile(dif, 5):.1f} dB · mediana {np.median(dif):.1f} dB', 'Manual: p5 ≥ 10 dB')
    # Manual v2 (A5): a mesma medida palavra a palavra (duração inteira de cada palavra ≥ 80 ms). A janela de 400 ms
    # mistura palavras com pausas; a palavra é o que o ouvinte perde quando um passo ou uma porta cai em cima dela.
    vz = sb.get('voz') or {}
    fp = os.path.join(proj, vz.get('palavras', ''))
    if vz.get('palavras') and os.path.exists(fp):
        pal = json.load(open(fp, encoding='utf-8')); at = vz.get('atraso_s', 0.0)
        pal = pal.get('palavras', pal) if isinstance(pal, dict) else pal
        snr = []
        for w in pal:
            a0, a1 = int((w['s'] + at) * SR), int((w['e'] + at) * SR)
            if a1 - a0 < int(0.08 * SR) or a1 > len(sv): continue
            snr.append((20 * math.log10(np.sqrt(np.mean(sv[a0:a1] ** 2)) / (np.sqrt(np.mean(so[a0:a1] ** 2)) + 1e-9)), w['w'], w['s'] + at))
        if snr:
            v = np.array([x[0] for x in snr]); baixas = sorted([x for x in snr if x[0] < 10])
            item(4, 'voz − resto por palavra (celular simulado)', None, f'mín {v.min():.1f} dB · p5 {np.percentile(v, 5):.1f} dB · mediana {np.median(v):.1f} dB · {len(baixas)} de {len(v)} palavras < 10 dB',
                 'Manual v2: nenhuma palavra < 10 dB', ' '.join(f"«{p}» {t:.2f} s {d:.1f} dB" for d, p, t in baixas[:8]))
    item(4, 'LRA', None, f'{LRA} LU')

    # ================= 5. REVISÃO DO USUÁRIO =================
    # Manual v2 (A9): o checklist é do episódio, declarado no storyboard. Não há lista padrão herdada:
    # até a v9 uma lista vazia caía nos itens da PoC (Kokoro, porca, vista explodida), que não valiam para o EP04.
    lista = sb.get('revisao_usuario') or []
    item(2, 'checklist de revisão humana específico do episódio (storyboard.revisao_usuario)', len(lista) > 0,
         f'{len(lista)} itens' if lista else 'ausente ou vazio', '≥ 1 item declarado', 'a revisão humana continua obrigatória e não é substituída pelos testes')
    for x in lista:
        item(5, x, None, 'pendente — avaliação humana')


def concluir(sb, proj, perfil, R):
    obrig = [r for r in R if r['camada'] in (1, 2, 3) and r['ok'] is not None]
    res = dict(projeto=sb['projeto'], perfil=perfil, passou=all(r['ok'] for r in obrig), obrigatorios=len(obrig),
               falhas=[r['nome'] for r in obrig if not r['ok']], itens=R)
    json.dump(res, open(os.path.join(proj, 'saida', f'validacao_{perfil}.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f"\n{'PASSOU' if res['passou'] else 'FALHOU'}: {len(obrig) - len(res['falhas'])}/{len(obrig)} verificações automáticas")


if __name__ == '__main__':
    main()
