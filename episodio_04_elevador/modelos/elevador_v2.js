// Modelo v2 do elevador de tração com casa de máquinas (EP04).
//
// Mesma API e mesmos nomes de peças medidos pelos testes do v1 (modelos/elevador.js, preservado intacto):
//   CAB:plataforma, CP:travessa_cp_sup, cabo_lado_cabine, cabo_lado_contrapeso, marca_polia_motriz, marca_polia_desvio,
//   guia_cabine_alma/_base, guia_cp_alma/_base, corredica, mandibula; prefixos CAB:/CP: nas peças móveis.
// Toda dimensão principal vem de modelo.json → geometria. O que não está lá é detalhe de acabamento, com a referência
// técnica no comentário (máquina gearless de ímãs permanentes, freio de tambor com sapatas, guias T com talas e grampos,
// contrapeso de armação com enchimentos de ferro fundido e tirantes, terminais de cabo com mola).
//
// Uso: const E = criarElevador(THREE, geo, { corteX: 1.0, corteCabine: true });  E.definir({ x, portas, freio })
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { materiais as materiaisV2, caixa, cilindro, perfil, formaU, mola, sextavado } from './v2/base.js';
import { rng } from './v2/texturas.js';

export const materiais = materiaisV2;

// ---------- utilitários ----------
const v3 = (THREE, x, y, z) => new THREE.Vector3(x, y, z);

// Junta malhas estáticas por material (menos chamadas de desenho). Só para peças cuja caixa envolvente conjunta
// não invada o poço: os testes de interpenetração comparam caixas envolventes.
function lote(THREE) {
  const por = new Map();
  const api = {
    add(m) {
      m.updateMatrix();
      const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrix);
      for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      g.clearGroups();
      const mat = Array.isArray(m.material) ? m.material[0] : m.material;
      if (!por.has(mat)) por.set(mat, []);
      por.get(mat).push(g); return api;
    },
    malhas(nome) {
      return [...por].map(([mat, gs]) => { const mm = new THREE.Mesh(mergeGeometries(gs, false), mat); mm.name = nome; mm.castShadow = mm.receiveShadow = true; return mm; });
    },
  };
  return api;
}

function instancias(THREE, geo, mat, matrizes, nome) {
  const im = new THREE.InstancedMesh(geo, mat, matrizes.length);
  matrizes.forEach((m, k) => im.setMatrixAt(k, m));
  im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); im.computeBoundingBox?.();
  im.name = nome; im.castShadow = im.receiveShadow = true; return im;
}

// geometria (não malha) de uma caixa já posicionada — para fundir peças de um suporte numa geometria só
function gCaixa(THREE, x0, x1, y0, y1, z0, z1, raio = 0) {
  const w = x1 - x0, h = y1 - y0, d = z1 - z0, r = Math.min(raio, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4);
  const g = (r > 0.0005 ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d)).toNonIndexed();
  return g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
}
function gCil(THREE, a, b, r, seg = 12, r2 = null) {
  const v = new THREE.Vector3().subVectors(b, a), g = new THREE.CylinderGeometry(r2 ?? r, r, v.length(), seg).toNonIndexed();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().normalize());
  g.applyQuaternion(q); const c = a.clone().add(b).multiplyScalar(0.5); return g.translate(c.x, c.y, c.z);
}
function gHex(THREE, c, eixo, r, h) {           // cabeça sextavada com eixo em 'x', 'y' ou 'z'
  const g = new THREE.CylinderGeometry(r, r, h, 6).toNonIndexed();
  if (eixo === 'x') g.rotateZ(Math.PI / 2); else if (eixo === 'z') g.rotateX(Math.PI / 2);
  return g.translate(c.x, c.y, c.z);
}
const fundir = (gs) => mergeGeometries(gs.map(g => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k); g.clearGroups(); return g; }), false);

// painel retangular com furos retangulares (decomposição em células); mat pode ser lista de 6 (faces +x −x +y −y +z −z)
function placaComFuros(THREE, M, xr, yr, zr, furos, mat, corteX, nome) {
  const xs = [...new Set([xr[0], xr[1], ...furos.flatMap(f => f.x)])].sort((a, b) => a - b).filter(v => v >= xr[0] && v <= xr[1]);
  const zs = [...new Set([zr[0], zr[1], ...furos.flatMap(f => f.z)])].sort((a, b) => a - b).filter(v => v >= zr[0] && v <= zr[1]);
  const grp = new THREE.Group(); grp.name = nome;
  for (let i = 0; i < xs.length - 1; i++) for (let k = 0; k < zs.length - 1; k++) {
    const cx = (xs[i] + xs[i + 1]) / 2, cz = (zs[k] + zs[k + 1]) / 2;
    if (furos.some(f => cx > f.x[0] && cx < f.x[1] && cz > f.z[0] && cz < f.z[1])) continue;
    grp.add(caixa(THREE, M, xs[i], xs[i + 1], yr[0], yr[1], zs[k], zs[k + 1], mat, corteX, nome));
  }
  return grp;
}

// ---------- polia de tração / desvio ----------
// Aro usinado com canais semicirculares (cabo de 10 mm apoiado no fundo do canal: mesmo raio do v1, validado),
// alma fundida com 6 furos de alívio (furos reais na geometria), cubo com flange e parafusos, marca radial de referência.
function polia(THREE, M, raio, largura, canais, passo, nome) {
  const grp = new THREE.Group(); grp.name = nome;
  const rc = 0.0058, prof = 0.0042, x0 = -largura / 2, ro = raio + 0.008, ri = raio * 0.80, ch = 0.003;
  const pts = [new THREE.Vector2(ri + ch, x0), new THREE.Vector2(ro - ch, x0), new THREE.Vector2(ro, x0 + ch)];
  const centros = Array.from({ length: canais }, (_, k) => (k - (canais - 1) / 2) * passo);
  for (const c of centros) for (let i = 0; i <= 10; i++) { const a = Math.PI * (i / 10); pts.push(new THREE.Vector2(ro - prof - rc * Math.sin(a), c - rc * Math.cos(a))); }
  pts.push(new THREE.Vector2(ro, -x0 - ch), new THREE.Vector2(ro - ch, -x0), new THREE.Vector2(ri + ch, -x0), new THREE.Vector2(ri, -x0 - ch), new THREE.Vector2(ri, x0 + ch), new THREE.Vector2(ri + ch, x0));
  const ga = new THREE.LatheGeometry(pts, 128); ga.rotateZ(-Math.PI / 2);
  const aro = new THREE.Mesh(ga, M.aco); aro.name = nome + '_aro'; aro.castShadow = aro.receiveShadow = true; grp.add(aro);
  // alma com furos de alívio
  const sh = new THREE.Shape(); sh.absarc(0, 0, ri + 0.002, 0, Math.PI * 2, false);
  for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3, h = new THREE.Path(); h.absarc(Math.sin(a) * raio * 0.5, Math.cos(a) * raio * 0.5, raio * 0.14, 0, Math.PI * 2, true); sh.holes.push(h); }
  { const h = new THREE.Path(); h.absarc(0, 0, raio * 0.2, 0, Math.PI * 2, true); sh.holes.push(h); }
  const eW = largura * 0.32;
  const gw = new THREE.ExtrudeGeometry(sh, { depth: eW, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2, curveSegments: 64 });
  gw.translate(0, 0, -eW / 2); gw.rotateY(Math.PI / 2);
  const alma = new THREE.Mesh(gw, M.maquina); alma.name = nome + '_alma'; alma.castShadow = alma.receiveShadow = true; grp.add(alma);
  // cubo + flange com 6 parafusos
  const cubo = new THREE.Mesh(new THREE.CylinderGeometry(raio * 0.2 + 0.004, raio * 0.2 + 0.004, largura * 0.9, 40), M.ferro);
  cubo.rotation.z = Math.PI / 2; cubo.name = nome + '_cubo'; grp.add(cubo);
  const fl = new THREE.Mesh(new THREE.CylinderGeometry(raio * 0.31, raio * 0.31, 0.014, 48), M.aco);
  fl.rotation.z = Math.PI / 2; fl.position.x = largura * 0.45 + 0.007; fl.name = nome + '_flange'; grp.add(fl);
  const pg = [];
  for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; pg.push(gHex(THREE, v3(THREE, largura * 0.45 + 0.019, Math.cos(a) * raio * 0.25, Math.sin(a) * raio * 0.25), 'x', 0.009, 0.01)); }
  const pm = new THREE.Mesh(fundir(pg), M.acoEscuro); pm.name = nome + '_parafusos'; grp.add(pm);
  // marca radial (deixa a rotação legível; o teste mede o ângulo do seu centroide a 0,55 R)
  const marca = new THREE.Mesh(new THREE.BoxGeometry(eW + 0.012, raio * 0.30, raio * 0.05), M.amarelo);
  marca.position.set(0, raio * 0.55, 0); marca.name = 'marca_' + nome; grp.add(marca);
  return grp;
}

// ---------- guias T (alma usinada + base) com talas de emenda a cada 5 m e suportes a cada 2,5 m ----------
function criarGuias(THREE, M, geo, o = {}) {
  const raiz = new THREE.Group(); raiz.name = 'guias';
  const C = geo.cabine, Gc = geo.guias.cabine, Gp = geo.guias.contrapeso, K = geo.contrapeso, P = geo.poco;
  const y0 = geo.fundo_poco, y1 = geo.teto_poco - 0.05, h = y1 - y0, yc = (y0 + y1) / 2;
  const espBase = 0.0105;
  const xg = C.ext_x + Gc.folga_lateral, xp = K.largura_x / 2 + Gp.folga_lateral;
  // trilho: alma (lâmina que guia, usinada) e base (aba, sem usinagem) — malhas separadas (testes por caixa envolvente)
  const trilho = (s, xTip, G, zc, nome) => {
    const xr = s * (xTip + G.alma);                        // junção alma/base
    const alma = caixa(THREE, M, Math.min(s * xTip, xr), Math.max(s * xTip, xr), y0, y1, zc - G.espessura_alma / 2, zc + G.espessura_alma / 2, M.trilho, null, nome + '_alma', { raio: 0.0015 });
    const xb = xr + s * espBase;
    const base = caixa(THREE, M, Math.min(xr, xb), Math.max(xr, xb), y0, y1, zc - G.base / 2, zc + G.base / 2, M.acoEscuro, null, nome + '_base', { raio: 0.002 });
    raiz.add(alma, base); return { xr, xb };
  };
  const juntas = []; for (let yy = y0 + 4.4; yy < y1 - 1; yy += 5.0) juntas.push(yy);
  const alturasSup = []; for (let yy = y0 + 0.6; yy < y1 - 0.3; yy += 2.5) alturasSup.push(yy);
  const id = new THREE.Matrix4();
  const mtx = (y) => new THREE.Matrix4().makeTranslation(0, y, 0);

  // --- guias da cabine (suportes até as paredes laterais x = ±1) ---
  // No recorte didático, a guia do lado cortado (+x) sai com a parede (mesma convenção dos tirantes): vista de +x, ela
  // passava como uma barra escura bem no meio da cabine.
  for (const s of (o.corteCabine !== false ? [-1] : [-1, 1])) {
    const zc = C.centro_z, { xr, xb } = trilho(s, xg, Gc, zc, 'guia_cabine');
    const xw = s > 0 ? P.x[1] - 0.002 : P.x[0];          // lado +x: a parede foi removida pelo corte (para 2 mm antes)
    const lo = (a, b) => [Math.min(a, b), Math.max(a, b)];
    // suporte: chapa de encosto atrás da base, braço em U até a chapa de parede (chumbada), 2 grampos na aba
    const gs = [], gp = [];
    let [a, b] = lo(xb, xb + s * 0.013); gs.push(gCaixa(THREE, a, b, -0.10, 0.10, zc - 0.085, zc + 0.085, 0.002));
    [a, b] = lo(xb + s * 0.013, xw - s * 0.013); gs.push(gCaixa(THREE, a, b, -0.075, -0.063, zc - 0.06, zc + 0.06));
    for (const lz of [-1, 1]) gs.push(gCaixa(THREE, a, b, -0.063, 0.05, zc + lz * 0.054 - 0.005, zc + lz * 0.054 + 0.005));
    [a, b] = lo(xw - s * 0.013, xw); gs.push(gCaixa(THREE, a, b, -0.14, 0.14, zc - 0.09, zc + 0.09, 0.002));
    [a, b] = lo(xr - s * 0.014, xr);
    for (const lz of [-1, 1]) gs.push(gCaixa(THREE, a, b, -0.025, 0.025, zc + lz * 0.027 - 0.015, zc + lz * 0.027 + 0.015, 0.002));
    for (const lz of [-1, 1]) {
      gp.push(gHex(THREE, v3(THREE, xr - s * 0.019, 0, zc + lz * 0.027), 'x', 0.009, 0.01));
      for (const ly of [-1, 1]) gp.push(gHex(THREE, v3(THREE, xw - s * 0.018, ly * 0.10, zc + lz * 0.055), 'x', 0.011, 0.01));
    }
    raiz.add(instancias(THREE, fundir(gs), M.galvanizado, alturasSup.map(mtx), 'suporte_guia'));
    raiz.add(instancias(THREE, fundir(gp), M.acoEscuro, alturasSup.map(mtx), 'parafuso_suporte'));
    // tala de emenda (atrás da base, largura ≤ base) + 4 parafusos visíveis na frente da aba
    [a, b] = lo(xb, xb + s * 0.018);
    raiz.add(instancias(THREE, gCaixa(THREE, a, b, -0.15, 0.15, zc - 0.04, zc + 0.04, 0.002), M.acoEscuro, juntas.map(mtx), 'tala_guia'));
    const gt = []; for (const lz of [-1, 1]) for (const ly of [-1, 1]) gt.push(gHex(THREE, v3(THREE, xr - s * 0.005, ly * 0.09, zc + lz * 0.03), 'x', 0.0085, 0.01));
    raiz.add(instancias(THREE, fundir(gt), M.acoEscuro, juntas.map(mtx), 'parafuso_tala'));
  }

  // --- guias do contrapeso (suportes até a parede do fundo z = P.z[0]) ---
  for (const s of [-1, 1]) {
    const zc = K.centro_z, { xr, xb } = trilho(s, xp, Gp, zc, 'guia_cp');
    const lo = (a, b) => [Math.min(a, b), Math.max(a, b)];
    const gs = [], gp = [];
    let [a, b] = lo(xb, xb + s * 0.012); gs.push(gCaixa(THREE, a, b, -0.08, 0.08, zc - 0.05, zc + 0.05, 0.002));            // encosto
    [a, b] = lo(xb + s * 0.012, xb + s * 0.024); gs.push(gCaixa(THREE, a, b, -0.05, 0.05, P.z[0] + 0.013, zc + 0.04));          // braço até a parede
    [a, b] = lo(xb + s * 0.024, xb + s * 0.064); gs.push(gCaixa(THREE, a, b, -0.05, -0.04, P.z[0] + 0.013, zc + 0.04));          // aba do cantoneira
    [a, b] = lo(xb - s * 0.03, xb + s * 0.09); gs.push(gCaixa(THREE, a, b, -0.12, 0.12, P.z[0], P.z[0] + 0.013, 0.002));         // chapa na parede
    [a, b] = lo(xr - s * 0.012, xr);
    for (const lz of [-1, 1]) gs.push(gCaixa(THREE, a, b, -0.02, 0.02, zc + lz * 0.021 - 0.011, zc + lz * 0.021 + 0.011, 0.002));
    for (const lz of [-1, 1]) { gp.push(gHex(THREE, v3(THREE, xr - s * 0.016, 0, zc + lz * 0.021), 'x', 0.007, 0.008)); gp.push(gHex(THREE, v3(THREE, xb + s * 0.03 + lz * 0.035, 0.08, P.z[0] + 0.018), 'z', 0.01, 0.01)); }
    raiz.add(instancias(THREE, fundir(gs), M.galvanizado, alturasSup.map(mtx), 'suporte_guia_cp'));
    raiz.add(instancias(THREE, fundir(gp), M.acoEscuro, alturasSup.map(mtx), 'parafuso_suporte_cp'));
    [a, b] = lo(xb, xb + s * 0.016);
    raiz.add(instancias(THREE, gCaixa(THREE, a, b, -0.13, 0.13, zc - 0.03, zc + 0.03, 0.002), M.acoEscuro, juntas.map(mtx), 'tala_guia_cp'));
  }
  return { grupo: raiz, xGuiaCab: xg, xGuiaCp: xp };
}

