#!/usr/bin/env python3
"""Narração local de TESTE/RASCUNHO com Kokoro-82M (Apache-2.0), pt-BR. Não consome créditos e não substitui a voz da série:
serve para cronometrar o storyboard e testar sincronia antes da voz definitiva.
Mesmo comportamento observável do kit (kit/tts_ptbr.py): fala por frase, pontas aparadas (limiar 0,01; 20 ms antes,
60 ms depois), pausa entre frases (0,14 s; +0,12 s depois da 1ª frase e de frases com ? ou !), WAV mono 24 kHz 16 bits.
Uso: .venv/bin/python ferramentas/narrar.py <projeto> [--voz pm_alex] [--velocidade 1.0] [--pausa 0.14] [--saida DIR]
Lê <projeto>/voz/script.json (lista de frases). Escreve <saida>/line_NN.wav, vo_ptbr.wav, lines.json (padrão <projeto>/voz/audio).
"""
import argparse, json, os, sys
import numpy as np
import soundfile as sf

INFRA = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def aparar(s, sr, lim=0.01):
    i = np.where(np.abs(s) > lim)[0]
    return s if not len(i) else s[max(0, i[0] - int(0.02 * sr)): i[-1] + int(0.06 * sr)]


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('projeto'); ap.add_argument('--voz', default='pm_alex')
    ap.add_argument('--velocidade', type=float, default=1.0); ap.add_argument('--pausa', type=float, default=0.14); ap.add_argument('--saida')
    a = ap.parse_args()
    from kokoro_onnx import Kokoro, EspeakConfig
    import espeakng_loader
    m = os.path.join(INFRA, 'modelos')
    k = Kokoro(os.path.join(m, 'kokoro-v1.0.onnx'), os.path.join(m, 'voices-v1.0.bin'),
               espeak_config=EspeakConfig(lib_path=espeakng_loader.get_library_path(), data_path=espeakng_loader.get_data_path()))
    proj = os.path.join(INFRA, a.projeto); saida = a.saida or os.path.join(proj, 'voz', 'audio'); os.makedirs(saida, exist_ok=True)
    frases = json.load(open(os.path.join(proj, 'voz', 'script.json'), encoding='utf-8'))
    out, meta, t, sr = [], [], 0.0, 24000
    for i, f in enumerate(frases):
        s, sr = k.create(f, voice=a.voz, speed=a.velocidade, lang='pt-br'); s = aparar(np.asarray(s, np.float32), sr)
        sf.write(os.path.join(saida, f'line_{i:02d}.wav'), s, sr, subtype='PCM_16')
        meta.append(dict(i=i, text=f, start=round(t, 3), dur=round(len(s) / sr, 3)))
        g = a.pausa + (0.12 if i == 0 or f.rstrip().endswith(('?', '!')) else 0)
        out += [s, np.zeros(int(g * sr), np.float32)]; t += len(s) / sr + g
    vo = np.concatenate(out); sf.write(os.path.join(saida, 'vo_ptbr.wav'), vo, sr, subtype='PCM_16')
    json.dump(meta, open(os.path.join(saida, 'lines.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    json.dump(dict(motor='kokoro-onnx 0.6.1 / kokoro-v1.0', voz=a.voz, velocidade=a.velocidade, pausa=a.pausa,
                   licenca='Apache-2.0 (modelo e vozes)', uso='TESTE/RASCUNHO — não substitui a voz da série'),
              open(os.path.join(saida, 'voz_config.json'), 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
    print(f'{a.voz}: {len(vo) / sr:.2f} s → {saida}/vo_ptbr.wav')


if __name__ == '__main__':
    main()
