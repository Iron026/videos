// EP05 — banheiro residencial brasileiro (código novo; sem recursos de terceiros; sem logotipos).
// Direção de arte (Manual A10): estilizado e limpo; azulejos grandes com rejunte discreto e variação de tom pequena (nada de
// ruído/microtextura: cintila no celular); materiais acetinados; luz quente de teto + luz do dia da janela.
// Layout (metros; y para cima; piso em y = 0):
//   parede do fundo do box em z = −0.62 (azulejo), parede lateral em x = −0.78; vidro do box no plano x = +0.80
//   (de z = −0.62 a +0.55; faixa jateada de 0 a 1,05 m); frente aberta para a câmera (+z).
//   Chuveiro na parede do fundo: braço saindo em y = 2,12; espalhador ~2,0 m. Registro em (+0.32, 1.12, −0.62).
//   Fora do box (x > 0,8): pia, espelho e toalheiro (cena final).
import * as THREE from 'three';
import { anguloRegistro } from './objetos.js';

const rngSem = (semente) => { let a = semente >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// textura de azulejo (canvas determinístico): peças w×h (px) com rejunte; variação de tom pequena por peça (semente fixa)
function texAzulejo({ base = '#ece8e1', rejunte = '#c9c2b6', var_ = 0.025, nx = 2, ny = 4, px = 512, semente = 7, faixa = null } = {}) {
  const c = document.createElement('canvas'); c.width = px; c.height = px; const g = c.getContext('2d');
  const r = rngSem(semente); const W = px / nx, H = px / ny, e = Math.max(2, Math.round(px / 170));
  g.fillStyle = rejunte; g.fillRect(0, 0, px, px);
  const cb = new THREE.Color(base);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = 1 + (r() - 0.5) * 2 * var_; const col = cb.clone().multiplyScalar(k);
    if (faixa && faixa.linhas.includes(j)) col.set(faixa.cor).multiplyScalar(k);
    g.fillStyle = '#' + col.getHexString(); g.fillRect(i * W + e / 2, j * H + e / 2, W - e, H - e);
    // leve brilho no topo de cada peça (acetinado), gradiente suave (baixa frequência)
    const gr = g.createLinearGradient(0, j * H, 0, (j + 1) * H); gr.addColorStop(0, 'rgba(255,255,255,0.05)'); gr.addColorStop(1, 'rgba(0,0,0,0.03)');
    g.fillStyle = gr; g.fillRect(i * W + e / 2, j * H + e / 2, W - e, H - e);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4; return t;
}

export function materiaisBanheiro() {
  const M = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.45, metalness: 0 }, o));
  const azul = texAzulejo({ base: '#efebe4', rejunte: '#cfc7ba', nx: 2, ny: 4, semente: 11 });   // 30 × 60 cm (textura cobre 0,6 × 1,2 m... ver repetição)
  const piso = texAzulejo({ base: '#bfb6a8', rejunte: '#8f877b', nx: 2, ny: 2, semente: 23, var_: 0.03 });
  const faixa = texAzulejo({ base: '#5f8f8a', rejunte: '#3f5f5b', nx: 6, ny: 1, semente: 5, var_: 0.04 });   // faixa decorativa verde-água
  return {
    parede: M({ map: azul, roughness: 0.32 }), piso: M({ map: piso, roughness: 0.55 }), faixa: M({ map: faixa, roughness: 0.3 }),
    pintura: M({ color: 0xf1ece4, roughness: 0.85 }), teto: M({ color: 0xf6f3ee, roughness: 0.9 }),
    cromado: new THREE.MeshStandardMaterial({ color: 0xd9dde2, roughness: 0.18, metalness: 0.95 }),
    vidro: new THREE.MeshStandardMaterial({ color: 0xdfeef0, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.16, depthWrite: false }),
    jateado: new THREE.MeshStandardMaterial({ color: 0xf2f6f6, roughness: 0.9, metalness: 0, transparent: true, opacity: 0.62, depthWrite: false }),
    perfil: new THREE.MeshStandardMaterial({ color: 0xbfc4c9, roughness: 0.3, metalness: 0.85 }),
    pvc: M({ color: 0xf4f2ee, roughness: 0.35 }), louca: M({ color: 0xf7f6f2, roughness: 0.2 }),
    madeira: M({ color: 0x9a6a46, roughness: 0.6 }), toalha: M({ color: 0xd7735b, roughness: 0.95 }), toalha2: M({ color: 0x4f7fa8, roughness: 0.95 }),
    frasco1: M({ color: 0x3a8fb7, roughness: 0.25 }), frasco2: M({ color: 0xe9b949, roughness: 0.25 }), frasco3: M({ color: 0xffffff, roughness: 0.25 }),
    tampa: M({ color: 0x2b2b2b, roughness: 0.4 }), ralo: new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.3, metalness: 0.9 }),
    // v2: espelho estilizado (Manual A10: metal espelhado escurece sem ambiente rico — saía preto): azul-acinzentado claro com
    // dois reflexos diagonais desenhados (convenção de desenho animado), acetinado, sem metal
    espelho: new THREE.MeshStandardMaterial({ map: texEspelho(), roughness: 0.3, metalness: 0 }),
    janelaLuz: new THREE.MeshBasicMaterial({ color: 0xfff3d6 }), lampada: new THREE.MeshBasicMaterial({ color: 0xfff1dc }),
    rodape: M({ color: 0xdcd5c9, roughness: 0.4 }),
  };
}

