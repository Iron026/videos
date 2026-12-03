#!/usr/bin/env python3
"""Tempos palavra a palavra de uma narração em pt-BR (Whisper local, faster-whisper).

Adaptado do kit (claude-animation-skills/kit/words_whisper.py, MIT, Artem Novitckii + camada pt-BR):
  - o kit passa o CAMINHO do arquivo ao faster-whisper, que quebra com PyAV 19 ("metadata_errors");
    aqui o áudio é decodificado pelo ffmpeg para float32 16 kHz e entregue como array;
  - a grafia vem do ROTEIRO; os tempos vêm do áudio (regra do Manual: o roteiro define o conteúdo,
    a transcrição só verifica);
  - relatório de casamento (quantas palavras do roteiro foram ouvidas) e lista das interpoladas.

Uso:  python alinhar.py <narracao.wav> <roteiro.json> [saida.json]
      roteiro.json: {"frases": [...]} ou lista de frases.
Saída: [{"w","s","e","ouvida"}] (s/e em segundos) + <saida>.relatorio.json
Env: WHISPER_MODEL (padrão small), WHISPER_DIR (pasta dos modelos).
"""
import difflib, json, os, re, subprocess, sys, unicodedata
import numpy as np


def norm(w):
    w = unicodedata.normalize('NFKD', w.lower())
    w = ''.join(c for c in w if not unicodedata.combining(c))
    return re.sub(r'[^a-z0-9%]', '', w)


def decodificar(path, sr=16000):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'],
                       capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).copy()


def ouvir(audio):
    from faster_whisper import WhisperModel
    m = WhisperModel(os.environ.get('WHISPER_MODEL', 'small'), device='cpu', compute_type='int8',
                     download_root=os.environ.get('WHISPER_DIR'))
    segs, _ = m.transcribe(audio, language='pt', word_timestamps=True, vad_filter=False, beam_size=5,
                           condition_on_previous_text=False)
    return [[w.word.strip(), float(w.start), float(w.end)] for s in segs for w in (s.words or []) if w.word.strip()]


def seguir_roteiro(h, pal):
    sm = difflib.SequenceMatcher(a=[norm(w) for w in pal], b=[norm(x[0]) for x in h], autojunk=False)
    ini, fim, ouv = [None] * len(pal), [None] * len(pal), [False] * len(pal)
    for op, a0, a1, b0, b1 in sm.get_opcodes():
        if op == 'equal' or (op == 'replace' and a1 - a0 == b1 - b0):
            for k in range(a1 - a0):
                ini[a0 + k], fim[a0 + k], ouv[a0 + k] = h[b0 + k][1], h[b0 + k][2], op == 'equal'
    for i in range(len(pal)):
        if ini[i] is None:
            lo = next((j for j in range(i - 1, -1, -1) if ini[j] is not None), None)
            hi = next((j for j in range(i + 1, len(pal)) if ini[j] is not None), None)
            ini[i] = (ini[lo] + (ini[hi] - ini[lo]) * (i - lo) / (hi - lo)) if lo is not None and hi is not None else \
                     ((ini[lo] + .3) if lo is not None else 0.0)
    return ini, fim, ouv


def main():
    wav, rot = sys.argv[1], sys.argv[2]
    saida = sys.argv[3] if len(sys.argv) > 3 else os.path.splitext(wav)[0] + '.palavras.json'
    r = json.load(open(rot, encoding='utf-8'))
    frases = r['frases'] if isinstance(r, dict) else r
    pal = ' '.join(frases).split()
    audio = decodificar(wav); dur = len(audio) / 16000
    h = ouvir(audio)
    ini, fim, ouv = seguir_roteiro(h, pal)
    out = []
    for i, w in enumerate(pal):
        nxt = ini[i + 1] if i + 1 < len(pal) else dur
        e = fim[i] if fim[i] is not None else nxt
        out.append(dict(w=w, s=round(ini[i], 3), e=round(max(ini[i] + .05, min(e, nxt, ini[i] + 1.2)), 3), ouvida=ouv[i]))
    json.dump(out, open(saida, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    rel = dict(audio=wav, duracao_s=round(dur, 3), palavras_roteiro=len(pal), ouvidas_exatas=sum(ouv),
               interpoladas_ou_grafia_diferente=[w for w, o in zip(pal, ouv) if not o],
               transcricao=' '.join(x[0] for x in h))
    json.dump(rel, open(os.path.splitext(saida)[0] + '.relatorio.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f"{sum(ouv)}/{len(pal)} palavras ouvidas exatamente -> {saida}")


if __name__ == '__main__':
    main()
