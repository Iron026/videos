# EP05: cópia adaptada de episodio_04_elevador/producao/preparar_voz.py (só os caminhos).
"""Prepara a voz do episódio completo: a narração ORIGINAL inteira (sem alterar velocidade, timbre ou conteúdo, sem
cortes) decodificada em WAV float32 48 kHz mono, e as 364 palavras alinhadas no formato do storyboard.py ({w, s, e}).
O original (voz/original/EP05_narracao_original.mp3) não é modificado. Uso: python3 -I preparar_voz.py"""
import json, os, subprocess, hashlib
AQUI = os.path.dirname(os.path.abspath(__file__))
EP = os.path.dirname(AQUI)
ORIG = os.path.join(EP, 'voz', 'original', 'EP05_narracao_original.mp3')
os.makedirs(os.path.join(AQUI, 'voz'), exist_ok=True)
saida = os.path.join(AQUI, 'voz', 'narracao_completa.wav')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', ORIG, '-ar', '48000', '-ac', '1', '-c:a', 'pcm_f32le', saida], check=True)
pal = json.load(open(os.path.join(EP, 'voz', 'palavras.json')))
assert hashlib.sha256(open(ORIG, 'rb').read()).hexdigest() == pal['fonte_audio']['sha256'], 'original diferente do alinhado'
ws = [dict(w=p['texto'], s=p['ini'], e=p['fim'], i_original=p['i']) for p in pal['palavras']]
json.dump(ws, open(os.path.join(AQUI, 'voz', 'palavras.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
dur = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', saida], capture_output=True, text=True).stdout)
json.dump(dict(origem='voz/original/EP05_narracao_original.mp3', sha256_origem=pal['fonte_audio']['sha256'], duracao_s=round(dur, 4),
               nota='narração completa; nenhum processamento além de decodificação (sem corte, sem mudança de velocidade, voz ou volume)',
               sha256_wav=hashlib.sha256(open(saida, 'rb').read()).hexdigest()),
          open(os.path.join(AQUI, 'voz', 'narracao.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(ws), 'palavras;', ws[0]['w'], ws[0]['s'], '…', ws[-1]['w'], ws[-1]['e'], '; duração', round(dur, 3), 's')
