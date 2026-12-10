#!/usr/bin/env python3
"""T04 — mede, na geometria EXPORTADA pelo motor (mesmo código que desenha os quadros), para cada deformação do diafragma:
   flecha do centro do diafragma (mm, escala real) e folga ponte × contatos fixos (mm). Critério: flecha = def × 6,2 mm;
   folga = 5,27 − min(def, 0,85) × 6,2 mm (> 0 abaixo do limiar; 0 a partir dele); energia só com folga 0."""
import json, os, subprocess, sys
import numpy as np
AQUI = os.path.dirname(os.path.abspath(__file__)); INFRA = os.path.normpath(os.path.join(AQUI, '../../../infra_v2'))
sb = json.load(open(os.path.join(AQUI, 'storyboard_resolvido.json'))); ESC = 7.0
geo = os.path.join(AQUI, 'geo'); os.makedirs(geo, exist_ok=True)
ts = [(p['q0'] + 4) / 30 for p in sb['planos'] if not p['id'].startswith('_')]
subprocess.run(['node', os.path.join(INFRA, 'ferramentas/captura.mjs'), 'geometria', 'projeto=/episodio_05_chuveiro/testes/t04_mecanismo/&perfil=previa', geo, ','.join(f'{t:.4f}' for t in ts)], cwd=INFRA, check=True, capture_output=True)
res, ok = [], True
for p, t in zip([p for p in sb['planos'] if not p['id'].startswith('_')], ts):
    d = os.path.join(geo, f't{t:.2f}'); cj = json.load(open(os.path.join(d, 'cena.json')))
    L = lambda n: [np.fromfile(os.path.join(d, m['arquivo']), np.float32).reshape(-1, 12)[:, :3] for m in cj['materiais'] if m['nome'] == n]
    dia = L('diafragma')[0]; ponte = L('ponte_contato')[0]; fix = L('contato_fixo')
    borda = dia[np.hypot(dia[:, 0], dia[:, 2]) > dia[:, 0].max() * 0.97][:, 1].mean(); centro = dia[np.hypot(dia[:, 0], dia[:, 2]) < 0.01][:, 1].mean()
    flecha = (borda - centro) / ESC * 1000; folga = (ponte[:, 1].min() - max(f[:, 1].max() for f in fix)) / ESC * 1000
    defo = p['estado']['def'][0][1]; en = p['estado']['energia'][0][1]
    esp_f, esp_g = defo * 6.2, max(0.0, 0.85 * 6.2 - min(defo, 0.85) * 6.2)
    passou = bool(abs(flecha - esp_f) < 0.05 and abs(folga - esp_g) < 0.05 and ((en > 0) == (folga < 0.05)))
    ok &= passou
    res.append(dict(defo=defo, energia=en, flecha_mm=round(float(flecha), 3), flecha_esperada_mm=round(esp_f, 3), folga_mm=round(float(folga), 3), folga_esperada_mm=round(esp_g, 3), passou=passou))
    print(f"def {defo:4.2f}  flecha {flecha:6.3f} mm (esp. {esp_f:5.3f})  folga {folga:6.3f} mm (esp. {esp_g:5.3f})  energia {en}  {'OK' if passou else 'FALHA'}")
json.dump(dict(passou=ok, medidas=res, criterio=__doc__), open(os.path.join(AQUI, 'medidas.json'), 'w'), ensure_ascii=False, indent=1)
import shutil; shutil.rmtree(geo)
sys.exit(0 if ok else 1)