const caixa = (w, h, d, mat, nome) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.name = nome; m.castShadow = m.receiveShadow = true; return m; };

function texEspelho() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 360; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 256, 360); gr.addColorStop(0, '#dfe9ee'); gr.addColorStop(1, '#a9bcc6'); g.fillStyle = gr; g.fillRect(0, 0, 256, 360);
  g.fillStyle = 'rgba(255,255,255,0.55)';
  for (const [x0, w] of [[40, 46], [110, 18]]) { g.beginPath(); g.moveTo(x0, 360); g.lineTo(x0 + w, 360); g.lineTo(x0 + w + 200, 0); g.lineTo(x0 + 200, 0); g.closePath(); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function criarBanheiro(opts = {}) {
  const M = opts.materiais || materiaisBanheiro();
  const g = new THREE.Group(); g.name = 'banheiro';
  const add = (m, x, y, z) => { m.position.set(x, y, z); g.add(m); return m; };
  // piso (azulejo 60 × 60), um pouco além do enquadramento
  const pis = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3.4), M.piso); pis.rotation.x = -Math.PI / 2; pis.name = 'piso'; pis.receiveShadow = true;
  M.piso.map.repeat.set(4.2 / 1.2, 3.4 / 1.2); add(pis, 0.6, 0, 0.6);
  // paredes do box: fundo e lateral (azulejo 30 × 60), faixa decorativa em 1,20–1,30 m
  const parF = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.6), M.parede); parF.name = 'parede_fundo'; parF.receiveShadow = true;
  M.parede.map.repeat.set(4.2 / 0.6, 2.6 / 1.2); add(parF, 0.6, 1.3, -0.62);
  const parL = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.6), M.parede.clone()); parL.material.map = M.parede.map.clone(); parL.material.map.needsUpdate = true;
  parL.material.map.repeat.set(3.4 / 0.6, 2.6 / 1.2); parL.rotation.y = Math.PI / 2; parL.name = 'parede_lateral'; parL.receiveShadow = true; add(parL, -0.78, 1.3, 1.08);
  const fxF = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.1), M.faixa); M.faixa.map.repeat.set(4.2 / 0.6, 1); fxF.name = 'faixa'; add(fxF, 0.6, 1.25, -0.6185);
  const fxL = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.1), M.faixa.clone()); fxL.material.map = M.faixa.map.clone(); fxL.material.map.needsUpdate = true; fxL.material.map.repeat.set(3.4 / 0.6, 1);
  fxL.rotation.y = Math.PI / 2; fxL.name = 'faixa'; add(fxL, -0.7785, 1.25, 1.08);
  // parede do lado de fora do box (pintada, atrás da pia) e teto
  const parD = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.6), M.pintura); parD.rotation.y = -Math.PI / 2; parD.name = 'parede_direita'; add(parD, 2.4, 1.3, 1.08);
  const teto = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 3.4), M.teto); teto.rotation.x = Math.PI / 2; teto.name = 'teto'; add(teto, 0.6, 2.6, 0.6);
  // luminária (plafon) no teto, fora do box
  const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 40), M.lampada); pl.name = 'plafon'; add(pl, 1.45, 2.58, 0.2);
  // janela basculante na parede lateral (luz do dia), alta
  const jan = caixa(0.03, 0.42, 0.62, M.perfil, 'janela_moldura'); add(jan, -0.775, 2.12, 0.05);
  const vj = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.36), M.janelaLuz); vj.rotation.y = Math.PI / 2; vj.name = 'janela_luz'; add(vj, -0.758, 2.12, 0.05);
  for (const y of [1.98, 2.12, 2.26]) add(caixa(0.02, 0.012, 0.58, M.perfil, 'janela_aleta'), -0.755, y, 0.05);
  // prateleira de canto na parede do fundo com frascos (sem rótulo nem marca); 1 mm afastada da parede (nada coplanar)
  const prat = caixa(0.34, 0.022, 0.12, new THREE.MeshStandardMaterial({ color: 0xcfc7ba, roughness: 0.35 }), 'prateleira'); add(prat, -0.5, 1.27, -0.559);
  const fr = (r, h, mat, x, z) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 20), mat); m.name = 'frasco'; m.castShadow = true;
    const tp = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.6, 0.03, 16), M.tampa); tp.position.y = h / 2 + 0.015; tp.name = 'frasco'; m.add(tp); add(m, x, 1.281 + h / 2 + 0.0005, z); };
  fr(0.03, 0.19, M.frasco1, -0.6, -0.56); fr(0.026, 0.15, M.frasco2, -0.5, -0.545); fr(0.032, 0.12, M.frasco3, -0.4, -0.56);
  // ralo
  const ralo = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.004, 0.12), M.ralo); ralo.name = 'ralo'; add(ralo, 0.05, 0.0025, -0.05);
  // registro: canopla cromada + manopla em cruz; gira em torno de +z (normal da parede)
  const reg = new THREE.Group(); reg.name = 'registro'; reg.position.set(0.32, 1.12, -0.62);
  const can = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.012, 32), M.cromado); can.rotation.x = Math.PI / 2; can.position.z = 0.0065; can.name = 'registro'; reg.add(can);
  const eixo = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.05, 16), M.cromado); eixo.rotation.x = Math.PI / 2; eixo.position.z = 0.035; eixo.name = 'registro'; reg.add(eixo);
  const manopla = new THREE.Group(); manopla.position.z = 0.06; reg.add(manopla);
  for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.05, 4, 10), M.cromado); b.rotation.z = k * Math.PI / 2; b.position.set(Math.sin(k * Math.PI / 2) * -0.034, Math.cos(k * Math.PI / 2) * 0.034, 0); b.name = 'registro'; manopla.add(b); }
  const cubo = new THREE.Mesh(new THREE.SphereGeometry(0.016, 16, 12), M.cromado); cubo.name = 'registro'; manopla.add(cubo);
  g.add(reg);
  // vidro do box (lado direito), perfil cromado e faixa jateada; frestas de 1 mm entre peças (nada coplanar)
  const vid = new THREE.Mesh(new THREE.PlaneGeometry(1.17, 1.95 - 1.05), M.vidro); vid.rotation.y = -Math.PI / 2; vid.name = 'vidro'; vid.renderOrder = 2; add(vid, 0.8, 1.05 + (1.95 - 1.05) / 2, -0.035);
  const jat = new THREE.Mesh(new THREE.PlaneGeometry(1.17, 1.05), M.jateado); jat.rotation.y = -Math.PI / 2; jat.name = 'vidro_jateado'; jat.renderOrder = 2; add(jat, 0.8, 0.525, -0.035);
  add(caixa(0.03, 1.948, 0.03, M.perfil, 'perfil_box'), 0.8, 0.974, 0.555);   /* v2: termina 2 mm abaixo do horizontal (antes 10 × 15 mm coplanares) */ add(caixa(0.03, 0.03, 1.18, M.perfil, 'perfil_box'), 0.8, 1.965, -0.035);
  // canvas do vidro embaçado (cena final: desenho do olho feito com o dedo) — textura pintada em função do progresso
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 512; const tv = new THREE.CanvasTexture(cv); tv.colorSpace = THREE.SRGBColorSpace;
  const emb = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.7),   // = VID.L do gerador (a mão segue o mesmo traço)
    new THREE.MeshStandardMaterial({ map: tv, transparent: true, roughness: 0.6, depthWrite: false }));
  emb.rotation.y = -Math.PI / 2; emb.name = 'vidro_embacado'; emb.renderOrder = 3; emb.visible = false; add(emb, 0.795, 1.45, 0.1);
  // pia e espelho (fora do box, à direita)
  const bancada = caixa(0.55, 0.06, 0.5, M.louca, 'bancada'); add(bancada, 1.7, 0.85, -0.37);
  const cuba = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.15, 0.12, 32, 1, true), M.louca); cuba.name = 'cuba'; add(cuba, 1.7, 0.82, -0.37);
  const coluna = caixa(0.16, 0.8, 0.16, M.louca, 'coluna_pia'); add(coluna, 1.7, 0.41, -0.47);
  const torn = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.12, 4, 10), M.cromado); torn.rotation.x = Math.PI / 2.4; torn.name = 'torneira'; add(torn, 1.7, 0.95, -0.55);
  const esp = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.7), M.espelho); esp.name = 'espelho'; add(esp, 1.7, 1.55, -0.615);
  add(caixa(0.54, 0.74, 0.012, M.perfil, 'moldura_espelho'), 1.7, 1.55, -0.6235);
  // toalheiro com toalha (fora do box, junto ao vidro)
  add(caixa(0.6, 0.02, 0.02, M.cromado, 'toalheiro'), 1.35, 1.32, -0.6);
  const toa = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.62, 0.035), M.toalha); toa.name = 'toalha'; toa.castShadow = true; add(toa, 1.35, 1.03, -0.585);
  const toa2 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.55, 0.03), M.toalha2); toa2.name = 'toalha'; toa2.castShadow = true; add(toa2, 1.53, 1.06, -0.565);
  // rodapé fora do box
  add(caixa(1.58, 0.08, 0.012, M.rodape, 'rodape'), 1.61, 0.04, -0.6125);   // começa em x = 0,82 (antes coplanar com o vidro em x = 0,80)

  const ancoras = {
    registro: () => reg.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0, 0.06)),
    vidro: () => emb.getWorldPosition(new THREE.Vector3()),
    espelho: () => esp.getWorldPosition(new THREE.Vector3()),
  };
  // estado: giro do registro (0 = fechado, 1 = aberto) e desenho no vidro embaçado (0..1)
  let ultDesenho = -1;
  function definir({ registro = 0, embaçado = 0, desenho = 0 } = {}) {
    manopla.rotation.z = anguloRegistro(registro);   // v6: 1/4 de volta (modelos/objetos.js; a mão acompanha este giro)
    emb.visible = embaçado > 0.01;
    if (emb.visible) {
      const chave = Math.round(embaçado * 100) * 1000 + Math.round(desenho * 200);
      if (chave !== ultDesenho) { pintarVidro(cv, embaçado, desenho); tv.needsUpdate = true; ultDesenho = chave; }
    }
  }
  return { grupo: g, materiais: M, ancoras, definir, registro: reg };
}

