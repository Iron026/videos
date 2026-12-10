# EP05: cópia adaptada de episodio_04_elevador/voz/alinhar_por_frase.py (procedimento validado no EP04). Mudanças: só os caminhos
# da narração (voz/original/EP05_narracao_original.mp3). A lógica de alinhamento é a mesma.
"""Alinhamento frase a frase: recorta cada frase da narração original e roda o
Whisper medium com o texto do roteiro como initial_prompt. Com o prompt, o
modelo escreve os números por extenso e devolve tempo por palavra do roteiro.

Os limites de cada recorte vêm de frases.json (gerado antes pelo alinhamento
global), com folga até o meio do intervalo entre frases vizinhas.

Saída: alinhamento/whisper_medium_por_frase.json
  [{frase, t0, t1, palavras: [{w, s, e, p}]}]   (tempos absolutos, em s)

Uso (da pasta infra_v2, que tem o venv e o modelo):
  .venv/bin/python -I ../episodio_05_chuveiro/voz/alinhar_por_frase.py
"""
import json
import os
import subprocess

import numpy as np
from faster_whisper import WhisperModel

AQUI = os.path.dirname(os.path.abspath(__file__))
ORIGINAL = os.path.join(AQUI, 'original', 'EP05_narracao_original.mp3')
SAIDA = os.path.join(AQUI, 'alinhamento', 'whisper_medium_por_frase.json')
FOLGA = 0.30


def main():
    fr = json.load(open(os.path.join(AQUI, 'frases.json')))['frases']
    dur = json.load(open(os.path.join(AQUI, 'palavras.json')))['fonte_audio']['duracao_s']
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', ORIGINAL, '-f', 'f32le', '-ac', '1', '-ar', '16000', '-'],
                         capture_output=True, check=True).stdout
    x = np.frombuffer(raw, '<f4').copy()
    modelo = WhisperModel('medium', device='cpu', compute_type='int8', download_root='modelos/whisper')
    out = []
    for i, f in enumerate(fr):
        lo = 0.0 if i == 0 else max(fr[i - 1]['fim'], (fr[i - 1]['fim'] + f['ini']) / 2)
        hi = dur if i == len(fr) - 1 else min(fr[i + 1]['ini'], (f['fim'] + fr[i + 1]['ini']) / 2)
        t0, t1 = max(lo, f['ini'] - FOLGA), min(hi, f['fim'] + FOLGA)
        seg, _ = modelo.transcribe(x[int(t0 * 16000):int(t1 * 16000)], language='pt', word_timestamps=True,
                                   beam_size=5, initial_prompt=f['texto'], condition_on_previous_text=False,
                                   vad_filter=False)
        pal = [dict(w=w.word.strip(), s=round(t0 + w.start, 3), e=round(t0 + w.end, 3), p=round(w.probability, 3))
               for s in seg for w in s.words]
        out.append(dict(frase=i, t0=round(t0, 3), t1=round(t1, 3), palavras=pal))
        print(i, ' '.join(p['w'] for p in pal), flush=True)
    tmp = SAIDA + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as fo:
        json.dump(out, fo, ensure_ascii=False, indent=1)
    os.replace(tmp, SAIDA)


if __name__ == '__main__':
    main()
