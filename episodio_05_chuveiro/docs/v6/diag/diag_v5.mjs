// Diagnóstico quantitativo da animação dos personagens na prévia v5 (cópia instrumentada; NÃO altera o projeto)
import * as THREE from '/home/user/videos/infra_v2/motor/node_modules/three/build/three.module.js';
import { criarPersonagem } from './personagem_v5.js';
import { expressaoEm } from './expressoes.js';
import fs from 'fs';
const sb = JSON.parse(fs.readFileSync('/home/user/videos/episodio_05_chuveiro/producao/storyboard_resolvido.json', 'utf8'));
const sm = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }, lerp = (a, b, k) => a + (b - a) * k;
function K(ch, t, padrao = 0) {
  if (!ch || !ch.length) return padrao; if (t <= ch[0][0]) return ch[0][1];
  for (let i = 0; i + 1 < ch.length; i++) { const [t0, a] = ch[i], [t1, b] = ch[i + 1];
    if (t <= t1) { if (typeof a === 'string' || typeof b === 'string' || a === null || b === null) return t < t1 ? a : b;
      const k = sm((t - t0) / Math.max(1e-6, t1 - t0)); if (Array.isArray(a)) return a.map((x, j) => lerp(x, b[j], k)); return lerp(a, b, k); } }
  return ch[ch.length - 1][1];
}
function dirigir(pv, d, t) {
  const ex = expressaoEm(d.expressoes, t);
  const maos = [0, 1].map(i => { const k = d['mao' + i]; if (!k) return null; const v = K(k, t, null); return v && v.length ? v : null; });
  const gestos = [0, 1].map(i => K(d['gesto' + i], t, 'aberta')); const ol = d.olhar ? K(d.olhar, t, null) : null;
  pv.posar(Object.assign({}, ex, { t, raiz: K(d.raiz, t, [0, 0, 0]), yaw: K(d.yaw, t, 0), inclina: K(d.inclina, t, 0), lateral: K(d.lateral, t, 0), torcao: K(d.torcao, t, 0),
    agacha: K(d.agacha, t, 0), cabeca: K(d.cabeca, t, [0, 0, 0]), olhar: ol && ol.length ? ol : null, pesoOlharCabeca: d.pesoOlhar ?? 0.6, maos, gestos, choque: K(d.choque, t, 0) }));
  return ex;
}
const segDist = (p1, q1, p2, q2) => { // distância entre segmentos 3D
  const d1 = q1.clone().sub(p1), d2 = q2.clone().sub(p2), r = p1.clone().sub(p2); const a = d1.dot(d1), e = d2.dot(d2), f = d2.dot(r);
  let s, t; const c = d1.dot(r), b = d1.dot(d2), den = a * e - b * b;
  s = den > 1e-12 ? Math.min(1, Math.max(0, (b * f - c * e) / den)) : 0; t = (b * s + f) / e;
  if (t < 0) { t = 0; s = Math.min(1, Math.max(0, -c / a)); } else if (t > 1) { t = 1; s = Math.min(1, Math.max(0, (b - c) / a)); }
  return p1.clone().addScaledVector(d1, s).distanceTo(p2.clone().addScaledVector(d2, t)); };