// ---------- corrediça (sapata de guia): corpo até 8 mm da ponta da alma + 2 mandíbulas (insertos), uma de cada lado ----------
function sapataGuia(THREE, M, pai, s, xBase, xTip, espAlma, y, zc, alt = 0.12) {
  const lo = (a, b) => [Math.min(a, b), Math.max(a, b)];
  let [a, b] = lo(s * xBase, s * (xTip - 0.008));
  pai.add(caixa(THREE, M, a, b, y - alt / 2, y + alt / 2, zc - 0.05, zc + 0.05, M.ferro, null, 'corredica', { raio: 0.004 }));
  [a, b] = lo(s * (xTip - 0.008), s * (xTip + 0.03));
  for (const lz of [-1, 1]) {
    const z0 = lz > 0 ? espAlma / 2 + 0.002 : -espAlma / 2 - 0.022, z1 = lz > 0 ? espAlma / 2 + 0.022 : -espAlma / 2 - 0.002;
    pai.add(caixa(THREE, M, a, b, y - alt / 2 + 0.01, y + alt / 2 - 0.01, zc + z0, zc + z1, M.borracha, null, 'mandibula', { raio: 0.002 }));
  }
  // mola de pré-carga + porca (lado de dentro)
  [a, b] = lo(s * (xBase - 0.025), s * (xBase - 0.0015));     // termina 1,5 mm dentro da alma (sem face coplanar)
  pai.add(caixa(THREE, M, a, b, y - 0.03, y + 0.03, zc - 0.03, zc + 0.03, M.acoEscuro, null, 'corredica_suporte', { raio: 0.003 }));
}

