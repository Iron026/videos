"""Prepara a trilha do episódio completo a partir da MESMA música CC0 da PoC V2 (Freesound 664150, 53,4 s).
O episódio tem 118,1 s: a faixa é estendida por laço com emendas em cruz (equal-power, 2,0 s), em pontos escolhidos
automaticamente pela semelhança espectral (envelopes de 24 bandas em janelas de 2 s) e alinhados à grade de compasso
(90 bpm, compasso 4/4 = 2,667 s) — a emenda cai na mesma posição do compasso dos dois lados.
CC0 1.0 permite modificar e usar comercialmente sem atribuição. Nada é sintetizado: só cortes e emendas da gravação.

Uso: infra_v2/.venv/bin/python producao/som/preparar_musica.py
Saída: producao/som/musica_664150_laco.flac (fora do git: derivada do arquivo da biblioteca) + musica_664150_laco.json (git).
"""
import hashlib, json, os, subprocess
import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.normpath(os.path.join(AQUI, '../../som/biblioteca/664150.mp3'))
SR, ALVO_S, XF = 48000, 125.0, 2.0
COMP = 4 * 60 / 90


def dec(f):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).reshape(-1, 2).astype(np.float64)


def assinatura(x, t, dur=2.0):
    seg = x[int(t * SR):int((t + dur) * SR)].mean(1)
    F = np.abs(np.fft.rfft(seg * np.hanning(len(seg))))
    bordas = np.geomspace(60, 12000, 25); fr = np.fft.rfftfreq(len(seg), 1 / SR)
    e = np.array([F[(fr >= a) & (fr < b)].mean() for a, b in zip(bordas[:-1], bordas[1:])])
    return np.log(e + 1e-9)


x = dec(SRC); D = len(x) / SR
# fase da grade de compasso: ataque mais forte nos primeiros 6 s (envelope de energia em 10 ms)
env = np.convolve((x.mean(1) ** 2), np.ones(480) / 480, 'same')[: int(6 * SR)]
fase = (np.argmax(np.diff(env[::480])) * 480 / SR) % COMP
grade = lambda a, b: [fase + k * COMP for k in range(200) if a <= fase + k * COMP <= b]
# saída do laço (fim) em [D−14, D−4] e retorno (começo) em [4, 16]: a mais parecida
melhor = None
for ts in grade(D - 14, D - 4 - XF):
    A = assinatura(x, ts)
    for tr in grade(4, 16):
        d = float(np.mean((A - assinatura(x, tr)) ** 2))
        if melhor is None or d < melhor[0]: melhor = (d, ts, tr)
dist, t_sai, t_volta = melhor
# monta: [0, t_sai+XF] + ([t_volta, t_sai+XF] em laço) com emenda em cruz equal-power de XF segundos
n_xf = int(XF * SR); k = np.linspace(0, np.pi / 2, n_xf)[:, None]
out = x[: int((t_sai + XF) * SR)].copy(); emendas = []
while len(out) / SR < ALVO_S:
    cauda = out[-n_xf:] * np.cos(k); cabeca = x[int(t_volta * SR): int(t_volta * SR) + n_xf] * np.sin(k)
    emendas.append(round(len(out) / SR - XF, 3))
    out = np.concatenate([out[:-n_xf], cauda + cabeca, x[int(t_volta * SR) + n_xf: int((t_sai + XF) * SR)]])
out = out[: int(ALVO_S * SR)]
pico = float(np.abs(out).max())
dst = os.path.join(AQUI, 'musica_664150_laco.flac')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'flac', '-sample_fmt', 's32', dst],
               input=out.astype(np.float32).tobytes(), check=True)
reg = dict(fonte='Freesound 664150 (CC0 1.0) — Ambient Cinematic Texture [90bpm] [F Sharp Minor], deadrobotmusic',
           sha256_fonte=hashlib.sha256(open(SRC, 'rb').read()).hexdigest(), duracao_fonte_s=round(D, 3),
           grade_compasso_s=round(COMP, 4), fase_s=round(fase, 3), saida_laco_s=round(t_sai, 3), retorno_laco_s=round(t_volta, 3),
           distancia_espectral=round(dist, 4), emenda_cruzada_s=XF, emendas_na_saida_s=emendas, duracao_saida_s=ALVO_S,
           pico_saida=round(pico, 4), sha256_saida=hashlib.sha256(open(dst, 'rb').read()).hexdigest(),
           nota='só cortes e emendas da gravação CC0 (nada sintetizado); o arquivo .flac é regenerado por este script')
json.dump(reg, open(os.path.join(AQUI, 'musica_664150_laco.json'), 'w'), ensure_ascii=False, indent=1)
print(json.dumps(reg, ensure_ascii=False, indent=1))