const ang = (a, o, b) => THREE.MathUtils.radToDeg(a.clone().sub(o).angleTo(b.clone().sub(o)));
const res = {};
for (const [papel, cena] of [['personagem', 'banhista'], ['banhista', 'banhista'], ['eletricista', 'eletricista']]) {
  const pv = criarPersonagem(THREE, cena); const D = pv.D;
  for (const p of sb.planos) {
    const d = p[papel]; if (!d) continue;
    const r = res[p.id + ':' + papel] = { quadros: p.quadros, inalcancavel: 0, excesso_max_cm: 0, erro_mao_max_cm: 0, cotovelo_travado: 0, cotovelo_min: 999, antebraco_no_tronco: 0, pe_desliza_q: 0, pe_desliza_max_mm: 0, salto_junta_max_cm: 0, expr_salto_max: 0, olhar_nulo: 0, sem_piscar: true };
    let prev = null, prevEx = null;
    for (let q = p.q0; q < p.q1; q++) {
      const t = q / 30; const ex = dirigir(pv, d, t); const A = pv.ancoras;
      for (let i = 0; i < 2; i++) {
        if (A['temAlvo' + i]) { const dist = A['alvo' + i].distanceTo(A['ombro' + i]), L = D.braco + D.antebraco;
          if (dist > L) { r.inalcancavel++; r.excesso_max_cm = Math.max(r.excesso_max_cm, (dist - L) * 100); }
          r.erro_mao_max_cm = Math.max(r.erro_mao_max_cm, A['pu' + i].distanceTo(A['alvo' + i]) * 100); }
        const ce = ang(A['ombro' + i], A['cot' + i], A['pu' + i]); r.cotovelo_min = Math.min(r.cotovelo_min, ce); if (ce > 178) r.cotovelo_travado++;
        // antebraço/mão atravessando o tronco (eixo base→peito, raio ~0,14 m) — exceto quando o alvo é tocar o próprio corpo
        const dd = segDist(A['cot' + i], A['mao' + i], A.base, A.peitoP); if (dd < 0.14 * pv.s + 0.03) r.antebraco_no_tronco++;
      }
      const J = ['ombro0', 'ombro1', 'cot0', 'cot1', 'pu0', 'pu1', 'joe0', 'joe1', 'tor0', 'tor1', 'cabeca'].map(k => A[k].clone());
      if (prev && q > p.q0) {
        for (let k = 8; k < 10; k++) { const m = J[k].distanceTo(prev[k]) * 1000; if (m > 2) r.pe_desliza_q++; r.pe_desliza_max_mm = Math.max(r.pe_desliza_max_mm, m); }
        r.salto_junta_max_cm = Math.max(r.salto_junta_max_cm, ...J.map((v, k) => v.distanceTo(prev[k]) * 100));
        const de = Math.max(Math.abs((ex.sorriso ?? 0) - (prevEx.sorriso ?? 0)), Math.abs((ex.boca ?? 0) - (prevEx.boca ?? 0)), Math.abs((ex.palpebra ?? 0) - (prevEx.palpebra ?? 0)));
        r.expr_salto_max = Math.max(r.expr_salto_max, de);
      }
      if (!d.olhar) r.olhar_nulo++;
      prev = J; prevEx = ex;
    }
    for (const k of ['excesso_max_cm', 'erro_mao_max_cm', 'cotovelo_min', 'pe_desliza_max_mm', 'salto_junta_max_cm', 'expr_salto_max']) r[k] = +r[k].toFixed(2);
  }
}
// continuidade nos cortes (mesma cena, mesmo papel): salto de juntas entre o último quadro de um plano e o primeiro do seguinte
const cortes = [];
const pv = criarPersonagem(THREE, 'banhista');
for (let k = 1; k < sb.planos.length; k++) { const a = sb.planos[k - 1], b = sb.planos[k];
  if (!a.personagem || !b.personagem || a.cena !== b.cena) continue;
  dirigir(pv, a.personagem, (a.q1 - 1) / 30); const JA = ['mao0', 'mao1', 'cabeca', 'base', 'tor0'].map(x => pv.ancoras[x].clone());
  dirigir(pv, b.personagem, b.q0 / 30); const JB = ['mao0', 'mao1', 'cabeca', 'base', 'tor0'].map(x => pv.ancoras[x].clone());
  cortes.push({ de: a.id, para: b.id, transicao: b.transicao_entrada, salto_max_cm: +Math.max(...JA.map((v, i) => v.distanceTo(JB[i]) * 100)).toFixed(1) }); }
fs.writeFileSync('/tmp/claude-0/s/865214175108/scratchpad/diag/diag_v5.json', JSON.stringify({ planos: res, cortes }, null, 1));
console.table(Object.fromEntries(Object.entries(res).map(([k, v]) => [k, { inalc: v.inalcancavel, exc: v.excesso_max_cm, erroMao: v.erro_mao_max_cm, travado: v.cotovelo_travado, cotMin: v.cotovelo_min, noTronco: v.antebraco_no_tronco, peQ: v.pe_desliza_q, peMax: v.pe_desliza_max_mm, salto: v.salto_junta_max_cm, expr: v.expr_salto_max }])));
console.table(cortes);
