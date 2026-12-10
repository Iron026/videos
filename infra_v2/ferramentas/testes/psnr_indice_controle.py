"""Controle negativo do item 'master = quadros renderizados' (validar.py, camada 1): o master real deve PASSAR; um master
atrasado 1 quadro e um master com codificação muito degradada (CRF 45) devem ser REPROVADOS.
Uso: python3 ferramentas/testes/psnr_indice_controle.py <projeto> <perfil>   (ex.: episodio_04_elevador/poc_v2 previa)"""
import sys, glob, os, math, subprocess, tempfile, json, numpy as np
from PIL import Image
proj, perfil = sys.argv[1], sys.argv[2]
sb = json.load(open(os.path.join(proj, 'storyboard_resolvido.json')))
pq = os.path.join(proj, 'quadros', perfil); N = sb['planos'][-1]['q1']
master = glob.glob(os.path.join(proj, 'saida', f'*_{perfil}_master_sem_legendas.mp4'))[0]
run = lambda c: subprocess.run(c, capture_output=True, check=True)
psnr = lambda X, Y_: 99 if ((X - Y_) ** 2).mean() == 0 else 10 * math.log10(255 ** 2 / ((X - Y_) ** 2).mean())
luma = lambda X: X @ np.array([0.299, 0.587, 0.114], np.float32)
quadro = lambda q: np.asarray(Image.open(glob.glob(os.path.join(pq, '*', f'q{q:05d}.png'))[0]).convert('RGB'), np.float32)
H, W = quadro(0).shape[:2]
def avaliar(m):
    nq = int(run(['ffprobe', '-v', 'error', '-count_frames', '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_frames', '-of', 'csv=p=0', m]).stdout)
    ps, ruim = [], []
    for q in [0, N // 4, N // 2, 3 * N // 4, N - 1]:
        q = min(q, nq - 1); A = quadro(q)
        B = np.frombuffer(run(['ffmpeg', '-v', 'error', '-i', m, '-vf', f'select=eq(n\\,{q})', '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']).stdout, np.uint8).reshape(H, W, 3).astype(np.float32)
        ps.append(psnr(luma(A), luma(B)))
        for v in (q - 1, q + 1):
            if 0 <= v < N and psnr(luma(A), luma(quadro(v))) < 60 and psnr(luma(quadro(v)), luma(B)) >= ps[-1]: ruim.append((q, v))
    return min(ps) > 35 and not ruim, min(ps), ruim
falhas = 0
with tempfile.TemporaryDirectory() as tmp:
    desl, ruim_ = os.path.join(tmp, 'deslocado.mp4'), os.path.join(tmp, 'degradado.mp4')
    run(['ffmpeg', '-v', 'error', '-y', '-i', master, '-vf', 'select=gte(n\\,1),setpts=N/30/TB', '-an', '-c:v', 'libx264', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', '30', desl])
    run(['ffmpeg', '-v', 'error', '-y', '-i', master, '-an', '-c:v', 'libx264', '-crf', '45', '-pix_fmt', 'yuv420p', ruim_])
    for nome, m, esperado in (('master real', master, True), ('atrasado 1 quadro', desl, False), ('CRF 45', ruim_, False)):
        ok, y, r = avaliar(m); certo = ok == esperado; falhas += not certo
        print(f"{'OK   ' if certo else 'FALHA'} {nome:18s} Y mín {y:.1f} dB · índice suspeito {len(r)} → {'passa' if ok else 'reprova'} (esperado: {'passa' if esperado else 'reprova'})")
print(f'{3 - falhas}/3 casos corretos'); sys.exit(1 if falhas else 0)