// ---------- cabine: arcada, corrediças, freio de segurança, portas com operador, interior visível pelo recorte ----------
function criarCabine(THREE, M, geo, o) {
  const C = geo.cabine, I = C.interno, P = C.porta;
  const zc = C.centro_z, w = I.largura / 2 + C.parede, d = I.profundidade / 2 + C.parede;
  const iw = I.largura / 2, idp = I.profundidade / 2, hP = I.altura, yr = hP + C.teto, topo = C.arcada_altura, vao = P.vao / 2;
  const recorte = o.corteCabine !== false;
  const raiz = new THREE.Group(); raiz.name = 'cabine';
  const corpo = new THREE.Group(); raiz.add(corpo);
  const add = (m, pai = corpo) => { pai.add(m); return m; };
  const bx = (x0, x1, y0, y1, z0, z1, mat, nome, op = {}) => add(caixa(THREE, M, x0, x1, y0, y1, zc + z0, zc + z1, mat, null, nome, op));
  const tubo = (a, b, r, mat, nome = 'tubo', seg = 16) => add(cilindro(THREE, v3(THREE, a[0], a[1], zc + a[2]), v3(THREE, b[0], b[1], zc + b[2]), r, mat, nome, seg));
  const mats = (padrao, troca) => { const m = Array(6).fill(padrao); for (const [k, v] of Object.entries(troca)) m[k] = v; return m; };

  // plataforma (o teste mede o topo: y = −0,02) e piso de pedra
  bx(-w, w, -C.piso, -0.02, -d, d, M.base, 'plataforma');
  bx(-iw, iw, -0.02, 0, -idp, idp, M.granito, 'piso_cabine');
  // paredes laterais em 3 painéis (juntas de 4 mm): face externa pintada, interna em inox escovado
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const z0 = -idp + k * I.profundidade / 3 + 0.002, z1 = -idp + (k + 1) * I.profundidade / 3 - 0.002;
      const x0 = s < 0 ? -w : iw, x1 = s < 0 ? -iw : w, ext = s < 0 ? 1 : 0, int = s < 0 ? 0 : 1;
      if (s > 0 && recorte) {         // recorte didático: fica só o rodapé e a faixa de cima; as faces cortadas em tom de corte
        bx(x0, x1, 0, 0.12, z0, z1, mats(M.chapaCabine, { [int]: M.inoxInterno, 2: M.corte }), 'parede_lateral');
        bx(x0, x1, hP - 0.10, hP, z0, z1, mats(M.chapaCabine, { [int]: M.inoxInterno, 3: M.corte }), 'parede_lateral');
      } else bx(x0, x1, 0, hP, z0, z1, mats(M.chapaCabine, { [int]: M.inoxInterno }), 'parede_lateral');
    }
    bx(s < 0 ? -w : iw, s < 0 ? -iw : w, 0, hP, -d, -idp, M.chapaCabine, 'quina');
  }
  bx(-iw, iw, 0, hP, -d, -idp, mats(M.chapaCabine, { 4: M.inoxInterno }), 'parede_fundo');
  // nervuras de reforço externas (fora da faixa da arcada: z ∈ ±0,07 do centro)
  for (const zz of [-0.5, -0.25, 0.3, 0.55]) bx(-w - 0.015, -w, 0.06, hP - 0.06, zz - 0.02, zz + 0.02, M.chapaCabine, 'nervura', { raio: 0.004 });
  for (const xx of [-0.35, 0, 0.35]) bx(xx - 0.02, xx + 0.02, 0.06, hP - 0.06, -d - 0.015, -d, M.chapaCabine, 'nervura', { raio: 0.004 });
  if (!recorte) for (const zz of [-0.5, -0.25, 0.3, 0.55]) bx(w, w + 0.015, 0.06, hP - 0.06, zz - 0.02, zz + 0.02, M.chapaCabine, 'nervura', { raio: 0.004 });
  // espelho no fundo (metade superior) com moldura, afastado da parede
  bx(-iw + 0.07, iw - 0.07, 0.92, hP - 0.16, -idp + 0.004, -idp + 0.010, M.espelho, 'espelho');
  bx(-iw + 0.06, iw - 0.06, 0.905, 0.92, -idp + 0.002, -idp + 0.014, M.inox, 'moldura_espelho');
  // frente: painéis ao lado do vão + bandeira
  bx(-w, -vao, 0, hP, idp, d, M.inox, 'frente_esq');
  bx(vao, w, 0, hP, idp, d, M.inox, 'frente_dir');
  bx(-vao, vao, P.altura, hP, idp, d, M.inox, 'bandeira');
  // teto, forro e iluminação
  bx(-w, w, hP, yr, -d, d, M.chapaCabine, 'teto');
  bx(-iw, iw, hP - 0.03, hP, -idp, idp, M.forro, 'forro_cabine');
  bx(-0.32, 0.32, hP - 0.034, hP - 0.03, -0.45, 0.45, M.luz, 'luminaria_cabine');
  for (const [xx, zz] of [[-0.38, -0.55], [0.38, -0.55], [-0.38, 0.55], [0.38, 0.55]]) {
    const dl = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.006, 24), M.luzQuente); dl.position.set(xx, hP - 0.033, zc + zz); dl.name = 'spot_cabine'; add(dl);
  }
  // corrimão com suportes (fundo e laterais; a lateral recortada não leva)
  const ycr = 0.90, of = 0.045;
  tubo([-iw + of + 0.06, ycr, -idp + of], [iw - of - 0.06, ycr, -idp + of], 0.019, M.inox, 'corrimao', 18);
  for (const xx of [-0.35, 0.35]) tubo([xx, ycr, -idp], [xx, ycr, -idp + of], 0.009, M.inox, 'suporte_corrimao');
  for (const s of (recorte ? [-1] : [-1, 1])) {
    tubo([s * (iw - of), ycr, -idp + of + 0.06], [s * (iw - of), ycr, idp - 0.2], 0.019, M.inox, 'corrimao', 18);
    for (const zz of [-0.35, 0.35]) tubo([s * iw, ycr, zz], [s * (iw - of), ycr, zz], 0.009, M.inox, 'suporte_corrimao');
  }
  // botoeira (COP) no painel frontal direito, face interna: visor, 10 botões, alarme
  bx(vao + 0.04, vao + 0.16, 0.82, 1.62, idp - 0.008, idp, M.inox, 'botoeira', { raio: 0.002 });
  bx(vao + 0.055, vao + 0.145, 1.50, 1.58, idp - 0.011, idp - 0.008, M.botaoLuz, 'visor');
  for (let k = 0; k < 10; k++) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.006, 20), k === 9 ? M.botaoLuz : M.botao);
    b.rotation.x = Math.PI / 2; b.position.set(vao + 0.075 + (k % 2) * 0.05, 0.98 + Math.floor(k / 2) * 0.09, zc + idp - 0.011); add(b);
  }
  { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.006, 20), M.amarelo); b.rotation.x = Math.PI / 2; b.position.set(vao + 0.10, 0.88, zc + idp - 0.011); add(b); }
  // portas da cabine (2 folhas, abertura central) correndo por fora da frente; operador e testeira no topo
  const portas = [];
  for (const s of [-1, 1]) { const f = add(caixa(THREE, M, 0, vao + 0.02, 0, P.altura, 0, P.espessura, M.inox, null, 'porta_cabine', { raio: 0.003 })); f.userData.s = s; portas.push(f); }
  const zPorta = zc + d + 0.004;
  bx(-vao - 0.05, vao + 0.05, -0.02, 0.0, d, d + 0.045, M.aco, 'soleira_cabine');
  bx(-0.88, 0.88, P.altura + 0.03, yr + 0.02, d + 0.035, d + 0.044, M.chapaCabine, 'testeira', { raio: 0.003 });
  bx(-0.46, 0.46, yr, yr + 0.15, d - 0.42, d - 0.04, M.base, 'operador_porta', { raio: 0.01 });
  { const m = add(cilindro(THREE, v3(THREE, -0.40, yr + 0.21, zc + d - 0.24), v3(THREE, -0.22, yr + 0.21, zc + d - 0.24), 0.055, M.galvanizado, 'motor_porta', 24)); }
  bx(-0.46, -0.16, yr + 0.15, yr + 0.16, d - 0.33, d - 0.15, M.base, 'base_motor_porta');
  // protetor de soleira (guarda-pés) abaixo da soleira, com dobra inclinada na ponta
  bx(-vao - 0.05, vao + 0.05, -0.75, -0.02, d + 0.02, d + 0.032, M.galvanizado, 'guarda_pes');
  // fixação do cabo de manobra sob a plataforma (x = −0,45; z = −0,45 no mundo)
  bx(-0.50, -0.40, -0.42, -0.15, -0.64, -0.56, M.galvanizado, 'fixacao_cabo_manobra', { raio: 0.004 });
  { const m = caixa(THREE, M, -vao - 0.049, vao + 0.049, -0.18, 0, -0.006, 0.006, M.galvanizado, null, 'guarda_pes'); const g = new THREE.Group(); g.position.set(0, -0.749, zc + d + 0.026); g.rotation.x = 0.50; g.add(m); corpo.add(g); }   // dobra para dentro: 61° com a horizontal

  // arcada: montantes em U, cabeçote, travessa inferior, tirantes diagonais
  const arc = new THREE.Group(); arc.name = 'arcada'; raiz.add(arc);
  const xm0 = w + 0.01, xm1 = w + 0.07, yCab0 = topo - 0.24, yCab1 = topo - 0.10, yM0 = -0.50;
  const xTip = w + geo.guias.cabine.folga_lateral, eA = geo.guias.cabine.espessura_alma;
  for (const s of [-1, 1]) {
    // lado cortado (+x) no recorte didático: saem o montante, a guia, as corrediças, o freio de segurança, a haste e os
    // tirantes (convenção de vista em corte); vista de +x, o montante e a guia passavam como barras no meio da cabine
    if (s > 0 && recorte) continue;
    const m = perfil(THREE, formaU(THREE, 0.14, 0.06, 0.008), yCab0 - yM0, 'y', M.estrutura, 'montante');
    m.rotation.y = s * Math.PI / 2; m.position.set(s * xm1, (yCab0 + yM0) / 2, zc); arc.add(m);
    sapataGuia(THREE, M, arc, s, xm1, xTip, eA, topo - 0.40, zc);
    sapataGuia(THREE, M, arc, s, xm1, xTip, eA, -0.43, zc);
    // freio de segurança progressivo (bloco com cunhas dos dois lados da alma), atuado pela alavanca do limitador
    const lo = (a, b) => [Math.min(a, b), Math.max(a, b)];
    let [a, b] = lo(s * xm1, s * (xTip - 0.008));
    arc.add(caixa(THREE, M, a, b, -0.31, -0.19, zc - 0.07, zc + 0.07, M.vermelho, null, 'freio_seguranca', { raio: 0.006 }));
    [a, b] = lo(s * (xTip - 0.008), s * (xTip + 0.035));
    for (const lz of [-1, 1]) arc.add(caixa(THREE, M, a, b, -0.30, -0.20, zc + lz * (eA / 2 + 0.0025) + (lz > 0 ? 0 : -0.022), zc + lz * (eA / 2 + 0.0025) + (lz > 0 ? 0.022 : 0), M.vermelho, null, 'freio_seguranca', { raio: 0.003 }));
    arc.add(cilindro(THREE, v3(THREE, s * (w + 0.04), -0.19, zc + 0.085), v3(THREE, s * (w + 0.04), topo - 0.45, zc + 0.085), 0.006, M.galvanizado, 'haste_seguranca', 8));
    // tirantes diagonais (plataforma ↔ montante), por fora das paredes
    for (const lz of [-1, 1]) arc.add(cilindro(THREE, v3(THREE, s * 0.625, -0.06, zc + lz * 0.70), v3(THREE, s * 0.645, 1.05, zc + lz * 0.08), 0.008, M.galvanizado, 'tirante', 10));
  }
  // no recorte, cabeçote e travessa inferior terminam no plano de corte (x = w) com face de corte (sem arredondar)
  const xv = recorte ? w : xm1 - 0.001, opv = recorte ? {} : { raio: 0.006 };
  arc.add(caixa(THREE, M, -xm1 + 0.001, xv, yCab0, yCab1, zc - 0.08, zc + 0.08, M.estrutura, recorte ? w : null, 'cabecote', opv));
  arc.add(caixa(THREE, M, -xm1 + 0.001, xv, -0.32, -0.17, zc - 0.08, zc + 0.08, M.estrutura, recorte ? w : null, 'travessa_inferior', opv));
  arc.add(caixa(THREE, M, -0.12, 0.12, -0.36, -0.32, zc - 0.10, zc + 0.10, M.acoEscuro, null, 'batente_para_choque'));
  // terminais dos cabos: haste + mola + porca dupla + soquete de cunha (o cabo termina dentro do soquete, em y = topo)
  const n = geo.cabos.quantidade, passo = geo.cabos.passo_canal;
  for (let k = 0; k < n; k++) {
    const x = (k - (n - 1) / 2) * passo;
    arc.add(cilindro(THREE, v3(THREE, x, yCab0 - 0.02, zc), v3(THREE, x, topo - 0.03, zc), 0.0045, M.aco, 'haste_terminal', 10));
    const ml = mola(THREE, 0.0062, 0.0014, 0.06, 7, M.amarelo, 'mola_terminal'); ml.position.set(x, yCab1, zc); arc.add(ml);
    const pc = sextavado(THREE, 0.0075, 0.012, M.acoEscuro, 'porca_terminal'); pc.position.set(x, yCab1 + 0.066, zc); arc.add(pc);
    arc.add(cilindro(THREE, v3(THREE, x, topo - 0.03, zc), v3(THREE, x, topo + 0.10, zc), 0.0072, M.galvanizado, 'soquete', 12, 0.0058));
  }
  // topo da cabine: guarda-corpo amarelo (0,70 m) recuado da polia de desvio, rodapé, botoeira de inspeção, luminária
  const zb0 = -0.65, zb1 = 0.30, xb = 0.55, gH = 0.70;
  const cantos = [[-xb, zb0], [xb, zb0], [-xb, zb1], [xb, zb1]];
  for (const [xx, zz] of cantos) tubo([xx, yr, zz], [xx, yr + gH, zz], 0.016, M.amarelo, 'guarda_corpo');
  for (const hh of [0.33, gH]) {
    tubo([-xb, yr + hh, zb0], [xb, yr + hh, zb0], 0.016, M.amarelo, 'guarda_corpo');
    for (const s of [-1, 1]) tubo([s * xb, yr + hh, zb0], [s * xb, yr + hh, zb1], 0.016, M.amarelo, 'guarda_corpo');
  }
  bx(-xb, xb, yr + 0.002, yr + 0.10, zb0 - 0.004, zb0 + 0.004, M.amarelo, 'rodape_guarda_corpo');
  for (const s of [-1, 1]) bx(s * xb - 0.004, s * xb + 0.004, yr + 0.002, yr + 0.10, zb0 + 0.004, zb1, M.amarelo, 'rodape_guarda_corpo');
  bx(-0.44, -0.18, yr, yr + 0.17, -0.42, -0.24, M.painel, 'inspecao', { raio: 0.008 });
  { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 0.03, 20), M.vermelho); b.position.set(-0.37, yr + 0.185, zc - 0.33); b.name = 'parada_emergencia'; add(b);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 16), M.borracha); c.position.set(-0.25, yr + 0.18, zc - 0.33); add(c); }
  bx(0.25, 0.42, yr, yr + 0.06, -0.50, -0.38, M.painel, 'caixa_passagem', { raio: 0.006 });
  bx(0.30, 0.44, yr + gH - 0.06, yr + gH - 0.02, zb0 + 0.02, zb0 + 0.05, M.luzFria, 'luz_topo');

  // luz interna (o interior aparece pelo recorte): alcance curto para não vazar no poço sem sombra
  // v2c: z = +0,15 (antes −0,1): mais longe do inox do fundo, onde o brilho especular saía como mancha
  const luzes = [];
  if (o.luzCabine !== false) for (const yy of [2.05]) { const l = new THREE.PointLight(0xfff0dc, 0, 0.95, 1.2); l.position.set(-0.15, yy, zc + 0.15); raiz.add(l); luzes.push(l); }

  return {
    grupo: raiz, luzes, alturaTopoArcada: topo + 0.10,
    caixaPlanta: { x: [-xTip - 0.04, xTip + 0.04], z: [zc - d, zc + d + 0.045] },
    definirPortas(f) {
      for (const p of portas) { const s = p.userData.s, aberto = f * (vao - 0.005);
        p.position.set(s * ((vao + 0.02) / 2 + 0.0005 + aberto), P.altura / 2, zPorta + P.espessura / 2); }
    },
  };
}

// ---------- contrapeso: armação em U (âmbar), enchimentos de ferro fundido, tirantes, terminais com mola ----------
function criarContrapeso(THREE, M, geo) {
  const K = geo.contrapeso, ch = K.chapa;
  const raiz = new THREE.Group(); raiz.name = 'contrapeso';
  const zc = K.centro_z, hx = K.largura_x / 2, ez = K.espessura_z / 2, h = K.altura;
  const topoChapas = -0.30, baseChapas = topoChapas - K.chapas * ch.espessura;
  const lo = (a, b) => [Math.min(a, b), Math.max(a, b)];
  for (const s of [-1, 1]) {
    // montante: perfil U com a alma por fora (x = ±hx) e as abas abraçando os enchimentos
    const m = perfil(THREE, formaU(THREE, 2 * ez, 0.07, 0.012), h - 0.115, 'y', M.cpQuadro, 'montante_cp');
    m.rotation.y = s * Math.PI / 2; m.position.set(s * hx, (-h - 0.115) / 2, zc); raiz.add(m);
    for (const yy of [-0.22, -h + 0.08]) sapataGuia(THREE, M, raiz, s, hx, hx + geo.guias.contrapeso.folga_lateral, geo.guias.contrapeso.espessura_alma, yy, zc, 0.10);
  }
  raiz.add(caixa(THREE, M, -hx + 0.05, hx - 0.05, -0.30, -0.12, zc - ez + 0.006, zc + ez - 0.006, M.cpQuadro, null, 'travessa_cp_sup', { raio: 0.004 }));
  raiz.add(caixa(THREE, M, -hx + 0.05, hx - 0.05, -h + 0.004, baseChapas, zc - ez + 0.006, zc + ez - 0.006, M.cpQuadro, null, 'travessa_cp_inf', { raio: 0.004 }));
  raiz.add(caixa(THREE, M, -hx + 0.07, hx - 0.07, -h + 0.02, baseChapas - 0.03, zc + ez - 0.005, zc + ez + 0.001, M.zebrado, null, 'zebrado'));
  raiz.add(caixa(THREE, M, -0.12, 0.12, -h - 0.04, -h + 0.004, zc - 0.08, zc + 0.08, M.acoEscuro, null, 'batente_cp'));
  // enchimentos (chapas fundidas, cantos arredondados, 1,5 mm de folga)
  const chapas = new THREE.InstancedMesh(new RoundedBoxGeometry(ch.x, ch.espessura - 0.0015, ch.z, 2, 0.006), M.ferro, K.chapas);
  const mtx = new THREE.Matrix4();
  for (let k = 0; k < K.chapas; k++) { mtx.makeTranslation(0, topoChapas - (k + 0.5) * ch.espessura, zc); chapas.setMatrixAt(k, mtx); }
  chapas.instanceMatrix.needsUpdate = true; chapas.computeBoundingSphere();
  chapas.castShadow = chapas.receiveShadow = true; chapas.name = 'chapas'; raiz.add(chapas);
  // 2 tirantes de 12,7 mm com porca dupla em cima e embaixo, à frente dos enchimentos
  for (const xx of [-0.22, 0.22]) {
    const zt = zc + ch.z / 2 + 0.010, yS = -0.12, yI = -h + 0.004;
    raiz.add(cilindro(THREE, v3(THREE, xx, yI - 0.035, zt), v3(THREE, xx, yS + 0.035, zt), 0.0064, M.aco, 'tirante_cp', 12));
    for (const yy of [yS + 0.0105, yS + 0.0235, yI - 0.0105, yI - 0.0235]) { const p = sextavado(THREE, 0.012, 0.012, M.acoEscuro, 'porca_tirante'); p.position.set(xx, yy, zt); raiz.add(p); }
    for (const [y0_, y1_] of [[yS + 0.0003, yS + 0.004], [yI - 0.004, yI - 0.0003]]) raiz.add(caixa(THREE, M, xx - 0.02, xx + 0.02, y0_, y1_, zt - 0.02, zt + 0.02, M.acoEscuro, null, 'presilha_tirante'));
  }
  // terminais dos cabos sobre a travessa superior (o cabo termina dentro do soquete, em y = 0)
  const n = geo.cabos.quantidade, passo = geo.cabos.passo_canal;
  for (let k = 0; k < n; k++) {
    const x = (k - (n - 1) / 2) * passo;
    raiz.add(cilindro(THREE, v3(THREE, x, -0.20, zc), v3(THREE, x, -0.03, zc), 0.0045, M.aco, 'haste_terminal', 10));
    const ml = mola(THREE, 0.0062, 0.0014, 0.055, 6, M.amarelo, 'mola_terminal'); ml.position.set(x, -0.12, zc); raiz.add(ml);
    const pc = sextavado(THREE, 0.0075, 0.012, M.acoEscuro, 'porca_terminal'); pc.position.set(x, -0.058, zc); raiz.add(pc);
    raiz.add(cilindro(THREE, v3(THREE, x, -0.03, zc), v3(THREE, x, 0.09, zc), 0.0072, M.galvanizado, 'soquete', 12, 0.0058));
  }
  return { grupo: raiz, chapas, altura: h, caixaPlanta: { x: [-hx - 0.04, hx + 0.04], z: [zc - ez, zc + ez] } };
}

