#!/usr/bin/env python3
"""Folhas de contato do EP05 (Manual C6): 3 quadros por plano (início+5, meio, fim−3), com id, tempo e palavras do plano.
Uso: python3 folhas_contato.py <perfil> [planos_por_folha=8] [largura_miniatura=180]  → docs/folhas/<perfil>_folha_N.jpg"""
import json, os, sys
from PIL import Image, ImageDraw, ImageFont
AQUI = os.path.dirname(os.path.abspath(__file__)); EP = os.path.dirname(AQUI)
perfil = sys.argv[1]; ppf = int(sys.argv[2]) if len(sys.argv) > 2 else 8; lw = int(sys.argv[3]) if len(sys.argv) > 3 else 180
sb = json.load(open(os.path.join(AQUI, 'storyboard_resolvido.json'), encoding='utf-8')); fps = sb['fps']
pq = os.path.join(AQUI, 'quadros', perfil); lh = lw * 16 // 9
try: fonte = ImageFont.truetype(os.path.join(EP, '..', 'infra_v2', 'fontes', 'Montserrat-800.ttf'), 13)
except Exception: fonte = None
saidas = []
for f0 in range(0, len(sb['planos']), ppf):
    ps = sb['planos'][f0:f0 + ppf]
    F = Image.new('RGB', (3 * lw + 8 * 3, len(ps) * (lh + 22)), (16, 18, 26)); d = ImageDraw.Draw(F)
    for i, p in enumerate(ps):
        qs = [p['q0'] + min(5, p['quadros'] - 1), (p['q0'] + p['q1']) // 2, p['q1'] - 3]
        y = i * (lh + 22)
        d.text((4, y + 3), f"{p['id']} {p['t0']:.2f}–{p['t1']:.2f}s  {p['cena']}  «{p['falas'][:60]}»", fill=(255, 220, 90), font=fonte)
        for j, q in enumerate(qs):
            im = Image.open(os.path.join(pq, p['id'], f'q{q:05d}.png')).convert('RGB').resize((lw, lh))
            F.paste(im, (j * (lw + 8), y + 20)); d.text((j * (lw + 8) + 3, y + 22), f'q{q}', fill=(255, 255, 255), font=fonte)
    o = os.path.join(EP, 'docs', 'folhas', f'{perfil}_folha_{f0 // ppf + 1}.jpg'); F.save(o, quality=88); saidas.append(o)
print('\n'.join(saidas))