// vidro embaçado + olho desenhado com o dedo (símbolo "De Olho"): traço revelado progressivamente (desenho 0..1)
function pintarVidro(cv, emb, des) {
  const g = cv.getContext('2d'), W = cv.width; g.clearRect(0, 0, W, W);
  const rg = g.createRadialGradient(W / 2, W / 2, W * 0.1, W / 2, W / 2, W * 0.5);
  rg.addColorStop(0, `rgba(226,233,236,${0.72 * emb})`); rg.addColorStop(1, 'rgba(226,233,236,0)');
  g.fillStyle = rg; g.fillRect(0, 0, W, W);
  if (des <= 0) return;
  // o traço do dedo (v2): faixa mais escura e translúcida (o vidro limpo deixa ver o fundo mais escuro). v1 "limpava" o vapor com
  // destination-out e revelava a parede branca atrás: sem contraste, o olho não aparecia (folha de contato do rascunho, P32).
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = W * 0.04; g.strokeStyle = 'rgba(52,70,84,0.62)';
  const pts = [];      // contorno do olho (duas curvas) + íris
  for (let k = 0; k <= 40; k++) { const u = k / 40; pts.push([W * (0.2 + 0.6 * u), W * (0.5 - 0.17 * Math.sin(Math.PI * u))]); }
  for (let k = 0; k <= 40; k++) { const u = k / 40; pts.push([W * (0.8 - 0.6 * u), W * (0.5 + 0.17 * Math.sin(Math.PI * u))]); }
  for (let k = 0; k <= 36; k++) { const a = k / 36 * Math.PI * 2; pts.push([W * (0.5 + 0.085 * Math.cos(a)), W * (0.5 + 0.085 * Math.sin(a))]); }
  const n = Math.max(2, Math.floor(pts.length * Math.min(1, des)));
  g.beginPath(); g.moveTo(...pts[0]);
  for (let k = 1; k < n; k++) { if (k === 41 || k === 82) g.moveTo(...pts[k]); else g.lineTo(...pts[k]); }
  g.stroke(); g.restore();
}

