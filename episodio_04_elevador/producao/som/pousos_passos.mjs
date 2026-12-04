// Instantes de POUSO de cada pé (fim do balanço), calculados pela MESMA marcha que anima as pessoas nos quadros
// (modelos/v2/pessoas.js: marcha() simulada uma vez, consultada por t). Saída: JSON em stdout, por plano#pessoa.
// Uso: node producao/som/pousos_passos.mjs   (chamado por passos.py)
import * as THREE from '../../../infra_v2/motor/node_modules/three/build/three.module.js';
import { criarPessoa, trajetoria, marcha } from '../../modelos/v2/pessoas.js';
import fs from 'fs';
const sb = JSON.parse(fs.readFileSync(new URL('../storyboard_resolvido.json', import.meta.url)));
const FPS = sb.fps || 30, out = {};
for (const p of sb.planos) for (const [k, d] of (p.pessoas || []).entries()) {
  if (!d.movs) continue;
  const pe = criarPessoa(THREE, d.variante, d.extra || {});
  const tr = trajetoria(THREE, d.movs, d.giros || [], d.yaw0 ?? 0);
  const t0 = p.t0 - 1.5, t1 = p.t0 + p.quadros / FPS + 0.1;          // mesma janela de producao/cenas.js (montarPessoas)
  const mc = marcha(THREE, pe, tr, { t0, t1, y: () => 0, cadencia: d.cadencia });
  const pous = []; let prev = [false, false];
  for (let t = t0 + 0.05; t <= t1 - 0.1; t += 1 / 240) {
    mc.pose(t).pes.forEach((q, i) => { if (prev[i] && !q.emBalanco) pous.push(+t.toFixed(3)); prev[i] = q.emBalanco; });
  }
  out[`${p.id}#${k}`] = { t0: p.t0, t1: +(p.t0 + p.quadros / FPS).toFixed(3), variante: d.variante, pousos: pous };
}
process.stdout.write(JSON.stringify(out));
