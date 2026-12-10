#!/usr/bin/env python3
"""EP05 v6 — monta, para um teste isolado, um MP4 (30 qps, sem áudio) por vista e uma folha de contato temporal
(linhas = vistas, colunas = instantes). Os quadros vêm do motor oficial (rodar_teste.py --perfil previa)."""
import json, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont
AQUI = os.path.dirname(os.path.abspath(__file__))
FONTE = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'

def main(nome, colunas=8):
    pasta = os.path.join(AQUI, nome); sb = json.load(open(os.path.join(pasta, 'storyboard_resolvido.json')))
    cfg = json.load(open(os.path.join(pasta, 'teste.json'))); t0 = cfg.get('_sequencia', {}).get('t0', 0)
    qd = os.path.join(pasta, 'quadros_previa'); os.makedirs(os.path.join(pasta, 'clipes'), exist_ok=True)
    planos = [p for p in sb['planos'] if p['id'] != '_cauda']
    f = ImageFont.truetype(FONTE, 15)
    W, H = 200, 356
    folha = Image.new('RGB', (W * colunas, (H + 22) * len(planos)), (18, 18, 18)); d = ImageDraw.Draw(folha)
    for r, p in enumerate(planos):
        lista = os.path.join(pasta, 'clipes', f"_{p['id']}.txt")
        with open(lista, 'w') as fl:
            for q in range(p['q0'], p['q1']): fl.write(f"file '{os.path.join(qd, f'q{q:05d}.png')}'\nduration {1/30:.6f}\n")
        mp4 = os.path.join(pasta, 'clipes', f"{nome}_{p['id']}.mp4")
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lista, '-r', '30', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', mp4], check=True)
        os.remove(lista)
        for c in range(colunas):
            q = p['q0'] + round(c * (p['quadros'] - 1) / (colunas - 1)); im = Image.open(os.path.join(qd, f'q{q:05d}.png')).convert('RGB').resize((W, H))
            folha.paste(im, (c * W, r * (H + 22) + 22))
            d.text((c * W + 4, r * (H + 22) + 3), f"{p['id']}  t={t0 + (q - p['q0']) / 30:.2f}", fill=(255, 225, 120), font=f)
    out = os.path.join(pasta, f'folha_{nome}.jpg'); folha.save(out, quality=88); print('folha', out)

if __name__ == '__main__':
    main(sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 8)
