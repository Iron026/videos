#!/usr/bin/env python3
"""Relatório técnico das três mixagens da v7 (A, B, C): junta, por variante, o que o validar.py mediu (log), o que o
montar.py registrou (montagem_previa.json) e medições próprias dos stems (loudness integrada de cada stem, e a
diferença voz × música e voz × efeitos só nos trechos com fala). Não declara aprovação artística.
Uso (Python da infra_v2/.venv): relatorio_mixagens.py <pasta_logs_validar> > docs/v7/relatorio_mixagens.md"""
import json, math, os, re, subprocess, sys
import numpy as np
SR = 48000; A = os.path.dirname(os.path.abspath(__file__)); PROD = os.path.dirname(A)
LOGS = sys.argv[1]


def lufs(f, trechos=None):
    """loudness integrada (ebur128 do ffmpeg); com trechos, só a concatenação deles (aselect)."""
    filt = 'ebur128=peak=true'
    if trechos:
        sel = '+'.join(f'between(t,{a:.3f},{b:.3f})' for a, b in trechos)
        filt = f"aselect='{sel}',asetpts=N/SR/TB," + filt   # (não usado: ver lufs_trechos)
    r = subprocess.run(['ffmpeg', '-nostats', '-i', f, '-af', filt, '-f', 'null', '-'], capture_output=True, text=True).stderr
    m = re.findall(r'I:\s+(-?[\d.]+|-inf) LUFS', r)
    return float(m[-1]) if m and m[-1] != '-inf' else float('-inf')


