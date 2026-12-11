// EP05 v6 — TESTES MÉTRICOS DE ANIMAÇÃO dos personagens (Node; mesmo código das cenas: personagem.js + atuacao.js + objetos.js).
// Avalia TODOS os quadros dos planos com personagem de um storyboard resolvido (produção ou teste isolado) e mede:
//   comprimento dos membros · limites articulares · alcance · contato mão-objeto (posição e orientação) · interpenetração
//   membro×tronco, mão×cabeça e corpo×paredes/vidro · pés plantados (deslize e altura) · equilíbrio · saltos de pose (no
//   plano e nos cortes) · mudança abrupta de expressão · coerência do olhar · tempo sem piscar · mãos/rosto em quadro e na área
//   segura · silhueta (aviso). Tolerâncias e justificativas: docs/v6/03_testes_animacao.md.
// NÃO mede naturalidade nem qualidade artística: isso é da revisão humana.
// Uso: node medir.mjs <storyboard_resolvido.json> [saida.json] [--mutacao nome]
import * as THREE from '/home/user/videos/infra_v2/motor/node_modules/three/build/three.module.js';
import { criarPersonagem } from '/home/user/videos/episodio_05_chuveiro/modelos/personagem.js';
import { avaliar, CURVAS } from '/home/user/videos/episodio_05_chuveiro/modelos/atuacao.js';
import { frameRegistro } from '/home/user/videos/episodio_05_chuveiro/modelos/objetos.js';
import { LIMITES } from '/home/user/videos/episodio_05_chuveiro/modelos/rig.js';
import fs from 'fs';

export const TOL = {
  comprimento_mm: 1.0, flexao_folga_grau: 0.5, alcance_excesso_cm: 2.0,
  contato_pos_mm: 5.0, contato_orient_grau: 6.0,
  penetra_tronco_cm: 1.0, penetra_tronco_declarado_cm: 2.5, penetra_cabeca_cm: 0.5, parede_cm: 0.5,
  pe_deslize_mm: 1.0, pe_altura_mm: 1.0, equilibrio_cm: 8.0,
  salto_cm_quadro: 8.0, salto_reflexo_cm_quadro: 15.0, corte_cm: 2.0,
  expressao_quadro: 0.15, expressao_reflexo_quadro: 0.5, olhar_cone_grau: 55, olhar_seg: 0.3, piscar_max_s: 6.0,
};
const sm = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }, lerp = (a, b, k) => a + (b - a) * k;
function K(ch, t, padrao = 0, lin = false) {          // mesma interpolação de producao/cenas.js
  if (!ch || !ch.length) return padrao; if (t <= ch[0][0]) return ch[0][1];
  for (let i = 0; i + 1 < ch.length; i++) { const [t0, a] = ch[i], [t1, b] = ch[i + 1];
    if (t <= t1) { if (typeof a === 'string' || typeof b === 'string' || a === null || b === null) return t < t1 ? a : b;
      const u = (t - t0) / Math.max(1e-6, t1 - t0), k = lin ? Math.min(1, Math.max(0, u)) : sm(u);
      if (Array.isArray(a)) return a.map((x, j) => lerp(x, b[j], k));
      if (typeof a === 'object') { const o = {}; for (const c in a) o[c] = Array.isArray(a[c]) ? a[c].map((x, j) => lerp(x, b[c][j], k)) : lerp(a[c], b[c], k); return o; }
      return lerp(a, b, k); } }
  return ch[ch.length - 1][1];
}
const tempoAcao = (p, t) => p.retomada ? p.retomada.de + (t - p.t0) * (p.retomada.ritmo ?? 1) : (p.inicio_acao != null ? p.inicio_acao + (t - p.t0) : t);
function segDist(p1, q1, p2, q2) {
  const d1 = q1.clone().sub(p1), d2 = q2.clone().sub(p2), r = p1.clone().sub(p2); const a = d1.dot(d1), e = d2.dot(d2), f = d2.dot(r);
  let s, t; const c = d1.dot(r), b = d1.dot(d2), den = a * e - b * b;
  s = den > 1e-12 ? Math.min(1, Math.max(0, (b * f - c * e) / den)) : 0; t = e > 1e-12 ? (b * s + f) / e : 0;
  if (t < 0) { t = 0; s = Math.min(1, Math.max(0, -c / a)); } else if (t > 1) { t = 1; s = Math.min(1, Math.max(0, (b - c) / a)); }
  return p1.clone().addScaledVector(d1, s).distanceTo(p2.clone().addScaledVector(d2, t));
}
// janelas de contato com objeto: chave de mão ref obj → de (t0 + dur) até a próxima chave dessa mão
function janelasContato(part) {
  const js = [];
  (part.maos || []).forEach((ks, i) => ks.forEach((k, j) => { if (k[2]?.ref === 'obj') js.push({ i, de: k[0] + k[1], ate: ks[j + 1] ? ks[j + 1][0] : part.fim ?? 1e9, alvo: k[2] }); }));
  return js;
}
const emPasso = (part, i, t) => (part.pes?.passos || []).some(([a, b, k]) => k === i && t > a - 1e-6 && t < b + 1e-6);
const declarado = (part, i, t) => (part.contatoCorpo || []).some(([a, b, k]) => (k === i || k === -1) && t >= a && t <= b);
const NJ = ['mao0', 'mao1', 'cotovelo0', 'cotovelo1', 'cabeca', 'pelve', 'joelho0', 'joelho1'];
const reflexo = (part, t) => (part.choque || []).some(([a, d]) => t >= a - 0.05 && t <= a + d + 0.4) || (part.reflexo || []).some(([a, b]) => t >= a && t <= b);
const mostrar = (part, i, t) => (part.mostrar || []).some(([a, b, k]) => (k === i) && t >= a && t <= b);

