#!/usr/bin/env python3
"""EP05 v8 — edição da trilha "Curiosity Play" (Sonican, Pixabay 643540), escolhida pelo proprietário.
Sem mudar a velocidade nem a altura: a faixa (88,5 s) é estendida para o episódio com 3 SALTOS em pontos de batida
musicalmente equivalentes (mesma frase instrumental), achados por similaridade de espectro + croma por batida (±4 batidas),
na grade medida da faixa (135,99 bpm; batida 0,4412 s). Cada emenda é uma cruz de 30 ms (potência constante) alinhada à
batida por correlação do envelope (±12 ms). A faixa começa do INÍCIO original (sem corte de entrada) e termina com o final
original (três toques; último aos 84,95 s da faixa), posicionado para cair aos 145,9 s do episódio (antes do escurecimento).
Saída: musica_643540_v8.flac (48 kHz, estéreo, na linha do tempo do episódio; fora do git) + musica_643540_v8.json (registro).
Uso (Python da infra_v2/.venv): python preparar_musica_v8.py"""
import hashlib, json, os, subprocess
import numpy as np, soundfile as sf
A = os.path.dirname(os.path.abspath(__file__))
ORIG = os.path.join(A, 'musica_643540_original.mp3'); SR = 48000; FIM_EP = 146.9333
P, FASE = 0.4412, 0.225                                        # grade medida (ver registro)
# (sai da faixa em, volta para) — tempos de batida na faixa original; similaridade medida por musica_saltos (registro)
SALTOS = [(40.815, 9.049, 0.9435, 72), (54.051, 29.344, 0.8909, 56), (75.670, 72.141, 0.9226, 8)]
ULTIMO_TOQUE = 84.95; T_TOQUE_EP = 145.9; CRUZ = 0.030

x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', ORIG, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'],
                                 capture_output=True).stdout, np.float32).reshape(-1, 2).astype(np.float64)
env = np.convolve(np.abs(x.mean(1)), np.ones(96) / 96, 'same')          # envelope 2 ms


def alinha(t_sai, t_volta):
    """ajuste fino (±12 ms) do ponto de volta para o envelope dos 60 ms seguintes casar com o do ponto de saída."""
    a = env[int(t_sai * SR):int((t_sai + 0.06) * SR)]; melhor = (-1, 0)
    for d in range(-576, 577, 8):
        b = env[int(t_volta * SR) + d:int((t_volta + 0.06) * SR) + d]
        c = float(np.dot(a - a.mean(), b - b.mean()) / (np.linalg.norm(a - a.mean()) * np.linalg.norm(b - b.mean()) + 1e-12))
        if c > melhor[0]: melhor = (c, d)
    return t_volta + melhor[1] / SR, melhor[0]


trechos = []; ini = 0.0; reg = []
for sai, volta, sim, nb in SALTOS:
    v2, corr = alinha(sai - 0.015, volta - 0.015)
    trechos.append((ini, sai - 0.015)); reg.append(dict(sai_da_faixa_s=sai, volta_para_s=volta, batidas=nb, repete_s=round(nb * P, 3),
                                                       similaridade_frase=sim, ajuste_ms=round((v2 - (volta - 0.015)) * 1000, 1), corr_envelope=round(corr, 3)))
    ini = v2
trechos.append((ini, len(x) / SR))
# monta com cruzes de 30 ms (potência constante) em cada emenda
n_c = int(CRUZ * SR); out = np.zeros((0, 2))
for k, (a, b) in enumerate(trechos):
    seg = x[int(a * SR):int(b * SR) + (n_c if k < len(trechos) - 1 else 0)].copy()
    if k == 0: out = seg; continue
    w = np.linspace(0, np.pi / 2, n_c)[:, None]
    out[-n_c:] = out[-n_c:] * np.cos(w) + seg[:n_c] * np.sin(w)
    out = np.concatenate([out, seg[n_c:]])
# posição do último toque na edição → início no episódio
dur_antes_ultimo = sum(b - a for a, b in trechos[:-1]) + (ULTIMO_TOQUE - trechos[-1][0])
INICIO_EP = T_TOQUE_EP - dur_antes_ultimo
ep = np.zeros((int(round(FIM_EP * SR)), 2)); j = int(round(INICIO_EP * SR))
m = out[:len(ep) - j]; ep[j:j + len(m)] = m
# entrada: 120 ms (o início original já é um ataque); saída: o final natural + 0,4 s até zero antes do último quadro
ent = int(0.12 * SR); ep[j:j + ent] *= (np.sin(np.linspace(0, np.pi / 2, ent)) ** 2)[:, None]
f1 = int((FIM_EP - 0.45) * SR); ep[f1:] *= np.linspace(1, 0, len(ep) - f1)[:, None] ** 2
saida = os.path.join(A, 'musica_643540_v8.flac'); sf.write(saida, ep.astype(np.float32), SR, subtype='PCM_24')
sha = lambda f: hashlib.sha256(open(f, 'rb').read()).hexdigest()
rel = dict(obra='Curiosity Play – Sneaky Whimsical Music', autor='Sonican', fonte='https://pixabay.com/music/mystery-curiosity-play-sneaky-whimsical-music-643540/',
           licenca='Pixabay Content License (https://pixabay.com/service/license-summary/): uso comercial permitido, sem atribuição obrigatória, modificação permitida; proibido distribuir o arquivo isolado',
           content_id='a página da faixa indica "Content ID Registered": o YouTube pode abrir reivindicação (não é strike); contestação com o certificado de licença da Pixabay baixado na conta do proprietário',
           escolha='proprietário do canal (v8): não buscar substituta', arquivo_original=os.path.basename(ORIG), sha256_original=sha(ORIG), duracao_original_s=round(len(x) / SR, 3),
           grade=dict(bpm=round(60 / P, 2), batida_s=P, fase_s=FASE), saltos=reg,
           trechos_da_faixa=[[round(a, 3), round(b, 3)] for a, b in trechos], cruz_ms=CRUZ * 1000, velocidade='inalterada (sem estiramento nem reamostragem de tempo)',
           inicio_no_episodio_s=round(INICIO_EP, 3), ultimo_toque_no_episodio_s=T_TOQUE_EP, duracao_editada_s=round(len(out) / SR, 3),
           saida=os.path.basename(saida), sha256_saida=sha(saida))
json.dump(rel, open(os.path.join(A, 'musica_643540_v8.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(json.dumps(dict(inicio=rel['inicio_no_episodio_s'], saltos=reg, trechos=rel['trechos_da_faixa']), ensure_ascii=False))