// ---------------- água: gotas determinísticas caindo do espalhador ----------------
// origem: centro do espalhador (mundo); raio do espalhador; vazao (0..1.5: 1 = vazão "normal"); a água cai com velocidade inicial
// v0 e gravidade; cada gota tem fase própria (semente fixa) → posição = função pura de t. Gotas abaixo do piso não aparecem.
export function criarAgua({ origem = [0, 2.0, -0.34], raio = 0.085, n = 1400, cor = 0xe8f6fa, opacidade = 0.32, tamanho = 1, alcance = 2.1, espalha = 0.07 } = {}) {
  const geo = new THREE.SphereGeometry(0.0024 * tamanho, 6, 5);   // v2: fios finos e translúcidos (v1 parecia gelo)
  // v7: variação controlada de espessura por gota (0,85–1,15×; mais larga estroboscopava no close do P01)
  const mat = new THREE.MeshStandardMaterial({ color: cor, roughness: 0.04, metalness: 0.0, transparent: true, opacity: opacidade, envMapIntensity: 1.6, depthWrite: false });   // material da v6: o verniz (clearcoat) deixava os filetes contrastados demais em close (estroboscopia no P01)
  const im = new THREE.InstancedMesh(geo, mat, n); im.name = 'agua'; im.frustumCulled = false; im.renderOrder = 1;
  const r = rngSem(97); const gotas = [];
  for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, rr = raio * Math.sqrt(r()) * 0.92; gotas.push({ x: Math.cos(a) * rr, z: Math.sin(a) * rr, fase: r(), dx: Math.cos(a) * rr / raio, dz: Math.sin(a) * rr / raio, v: 0.85 + 0.3 * r(), lim: r(), gr: 1 }); }   // v7: sem variação de espessura no banheiro (qualquer engrossamento estroboscopava no close do P01); a variação fica nos jatos dos cortes
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), esc = new THREE.Vector3(), eixoY = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3();
  const g = 9.81, v0 = 1.6;
  const T = (-v0 + Math.sqrt(v0 * v0 + 2 * g * alcance)) / g;     // tempo de queda até o piso
  function definir(t, { vazao = 1, origemAtual = null, cortarY = 0.0, corGota = null } = {}) {
    const o = origemAtual || origem; let k = 0;
    if (corGota !== null) mat.color.set(corGota);
    for (const d of gotas) {
      if (d.lim > vazao || vazao <= 0) continue;       // vazão menor → menos gotas (e jato mais fino)
      const tau = ((t * d.v / T + d.fase) % 1) * T;
      const vy = v0 + g * tau;
      const x = o[0] + d.x * (0.55 + 0.45 * Math.min(1, vazao)) + d.dx * espalha * tau, z = o[2] + d.z * (0.55 + 0.45 * Math.min(1, vazao)) + d.dz * espalha * tau;
      const y = o[1] - v0 * tau - 0.5 * g * tau * tau;
      if (y < cortarY) continue;
      pos.set(x, y, z); dir.set(d.dx * espalha, -vy, d.dz * espalha).normalize(); q.setFromUnitVectors(eixoY, dir);
      const alonga = 1 + Math.min(9, vy * 2.6); esc.set(d.gr, alonga, d.gr);
      m4.compose(pos, q, esc); im.setMatrixAt(k++, m4);
    }
    im.count = k; im.instanceMatrix.needsUpdate = true;
  }
  return { malha: im, definir, material: mat };
}