// ---------- máquina de tração gearless (ímãs permanentes) + freio de tambor + base isolada + casa de máquinas ----------
function criarMaquina(THREE, M, geo) {
  const PM = geo.polia_motriz, [, yc, zc] = PM.centro, piso = geo.piso_casa_maquinas;
  const raiz = new THREE.Group(); raiz.name = 'maquina';
  const giro = new THREE.Group(); giro.position.set(0, yc, zc); raiz.add(giro);
  giro.add(polia(THREE, M, PM.raio, PM.largura, geo.cabos.quantidade, geo.cabos.passo_canal, 'polia_motriz'));
  const add = (m) => { raiz.add(m); return m; };
  const B = (x0, x1, y0, y1, z0, z1, mat, nome, op = {}) => add(caixa(THREE, M, x0, x1, y0, y1, z0, z1, mat, null, nome, op));
  const cx = (x0, x1, r, mat, nome, seg = 64, r2 = null, y = yc, z = zc) => add(cilindro(THREE, v3(THREE, x0, y, z), v3(THREE, x1, y, z), r, mat, nome, seg, r2));
  // tambor de freio (gira com a polia)
  const tambor = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.10, 96), M.aco); tambor.name = 'tambor_freio'; tambor.rotation.z = Math.PI / 2; tambor.position.set(-0.15, 0, 0); giro.add(tambor);
  const tc = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.104, 64), M.maquina); tc.rotation.z = Math.PI / 2; tc.position.set(-0.15, 0, 0); giro.add(tc);
  // motor: flange A, carcaça com aletas axiais, tampa B, encoder; caixa de ligação com prensa-cabo; placa de identificação
  cx(-0.235, -0.215, 0.33, M.maquina, 'flange_motor');
  cx(-0.60, -0.235, 0.30, M.maquina, 'motor');
  cx(-0.64, -0.60, 0.29, M.maquina, 'tampa_motor', 64, 0.25);
  cx(-0.70, -0.64, 0.07, M.maquina, 'encoder', 32, 0.065);
  cx(-0.708, -0.70, 0.05, M.aco, 'encoder_tampa', 32);
  const gAl = [];
  for (let k = 0; k < 30; k++) {
    const a = k / 30 * Math.PI * 2; if (Math.abs(Math.sin(a) - 1) < 0.08 || Math.cos(a) < -0.55 || (Math.sin(a) > 0.85)) continue;   // livre: placa (+z) e pedestal (−y)
    const g = new THREE.BoxGeometry(0.33, 0.028, 0.009).toNonIndexed(); g.translate(0, 0.30 + 0.012, 0); g.rotateX(a); g.translate(-0.4175, yc, zc); gAl.push(g);
  }
  add(new THREE.Mesh(fundir(gAl), M.maquina)).name = 'aletas_motor';
  // flanges com parafusos (anel de 16)
  const gp = [];
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; gp.push(gHex(THREE, v3(THREE, -0.207, yc + Math.cos(a) * 0.31, zc + Math.sin(a) * 0.31), 'x', 0.01, 0.012)); gp.push(gHex(THREE, v3(THREE, -0.646, yc + Math.cos(a) * 0.235, zc + Math.sin(a) * 0.235), 'x', 0.008, 0.01)); }
  add(new THREE.Mesh(fundir(gp), M.acoEscuro)).name = 'parafusos_motor';
  B(-0.52, -0.33, yc + 0.28, yc + 0.40, zc - 0.10, zc + 0.10, M.maquina, 'caixa_ligacao', { raio: 0.012 });
  B(-0.53, -0.32, yc + 0.40, yc + 0.415, zc - 0.11, zc + 0.11, M.maquina, 'tampa_caixa_ligacao', { raio: 0.004 });
  cx(-0.33, -0.29, 0.022, M.borracha, 'prensa_cabo', 16, null, yc + 0.35, zc + 0.04);
  B(-0.50, -0.38, yc - 0.05, yc + 0.05, zc + 0.300, zc + 0.304, M.galvanizado, 'placa_motor');
  // eixo e mancal externo (lado +x), com mancal de rolamento em bloco
  cx(-0.225, 0.20, 0.045, M.aco, 'eixo_motriz', 32);
  cx(0.10, 0.18, 0.085, M.maquina, 'mancal', 48);
  B(0.095, 0.185, piso + 0.18, yc - 0.03, zc - 0.075, zc + 0.075, M.maquina, 'mancal_pe', { raio: 0.008 });
  B(0.08, 0.20, piso + 0.04, piso + 0.18, zc - 0.13, zc + 0.13, M.base, 'base_mancal', { raio: 0.006 });
  cx(0.20, 0.215, 0.05, M.acoEscuro, 'tampa_eixo', 24);
  // base: dois perfis U longitudinais sobre coxins de borracha (não cruzam o plano dos cabos x ∈ ±0,04), travessas e pedestal
  for (const s of [-1, 1]) {
    const zb = zc + s * 0.26;
    add(caixa(THREE, M, -0.78, -0.115, piso + 0.04, piso + 0.16, zb - 0.035, zb + 0.035, M.base, null, 'base_perfil', { raio: 0.004 }));   // para antes do rebordo do furo
    for (const xx of [-0.70, -0.16]) add(cilindro(THREE, v3(THREE, xx, piso, zb), v3(THREE, xx, piso + 0.04, zb), 0.045, M.borracha, 'amortecedor_base', 20));
  }
  for (const xx of [-0.74, -0.15]) B(xx - 0.03, xx + 0.03, piso + 0.055, piso + 0.145, zc - 0.225, zc + 0.225, M.base, 'travessa_base');
  for (const s of [-1, 1]) add(cilindro(THREE, v3(THREE, 0.14, piso, zc + s * 0.09), v3(THREE, 0.14, piso + 0.04, zc + s * 0.09), 0.035, M.borracha, 'amortecedor_base', 20));
  B(-0.58, -0.26, piso + 0.16, yc - 0.27, zc - 0.20, zc + 0.20, M.maquina, 'pedestal_motor', { raio: 0.015 });
  const gpb = []; for (const s of [-1, 1]) for (const xx of [-0.55, -0.42, -0.29]) gpb.push(gHex(THREE, v3(THREE, xx, piso + 0.165, zc + s * 0.17), 'y', 0.013, 0.012));
  add(new THREE.Mesh(fundir(gpb), M.acoEscuro)).name = 'parafusos_base';

  // freio eletromecânico de tambor: 2 braços articulados embaixo, lonas, molas no tirante, eletroímã que abre, alavanca de liberação manual
  const freio = new THREE.Group(); freio.name = 'freio'; raiz.add(freio);
  const bracos = [];
  for (const s of [-1, 1]) {
    freio.add(caixa(THREE, M, -0.19, -0.11, piso + 0.16, yc - 0.27, zc + s * 0.245 - 0.03, zc + s * 0.245 + 0.03, M.base, null, 'suporte_freio', { raio: 0.006 }));
    const braco = new THREE.Group(); braco.position.set(-0.15, yc - 0.26, zc + s * 0.245); freio.add(braco);
    braco.add(caixa(THREE, M, -0.025, 0.025, 0, 0.52, -0.012, 0.012, M.maquina, null, 'braco_freio', { raio: 0.005 }));
    braco.add(caixa(THREE, M, -0.045, 0.045, 0.14, 0.38, s > 0 ? -0.0395 : 0.012, s > 0 ? -0.012 : 0.0395, M.aco, null, 'sapata_freio', { raio: 0.004 }));
    braco.add(caixa(THREE, M, -0.043, 0.043, 0.15, 0.37, s > 0 ? -0.0445 : 0.0395, s > 0 ? -0.0395 : 0.0445, M.lona, null, 'lona_freio'));
    braco.add(cilindro(THREE, v3(THREE, 0, 0, -0.025), v3(THREE, 0, 0, 0.025), 0.014, M.aco, 'pino_freio', 16));
    braco.userData.s = s; bracos.push(braco);
    // mola de fechamento no tirante (por fora do braço)
    const ml = mola(THREE, 0.022, 0.004, 0.11, 7, M.amarelo, 'mola_freio'); ml.rotation.x = s * Math.PI / 2; ml.position.set(-0.15, yc + 0.235, zc + s * 0.26); freio.add(ml);
    const pc = sextavado(THREE, 0.016, 0.016, M.acoEscuro, 'porca_freio'); pc.rotation.x = Math.PI / 2; pc.position.set(-0.15, yc + 0.235, zc + s * 0.378); freio.add(pc);
  }
  freio.add(cilindro(THREE, v3(THREE, -0.15, yc + 0.235, zc - 0.39), v3(THREE, -0.15, yc + 0.235, zc + 0.39), 0.008, M.aco, 'tirante_freio', 12));
  freio.add(cilindro(THREE, v3(THREE, -0.15, yc + 0.215, zc - 0.13), v3(THREE, -0.15, yc + 0.215, zc + 0.13), 0.075, M.maquina, 'eletroima', 40));
  freio.add(cilindro(THREE, v3(THREE, -0.15, yc + 0.215, zc - 0.135), v3(THREE, -0.15, yc + 0.215, zc - 0.13), 0.06, M.galvanizado, 'eletroima_tampa', 32));
  freio.add(cilindro(THREE, v3(THREE, -0.15, yc + 0.29, zc + 0.05), v3(THREE, -0.15, yc + 0.50, zc + 0.16), 0.009, M.vermelho, 'alavanca_liberacao', 10));
  freio.add(cilindro(THREE, v3(THREE, -0.15, yc + 0.49, zc + 0.155), v3(THREE, -0.15, yc + 0.56, zc + 0.19), 0.018, M.vermelho, 'manopla_liberacao', 16));
  return {
    grupo: raiz, giro,
    definirFreio(aberto) { for (const b of bracos) b.rotation.x = b.userData.s * aberto * 0.03; },
  };
}

