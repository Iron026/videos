"""Transcrição GLOBAL da narração do EP05, sem prompt (independente do roteiro: revela palavras ditas a mais ou a menos).
Procedimento do EP04 (episodio_04_elevador/voz/alinhamento/whisper_*_bruto.json): faster-whisper int8 CPU, pt, beam 5,
word_timestamps, sem VAD, condition_on_previous_text=False. Áudio decodificado pelo ffmpeg (float32 16 kHz) e entregue
como array (PyAV 19 quebra com caminho de arquivo). Nada aqui altera o áudio.
Uso (da pasta infra_v2):  .venv/bin/python ../episodio_05_chuveiro/voz/transcrever_bruto.py medium|small
"""
import json, os, subprocess, sys
import numpy as np
from faster_whisper import WhisperModel

AQUI = os.path.dirname(os.path.abspath(__file__))
ORIGINAL = os.path.join(AQUI, 'original', 'EP05_narracao_original.mp3')
modelo_nome = sys.argv[1]
x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', ORIGINAL, '-f', 'f32le', '-ac', '1', '-ar', '16000', '-'],
                                 capture_output=True, check=True).stdout, '<f4').copy()
m = WhisperModel(modelo_nome, device='cpu', compute_type='int8', download_root='modelos/whisper')
seg, info = m.transcribe(x, language='pt', word_timestamps=True, beam_size=5, condition_on_previous_text=False, vad_filter=False)
pal = [dict(w=w.word.strip(), s=round(w.start, 3), e=round(w.end, 3), p=round(w.probability, 3)) for s in seg for w in s.words if w.word.strip()]
saida = os.path.join(AQUI, 'alinhamento', f'whisper_{modelo_nome}_bruto.json')
json.dump(pal, open(saida + '.tmp', 'w', encoding='utf-8'), ensure_ascii=False, indent=1); os.replace(saida + '.tmp', saida)
print(modelo_nome, len(pal), 'palavras ->', saida)
print(' '.join(p['w'] for p in pal))
