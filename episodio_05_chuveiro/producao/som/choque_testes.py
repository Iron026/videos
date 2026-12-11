#!/usr/bin/env python3
"""EP05 v8 — três alternativas de choque (gravações REAIS CC0, conferidas) para o defeito do P01. Cada alternativa é UM
acontecimento sonoro (camadas somadas e salvas como um arquivo curto), com o ataque no INÍCIO da contração do corpo
(eventos.json: choque P01) e sem cobrir a primeira frase (nível pelo mesmo critério de mascaramento do Manual A5: na banda
350 Hz–7 kHz, em janelas de 100 ms, o choque fica ≥ 12 dB abaixo da voz; o ataque pode sobressair só fora dessa banda).
Gera: choque_testes/alt_{A,B,C}.flac (o som isolado, fora do git) e ../saida/v8_testes_choque/choque_{A,B,C}.mp4 (4 s do
P01 com voz + trilha v8 + água + a alternativa; fora do git) e choque_testes/medidas.json.
Uso (Python da infra_v2/.venv): python choque_testes.py"""
import json, os, subprocess
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt
A = os.path.dirname(os.path.abspath(__file__)); PROD = os.path.dirname(A); SR = 48000
PROPRIO = {189630: 'biblioteca_proprietario/189630.wav', 499690: 'biblioteca_proprietario/499690.wav', 740198: 'biblioteca_proprietario/740198.mp3'}   # arquivos enviados pelo proprietário (v9)
def dec(i, a, d, proprio=False):
    f = os.path.join(A, PROPRIO[i]) if proprio else os.path.join(A, 'biblioteca', f'{i}.mp3')
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(a), '-t', str(d), '-i', f, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                                        capture_output=True).stdout, np.float32).astype(np.float64)
def fade(x, fi, fo):
    n1, n2 = int(fi * SR), int(fo * SR); x = x.copy()
    if n1: x[:n1] *= np.sin(np.linspace(0, np.pi / 2, n1)) ** 2
    if n2: x[-n2:] *= np.cos(np.linspace(0, np.pi / 2, n2)) ** 2
    return x
def hp(x, f): return sosfiltfilt(butter(4, f, 'highpass', fs=SR, output='sos'), x)
def norm(x): return x / (np.sqrt(np.mean(x ** 2)) + 1e-12)
def mix(*cam):
    n = max(len(c) for c, _ in cam); y = np.zeros(n)
    for c, g in cam: y[:len(c)] += c * 10 ** (g / 20)
    return y