// ---------- cabos: trechos verticais (variam com x), arcos e tangente (fixos); a textura acompanha o cabo ----------
function criarCabos(THREE, M, geo) {
  const raiz = new THREE.Group(); raiz.name = 'cabos';
  const n = geo.cabos.quantidade, passo = geo.cabos.passo_canal, r = geo.cabos.diametro / 2;
  const PM = geo.polia_motriz, PD = geo.polia_desvio, T = geo.tangente;
  const cm = new THREE.Vector2(PM.centro[2], PM.centro[1]), cd = new THREE.Vector2(PD.centro[2], PD.centro[1]);
  const LAY = 0.065;                        // passo de cocha (acabamento visual)
  const trechos = [];
  // cada trecho tem cópias próprias (repeat/offset próprios) das texturas de todos os níveis de borrão do seu eixo
  const mat = (eixo) => { const m = M.cabo.clone();
    m.userData.niveis = M._caboNiveis[eixo].map(t => ({ map: t.map.clone(), normalMap: t.normalMap.clone() }));
    m.map = m.userData.niveis[0].map; m.normalMap = m.userData.niveis[0].normalMap; return m; };
  const tubo = (pts2, x) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts2.map(p => new THREE.Vector3(x, p.y, p.x))), Math.max(8, pts2.length * 2), r, 12, false);
  const arco = (c, raio, a0, a1, k = 48) => Array.from({ length: k + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / k; return new THREE.Vector2(c.x + raio * Math.cos(a), c.y + raio * Math.sin(a)); });
  const beta = Math.atan2(T.normal[1], T.normal[0]);
  const Larco1 = PM.raio * geo.abracamento_motriz_rad, Larco2 = PD.raio * geo.abracamento_desvio_rad, Lt = T.comprimento;
  for (let k = 0; k < n; k++) {
    const x = (k - (n - 1) / 2) * passo;
    const vert = (nome) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 12, 1, true), mat('v')); m.name = nome; m.castShadow = true; raiz.add(m); return m; };
    const vc = vert('cabo_lado_cabine'), vp = vert('cabo_lado_contrapeso');
    const pa = arco(cm, PM.raio + r - 0.002, 0, beta), pb = arco(cd, PD.raio + r - 0.002, beta, Math.PI);
    const ma = new THREE.Mesh(tubo(pa, x), mat('u')), mt = new THREE.Mesh(tubo([pa[pa.length - 1], pb[0]], x), mat('u')), mb = new THREE.Mesh(tubo(pb, x), mat('u'));
    for (const m of [ma, mt, mb]) { m.castShadow = true; m.name = 'cabo_fixo'; raiz.add(m); }
    trechos.push({ x, vc, vp, ma, mt, mb });
  }
  const yTopoCab = PM.centro[1], yTopoCp = PD.centro[1];
  const zCab = PM.centro[2] + PM.raio + r - 0.002, zCp = PD.centro[2] - PD.raio - r + 0.002;
  const ajustar = (m, s0, L, eixoU, nivel) => {
    const nv = m.material.userData.niveis[nivel]; m.material.map = nv.map; m.material.normalMap = nv.normalMap;
    for (const t of [m.material.map, m.material.normalMap]) { if (eixoU) { t.repeat.set(L / LAY, 1); t.offset.set(s0 / LAY % 1, 0); } else { t.repeat.set(1, L / LAY); t.offset.set(0, s0 / LAY % 1); } } };
  return {
    grupo: raiz,
    // vel: velocidade do cabo (m/s) no instante → nível de borrão (obturador de 180°: anda vel/(2·fps) durante a exposição)
    atualizar(yAlcaCab, yAlcaCp, vel = 0, fps = 30) {
      const Lc = yTopoCab - yAlcaCab, Lp = yTopoCp - yAlcaCp;
      const px = 64 * Math.abs(vel) / (2 * fps) / LAY, niv = M._caboBorraoPx.reduce((b, v, i) => Math.abs(v - px) < Math.abs(M._caboBorraoPx[b] - px) ? i : b, 0);
      for (const t of trechos) {
        t.vc.scale.set(1, Lc, 1); t.vc.position.set(t.x, (yTopoCab + yAlcaCab) / 2, zCab);
        t.vp.scale.set(1, Lp, 1); t.vp.position.set(t.x, (yTopoCp + yAlcaCp) / 2, zCp);
        ajustar(t.vc, 0, Lc, false, niv);
        ajustar(t.ma, Lc, Larco1, true, niv); ajustar(t.mt, Lc + Larco1, Lt, true, niv); ajustar(t.mb, Lc + Larco1 + Lt, Larco2, true, niv);
        ajustar(t.vp, Lc + Larco1 + Lt + Larco2, Lp, false, niv);
      }
      return Lc + Larco1 + Lt + Larco2 + Lp;
    },
    pontas: { zCab, zCp, yTopoCab, yTopoCp },
  };
}

// ---------- cabo de manobra (flexível, liga a cabine ao quadro): laço que desce com metade da velocidade da cabine ----------
// Perna presa sob a cabine (x = −0,45; z = −0,45) e perna fixa na parede do poço a meia altura (x = −0,85).
// Comprimento constante: (y_cab − y_laço) + (y_fixo − y_laço) + πr = L. Fora da planta da cabine e do contrapeso.
function criarCaboManobra(THREE, M, geo) {
  const raiz = new THREE.Group(); raiz.name = 'cabo_manobra';
  const xa = -0.45, xb = -0.85, zz = -0.45, r = (xa - xb) / 2, xm = (xa + xb) / 2, rt = 0.011;
  const yFixo = geo.niveis[Math.floor(geo.niveis.length / 2)] - 0.5, dy0 = 0.40;          // ponto fixo; fixação 0,40 m abaixo do piso da cabine
  const L = (0 - dy0 - (-0.75)) + (yFixo - (-0.75)) + Math.PI * r;                         // laço em −0,75 quando x = 0
  const mat = M.caboEletrico;
  const perna = (nome) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rt, 1, 10, 1, true), mat); m.name = nome; m.castShadow = true; raiz.add(m); return m; };
  const pa = perna('cabo_manobra_cabine'), pb = perna('cabo_manobra_fixo');
  const laco = new THREE.Mesh(new THREE.TorusGeometry(r, rt, 8, 32, Math.PI), mat); laco.rotation.z = Math.PI; laco.name = 'cabo_manobra_laco'; raiz.add(laco);
  raiz.add(caixa(THREE, M, xb - 0.06, xb + 0.06, yFixo - 0.04, yFixo + 0.10, zz - 0.06, zz + 0.06, M.galvanizado, null, 'cabo_manobra_fixacao', { raio: 0.004 }));
  raiz.add(caixa(THREE, M, P_X0(geo), xb - 0.06, yFixo + 0.0, yFixo + 0.06, zz - 0.04, zz + 0.04, M.galvanizado, null, 'cabo_manobra_fixacao'));
  return {
    grupo: raiz,
    atualizar(x) {
      const yc = x - dy0, yl = (yc + yFixo - (L - Math.PI * r)) / 2;
      pa.scale.y = yc - yl; pa.position.set(xa, (yc + yl) / 2, zz);
      pb.scale.y = yFixo - yl; pb.position.set(xb, (yFixo + yl) / 2, zz);
      laco.position.set(xm, yl, zz);
      return { yl, L };
    },
  };
}
const P_X0 = (geo) => geo.poco.x[0];

export { polia, criarGuias, criarCabine, criarContrapeso, criarMaquina, criarCabos, criarCaboManobra, placaComFuros, lote, instancias, gCaixa, fundir };

// ---------- mobiliário (peças simples, variadas por semente; tudo voltado para o corte em +x) ----------
function mobilia(THREE, M, Lt, tipo, x, y, z, R) {
  const bx = (x0, x1, y0, y1, z0, z1, mat, raio = 0) => Lt.add(caixa(THREE, M, x0, x1, y + y0, y + y1, z0, z1, mat, null, 'movel', { raio }));
  const pe = (xx, zz, h, r = 0.018, mat = M.acoEscuro) => Lt.add(cilindro(THREE, v3(THREE, xx, y, zz), v3(THREE, xx, y + h, zz), r, mat, 'movel', 8));
  const tec = [M.tecido, M.tecido2, M.tecido3][Math.floor(R() * 3)];
  const luminaria = (xx, zz, yTeto) => { Lt.add(cilindro(THREE, v3(THREE, xx, yTeto - 0.75, zz), v3(THREE, xx, yTeto, zz), 0.004, M.caboEletrico, 'movel', 6));
    Lt.add(cilindro(THREE, v3(THREE, xx, yTeto - 0.95, zz), v3(THREE, xx, yTeto - 0.75, zz), 0.22, M.luzQuente, 'movel', 24, 0.05)); };
  if (tipo === 'sala') {                       // sofá de 1,70 m encostado em −x, tapete, mesa de centro, luminária de pé (cabe em 1,92 m)
    bx(x, x + 0.9, 0.10, 0.44, z - 0.85, z + 0.85, tec, 0.05); bx(x, x + 0.22, 0.44, 0.86, z - 0.85, z + 0.85, tec, 0.06);
    for (const s of [-1, 1]) bx(x, x + 0.9, 0.10, 0.62, s > 0 ? z + 0.67 : z - 0.85, s > 0 ? z + 0.85 : z - 0.67, tec, 0.05);
    for (const s of [-1, 1]) bx(x + 0.22, x + 0.86, 0.44, 0.54, s > 0 ? z + 0.01 : z - 0.66, s > 0 ? z + 0.66 : z - 0.01, tec, 0.05);
    for (const [a, b] of [[0.05, -0.80], [0.85, -0.80], [0.05, 0.80], [0.85, 0.80]]) pe(x + a, z + b, 0.10, 0.02);
    bx(x + 1.0, x + 2.7, 0.015, 0.022, z - 0.80, z + 0.80, M.tecido2);
    bx(x + 1.4, x + 2.2, 0.36, 0.40, z - 0.45, z + 0.45, M.tampo, 0.01);
    for (const [a, b] of [[1.45, -0.4], [2.15, -0.4], [1.45, 0.4], [2.15, 0.4]]) pe(x + a, z + b, 0.36, 0.015);
    pe(x + 1.0, z + 0.72, 1.55, 0.012); Lt.add(cilindro(THREE, v3(THREE, x + 1.0, y + 1.45, z + 0.72), v3(THREE, x + 1.0, y + 1.72, z + 0.72), 0.17, M.luzQuente, 'movel', 20, 0.11));
    Lt.add(cilindro(THREE, v3(THREE, x + 1.0, y + 0.001, z + 0.72), v3(THREE, x + 1.0, y + 0.02, z + 0.72), 0.14, M.acoEscuro, 'movel', 20));
  } else if (tipo === 'jantar') {             // mesa com 4 cadeiras e pendente
    bx(x - 0.45, x + 0.45, 0.72, 0.76, z - 0.8, z + 0.8, M.madeiraPorta, 0.01);
    for (const [a, b] of [[-0.4, -0.72], [0.4, -0.72], [-0.4, 0.72], [0.4, 0.72]]) pe(x + a, z + b, 0.72, 0.022, M.madeiraPorta);
    for (const s of [-1, 1]) for (const zz of [-0.4, 0.4]) {
      const xc = x + s * 0.62; bx(xc - 0.22, xc + 0.22, 0.44, 0.48, z + zz - 0.22, z + zz + 0.22, tec, 0.02);
      bx(s > 0 ? xc + 0.18 : xc - 0.22, s > 0 ? xc + 0.22 : xc - 0.18, 0.48, 0.92, z + zz - 0.21, z + zz + 0.21, tec, 0.02);
      for (const [a, b] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) pe(xc + a, z + zz + b, 0.44, 0.012);
    }
    return 'pendente';
  } else if (tipo === 'quarto') {              // cama de 1,20 m com cabeceira em −x, criados, abajures (cabe na faixa de 1,92 m)
    bx(x, x + 2.0, 0.0, 0.34, z - 0.6, z + 0.6, M.madeiraPorta, 0.02); bx(x + 0.02, x + 1.98, 0.34, 0.54, z - 0.58, z + 0.58, M.forro, 0.05);
    bx(x + 0.9, x + 1.99, 0.40, 0.58, z - 0.61, z + 0.61, tec, 0.04);
    for (const s of [-1, 1]) bx(x + 0.08, x + 0.48, 0.54, 0.66, z + s * 0.29 - 0.24, z + s * 0.29 + 0.24, M.forro, 0.05);
    bx(x - 0.06, x - 0.001, 0.001, 1.10, z - 0.64, z + 0.64, M.tecido, 0.02);
    for (const s of [-1, 1]) { bx(x, x + 0.40, 0.001, 0.5, z + s * 0.77 - 0.14, z + s * 0.77 + 0.14, M.madeiraPorta, 0.01);
      Lt.add(cilindro(THREE, v3(THREE, x + 0.20, y + 0.6, z + s * 0.77), v3(THREE, x + 0.20, y + 0.80, z + s * 0.77), 0.10, M.luzQuente, 'movel', 18, 0.07)); pe(x + 0.20, z + s * 0.77, 0.6, 0.01); }
  } else {                                     // escritório: mesa de 1,20 m, monitor, cadeira, estante de 0,60 m ao lado (cabe em 1,92 m)
    bx(x, x + 0.7, 0.72, 0.75, z - 0.6, z + 0.6, M.tampo, 0.008);
    for (const [a, b] of [[0.05, -0.55], [0.65, -0.55], [0.05, 0.55], [0.65, 0.55]]) pe(x + a, z + b, 0.72, 0.015);
    bx(x + 0.08, x + 0.11, 0.85, 1.20, z - 0.32, z + 0.32, M.borracha, 0.004); bx(x + 0.11, x + 0.113, 0.87, 1.18, z - 0.30, z + 0.30, M.luzFria);
    pe(x + 0.095, z, 0.85, 0.02);
    bx(x + 0.85, x + 1.3, 0.45, 0.52, z - 0.23, z + 0.23, tec, 0.03); bx(x + 1.24, x + 1.3, 0.52, 1.0, z - 0.22, z + 0.22, tec, 0.03); pe(x + 1.07, z, 0.45, 0.02);
    const zs = z + 0.96; bx(x - 0.05, x + 0.30, 0.001, 2.0, zs - 0.30, zs + 0.30, M.madeiraPorta, 0.005);
    const cores = [M.tecido, M.tecido2, M.tecido3, M.vermelho, M.paredeAcento];
    for (let p = 0; p < 4; p++) for (let b = 0; b < 6; b++) { const h = 0.2 + R() * 0.1; bx(x + 0.04, x + 0.28, 0.08 + p * 0.48, 0.08 + p * 0.48 + h, zs - 0.275 + b * 0.093, zs - 0.275 + b * 0.093 + 0.08, cores[Math.floor(R() * cores.length)]); }
  }
  return null;
}

