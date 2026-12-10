#!/usr/bin/env python3
"""Montagem: quadros PNG + stems de áudio → MP4 com legendas e master SEM legendas (mesmos quadros, mesmo áudio).

Som (regras do Manual, Parte A5, e do Ep. 02/03):
  · stems em float32 48 kHz (voz, música, efeitos), cada um com origem e função registradas em som/mix.json;
  · soma dos stems = mixagem (nulo provado e registrado);
  · música: abaixamento SÓ na banda da voz (250 Hz–4 kHz) durante a fala, retorno de 0,5 s; nível calibrado depois;
  · efeito: nível pela regra de perspectiva (voz − 18 LU a 2,4 m, menos 20·log10(d/2,4 m)), com teto relativo à fala ativa;
  · loudness: −14 LUFS e pico verdadeiro ≤ −1,5 dBTP MEDIDOS NO AAC DENTRO DO MP4 (laço de correção, até 4 passos);
  · a trilha termina no último quadro (n/30) com fade de 50 ms; toda emenda tem fade (sem cliques).
Legendas: ASS gerado de voz/palavras.json (tempos reais das palavras), queimado com libass; o master sai sem elas.
Uso: .venv/bin/python ferramentas/montar.py <projeto> [--perfil previa|final] [--saida DIR]
"""
import hashlib, json, math, os, subprocess, sys, time
import numpy as np
from scipy.signal import butter, sosfiltfilt

INFRA = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 48000


def dec(f, ini=None, dur=None, canais=1):
    cmd = ['ffmpeg', '-v', 'error'] + (['-ss', str(ini)] if ini is not None else []) + (['-t', str(dur)] if dur else []) + \
          ['-i', f, '-ac', str(canais), '-ar', str(SR), '-f', 'f32le', '-']
    a = np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32).copy()
    return a.reshape(-1, canais) if canais > 1 else a


def rampa(a, ms_in, ms_out, curva='linear'):
    # curva 'cosseno' (opcional, por projeto: mix.json "curva_fade"): rampa de potência constante sen(π/2·x) — entrada e saída
    # sem quina audível, e duas camadas que se cruzam mantêm o nível somado. 'linear' = comportamento anterior.
    n_in, n_out = int(SR * ms_in / 1000), int(SR * ms_out / 1000)
    a = a.copy()
    f = (lambda r: np.sin(0.5 * np.pi * r)) if curva == 'cosseno' else (lambda r: r)
    if n_in: a[:n_in] *= f(np.linspace(0, 1, n_in))[:, None] if a.ndim > 1 else f(np.linspace(0, 1, n_in))
    if n_out: a[-n_out:] *= f(np.linspace(1, 0, n_out))[:, None] if a.ndim > 1 else f(np.linspace(1, 0, n_out))
    return a


def lufs(a):
    """Loudness integrada (BS.1770) via ffmpeg ebur128 sobre float32 estéreo."""
    st = a if a.ndim > 1 else np.stack([a, a], 1)
    r = subprocess.run(['ffmpeg', '-v', 'info', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'ebur128=peak=true', '-f', 'null', '-'],
                       input=st.astype(np.float32).tobytes(), capture_output=True)
    t = r.stderr.decode(errors='ignore').split('Summary:')[-1]
    I = float(t.split('I:')[1].split('LUFS')[0]); tp = float(t.split('Peak:')[1].split('dBFS')[0]) if 'Peak:' in t else None
    return I, tp