ALT = {
    'A': dict(nome='arco elétrico curto', fontes=[(776446, 0.33, 0.55)], descr='arco real (ELECArc 776446): ataque seco + crepitação irregular; 0,55 s; filtro passa-alta 120 Hz (tira o ronco)',
              montar=lambda: fade(hp(dec(776446, 0.33, 0.55), 120), 0.003, 0.18)),
    'B': dict(nome='estalo + crepitação', fontes=[(189630, 0.0, 0.17), (870307, 13.86, 0.5)], descr='estalo real (189630) como ataque + crepitação real (870307) como cauda, −5 dB; 0,5 s',
              montar=lambda: fade(mix((fade(dec(189630, 0, 0.17), 0.002, 0.04), 0), (fade(norm(dec(870307, 13.86, 0.5)) * np.sqrt(np.mean(dec(189630, 0, 0.17) ** 2)), 0.01, 0.2), -5)), 0.002, 0.15)),
    'C': dict(nome='curto-circuito doméstico', fontes=[(171378, 3.61, 0.6), (396240, 2.29, 0.45)], descr='curto real de um aparelho doméstico (171378, passa-alta 150 Hz: tira o zumbido de 100 Hz) + faíscas reais (396240) −6 dB; 0,6 s',
              montar=lambda: fade(mix((hp(dec(171378, 3.61, 0.6), 150), 0), (norm(hp(dec(396240, 2.29, 0.45), 150)) * np.sqrt(np.mean(hp(dec(171378, 3.61, 0.6), 150) ** 2)), -6)), 0.003, 0.2)),
    'D': dict(nome='estalo + rajada de arco (arquivos do proprietário)', fontes=[(189630, 0.0, 0.17), (499690, 16.85, 0.55)],
              descr='estalo real 189630 (WAV original 48 kHz) no ataque + rajada real de arco de alta tensão 499690 (Kinoton, CC0) que começa do silêncio, passa-alta 120 Hz (tira os 50 Hz), −3 dB; 0,55 s',
              montar=lambda: fade(mix((fade(dec(189630, 0, 0.17, True), 0.002, 0.05), 0), (norm(hp(dec(499690, 16.85, 0.55, True), 120)) * np.sqrt(np.mean(dec(189630, 0, 0.17, True) ** 2)), -3)), 0.002, 0.18)),
    'E': dict(nome='estalo + zumbido de descarga (arquivos do proprietário)', fontes=[(189630, 0.0, 0.17), (740198, 2.0, 0.5)],
              descr='estalo real 189630 no ataque + zumbido de descarga 740198 (el_boss, CC0), passa-alta 120 Hz, −6 dB; 0,5 s',
              montar=lambda: fade(mix((fade(dec(189630, 0, 0.17, True), 0.002, 0.05), 0), (norm(hp(dec(740198, 2.0, 0.5, True), 120)) * np.sqrt(np.mean(dec(189630, 0, 0.17, True) ** 2)), -6)), 0.002, 0.18)),
}
ev = json.load(open(os.path.join(A, 'eventos.json'), encoding='utf-8'))['choque'][0]; T = ev['t']
voz = sf.read(os.path.join(PROD, 'saida', 'stem_voz.flac'))[0][:, 0][:int(4.0 * SR)]
mus = sf.read(os.path.join(A, 'musica_643540_v8.flac'))[0][:int(4.0 * SR)]
ag = fade(dec(744446, 12, 4.0), 0.0, 1.2)
sos = butter(4, [350, 7000], 'bandpass', fs=SR, output='sos'); bv = sosfiltfilt(sos, voz)
PAL = json.load(open(os.path.join(PROD, 'voz', 'palavras.json'), encoding='utf-8')); PAL = PAL.get('palavras', PAL) if isinstance(PAL, dict) else PAL
VATIVA = np.sqrt(np.mean(np.concatenate([bv[int(w['s'] * SR):int(w['e'] * SR)] for w in PAL if w['e'] < 4.0]) ** 2))
rms = lambda x: np.sqrt(np.mean(x ** 2)) + 1e-12
os.makedirs(os.path.join(PROD, 'saida', 'v8_testes_choque'), exist_ok=True); med = {}
for k, a in ALT.items():
    x = a['montar'](); x = x / (np.abs(x).max() + 1e-12) * 0.9
    sf.write(os.path.join(A, 'choque_testes', f'alt_{k}.flac'), x.astype(np.float32), SR, subtype='PCM_24')
    j = int(T * SR); bx = sosfiltfilt(sos, np.pad(x, (j, len(voz) - j - len(x))))
    # ganho (Manual A5, mesma métrica da camada 4): em cada PALAVRA que o choque toca, a voz fica ≥ 12 dB acima dele na banda
    # 350 Hz–7 kHz (margem de 2 dB sobre o limite de 10). No intervalo entre «Opa!» e «Esse» o choque pode aparecer; teto: a
    # loudness do choque (RMS na banda, duração dele) fica ≥ 6 dB abaixo da voz ativa (é um susto, não uma explosão).
    fol = []
    for wd in PAL:
        a0, a1 = int(wd['s'] * SR), int(wd['e'] * SR)
        if a1 <= j or a0 >= j + len(x): continue
        fol.append(20 * np.log10(rms(bv[a0:a1]) / rms(bx[a0:a1])))
    teto = 20 * np.log10(VATIVA / rms(bx[j:j + len(x)])) - 6
    g = min(0.0, min(fol) - 12 if fol else 0.0, teto)
    ef = np.zeros(len(voz)); ef[j:j + len(x)] += x * 10 ** (g / 20); ef += ag * 10 ** (-30 / 20)
    y = voz + mus[:, 0] * 10 ** (-12 / 20) + ef
    # ataque: subida do envelope no instante do choque
    xs = np.zeros(len(voz)); xs[j:j + len(x)] = x * 10 ** (g / 20); pk = 20 * np.log10(np.abs(xs).max() / (np.abs(voz[:int(1.0 * SR)]).max() + 1e-12)); sub = pk
    med[k] = dict(nome=a['nome'], descricao=a['descr'], fontes=[dict(freesound=i, ini_s=s, dur_s=d) for i, s, d in a['fontes']], dur_s=round(len(x) / SR, 3),
                  ganho_db=round(g, 1), folga_min_palavras_db=round(min(fol) - g, 1) if fol else None, palavras_tocadas=len(fol), pico_choque_menos_pico_voz_db=round(float(sub), 1), instante_s=T)
    st = np.stack([y, y], 1); st /= max(1.0, np.abs(st).max() / 0.89)
    wav = os.path.join(A, 'choque_testes', f'mix_{k}.wav'); sf.write(wav, st.astype(np.float32), SR)
    mp4 = os.path.join(PROD, 'saida', 'v8_testes_choque', f'choque_{k}.mp4')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-t', '4.0', '-i', os.path.join(PROD, 'saida', 'versoes', 'v7_B', 'episodio_05_chuveiro_producao_previa_com_legendas.mp4'), '-i', wav,
                    '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-shortest', mp4], check=True)
    os.remove(wav)
json.dump(med, open(os.path.join(A, 'choque_testes', 'medidas.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(json.dumps(med, ensure_ascii=False, indent=1))