export function medir(sb, opcoes = {}) {
  const fps = sb.fps || 30, res = { planos: {}, cortes: [], falhas: [], avisos: [] };
  const pvs = { banhista: criarPersonagem(THREE, 'banhista'), eletricista: criarPersonagem(THREE, 'eletricista') };
  const cam = new THREE.PerspectiveCamera(40, 9 / 16, 0.005, 50);
  const papeis = [['personagem', 'banhista'], ['banhista', 'banhista'], ['eletricista', 'eletricista']];
  const ultimoQuadro = {};
  for (const p of sb.planos) {
    if (p.id === '_cauda') continue;
    for (const [papel, variante] of papeis) {
      const part = p[papel]; if (!part || !part.pes) continue;
      const pv = pvs[variante], D = pv.D, E = p.estado || {};
      if (opcoes.impurezaProposital && !pv._embrulhado) { const orig = pv.posar; let ant = null; pv._embrulhado = true;
        pv.posar = est => { orig(est); const nq = pv.esqueleto.pescoco.quaternion; if (ant) nq.slerp(ant, 0.3); ant = nq.clone(); pv.esqueleto.raiz.updateMatrixWorld(true); }; }
      const objetos = { registro: tt => frameRegistro(THREE, K(E.registro, tt, 0)), camera: tt => ({ pos: p.camera_olhar ? K(p.camera_olhar, tt, [0, 1.5, 2]) : cam.position.toArray(), quat: new THREE.Quaternion() }) };
      const R = { quadros: 0, comprimento_max_mm: 0, flexao_cot_max: 0, flexao_joelho_max: 0, desvio_punho_max: 0, alcance_exc_max_cm: 0,
                  contato_pos_max_mm: 0, contato_orient_max: 0, contato_quadros: 0, penetra_tronco_max_cm: 0, penetra_cabeca_max_cm: 0, parede_max_cm: 0,
                  pe_deslize_max_mm: 0, pe_altura_max_mm: 0, equilibrio_max_cm: 0, salto_max_cm: 0, expr_max: 0, olhar_fora_max_s: 0, sem_piscar_max_s: 0,
                  mao_fora_area: 0, rosto_fora: 0, silhueta_aviso: 0 };
      const F = (msg) => res.falhas.push(`${p.id}/${papel}: ${msg}`);
      let prev = null, prevPes = null, prevRosto = null, olharFora = 0, ultPisc = null, ultimaPiscada = tempoAcao(p, p.q0 / fps);
      const cont = janelasContato(part);
      for (let q = p.q0; q < p.q1; q++) {
        const tg = q / fps, t = tempoAcao(p, tg);
        // câmera do plano (para enquadramento)
        if (p.camera) { const ch = p.camera.chaves; const c = K(ch.map(([ti, c]) => [ti, { pos: c.pos, alvo: c.alvo }]), p.retomada || p.camera_tempo_acao ? t : tg, null, p.camera.curva === 'linear');
          cam.fov = p.camera.fov ?? 40; cam.updateProjectionMatrix(); cam.position.set(...c.pos); cam.lookAt(...c.alvo); cam.updateMatrixWorld(true); }
        const est = avaliar(THREE, part, t, objetos); if (opcoes.mutarEstado) opcoes.mutarEstado(est, p, t);
        pv.posar(est); if (opcoes.aposPosar) { opcoes.aposPosar(pv, p, t); pv.recalcular(); } const A = pv.ancoras; R.quadros++;
        // 1. comprimentos
        for (let i = 0; i < 2; i++) {
          const L = [[A['ombro' + i], A['cotovelo' + i], D.braco], [A['cotovelo' + i], A['punho' + i], D.antebraco], [A['quadril' + i], A['joelho' + i], D.coxa], [A['joelho' + i], A['tornozelo' + i], D.canela]];
          for (const [a, b, l] of L) R.comprimento_max_mm = Math.max(R.comprimento_max_mm, Math.abs(a.distanceTo(b) - l) * 1000);
        }
        // 2. limites e alcance (diagnóstico do solver)
        const flex = (a, o, b) => 180 - a.clone().sub(o).angleTo(b.clone().sub(o)) * 180 / Math.PI;
        for (let i = 0; i < 2; i++) { R.flexao_cot_max = Math.max(R.flexao_cot_max, flex(A['ombro' + i], A['cotovelo' + i], A['punho' + i]));
          R.flexao_joelho_max = Math.max(R.flexao_joelho_max, flex(A['quadril' + i], A['joelho' + i], A['tornozelo' + i])); }
        pv.diag.bracos.forEach((b, i) => { const dp = (b.desvioPedido ?? 0) * 180 / Math.PI; if (dp > R.desvio_punho_max) R.punho_onde = `mão ${i} t=${t.toFixed(2)}`; R.desvio_punho_max = Math.max(R.desvio_punho_max, dp); R.alcance_exc_max_cm = Math.max(R.alcance_exc_max_cm, b.excesso * 100); });
        // 3. contato com objeto: punho no alvo e orientação da mão (só com a transição completa)
        for (const j of cont) {
          if (t < j.de + 1e-6 || t >= j.ate) continue;
          const o = objetos[j.alvo.obj](t); const alvoP = new THREE.Vector3(...o.pos).add(new THREE.Vector3(...j.alvo.p).applyQuaternion(o.quat));
          const sd = j.i ? 1 : -1, yW = new THREE.Vector3(...j.alvo.dedos).applyQuaternion(o.quat).normalize().negate();
          const pal = new THREE.Vector3(...j.alvo.palma).applyQuaternion(o.quat); pal.addScaledVector(yW, -pal.dot(yW)).normalize();
          const xW = pal.multiplyScalar(-sd), zW = new THREE.Vector3().crossVectors(xW, yW).normalize(); xW.crossVectors(yW, zW).normalize();
          const qEsp = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xW, yW, zW));
          const ep = A['punho' + j.i].distanceTo(alvoP) * 1000; const eo = A['maoQ' + j.i].angleTo(qEsp) * 180 / Math.PI;
          R.contato_pos_max_mm = Math.max(R.contato_pos_max_mm, ep); R.contato_orient_max = Math.max(R.contato_orient_max, eo); R.contato_quadros++;
        }
        // 4. interpenetração: antebraço/mão × tronco; mão × cabeça; corpo × paredes do box e vidro
        // tronco = cilindro ELÍPTICO (semi-eixos 0,19 × 0,12 m · s: largura × profundidade do torno), no referencial do peito
        const Ep = pv.esqueleto, qP = new THREE.Quaternion(); Ep.peito.getWorldQuaternion(qP); const qI = qP.clone().invert();
        const penTronco = (pt, r) => { const l = pt.clone().sub(A.lombar).applyQuaternion(qI), h = A.pescoco.clone().sub(A.lombar).applyQuaternion(qI).y;
          if (l.y < 0.05 || l.y > h + 0.02) return 0; const a = 0.19 * pv.s + r, b = 0.12 * pv.s + r, re = Math.hypot(l.x / a, l.z / b); return re < 1 ? (1 - re) * Math.min(a, b) : 0; };
        for (let i = 0; i < 2; i++) {
          let pmax = 0; for (let k = 0; k <= 6; k++) { const u = k / 6; pmax = Math.max(pmax, penTronco(A['cotovelo' + i].clone().lerp(A['punho' + i], u), 0.045 * pv.s)); }
          pmax = Math.max(pmax, penTronco(A['mao' + i], 0.03 * pv.s), penTronco(A['cotovelo' + i], 0.043 * pv.s));
          const pen = pmax * 100; const lim = declarado(part, i, t) ? TOL.penetra_tronco_declarado_cm : TOL.penetra_tronco_cm;
          if (pen > lim) { R._penTr = (R._penTr || 0) + 1; R.tronco_onde = `mão ${i} t=${t.toFixed(2)} ${pen.toFixed(1)} cm${declarado(part, i, t) ? ' (contato declarado)' : ''}`; } R.penetra_tronco_max_cm = Math.max(R.penetra_tronco_max_cm, declarado(part, i, t) ? 0 : pen);
          const pc = Math.max(0, D.rh * 0.95 + 0.025 - A['mao' + i].distanceTo(A.cabeca)) * 100;
          if (!declarado(part, i, t)) R.penetra_cabeca_max_cm = Math.max(R.penetra_cabeca_max_cm, pc);
        }
        if (p.cena === 'banheiro') {
          // raio real de cada parte (palma 4 cm, cotovelo 4,5 cm, joelho 6,5 cm, cabeça rh, pelve/bermuda 15 cm)
          const pts = [[A.mao0, 0.04], [A.mao1, 0.04], [A.cotovelo0, 0.045], [A.cotovelo1, 0.045], [A.cabeca, D.rh], [A.pelve, 0.15], [A.joelho0, 0.065], [A.joelho1, 0.065]];
          for (const [v, r] of pts) { const pz = (-0.62 + r) - v.z, px = (-0.78 + r) - v.x;
            if (Math.max(pz, px) * 100 > R.parede_max_cm) R.parede_onde = `t=${t.toFixed(2)}`; R.parede_max_cm = Math.max(R.parede_max_cm, Math.max(pz, px) * 100); }
        }
        // 5. pés plantados (fora de passo): não deslizam e ficam no chão
        const pes = [A.tornozelo0.clone(), A.tornozelo1.clone()];
        if (prevPes) for (let i = 0; i < 2; i++) if (!emPasso(part, i, t) && !emPasso(part, i, t - 1 / fps)) {
          R.pe_deslize_max_mm = Math.max(R.pe_deslize_max_mm, pes[i].distanceTo(prevPes[i]) * 1000);
          R.pe_altura_max_mm = Math.max(R.pe_altura_max_mm, Math.abs(pes[i].y - D.tornozelo) * 1000);
        }
        // 6. equilíbrio: pelve projetada perto do segmento entre os pés
        const pe0 = pes[0].clone().setY(0), pe1 = pes[1].clone().setY(0), pl = A.pelve.clone().setY(0);
        const ab = pe1.clone().sub(pe0), kk = Math.max(0, Math.min(1, pl.clone().sub(pe0).dot(ab) / Math.max(1e-9, ab.lengthSq())));
        R.equilibrio_max_cm = Math.max(R.equilibrio_max_cm, Math.max(0, pl.distanceTo(pe0.clone().addScaledVector(ab, kk)) - 0.04) * 100);
        // 7. saltos de pose dentro do plano (todas as juntas)
        const J = NJ.map(k => A[k].clone());
        if (prev) { const ds = J.map((v, k) => v.distanceTo(prev[k])), m = Math.max(...ds) * 100; if (m > R.salto_max_cm) R.salto_onde = `${NJ[ds.indexOf(Math.max(...ds))]} t=${t.toFixed(2)}`; R.salto_max_cm = Math.max(R.salto_max_cm, m);
          if (m > (reflexo(part, t) ? TOL.salto_reflexo_cm_quadro : TOL.salto_cm_quadro)) { R._salto = (R._salto || 0) + 1; (R.saltos = R.saltos || []).length < 6 && R.saltos.push(`${NJ[ds.indexOf(Math.max(...ds))]}@${t.toFixed(2)}:${m.toFixed(1)}`); } }
        // 8. expressão: mudança por quadro (pálpebra fora: piscar é intencional e rápido)
        const ro = est.rosto; if (prevRosto) { const dm = Math.max(Math.abs(ro.sorriso - prevRosto.sorriso), Math.abs(ro.boca - prevRosto.boca), ...[0, 1].map(k => Math.abs(ro.sobrancelha[k] - prevRosto.sobrancelha[k])));
          if (reflexo(part, t)) R.expr_reflexo_max = Math.max(R.expr_reflexo_max ?? 0, dm); else R.expr_max = Math.max(R.expr_max, dm); }
        // 9. olhar: alvo dos olhos dentro do cone que os olhos alcançam a partir da frente da cabeça
        const al = new THREE.Vector3(...est.olhar), dir = al.clone().sub(A.cabeca).normalize(), ang = dir.angleTo(A.frenteCabeca) * 180 / Math.PI;
        olharFora = ang > TOL.olhar_cone_grau ? olharFora + 1 / fps : 0; if (olharFora > R.olhar_fora_max_s) R.olhar_onde = `t=${t.toFixed(2)} ${ang.toFixed(0)}°`; R.olhar_fora_max_s = Math.max(R.olhar_fora_max_s, olharFora);
        // 10. piscar: tempo máximo sem piscar
        if (est._info.pis > 0.5) ultimaPiscada = t; R.sem_piscar_max_s = Math.max(R.sem_piscar_max_s, t - ultimaPiscada);
        // 11. enquadramento: rosto e mãos "mostradas" dentro do quadro e da área segura; silhueta (mão sobre o tronco: aviso)
        const jan = p.janela_enquadramento; const naJanela = !jan || (t >= jan[0] && t < jan[1]);
        if (p.camera && p.verificar_enquadramento !== false && naJanela) {
          const sc = v => { const w = v.clone().project(cam); return [(w.x + 1) / 2, (1 - w.y) / 2, w.z]; };
          if (p.rosto_em_quadro && (!p.rosto_janelas || p.rosto_janelas.some(([a, b]) => t >= a && t <= b))) { R._rostoQ = (R._rostoQ || 0) + 1; const cv = cam.position.clone().sub(A.cabeca).normalize(); if (cv.dot(A.frenteCabeca) < Math.cos(100 * Math.PI / 180)) { R.rosto_costas = (R.rosto_costas || 0) + 1; R.costas_onde = R.costas_onde || `t=${t.toFixed(2)}`; } const [x, y, z] = sc(A.cabeca); if (x < 0 || x > 1 || y < 0 || y > 1 || z > 1) { R.rosto_fora++; R.rosto_onde = (R.rosto_onde || `de t=${t.toFixed(2)}`).split(' até')[0] + ` até t=${t.toFixed(2)} (x=${x.toFixed(2)} y=${y.toFixed(2)})`; } }
          for (let i = 0; i < 2; i++) if (mostrar(part, i, t)) {
            const [x, y] = sc(A['mao' + i]); if (x < 0.06 || x > 0.94 || y < 0.06 || y > 0.86) R.mao_fora_area++;
            const [tx, ty] = sc(A.peito), [lx, ly] = sc(A.lombar); if (Math.abs(x - (tx + lx) / 2) < 0.06 && y > Math.min(ty, ly) && y < Math.max(ty, ly)) R.silhueta_aviso++;
          }
        }
        prev = J; prevPes = pes; prevRosto = { sorriso: ro.sorriso, boca: ro.boca, sobrancelha: ro.sobrancelha.slice() };
        if (q === p.q1 - 1) ultimoQuadro[papel] = { p, J, part, E };
        if (q === p.q0 && ultimoQuadro[papel] && ultimoQuadro[papel].p.cena === p.cena && p.transicao_entrada === 'corte' && !p.retomada && !ultimoQuadro[papel].p.retomada) {
          // continuidade no corte: a pose do plano anterior AVALIADA NO MESMO INSTANTE (sua partitura e seu estado) × a deste plano.
          // Isola a descontinuidade de DADOS do movimento natural entre dois quadros.
          const U = ultimoQuadro[papel], Ea = U.E;
          const obA = { registro: tt => frameRegistro(THREE, K(Ea.registro, tt, 0)), camera: objetos.camera };
          pv.posar(avaliar(THREE, U.part, tempoAcao(U.p, tg), obA)); const JA = NJ.map(k => pv.ancoras[k].clone());
          pv.posar(est);
          const m = Math.max(...J.map((v, k) => v.distanceTo(JA[k]))) * 100;
          res.cortes.push({ de: ultimoQuadro[papel].p.id, para: p.id, papel, salto_cm: +m.toFixed(2) });
          if (m > TOL.corte_cm) F(`salto de ${m.toFixed(1)} cm no corte ${ultimoQuadro[papel].p.id}→${p.id}`);
        }
      }
      // pureza (o motor renderiza fora de ordem): 3 quadros do plano reavaliados depois de um quadro distante
      if (!opcoes.semPureza) {
        const snap = () => { const o = []; pv.grupo.updateMatrixWorld(true); pv.grupo.traverse(m => { if (m.isMesh) o.push(...m.matrixWorld.elements); }); return o; };
        let dmax = 0;
        for (const f of [0.2, 0.5, 0.8]) {
          const q = p.q0 + Math.floor(f * (p.q1 - p.q0)), t = tempoAcao(p, q / fps), tl = tempoAcao(p, (p.q1 - 1 - (q - p.q0)) / fps);
          pv.posar(avaliar(THREE, part, tl, objetos)); pv.posar(avaliar(THREE, part, t, objetos)); const a = snap();
          pv.posar(avaliar(THREE, part, t, objetos)); const b = snap();
          dmax = Math.max(dmax, ...a.map((x, k) => Math.abs(x - b[k])));
        }
        R.impureza = dmax; if (dmax > 1e-9) F(`pose depende do quadro anterior (diferença ${dmax.toExponential(1)})`);
      }
      // veredito por plano
      if (R.comprimento_max_mm > TOL.comprimento_mm) F(`comprimento de membro varia ${R.comprimento_max_mm.toFixed(2)} mm`);
      if (R.flexao_cot_max > LIMITES.cotovelo_flexao_max * 180 / Math.PI + TOL.flexao_folga_grau) F(`cotovelo além do limite (${R.flexao_cot_max.toFixed(1)}°)`);
      if (R.flexao_joelho_max > LIMITES.joelho_flexao_max * 180 / Math.PI + TOL.flexao_folga_grau) F(`joelho além do limite`);
      if (R.desvio_punho_max > LIMITES.desvio_punho * 180 / Math.PI + TOL.flexao_folga_grau) F(`punho pedido além do limite (${R.desvio_punho_max.toFixed(1)}° em ${R.punho_onde}): orientação da mão desviada`);
      if (R.alcance_exc_max_cm > TOL.alcance_excesso_cm) F(`alvo de mão fora do alcance (${R.alcance_exc_max_cm.toFixed(1)} cm além)`);
      if (R.contato_pos_max_mm > TOL.contato_pos_mm) F(`perda de contato mão-objeto (${R.contato_pos_max_mm.toFixed(1)} mm)`);
      if (R.contato_orient_max > TOL.contato_orient_grau) F(`orientação da mão desviada na manipulação (${R.contato_orient_max.toFixed(1)}°)`);
      if (R._penTr) F(`mão/antebraço dentro do tronco em ${R._penTr} quadro(s) (máx ${R.penetra_tronco_max_cm.toFixed(1)} cm; último: ${R.tronco_onde})`);
      if (R.penetra_cabeca_max_cm > TOL.penetra_cabeca_cm) F(`mão dentro da cabeça (${R.penetra_cabeca_max_cm.toFixed(1)} cm)`);
      if (R.parede_max_cm > TOL.parede_cm) F(`corpo atravessa parede (${R.parede_max_cm.toFixed(1)} cm; ${R.parede_onde})`);
      if (R.pe_deslize_max_mm > TOL.pe_deslize_mm) F(`pé plantado desliza ${R.pe_deslize_max_mm.toFixed(1)} mm/quadro`);
      if (R.pe_altura_max_mm > TOL.pe_altura_mm) F(`pé plantado fora do chão (${R.pe_altura_max_mm.toFixed(1)} mm)`);
      if (R.equilibrio_max_cm > TOL.equilibrio_cm) F(`pelve fora da base de apoio (${R.equilibrio_max_cm.toFixed(1)} cm)`);
      if (R._salto) F(`salto de pose em ${R._salto} quadro(s) (máx ${R.salto_max_cm.toFixed(1)} cm/quadro: ${R.salto_onde}; ${R.saltos.join(' ')})`);
      if (R.expr_max > TOL.expressao_quadro) F(`mudança abrupta de expressão (${R.expr_max.toFixed(2)}/quadro)`);
      if ((R.expr_reflexo_max ?? 0) > TOL.expressao_reflexo_quadro) F(`mudança de expressão além do reflexo declarado (${R.expr_reflexo_max.toFixed(2)}/quadro)`);
      if (R.olhar_fora_max_s > TOL.olhar_seg) F(`olhar incoerente: alvo fora do alcance dos olhos por ${R.olhar_fora_max_s.toFixed(2)} s (${R.olhar_onde})`);
      if (R.sem_piscar_max_s > TOL.piscar_max_s) F(`${R.sem_piscar_max_s.toFixed(1)} s sem piscar (expressão congelada)`);
      if (R.mao_fora_area) F(`gesto fora da área segura em ${R.mao_fora_area} quadro(s)`);
      if (R.rosto_costas > 0.25 * (R._rostoQ || R.quadros)) F(`rosto de costas para a câmera em ${R.rosto_costas} de ${R._rostoQ || R.quadros} quadros (a partir de ${R.costas_onde})`);
      if (R.rosto_fora) F(`rosto fora do quadro em ${R.rosto_fora} quadro(s) ${R.rosto_onde}`);
      if (R.silhueta_aviso) res.avisos.push(`${p.id}/${papel}: gesto sobre o tronco na silhueta em ${R.silhueta_aviso} quadro(s)`);
      for (const k in R) if (typeof R[k] === 'number') R[k] = +R[k].toFixed(2);
      res.planos[p.id + '/' + papel] = R;
    }
  }
  res.passou = res.falhas.length === 0;
  return res;
}

