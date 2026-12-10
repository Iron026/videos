#!/usr/bin/env python3
"""EP05 v6 — comparativos v5 × v6 (mesmos instantes, quadros efetivamente renderizados) e folha de continuidade nos cortes
(T10). v5: producao/saida/historico_v5/quadros_previa_v5 (arquivo da prévia reprovada); v6: producao/quadros/previa.
Saída: docs/v6/folhas/comparativo_<seq>.jpg e docs/v6/folhas/T10_continuidade_cortes.jpg"""
import json, os
from PIL import Image, ImageDraw, ImageFont
EP = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
V5 = os.path.join(EP, 'producao', 'saida', 'historico_v5', 'quadros_previa_v5'); V6 = os.path.join(EP, 'producao', 'quadros', 'previa')
OUT = os.path.join(EP, 'docs', 'v6', 'folhas'); os.makedirs(OUT, exist_ok=True)
F = lambda n: ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', n)
sb6 = json.load(open(os.path.join(EP, 'producao', 'storyboard_resolvido.json')))

def quadro(base, t):
    q = int(t * 30 + 0.5)
    for p in sb6['planos']:
        if p['q0'] <= q < p['q1']:
            f = os.path.join(base, p['id'], f'q{q:05d}.png')
            return (Image.open(f).convert('RGB') if os.path.exists(f) else Image.new('RGB', (540, 960), (40, 0, 0))), p['id']
    return Image.new('RGB', (540, 960)), '?'

SEQ = {
    'abertura_choque': ('Abertura e choque (P01)', [0.1, 0.35, 0.5, 0.8, 1.2, 1.7, 2.3, 3.0]),
    'investigacao': ('Investigação (P02–P04)', [4.2, 6.0, 7.9, 8.9, 10.8, 12.4, 13.6, 14.9]),
    'registro_abre': ('Registro (P06)', [18.6, 19.1, 19.5, 19.9, 20.3, 20.7, 20.95]),
    'vazao': ('Ajuste da vazão (P16)', [69.8, 70.9, 71.6, 72.1, 72.8, 73.6, 74.3, 74.9]),
    'registro_fecha': ('Fechamento do registro (P23)', [109.0, 109.5, 109.9, 110.3, 110.7]),
    'aviso': ('Aviso: retomada (P25) e interrupção (P26)', [117.6, 118.5, 119.5, 120.6, 121.6, 122.4, 123.1, 123.6]),
    'eletricista': ('Eletricista e morador (P27–P28)', [124.2, 124.9, 125.5, 126.0, 126.6, 127.2, 127.9, 128.5]),
    'banho_feliz': ('Banho feliz e chamada (P29–P32)', [129.5, 130.8, 137.5, 139.2, 140.8, 141.6, 142.6, 144.5, 146.9]),
}
W, H = 216, 384
for nome, (tit, ts) in SEQ.items():
    folha = Image.new('RGB', (W * len(ts), H * 2 + 64), (18, 18, 18)); d = ImageDraw.Draw(folha)
    d.text((6, 4), f'{tit} — v5 (reprovada) × v6', fill=(255, 225, 120), font=F(17))
    for i, t in enumerate(ts):
        a, pid = quadro(V5, t); b, _ = quadro(V6, t)
        folha.paste(a.resize((W, H)), (i * W, 44)); folha.paste(b.resize((W, H)), (i * W, 44 + H + 18))
        d.text((i * W + 4, 26), f'{pid} {t:.2f} s', fill=(220, 220, 220), font=F(13))
        d.rectangle((i * W + 2, 46, i * W + 34, 62), fill=(0, 0, 0)); d.text((i * W + 5, 47), 'v5', fill=(255, 90, 90), font=F(13))
        d.rectangle((i * W + 2, 46 + H + 18, i * W + 34, 62 + H + 18), fill=(0, 0, 0)); d.text((i * W + 5, 47 + H + 18), 'v6', fill=(110, 240, 110), font=F(13))
    folha.save(os.path.join(OUT, f'comparativo_{nome}.jpg'), quality=86); print('folha', nome)

# T10: continuidade nos cortes da mesma cena com personagem — último quadro do plano anterior × primeiro do seguinte
P = {p['id']: p for p in sb6['planos']}
cortes = [(a['id'], b['id']) for a, b in zip(sb6['planos'], sb6['planos'][1:]) if b.get('transicao_entrada') == 'corte' and a['cena'] == b['cena']
          and any(a.get(k) and b.get(k) for k in ('personagem', 'eletricista'))]
folha = Image.new('RGB', (W * 2 * len(cortes) + 10 * len(cortes), H + 40), (18, 18, 18)); d = ImageDraw.Draw(folha)
for k, (a, b) in enumerate(cortes):
    x = k * (2 * W + 10)
    ia = Image.open(os.path.join(V6, a, f"q{P[a]['q1'] - 1:05d}.png")).convert('RGB').resize((W, H)); ib = Image.open(os.path.join(V6, b, f"q{P[b]['q0']:05d}.png")).convert('RGB').resize((W, H))
    folha.paste(ia, (x, 36)); folha.paste(ib, (x + W, 36)); d.text((x + 4, 6), f'{a} (último) → {b} (primeiro)', fill=(255, 225, 120), font=F(14))
folha.save(os.path.join(OUT, 'T10_continuidade_cortes.jpg'), quality=86); print('T10', cortes)