// ---------- quadro do inversor com a porta aberta (opção quadroAberto; usado só na produção do EP04) ----------
// caixa sem a porta, fundo de montagem, inversor regenerativo (dissipador aletado, display), contatores, bornes e canaletas;
// porta aberta ~105° presa na dobradiça do lado x1. Peças individuais (nomes 'quadro_*') para rótulos e destaque.
function quadroAberto(THREE, M, S, x0, x1, yL1, hq, zR0) {
  const zf = zR0 + 0.42, y0 = yL1 + 0.10, y1 = yL1 + hq, e = 0.015;
  S(x0, x1, y0, y0 + e, zR0, zf, M.painel, 'quadro_caixa'); S(x0, x1, y1 - e, y1, zR0, zf, M.painel, 'quadro_caixa');
  S(x0, x0 + e, y0, y1, zR0, zf, M.painel, 'quadro_caixa'); S(x1 - e, x1, y0, y1, zR0, zf, M.painel, 'quadro_caixa');
  S(x0, x1, y0, y1, zR0, zR0 + e, M.painel, 'quadro_caixa');
  const zp = zR0 + 0.03;   // placa de montagem
  S(x0 + 0.03, x1 - 0.03, y0 + 0.04, y1 - 0.04, zR0 + e, zp, M.galvanizado, 'quadro_placa');
  // inversor: corpo, dissipador aletado em cima, display e teclado
  const ix0 = x0 + 0.08, ix1 = x1 - 0.08, iy0 = y0 + 0.75, iy1 = y0 + 1.35;
  S(ix0, ix1, iy0, iy1, zp, zp + 0.2, M.acoEscuro, 'quadro_inversor', { raio: 0.008 });
  for (let k = 0; k < 9; k++) { const xx = ix0 + 0.03 + k * (ix1 - ix0 - 0.06) / 8; S(xx - 0.004, xx + 0.004, iy1, iy1 + 0.12, zp + 0.02, zp + 0.18, M.galvanizado, 'quadro_dissipador'); }
  S(ix0 + 0.06, ix1 - 0.06, iy0 + 0.36, iy0 + 0.47, zp + 0.2, zp + 0.206, M.sinalVerde, 'quadro_display');
  for (let k = 0; k < 4; k++) S(ix0 + 0.07 + k * 0.06, ix0 + 0.11 + k * 0.06, iy0 + 0.25, iy0 + 0.29, zp + 0.2, zp + 0.208, M.botao, 'quadro_tecla');
  S(ix0, ix1, iy0 + 0.05, iy0 + 0.12, zp + 0.2, zp + 0.203, M.amarelo, 'quadro_etiqueta');
  // trilho DIN com contatores e disjuntores, régua de bornes, canaletas cinza
  S(x0 + 0.05, x1 - 0.05, y0 + 0.5, y0 + 0.535, zp, zp + 0.008, M.galvanizado, 'quadro_trilho');
  for (let k = 0; k < 5; k++) { const xx = x0 + 0.08 + k * 0.07; S(xx, xx + 0.055, y0 + 0.44, y0 + 0.6, zp + 0.008, zp + 0.11, k < 3 ? M.painel : M.acoEscuro, 'quadro_contator', { raio: 0.004 }); }
  S(x0 + 0.05, x1 - 0.05, y0 + 0.18, y0 + 0.24, zp, zp + 0.05, M.acoEscuro, 'quadro_bornes');
  for (const yy of [y0 + 0.3, y0 + 0.66, y1 - 0.12]) S(x0 + 0.04, x1 - 0.04, yy, yy + 0.05, zp, zp + 0.06, M.forro, 'quadro_canaleta');
  // porta aberta (gira em torno da dobradiça em x1, z = zf)
  const porta = new THREE.Group(); porta.position.set(x1, 0, zf); porta.rotation.y = -1.83;
  porta.add(caixa(THREE, M, -(x1 - x0) + 0.02, 0, y0 + 0.03, y1 - 0.03, 0, 0.012, M.painel, null, 'quadro_porta', { raio: 0.004 }));
  porta.add(caixa(THREE, M, -(x1 - x0) + 0.06, -0.04, y0 + 0.4, y0 + 0.9, 0.012, 0.016, M.forro, null, 'quadro_porta_esquema'));
  S.raiz.add(porta);
}