// ------------------------------------------------------------------------------------------------ CLI + controles negativos
if (process.argv[1] && process.argv[1].endsWith('medir.mjs')) {
  const sb = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  const r = medir(sb);
  if (process.argv[3] && !process.argv[3].startsWith('--')) fs.writeFileSync(process.argv[3], JSON.stringify(r, null, 1));
  const linhas = Object.fromEntries(Object.entries(r.planos).map(([k, v]) => [k, { q: v.quadros, comp: v.comprimento_max_mm, cot: v.flexao_cot_max, punho: v.desvio_punho_max, alc: v.alcance_exc_max_cm, ctPos: v.contato_pos_max_mm, ctOr: v.contato_orient_max, tronco: v.penetra_tronco_max_cm, parede: v.parede_max_cm, pe: v.pe_deslize_max_mm, equil: v.equilibrio_max_cm, salto: v.salto_max_cm, expr: v.expr_max, olhar: v.olhar_fora_max_s, piscar: v.sem_piscar_max_s }]));
  console.table(linhas);
  console.log(r.cortes.length ? r.cortes : '(sem cortes na mesma cena com personagem)');
  console.log(r.passou ? 'PASSOU' : 'FALHAS:\n  ' + r.falhas.join('\n  '));
  if (r.avisos.length) console.log('AVISOS:\n  ' + r.avisos.join('\n  '));
}
