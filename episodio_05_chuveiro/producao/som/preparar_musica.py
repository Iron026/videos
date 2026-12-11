#!/usr/bin/env python3
"""EP05 v7 — prepara a trilha a partir de UMA gravação CC0: Freesound 810857 "Piano Ambience chord progression 82bpm"
(CVLTIV8R, CC0 1.0; piano ambiente, sem voz, sem bateria). A faixa (99,3 s) é estendida até a duração pedida com UMA emenda
em cruz no MEIO (equal-power, 2,0 s), voltando ~45 s na própria gravação: o começo e o FINAL originais ficam intactos (a
resolução da progressão cai no fim do episódio, no banho tranquilo). O ponto da emenda é escolhido pela semelhança
espectral (envelopes de 24 bandas em janelas de 2 s) e alinhado à grade de compasso (82 bpm, 4/4 = 2,927 s) — mesmo
método do EP04 (producao/som/preparar_musica.py, validado). Nada é sintetizado: só cortes e emendas da gravação.
Uso: python3 preparar_musica.py [inicio_no_episodio_s=2.9] [duracao_episodio_s=146.933]  → som/musica_810857_v7.flac (fora do git) + musica_810857_v7.json (git)"""
import hashlib, json, os, subprocess, sys
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(AQUI, 'biblioteca', '810857.mp3')
SR, XF = 48000, 2.0
INI_EP = float(sys.argv[1]) if len(sys.argv) > 1 else 2.9          # a trilha entra depois do susto do prólogo
DUR_EP = float(sys.argv[2]) if len(sys.argv) > 2 else 146.933
ALVO_S = DUR_EP - INI_EP
COMP = 4 * 60 / 82

def dec(f):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).reshape(-1, 2).astype(np.float64)
def assinatura(x, t, dur=2.0):
    seg = x[int(t * SR):int((t + dur) * SR)].mean(1); F = np.abs(np.fft.rfft(seg * np.hanning(len(seg))))
    bordas = np.geomspace(60, 12000, 25); fr = np.fft.rfftfreq(len(seg), 1 / SR)
    return np.log(np.array([F[(fr >= a) & (fr < b)].mean() for a, b in zip(bordas[:-1], bordas[1:])]) + 1e-9)

x = dec(SRC); D = len(x) / SR; volta = ALVO_S - D            # quanto voltar na gravação
env = np.convolve((x.mean(1) ** 2), np.ones(480) / 480, 'same')[: int(6 * SR)]
fase = (np.argmax(np.diff(env[::480])) * 480 / SR) % COMP
grade = lambda a, b: [fase + k * COMP for k in range(400) if a <= fase + k * COMP <= b]
melhor = None
for ts in grade(volta + 8, D - 20):                       # saída (no meio/fim da gravação) …
    A = assinatura(x, ts)
    for tr in grade(ts - volta - 3 * COMP, ts - volta + 3 * COMP):   # … e retorno ~volta s antes (mesma posição de compasso)
        if tr < 4: continue
        d = float(np.mean((A - assinatura(x, tr)) ** 2))
        if melhor is None or d < melhor[0]: melhor = (d, ts, tr)
dist, t_sai, t_volta = melhor
n_xf = int(XF * SR); k = np.linspace(0, np.pi / 2, n_xf)[:, None]
a = x[: int((t_sai + XF) * SR)]; b = x[int(t_volta * SR):]
out = np.concatenate([a[:-n_xf], a[-n_xf:] * np.cos(k) + b[:n_xf] * np.sin(k), b[n_xf:]])
emenda = round(len(a) / SR - XF, 3)
# ajuste fino da duração: corta o excesso no COMEÇO (a resolução do fim fica intacta)
exc = len(out) / SR - ALVO_S; ini = max(0.0, exc); out = out[int(ini * SR):]
n_in = int(1.8 * SR); out[:n_in] *= np.sin(np.linspace(0, np.pi / 2, n_in))[:, None]      # entrada suave (cosseno), 1,8 s
out = np.concatenate([np.zeros((int(round(INI_EP * SR)), 2)), out])                           # posicionada no tempo do episódio
dst = os.path.join(AQUI, 'musica_810857_v7.flac')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'flac', '-sample_fmt', 's32', dst], input=out.astype(np.float32).tobytes(), check=True)
reg = dict(fonte='Freesound 810857 (CC0 1.0) — "Piano Ambience chord progression 82bpm (sharps keys not quantized, …)", CVLTIV8R',
           url='https://freesound.org/people/CVLTIV8R/sounds/810857/', sha256_fonte=hashlib.sha256(open(SRC, 'rb').read()).hexdigest(), duracao_fonte_s=round(D, 3),
           grade_compasso_s=round(COMP, 4), fase_s=round(fase, 3), saida_s=round(t_sai, 3), retorno_s=round(t_volta, 3), distancia_espectral=round(dist, 4),
           emenda_cruzada_s=XF, emenda_no_episodio_s=round(emenda - ini + INI_EP, 3), inicio_no_episodio_s=INI_EP, entrada_cosseno_s=1.8, corte_inicio_s=round(ini, 3), duracao_saida_s=round(len(out) / SR, 3),
           pico_saida=round(float(np.abs(out).max()), 4), sha256_saida=hashlib.sha256(open(dst, 'rb').read()).hexdigest(),
           nota='só cortes e uma emenda da gravação CC0 (nada sintetizado); o .flac é regenerado por este script')
json.dump(reg, open(os.path.join(AQUI, 'musica_810857_v7.json'), 'w'), ensure_ascii=False, indent=1)
print(json.dumps(reg, ensure_ascii=False, indent=1))
