# EP05: cópia adaptada de episodio_04_elevador/voz/gerar_alinhamento.py (procedimento validado no EP04). Mudanças: só os caminhos
# da narração (voz/original/EP05_narracao_original.mp3). A lógica de alinhamento é a mesma.
"""Gera palavras.json e frases.json do EP05 a partir da narração original.

Fontes:
- roteiro_referencia.json: grafia (o texto das legendas);
- alinhamento/whisper_medium_por_frase.json: FONTE PRINCIPAL dos tempos (alinhar_por_frase.py:
  cada frase recortada e transcrita com o próprio texto do roteiro como prompt);
- alinhamento/whisper_medium_bruto.json: transcrição global, sem prompt (independente do roteiro:
  é ela que revela palavras ditas a mais ou a menos) e reserva de tempos;
- alinhamento/whisper_small_bruto.json: só para conferência cruzada;
- original/EP05_narracao_original.mp3: refinamento acústico (envelope RMS, 10 ms).

Regras:
1. Palavras iguais no roteiro e no Whisper medium herdam o tempo do medium.
2. Trechos em que o Whisper escreveu números ("1800 kg") ou contrações
   ("pra") recebem o intervalo inteiro do trecho do Whisper. Os limites
   internos são distribuídos por sílabas e depois puxados para o mínimo de
   energia mais próximo (±80 ms).
3. Palavras que o Whisper ouviu e não estão no roteiro são registradas em
   "divergencias" e não entram nas legendas sem decisão humana.
4. Início e fim de palavra que caem dentro de um silêncio medido
   (< -45 dBFS por ≥ 120 ms) são recortados até a borda do silêncio.

Nada aqui altera o áudio.

Uso: python3 -I gerar_alinhamento.py   (a partir de qualquer pasta)
"""
import difflib
import hashlib
import json
import os
import re
import sys
import unicodedata
import subprocess

import numpy as np

AQUI = os.path.dirname(os.path.abspath(__file__))
AL = os.path.join(AQUI, 'alinhamento')
ORIGINAL = os.path.join(AQUI, 'original', 'EP05_narracao_original.mp3')
HOP = 0.010
LIMIAR_SIL_DB = -45.0
MIN_SIL = 0.12
JANELA_ONSET = 0.08


def norm(w):
    w = unicodedata.normalize('NFC', w.lower())
    return re.sub(r'[^\wÀ-ÿ.-]', '', w).strip('.-')


def silabas(w):
    return max(1, len(re.findall(r'[aeiouáéíóúâêôãõà]+', norm(w))))


def sha256(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''):
            h.update(b)
    return h.hexdigest()


def envelope(arq):
    """Decodifica com ffmpeg para float32 mono 48 kHz (sem arquivo intermediário)."""
    sr = 48000
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', arq, '-f', 'f32le', '-ac', '1', '-ar', str(sr), '-'],
                         check=True, capture_output=True).stdout
    x = np.frombuffer(raw, dtype='<f4').astype(np.float64)
    h = int(sr * HOP)
    m = len(x) // h
    rms = np.sqrt((x[:m * h].reshape(m, h) ** 2).mean(axis=1) + 1e-12)
    return 20 * np.log10(rms), len(x) / sr


def silencios(db):
    s, ini = [], None
    for i, v in enumerate(db):
        if v < LIMIAR_SIL_DB and ini is None:
            ini = i
        elif v >= LIMIAR_SIL_DB and ini is not None:
            if (i - ini) * HOP >= MIN_SIL:
                s.append((ini * HOP, i * HOP))
            ini = None
    if ini is not None and (len(db) - ini) * HOP >= MIN_SIL:
        s.append((ini * HOP, len(db) * HOP))
    return s


def minimo_local(db, t):
    a = max(0, int((t - JANELA_ONSET) / HOP))
    b = min(len(db), int((t + JANELA_ONSET) / HOP) + 1)
    return (a + int(np.argmin(db[a:b]))) * HOP + HOP / 2


