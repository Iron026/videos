// Primitivas e materiais do modelo v2. Convenções do v1: metros, y para cima, x = largura do poço, z = profundidade.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as T from './texturas.js';

// UV em escala de mundo por projeção na direção dominante da normal: a textura continua entre peças vizinhas
// (sem costura nem textura esticada) e vale para caixas arredondadas e extrusões.
export function uvMundo(THREE, g, origem = [0, 0, 0], tile = 1.6) {
  const p = g.attributes.position, n = g.attributes.normal;
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(p.count * 2), 2));
  const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + origem[0], y = p.getY(i) + origem[1], z = p.getZ(i) + origem[2];
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    if (ax >= ay && ax >= az) uv.setXY(i, z / tile, y / tile); else if (ay >= az) uv.setXY(i, x / tile, z / tile); else uv.setXY(i, x / tile, y / tile);
  }
  uv.needsUpdate = true; return g;
}

// caixa alinhada aos eixos. raio > 0 → arestas arredondadas (nada de sólido "de livro"). corteX: face +x no plano de corte
// recebe o material de corte. tile: escala da textura (m por repetição).
export function caixa(THREE, M, x0, x1, y0, y1, z0, z1, mat, corteX = null, nome = '', { raio = 0, tile = 1.6 } = {}) {
  const w = x1 - x0, h = y1 - y0, d = z1 - z0, r = Math.min(raio, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4);
  const g = r > 0.0005 ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d);
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2;
  uvMundo(THREE, g, [cx, cy, cz], tile);
  const noCorte = corteX !== null && Math.abs(x1 - corteX) < 1e-6 && r <= 0.0005;
  let mm = Array.isArray(mat) ? mat.slice() : (noCorte ? [mat, mat, mat, mat, mat, mat] : mat);
  if (noCorte) mm[0] = M.corte;
  const m = new THREE.Mesh(g, mm);
  m.position.set(cx, cy, cz); m.name = nome; m.castShadow = true; m.receiveShadow = true;
  return m;
}

// cilindro entre dois pontos
export function cilindro(THREE, a, b, r, mat, nome = '', seg = 16, r2 = null) {
  const v = new THREE.Vector3().subVectors(b, a), m = new THREE.Mesh(new THREE.CylinderGeometry(r2 ?? r, r, v.length(), seg), mat);
  m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize());
  m.name = nome; m.castShadow = true; m.receiveShadow = true; return m;
}

// perfil extrudado ao longo de um eixo ('x','y','z'): forma 2D (THREE.Shape) no plano perpendicular
export function perfil(THREE, forma, comprimento, eixo, mat, nome = '', chanfro = 0) {
  const g = new THREE.ExtrudeGeometry(forma, { depth: comprimento, bevelEnabled: chanfro > 0, bevelThickness: chanfro, bevelSize: chanfro, bevelSegments: 1, curveSegments: 8 });
  g.translate(0, 0, -comprimento / 2);
  if (eixo === 'y') g.rotateX(-Math.PI / 2); else if (eixo === 'x') g.rotateY(Math.PI / 2);
  g.computeVertexNormals(); uvMundo(THREE, g, [0, 0, 0], 1.6);
  const m = new THREE.Mesh(g, mat); m.name = nome; m.castShadow = true; m.receiveShadow = true; return m;
}

// perfil U (canal) com a abertura voltada para +u; dimensões em metros
export function formaU(THREE, larg, alt, esp) {
  const s = new THREE.Shape();
  s.moveTo(-larg / 2, 0); s.lineTo(larg / 2, 0); s.lineTo(larg / 2, alt); s.lineTo(larg / 2 - esp, alt); s.lineTo(larg / 2 - esp, esp);
  s.lineTo(-larg / 2 + esp, esp); s.lineTo(-larg / 2 + esp, alt); s.lineTo(-larg / 2, alt); s.closePath(); return s;
}

// mola helicoidal (tubo ao longo de uma hélice) — eixo y, base em y0
export function mola(THREE, raio, fio, altura, espiras, mat, nome = 'mola') {
  const pts = []; const n = espiras * 16;
  for (let i = 0; i <= n; i++) { const a = i / 16 * Math.PI * 2; pts.push(new THREE.Vector3(raio * Math.cos(a), altura * i / n, raio * Math.sin(a))); }
  const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, fio, 6, false), mat);
  m.name = nome; m.castShadow = true; return m;
}

