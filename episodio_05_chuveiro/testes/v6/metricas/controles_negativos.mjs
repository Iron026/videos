// EP05 v6 — CONTROLES NEGATIVOS dos testes métricos de animação: cada defeito introduzido de propósito tem de ser REPROVADO
// pela métrica correspondente (e só por ela se espera a mensagem indicada). Base: storyboards resolvidos dos testes isolados.
// Uso: node controles_negativos.mjs   (sai com código 1 se algum controle não reprovar)
import * as THREE from '/home/user/videos/infra_v2/motor/node_modules/three/build/three.module.js';
import { medir } from './medir.mjs';
import fs from 'fs';
const V6 = '/home/user/videos/episodio_05_chuveiro/testes/v6/';
const carregar = (n, so = 'frontal') => { const sb = JSON.parse(fs.readFileSync(V6 + n + '/medida_sb.json', 'utf8')); sb.planos = sb.planos.filter(p => p.id === so || p.id.startsWith('camera') && so === 'camera'); return sb; };
const janela = (a, b) => (p, t) => t >= a && t <= b;
const casos = [
  ['comprimento de membro', 'comprimento', 'T02_registro', {}, { aposPosar: (pv) => { pv.esqueleto.mao[0].position.y -= 0.03; } }],
  ['cotovelo além do limite', 'cotovelo além', 'T02_registro', {}, { aposPosar: (pv) => { pv.esqueleto.antebraco[0].quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -1.2)); } }],
  ['alvo fora do alcance', 'fora do alcance', 'T02_registro', {}, { mutarEstado: (e, p, t) => { if (t > 19.0 && t < 19.3) e.pose.bracos[1].alvo.x += 0.5; } }],
  ['perda de contato', 'perda de contato', 'T02_registro', {}, { mutarEstado: (e, p, t) => { if (t > 19.9 && t < 20.4) e.pose.bracos[0].alvo.z += 0.02; } }],
  ['orientação da mão na manipulação', 'orientação da mão desviada na manipulação', 'T02_registro', {}, { mutarEstado: (e, p, t) => { if (t > 19.9 && t < 20.4) e.pose.bracos[0].orient.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0.35)); } }],
  ['mão dentro do tronco', 'dentro do tronco', 'T01_neutro', {}, { aposPosar: (pv) => { const E = pv.esqueleto, S = pv.solver; const om = S.pMundo(E.braco[0]), c = S.pMundo(E.peito).add(new THREE.Vector3(0, -0.05, 0)); const d = c.clone().sub(om).normalize(); S.porMundo(E.braco[0], S.base(d.clone().negate(), new THREE.Vector3(0, 0, 1))); E.antebraco[0].quaternion.identity(); E.mao[0].quaternion.identity(); E.raiz.updateMatrixWorld(true); } }],
  ['mão dentro da cabeça', 'dentro da cabeça', 'T01_neutro', {}, { mutarEstado: (e, p, t) => { if (t > 2 && t < 2.5) { e.pose.bracos[0].alvo.set(0, 1.58, 0.1); } } }],
  ['corpo atravessa parede', 'atravessa parede', 'T01_neutro', {}, { mutarEstado: (e) => { e.pose.raiz.z = -0.5; e.pose.pes.forEach(f => { f.z = -0.5; }); } }],
  ['pé plantado desliza', 'desliza', 'T01_neutro', {}, { mutarEstado: (e, p, t) => { e.pose.pes[0].x += 0.01 * Math.sin(t * 9); } }],
  ['pé fora do chão', 'fora do chão', 'T01_neutro', {}, { mutarEstado: (e, p, t) => { if (t > 1) e.pose.pes[1].y = 0.02; } }],
  ['pelve fora da base', 'base de apoio', 'T01_neutro', {}, { mutarEstado: (e) => { e.pose.pelve.dx += 0.3; } }],
  ['salto de pose', 'salto de pose', 'T01_neutro', {}, { mutarEstado: (e, p, t) => { if (Math.abs(t - 2.5) < 0.02) e.pose.bracos[0].alvo.y += 0.3; } }],
  ['mudança abrupta de expressão', 'abrupta de expressão', 'T01_neutro', {}, { mutarEstado: (e, p, t) => { if (Math.abs(t - 2.5) < 0.02) e.rosto.sorriso = -1; } }],
  ['olhar incoerente', 'olhar incoerente', 'T01_neutro', {}, { mutarEstado: (e, p, t) => { if (t > 1 && t < 2) e.olhar = [0, 1.55, -3]; } }],
  ['sem piscar', 'sem piscar', 'T08_banho_feliz', { sem: true }, { mutarEstado: (e) => { e._info.pis = 0; } }],
  ['gesto fora da área segura', 'área segura', 'T09_chamada', { camera: true }, { mutarEstado: (e, p, t) => { if (t > 141.4 && t < 142.0) e.pose.bracos[0].alvo.x -= 0.6; } }],
  ['rosto fora do quadro', 'rosto fora', 'T09_chamada', { camera: true }, { mutarEstado: (e) => { e.pose.raiz.x += 1.5; e.pose.pes.forEach(f => { f.x += 1.5; }); } }],
];
let ok = 0; const linhas = [];
for (const [nome, chave, teste, opt, mut] of casos) {
  const sb = carregar(teste, opt.camera ? 'camera' : 'frontal');
  const r = medir(sb, Object.assign({ semPureza: true }, mut));
  const reprovou = r.falhas.some(f => f.includes(chave));
  linhas.push(`${reprovou ? 'REPROVOU (ok)' : 'NÃO REPROVOU (FALHA DO TESTE)'}  ${nome}`); if (reprovou) ok++;
}
// corte: dois planos da mesma cena com a raiz deslocada 30 cm no corte
{ const sb = carregar('T01_neutro'); const a = sb.planos[0]; const b = JSON.parse(JSON.stringify(a));
  a.q1 = a.q0 + 60; a.quadros = 60; b.q0 = a.q1; b.id = 'B'; b.transicao_entrada = 'corte'; b.personagem = JSON.parse(JSON.stringify(a.personagem));
  b.personagem.pes.ini = b.personagem.pes.ini.map(f => [f[0] + 0.3, f[1], f[2]]); sb.planos = [a, b];
  const r = medir(sb, { semPureza: true }); const rep = r.falhas.some(f => f.includes('no corte')); linhas.push(`${rep ? 'REPROVOU (ok)' : 'NÃO REPROVOU (FALHA DO TESTE)'}  salto de posição no corte`); if (rep) ok++; }
// pureza: estado herdado de propósito
{ const sb = carregar('T01_neutro'); const r = medir(sb, { impurezaProposital: true });
  const rep = r.falhas.some(f => f.includes('quadro anterior')); linhas.push(`${rep ? 'REPROVOU (ok)' : 'NÃO REPROVOU (FALHA DO TESTE)'}  pose dependente do quadro anterior`); if (rep) ok++; }
console.log(linhas.join('\n')); const total = casos.length + 2;
console.log(`${ok}/${total} controles negativos reprovaram`);
fs.writeFileSync(V6 + 'metricas/controles_negativos.json', JSON.stringify({ reprovaram: ok, total, linhas }, null, 1));
process.exit(ok === total ? 0 : 1);