// ---------------- água em FIOS contínuos (cenas de estúdio, fundo escuro) ----------------
// Filmado a 30 qps, um jato de chuveiro aparece como fios contínuos (o obturador borra as gotas). Gotas nítidas a ~5 m/s sobre fundo
// escuro "pulavam" de quadro para quadro (validar.py, camada 3: velocidade em tela). Cada furo vira um fio que segue a MESMA
// trajetória balística (v0, g, espalhamento), parado na tela.
// v7: o fio tem VOLUME (tubo de 8 lados que afina e ondula levemente), sai de cada BICO do espalhador (opção `pontos`), e se
// rompe em gotas alongadas no fim (alturas diferentes por fio: variação controlada); um brilho suave DESCE pelo fio (textura
// deslizando devagar: mostra o sentido do escoamento sem translação de bordas). Material com reflexo discreto.
// vazao (0..1): quantos fios aparecem (ordem fixa) e a espessura (∝ √vazão) — mesma regra da v6.
function texBrilho(px = 128) {
  const c = document.createElement('canvas'); c.width = 4; c.height = px; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, px); gr.addColorStop(0, '#c8c8c8'); gr.addColorStop(0.35, '#ffffff'); gr.addColorStop(0.55, '#d8d8d8'); gr.addColorStop(1, '#c8c8c8');
  g.fillStyle = gr; g.fillRect(0, 0, 4, px); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
