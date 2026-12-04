// Entorno do EP04 (produção): céu, horizonte, bairro, ruas, calçadas, vegetação, mobiliário urbano, veículos e a
// integração do prédio ao terreno. Módulo à parte: elevador_v2.js (PoC V2 aprovada) não muda.
// Desempenho: tudo o que se repete é instanciado (árvores, postes, carros, faixas) ou fundido por material (fachadas,
// pisos); prédios distantes são caixas com textura de fachada (sem modelagem); nada lança sombra além do que está
// perto do prédio (o mapa de sombra continua o da V2). Determinístico: sementes fixas, nenhum Math.random.
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './texturas.js';
import { simularTransito, CICLO, VERDE } from './transito.js';

const G = -0.2;          // superfície da rua (topo da laje 'chao' da V2)
const MEIO_FIO = 0.15;   // calçadas e lotes ficam 15 cm acima da rua
const GC = G + MEIO_FIO;

// ---------------- texturas procedurais (canvas, sementes fixas) ----------------
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function tx(THREE, c, aniso = 8) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; t.colorSpace = THREE.SRGBColorSpace; return t; }
const hex = (r, g, b) => `rgb(${r | 0},${g | 0},${b | 0})`;
function ruidoFino(g, w, h, R, amp, alfa = 0.08) {
  for (let k = 0; k < w * h / 18; k++) { const v = R() < 0.5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${alfa * R() * amp})`; g.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2); }
}

// Fachada: 4 vãos × 4 pavimentos em 512×512 (vão 3,5 m; pavimento 3,3 m). Vidro reflete um céu claro (gradiente).
const VAO = 3.5, PAV = 3.3;
function texFachada(THREE, estilo, semente) {
  const c = cv(512, 512), g = c.getContext('2d'), R = rng(semente), cw = 128, ch = 128, px = cw / VAO;
  const vidroGrad = (x, y, w, h, claro = 1) => {
    const gr = g.createLinearGradient(0, y, 0, y + h), b = 0.85 + 0.3 * R();
    gr.addColorStop(0, hex(168 * b * claro, 180 * b * claro, 178 * b * claro)); gr.addColorStop(0.55, hex(112 * b * claro, 124 * b * claro, 122 * b * claro)); gr.addColorStop(1, hex(78 * b * claro, 88 * b * claro, 88 * b * claro));
    g.fillStyle = gr; g.fillRect(x, y, w, h);
  };
  const cortina = (x, y, w, h) => { if (R() < 0.35) { g.fillStyle = R() < 0.5 ? 'rgba(232,224,208,0.75)' : 'rgba(205,196,178,0.7)'; const f = 0.25 + R() * 0.6; g.fillRect(x, y, w * f, h); } };
  const base = { vidro: [58, 64, 64], concreto: [184, 178, 168], residencial: [228, 221, 206], tijolo: [150, 86, 62], claro: [214, 203, 182] }[estilo];
  g.fillStyle = hex(...base); g.fillRect(0, 0, 512, 512);
  if (estilo === 'tijolo') { g.strokeStyle = 'rgba(205,190,170,0.35)'; g.lineWidth = 1; for (let y = 0; y < 512; y += 5) { g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(512, y + 0.5); g.stroke(); } }
  ruidoFino(g, 512, 512, R, 1);
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
    const x0 = i * cw, yb = (j + 1) * ch;            // base do pavimento (canvas: y para baixo)
    if (estilo === 'vidro') {
      g.fillStyle = hex(150, 150, 144); g.fillRect(x0, yb - 0.9 * px, cw, 0.9 * px);                 // faixa opaca (peitoril)
      vidroGrad(x0 + 2, yb - PAV * px + 3, cw - 4, (PAV - 0.9) * px - 4);
      g.fillStyle = hex(36, 44, 52); g.fillRect(x0, yb - PAV * px, 3, ch); g.fillRect(x0 + cw / 2 - 1, yb - PAV * px, 2, ch - 0.9 * px);
    } else if (estilo === 'claro') {
      vidroGrad(x0 + 14, yb - 2.85 * px, cw - 28, 1.95 * px); cortina(x0 + 14, yb - 2.85 * px, cw - 28, 1.95 * px);
      g.fillStyle = hex(198, 186, 164); g.fillRect(x0, yb - PAV * px, 9, ch);                        // brise vertical
      g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(x0 + 9, yb - PAV * px, 3, ch);
    } else {
      const ww = estilo === 'residencial' ? 1.5 * px : estilo === 'tijolo' ? 1.3 * px : 2.2 * px, wh = estilo === 'residencial' ? 1.5 * px : 1.6 * px;
      const xs = estilo === 'tijolo' ? [x0 + cw * 0.5 - ww / 2] : [x0 + (cw - ww) / 2];
      for (const xw of xs) {
        const yw = yb - 0.95 * px - wh;
        g.fillStyle = estilo === 'tijolo' ? '#e9e4da' : 'rgba(0,0,0,0.25)'; g.fillRect(xw - 3, yw - 3, ww + 6, wh + 6);
        vidroGrad(xw, yw, ww, wh, 0.9); cortina(xw, yw, ww, wh);
        g.fillStyle = estilo === 'tijolo' ? '#e9e4da' : 'rgba(255,255,255,0.35)'; g.fillRect(xw - 5, yw + wh + 2, ww + 10, 3);    // peitoril
        if (estilo === 'residencial' && (i + j) % 2 === 0) {                                            // sacada
          g.fillStyle = 'rgba(40,44,50,0.55)'; g.fillRect(xw - 10, yb - 1.05 * px, ww + 20, 0.95 * px);
          g.fillStyle = 'rgba(245,242,235,1)'; g.fillRect(xw - 12, yb - 0.12 * px, ww + 24, 0.12 * px);
        }
      }
      if (estilo === 'concreto') { g.fillStyle = 'rgba(0,0,0,0.10)'; g.fillRect(x0, yb - 2, cw, 2); }
    }
  }
  return tx(THREE, c);
}
// térreo comercial: vitrines, toldos e faixa de letreiro (14 m × 4,5 m em 512×160)
function texLoja(THREE, semente) {
  const c = cv(512, 160), g = c.getContext('2d'), R = rng(semente), px = 512 / 14;
  g.fillStyle = '#d9d2c4'; g.fillRect(0, 0, 512, 160);
  const toldos = ['#8e3b2f', '#2f5c4a', '#3b4f7a', '#a77b2e', '#5a5a5a'];
  for (let x = 0; x < 512; x += 4 * px) {
    const w = 3.6 * px, x0 = x + 0.2 * px;
    const gr = g.createLinearGradient(0, 50, 0, 160); gr.addColorStop(0, '#3b4650'); gr.addColorStop(1, '#22282e'); g.fillStyle = gr; g.fillRect(x0, 50, w, 110);
    g.fillStyle = 'rgba(255,214,160,0.35)'; g.fillRect(x0 + 6, 70, w - 12, 60);                       // interior iluminado
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x0 + 6, 52, w * 0.3, 106);                       // reflexo
    g.fillStyle = '#2a2d31'; g.fillRect(x0 + w / 2 - 2, 50, 4, 110);
    const cor = toldos[Math.floor(R() * toldos.length)]; g.fillStyle = cor; g.fillRect(x0 - 2, 30, w + 4, 20);
    g.fillStyle = 'rgba(255,255,255,0.25)'; for (let k = 0; k < w; k += 16) g.fillRect(x0 + k, 30, 8, 20);
    g.fillStyle = '#efe9dc'; g.fillRect(x0 + w * 0.2, 8, w * 0.6, 16); g.fillStyle = cor; g.fillRect(x0 + w * 0.25, 13, w * 0.5, 6);
  }
  return tx(THREE, c);
}
function texPiso(THREE, tipo, semente) {
  const c = cv(256, 256), g = c.getContext('2d'), R = rng(semente);
  if (tipo === 'asfalto') {
    g.fillStyle = '#4a4c4f'; g.fillRect(0, 0, 256, 256);
    for (let k = 0; k < 6000; k++) { const v = 50 + R() * 50; g.fillStyle = `rgba(${v},${v},${v + 3},0.5)`; g.fillRect(R() * 256, R() * 256, 1, 1); }
    for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(30,30,32,0.10)'; g.beginPath(); g.ellipse(R() * 256, R() * 256, 20 + R() * 50, 8 + R() * 20, R() * 3, 0, 7); g.fill(); }
  } else if (tipo === 'calcada') {                // placas de 0,5 m (textura = 2 m)
    g.fillStyle = '#c4c0b8'; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = 186 + R() * 18; g.fillStyle = hex(v, v - 3, v - 9); g.fillRect(i * 64 + 1, j * 64 + 1, 62, 62); }
    ruidoFino(g, 256, 256, R, 1, 0.1);
  } else if (tipo === 'grama') {
    g.fillStyle = '#5f7d43'; g.fillRect(0, 0, 256, 256);
    for (let k = 0; k < 9000; k++) { const v = R(); g.fillStyle = v < 0.5 ? 'rgba(48,72,34,0.35)' : 'rgba(120,150,80,0.30)'; g.fillRect(R() * 256, R() * 256, 1, 2); }
  } else if (tipo === 'cobertura') {
    g.fillStyle = '#8f8c86'; g.fillRect(0, 0, 256, 256); ruidoFino(g, 256, 256, R, 1.5, 0.12);
    g.strokeStyle = 'rgba(60,60,60,0.25)'; for (let k = 0; k < 256; k += 64) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 256); g.moveTo(0, k); g.lineTo(256, k); g.stroke(); }
  }
  return tx(THREE, c);
}
// céu equirretangular: gradiente zênite → horizonte com névoa, nuvens suaves; abaixo do horizonte = cor da névoa
function texCeu(THREE, cores) {
  const c = cv(1024, 512), g = c.getContext('2d'), R = rng(7311);
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, cores.zenite); gr.addColorStop(0.36, cores.meio); gr.addColorStop(0.485, cores.horizonte); gr.addColorStop(0.5, cores.nevoa); gr.addColorStop(1, cores.nevoa);
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  for (let k = 0; k < 70; k++) {                   // nuvens: elipses suaves entre 4° e 35° de elevação
    const el = 4 + Math.pow(R(), 1.6) * 31, y = 256 - el / 90 * 256, x = R() * 1024, w = 40 + R() * 140 * (1 - el / 45), h = w * (0.12 + R() * 0.1);
    const rg = g.createRadialGradient(x, y, 0, x, y, w); rg.addColorStop(0, `rgba(255,255,255,${0.10 + R() * 0.14})`); rg.addColorStop(1, 'rgba(255,255,255,0)');
    g.save(); g.translate(x, y); g.scale(1, h / w); g.translate(-x, -y); g.fillStyle = rg; g.beginPath(); g.arc(x, y, w, 0, 7); g.fill(); g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t;
}
function texDiretorio(THREE, titulo, linhas, { fundo = '#23272d', cor = '#f2efe6', destaque = '#d9b26a', w = 512, h = 640 } = {}) {
  const c = cv(w, h), g = c.getContext('2d');
  g.fillStyle = fundo; g.fillRect(0, 0, w, h);
  g.fillStyle = destaque; g.fillRect(36, 116, w - 72, 4);
  g.fillStyle = cor; g.font = '700 46px Montserrat, sans-serif'; g.textBaseline = 'middle'; g.fillText(titulo, 36, 70);
  g.font = '600 34px Montserrat, sans-serif';
  linhas.forEach(([a, b], k) => { const y = 170 + k * ((h - 210) / Math.max(1, linhas.length - 1 || 1)); g.fillStyle = destaque; g.fillText(a, 36, y); g.fillStyle = cor; g.fillText(b, 130, y); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// ---------------- instâncias estáticas → uma malha fundida ----------------
// A exportação de geometria dos testes grava cada instância como malha própria; o entorno estático tem milhares.
// Fundir mantém o desenho idêntico (mesmas matrizes e cores) e deixa os testes rápidos e completos.
function congelar(THREE, im) {
  const base = im.geometry.index ? im.geometry.toNonIndexed() : im.geometry, gs = [], m = new THREE.Matrix4(), c = new THREE.Color();
  for (let k = 0; k < im.count; k++) {
    im.getMatrixAt(k, m); const g = base.clone().applyMatrix4(m);
    if (im.instanceColor) { im.getColorAt(k, c); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
    gs.push(g);
  }
  let mat = im.material; if (im.instanceColor) { mat = mat.clone(); mat.vertexColors = true; }
  const out = new THREE.Mesh(mergeGeometries(gs, false), mat); out.name = im.name; out.castShadow = im.castShadow; out.receiveShadow = im.receiveShadow;
  out.matrixAutoUpdate = false; out.updateMatrix(); return out;
}
function congelarTudo(THREE, grupo, exceto = new Set()) {
  for (const o of [...grupo.children]) if (o.isInstancedMesh && !exceto.has(o)) { const n = congelar(THREE, o); grupo.add(n); grupo.remove(o); o.geometry.dispose?.(); }
}
const prefixar = (grupo, p) => grupo.traverse(o => { if (o.isMesh && !o.name.startsWith(p)) o.name = p + o.name; });

// ---------------- acumulador de caixas → geometria fundida (UV em metros / escala) ----------------
function acumulador(THREE) {
  const P = [], N = [], UV = [];
  const quad = (a, b, c, d, n, uva, uvb, uvc, uvd) => { for (const [p, u] of [[a, uva], [b, uvb], [c, uvc], [a, uva], [c, uvc], [d, uvd]]) { P.push(...p); N.push(...n); UV.push(...u); } };
  return {
    // lados de uma caixa (sem topo/fundo). su/sv: metros por repetição; v0: altura da base para a fase vertical
    lados(x0, x1, y0, y1, z0, z1, su, sv, v0 = y0) {
      const v = y => (y - v0) / sv;
      quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], [x0 / su, v(y0)], [x1 / su, v(y0)], [x1 / su, v(y1)], [x0 / su, v(y1)]);
      quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], [-x1 / su, v(y0)], [-x0 / su, v(y0)], [-x0 / su, v(y1)], [-x1 / su, v(y1)]);
      quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], [-z1 / su, v(y0)], [-z0 / su, v(y0)], [-z0 / su, v(y1)], [-z1 / su, v(y1)]);
      quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], [z0 / su, v(y0)], [z1 / su, v(y0)], [z1 / su, v(y1)], [z0 / su, v(y1)]);
    },
    topo(x0, x1, y, z0, z1, s) { quad([x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0], [0, 1, 0], [x0 / s, -z1 / s], [x1 / s, -z1 / s], [x1 / s, -z0 / s], [x0 / s, -z0 / s]); },
    caixa(x0, x1, y0, y1, z0, z1, s) { this.lados(x0, x1, y0, y1, z0, z1, s, s); this.topo(x0, x1, y1, z0, z1, s); },
    vazio: () => P.length === 0,
    geometria() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.computeBoundingSphere(); return g; },
  };
}

// ---------------- materiais do entorno (cache por módulo: as texturas são construídas uma vez) ----------------
let ME = null;
export function materiaisEntorno(THREE) {
  if (ME) return ME;
  const S = o => new THREE.MeshStandardMaterial(o);
  ME = {
    fachada: Object.fromEntries(['vidro', 'concreto', 'residencial', 'tijolo', 'claro'].map((e, k) => [e, S({ map: texFachada(THREE, e, 900 + k), roughness: e === 'vidro' ? 0.35 : 0.85, metalness: e === 'vidro' ? 0.25 : 0 })])),
    loja: S({ map: texLoja(THREE, 77), roughness: 0.6 }),
    cobertura: S({ map: texPiso(THREE, 'cobertura', 5), roughness: 0.95 }),
    asfalto: S({ map: texPiso(THREE, 'asfalto', 3), roughness: 0.92 }),
    calcada: S({ map: texPiso(THREE, 'calcada', 4), roughness: 0.88 }),
    grama: S({ map: texPiso(THREE, 'grama', 6), roughness: 0.97 }),
    meioFio: S({ color: 0xbcb8b0, roughness: 0.85 }),
    tinta: S({ color: 0xeeeeea, roughness: 0.7 }),
    tintaAmarela: S({ color: 0xe0b23a, roughness: 0.7 }),
    tronco: S({ color: 0x5a4636, roughness: 0.95 }),
    copa: S({ color: 0xffffff, roughness: 0.9 }),       // cor por instância
    poste: S({ color: 0x4a4f55, metalness: 0.6, roughness: 0.45 }),
    luminaria: S({ color: 0xf1efe8, emissive: 0xfff1d6, emissiveIntensity: 0.25, roughness: 0.4 }),
    pinturaCarro: new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0.45, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.2 }),
    vidroCarro: S({ color: 0x1d252c, metalness: 0.6, roughness: 0.12 }),
    pneu: S({ color: 0x18191b, roughness: 0.85 }),
    farol: S({ color: 0xf2f2ee, emissive: 0xffffff, emissiveIntensity: 0.15, roughness: 0.3 }),
    lanterna: S({ color: 0x8e1d1a, emissive: 0x6a0d0a, emissiveIntensity: 0.25, roughness: 0.4 }),
    granito: S({ color: 0x4b4a4c, roughness: 0.35, metalness: 0.05 }),
    marquise: S({ color: 0xe9e6e0, roughness: 0.6 }),
    acoPintado: S({ color: 0x2c3035, metalness: 0.5, roughness: 0.45 }),
    vidroPorta: S({ color: 0x3a4b58, metalness: 0.5, roughness: 0.08 }),
    banco: S({ color: 0x7a5a3e, roughness: 0.7 }),
    jardineira: S({ color: 0xa9a49b, roughness: 0.9 }),
    arbusto: S({ color: 0x4f7340, roughness: 0.9 }),
    semaforo: S({ color: 0x2a2c2f, roughness: 0.5, metalness: 0.4 }),
    chaoLonge: S({ color: 0x8a8a84, roughness: 1 }),
  };
  ME.ceuCores = { zenite: '#4a77ad', meio: '#86a9cc', horizonte: '#cdd8df', nevoa: '#d3dadd' };
  ME.ceu = new THREE.MeshBasicMaterial({ map: texCeu(THREE, ME.ceuCores), side: THREE.BackSide, fog: false, depthWrite: false });
  return ME;
}

// ---------------- traçado urbano (planta) ----------------
// Quadra do prédio: x [−42, 14] × z [−40, 10]. Ruas de 8 m: frente (z 10–18), lateral (x 14–22), fundo (z −48…−40),
// esquerda (x −50…−42). Esquina oposta ao corte (x > 22, z > 18): praça arborizada — é dali que olham as câmeras
// externas (S03, S13, S35, S38), então nada alto fica entre elas e o prédio.
const RUAS_X = [[10, 18], [-48, -40], [66, 74], [-106, -98]];          // ruas paralelas a x (faixas em z)
const RUAS_Z = [[14, 22], [-50, -42], [78, 86], [-114, -106]];         // ruas paralelas a z (faixas em x)
const LIM = 230;                                                        // raio do bairro modelado
const dentroRua = (x, z, m = 0) => RUAS_X.some(([a, b]) => z > a - m && z < b + m) || RUAS_Z.some(([a, b]) => x > a - m && x < b + m);
function quadras() {   // retângulos entre ruas (inclui as faixas de calçada)
  const cx = [-LIM, ...RUAS_Z.flat().sort((a, b) => a - b), LIM], cz = [-LIM, ...RUAS_X.flat().sort((a, b) => a - b), LIM], q = [];
  for (let i = 0; i < cx.length - 1; i += 2) for (let j = 0; j < cz.length - 1; j += 2) q.push([cx[i], cx[i + 1], cz[j], cz[j + 1]]);
  return q;
}
// corredor visual das câmeras externas (praça): ângulo, visto do prédio, entre 24° e 62° no quadrante +x +z
const noCorredor = (x, z) => x > 6 && z > 4 && Math.atan2(z, x) > 0.42 && Math.atan2(z, x) < 1.08;

// ---------------- construção ----------------
// o: { pegada: {x:[x0,x1], z:[z0,z1]} (prédio principal, já cortado em x1), nivelTerreo, vida (carros em movimento) }
export function criarEntorno(THREE, M, o = {}) {
  const E = materiaisEntorno(THREE), R = rng(41017);
  const raiz = new THREE.Group(); raiz.name = 'entorno';
  const peg = o.pegada || { x: [-7, 1], z: [-5, 5] };
  const sem = (m, nome, sombra = false) => { m.name = nome; m.castShadow = sombra; m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); raiz.add(m); return m; };

  // céu e chão distante (o horizonte se funde com a névoa)
  const ceu = new THREE.Mesh(new THREE.SphereGeometry(370, 48, 24), E.ceu); ceu.name = 'ceu'; ceu.renderOrder = -10; ceu.frustumCulled = false; raiz.add(ceu);
  { const g = new THREE.RingGeometry(140, 372, 48, 1); g.rotateX(-Math.PI / 2); g.translate(0, G - 0.03, 0); sem(new THREE.Mesh(g, E.chaoLonge), 'chao_longe'); }   // anel: por dentro de 150 m vale o 'chao' da V2 (com o furo do poço)

  // pisos: asfalto (por cima do 'chao' da V2), calçadas e lotes elevados, meio-fio
  const asf = acumulador(THREE), calc = acumulador(THREE), gram = acumulador(THREE), mf = acumulador(THREE);
  for (const [a, b] of RUAS_X) asf.topo(-LIM, LIM, G + 0.004, a, b, 4);
  { const zs = [-LIM, ...RUAS_X.flat().sort((p, q) => p - q), LIM];          // ruas em z: só entre as ruas em x (sem sobrepor o cruzamento)
    for (const [a, b] of RUAS_Z) for (let i = 0; i < zs.length - 1; i += 2) asf.topo(a, b, G + 0.004, zs[i], zs[i + 1], 4); }
  const furo = (x0, x1, z0, z1) => !(x1 <= peg.x[0] || x0 >= peg.x[1] || z1 <= peg.z[0] || z0 >= peg.z[1]);
  const lajeComFuro = (L, x0, x1, z0, z1, y, s) => {     // retângulo menos a pegada do prédio (o poço continua aberto)
    if (!furo(x0, x1, z0, z1)) { L.topo(x0, x1, y, z0, z1, s); return; }
    const px0 = Math.max(x0, peg.x[0]), px1 = Math.min(x1, peg.x[1]), pz0 = Math.max(z0, peg.z[0]), pz1 = Math.min(z1, peg.z[1]);
    if (pz0 > z0) L.topo(x0, x1, y, z0, pz0, s); if (pz1 < z1) L.topo(x0, x1, y, pz1, z1, s);
    if (px0 > x0) L.topo(x0, px0, y, pz0, pz1, s); if (px1 < x1) L.topo(px1, x1, y, pz0, pz1, s);
  };
  const Q = quadras(), lotes = [];
  for (const [x0, x1, z0, z1] of Q) {
    const c = 3.2;                                  // largura da calçada
    mf.lados(x0, x1, G, GC, z0, z1, 1.6, 1.6);
    lajeComFuro(calc, x0, x1, z0, z0 + c, GC, 2); lajeComFuro(calc, x0, x1, z1 - c, z1, GC, 2);
    lajeComFuro(calc, x0, x0 + c, z0 + c, z1 - c, GC, 2); lajeComFuro(calc, x1 - c, x1, z0 + c, z1 - c, GC, 2);
    lotes.push([x0 + c, x1 - c, z0 + c, z1 - c]);
  }
  // lotes: a praça (esquina das câmeras) é grama com caminhos; o resto é piso (os prédios cobrem a maior parte)
  for (const [x0, x1, z0, z1] of lotes) {
    const praca = x0 > 20 && z0 > 17 && x0 < 30 && z0 < 30;
    if (praca) { gram.topo(x0, x1, GC, z0, z1, 3); calc.topo(x0, x1, GC + 0.006, (z0 + z1) / 2 - 1.5, (z0 + z1) / 2 + 1.5, 2); calc.topo((x0 + x1) / 2 - 1.5, (x0 + x1) / 2 + 1.5, GC + 0.007, z0, z1, 2); }
    else lajeComFuro(calc, x0, x1, z0, z1, GC, 2);
  }
  sem(new THREE.Mesh(asf.geometria(), E.asfalto), 'asfalto');
  sem(new THREE.Mesh(calc.geometria(), E.calcada), 'calcada');
  sem(new THREE.Mesh(gram.geometria(), E.grama), 'grama');
  sem(new THREE.Mesh(mf.geometria(), E.meioFio), 'meio_fio');

  // sinalização horizontal: faixas tracejadas no eixo e faixas de pedestre nas esquinas (instanciadas)
  { const mats = [];
    const m4 = (x, z, sx, sz) => new THREE.Matrix4().compose(new THREE.Vector3(x, G + 0.012, z), new THREE.Quaternion(), new THREE.Vector3(sx, 1, sz));
    for (const [a, b] of RUAS_X) for (let x = -LIM + 2; x < LIM; x += 6) if (!dentroRua(x, 1e6) && !RUAS_Z.some(([p, q]) => x > p - 4 && x < q + 4)) mats.push(m4(x, (a + b) / 2, 3, 0.14));
    for (const [a, b] of RUAS_Z) for (let z = -LIM + 2; z < LIM; z += 6) if (!RUAS_X.some(([p, q]) => z > p - 4 && z < q + 4)) mats.push(m4((a + b) / 2, z, 0.14, 3));
    for (const [a, b] of RUAS_X) for (const [p, q] of RUAS_Z) {
      for (let z = a + 0.6; z < b - 0.4; z += 1.0) { mats.push(m4(p - 2.2, z, 3, 0.5)); mats.push(m4(q + 2.2, z, 3, 0.5)); }
      for (let x = p + 0.6; x < q - 0.4; x += 1.0) { mats.push(m4(x, a - 2.2, 0.5, 3)); mats.push(m4(x, b + 2.2, 0.5, 3)); }
    }
    const g = new THREE.BoxGeometry(1, 0.008, 1), im = new THREE.InstancedMesh(g, E.tinta, mats.length);
    mats.forEach((m, k) => im.setMatrixAt(k, m)); im.computeBoundingSphere(); sem(im, 'faixas'); }

  // prédios vizinhos: fachadas fundidas por estilo, coberturas, térreo comercial nos próximos
  const porEstilo = {}, cob = acumulador(THREE), loja = acumulador(THREE), cxCob = acumulador(THREE);
  const ESTILOS_LONGE = ['concreto', 'residencial', 'tijolo', 'claro', 'concreto', 'claro', 'residencial', 'vidro'];   // pouco vidro: o azul-vidro é a assinatura do prédio do episódio
  const predio = (x0, x1, z0, z1, h, estilo, comercio = false) => {
    const A = porEstilo[estilo] = porEstilo[estilo] || acumulador(THREE);
    const yb = GC, yl = comercio ? yb + 4.5 : yb;
    if (comercio) loja.lados(x0 - 0.06, x1 + 0.06, yb, yl, z0 - 0.06, z1 + 0.06, 14, 4.5, yb);
    A.lados(x0, x1, yl, yb + h, z0, z1, 4 * VAO, 4 * PAV, yb);
    cob.topo(x0, x1, yb + h, z0, z1, 6);
    if (h > 9 && (x1 - x0) > 6 && (z1 - z0) > 6) {           // casa de máquinas / caixa d'água na cobertura
      const cx = (x0 + x1) / 2 + (R() - 0.5) * (x1 - x0) * 0.3, cz = (z0 + z1) / 2 + (R() - 0.5) * (z1 - z0) * 0.3, w = 2.5 + R() * 2;
      cxCob.caixa(cx - w / 2, cx + w / 2, yb + h, yb + h + 2.6 + R() * 1.2, cz - w / 2 * 0.8, cz + w / 2 * 0.8, 3);
      cxCob.lados(x0, x1, yb + h, yb + h + 0.9, z0, z0 + 0.15, 3, 3); cxCob.lados(x0, x1, yb + h, yb + h + 0.9, z1 - 0.15, z1, 3, 3);
      cxCob.lados(x0, x0 + 0.15, yb + h, yb + h + 0.9, z0, z1, 3, 3); cxCob.lados(x1 - 0.15, x1, yb + h, yb + h + 0.9, z0, z1, 3, 3);
    }
  };
  // quadra do prédio (vizinhos à esquerda e ao fundo; pátio/estacionamento atrás; praça lateral no lado do corte)
  predio(-19.5, -9.5, -6.5, 6.5, 21.5, 'concreto', true);
  predio(-38.5, -21.5, -8, 6.6, 30, 'claro', true);
  predio(-30, -8.5, -36.5, -15, 16, 'residencial');
  predio(-6, 10.5, -36.5, -17, 12.5, 'tijolo');
  predio(-38.5, -32, -36.5, -10, 15, 'tijolo');
  // do outro lado da rua da frente (z > 21)
  predio(-38.5, -24, 21.5, 40, 18, 'tijolo', true);
  predio(-21, -3.5, 21.5, 36, 26, 'claro', true);
  predio(-0.5, 10.5, 21.5, 33, 12.5, 'concreto', true);
  predio(-38.5, -8, 44, 62.5, 30, 'residencial');
  // do outro lado da rua lateral (x > 25)
  predio(25.5, 40, -7, 6.5, 24, 'claro', true);
  predio(25.5, 46, -36.5, -12, 28, 'concreto');
  predio(48, 74.5, -30, 6.5, 40, 'vidro');
  // anel distante (silhueta da cidade): caixas com fachada, alturas sorteadas; nada no corredor das câmeras
  for (const [x0, x1, z0, z1] of lotes) {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, d = Math.hypot(cx, cz);
    if (d < 70 || noCorredor(cx, cz)) continue;
    const nx = Math.max(1, Math.round((x1 - x0) / 24)), nz = Math.max(1, Math.round((z1 - z0) / 24));
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      if (R() < 0.18) continue;
      const a0 = x0 + (x1 - x0) * i / nx + 1.2, a1 = x0 + (x1 - x0) * (i + 1) / nx - 1.2, b0 = z0 + (z1 - z0) * j / nz + 1.2, b1 = z0 + (z1 - z0) * (j + 1) / nz - 1.2;
      const h = 9 + Math.pow(R(), 1.8) * (d < 140 ? 55 : 80);
      predio(a0, a1, b0, b1, h, ESTILOS_LONGE[Math.floor(R() * ESTILOS_LONGE.length)], d < 120 && R() < 0.5);
    }
  }
  for (const [e, A] of Object.entries(porEstilo)) sem(new THREE.Mesh(A.geometria(), E.fachada[e]), 'vizinho_' + e);
  sem(new THREE.Mesh(cob.geometria(), E.cobertura), 'vizinho_cobertura');
  sem(new THREE.Mesh(cxCob.geometria(), E.cobertura), 'vizinho_cobertura_detalhes');
  sem(new THREE.Mesh(loja.geometria(), E.loja), 'vizinho_terreo_comercial');

  // árvores (instanciadas): calçadas a cada ~11 m, praça, pátio; fora das ruas, do prédio e do corredor das câmeras
  const arv = [];
  const livre = (x, z, r) => !dentroRua(x, z, 0.4) && !(x > peg.x[0] - r - 1 && x < peg.x[1] + r + 0.5 && z > peg.z[0] - r - 1 && z < peg.z[1] + r + 1);
  for (const [x0, x1, z0, z1] of Q) {
    const d = Math.hypot((x0 + x1) / 2, (z0 + z1) / 2); if (d > 160) continue;
    for (let x = x0 + 4; x < x1 - 3; x += 10 + R() * 3) for (const z of [z0 + 1.6, z1 - 1.6]) if (livre(x, z, 2.5) && !noCorredor(x, z) && R() < 0.8) arv.push([x, z, 0.85 + R() * 0.4]);
    for (let z = z0 + 4; z < z1 - 3; z += 10 + R() * 3) for (const x of [x0 + 1.6, x1 - 1.6]) if (livre(x, z, 2.5) && !noCorredor(x, z) && R() < 0.8) arv.push([x, z, 0.85 + R() * 0.4]);
  }
  for (let k = 0; k < 40; k++) { const x = 26 + R() * 48, z = 22 + R() * 40; if (!noCorredor(x, z) && !dentroRua(x, z, 1)) arv.push([x, z, 1.0 + R() * 0.5]); }       // praça
  for (const [x, z] of [[9.5, -3], [9.5, 3.5], [-4, -12], [3, -12], [8.5, -12.5]]) arv.push([x, z, 1.0 + R() * 0.3]);                                 // praça lateral e pátio
  { const n = arv.length, tr = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.16, 1, 7), E.tronco, n);
    const gc = new THREE.IcosahedronGeometry(1, 1), cp = new THREE.InstancedMesh(gc, E.copa, n * 3), q = new THREE.Quaternion(), cor = new THREE.Color();
    const verdes = [0x4c6e3a, 0x5a7d40, 0x3f6334, 0x6a8a48, 0x557a46];
    arv.forEach(([x, z, s], k) => {
      const h = 2.6 * s; tr.setMatrixAt(k, new THREE.Matrix4().compose(new THREE.Vector3(x, GC + h / 2, z), q, new THREE.Vector3(s, h, s)));
      for (let j = 0; j < 3; j++) {
        const r = (1.3 + R() * 0.5) * s, a = R() * 6.28, d = j ? 0.6 * s : 0;
        cp.setMatrixAt(k * 3 + j, new THREE.Matrix4().compose(new THREE.Vector3(x + Math.cos(a) * d, GC + h + r * (j ? 0.45 : 0.75), z + Math.sin(a) * d), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), R() * 6), new THREE.Vector3(r, r * 0.82, r)));
        cp.setColorAt(k * 3 + j, cor.setHex(verdes[Math.floor(R() * verdes.length)]).multiplyScalar(0.9 + R() * 0.2));
      }
    });
    tr.computeBoundingSphere(); cp.computeBoundingSphere(); sem(tr, 'arvore_tronco'); sem(cp, 'arvore_copa'); }

  // postes de iluminação (instanciados: haste, braço, luminária) ao longo das calçadas
  { const pos = [];
    for (const [a, b] of RUAS_X) for (let x = -150; x < 150; x += 26) for (const [z, s] of [[a - 0.6, 1], [b + 0.6, -1]]) if (!RUAS_Z.some(([p, q]) => x > p - 3 && x < q + 3) && livre(x, z, 0.5) && !noCorredor(x, z)) pos.push([x, z, 0, s]);
    for (const [a, b] of RUAS_Z) for (let z = -150; z < 150; z += 26) for (const [x, s] of [[a - 0.6, 1], [b + 0.6, -1]]) if (!RUAS_X.some(([p, q]) => z > p - 3 && z < q + 3) && livre(x, z, 0.5) && !noCorredor(x, z)) pos.push([x, z, 1, s]);
    const n = pos.length, hs = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.06, 0.09, 1, 8), E.poste, n), br = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.06, 0.06), E.poste, n), lu = new THREE.InstancedMesh(new THREE.BoxGeometry(0.6, 0.12, 0.26), E.luminaria, n);
    pos.forEach(([x, z, eixoZ, s], k) => {
      const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), eixoZ ? 0 : Math.PI / 2), dx = eixoZ ? s : 0, dz = eixoZ ? 0 : s;
      hs.setMatrixAt(k, new THREE.Matrix4().compose(new THREE.Vector3(x, GC + 3.6, z), new THREE.Quaternion(), new THREE.Vector3(1, 7.2, 1)));
      br.setMatrixAt(k, new THREE.Matrix4().compose(new THREE.Vector3(x + dx * 0.8, GC + 7.15, z + dz * 0.8), q, new THREE.Vector3(1.6, 1, 1)));
      lu.setMatrixAt(k, new THREE.Matrix4().compose(new THREE.Vector3(x + dx * 1.6, GC + 7.08, z + dz * 1.6), q, new THREE.Vector3(1, 1, 1)));
    });
    for (const [m, nm] of [[hs, 'poste'], [br, 'poste_braco'], [lu, 'poste_luminaria']]) { m.computeBoundingSphere(); sem(m, nm); } }

  // semáforos nas esquinas da quadra do prédio
  { const sm = acumulador(THREE);
    for (const [x, z] of [[12.6, 8.6], [23.4, 8.6], [12.6, 19.4], [23.4, 19.4]]) { sm.caixa(x - 0.06, x + 0.06, GC, GC + 3.4, z - 0.06, z + 0.06, 1); sm.caixa(x - 0.16, x + 0.16, GC + 2.6, GC + 3.5, z - 0.12, z + 0.12, 1); }
    sem(new THREE.Mesh(sm.geometria(), E.semaforo), 'semaforo'); }
  // v9: lâmpadas dos semáforos (vermelho/amarelo/verde) nas quatro faces de cada caixa: faces ±x sinalizam a rua 0 (carros
  // ao longo de x), faces ±z a rua 1. Estado pelo MESMO ciclo da simulação de trânsito (transito.js): verde da fase, com os
  // 2 s finais em amarelo (só visual), vermelho no resto. Lâmpada apagada = tom escuro da cor (lê como semáforo de dia).
  const lampadas = [];
  { const CORES = [[0xff3b2f, 0x4a1512], [0xffc21a, 0x4a3a10], [0x3bea6a, 0x123d1f]];
    for (let rua = 0; rua < 2; rua++) for (let k = 0; k < 3; k++) {
      const gs = [];
      for (const [x, z] of [[12.6, 8.6], [23.4, 8.6], [12.6, 19.4], [23.4, 19.4]]) for (const sd of [-1, 1]) {
        const g = new THREE.CylinderGeometry(0.068, 0.068, 0.03, 16); g.rotateX(Math.PI / 2);
        if (rua === 0) g.rotateY(Math.PI / 2);
        const y = GC + 3.05 + (1 - k) * 0.27;
        g.translate(rua === 0 ? x + sd * 0.165 : x, y, rua === 0 ? z : z + sd * 0.125); gs.push(g);
      }
      const mat = new THREE.MeshStandardMaterial({ color: CORES[k][1], emissive: CORES[k][0], emissiveIntensity: 0, roughness: 0.35 });
      const m = new THREE.Mesh(mergeGeometries(gs), mat); sem(m, 'semaforo_lampada'); lampadas.push({ rua, k, mat, cores: CORES[k] });
    } }
  const estadoSemaforo = (rua, t) => {         // 0 vermelho, 1 amarelo, 2 verde
    const f = ((t % CICLO) + CICLO) % CICLO, [a, b] = VERDE[rua];
    return f >= a && f < b - 2 ? 2 : f >= b - 2 && f < b ? 1 : 0;
  };
  const acenderSemaforos = (t) => { for (const L of lampadas) { const on = estadoSemaforo(L.rua, t) === L.k; L.mat.emissiveIntensity = on ? 2.4 : 0; L.mat.color.setHex(on ? L.cores[0] : L.cores[1]); } };

  // carros: peças instanciadas (pintura com cor por instância, vidros, pneus, faróis); estacionados + em movimento
  const carros = [];
  const cores = [0xe9e9e6, 0xb8bcc0, 0x1c1e22, 0x3d4247, 0x8e2320, 0x24365a, 0xb8a88c, 0x6c7378, 0xf0f0ee, 0x2f4a3a];
  for (const [a, b] of RUAS_X) for (let x = -120; x < 120; x += 6.2 + R() * 5) {   // estacionados junto ao meio-fio (lado z alto)
    if (RUAS_Z.some(([p, q]) => x > p - 7 && x < q + 7) || R() < 0.35) continue; const z = b - 1.0; if (noCorredor(x, z)) continue; carros.push({ x, z, yaw: R() < 0.5 ? 0 : Math.PI, cor: cores[Math.floor(R() * cores.length)] });
  }
  for (const [a, b] of RUAS_Z) for (let z = -120; z < 120; z += 6.2 + R() * 5) {
    if (RUAS_X.some(([p, q]) => z > p - 7 && z < q + 7) || R() < 0.35) continue; const x = b - 1.0; if (noCorredor(x, z)) continue; carros.push({ x, z, yaw: R() < 0.5 ? Math.PI / 2 : -Math.PI / 2, cor: cores[Math.floor(R() * cores.length)] });
  }
  for (let i = 0; i < 6; i++) for (const zz of [-10.6, -13.6]) if (R() < 0.75) carros.push({ x: -6 + i * 2.7, z: zz, yaw: Math.PI / 2 * (zz < -12 ? 1 : -1), cor: cores[Math.floor(R() * cores.length)] });   // pátio
  const moveis = [];
  if (o.vida !== false) {   // trânsito: duas faixas por rua próxima, velocidade de cruzeiro por faixa, semáforo no cruzamento (transito.js)
    const L = 2 * 150;
    for (const [rua, faixa, sentido, v] of [[0, 14.9, 1, 8.5], [0, 11.9, -1, 7.5], [1, 18.9, 1, 7.0], [1, 15.9, -1, 8.0]]) {   // mão à direita
      for (let k = 0; k < 6; k++) moveis.push({ rua, faixa, sentido, v, fase: k * L / 6 + R() * 14, L, cor: cores[Math.floor(R() * cores.length)] });
    }
  }
  const nC = carros.length + moveis.length;
  const pecas = (() => {
    const pin = [], vid = [], pn = [], fa = [], la = [];
    const bx = (L, x0, x1, y0, y1, z0, z1) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); L.push(g); return g; };
    bx(pin, -2.15, 2.15, 0.32, 0.92, -0.88, 0.88); bx(pin, -2.05, 2.05, 0.92, 0.98, -0.86, 0.86);
    const cab = bx(vid, -1.25, 0.95, 0.98, 1.42, -0.8, 0.8), p = cab.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) > 1.2) { p.setX(i, p.getX(i) > 0 ? p.getX(i) - 0.42 : p.getX(i) + 0.22); p.setZ(i, p.getZ(i) * 0.9); }
    cab.computeVertexNormals();
    bx(pin, -1.03, 0.53, 1.42, 1.46, -0.72, 0.72);
    for (const [x, z] of [[-1.38, -0.8], [-1.38, 0.8], [1.38, -0.8], [1.38, 0.8]]) { const g = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 14); g.rotateX(Math.PI / 2); g.translate(x, 0.32, z); pn.push(g); }
    for (const s of [-1, 1]) { bx(fa, 2.15, 2.17, 0.70, 0.80, s * 0.55 - 0.13, s * 0.55 + 0.13); bx(la, -2.17, -2.15, 0.72, 0.82, s * 0.6 - 0.14, s * 0.6 + 0.14); }
    return [[pin, E.pinturaCarro, 'carro_pintura'], [vid, E.vidroCarro, 'carro_vidro'], [pn, E.pneu, 'carro_pneu'], [fa, E.farol, 'carro_farol'], [la, E.lanterna, 'carro_lanterna']]
      .map(([gs, mat, nm]) => { const g = mergeGeometries(gs, false);
        const est = new THREE.InstancedMesh(g, mat, Math.max(1, carros.length)); est.name = nm; est.castShadow = false; est.receiveShadow = true; raiz.add(est);
        const mov = new THREE.InstancedMesh(g, mat, Math.max(1, moveis.length)); mov.name = nm + '_transito'; mov.castShadow = false; mov.receiveShadow = true; mov.frustumCulled = false; mov.visible = moveis.length > 0; raiz.add(mov);
        return [est, mov]; });
  })();
  const pecasEst = pecas.map(p => p[0]), pecasMov = pecas.map(p => p[1]);
  const cor = new THREE.Color(), mtx = new THREE.Matrix4(), qy = new THREE.Quaternion(), um = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0);
  const porCarro = (lista, k, x, z, yaw) => { mtx.compose(new THREE.Vector3(x, G, z), qy.setFromAxisAngle(Y, yaw), um); for (const im of lista) im.setMatrixAt(k, mtx); };
  carros.forEach((c, k) => { porCarro(pecasEst, k, c.x, c.z, c.yaw); pecasEst[0].setColorAt(k, cor.setHex(c.cor)); });
  for (const im of pecasEst) im.computeBoundingSphere();
  moveis.forEach((c, k) => pecasMov[0].setColorAt(k, cor.setHex(c.cor)));
  // posição ao longo da faixa: simulação com semáforo e fila (transito.js), calculada uma vez aqui; cada quadro só interpola
  const sDe = moveis.length ? simularTransito(moveis) : null;
  const posMovel = (c, t) => {
    const s = sDe(c, t), d = c.sentido * s;
    return c.rua === 0 ? [d, c.faixa, c.sentido > 0 ? 0 : Math.PI] : [c.faixa, -d, c.sentido > 0 ? Math.PI / 2 : -Math.PI / 2];
  };
  const atualizar = (t) => {
    acenderSemaforos(t);
    moveis.forEach((c, k) => { const [x, z, yaw] = posMovel(c, t); porCarro(pecasMov, k, x, z, yaw); });
    for (const im of pecasMov) { im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; }
  };
  atualizar(0);

  // integração do prédio ao terreno: soco de granito, marquise com pilares, porta de vidro, placa, jardineiras, bicicletário, bancos
  { const fx0 = peg.x[0], fx1 = peg.x[1], fz1 = peg.z[1], fz0 = peg.z[0];
    const gr = acumulador(THREE), mq = acumulador(THREE), ac = acumulador(THREE), vp = acumulador(THREE), jd = acumulador(THREE), bc = acumulador(THREE);
    gr.lados(fx0 - 0.04, fx1, G, 0.62, fz1, fz1 + 0.04, 1.6, 1.6); gr.lados(fx0 - 0.04, fx1, G, 0.62, fz0 - 0.04, fz0, 1.6, 1.6); gr.lados(fx0 - 0.04, fx0, G, 0.62, fz0, fz1, 1.6, 1.6);
    gr.topo(fx0 - 0.04, fx1, 0.62, fz1, fz1 + 0.04, 1.6); gr.topo(fx0 - 0.04, fx1, 0.62, fz0 - 0.04, fz0, 1.6);
    const ex0 = -5.4, ex1 = -2.2;                                       // entrada (frente, z = fz1)
    mq.caixa(ex0 - 0.4, ex1 + 0.4, 2.78, 2.98, fz1, fz1 + 2.4, 2);
    for (const x of [ex0 - 0.2, ex1 + 0.2]) ac.caixa(x - 0.05, x + 0.05, GC, 2.78, fz1 + 2.2, fz1 + 2.3, 1);
    ac.caixa(ex0 + 0.6, ex1 - 0.6, 0, 2.5, fz1 + 0.02, fz1 + 0.09, 1); vp.lados(ex0 + 0.66, ex1 - 0.66, 0.06, 2.44, fz1 + 0.09, fz1 + 0.095, 1, 1);
    vp.lados(ex0 + 0.66, (ex0 + ex1) / 2 - 0.02, 0.06, 2.44, fz1 + 0.095, fz1 + 0.1, 1, 1);
    { const pz = acumulador(THREE); pz.topo(ex0 - 0.6, ex1 + 0.6, GC + 0.01, fz1 + 0.04, fz1 + 2.6, 2); pz.topo(ex0 - 0.2, ex1 + 0.2, 0.005, fz1 + 0.04, fz1 + 1.1, 2); pz.lados(ex0 - 0.2, ex1 + 0.2, GC, 0.005, fz1 + 0.04, fz1 + 1.1, 1.6, 1.6); sem(new THREE.Mesh(pz.geometria(), E.granito), 'entrada_piso'); }
    for (const [a, b] of [[fx0 + 0.3, ex0 - 0.9], [ex1 + 0.9, Math.min(fx1 - 0.3, 0.2)]]) if (b - a > 1) { jd.caixa(a, b, GC, GC + 0.55, fz1 + 0.15, fz1 + 0.9, 1.6);
      const ab = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), E.arbusto, Math.max(1, Math.floor((b - a) / 0.7))); for (let k = 0; k < ab.count; k++) { const r = 0.32 + R() * 0.12; ab.setMatrixAt(k, new THREE.Matrix4().compose(new THREE.Vector3(a + 0.35 + k * 0.7, GC + 0.6 + r * 0.4, fz1 + 0.52), new THREE.Quaternion(), new THREE.Vector3(r, r * 0.8, r))); } ab.computeBoundingSphere(); sem(ab, 'arbustos', true); }
    // praça lateral (lado do corte): bancos e jardineiras baixas, longe da face cortada
    for (const z of [-4.0, 1.0]) { bc.caixa(fx1 + 4.2, fx1 + 5.9, GC + 0.42, GC + 0.47, z, z + 0.5, 1); for (const x of [fx1 + 4.35, fx1 + 5.75]) bc.caixa(x - 0.04, x + 0.04, GC, GC + 0.42, z + 0.05, z + 0.45, 1); }
    jd.caixa(fx1 + 7.0, fx1 + 9.6, GC, GC + 0.45, -6.5, -5.0, 1.6);
    const placaTex = texDiretorio(THREE, 'EDIFÍCIO AURORA', [['120', 'Rua das Polias']], { w: 512, h: 220, fundo: '#2a2e33' });
    const placa = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.42), new THREE.MeshStandardMaterial({ map: placaTex, roughness: 0.5 })); placa.position.set((ex0 + ex1) / 2, 3.18, fz1 + 2.41); sem(placa, 'placa_edificio');
    mq.caixa((ex0 + ex1) / 2 - 1.0, (ex0 + ex1) / 2 + 1.0, 2.98, 3.4, fz1 + 2.3, fz1 + 2.4, 2);
    sem(new THREE.Mesh(gr.geometria(), E.granito), 'soco_granito', true); sem(new THREE.Mesh(mq.geometria(), E.marquise), 'marquise', true);
    sem(new THREE.Mesh(ac.geometria(), E.acoPintado), 'entrada_esquadria', true); sem(new THREE.Mesh(vp.geometria(), E.vidroPorta), 'entrada_vidro');
    sem(new THREE.Mesh(jd.geometria(), E.jardineira), 'jardineiras', true); sem(new THREE.Mesh(bc.geometria(), E.banco), 'bancos', true);
  }

  congelarTudo(THREE, raiz, new Set(pecasMov)); prefixar(raiz, 'ENT:');
  return {
    grupo: raiz, atualizar, carros: carros.length, moveis: moveis.length, arvores: arv.length,
    nevoa: { cor: new THREE.Color(ME.ceuCores.nevoa), perto: 42, longe: 330 },   // 60 m (prédio) ≈ 6 %; 150 m ≈ 38 %
    nivelCalcada: GC,
  };
}

// ---------------- ambientação dos halls por andar (produção) ----------------
// Térreo: recepção do edifício (diretório, vaso alto, tapete). 1–4: escritórios (painel de madeira, placa das salas,
// carpete). 5–9: residencial (aparador com espelho, quadro). Tudo encostado na parede do poço (z = zH0) à esquerda da
// porta, fora do caminho das pessoas e da botoeira. Placas de texto: canvas (Montserrat), sem recursos externos.
export function ambientarHalls(THREE, M, geo, o = {}) {
  const E = materiaisEntorno(THREE), raiz = new THREE.Group(); raiz.name = 'halls_ambientacao';
  const P = geo.poco, zH0 = P.z[1] + P.parede, zH1 = 2.9, xHall = -4.2, cx = o.corteX ?? P.x[1];
  const madeira = new THREE.MeshStandardMaterial({ color: 0x8a6446, roughness: 0.55 }), carpete = new THREE.MeshStandardMaterial({ color: 0x4d5560, roughness: 0.98 });
  const tapete = new THREE.MeshStandardMaterial({ color: 0x3c3a38, roughness: 0.95 }), quadro = new THREE.MeshStandardMaterial({ color: 0x6d8796, roughness: 0.7 });
  const S = (L, x0, x1, y0, y1, z0, z1) => L.caixa(x0, x1, y0, y1, z0, z1, 1.6);
  const Lm = acumulador(THREE), Lc = acumulador(THREE), Lt = acumulador(THREE), Lq = acumulador(THREE), Lv = acumulador(THREE), Lf = acumulador(THREE);
  const vasos = [];
  const andares = o.andares || geo.niveis.map((_, k) => k);
  for (const k of andares) {
    const y0 = geo.niveis[k];
    const placa = (txt, linhas, x0, x1, y_0, y_1, op, dz = 0.034) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y_1 - y_0), new THREE.MeshStandardMaterial({ map: texDiretorio(THREE, txt, linhas, op), roughness: 0.45 }));
      m.position.set((x0 + x1) / 2, y0 + (y_0 + y_1) / 2, zH0 + dz); m.name = 'placa_hall'; raiz.add(m);
    };
    if (k === 0) {
      S(Lf, -2.17, -1.33, y0 + 1.03, y0 + 2.07, zH0 + 0.015, zH0 + 0.03);
      placa('EDIFÍCIO AURORA', [['9–5', 'Residencial'], ['4–1', 'Escritórios'], ['T', 'Recepção · Correio']], -2.13, -1.37, 1.07, 2.03, { w: 512, h: 660 });
      S(Lt, -1.1, 1.1, y0 + 0.012, y0 + 0.02, 2.05, 2.75);            // tapete de entrada
      // v9: vaso no fundo do hall (era x −1,18: ficava cortado na borda esquerda dos planos do térreo — S01, S40–S43 — sem
      // caber inteiro no quadro sem tapar a porta); longe também da saída da mulher em S43 (z 1,58 até x −3,2)
      vasos.push([-3.7, y0, 1.42, 1.25]);
    } else if (k <= 4) {
      S(Lm, -2.25, -1.1, y0 + 0.09, y0 + 2.6, zH0 + 0.015, zH0 + 0.03);
      for (let i = 0; i < 9; i++) S(Lm, -2.22 + i * 0.125, -2.18 + i * 0.125, y0 + 0.09, y0 + 2.6, zH0 + 0.03, zH0 + 0.045);
      placa(`${k}º ANDAR`, [[`${k}01`, ['Arquitetura', 'Contabilidade', 'Engenharia', 'Clínica'][k - 1]], [`${k}02`, ['Advocacia', 'Design', 'Consultoria', 'Fisioterapia'][k - 1]], [`${k}03`, ['Coworking', 'Seguros', 'Tecnologia', 'Odontologia'][k - 1]]], -2.05, -1.3, 1.15, 1.85, { w: 512, h: 560, fundo: '#f1ede4', cor: '#23272d', destaque: '#8a6446' }, 0.052);
      S(Lc, xHall, cx, y0 + 0.012, y0 + 0.017, zH0 + 0.02, zH1 - 0.02);   // carpete
      vasos.push([-0.95 - 0.0, y0, 1.42, 0.95]);
    } else {
      S(Lv, -2.1, -1.15, y0 + 0.78, y0 + 0.82, zH0 + 0.015, zH0 + 0.38);   // aparador
      for (const x of [-2.06, -1.19]) S(Lv, x - 0.02, x + 0.02, y0 + 0.012, y0 + 0.78, zH0 + 0.03, zH0 + 0.35);
      S(Lq, -1.95, -1.3, y0 + 1.15, y0 + 1.75, zH0 + 0.015, zH0 + 0.04);   // quadro
    }
  }
  const add = (A, mat, nm) => { if (!A.vazio()) { const m = new THREE.Mesh(A.geometria(), mat); m.name = nm; m.castShadow = m.receiveShadow = true; raiz.add(m); } };
  add(Lm, madeira, 'hall_painel_madeira'); add(Lc, carpete, 'hall_carpete'); add(Lt, tapete, 'hall_tapete'); add(Lq, quadro, 'hall_quadro'); add(Lv, madeira, 'hall_aparador'); add(Lf, M.inox, 'hall_moldura');
  // vasos altos (cilindro) com folhagem (icosaedros) — instanciados
  if (vasos.length) {
    const Rr = rng(5521), vs = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.17, 0.13, 1, 20), M.vaso, vasos.length), fl = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), M.folha, vasos.length * 5);
    vasos.forEach(([x, y0, z, h], k) => {
      vs.setMatrixAt(k, new THREE.Matrix4().compose(new THREE.Vector3(x, y0 + 0.012 + 0.25, z), new THREE.Quaternion(), new THREE.Vector3(1, 0.5, 1)));
      for (let j = 0; j < 5; j++) { const r = 0.13 + 0.06 * Rr(); fl.setMatrixAt(k * 5 + j, new THREE.Matrix4().compose(new THREE.Vector3(x + (Rr() - 0.5) * 0.12, y0 + 0.6 + j * (h - 0.6) / 5, z + (Rr() - 0.5) * 0.1), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Rr() * 6), new THREE.Vector3(r, r * 1.1, r))); }
    });
    vs.castShadow = vs.receiveShadow = fl.castShadow = fl.receiveShadow = true; vs.computeBoundingSphere(); fl.computeBoundingSphere(); vs.name = 'hall_vaso'; fl.name = 'hall_planta'; raiz.add(vs, fl);
  }
  congelarTudo(THREE, raiz); prefixar(raiz, 'AMB:');
  return raiz;
}

// ---------------- uso misto do edifício: térreo = recepção/lounge; 1–4 = escritórios (planta livre) ----------------
// Substitui, só nesses andares, a mobília residencial sorteada da V2 (os lotes 'apto_*' do andar ficam ocultos pela cena).
// Faixas úteis (mesmas da V2): frente z [3,02; 4,94], fundo z [−4,94; −1,35], ala esquerda x [−6,94; −4,32].
export function ambientarUsos(THREE, M, geo, o = {}) {
  const raiz = new THREE.Group(); raiz.name = 'usos_andares';
  const cx = o.corteX ?? geo.poco.x[1], xW = -6.94, R = rng(8128);
  const S = THREE.MeshStandardMaterial, mt = {
    tampo: new S({ color: 0xe8e4dc, roughness: 0.45 }), estrutura: new S({ color: 0x3a3e44, metalness: 0.5, roughness: 0.4 }),
    cadeira: new S({ color: 0x2f3b4a, roughness: 0.8 }), monitor: new S({ color: 0x15171a, roughness: 0.35 }), tela: new S({ color: 0x9fb8d0, emissive: 0x6f8fb0, emissiveIntensity: 0.5, roughness: 0.3 }),
    armario: new S({ color: 0xcfc8bb, roughness: 0.6 }), sofa: new S({ color: 0x8a6e58, roughness: 0.9 }), balcao: new S({ color: 0x6b4a35, roughness: 0.5 }),
    pedra: new S({ color: 0xded8cc, roughness: 0.3 }), luz: M.luzFria, vaso: M.vaso, folha: M.folha, vidro: new S({ color: 0x9db2bf, metalness: 0.3, roughness: 0.08, transparent: true, opacity: 0.35, depthWrite: false }),
  };
  const lotes = new Map(); const L = (mat) => { if (!lotes.has(mat)) lotes.set(mat, acumulador(THREE)); return lotes.get(mat); };
  const bx = (mat, x0, x1, y0, y1, z0, z1) => L(mat).caixa(x0, x1, y0, y1, z0, z1, 1.6);
  const plantas = [];
  const mesa = (x, y, z, s) => {        // estação de trabalho 1,40 × 0,70; s = lado da cadeira (±1 em z)
    bx(mt.tampo, x - 0.7, x + 0.7, y + 0.72, y + 0.75, z - 0.35, z + 0.35);
    for (const dx of [-0.66, 0.62]) bx(mt.estrutura, x + dx, x + dx + 0.04, y, y + 0.72, z - 0.32, z + 0.32);
    bx(mt.monitor, x - 0.28, x + 0.28, y + 0.86, y + 1.18, z - s * 0.22 - 0.015, z - s * 0.22 + 0.015); bx(mt.tela, x - 0.26, x + 0.26, y + 0.88, y + 1.16, z - s * 0.22 + s * 0.016, z - s * 0.22 + s * 0.018);
    bx(mt.estrutura, x - 0.02, x + 0.02, y + 0.75, y + 0.86, z - s * 0.22 - 0.02, z - s * 0.22 + 0.02);
    const zc = z + s * 0.62, dx = (R() - 0.5) * 0.2;
    bx(mt.cadeira, x + dx - 0.25, x + dx + 0.25, y + 0.44, y + 0.52, zc - 0.24, zc + 0.24); bx(mt.cadeira, x + dx - 0.24, x + dx + 0.24, y + 0.52, y + 1.02, zc + s * 0.2, zc + s * 0.26);
    bx(mt.estrutura, x + dx - 0.025, x + dx + 0.025, y + 0.05, y + 0.44, zc - 0.025, zc + 0.025); bx(mt.estrutura, x + dx - 0.25, x + dx + 0.25, y + 0.03, y + 0.06, zc - 0.03, zc + 0.03);
  };
  for (const k of [0, 1, 2, 3, 4]) {
    const y0 = geo.niveis[k] + 0.015, yT = geo.niveis[k + 1] - geo.laje;
    for (const [zz0, zz1] of [[3.1, 4.86], [-4.86, -1.45]]) for (let x = xW + 0.9; x < cx - 0.6; x += 2.4) bx(mt.luz, x - 0.6, x + 0.6, yT - 0.02, yT - 0.005, (zz0 + zz1) / 2 - 0.08, (zz0 + zz1) / 2 + 0.08);
    if (k === 0) {   // recepção: balcão (madeira + tampo de pedra), lounge com sofás e mesa de centro, plantas
      bx(mt.balcao, -2.7, -0.9, y0, y0 + 1.05, 3.35, 3.9); bx(mt.pedra, -2.75, -0.85, y0 + 1.05, y0 + 1.1, 3.3, 3.95);
      bx(mt.monitor, -1.9, -1.5, y0 + 1.1, y0 + 1.38, 3.55, 3.57);
      for (const x of [-5.6, -3.4, -1.2]) { bx(mt.sofa, x - 0.9, x + 0.9, y0, y0 + 0.42, -4.8, -4.0); bx(mt.sofa, x - 0.9, x + 0.9, y0 + 0.42, y0 + 0.85, -4.8, -4.6); bx(mt.balcao, x - 0.45, x + 0.45, y0, y0 + 0.38, -3.5, -2.9); }
      plantas.push([-6.5, y0, -2.0, 1.3], [-0.2, y0, 4.5, 1.2], [-6.5, y0, 4.5, 1.1]);
    } else {         // escritório em planta livre: estações na frente (voltadas à fachada) e duas fileiras no fundo
      for (let x = xW + 1.0; x < cx - 0.7; x += 1.55) { mesa(x, y0, 4.45, -1); if (R() < 0.85) mesa(x, y0, -4.4, 1); if (R() < 0.85) mesa(x, y0, -2.35, -1); }
      bx(mt.armario, xW + 0.05, xW + 0.5, y0, y0 + 1.1, -1.6, 2.9);                                 // armários baixos na ala esquerda
      // sala de reunião envidraçada na ala esquerda (variando por andar)
      if (k % 2 === 1) { bx(mt.vidro, -4.5, -4.47, y0, yT, -1.3, 2.95); bx(mt.tampo, -6.2, -5.0, y0 + 0.72, y0 + 0.75, -0.2, 1.6); for (const zz of [-0.1, 0.7, 1.5]) for (const s of [-1, 1]) bx(mt.cadeira, -5.6 + s * 0.85 - 0.2, -5.6 + s * 0.85 + 0.2, y0 + 0.44, y0 + 0.5, zz - 0.2, zz + 0.2); }
      plantas.push([-6.6, y0, -1.0 + (k % 3) * 0.8, 1.0 + R() * 0.3], [cx - 0.35, y0, 3.3, 0.9]);
    }
  }
  for (const [mat, A] of lotes) { const m = new THREE.Mesh(A.geometria(), mat); m.name = 'uso_andar'; m.castShadow = mat !== mt.vidro && mat !== mt.luz; m.receiveShadow = true; raiz.add(m); }
  if (plantas.length) {
    const vs = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.18, 0.14, 1, 16), mt.vaso, plantas.length), fl = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), mt.folha, plantas.length * 4);
    plantas.forEach(([x, y, z, h], k) => { vs.setMatrixAt(k, new THREE.Matrix4().compose(new THREE.Vector3(x, y + 0.22, z), new THREE.Quaternion(), new THREE.Vector3(1, 0.44, 1)));
      for (let j = 0; j < 4; j++) { const r = 0.16 + 0.07 * R(); fl.setMatrixAt(k * 4 + j, new THREE.Matrix4().compose(new THREE.Vector3(x + (R() - 0.5) * 0.15, y + 0.55 + j * (h - 0.55) / 4, z + (R() - 0.5) * 0.15), new THREE.Quaternion(), new THREE.Vector3(r, r * 1.1, r))); } });
    vs.computeBoundingSphere(); fl.computeBoundingSphere(); vs.castShadow = fl.castShadow = vs.receiveShadow = fl.receiveShadow = true; vs.name = 'uso_vaso'; fl.name = 'uso_planta'; raiz.add(vs, fl);
  }
  congelarTudo(THREE, raiz); prefixar(raiz, 'USO:');
  return raiz;
}
