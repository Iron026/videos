#!/usr/bin/env python3
"""Testes de cena do EP05 com o motor OFICIAL da infra_v2 (sem cópia do motor).
Cada teste é uma pasta testes/<nome>/ com cenas.js (fábricas) e teste.json:
  {"planos":[{"id","cena","dur_s",...parâmetros do plano}], "quadros":[índices] | "todos", "perfil":"rascunho|previa|final"}
O script escreve storyboard_resolvido.json (planos contíguos, arredondamento único da infra) e captura os quadros pedidos
em PNG com captura.mjs (mesmo caminho do render oficial). Folha de contato opcional (--folha).
Uso (de qualquer pasta): python3 rodar_teste.py <nome> [--folha] [--perfil P]
"""
import json, math, os, subprocess, sys
AQUI = os.path.dirname(os.path.abspath(__file__)); INFRA = os.path.normpath(os.path.join(AQUI, '..', '..', 'infra_v2'))
idx = lambda t, fps: math.floor(t * fps + 0.5 + 1e-6)

def main():
    nome = sys.argv[1]; pasta = os.path.join(AQUI, nome); cfg = json.load(open(os.path.join(pasta, 'teste.json'), encoding='utf-8'))
    perfil = sys.argv[sys.argv.index('--perfil') + 1] if '--perfil' in sys.argv else cfg.get('perfil', 'previa')
    fps = 30; t = 0.0; planos = []
    # cauda: repete o último plano por 1 s (o motor escurece os últimos 0,6 s do vídeo; sem cauda, o fim do teste sai escuro)
    for p in cfg['planos'] + [dict(cfg['planos'][-1], id='_cauda', dur_s=1.0)]:
        q0 = idx(t, fps); t += p['dur_s']; q1 = idx(t, fps)
        planos.append(dict(p, q0=q0, q1=q1, t0=q0 / fps, t1=q1 / fps, quadros=q1 - q0, falas=''))
    sb = dict(projeto=f'episodio_05_chuveiro/testes/{nome}', fps=fps, quadros=planos[-1]['q1'], duracao_s=planos[-1]['q1'] / fps, planos=planos,
              formato=dict(fps=fps, largura=1080, altura=1920, previa=[540, 960], zona_legenda=[0.7, 0.79], area_segura=dict(x=[0.06, 0.94], y=[0.06, 0.86]),
                           rotulos=dict(escala=1.14, escala_valor=1.12, fundo='rgba(14,18,34,0.52)', linha=1.25, conter=True), avisos=dict(escala=1.16)),
              identidade=dict(fundo='#202B57', papel='#F6F4EC', destaque='#F3B544', fonte='Montserrat'),
              ciencia=cfg.get('ciencia', '../../ciencia/modelo.json'), erros=[], avisos=[])
    json.dump(sb, open(os.path.join(pasta, 'storyboard_resolvido.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    qs = cfg['quadros']
    if qs == 'todos': qs = list(range(sb['quadros']))
    saida = os.path.join(pasta, 'quadros_' + perfil)
    r = subprocess.run(['node', os.path.join(INFRA, 'ferramentas/captura.mjs'), 'quadros', f"projeto=/episodio_05_chuveiro/testes/{nome}/&perfil={perfil}", saida,
                        ','.join(map(str, qs)) if len(qs) > 1 else f'{qs[0]},{qs[0]}', '-'], cwd=INFRA, capture_output=True, text=True)
    linhas = [json.loads(l) for l in r.stdout.splitlines() if l.startswith('{')]
    erros = [l for l in linhas if 'erro' in l or 'avisos_pagina' in l]
    ms = [l['render_ms'] for l in linhas if 'render_ms' in l]
    print(json.dumps(dict(quadros=len(ms), render_ms_mediana=sorted(ms)[len(ms) // 2] if ms else None, erros=erros), ensure_ascii=False))
    if r.returncode or erros: print(r.stderr[-2000:]); sys.exit(1)
    if '--folha' in sys.argv:
        from PIL import Image, ImageDraw
        fs = [os.path.join(saida, f'q{q:05d}.png') for q in qs]
        ims = [Image.open(f).convert('RGB') for f in fs]; w, h = ims[0].size; k = min(len(ims), cfg.get('colunas', 4)); lin = math.ceil(len(ims) / k)
        esc = cfg.get('escala_folha', 0.5); W, H = int(w * esc), int(h * esc)
        F = Image.new('RGB', (W * k, H * lin), (20, 20, 20)); d = ImageDraw.Draw(F)
        for i, (im, q) in enumerate(zip(ims, qs)):
            F.paste(im.resize((W, H)), ((i % k) * W, (i // k) * H)); d.text(((i % k) * W + 6, (i // k) * H + 6), f'q{q}', fill=(255, 255, 0))
        F.save(os.path.join(pasta, f'folha_{perfil}.png')); print('folha', os.path.join(pasta, f'folha_{perfil}.png'))

if __name__ == '__main__':
    main()
