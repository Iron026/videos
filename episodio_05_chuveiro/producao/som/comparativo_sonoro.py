#!/usr/bin/env python3
"""EP05 — comparativo sonoro v7 (variante B, a referência) × v8, plano a plano (planos da v8; a v7 medida no mesmo intervalo).
Para cada plano: que efeitos tocam (dos mix.json), se há água, e a loudness de cada stem no intervalo (efeitos e música,
relativas à voz ativa do episódio). Totais: tempo com água, nº de fontes distintas, música − voz durante a fala e nas pausas.
Uso (Python da infra_v2/.venv): comparativo_sonoro.py  → docs/v8/comparativo_sonoro_v7_x_v8.md e .json"""
import json, os, re, subprocess
import numpy as np
A = os.path.dirname(os.path.abspath(__file__)); PROD = os.path.dirname(A); EP = os.path.dirname(PROD); SR = 48000
V7 = os.path.join(PROD, 'saida', 'versoes', 'v7_B'); V8 = os.path.join(PROD, 'saida', 'versoes', 'v8')
sb = json.load(open(os.path.join(PROD, 'storyboard_resolvido.json'), encoding='utf-8'))
pal = json.load(open(os.path.join(PROD, 'voz', 'palavras.json'), encoding='utf-8')); pal = pal.get('palavras', pal) if isinstance(pal, dict) else pal


def au(f):
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32).reshape(-1, 2)


def lufs(x):
    if len(x) < int(0.45 * SR) or np.abs(x).max() < 1e-6: return float('-inf')
    r = subprocess.run(['ffmpeg', '-nostats', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'ebur128', '-f', 'null', '-'], input=x.astype(np.float32).tobytes(), capture_output=True)
    m = re.findall(r'I:\s+(-?[\d.]+|-inf) LUFS', r.stderr.decode(errors='ignore'))
    return float(m[-1]) if m and m[-1] != '-inf' else float('-inf')


def efeitos_no(mix, t0, t1):
    nomes = []
    for e in mix['efeitos']:
        for ti in (e.get('instantes') or [e['instante_s']]):
            if ti < t1 and ti + e['dur_s'] > t0: nomes.append(re.sub(r'_P\d+.*$|_\d+$', '', e['id'])); break
    return sorted(set(nomes))


res = {}
for nome, d in (('v7', V7), ('v8', V8)):
    mix = json.load(open(os.path.join(d, 'mix.json'), encoding='utf-8'))
    voz, mus, efx = (au(os.path.join(d, f'stem_{k}.flac')) for k in ('voz', 'musica', 'efeitos'))
    fala = np.concatenate([voz[int(w['s'] * SR):int(w['e'] * SR)] for w in pal]); Iv = lufs(fala)
    planos = []
    for p in sb['planos']:
        if p['id'] == '_cauda': continue
        a, b = int(p['t0'] * SR), int(p['t1'] * SR)
        ef = efeitos_no(mix, p['t0'], p['t1'])
        planos.append(dict(plano=p['id'], cena=p['cena'], efeitos=ef, agua=any(x.startswith('agua') for x in ef),
                           efeitos_menos_voz_lu=round(lufs(efx[a:b]) - Iv, 1), musica_menos_voz_lu=round(lufs(mus[a:b]) - Iv, 1)))
    agua_s = 0.0
    for e in mix['efeitos']:
        if e['id'].startswith('agua'): agua_s += e['dur_s']
    fontes = sorted({re.sub(r'_P\d+.*$|_\d+$|_(verão|inverno)$', '', e['id']) for e in mix['efeitos']})
    res[nome] = dict(planos=planos, voz_ativa_lufs=round(Iv, 1), segundos_com_agua=round(agua_s, 1), fontes_distintas=fontes, n_eventos=len(mix['efeitos']),
                     musica=mix['musica'].get('arquivo'), musica_db=mix['musica'].get('db'), abaixamento_db=mix['musica'].get('abaixa_banda_voz_db'))
json.dump(res, open(os.path.join(EP, 'docs', 'v8', 'comparativo_sonoro_v7_x_v8.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
f = lambda x: '—' if x in (float('-inf'), float('inf')) or x != x or x < -60 else f'{x:+.1f}'.replace('-', '−')
P7 = {p['plano']: p for p in res['v7']['planos']}
L = ['# EP05 — comparativo sonoro v7 (B) × v8', '',
     'Gerado por `producao/som/comparativo_sonoro.py` a partir dos stems de cada versão (fora do git). Níveis = loudness do stem no intervalo do plano menos a loudness da voz ativa (LU). "—" = silêncio no stem. **Medir não é ouvir**: a comparação final é sua.', '',
     '| medida | v7 (B) | v8 |', '|---|---|---|',
     f"| trilha | `{res['v7']['musica']}` ({res['v7']['musica_db']} dB, abaixa {res['v7']['abaixamento_db']} dB) | `{res['v8']['musica']}` ({res['v8']['musica_db']} dB, abaixa {res['v8']['abaixamento_db']} dB) |",
     f"| segundos com água do chuveiro (soma dos eventos) | {res['v7']['segundos_com_agua']} | {res['v8']['segundos_com_agua']} |",
     f"| eventos sonoros | {res['v7']['n_eventos']} | {res['v8']['n_eventos']} |",
     f"| tipos de fonte | {len(res['v7']['fontes_distintas'])}: {', '.join(res['v7']['fontes_distintas'])} | {len(res['v8']['fontes_distintas'])}: {', '.join(res['v8']['fontes_distintas'])} |", '',
     '## Plano a plano', '', '| plano | cena | efeitos v7 | efeitos v8 | água v7 → v8 | efeitos − voz v7 → v8 (LU) | música − voz v7 → v8 (LU) |', '|---|---|---|---|---|---|---|']
for p in res['v8']['planos']:
    q = P7.get(p['plano'])
    L.append(f"| {p['plano']} | {p['cena']} | {', '.join(q['efeitos']) if q else ''} | {', '.join(p['efeitos'])} | {'sim' if q and q['agua'] else 'não'} → {'sim' if p['agua'] else 'não'} | "
             f"{f(q['efeitos_menos_voz_lu']) if q else ''} → {f(p['efeitos_menos_voz_lu'])} | {f(q['musica_menos_voz_lu']) if q else ''} → {f(p['musica_menos_voz_lu'])} |")
open(os.path.join(EP, 'docs', 'v8', 'comparativo_sonoro_v7_x_v8.md'), 'w', encoding='utf-8').write('\n'.join(L) + '\n'); print('ok')