export function criarFios({ origem = [0, 0, 0], raio = 0.6, n = 150, alcance = 1.6, espalha = 0.3, raioFio = 0.0035, cor = 0xe8f6fa, opacidade = 0.42, pontos = null } = {}) {
  const r = rngSem(197), g = 9.81, v0 = 1.6, T = (-v0 + Math.sqrt(v0 * v0 + 2 * g * alcance)) / g;
  const pos = [], idx = [], ordem = [], cor4 = [], uv = [], porFioIdx = [];
  const S = 16, L = 8;          // segmentos ao longo do fio e lados do tubo
  const bases = pontos ? pontos.map(([x, y, z]) => [x, z, y]) : null;   // cada fio nasce na ponta do seu bico
  const nF = bases ? bases.length : n;
  const anel = (x, y, z, rf, a4, v) => { for (let k = 0; k < L; k++) { const an = k / L * Math.PI * 2; pos.push(x + Math.cos(an) * rf, y, z + Math.sin(an) * rf); cor4.push(1, 1, 1, a4); uv.push(k / L, v); } };
  const liga = (b0, nAneis) => { for (let s = 0; s < nAneis - 1; s++) for (let k = 0; k < L; k++) { const a0 = b0 + s * L + k, a1 = b0 + s * L + (k + 1) % L, c0 = a0 + L, c1 = a1 + L; idx.push(a0, c0, a1, a1, c0, c1); } };
  for (let i = 0; i < nF; i++) {
    let x0, z0, y0 = 0; if (bases) { x0 = bases[i][0]; z0 = bases[i][1]; y0 = bases[i][2]; } else { const a = r() * Math.PI * 2, rr = raio * Math.sqrt(r()) * 0.92; x0 = Math.cos(a) * rr; z0 = Math.sin(a) * rr; }
    const rr = Math.hypot(x0, z0), dx = rr > 1e-6 ? x0 / raio : 0, dz = rr > 1e-6 ? z0 / raio : 0;
    ordem.push(r()); const i0 = idx.length, comp = 0.55 + 0.45 * r(), grossura = 0.65 + 0.7 * r(), fase = r() * 6.28, ond = 0.15 + 0.2 * r();
    const ponto = (u) => { const tau = T * comp * u; return [x0 + dx * espalha * tau, y0 - v0 * tau - 0.5 * g * tau * tau, z0 + dz * espalha * tau]; };
    // parte contínua (0 → 72 % do comprimento): afina e ondula de leve (estático)
    const b0 = pos.length / 3, NC = S;
    for (let s = 0; s <= NC; s++) { const u = 0.72 * s / NC, [x, y, z] = ponto(u); const rf = raioFio * grossura * (1 - 0.35 * u) * (1 + ond * 0.25 * Math.sin(u * 22 + fase)); anel(x, y, z, rf, 1 - 0.45 * u, u * 6); }
    liga(b0, NC + 1);
    // rompimento: 4 gotas alongadas, espaçadas (alturas diferentes por fio), que somem para baixo
    for (let k = 0; k < 4; k++) {
      const u0 = 0.76 + k * 0.06 + 0.012 * r(), u1 = u0 + 0.035 - 0.004 * k, b = pos.length / 3;
      for (let s = 0; s <= 3; s++) { const u = u0 + (u1 - u0) * s / 3, [x, y, z] = ponto(u); const rf = raioFio * grossura * 0.62 * Math.sin(Math.PI * (0.15 + 0.7 * s / 3)); anel(x, y, z, rf, (0.55 - 0.12 * k), u * 6); }
      liga(b, 4);
    }
    porFioIdx.push([i0, idx.length]);
  }
  // reordena os fios pela "ordem" (mesma ideia de lim nas gotas): drawRange liga os primeiros k fios
  const ord = [...Array(nF).keys()].sort((p, q) => ordem[p] - ordem[q]), idx2 = [], fimFio = [];
  for (const f of ord) { const [a, b] = porFioIdx[f]; for (let j = a; j < b; j++) idx2.push(idx[j]); fimFio.push(idx2.length); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(cor4, 4));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx2); geo.computeVertexNormals();
  const mat = new THREE.MeshPhysicalMaterial({ color: cor, vertexColors: true, roughness: 0.04, metalness: 0, transparent: true, opacity: opacidade, envMapIntensity: 1.8, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.03, map: texBrilho() });
  const m = new THREE.Mesh(geo, mat); m.name = 'agua'; m.renderOrder = 1; m.position.set(...origem); m.frustumCulled = false;
  function definir(t, { vazao = 1, corGota = null } = {}) {
    if (corGota !== null) mat.color.set(corGota);
    const k = Math.max(0, Math.min(1, vazao)); m.visible = k > 0.01;
    const nV = Math.round(nF * k); geo.setDrawRange(0, nV > 0 ? fimFio[nV - 1] : 0);
    m.scale.set(0.6 + 0.4 * Math.sqrt(k), 1, 0.6 + 0.4 * Math.sqrt(k));
    mat.map.offset.y = t * 0.35;            // brilho descendo devagar (≤ 1 % da altura do fio por quadro)
    mat.opacity = opacidade * (0.94 + 0.06 * Math.sin(t * 2.1));
  }
  return { malha: m, definir, material: mat };
}