def medir_mp4(f):
    r = subprocess.run(['ffmpeg', '-v', 'info', '-i', f, '-map', '0:a', '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True)
    t = r.stderr.decode(errors='ignore').split('Summary:')[-1]
    return float(t.split('I:')[1].split('LUFS')[0]), float(t.split('Peak:')[1].split('dBFS')[0]), float(t.split('LRA:')[1].split('LU')[0])


def ass(palavras, atraso, W, H, zona, fonte, px):
    """Legendas de até 3 palavras / 1,4 s, quebrando na pontuação; cada uma do início da 1ª palavra ao início da próxima."""
    grupos, g = [], []
    for w in palavras:
        g.append(w)
        if len(g) == 3 or w['w'][-1] in '.,:;!?' or (g and w['e'] - g[0]['s'] > 1.4):
            grupos.append(g); g = []
    if g: grupos.append(g)
    ts = lambda s: f"{int(s // 3600)}:{int(s % 3600 // 60):02d}:{s % 60:05.2f}"
    y = int(H * (zona[0] + zona[1]) / 2)
    out = [f"[Script Info]\nScriptType: v4.00+\nPlayResX: {W}\nPlayResY: {H}\nWrapStyle: 2\nScaledBorderAndShadow: yes\n",
           "[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
           f"Style: L,{fonte},{px},&H00ECF4F6,&H00ECF4F6,&H00301B10,&H64000000,0,0,0,0,100,100,0,0,1,{max(2, px // 14)},{max(1, px // 28)},5,60,60,0,1\n",
           "[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text"]
    reg = []
    for k, g in enumerate(grupos):
        s = g[0]['s'] + atraso
        e = (grupos[k + 1][0]['s'] + atraso) if k + 1 < len(grupos) else g[-1]['e'] + atraso + 0.4
        e = min(e, g[-1]['e'] + atraso + 0.6)
        txt = ' '.join(w['w'] for w in g)
        out.append(f"Dialogue: 0,{ts(s)},{ts(e)},L,,0,0,0,,{{\\pos({W // 2},{y})}}{txt}")
        reg.append(dict(inicio=round(s, 3), fim=round(e, 3), texto=txt))
    return '\n'.join(out) + '\n', reg


def ass_blocos(palavras, atraso, W, H, zona, fonte, px, cfg):
    """Legendas em blocos curtos (≤ max_palavras / ≤ max_car, quebra na pontuação, sem palavra isolada quando dá para juntar),
    com acompanhamento palavra a palavra (as palavras ainda não ditas ficam esmaecidas e acendem no seu início real),
    destaque moderado de palavras-chave e substituições de grafia (ex.: números por extenso → algarismos).
    O texto do SRT sai limpo (sem marcação)."""
    mp, mc, mx_s = cfg.get('max_palavras', 4), cfg.get('max_car', 24), cfg.get('max_s', 1.8)
    subs = [(a.lower().split(), b) for a, b in cfg.get('substituicoes', [])]
    chaves = {k.lower() for k in cfg.get('destaques', [])}
    # 1) substituições por sequência de palavras (a palavra resultante herda o início da 1ª e o fim da última)
    ws, i = [], 0
    limpa = lambda t: t.lower().strip('.,:;!?')
    while i < len(palavras):
        for seq, rep in subs:
            if [limpa(w['w']) for w in palavras[i:i + len(seq)]] == seq:
                pont = palavras[i + len(seq) - 1]['w'][-1] if palavras[i + len(seq) - 1]['w'][-1] in '.,:;!?' else ''
                ws.append(dict(w=rep + pont, s=palavras[i]['s'], e=palavras[i + len(seq) - 1]['e'])); i += len(seq); break
        else:
            ws.append(dict(w=palavras[i]['w'], s=palavras[i]['s'], e=palavras[i]['e'])); i += 1
    # 2) blocos
    grupos, g = [], []
    for k, w in enumerate(ws):
        txt = ' '.join(x['w'] for x in g + [w])
        if g and (len(g) >= mp or len(txt) > mc or w['e'] - g[0]['s'] > mx_s):
            grupos.append(g); g = []
        g.append(w)
        if w['w'][-1] in '.,:;!?': grupos.append(g); g = []
    if g: grupos.append(g)
    # 3) palavra isolada: junta ao bloco vizinho da mesma frase quando cabe (≤ max_car + 4)
    k = 0
    while k < len(grupos):
        if len(grupos[k]) == 1 and len(grupos) > 1:
            ant = grupos[k - 1] if k > 0 else None
            if ant and ant[-1]['w'][-1] not in '.!?' and len(' '.join(x['w'] for x in ant + grupos[k])) <= mc + 4:
                ant += grupos.pop(k); continue
            if k + 1 < len(grupos) and grupos[k][0]['w'][-1] not in '.!?' and len(' '.join(x['w'] for x in grupos[k] + grupos[k + 1])) <= mc + 4:
                grupos[k + 1] = grupos[k] + grupos[k + 1]; grupos.pop(k); continue
        k += 1
    ts = lambda s: f"{int(s // 3600)}:{int(s % 3600 // 60):02d}:{s % 60:05.2f}"
    y = int(H * (zona[0] + zona[1]) / 2)
    cor_d = cfg.get('cor_destaque_ass', '&H0044B5F3&'); esm = cfg.get('alfa_futuro_ass', '&H8C&')
    out = [f"[Script Info]\nScriptType: v4.00+\nPlayResX: {W}\nPlayResY: {H}\nWrapStyle: 2\nScaledBorderAndShadow: yes\n",
           "[V4+ Styles]\nFormat: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
           f"Style: L,{fonte},{px},&H00ECF4F6,&H00ECF4F6,&H00301B10,&H64000000,0,0,0,0,100,100,0,0,1,{max(2, px // 14)},{max(1, px // 28)},5,60,60,0,1\n",
           "[Events]\nFormat: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text"]
    reg = []
    for k, g in enumerate(grupos):
        s = g[0]['s'] + atraso
        e = (grupos[k + 1][0]['s'] + atraso) if k + 1 < len(grupos) else g[-1]['e'] + atraso + 0.4
        e = min(e, g[-1]['e'] + atraso + 0.6)
        partes = []
        for w in g:
            ms = max(0, int(round((w['s'] + atraso - s) * 1000)))
            cor = (f"\\c{cor_d}" + (f"\\3c{cfg['destaque_contorno'][0]}\\bord{max(2, px // 14) + cfg['destaque_contorno'][1]}" if cfg.get('destaque_contorno') else '')) if limpa(w['w']) in chaves else ''
            fade = f"\\alpha{esm}\\t({ms},{ms + 90},\\alpha&H00&)" if ms > 0 else ''
            partes.append(f"{{{cor}{fade}}}{w['w']}" if (cor or fade) else w['w'])
        txt = ' '.join(w['w'] for w in g)
        out.append(f"Dialogue: 0,{ts(s)},{ts(e)},L,,0,0,0,,{{\\pos({W // 2},{y})}}{' '.join(partes)}")
        reg.append(dict(inicio=round(s, 3), fim=round(e, 3), texto=txt, palavras=len(g)))
    return '\n'.join(out) + '\n', reg


def main():
    a = sys.argv[1:]; proj = os.path.join(INFRA, a[0])
    perfil = a[a.index('--perfil') + 1] if '--perfil' in a else 'previa'
    sb = json.load(open(os.path.join(proj, 'storyboard_resolvido.json'), encoding='utf-8'))
    mix = json.load(open(os.path.join(proj, 'som/mix.json'), encoding='utf-8'))
    pasta_q = os.path.join(proj, 'quadros', perfil)
    saida = a[a.index('--saida') + 1] if '--saida' in a else os.path.join(proj, 'saida')
    os.makedirs(saida, exist_ok=True)
    fps, N = sb['fps'], sb['quadros']; DUR = N / fps; n = int(round(DUR * SR))
    rel = dict(projeto=sb['projeto'], perfil=perfil, quadros=N, duracao_s=DUR, quando=time.strftime('%Y-%m-%dT%H:%M:%S'))

    # ---------- quadros: todos presentes e conferidos pelo manifesto ----------
    lista = []
    for p in sb['planos']:
        man = json.load(open(os.path.join(pasta_q, p['id'], '_manifesto.json')))
        for q in range(p['q0'], p['q1']):
            e = man['quadros'].get(str(q))
            f = os.path.join(pasta_q, p['id'], f'q{q:05d}.png')
            if not e or hashlib.sha256(open(f, 'rb').read()).hexdigest() != e['sha256']: sys.exit(f'quadro {q} ausente ou não confere — rode render_quadros.py')
            lista.append(f)
    W, H = (sb['formato']['previa'] if perfil == 'previa' else [sb['formato']['largura'], sb['formato']['altura']])

    # ---------- stems ----------
    pal = json.load(open(os.path.join(proj, sb['voz']['palavras']), encoding='utf-8'))
    atraso = sb['voz'].get('atraso_s', 0.0)
    voz = np.zeros(n, np.float32); v = dec(os.path.join(proj, sb['voz']['arquivo']))
    i0 = int(round(atraso * SR)); voz[i0:i0 + len(v)] = v[:n - i0] * 10 ** (mix['voz']['db'] / 20)
    fala = np.zeros(n, bool)                                     # janelas de fala (palavras reais)
    for w in pal: fala[int((w['s'] + atraso) * SR):int((w['e'] + atraso) * SR)] = True

    M = mix.get('musica')
    if not M or not M.get('arquivo'):            # sem música (ex.: PoC): stem de música vazio, registrado como tal
        M = dict(M or {}, arquivo=None, db=None, abaixa_banda_voz_db=0.0, fade_in_ms=0, fade_out_ms=0)
        mus = np.zeros((n, 2), np.float32)
    else:
        mus = dec(os.path.join(proj, M['arquivo']), M['inicio_s'], DUR + 1, canais=2)[:n]
        mus = np.pad(mus, ((0, n - len(mus)), (0, 0))) * 10 ** (M['db'] / 20)
    # abaixamento só na banda da voz, com ataque 80 ms e retorno 0,5 s, guiado pelas janelas de fala (±0,15 s)
    sos = butter(4, [250, 4000], 'bandpass', fs=SR, output='sos')
    banda = sosfiltfilt(sos, mus, axis=0).astype(np.float32); resto = mus - banda
    # segura_pausa_s (opcional): mantém o abaixamento em pausas curtas da fala (respiração entre frases); padrão 0,3 s = antes
    js = int(M.get('segura_pausa_s', 0.3) * SR)
    alvo = np.convolve(fala.astype(np.float32), np.ones(js) / js, 'same') > 0.001
    g = np.ones(n, np.float32); red = 10 ** (-M['abaixa_banda_voz_db'] / 20); cur = 1.0
    a_at, a_ret = math.exp(-1 / (0.08 * SR)), math.exp(-1 / (0.5 * SR))
    for k in range(n):
        t = red if alvo[k] else 1.0; c = a_at if t < cur else a_ret; cur = t + (cur - t) * c; g[k] = cur
    mus = resto + banda * g[:, None]
    mus = rampa(mus, M['fade_in_ms'], M['fade_out_ms'])

    efx = np.zeros(n, np.float32); reg_efx = []
    curva = mix.get('curva_fade', 'linear')
    for e in mix['efeitos']:
        # fade_in_ms / fade_out_ms (opcionais) separam entrada e saída; sem eles vale fade_ms dos dois lados (como antes)
        fi, fo = e.get('fade_in_ms', e['fade_ms']), e.get('fade_out_ms', e['fade_ms'])
        if 'instantes' in e:
            # efeito pontual repetido (passos, batidas): cada ocorrência é um trecho curto de `amostras` (início no arquivo,
            # em rodízio) colocado no instante exato do evento visual (ex.: pouso do pé calculado pela marcha). O grupo inteiro
            # é nivelado UMA vez (mesma perspectiva, teto e margem de mascaramento de um efeito comum): passos do mesmo
            # personagem não variam de nível entre si.
            ts = e['instantes']; x = np.zeros(int(round((ts[-1] - ts[0] + e['dur_s']) * SR)) + 1, np.float32)
            for k, ti in enumerate(ts):
                c = rampa(dec(os.path.join(proj, e['arquivo']), e['amostras'][k % len(e['amostras'])], e['dur_s']), fi, fo, curva)
                j = int(round((ti - ts[0]) * SR)); x[j:j + len(c)] += c[:len(x) - j]
            e = dict(e, instante_s=ts[0], dur_s=len(x) / SR)
        else:
            x = dec(os.path.join(proj, e['arquivo']), e['ini_s'], e['dur_s']); x = rampa(x, fi, fo, curva)
        # perspectiva: voz −18 LU a 2,4 m, menos 20·log10(d/2,4); referência: loudness da fala ativa em ±0,8 s
        t0 = e['instante_s']; j0, j1 = int((t0 - 0.8) * SR), int((t0 + e['dur_s'] + 0.8) * SR)
        Iv, _ = lufs(voz[max(0, j0):j1]); Ix, _ = lufs(x)
        alvo_db = Iv - 18 - 20 * math.log10(e['distancia_m'] / 2.4); alvo_db = min(alvo_db, Iv - e['teto_abaixo_da_voz_lu'])
        ganho = alvo_db - Ix
        # segundo teto (mascaramento): a loudness integrada esconde transientes. Em janelas de 400 ms com fala, na banda
        # do celular (350 Hz–7 kHz), o efeito fica >= margem abaixo da voz (mesma métrica do validador, camada 4).
        k0 = int(round(t0 * SR)); seg_v = voz[k0:k0 + len(x)]; seg_x = x[:len(seg_v)] * 10 ** (ganho / 20)
        sos = butter(4, [350, 7000], 'bandpass', fs=SR, output='sos'); bv, bx = sosfiltfilt(sos, seg_v), sosfiltfilt(sos, seg_x)
        jan = int(0.4 * SR); folgas = []
        for k in range(0, max(1, len(bv) - jan), jan // 4):
            rv = np.sqrt(np.mean(bv[k:k + jan] ** 2)); rx = np.sqrt(np.mean(bx[k:k + jan] ** 2)) + 1e-12
            if rv > 10 ** (-40 / 20): folgas.append(20 * math.log10(rv / rx))
        margem = e.get('margem_mascara_db', 12.0); corte = max(0.0, margem - min(folgas)) if folgas else 0.0
        ganho -= corte; x = x * 10 ** (ganho / 20)
        efx[k0:k0 + len(x)] += x[:n - k0]
        reg_efx.append(dict(id=e['id'], instante_s=t0, fala_ativa_lufs=round(Iv, 2), efeito_lufs_final=round(Ix + ganho, 2),
                            folga_min_mascaramento_antes_db=round(min(folgas), 1) if folgas else None, corte_mascaramento_db=round(corte, 1),
                            alvo_regra_perspectiva=round(Iv - 18 - 20 * math.log10(e['distancia_m'] / 2.4), 2), teto=round(Iv - e['teto_abaixo_da_voz_lu'], 2)))

    st = lambda m: np.stack([m, m], 1)
    stems = dict(voz=st(voz), musica=mus.astype(np.float32), efeitos=st(efx))
    soma = sum(stems.values())
    # trilha termina no último quadro com 50 ms de fade
    fim = rampa(np.ones((n, 1), np.float32), 0, 50); soma = soma * fim
    for k in stems: stems[k] = stems[k] * fim
    nulo = 20 * math.log10(np.abs(soma - sum(stems.values())).max() + 1e-12)

    # ---------- loudness e pico no AAC: laço de correção ----------
    ganho, teto = 0.0, -2.2
    I0, _ = lufs(soma); ganho = -14.0 - I0
    tmp_wav = os.path.join(saida, '_mix_tmp.wav')
    video_mudo = os.path.join(saida, f'_video_{perfil}.mp4')
    lista_txt = os.path.join(saida, '_quadros.txt')
    open(lista_txt, 'w').write(''.join(f"file '{f}'\nduration {1 / fps:.10f}\n" for f in lista))
    crf = '18' if perfil == 'previa' else '17'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-r', str(fps), '-f', 'concat', '-safe', '0', '-i', lista_txt, '-frames:v', str(N),
                    '-c:v', 'libx264', '-preset', 'medium', '-crf', crf, '-pix_fmt', 'yuv420p', '-r', str(fps), '-movflags', '+faststart', video_mudo], check=True)
    hist = []
    for it in range(4):
        x = soma * 10 ** (ganho / 20)
        open(tmp_wav, 'wb').close()
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-',
                        '-af', f'aresample=192000,alimiter=limit={10 ** (teto / 20):.5f}:attack=3:release=60:level=false:asc=true:latency=true,aresample={SR}',
                        '-c:a', 'pcm_f32le', tmp_wav], input=x.astype(np.float32).tobytes(), check=True)
        master = os.path.join(saida, f'{sb["projeto"].replace("/", "_")}_{perfil}_master_sem_legendas.mp4')
        # AAC 256 kb/s (v11 do EP04): com o codificador aac do ffmpeg, 192 kb/s dava SNR de codificação 32,6 dB no episódio
        # e 19,8 dB num transiente (clique do botão); 256 kb/s dá 44,1 dB (pior janela de 1 s 38,1 dB). Medido contra o WAV limitado.
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', video_mudo, '-i', tmp_wav, '-map', '0:v', '-map', '1:a', '-c:v', 'copy',
                        '-c:a', 'aac', '-b:a', '256k', '-ar', str(SR), '-t', f'{DUR:.6f}', '-movflags', '+faststart', master], check=True)
        I, TP, LRA = medir_mp4(master); hist.append(dict(passo=it, ganho_db=round(ganho, 2), teto_limitador_db=teto, aac_lufs=I, aac_dbtp=TP))
        if abs(I + 14) <= 0.3 and TP <= -1.5: break
        ganho += -14 - I
        if TP > -1.5: teto -= (TP + 1.5) + 0.2

    # ---------- legendas (queimadas) a partir dos mesmos quadros/áudio ----------
    px = int(76 * W / 1080)
    if sb.get('legendas', {}).get('estilo') == 'blocos_acompanhados':
        txt, reg_leg = ass_blocos(pal, atraso, W, H, sb['formato']['zona_legenda'], 'Montserrat Thin ExtraBold', px, sb['legendas'])
    else:
        txt, reg_leg = ass(pal, atraso, W, H, sb['formato']['zona_legenda'], 'Montserrat Thin ExtraBold', px)
    fa = os.path.join(saida, f'legendas_{perfil}.ass'); open(fa, 'w', encoding='utf-8').write(txt)
    final = os.path.join(saida, f'{sb["projeto"].replace("/", "_")}_{perfil}_com_legendas.mp4')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', master, '-vf', f"ass={fa}:fontsdir={os.path.join(INFRA, 'fontes')}",
                    '-c:v', 'libx264', '-preset', 'medium', '-crf', crf, '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-movflags', '+faststart', final], check=True)
    # SRT para as plataformas
    srt = ''.join(f"{k + 1}\n{time.strftime('%H:%M:%S', time.gmtime(r['inicio']))},{int(r['inicio'] % 1 * 1000):03d} --> "
                  f"{time.strftime('%H:%M:%S', time.gmtime(r['fim']))},{int(r['fim'] % 1 * 1000):03d}\n{r['texto']}\n\n" for k, r in enumerate(reg_leg))
    open(os.path.join(saida, f'legendas_{perfil}.srt'), 'w', encoding='utf-8').write(srt)
    # stems preservados (FLAC 24 bits) — saída reconstruível, fica fora do git por padrão
    for k, s in stems.items():
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'flac', '-sample_fmt', 's32',
                        os.path.join(saida, f'stem_{k}.flac')], input=(s * 10 ** (ganho / 20)).astype(np.float32).tobytes(), check=True)
    os.remove(tmp_wav); os.remove(lista_txt)
    shaf = lambda f: hashlib.sha256(open(f, 'rb').read()).hexdigest()
    rel.update(nulo_soma_stems_dbfs=round(nulo, 1), loudness=hist, efeitos=reg_efx, legendas=reg_leg,
               arquivos={os.path.basename(f): shaf(f) for f in (master, final, fa)}, mix=mix)
    json.dump(rel, open(os.path.join(saida, f'montagem_{perfil}.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(json.dumps(dict(nulo=rel['nulo_soma_stems_dbfs'], loudness=hist, efeitos=reg_efx, master=master, final=final), ensure_ascii=False, indent=1))


if __name__ == '__main__':
    main()