// ---------- prédio em corte: poço, andares com hall e apartamentos, fachada, casa de máquinas, fundo do poço ----------
function criarPredio(THREE, M, geo, o) {
  const raiz = new THREE.Group(); raiz.name = 'predio';
  const P = geo.poco, e = P.parede, cx = o.corteX, R = rng(20251203);
  const yb = geo.fundo_poco - 0.3, yt = geo.teto_poco, yf = geo.fundo_poco;
  const W = (x0, x1, y0, y1, z0, z1, mat = M.concreto, nome = 'parede', op = {}) => {
    const xa = Math.min(x1, cx); if (xa - x0 < 1e-4) return null;
    const m = caixa(THREE, M, x0, xa, y0, y1, z0, z1, mat, cx, nome, op); raiz.add(m); return m;
  };
  const S = (x0, x1, y0, y1, z0, z1, mat, nome, op = {}) => { const m = caixa(THREE, M, x0, x1, y0, y1, z0, z1, mat, null, nome, op); raiz.add(m); return m; };
  S.raiz = raiz;
  const vao = geo.cabine.porta.vao / 2, hp = geo.cabine.porta.altura, niveis = geo.niveis, n = niveis.length;
  const ext = o.predioExt || { x: [-7.0, cx], z: [-5.0, 5.0] };
  const zH0 = P.z[1] + e, zH1 = 2.9, zA0 = 3.02, zF = ext.z[1] - 0.06, zB = ext.z[0] + 0.06, zN = P.z[0] - e, xW = ext.x[0] + 0.06, xHall = -4.2, xCore = P.x[0] - e;

  // poço: fundo, laterais, fundo e frente com vãos
  W(P.x[0] - e, cx, yb, yf, P.z[0] - e, P.z[1] + e, M.concreto, 'fundo_poco');
  W(P.x[0] - e, P.x[0], yf, yt, P.z[0] - e, P.z[1] + e, M.concreto, 'parede_lateral');
  W(P.x[0], cx, yf, yt, P.z[0] - e, P.z[0], M.concreto, 'parede_fundo');
  if (cx > P.x[1] + e - 1e-6) W(P.x[1], P.x[1] + e, yf, yt, P.z[0] - e, P.z[1] + e, M.concreto, 'parede_lateral_x');
  for (let k = 0; k < n; k++) {
    const y0 = niveis[k], y1 = k + 1 < n ? niveis[k + 1] : yt;
    W(P.x[0], -vao - 0.05, k ? y0 : yf, y1, P.z[1], P.z[1] + e, M.concreto, 'parede_frontal');
    W(vao + 0.05, cx, k ? y0 : yf, y1, P.z[1], P.z[1] + e, M.concreto, 'parede_frontal');
    W(-vao - 0.05, vao + 0.05, y0 + hp + 0.08, y1, P.z[1], P.z[1] + e, M.concreto, 'verga');
    if (k === 0) W(-vao - 0.05, vao + 0.05, yf, y0, P.z[1], P.z[1] + e, M.concreto, 'parede_frontal');
  }
  const pegada = { x: [P.x[0] - e, cx + 1], z: [P.z[0] - e, P.z[1] + e] };
  const portasPav = [];

  for (let k = 0; k < n; k++) {
    const y0 = niveis[k], yTeto = (k + 1 < n ? niveis[k + 1] : niveis[k] + 3.0) - geo.laje;
    const LH = lote(THREE), LA = lote(THREE), LB = lote(THREE);
    const add = (Lt, x0, x1, y0_, y1_, z0, z1, mat, op = {}) => Lt.add(caixa(THREE, M, x0, x1, y0_, y1_, z0, z1, mat, null, 'acabamento', op));
    raiz.add(placaComFuros(THREE, M, ext.x, [y0 - geo.laje, y0], ext.z, [pegada], M.laje, cx, 'laje_andar'));

    // --- hall: porcelanato, forro com luminárias, revestimento de pedra em volta da porta, botoeira, lanterna, placa ---
    W(xHall, cx, y0, y0 + 0.012, zH0, zH1, M.piso, 'piso_hall', { tile: 1.2 });
    W(xHall, cx, y0 + 2.6, y0 + 2.62, zH0, zH1, M.forro, 'forro_hall');
    for (const xx of [-3.3, -1.8, -0.3]) add(LH, xx - 0.3, xx + 0.3, y0 + 2.596, y0 + 2.6, 1.75, 2.35, M.luz);
    W(xCore, -vao - 0.05, y0 + 0.012, y0 + 2.6, zH0, zH0 + 0.015, M.revest, 'revestimento');
    W(vao + 0.05, cx, y0 + 0.012, y0 + 2.6, zH0, zH0 + 0.015, M.revest, 'revestimento');
    W(-vao - 0.05, vao + 0.05, y0 + hp + 0.08, y0 + 2.6, zH0, zH0 + 0.015, M.revest, 'revestimento');
    add(LH, -0.20, 0.20, y0 + 2.27, y0 + 2.33, zH0 + 0.015, zH0 + 0.022, M.inox);
    add(LH, -0.18, 0.18, y0 + 2.28, y0 + 2.32, zH0 + 0.022, zH0 + 0.025, M.luzFria);
    add(LH, vao + 0.16, vao + 0.26, y0 + 1.0, y0 + 1.22, zH0 + 0.015, zH0 + 0.025, M.inox, { raio: 0.002 });
    for (const [yy, mt] of [[1.15, M.botaoLuz], [1.07, M.botao]]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.006, 20), mt); b.rotation.x = Math.PI / 2; b.position.set(vao + 0.21, y0 + yy, zH0 + 0.028); LH.add(b); }
    { const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.26), M.placa(k === 0 ? 'T' : String(k))); pl.position.set(-0.85, y0 + 1.62, zH0 + 0.017); LH.add(pl);
      add(LH, -0.99, -0.71, y0 + 1.48, y0 + 1.76, zH0 + 0.015, zH0 + 0.0165, M.rodape); }
    // parede do núcleo (escada) com porta corta-fogo e sinal de saída; parede do fim do hall
    W(xHall, xCore, y0, yTeto, 1.07, zH0, M.parede, 'parede_nucleo');
    add(LH, -3.15, -2.25, y0 + 0.012, y0 + 2.1, zH0, zH0 + 0.012, M.painel, { raio: 0.004 });
    add(LH, -2.40, -2.34, y0 + 0.95, y0 + 1.05, zH0 + 0.012, zH0 + 0.04, M.acoEscuro);
    add(LH, -2.85, -2.55, y0 + 2.2, y0 + 2.32, zH0, zH0 + 0.03, M.sinalVerde);
    W(xHall - 0.12, xHall, y0, yTeto, 1.07, zA0, M.paredeAcento, 'parede_hall_fim');
    // parede do fundo do hall com 2 portas de apartamento (madeira, guarnições, maçanetas) e rodapés
    W(xHall, cx, y0, yTeto, zH1, zA0, M.parede, 'parede_hall');
    const portasApto = [-1.6, -3.25];
    for (const dx of portasApto) {
      add(LH, dx - 0.45, dx + 0.45, y0 + 0.012, y0 + 2.1, zH1 - 0.015, zH1, M.madeiraPorta, { raio: 0.003 });
      add(LH, dx - 0.53, dx - 0.45, y0 + 0.012, y0 + 2.18, zH1 - 0.01, zH1, M.forro); add(LH, dx + 0.45, dx + 0.53, y0 + 0.012, y0 + 2.18, zH1 - 0.01, zH1, M.forro);
      add(LH, dx - 0.45, dx + 0.45, y0 + 2.1, y0 + 2.18, zH1 - 0.01, zH1, M.forro);
      LH.add(cilindro(THREE, v3(THREE, dx + 0.36, y0 + 1.02, zH1 - 0.015), v3(THREE, dx + 0.36, y0 + 1.02, zH1 - 0.06), 0.008, M.inox, 'macaneta', 10));
      LH.add(cilindro(THREE, v3(THREE, dx + 0.36, y0 + 1.02, zH1 - 0.06), v3(THREE, dx + 0.24, y0 + 1.02, zH1 - 0.06), 0.009, M.inox, 'macaneta', 10));
      add(LH, dx - 0.07, dx + 0.07, y0 + 1.5, y0 + 1.58, zH1 - 0.02, zH1 - 0.015, M.inox);
    }
    W(-1.6 + 0.53, cx, y0 + 0.012, y0 + 0.09, zH1 - 0.012, zH1, M.rodape, 'rodape');
    add(LH, -3.25 + 0.53, -1.6 - 0.53, y0 + 0.012, y0 + 0.09, zH1 - 0.012, zH1, M.rodape); add(LH, xHall, -3.25 - 0.53, y0 + 0.012, y0 + 0.09, zH1 - 0.012, zH1, M.rodape);
    add(LH, xHall, -3.15, y0 + 0.012, y0 + 0.09, zH0, zH0 + 0.012, M.rodape); add(LH, -2.25, xCore, y0 + 0.012, y0 + 0.09, zH0, zH0 + 0.012, M.rodape);
    // fim do hall: planta + (banco ou quadro), variando por andar
    LH.add(cilindro(THREE, v3(THREE, -3.88, y0 + 0.012, 2.62), v3(THREE, -3.88, y0 + 0.5, 2.62), 0.15, M.vaso, 'vaso', 20, 0.19));
    for (let f = 0; f < 4; f++) { const sp = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17 + 0.08 * R(), 1), M.folha); sp.position.set(-3.88 + (R() - 0.5) * 0.18, y0 + 0.75 + f * 0.17, 2.62 + (R() - 0.5) * 0.18); LH.add(sp); }
    if (k % 2 === 0) { add(LH, -4.17, -3.79, y0 + 0.42, y0 + 0.47, 1.5, 2.25, M.madeiraPorta, { raio: 0.01 }); for (const zz of [1.58, 2.17]) add(LH, -4.10, -3.86, y0 + 0.012, y0 + 0.42, zz - 0.02, zz + 0.02, M.acoEscuro); }
    else { add(LH, xHall, xHall + 0.02, y0 + 1.15, y0 + 1.95, 1.45, 2.35, M.rodape); add(LH, xHall + 0.02, xHall + 0.025, y0 + 1.19, y0 + 1.91, 1.49, 2.31, [M.paredeAcento, M.tecido2, M.tecido3][k % 3]); }

    // --- apartamentos: piso de madeira, divisórias com vão de porta, luminárias, mobília (sorteada por andar) ---
    W(xW, cx, y0, y0 + 0.015, zA0, zF, M.pisoMadeira, 'piso_apto');
    W(xW, cx, y0, y0 + 0.015, zB, zN, M.pisoMadeira, 'piso_apto');
    W(xW, xHall - 0.12, y0, y0 + 0.015, zN, zA0, M.pisoMadeira, 'piso_apto');
    W(xCore, cx, y0 + 0.015, yTeto, zN - 0.012, zN, M.parede, 'acabamento_poco');
    W(xHall - 0.12, xCore, y0 + 0.015, yTeto, zN - 0.12, zN, M.parede, 'parede_nucleo');
    for (const [xd, z0, z1, Lt] of [[-3.0, zA0, zF, LA], [-3.6, zB, zN - 0.12, LB]]) {     // fundo: para na parede do núcleo, longe do pilar
      const zp0 = z0 + 0.25, zp1 = zp0 + 0.9;
      add(Lt, xd - 0.06, xd + 0.06, y0 + 0.015, yTeto, z0, zp0, M.parede); add(Lt, xd - 0.06, xd + 0.06, y0 + 0.015, yTeto, zp1, z1, M.parede);
      add(Lt, xd - 0.06, xd + 0.06, y0 + 2.1, yTeto, zp0, zp1, M.parede);
    }
    const tipos = ['sala', 'jantar', 'quarto', 'escritorio'];
    const tA = tipos[Math.floor(R() * 4)], tB = tipos[(tipos.indexOf(tA) + 1 + Math.floor(R() * 3)) % 4];
    const pos = { sala: [-2.6, 0], jantar: [-1.0, 0], quarto: [-2.4, 0], escritorio: [-1.6, -0.33] };
    for (const [t, Lt, zc, yT] of [[tA, LA, (zA0 + zF) / 2, yTeto], [tB, LB, (zB + zN) / 2 - 0.2, yTeto]]) {
      const [px, pz] = pos[t]; const r = mobilia(THREE, M, Lt, t, px, y0 + 0.015, zc + pz, R);
      if (r === 'pendente') { Lt.add(cilindro(THREE, v3(THREE, px, yT - 0.8, zc + pz), v3(THREE, px, yT, zc + pz), 0.004, M.caboEletrico, 'movel', 6)); Lt.add(cilindro(THREE, v3(THREE, px, yT - 0.98, zc + pz), v3(THREE, px, yT - 0.8, zc + pz), 0.25, M.luzQuente, 'movel', 24, 0.05)); }
    }
    for (const [xx, zz, Lt] of [[-1.55, (zA0 + zF) / 2, LA], [0.1, (zA0 + zF) / 2, LA], [-1.4, (zB + zN) / 2, LB], [-5.0, (zB + zN) / 2, LB]]) {
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 28), M.luzQuente); l.position.set(xx, yTeto - 0.01, zz); Lt.add(l);
    }
    for (const m of LH.malhas('hall_detalhes')) raiz.add(m);
    for (const m of LA.malhas('apto_frente')) raiz.add(m);
    for (const m of LB.malhas('apto_fundo')) raiz.add(m);

    // --- porta de pavimento (2 folhas no lado do poço) + marco, soleira, caixa da suspensão das portas ---
    const zf = P.z[1] - 0.0145, fs = [];
    for (const s of [-1, 1]) { const f = caixa(THREE, M, 0, vao + 0.02, 0, hp, 0, 0.025, M.inox, null, 'porta_pavimento', { raio: 0.002 }); f.userData = { s, y: y0, zf }; raiz.add(f); fs.push(f); }
    S(-vao - 0.06, vao + 0.06, y0 - 0.02, y0, P.z[1] - 0.04, P.z[1], M.aco, 'soleira_pavimento');
    for (const s of [-1, 1]) S(s > 0 ? vao : -vao - 0.05, s > 0 ? vao + 0.05 : -vao, y0 + 0.012, y0 + hp, P.z[1] + e, P.z[1] + e + 0.02, M.inox, 'marco');
    S(-vao - 0.05, vao + 0.05, y0 + hp, y0 + hp + 0.08, P.z[1] + e, P.z[1] + e + 0.02, M.inox, 'marco');
    S(-0.85, 0.85, y0 + hp + 0.03, y0 + hp + 0.26, P.z[1] - 0.034, P.z[1] - 0.002, M.galvanizado, 'caixa_suspensao_pavimento', { raio: 0.004 });
    portasPav.push(fs);
  }

  // fachada (pilares atrás da fachada-cortina, peitoril, vidro, caixilhos)
  if (o.fachada !== false) {
    const xs = [], zs = [];
    for (let xx = ext.x[0] + 0.072; xx < cx - 0.5; xx += 3.5) xs.push(xx);
    for (let k = 0; k < n; k++) {
      const y0 = niveis[k], y1 = (k + 1 < n ? niveis[k + 1] : niveis[k] + 3.0) - geo.laje;
      for (const xx of xs) for (const zz of [ext.z[0], ext.z[1]]) W(xx, xx + 0.3, y0 + 0.015, y1, zz > 0 ? zz - 0.372 : zz + 0.072, zz > 0 ? zz - 0.072 : zz + 0.372, M.concreto, 'pilar');
      for (const zz of [ext.z[0], ext.z[1]]) {
        const zf0 = zz > 0 ? zz - 0.06 : zz, zf1 = zz > 0 ? zz : zz + 0.06;
        W(ext.x[0], cx, y0, y0 + 0.9, zf0, zf1, M.laje, 'peitoril');
        W(ext.x[0] + 0.003, cx, y0 + 0.903, y1 - 0.003, zf0 + 0.02, zf1 - 0.02, M.vidro, 'vidro');
        for (let xx = ext.x[0]; xx <= cx - 0.05; xx += 1.75) W(xx, Math.min(xx + 0.05, cx), y0 + 0.9, y1, zf0 - 0.01, zf1 + 0.01, M.caixilho, 'caixilho');
      }
      S(ext.x[0], ext.x[0] + 0.06, y0, y0 + 0.9, ext.z[0] + 0.06, ext.z[1] - 0.06, M.laje, 'peitoril');
      S(ext.x[0] + 0.02, ext.x[0] + 0.04, y0 + 0.903, y1 - 0.003, ext.z[0] + 0.06, ext.z[1] - 0.06, M.vidro, 'vidro');
    }
  }
  // cobertura do último andar e platibanda
  { const yr = niveis[n - 1] + 3.0;
    raiz.add(placaComFuros(THREE, M, ext.x, [yr - geo.laje, yr], ext.z, [pegada], M.laje, cx, 'cobertura'));
    for (const zz of [ext.z[0], ext.z[1] - 0.15]) W(ext.x[0], cx, yr, yr + 1.0, zz, zz + 0.15, M.laje, 'platibanda');
    S(ext.x[0], ext.x[0] + 0.15, yr, yr + 1.0, ext.z[0] + 0.15, ext.z[1] - 0.15, M.laje, 'platibanda'); }
  if (o.chao !== false) raiz.add(placaComFuros(THREE, M, [-150, 150], [-3.0, -0.2 - 0.001], [-150, 150], [pegada], M.calcada, cx, 'chao'));

  // ---- casa de máquinas ----
  const T = geo.tangente, yL0 = geo.teto_poco, yL1 = geo.piso_casa_maquinas, yC = yL1 + geo.pe_direito_cm;
  const zDiag = (y) => T.p_motriz[0] + (T.p_desvio[0] - T.p_motriz[0]) * (y - T.p_motriz[1]) / (T.p_desvio[1] - T.p_motriz[1]);
  const zd = [zDiag(yL0), zDiag(yL1)].sort((a, b) => a - b);
  const furos = [{ x: [-0.08, 0.08], z: [geo.cabine.centro_z - 0.05, geo.cabine.centro_z + 0.05] }, { x: [-0.08, 0.08], z: [zd[0] - 0.05, zd[1] + 0.05] }];
  const xR0 = P.x[0] - e - 1.2, zR0 = P.z[0] - e - 0.5, zR1 = P.z[1] + e;
  raiz.add(placaComFuros(THREE, M, [xR0, cx], [yL0, yL1], [zR0, zR1], furos, [M.laje, M.laje, M.pisoMaq, M.laje, M.laje, M.laje], cx, 'laje_casa_maquinas'));
  W(xR0 - e, xR0, yL0, yC, zR0, zR1, M.concreto, 'parede_cm');
  W(xR0, cx, yL0, yC, zR0 - e, zR0, M.concreto, 'parede_cm');
  if (o.cobertura !== false) W(xR0 - e, cx, yC, yC + 0.2, zR0 - e, zR1, M.laje, 'cobertura_cm');
  const LM = lote(THREE), am = (x0, x1, y0, y1, z0, z1, mat, op = {}) => LM.add(caixa(THREE, M, x0, x1, y0, y1, z0, z1, mat, null, 'casa_maquinas', op));
  // rebordos amarelos nos furos dos cabos (impedem queda de objetos no poço)
  for (const f of furos) {
    const [xa, xb] = f.x, [za, zb] = f.z, t = 0.025, hh = 0.05;
    S(xa - t, xb + t, yL1, yL1 + hh, za - t, za, M.amarelo, 'rebordo_furo'); S(xa - t, xb + t, yL1, yL1 + hh, zb, zb + t, M.amarelo, 'rebordo_furo');
    S(xa - t, xa, yL1, yL1 + hh, za, zb, M.amarelo, 'rebordo_furo'); S(xb, xb + t, yL1, yL1 + hh, za, zb, M.amarelo, 'rebordo_furo');
  }
  // faixa de segurança no piso em volta da máquina (por fora dos coxins; peças individuais)
  { const [x0, x1, z0, z1, l] = [-0.95, 0.42, -0.47, 0.42, 0.05];
    S(x0, x1, yL1, yL1 + 0.002, z0, z0 + l, M.amarelo, 'faixa_piso'); S(x0, x1, yL1, yL1 + 0.002, z1 - l, z1, M.amarelo, 'faixa_piso');
    S(x0, x0 + l, yL1, yL1 + 0.002, z0 + l, z1 - l, M.amarelo, 'faixa_piso'); S(x1 - l, x1, yL1, yL1 + 0.002, z0 + l, z1 - l, M.amarelo, 'faixa_piso'); }
  // quadro de comando + inversor (RAL 7035) encostados na parede do fundo, porta voltada para +z
  for (const [x0, x1, hq] of [[-2.25, -1.60, 2.0], [-1.55, -1.05, 1.8]]) {
    am(x0, x1, yL1, yL1 + 0.10, zR0 + 0.03, zR0 + 0.40, M.base);
    if (o.quadroAberto && x0 > -1.6) { quadroAberto(THREE, M, S, x0, x1, yL1, hq, zR0); continue; }   // EP04 produção: inversor com a porta aberta
    am(x0, x1, yL1 + 0.10, yL1 + hq, zR0, zR0 + 0.42, M.painel, { raio: 0.01 });
    am(x0 + 0.02, x1 - 0.02, yL1 + 0.13, yL1 + hq - 0.03, zR0 + 0.42, zR0 + 0.428, M.painel, { raio: 0.004 });
    am(x1 - 0.08, x1 - 0.05, yL1 + 0.95, yL1 + 1.15, zR0 + 0.428, zR0 + 0.45, M.acoEscuro, { raio: 0.004 });
    for (let k = 0; k < 6; k++) am(x0 + 0.10, x1 - 0.14, yL1 + 0.25 + k * 0.035, yL1 + 0.265 + k * 0.035, zR0 + 0.428, zR0 + 0.436, M.acoEscuro);
    am(x0 + 0.08, x0 + 0.20, yL1 + hq - 0.22, yL1 + hq - 0.14, zR0 + 0.428, zR0 + 0.432, M.botaoLuz);
    for (let k = 0; k < 3; k++) am(x0 + 0.24 + k * 0.035, x0 + 0.255 + k * 0.035, yL1 + hq - 0.19, yL1 + hq - 0.175, zR0 + 0.428, zR0 + 0.433, k === 2 ? M.vermelho : M.sinalVerde);
    am(x0 + 0.09, x0 + 0.17, yL1 + 1.2, yL1 + 1.27, zR0 + 0.428, zR0 + 0.431, M.amarelo);
  }
  // eletrocalha do quadro até a máquina (com tampa) e descida em conduíte até a caixa de ligação do motor
  const yE = yL1 + 2.15, PMc = geo.polia_motriz.centro;
  am(-1.95, -1.80, yL1 + 2.0, yE, zR0 + 0.10, zR0 + 0.25, M.galvanizado);
  am(-1.95, -0.36, yE, yE + 0.08, zR0 + 0.10, zR0 + 0.25, M.galvanizado); am(-0.51, -0.36, yE, yE + 0.08, zR0 + 0.25, PMc[2] + 0.02, M.galvanizado);
  LM.add(cilindro(THREE, v3(THREE, -0.43, PMc[1] + 0.415, PMc[2]), v3(THREE, -0.43, yE, PMc[2]), 0.018, M.caboEletrico, 'conduite', 12));
  for (let k = 0; k < 4; k++) LM.add(cilindro(THREE, v3(THREE, -1.80 + k * 0.4, yE + 0.08, zR0 + 0.175), v3(THREE, -1.80 + k * 0.4, yC, zR0 + 0.175), 0.006, M.galvanizado, 'pendural', 6));
  // chave geral na parede lateral, viga de içamento no teto, luminária, veneziana de ventilação
  am(xR0, xR0 + 0.12, yL1 + 1.25, yL1 + 1.65, 0.25, 0.55, M.painel, { raio: 0.008 });
  LM.add(cilindro(THREE, v3(THREE, xR0 + 0.12, yL1 + 1.45, 0.40), v3(THREE, xR0 + 0.15, yL1 + 1.45, 0.40), 0.035, M.amarelo, 'chave_geral', 20));
  am(xR0 + 0.15, xR0 + 0.17, yL1 + 1.43, yL1 + 1.47, 0.33, 0.47, M.vermelho);
  am(xR0, cx - 0.002, yC - 0.02, yC, PMc[2] - 0.06, PMc[2] + 0.06, M.amarelo); am(xR0, cx - 0.002, yC - 0.24, yC - 0.22, PMc[2] - 0.06, PMc[2] + 0.06, M.amarelo);
  am(xR0, cx - 0.002, yC - 0.22, yC - 0.02, PMc[2] - 0.006, PMc[2] + 0.006, M.amarelo);
  am(-0.10, 0.10, yC - 0.33, yC - 0.24, PMc[2] - 0.08, PMc[2] + 0.08, M.base, { raio: 0.01 });
  // luminária do teto como peças individuais (no lote do painel, a caixa conjunta com os quadros envolvia os cabos da cabine)
  S(-1.4, -0.06, yC - 0.06, yC - 0.001, 0.55, 0.65, M.painel, 'luminaria_cm', { raio: 0.004 }); S(-1.38, -0.08, yC - 0.064, yC - 0.06, 0.56, 0.64, M.luzFria, 'luminaria_cm');
  am(xR0, xR0 + 0.02, yL1 + 1.9, yL1 + 2.3, -0.9, -0.3, M.galvanizado);
  for (let k = 0; k < 7; k++) am(xR0 + 0.02, xR0 + 0.035, yL1 + 1.93 + k * 0.05, yL1 + 1.95 + k * 0.05, -0.88, -0.32, M.acoEscuro);
  for (const m of LM.malhas('casa_maquinas_detalhes')) raiz.add(m);

  // luminárias do poço (uma por pavimento, parede do fundo, fora do alcance do contrapeso)
  for (let k = 0; k < n; k++) { S(-0.92, -0.68, niveis[k] + 1.5, niveis[k] + 1.56, P.z[0], P.z[0] + 0.04, M.luzFria, 'luminaria_poco'); }
  // fundo do poço: para-choques hidráulicos (cabine 2, contrapeso 1), escada de acesso, botoeira de parada
  for (const [xx, zz] of [[-0.3, geo.cabine.centro_z], [0.3, geo.cabine.centro_z], [0, geo.contrapeso.centro_z]]) {
    S(xx - 0.11, xx + 0.11, yf, yf + 0.03, zz - 0.11, zz + 0.11, M.base, 'base_para_choque');
    raiz.add(cilindro(THREE, v3(THREE, xx, yf + 0.03, zz), v3(THREE, xx, yf + 0.38, zz), 0.07, M.amarelo, 'para_choque', 28));
    raiz.add(cilindro(THREE, v3(THREE, xx, yf + 0.38, zz), v3(THREE, xx, yf + 0.53, zz), 0.042, M.aco, 'para_choque_haste', 20));
    raiz.add(cilindro(THREE, v3(THREE, xx, yf + 0.53, zz), v3(THREE, xx, yf + 0.56, zz), 0.055, M.borracha, 'para_choque_topo', 20));
  }
  for (const xx of [-0.97, -0.72]) S(xx - 0.015, xx + 0.015, yf, yf + 1.6, 0.70, 0.73, M.amarelo, 'escada_poco');
  for (let k = 0; k < 5; k++) raiz.add(cilindro(THREE, v3(THREE, -0.955, yf + 0.25 + k * 0.3, 0.715), v3(THREE, -0.735, yf + 0.25 + k * 0.3, 0.715), 0.012, M.amarelo, 'escada_poco', 10));
  S(-0.92, -0.78, yf + 1.1, yf + 1.3, P.z[1] - 0.04, P.z[1], M.amarelo, 'parada_poco');

  return {
    grupo: raiz,
    definirPortasPavimento(xCab, abertura) {
      for (const fs of portasPav) for (const f of fs) {
        const { s, y, zf } = f.userData, nivelada = Math.abs(xCab - y) < 0.01, a = nivelada ? abertura * (vao - 0.005) : 0;
        f.position.set(s * ((vao + 0.02) / 2 + 0.0005 + a), y + hp / 2, zf);
      }
    },
  };
}

