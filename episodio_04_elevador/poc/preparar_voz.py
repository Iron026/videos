"""Prepara a voz da PoC: TRECHO da narração original (sem alterar velocidade, timbre ou conteúdo) e as palavras
desse trecho no formato do storyboard.py ({w, s, e}), com o tempo deslocado para começar em 0.

O original (voz/original/EP04_Narracao_1.15x.mp3) não é modificado: o trecho é uma cópia decodificada em WAV
float32 48 kHz mono, cortada por amostra. Uso: python3 -I preparar_voz.py
"""
import json, os, subprocess, hashlib
AQUI = os.path.dirname(os.path.abspath(__file__))
EP = os.path.dirname(AQUI)
ORIG = os.path.join(EP, 'voz', 'original', 'EP04_Narracao_1.15x.mp3')
DE, ATE = 21.45, 36.00          # do fim de "elétrico." (21,425 s) até depois de "necessário." (35,77 s)
os.makedirs(os.path.join(AQUI, 'voz'), exist_ok=True)
saida = os.path.join(AQUI, 'voz', 'trecho_21.45_36.00.wav')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', ORIG, '-af', f'atrim=start={DE}:end={ATE},asetpts=PTS-STARTPTS',
                '-ar', '48000', '-ac', '1', '-c:a', 'pcm_f32le', saida], check=True)
pal = json.load(open(os.path.join(EP, 'voz', 'palavras.json')))
trecho = [dict(w=p['texto'], s=round(p['ini'] - DE, 3), e=round(p['fim'] - DE, 3), i_original=p['i'])
          for p in pal['palavras'] if DE <= p['ini'] and p['fim'] <= ATE]
json.dump(trecho, open(os.path.join(AQUI, 'voz', 'palavras.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
json.dump(dict(origem='voz/original/EP04_Narracao_1.15x.mp3', sha256_origem=pal['fonte_audio']['sha256'], de_s=DE, ate_s=ATE,
               nota='trecho para a PoC; nenhum processamento além de decodificação e corte',
               sha256_trecho=hashlib.sha256(open(saida, 'rb').read()).hexdigest()),
          open(os.path.join(AQUI, 'voz', 'trecho.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(trecho), 'palavras;', trecho[0]['w'], trecho[0]['s'], '…', trecho[-1]['w'], trecho[-1]['e'])
