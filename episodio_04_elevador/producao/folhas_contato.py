"""Folhas de contato da prévia: 3 quadros por plano (10 %, 50 % e 90 % do plano), com id, tempo e objetivo.
Lê os quadros renderizados e conferidos (manifesto por plano). Uso: python3 folhas_contato.py [perfil] [planos_por_folha]
Saída: docs/folhas_previa/folha_NN.jpg (versionadas: são a revisão visual, não os quadros).
"""
import json, os, sys, textwrap
from PIL import Image, ImageDraw, ImageFont

AQUI = os.path.dirname(os.path.abspath(__file__))
perfil = sys.argv[1] if len(sys.argv) > 1 else 'previa'
POR_FOLHA = int(sys.argv[2]) if len(sys.argv) > 2 else 8
sb = json.load(open(os.path.join(AQUI, 'storyboard_resolvido.json'), encoding='utf-8'))
fps = sb['fps']; pasta = os.path.join(AQUI, 'quadros', perfil)
dst = os.path.normpath(os.path.join(AQUI, '../docs/folhas_previa')); os.makedirs(dst, exist_ok=True)
FR = [0.1, 0.5, 0.9]; TW = 180; TH = 320; ROT = 74; M = 6
try: F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 13); FB = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 15)
except OSError: F = FB = ImageFont.load_default()
planos = sb['planos']
for k in range(0, len(planos), POR_FOLHA):
    grupo = planos[k:k + POR_FOLHA]; cols = 2; linhas = (len(grupo) + cols - 1) // cols
    bw = len(FR) * (TW + M) + M; bh = TH + ROT + M
    img = Image.new('RGB', (cols * bw + M, linhas * bh + M), (24, 26, 30)); g = ImageDraw.Draw(img)
    for j, p in enumerate(grupo):
        x0 = M + (j % cols) * bw; y0 = M + (j // cols) * bh
        g.text((x0, y0), f"{p['id']}  {p['q0'] / fps:.2f}–{p['q1'] / fps:.2f} s  ({p['cena']})", fill=(240, 200, 90), font=FB)
        for i, l in enumerate(textwrap.wrap(p.get('objetivo', ''), 62)[:3]): g.text((x0, y0 + 20 + 16 * i), l, fill=(220, 222, 226), font=F)
        for i, f in enumerate(FR):
            q = p['q0'] + min(p['q1'] - p['q0'] - 1, int(f * (p['q1'] - p['q0'])))
            arq = os.path.join(pasta, p['id'], f'q{q:05d}.png')
            if os.path.exists(arq): img.paste(Image.open(arq).convert('RGB').resize((TW, TH), Image.LANCZOS), (x0 + i * (TW + M), y0 + ROT))
            else: g.rectangle([x0 + i * (TW + M), y0 + ROT, x0 + i * (TW + M) + TW, y0 + ROT + TH], outline=(200, 60, 60)); g.text((x0 + i * (TW + M) + 8, y0 + ROT + 8), f'q{q} ausente', fill=(200, 60, 60), font=F)
            g.text((x0 + i * (TW + M) + 4, y0 + ROT + TH - 18), f'q{q}', fill=(255, 255, 255), font=F)
    n = k // POR_FOLHA + 1; out = os.path.join(dst, f'folha_{n:02d}.jpg'); img.save(out, quality=86); print(out)
