#!/usr/bin/env python3
"""EP05 v8 — folha visual v7 × v8 nos MESMOS instantes (meio de cada plano novo ou alterado), a partir dos vídeos das prévias
(fora do git). Linha de cima: v7 (variante B); linha de baixo: v8. Saída: docs/v8/folhas/v7_x_v8_<n>.jpg (sem áudio, sem narração).
Uso (Python da infra_v2/.venv): python folha_v7_v8.py"""
import json, os, subprocess, io
from PIL import Image, ImageDraw
AQUI = os.path.dirname(os.path.abspath(__file__)); EP = os.path.dirname(AQUI)
V7 = os.path.join(AQUI, 'saida', 'versoes', 'v7_B', '_video_previa.mp4'); V8 = os.path.join(AQUI, 'saida', 'versoes', 'v8', '_video_previa.mp4')
sb = json.load(open(os.path.join(AQUI, 'storyboard_resolvido.json'), encoding='utf-8'))
alvo = ['P07', 'P07b', 'P08', 'P08b', 'P11b', 'P12b', 'P13b', 'P14b', 'P17', 'P18', 'P19', 'P20', 'P22', 'P24b']
P = {p['id']: p for p in sb['planos']}
def quadro(v, t):
    b = subprocess.run(['ffmpeg', '-v', 'error', '-ss', f'{t:.3f}', '-i', v, '-frames:v', '1', '-f', 'image2pipe', '-vcodec', 'png', '-'], capture_output=True).stdout
    return Image.open(io.BytesIO(b)).convert('RGB')
W, H = 270, 480
for n, grupo in enumerate([alvo[:7], alvo[7:]], 1):
    c = Image.new('RGB', (W * len(grupo), H * 2 + 20), (14, 18, 34)); d = ImageDraw.Draw(c)
    for i, pid in enumerate(grupo):
        p = P[pid]; t = p['t0'] + 0.62 * (p['t1'] - p['t0'])
        for r, v in enumerate((V7, V8)):
            im = quadro(v, t).resize((W, H)); ImageDraw.Draw(im).text((5, 5), f"{'v7' if r == 0 else 'v8'} {pid} {t:.1f}s", fill=(255, 230, 0)); c.paste(im, (i * W, 20 + r * H))
    d.text((5, 4), 'v7 (cima) x v8 (baixo), mesmo instante', fill=(255, 255, 255))
    c.save(os.path.join(EP, 'docs', 'v8', 'folhas', f'v7_x_v8_{n}.jpg'), quality=86)
print('ok')