def lufs_trechos(f, trechos):
    """loudness integrada só da concatenação dos trechos (recorta com numpy e mede com ebur128)."""
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32).reshape(-1, 2)
    y = np.concatenate([x[int(a * SR):int(b * SR)] for a, b in trechos])
    r = subprocess.run(['ffmpeg', '-nostats', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-af', 'ebur128', '-f', 'null', '-'], input=y.tobytes(), capture_output=True)
    m = re.findall(r'I:\s+(-?[\d.]+|-inf) LUFS', r.stderr.decode(errors='ignore'))
    return float(m[-1]) if m and m[-1] != '-inf' else float('-inf')


pal = json.load(open(os.path.join(PROD, 'voz', 'palavras.json'), encoding='utf-8')); pal = pal.get('palavras', pal) if isinstance(pal, dict) else pal
# trechos com fala: palavras unidas quando o intervalo é < 0,25 s
fala = []
for w in pal:
    if fala and w['s'] - fala[-1][1] < 0.25: fala[-1][1] = w['e']
    else: fala.append([w['s'], w['e']])
pausas = [(fala[i][1] + 0.05, fala[i + 1][0] - 0.05) for i in range(len(fala) - 1) if fala[i + 1][0] - fala[i][1] >= 0.4]
if 146.9 - fala[-1][1] > 0.4: pausas.append((fala[-1][1] + 0.05, 146.3))   # depois da última palavra (antes do escurecimento)

linhas = {}
out = ['# EP05 v7 — relatório técnico das três mixagens (A, B, C)', '',
       'Gerado por `producao/som/relatorio_mixagens.py` a partir dos logs do `validar.py`, dos `montagem_previa.json` e dos stems '
       'de cada variante (`saida/versoes/v7_X/`, fora do git: contêm a narração). **Mesma imagem nas três** (mesmo `_video_previa.mp4`).',
       '', '> Métricas não substituem a escuta. Eu meço; não escuto como uma pessoa. A escolha artística entre A, B e C é do proprietário.', '']
tab = {}
for V in 'ABC':
    d = os.path.join(PROD, 'saida', 'versoes', f'v7_{V}')
    log = open(os.path.join(LOGS, f'validar_{V}.log'), encoding='utf-8').read()
    mont = json.load(open(os.path.join(d, 'montagem_previa.json'), encoding='utf-8'))
    def pega(rx, g=1):
        m = re.search(rx, log); return m.group(g) if m else '?'
    t = dict(
        resultado=pega(r'(PASSOU|REPROVOU): (\d+/\d+)', 0),
        lufs=pega(r'loudness integrada no AAC: (-?[\d.]+)'), dbtp=pega(r'pico verdadeiro no AAC: (-?[\d.]+)'),
        mono=pega(r'compatibilidade mono.*?: ([\d.]+) LU'), lra=pega(r'LRA: ([\d.]+)'),
        silencio=pega(r'silêncio no fim.*?: (-?[\d.]+)'), cliques=pega(r'cliques .*?: (\d+) \(limite'),
        sinc=pega(r'sincronia voz no MP4 × stem de voz: ([\d.]+)'), fim=pega(r'final: áudio termina no último quadro: ([\d.]+)'),
        cel_p5=pega(r'janelas com fala: p5 (-?[\d.]+)'), cel_med=pega(r'janelas com fala: p5 -?[\d.]+ dB · mediana (-?[\d.]+)'),
        pal_min=pega(r'por palavra .*?mín (-?[\d.]+)'), pal_n=pega(r'(\d+) de \d+ palavras < 10 dB'),
        pal_lista=pega(r'palavras < 10 dB \(limite Manual v2: nenhuma palavra < 10 dB\) *([^\n]*)'),
        som_sinc=pega(r'sons sincronizados com a animação \((.*?)\)'),
        nulo=mont.get('nulo_soma_stems_dbfs'), ganho=mont['loudness'][-1]['ganho_db'], passos_loud=len(mont['loudness']))
    sv, sm, se = (os.path.join(d, f'stem_{k}.flac') for k in ('voz', 'musica', 'efeitos'))
    t['voz_fala'] = lufs_trechos(sv, fala); t['ef_fala'] = lufs_trechos(se, fala); t['ef_pausa'] = lufs_trechos(se, pausas); t['ef_tot'] = lufs(se)
    t['mus_fala'] = lufs_trechos(sm, fala) if V != 'A' else None; t['mus_pausa'] = lufs_trechos(sm, pausas) if V != 'A' else None
    t['mus_tot'] = lufs(sm) if V != 'A' else None
    cortes = [(e['id'], e.get('corte_mascaramento_db')) for e in mont['efeitos'] if (e.get('corte_mascaramento_db') or 0) >= 3]
    t['cortes'] = cortes; t['n_ef'] = len(mont['efeitos'])
    t['mus'] = mont['mix'].get('musica', {})
    tab[V] = t

f1 = lambda x: '—' if x is None else ('−∞' if x == float('-inf') else f'{x:.1f}'.replace('-', '−'))
out += ['## 1. Medições por variante', '', '| medição | limite (Manual v2.2) | A | B | C |', '|---|---|---|---|---|']
def lin(nome, lim, k, fmt=lambda x: str(x).replace('-', '−')):
    out.append(f'| {nome} | {lim} | ' + ' | '.join(fmt(tab[V][k]) for V in 'ABC') + ' |')
lin('validar.py (camadas 1–3)', 'todas OK', 'resultado')
lin('loudness integrada no AAC (LUFS)', '−14 ± 0,5', 'lufs')
lin('pico verdadeiro no AAC (dBTP)', '≤ −1,5', 'dbtp')
lin('perda em mono L+R (LU)', '≤ 3,5 (idêntico ≈ 3,0)', 'mono')
lin('LRA (LU)', 'informativo', 'lra')
lin('celular simulado: voz − resto, p5 das janelas com fala (dB)', '≥ 10', 'cel_p5')
lin('celular simulado: mediana (dB)', 'informativo', 'cel_med')
lin('voz − resto por palavra: mínimo (dB)', '≥ 10', 'pal_min')
lin('palavras < 10 dB (de 361)', '0', 'pal_n')
lin('cliques no áudio final', '0', 'cliques')
lin('silêncio nos últimos 50 ms (dBFS)', '< −50', 'silencio')
lin('áudio termina no último quadro (s)', '146,933 ± 1 quadro', 'fim')
lin('sincronia voz MP4 × stem (ms)', '≤ 2', 'sinc')
lin('nulo da soma dos stems × mix (dBFS)', '≈ −∞ (soma exata)', 'nulo')
lin('ganho do laço de loudness (dB)', 'informativo', 'ganho')
out += ['', '### Níveis dos stems (loudness integrada; antes do ganho final do laço)', '',
        '| stem | A | B | C |', '|---|---|---|---|']
for nome, k in (('voz, só nos trechos com fala (LUFS)', 'voz_fala'), ('música, nos trechos com fala', 'mus_fala'), ('música, nas pausas ≥ 0,4 s e cauda final', 'mus_pausa'),
                ('música, inteira', 'mus_tot'), ('efeitos, nos trechos com fala', 'ef_fala'), ('efeitos, nas pausas ≥ 0,4 s e cauda final', 'ef_pausa'), ('efeitos, inteiros', 'ef_tot')):
    out.append(f'| {nome} | ' + ' | '.join(f1(tab[V][k]) for V in 'ABC') + ' |')
out.append('| **música − voz durante a fala (LU)** | ' + ' | '.join('—' if tab[V]['mus_fala'] is None else f1(tab[V]['mus_fala'] - tab[V]['voz_fala']) for V in 'ABC') + ' |')
out.append('| **efeitos − voz durante a fala (LU)** | ' + ' | '.join(f1(tab[V]['ef_fala'] - tab[V]['voz_fala']) for V in 'ABC') + ' |')
out += ['', '## 2. Configuração de cada variante', '']
for V in 'ABC':
    t = tab[V]; m = t['mus']
    out.append(f"- **{V}** — {t['n_ef']} efeitos; música: " + (f"`{m.get('arquivo')}` a {m.get('db')} dB, abaixamento na banda da voz (250 Hz–4 kHz) {m.get('abaixa_banda_voz_db')} dB, "
               f"segura nas pausas {m.get('segura_pausa_s')} s, saída {m.get('fade_out_ms')} ms" if m.get('arquivo') else 'nenhuma') + '.')
    out.append('  - efeitos baixados pelo mascaramento (≥ 3 dB): ' + (', '.join(f'`{i}` −{c} dB' for i, c in t['cortes']) or 'nenhum'))
    out.append(f"  - sincronia dos sons com a animação: {t['som_sinc']}")
    if t['pal_lista'] not in ('?', ''): out.append(f"  - palavras abaixo de 10 dB: {t['pal_lista']}")
out += ['', '## 3. O que estes números não dizem', '',
        '- **B × C:** a diferença dos efeitos aparece sobretudo nas pausas (C +2,4 LU); durante a fala o mascaramento iguala as duas (a inteligibilidade manda).',
        '- Se a música agrada, se o piano combina com o tom do episódio e se os efeitos soam naturais: **avaliação humana**.',
        '- O celular simulado é uma aproximação (mono, banda 350 Hz–7 kHz); não substitui ouvir num celular de verdade.',
        '- Efeitos curtos sob a fala (contatos, seletor, choque) são baixados pela regra de mascaramento: ficam discretos sob a fala. '
        'Isso é a regra do Manual funcionando (a voz tem prioridade), não um defeito de sincronia. O `corte` listado acima para esses sons '
        'é enorme (até −53 dB) porque a loudness integrada do `montar.py` não mede trechos < 0,4 s (ebur128 exige blocos de 400 ms e devolve ≈ −70 LUFS): '
        'o ganho de perspectiva sai dezenas de dB alto demais e o teto de mascaramento o traz de volta. **O nível final desses sons é ditado só pelo '
        'mascaramento** (≈ 12 dB abaixo da voz em RMS na banda, com picos de −14 a 0 dB em relação aos picos da voz — medidos nos stems, ver mapa de efeitos). '
        'Pendência registrada para a infra (não alterada nesta rodada): um som curto **numa pausa sem fala** ficaria alto demais.']
print('\n'.join(out))