// ---------------- vapor: sprites suaves, deterministas (posição = função de t) ----------------
export function criarVapor({ centro = [0, 1.6, -0.2], n = 36, raio = 0.6, altura = 1.0, cor = 0xffffff } = {}) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
  const rg = g.createRadialGradient(64, 64, 4, 64, 64, 62); rg.addColorStop(0, 'rgba(255,255,255,0.55)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  const grupo = new THREE.Group(); grupo.name = 'vapor'; const r = rngSem(311); const ps = [];
  for (let i = 0; i < n; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: cor, transparent: true, opacity: 0, depthWrite: false })); sp.name = 'vapor';
    ps.push({ sp, x: (r() - 0.5) * 2 * raio, z: (r() - 0.5) * raio, fase: r(), v: 0.08 + 0.06 * r(), s: 0.35 + 0.35 * r() }); grupo.add(sp);
  }
  // livre = { a: posição da câmera, b: centro da cabeça, r: raio livre (m) } — o vapor rareia na linha de visão câmera→rosto
  // (prévia v2: com vapor ≥ 0,35 o rosto do P16 ficava velado justo nas expressões que a narração pede). Função pura de t.
  const _ab = new THREE.Vector3(), _ap = new THREE.Vector3();
  function definir(t, intensidade = 0, livre = null) {
    for (const p of ps) {
      const u = (t * p.v / altura + p.fase) % 1;
      p.sp.position.set(centro[0] + p.x + 0.08 * Math.sin(t * 0.7 + p.fase * 9), centro[1] + u * altura, centro[2] + p.z);
      p.sp.scale.setScalar(p.s * (0.6 + 0.8 * u));
      let f = 1;
      if (livre) {
        _ab.subVectors(livre.b, livre.a); _ap.subVectors(p.sp.position, livre.a);
        const k = Math.max(0, Math.min(1.1, _ap.dot(_ab) / Math.max(1e-6, _ab.lengthSq())));
        const d = _ap.addScaledVector(_ab, -k).length(), R = livre.r + 0.3 * p.sp.scale.x, x = Math.max(0, Math.min(1, (d - 0.55 * R) / (0.45 * R)));
        f = x * x * (3 - 2 * x);
      }
      p.sp.material.opacity = intensidade * 0.5 * Math.sin(Math.PI * u) * f;
      p.sp.visible = intensidade > 0.005;
    }
  }
  return { grupo, definir };
}
