# Comparação lado a lado de um trecho entre duas versões da prévia (ex.: regeneração S33–S35, v8 × v9).
#   python3 producao/comparar_versoes.py <antes.mp4> <depois.mp4> <t0_s> <t1_s> <saida.mp4> [rótulo_antes] [rótulo_depois] [folha.jpg]
# Gera: vídeo lado a lado com o áudio da versão nova (fora do git: contém a narração) e, opcionalmente, uma folha com
# 6 quadros de cada versão nos mesmos instantes (para o repositório).
import subprocess, sys

a, b, t0, t1, out = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4]), sys.argv[5]
ra = sys.argv[6] if len(sys.argv) > 6 else 'antes'
rb = sys.argv[7] if len(sys.argv) > 7 else 'depois'
folha = sys.argv[8] if len(sys.argv) > 8 else None
FONTE = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
rot = lambda txt: (f"drawtext=fontfile={FONTE}:text='{txt}':x=(w-tw)/2:y=h-th-28:fontsize=30:fontcolor=white:"
                   f"box=1:boxcolor=0x0e1222@0.75:boxborderw=12")
fc = (f"[0:v]scale=540:960,{rot(ra)}[a];[1:v]scale=540:960,{rot(rb)}[b];"
      f"[a][b]hstack=inputs=2,pad=1096:960:8:0:color=0x0e1222[v]")
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(t0), '-t', str(t1 - t0), '-i', a, '-ss', str(t0), '-t', str(t1 - t0), '-i', b,
                '-filter_complex', fc, '-map', '[v]', '-map', '1:a', '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p',
                '-c:a', 'aac', '-b:a', '192k', out], check=True)
if folha:
    n = 6; ts = [t0 + (t1 - t0) * (k + 0.5) / n for k in range(n)]
    sel = '+'.join(f"eq(n\\,{round(t * 30)})" for t in ts)
    for src, tag in ((a, 'a'), (b, 'b')):
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-vf', f"select='{sel}',scale=270:480,tile={n}x1", '-frames:v', '1',
                        '-vsync', '0', f'{folha}.{tag}.png'], check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{folha}.a.png', '-i', f'{folha}.b.png', '-filter_complex',
                    f"[0:v]drawtext=fontfile={FONTE}:text='{ra}':x=10:y=10:fontsize=22:fontcolor=white:box=1:boxcolor=0x0e1222@0.8:boxborderw=6[x];"
                    f"[1:v]drawtext=fontfile={FONTE}:text='{rb}':x=10:y=10:fontsize=22:fontcolor=white:box=1:boxcolor=0x0e1222@0.8:boxborderw=6[y];"
                    f"[x][y]vstack", '-q:v', '3', folha], check=True)
    import os
    for tag in 'ab': os.remove(f'{folha}.{tag}.png')
print(out, folha or '')