// ---------- montagem ----------
export function criarElevador(THREE, geo, o = {}) {
  o = Object.assign({ corteX: geo.poco.x[1], predio: true, maquina: true, corteCabine: true }, o);
  const M = o.materiais || materiais(THREE);
  const raiz = new THREE.Group(); raiz.name = 'elevador';
  const predio = o.predio ? criarPredio(THREE, M, geo, o) : null; if (predio) raiz.add(predio.grupo);
  const guias = criarGuias(THREE, M, geo, o); raiz.add(guias.grupo);
  const cab = criarCabine(THREE, M, geo, o); raiz.add(cab.grupo);
  const cp = criarContrapeso(THREE, M, geo); raiz.add(cp.grupo);
  cab.grupo.traverse(m => { if (m.isMesh) m.name = 'CAB:' + (m.name || 'peca'); });
  cp.grupo.traverse(m => { if (m.isMesh) m.name = 'CP:' + (m.name || 'peca'); });
  const maq = criarMaquina(THREE, M, geo); raiz.add(maq.grupo);
  const PD = geo.polia_desvio;
  const desvio = new THREE.Group(); desvio.position.set(0, PD.centro[1], PD.centro[2]); raiz.add(desvio);
  desvio.add(polia(THREE, M, PD.raio, PD.largura, geo.cabos.quantidade, geo.cabos.passo_canal, 'polia_desvio'));
  // suporte da polia de desvio: 2 chapas penduradas num perfil U sob a laje, eixo e mancais
  for (const s of [-1, 1]) {
    raiz.add(caixa(THREE, M, s * 0.085 - 0.012, s * 0.085 + 0.012, PD.centro[1] - 0.07, geo.teto_poco - 0.12, PD.centro[2] - 0.09, PD.centro[2] + 0.09, M.maquina, null, 'suporte_desvio', { raio: 0.004 }));
    raiz.add(cilindro(THREE, v3(THREE, s * 0.097, PD.centro[1], PD.centro[2]), v3(THREE, s * 0.125, PD.centro[1], PD.centro[2]), 0.05, M.maquina, 'mancal_desvio', 32));
  }
  raiz.add(cilindro(THREE, v3(THREE, -0.13, PD.centro[1], PD.centro[2]), v3(THREE, 0.13, PD.centro[1], PD.centro[2]), 0.028, M.aco, 'eixo_desvio', 24));
  raiz.add(caixa(THREE, M, -0.35, 0.35, geo.teto_poco - 0.12, geo.teto_poco, PD.centro[2] - 0.10, PD.centro[2] + 0.10, M.maquina, null, 'viga_desvio', { raio: 0.004 }));
  const cabos = criarCabos(THREE, M, geo); raiz.add(cabos.grupo);
  const manobra = criarCaboManobra(THREE, M, geo); raiz.add(manobra.grupo);

  const est = { x: 0, portas: 0, freio: 1, L: 0, destaque: 0 };
  const yAlcaCab = x => x + geo.cabine.arcada_altura;
  const yAlcaCp = x => geo.y_alca_contrapeso_0 - x;
  if (!M._corCP) M._corCP = M.cpQuadro.color.clone();          // cor original guardada uma vez (materiais compartilhados entre planos)
  const corNeutra = new THREE.Color(0x8d9399), corCP = M._corCP;
  const PMc = geo.polia_motriz.centro;
  const api = {
    grupo: raiz, M, partes: { predio, guias, cab, cp, maq, desvio, cabos, manobra },
    estado: est, luzesCabine: cab.luzes,
    definir({ x = est.x, portas = est.portas, freio = est.freio, v = 0 } = {}) {    // v: velocidade da cabine (borrão do cabo)
      est.x = x; est.portas = portas; est.freio = freio;
      cab.grupo.position.y = x;
      cp.grupo.position.y = yAlcaCp(x);
      const th = -x;                                         // cabo sem escorregar: θ = −s/r
      maq.giro.rotation.x = th / geo.polia_motriz.raio;
      desvio.rotation.x = th / PD.raio;
      maq.definirFreio(freio);
      cab.definirPortas(portas);
      if (predio) predio.definirPortasPavimento(x, portas);
      est.L = cabos.atualizar(yAlcaCab(x), yAlcaCp(x), v);
      manobra.atualizar(x);
      return api;
    },
    // cor da armação do contrapeso: neutra (k = 0) → âmbar (k = 1); usada na revelação, na palavra "contrapeso"
    destacarContrapeso(k) { est.destaque = k; M.cpQuadro.color.lerpColors(corNeutra, corCP, Math.max(0, Math.min(1, k))); return api; },
    // pulso de brilho âmbar na armação (0..1), no instante da revelação; material compartilhado: zerar fora dela
    pulsoContrapeso(p) { M.cpQuadro.emissive.setHex(0xffa424); M.cpQuadro.emissiveIntensity = 0.4 * Math.max(0, p); return api; },
    ancoras: {
      'cabine.centro': () => v3(THREE, 0, est.x + 1.2, geo.cabine.centro_z),
      'cabine.topo': () => v3(THREE, 0, yAlcaCab(est.x), geo.cabine.centro_z),
      'cabine.porta': () => v3(THREE, 0, est.x + 1.1, geo.cabine.z_frente),
      'contrapeso.centro': () => v3(THREE, 0, yAlcaCp(est.x) - cp.altura / 2, geo.contrapeso.centro_z),
      'contrapeso.topo': () => v3(THREE, 0, yAlcaCp(est.x), geo.contrapeso.centro_z),
      'polia_motriz': () => v3(THREE, 0, PMc[1], PMc[2]),
      'polia_desvio': () => v3(THREE, 0, PD.centro[1], PD.centro[2]),
      'motor': () => v3(THREE, -0.42, PMc[1] + 0.32, PMc[2]),
      'freio': () => v3(THREE, -0.15, PMc[1] + 0.3, PMc[2]),
      'cabos.meio_cabine': () => v3(THREE, 0, (yAlcaCab(est.x) + PMc[1]) / 2, geo.cabine.centro_z),
      'cabos.meio_contrapeso': () => v3(THREE, 0, (yAlcaCp(est.x) + PD.centro[1]) / 2, geo.contrapeso.centro_z),
    },
    verificar() {
      const p = cabos.pontas;
      return {
        x: est.x, comprimento_cabo: est.L, comprimento_ref: geo.comprimento_cabo,
        ponta_cabine_dy: yAlcaCab(est.x) - (cab.grupo.position.y + geo.cabine.arcada_altura),
        ponta_cabine_dz: p.zCab - geo.cabine.centro_z, ponta_cp_dz: p.zCp - geo.contrapeso.centro_z,
        cabine_planta: cab.caixaPlanta, cp_planta: cp.caixaPlanta,
        cabine_y: [est.x - 0.95, yAlcaCab(est.x) + 0.10], cp_y: [yAlcaCp(est.x) - cp.altura - 0.04, yAlcaCp(est.x) + 0.09],
        guias_x: { cabine: guias.xGuiaCab, contrapeso: guias.xGuiaCp },
        rot_motriz: maq.giro.rotation.x, rot_desvio: desvio.rotation.x,
      };
    },
  };
  return api.definir({ x: 0 });
}