// porca/cabeça sextavada (eixo y)
export function sextavado(THREE, r, h, mat, nome = 'porca') {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 6), mat); m.name = nome; m.castShadow = true; return m;
}

export function materiais(THREE) {
  const c1 = T.concreto(THREE, 41), c2 = T.concreto(THREE, 7, [222, 214, 198], { juntas: false }), c3 = T.concreto(THREE, 19, [184, 180, 172], { juntas: false });
  const esc = T.escovado(THREE, 3), pin = T.pintura(THREE, 5), ff = T.ferroFundido(THREE, 11), cb = T.cabo(THREE);
  const por = T.porcelanato(THREE, 23), mad = T.madeira(THREE, 29), madP = T.madeira(THREE, 31, [128, 88, 56], false);
  const S = o => new THREE.MeshStandardMaterial(o), F = o => new THREE.MeshPhysicalMaterial(o);
  const nP = s => ({ normalMap: pin.normalMap, normalScale: new THREE.Vector2(s, s) });
  const M = {
    // estrutura
    concreto: S({ map: c1.map, normalMap: c1.normalMap, normalScale: new THREE.Vector2(0.6, 0.6), roughness: 0.92 }),
    corte: S({ map: c2.map, roughness: 0.95 }),                                   // face de corte: tom claro uniforme (convenção de desenho técnico)
    laje: S({ map: c3.map, normalMap: c3.normalMap, normalScale: new THREE.Vector2(0.4, 0.4), roughness: 0.9 }),
    pisoMaq: F({ color: 0x9aa1a6, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.4, ...nP(0.05) }),   // piso de epóxi da casa de máquinas
    // acabamentos dos andares
    piso: S({ map: por.map, normalMap: por.normalMap, roughness: 0.3 }),
    pisoMadeira: S({ map: mad.map, normalMap: mad.normalMap, normalScale: new THREE.Vector2(0.5, 0.5), roughness: 0.55 }),
    parede: S({ color: 0xe6e0d5, roughness: 0.85, ...nP(0.15) }),
    paredeAcento: S({ color: 0x6f7f86, roughness: 0.8, ...nP(0.15) }),
    revest: S({ map: c3.map, color: 0xf4efe4, roughness: 0.45 }),                 // revestimento de pedra clara no hall
    forro: S({ color: 0xf2f0eb, roughness: 0.9 }),
    rodape: S({ color: 0x45423f, roughness: 0.6 }),
    madeiraPorta: S({ map: madP.map, normalMap: madP.normalMap, normalScale: new THREE.Vector2(0.4, 0.4), roughness: 0.5 }),
    tecido: S({ color: 0x55636f, roughness: 0.95 }), tecido2: S({ color: 0x9a7a5e, roughness: 0.95 }), tecido3: S({ color: 0x7d8a6a, roughness: 0.95 }),
    tampo: S({ color: 0x2f2b28, roughness: 0.4 }), vaso: S({ color: 0x3b3936, roughness: 0.7 }), folha: S({ color: 0x47703f, roughness: 0.75 }),
    // metais (rugosidade/metalicidade fisicamente coerentes)
    trilho: F({ color: 0xaab0b7, metalness: 1, roughness: 0.34, normalMap: esc.normalMap, normalScale: new THREE.Vector2(0.25, 0.25) }),
    galvanizado: S({ color: 0xaab0b5, metalness: 0.85, roughness: 0.44, ...nP(0.35) }),
    aco: F({ color: 0xc9cdd1, metalness: 1, roughness: 0.18 }),                   // usinado (polia, tambor, eixo)
    acoEscuro: S({ color: 0x5a5f65, metalness: 0.9, roughness: 0.42 }),           // parafusos, porcas
    inox: F({ map: esc.map, normalMap: esc.normalMap, normalScale: new THREE.Vector2(0.35, 0.35), metalness: 1, roughness: 0.24, anisotropy: 0.5 }),
    inoxInterno: F({ map: esc.map, normalMap: esc.normalMap, normalScale: new THREE.Vector2(0.12, 0.12), color: 0xf4f1ea, metalness: 0.9, roughness: 0.56, anisotropy: 0.2, envMapIntensity: 0.8 }),   // v2c: mais fosco (reflexo das luminárias saía como mancha)
    espelho: S({ color: 0xe9edf0, metalness: 1, roughness: 0.04 }),
    // pinturas industriais (dielétricas + verniz): metalness baixa
    maquina: F({ color: 0x2f5a78, metalness: 0.1, roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.32, ...nP(0.25) }),
    estrutura: F({ color: 0x5b6672, metalness: 0.1, roughness: 0.45, clearcoat: 0.4, clearcoatRoughness: 0.4, ...nP(0.3) }),   // arcada da cabine
    calcada: S({ map: c3.map, normalMap: c3.normalMap, color: 0xb9b6b0, roughness: 0.9 }),
    base: F({ color: 0x33373c, metalness: 0.1, roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.45, ...nP(0.3) }),
    amarelo: F({ color: 0xe2ad1f, metalness: 0.05, roughness: 0.45, clearcoat: 0.4, clearcoatRoughness: 0.4, ...nP(0.3) }),
    vermelho: S({ color: 0xb3261e, roughness: 0.4 }),
    cpQuadro: F({ color: 0xd9962a, metalness: 0.05, roughness: 0.45, clearcoat: 0.5, clearcoatRoughness: 0.35, ...nP(0.3) }),   // código de cor do contrapeso (âmbar)
    ferro: S({ map: ff.map, normalMap: ff.normalMap, roughness: 0.55, metalness: 0.35 }),
    chapaCabine: F({ color: 0xc9cdd2, metalness: 0.25, roughness: 0.42, clearcoat: 0.25, ...nP(0.25) }),
    painel: F({ color: 0xd5d8da, metalness: 0.05, roughness: 0.45, clearcoat: 0.3, ...nP(0.25) }),    // RAL 7035 (quadros elétricos)
    borracha: S({ color: 0x1c1d1f, roughness: 0.85 }),
    lona: S({ color: 0x4a3f36, roughness: 0.9 }),                                  // lona de freio
    caboEletrico: S({ color: 0x151617, roughness: 0.65 }),
    granito: S({ map: ff.map, color: 0x77777c, roughness: 0.22 }),
    vidro: F({ color: 0x5d7a90, metalness: 0.55, roughness: 0.05, envMapIntensity: 1.5 }),   // fachada vista de fora (opaca: sem ordem de transparência)
    caixilho: S({ color: 0x3b4047, metalness: 0.8, roughness: 0.38 }),
    zebrado: S({ map: T.zebrado(THREE), roughness: 0.5 }),
    // luzes (emissivas; a luz real vem das cenas)
    luz: S({ color: 0xffffff, emissive: 0xfff3e2, emissiveIntensity: 2.2, roughness: 0.4 }),
    luzQuente: S({ color: 0xffffff, emissive: 0xffd8a6, emissiveIntensity: 1.7, roughness: 0.4 }),
    luzFria: S({ color: 0xffffff, emissive: 0xe8f0ff, emissiveIntensity: 1.8, roughness: 0.4 }),
    botao: S({ color: 0xd8dadc, roughness: 0.25, metalness: 1 }),
    botaoLuz: S({ color: 0x9fd2ff, emissive: 0x6fb6ff, emissiveIntensity: 1.3 }),
    sinalVerde: S({ color: 0x2b6b3a, emissive: 0x3fe07a, emissiveIntensity: 1.2 }),
    cabo: F({ map: cb.map, normalMap: cb.normalMap, color: 0xffffff, metalness: 1, roughness: 0.36 }),
  };
  M._cabo = cb; M._placas = new Map();
  // níveis de borrão de movimento do cabo (px de 64 por passo de cocha), para os dois eixos de UV (cilindros: v; tubos: u)
  M._caboBorraoPx = [0, 2, 4, 6, 9, 12, 16, 21, 27];
  M._caboNiveis = { u: M._caboBorraoPx.map(px => T.cabo(THREE, px, 'u')), v: M._caboBorraoPx.map(px => T.cabo(THREE, px, 'v')) };
  M.placa = (txt) => { if (!M._placas.has(txt)) M._placas.set(txt, S({ map: T.placaAndar(THREE, txt), roughness: 0.5, emissive: 0xffffff, emissiveIntensity: 0.05 })); return M._placas.get(txt); };
  return M;
}
