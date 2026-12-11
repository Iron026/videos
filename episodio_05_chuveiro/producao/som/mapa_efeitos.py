#!/usr/bin/env python3
"""EP05 v7 — planilha de mapeamento dos efeitos sonoros (um evento por linha), a partir do mix da variante e do registro de
montagem (nível FINAL medido de cada efeito, relativo à fala ativa). Campos pedidos pelo proprietário (v7, item 6).
Uso: python3 mapa_efeitos.py [B]  → docs/v7/mapa_efeitos_<V>.csv e .md"""
import csv, json, os, sys
AQUI = os.path.dirname(os.path.abspath(__file__)); PROD = os.path.dirname(AQUI); EP = os.path.dirname(PROD)
V = sys.argv[1] if len(sys.argv) > 1 else 'B'
mix = json.load(open(os.path.join(PROD, 'saida', 'definitivo', 'mix.json') if V == 'definitivo' else os.path.join(AQUI, f'mix_{V}.json'), encoding='utf-8'))
reg = {x['id']: x for x in json.load(open(os.path.join(AQUI, 'registro_sfx.json'), encoding='utf-8'))}
PASTA = f'v7_{V}' if V in ('A', 'B', 'C') else V; DOCS = 'v7' if V in ('A', 'B', 'C') else ('final' if V == 'definitivo' else 'v8')
BASE = os.path.join(PROD, 'saida', 'definitivo') if V == 'definitivo' else os.path.join(PROD, 'saida', 'versoes', PASTA)
mont = json.load(open(os.path.join(BASE, 'montagem_final.json' if V == 'definitivo' else 'montagem_previa.json'), encoding='utf-8'))
niv = {e['id']: e for e in mont['efeitos']}
import subprocess, numpy as np
D = BASE
def _au(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', '48000', '-f', 'f32le', '-'], capture_output=True).stdout, np.float32)
SV, SE = _au(os.path.join(D, 'stem_voz.flac')), _au(os.path.join(D, 'stem_efeitos.flac'))
def pico_rel(t, dur):
    # efeito curto: pico do stem de efeitos no evento − pico da voz em ±0,4 s (dB). Medido nos stems da variante.
    a, b = int(t * 48000), int((t + dur) * 48000); pe = np.abs(SE[a:b]).max() + 1e-9
    pv = np.abs(SV[max(0, a - 19200):b + 19200]).max() + 1e-9
    return float(round(float(20 * np.log10(pe / pv)), 1))
cab = ['Identificador', 'Plano', 'Início (s)', 'Término (s)', 'Fonte física', 'Ação correspondente', 'Arquivo de áudio', 'URL de origem', 'Autor', 'Licença',
       'Distância aparente da câmera (m)', 'Nível relativo à narração (medido: LU para sons ≥ 0,4 s; pico × pico da voz para sons curtos)', 'Processamento aplicado', 'Critério de sincronização', 'Justificativa narrativa']
linhas = []
for e in mix['efeitos']:
    sid = os.path.basename((e.get('som_curto') or {}).get('arquivo') or e['arquivo']).split('.')[0]; r = reg.get(sid, {})
    if sid == 'alt_C':   # choque v8: duas gravações reais numa camada só
        r = dict(url_pagina=' + '.join(reg[i]['url_pagina'] for i in ('171378', '396240')), autor=' + '.join(reg[i]['autor'] for i in ('171378', '396240')), licenca='CC0 1.0')
    insts = e.get('instantes') or [e['instante_s']]
    n = niv.get(e['id'], {}); rel = round(n['efeito_lufs_final'] - n['fala_ativa_lufs'], 1) if n else ''
    proc = ((f"som curto recortado ({e['som_curto']['dur']} s) e completado com silêncio até {e['som_curto']['total']} s (v8: loudness medível); " if e.get('som_curto') else '') + f"trecho {e.get('ini_s', e.get('amostras'))} s; fade in {e.get('fade_in_ms', e['fade_ms'])} ms / out {e.get('fade_out_ms', e['fade_ms'])} ms (cosseno); "
            f"nível pela perspectiva (voz − 18 LU a 2,4 m − 20·log10(d/2,4)), teto voz − {e['teto_abaixo_da_voz_lu']} LU; "
            f"mascaramento: margem {e.get('margem_mascara_db', 12)} dB na banda 350 Hz–7 kHz" + (f", cortou {n['corte_mascaramento_db']} dB" if n and n.get('corte_mascaramento_db') else '') + '; sem EQ, sem reverb')
    for t in insts:
        if e['dur_s'] < 0.4 or 'instantes' in e or e.get('som_curto') or e['id'].startswith('choque'): rel = f"pico {pico_rel(t, e['dur_s']):+.1f} dB × voz (stem de efeitos; inclui a água simultânea)"
        linhas.append([e['id'] if len(insts) == 1 else f"{e['id']}@{t:.2f}", e['plano'], round(t, 3), round(t + e['dur_s'] if len(insts) == 1 else t + e['dur_s'], 3),
                       e.get('fonte_fisica', ''), e.get('acao', ''), os.path.basename(e['arquivo']), r.get('url_pagina', ''), r.get('autor', ''), r.get('licenca', ''),
                       e['distancia_m'], rel, proc, e.get('sincronia', ''), e.get('justificativa', '')])
mus = mix['musica']
if mus.get('arquivo') and V not in ('A', 'B', 'C'):
    MU = json.load(open(os.path.join(AQUI, 'musica_643540_v8.json'), encoding='utf-8'))
    linhas.append(['musica', 'P01–P32', MU['inicio_no_episodio_s'], round(mix_fim := mont['duracao_s'], 3), '—', 'trilha (não diegética)', MU['saida'] + ' (de ' + MU['arquivo_original'] + ')', MU['fonte'], MU['autor'],
                   'Pixabay Content License (Content ID registrado)', '—', f"música {mus['db']} dB; abaixamento {mus['abaixa_banda_voz_db']} dB só na banda da voz (ataque 80 ms, retorno 0,5 s, segura pausas de {mus['segura_pausa_s']} s)",
                   '3 saltos entre frases equivalentes (cruz de 30 ms na batida); velocidade inalterada (docs/v8/edicao_musical.md)', 'começa logo depois do choque; último toque aos 145,9 s', 'curiosidade e investigação (escolha do proprietário)'])
elif mus.get('arquivo'):
    linhas.append(['musica', 'P02–P32', 2.9, 146.933, '—', 'trilha (não diegética)', os.path.basename(mus['arquivo']) + ' (de 810857.mp3)', reg['810857']['url_pagina'], reg['810857']['autor'], 'CC0 1.0', '—',
                   f"música {mus['db']} dB; abaixamento {mus['abaixa_banda_voz_db']} dB só na banda da voz; automação local em 3 palavras (automacao_musica.json)", 'uma emenda em cruz no compasso (63,3 s); entrada em cosseno 1,8 s; abaixamento dinâmico durante a fala (ataque 80 ms, retorno 0,5 s)',
                   'entra depois do susto do prólogo; termina com o final original da faixa', 'curiosidade científica e resolução no banho tranquilo'])
out = os.path.join(EP, 'docs', DOCS); os.makedirs(out, exist_ok=True)
with open(os.path.join(out, f'mapa_efeitos_{V}.csv'), 'w', newline='', encoding='utf-8') as f: w = csv.writer(f); w.writerow(cab); w.writerows(linhas)
md = [f'# Mapeamento dos efeitos sonoros — variante {V}', '', f'{len(linhas)} eventos. Gerado por `producao/som/mapa_efeitos.py` a partir de `som/mix_{V}.json` e do registro de montagem (nível medido).', '',
      '| ' + ' | '.join(c for c in cab if c != 'Processamento aplicado') + ' |', '|' + '---|' * (len(cab) - 1)]
for l in linhas: md.append('| ' + ' | '.join(str(x) for i, x in enumerate(l) if cab[i] != 'Processamento aplicado') + ' |')
md += ['', 'Processamento comum: trecho da gravação original, fades em cosseno, nível pela regra de perspectiva com teto relativo à voz e corte por mascaramento quando cobriria palavras (Manual A5). Nenhum EQ, reverb ou síntese. Detalhe por evento no CSV.']
open(os.path.join(out, f'mapa_efeitos_{V}.md'), 'w', encoding='utf-8').write('\n'.join(md) + '\n')
print(len(linhas), 'linhas →', out)