def main():
    roteiro = json.load(open(os.path.join(AQUI, 'roteiro_referencia.json')))
    med = json.load(open(os.path.join(AL, 'whisper_medium_bruto.json')))
    sml = json.load(open(os.path.join(AL, 'whisper_small_bruto.json')))
    db, dur = envelope(ORIGINAL)
    sil = silencios(db)

    sw, frase_de = [], []
    for fi, f in enumerate(roteiro['frases']):
        for w in f.split():
            sw.append(w)
            frase_de.append(fi)
    sn = [norm(w) for w in sw]
    mn = [norm(x['w']) for x in med]

    pal = [None] * len(sw)
    divergencias = []
    sm = difflib.SequenceMatcher(None, sn, mn, autojunk=False)
    for op, a, b, c, d in sm.get_opcodes():
        if op == 'equal':
            for k in range(b - a):
                if pal[a + k] is not None:  # já redistribuída junto com o número anterior
                    continue
                x = med[c + k]
                pal[a + k] = dict(ini=x['s'], fim=x['e'], p=round(x['p'], 3), origem='whisper_medium')
        elif op == 'replace':
            t0, t1 = med[c]['s'], med[d - 1]['e']
            b_ext = b
            pesos = np.array([silabas(sw[i]) for i in range(a, b_ext)], dtype=float)
            cortes = t0 + (t1 - t0) * np.concatenate([[0], np.cumsum(pesos) / pesos.sum()])
            for j in range(1, len(cortes) - 1):
                cortes[j] = minimo_local(db, cortes[j])
            cortes = np.maximum.accumulate(cortes)
            for k, i in enumerate(range(a, b_ext)):
                pal[i] = dict(ini=float(cortes[k]), fim=float(cortes[k + 1]),
                              p=round(min(med[j]['p'] for j in range(c, d)), 3),
                              origem='interpolado_silabas_onset' if b_ext - a > 1 else 'whisper_medium_grafia_roteiro',
                              ouvido=' '.join(med[j]['w'] for j in range(c, d)))
            divergencias.append(dict(tipo='grafia', roteiro=' '.join(sw[a:b]),
                                     whisper=' '.join(med[j]['w'] for j in range(c, d)),
                                     ini=t0, fim=t1, decisao='legenda usa a grafia do roteiro'))
        elif op == 'insert':
            for j in range(c, d):
                divergencias.append(dict(tipo='palavra_extra_no_whisper', whisper=med[j]['w'],
                                         ini=med[j]['s'], fim=med[j]['e'], p=round(med[j]['p'], 3),
                                         decisao='não entra na legenda (ver nota)'))
        else:  # delete: palavra do roteiro não ouvida
            sys.exit(f'palavra do roteiro não ouvida pelo medium: {sw[a:b]} — decidir antes de continuar')

    # fonte principal: alinhamento frase a frase com o roteiro como prompt
    # (alinhar_por_frase.py). Só é usado quando a sequência de palavras bate
    # exatamente com a frase do roteiro; senão, fica o resultado global acima.
    pf_arq = os.path.join(AL, 'whisper_medium_por_frase.json')
    usadas_pf, deltas_pf = [], []
    if os.path.exists(pf_arq):
        for item in json.load(open(pf_arq)):
            toks = []
            for t in item['palavras']:
                if toks and t['w'].startswith('-'):      # "levantá" + "-la" → "levantá-la"
                    toks[-1] = dict(w=toks[-1]['w'] + t['w'], s=toks[-1]['s'], e=t['e'], p=min(toks[-1]['p'], t['p']))
                else:
                    toks.append(dict(t))
            idx = [i for i in range(len(sw)) if frase_de[i] == item['frase']]
            if [norm(t['w']) for t in toks] != [sn[i] for i in idx]:
                continue
            for i, t in zip(idx, toks):
                deltas_pf.append(abs(t['s'] - pal[i]['ini']))
                pal[i] = dict(ini=t['s'], fim=t['e'], p=t['p'], origem='whisper_medium_frase_com_roteiro',
                              global_medium=[round(pal[i]['ini'], 3), round(pal[i]['fim'], 3)])
            usadas_pf.append(item['frase'])
        # fronteiras entre frases: a última palavra não invade a primeira da seguinte
        for i in range(1, len(pal)):
            if pal[i]['ini'] < pal[i - 1]['fim']:
                pal[i - 1]['fim'] = pal[i]['ini']

    # recorte por silêncio
    for p in pal:
        for s0, s1 in sil:
            if s0 < p['fim'] < s1 and p['ini'] < s0:
                p['fim'] = s0
            if s0 < p['ini'] < s1 and p['fim'] > s1:
                p['ini'] = s1
            # silêncio inteiro dentro da palavra com sobra < 80 ms de um lado: a sobra é erro de fronteira
            if p['ini'] <= s0 and s1 <= p['fim']:
                if s0 - p['ini'] < 0.08 and p['fim'] - s1 >= 0.08:
                    p['ini'] = s1
                elif p['fim'] - s1 < 0.08 and s0 - p['ini'] >= 0.08:
                    p['fim'] = s0

    # palavras com duração quase nula (o Whisper às vezes cola um monossílabo
    # no início da seguinte): o início recua até o fim do silêncio anterior,
    # sem invadir a palavra anterior.
    curtas = []
    for i, p in enumerate(pal):
        if p['fim'] - p['ini'] < 0.06:
            ant = pal[i - 1]['fim'] if i else 0.0
            ends = [s1 for s0, s1 in sil if ant - 1e-6 <= s1 <= p['ini'] + 1e-6]
            novo = max(ends) if ends else max(ant, p['ini'] - 0.12)
            if p['fim'] - novo < 0.06 and i + 1 < len(pal):
                p['fim'] = min(pal[i + 1]['fim'] - 0.06, novo + 0.08)
                pal[i + 1]['ini'] = max(pal[i + 1]['ini'], p['fim'])
            curtas.append(dict(i=i, palavra=sw[i], antes=[p['ini'], p['fim']], depois=[round(novo, 3), p['fim']]))
            p['ini'] = novo
            p['origem'] += '+recuo_silencio'

    # calibração: início de frase após silêncio medido × fim desse silêncio
    calib = []
    for i, p in enumerate(pal):
        if i and frase_de[i] != frase_de[i - 1]:
            ends = [s1 for s0, s1 in sil if pal[i - 1]['fim'] - 0.3 <= s1 <= p['ini'] + 0.3]
            if ends:
                e = min(ends, key=lambda v: abs(v - p['ini']))
                calib.append(p['ini'] - e)

    # conferência cruzada com o small (palavras iguais)
    smn = [norm(x['w']) for x in sml]
    sm2 = difflib.SequenceMatcher(None, sn, smn, autojunk=False)
    deltas = []
    for op, a, b, c, d in sm2.get_opcodes():
        if op == 'equal':
            for k in range(b - a):
                dlt = sml[c + k]['s'] - pal[a + k]['ini']
                pal[a + k]['delta_small'] = round(dlt, 3)
                deltas.append(abs(dlt))
        elif op == 'insert':
            for j in range(c, d):
                divergencias.append(dict(tipo='palavra_extra_no_small', whisper=sml[j]['w'],
                                         ini=sml[j]['s'], fim=sml[j]['e'], p=round(sml[j]['p'], 3),
                                         decisao='ausente no medium; não entra na legenda'))

    # verificações
    erros = []
    for i, p in enumerate(pal):
        if not (0 <= p['ini'] < p['fim'] <= dur + 1e-6):
            erros.append(f'palavra {i} {sw[i]}: intervalo inválido {p}')
        if i and p['ini'] < pal[i - 1]['fim'] - 1e-6:
            erros.append(f'palavra {i} {sw[i]}: sobrepõe a anterior')
        if p['fim'] - p['ini'] < 0.04:
            erros.append(f'palavra {i} {sw[i]}: duração < 40 ms')
    if erros:
        sys.exit('\n'.join(erros))

    fonte = dict(arquivo='voz/original/EP05_narracao_original.mp3', sha256=sha256(ORIGINAL),
                 duracao_s=round(dur, 3))
    metodo = dict(transcricao='faster-whisper medium int8 CPU, pt, beam 5, word_timestamps, sem VAD; tempos frase a frase com o roteiro como prompt',
                  conferencia='faster-whisper small (mesmos parâmetros)',
                  refino='mínimo de energia RMS 10 ms (±80 ms) nos limites interpolados; recorte em silêncios < -45 dBFS ≥ 120 ms',
                  mediana_delta_small_s=round(float(np.median(deltas)), 3),
                  p95_delta_small_s=round(float(np.percentile(deltas, 95)), 3),
                  inicio_frase_menos_fim_silencio_s=dict(n=len(calib), mediana=round(float(np.median(calib)), 3),
                                                         min=round(float(min(calib)), 3), max=round(float(max(calib)), 3)),
                  correcoes_palavra_curta=curtas,
                  frases_alinhadas_com_roteiro=f'{len(usadas_pf)}/{len(roteiro["frases"])}',
                  diferenca_inicio_frase_vs_global_s=dict(mediana=round(float(np.median(deltas_pf)), 3),
                                                          p95=round(float(np.percentile(deltas_pf, 95)), 3),
                                                          max=round(float(max(deltas_pf)), 3)) if deltas_pf else None)
    saida_p = dict(versao=1, fonte_audio=fonte, metodo=metodo, n_palavras=len(sw),
                   palavras=[dict(i=i, texto=sw[i], frase=frase_de[i],
                                  ini=round(p['ini'], 3), fim=round(p['fim'], 3),
                                  **{k: v for k, v in p.items() if k not in ('ini', 'fim')})
                             for i, p in enumerate(pal)],
                   divergencias=divergencias,
                   silencios=[[round(a, 2), round(b, 2)] for a, b in sil])
    frases = []
    for fi, f in enumerate(roteiro['frases']):
        idx = [i for i in range(len(sw)) if frase_de[i] == fi]
        frases.append(dict(i=fi, texto=f, ini=round(pal[idx[0]]['ini'], 3), fim=round(pal[idx[-1]]['fim'], 3),
                           palavras=[idx[0], idx[-1]]))
    saida_f = dict(versao=1, fonte_audio=fonte, n_frases=len(frases), frases=frases)

    for nome, obj in (('palavras.json', saida_p), ('frases.json', saida_f)):
        tmp = os.path.join(AQUI, nome + '.tmp')
        with open(tmp, 'w', encoding='utf-8') as f:
            json.dump(obj, f, ensure_ascii=False, indent=1)
        os.replace(tmp, os.path.join(AQUI, nome))
    print(f'{len(sw)} palavras, {len(frases)} frases, {len(divergencias)} divergências; '
          f'Δ small mediana {metodo["mediana_delta_small_s"]} s, p95 {metodo["p95_delta_small_s"]} s')
    print('início de frase − fim do silêncio:', metodo['inicio_frase_menos_fim_silencio_s'])
    print('correções:', curtas)
    print('frases com roteiro:', metodo['frases_alinhadas_com_roteiro'], 'Δ vs global:', metodo['diferenca_inicio_frase_vs_global_s'])
    for dv in divergencias:
        print(' ', dv)


if __name__ == '__main__':
    main()
