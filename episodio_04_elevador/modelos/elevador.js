// Modelo modular e reutilizável de elevador de tração com casa de máquinas (EP04).
//
// Toda dimensão vem de modelo.json → geometria (resolvida por ciencia/geometria.py a partir de config/geometria.json).
// Nada aqui inventa medida: o que não está na geometria é detalhe de acabamento, declarado no ponto em que aparece.
//
// Convenções: metros; y para cima (0 = piso do térreo); x = largura do poço; z = profundidade (portas em +z).
// Estado do mecanismo = UMA variável: x (posição do piso da cabine, m). Contrapeso, cabos e polias derivam de x.
//
// Uso:
//   const E = criarElevador(THREE, geo, { corteX: 1.0, predio: true });
//   cena.add(E.grupo); E.definir({ x, portas: 0..1, freio: 0..1 });
//   E.ancoras['contrapeso.centro']()  → THREE.Vector3 (para rótulos e câmeras)
//   E.verificar() → medidas para os testes (comprimento do cabo, pontas presas, folgas)
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// ---------- texturas procedurais determinísticas (semente fixa) ----------
function rng(semente) {
  let a = semente >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

function texturaConcreto(THREE, semente, base = [128, 126, 121], tam = 256) {
  const c = document.createElement('canvas'); c.width = c.height = tam;
  const g = c.getContext('2d'), r = rng(semente), img = g.createImageData(tam, tam);
  // ruído em duas escalas (valor) + poros
  const grade = (n) => { const v = []; for (let i = 0; i < (n + 1) * (n + 1); i++) v.push(r()); return v; };
  const g1 = grade(8), g2 = grade(32);
  const amostra = (v, n, x, y) => {
    const fx = x * n, fy = y * n, i = Math.floor(fx), j = Math.floor(fy), u = fx - i, w = fy - j, s = t => t * t * (3 - 2 * t);
    const a = v[j * (n + 1) + i], b = v[j * (n + 1) + i + 1], cc = v[(j + 1) * (n + 1) + i], d = v[(j + 1) * (n + 1) + i + 1];
    return (a + (b - a) * s(u)) + ((cc + (d - cc) * s(u)) - (a + (b - a) * s(u))) * s(w);
  };
  for (let y = 0; y < tam; y++) for (let x = 0; x < tam; x++) {
    const n = 0.6 * amostra(g1, 8, x / tam, y / tam) + 0.4 * amostra(g2, 32, x / tam, y / tam);
    const k = 0.86 + 0.22 * n, o = (y * tam + x) * 4;
    img.data[o] = base[0] * k; img.data[o + 1] = base[1] * k; img.data[o + 2] = base[2] * k; img.data[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(40,40,40,${0.10 + 0.15 * r()})`; g.beginPath(); g.arc(r() * tam, r() * tam, 0.6 + 1.2 * r(), 0, 6.283); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// aço escovado: riscos finos ao longo de u
function texturaEscovado(THREE, semente) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 64;
  const g = c.getContext('2d'), r = rng(semente);
  g.fillStyle = '#c4c7cb'; g.fillRect(0, 0, 512, 64);
  for (let i = 0; i < 900; i++) { const y = r() * 64, l = 40 + r() * 300, x = r() * 512, v = 175 + r() * 70 | 0;
    g.strokeStyle = `rgba(${v},${v + 2},${v + 5},0.35)`; g.lineWidth = 0.5 + r() * 0.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// cabo de aço: pernas helicoidais (listras diagonais) — período = passo da cocha
function texturaCabo(THREE) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  g.fillStyle = '#9a9da0'; g.fillRect(0, 0, 64, 64);
  for (let k = -2; k < 8; k++) {
    const gr = g.createLinearGradient(k * 11, 0, k * 11 + 11, 0);
    gr.addColorStop(0, '#8a8d90'); gr.addColorStop(0.45, '#c3c6c9'); gr.addColorStop(1, '#8a8d90');
    g.fillStyle = gr; g.beginPath(); g.moveTo(k * 11, 0); g.lineTo(k * 11 + 9, 0); g.lineTo(k * 11 + 9 + 30, 64); g.lineTo(k * 11 + 30, 64); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

export function materiais(THREE) {
  const conc = texturaConcreto(THREE, 41), concCorte = texturaConcreto(THREE, 7, [214, 205, 188]);
  const esc = texturaEscovado(THREE, 3);
  const M = {
    concreto: new THREE.MeshStandardMaterial({ map: conc, color: 0xffffff, roughness: 0.92, metalness: 0 }),
    corte: new THREE.MeshStandardMaterial({ map: concCorte, color: 0xffffff, roughness: 0.95, metalness: 0 }),
    laje: new THREE.MeshStandardMaterial({ map: conc, color: 0xe4e2dc, roughness: 0.9 }),
    piso: new THREE.MeshStandardMaterial({ color: 0x8c8780, roughness: 0.55 }),
    trilho: new THREE.MeshStandardMaterial({ color: 0xa3a7ab, roughness: 0.32, metalness: 1 }),
    suporte: new THREE.MeshStandardMaterial({ color: 0x6a7077, roughness: 0.5, metalness: 0.7 }),
    pintado: new THREE.MeshStandardMaterial({ color: 0x59616b, roughness: 0.48, metalness: 0.55 }),
    amarelo: new THREE.MeshStandardMaterial({ color: 0xc9a227, roughness: 0.5, metalness: 0.3 }),     // pontos de segurança (padrão de máquinas)
    ferro: new THREE.MeshStandardMaterial({ color: 0x7b7f84, roughness: 0.62, metalness: 0.65 }),
    inox: new THREE.MeshStandardMaterial({ map: esc, color: 0xffffff, roughness: 0.28, metalness: 1 }),
    inoxInterno: new THREE.MeshStandardMaterial({ map: esc, color: 0xe8e8e8, roughness: 0.34, metalness: 1 }),
    espelho: new THREE.MeshStandardMaterial({ color: 0xdfe3e6, roughness: 0.06, metalness: 1 }),
    granito: new THREE.MeshStandardMaterial({ color: 0x2b2b2d, roughness: 0.35, metalness: 0.05 }),
    luz: new THREE.MeshStandardMaterial({ color: 0xfff6e8, emissive: 0xfff1dc, emissiveIntensity: 1.6, roughness: 0.4 }),
    botao: new THREE.MeshStandardMaterial({ color: 0xd8dadc, roughness: 0.25, metalness: 1 }),
    botaoLuz: new THREE.MeshStandardMaterial({ color: 0x9fd2ff, emissive: 0x6fb6ff, emissiveIntensity: 1.2 }),
    motor: new THREE.MeshStandardMaterial({ color: 0x3b4450, roughness: 0.42, metalness: 0.55 }),
    polia: new THREE.MeshStandardMaterial({ color: 0x6d7176, roughness: 0.45, metalness: 0.9 }),
    canal: new THREE.MeshStandardMaterial({ color: 0xaeb2b6, roughness: 0.25, metalness: 1 }),
    borracha: new THREE.MeshStandardMaterial({ color: 0x1b1c1e, roughness: 0.9 }),
    painel: new THREE.MeshStandardMaterial({ color: 0xbfc3c7, roughness: 0.5, metalness: 0.4 }),
    luminaria: new THREE.MeshStandardMaterial({ color: 0xf2f0ea, emissive: 0xfff0d8, emissiveIntensity: 1.0 }),
    chapa: new THREE.MeshStandardMaterial({ color: 0xa4a9ae, roughness: 0.5, metalness: 0.65 }),          // chapa galvanizada (lado externo da cabine)
    vidro: new THREE.MeshStandardMaterial({ color: 0x1d2a3a, roughness: 0.06, metalness: 0.9 }),          // vidro de fachada visto de fora (opaco: sem problemas de ordem de transparência)
    caixilho: new THREE.MeshStandardMaterial({ color: 0x2b2f35, roughness: 0.4, metalness: 0.8 }),
    luzAndar: new THREE.MeshStandardMaterial({ color: 0xfff3e0, emissive: 0xffe6c4, emissiveIntensity: 0.9 }),
    cabo: null,
  };
  M._texCabo = texturaCabo(THREE);
  M.cabo = new THREE.MeshStandardMaterial({ map: M._texCabo, color: 0xffffff, roughness: 0.38, metalness: 1 });
  return M;
}

// caixa com a face +x marcada como CORTE quando encosta no plano de corte
// UV em escala de mundo (1 repetição da textura a cada TILE metros): sem textura esticada em paredes de 30 m
const TILE = 1.6;
function uvMundo(g, w, h, d) {
  const uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];   // +x −x +y −y +z −z
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / TILE, uv.getY(i) * dims[f][1] / TILE); }
  uv.needsUpdate = true; return g;
}

function caixa(THREE, M, x0, x1, y0, y1, z0, z1, mat, corteX = null, nome = '') {
  const g = uvMundo(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), x1 - x0, y1 - y0, z1 - z0);
  const noCorte = corteX !== null && Math.abs(x1 - corteX) < 1e-6;
  let mm = Array.isArray(mat) ? mat.slice() : (noCorte ? [mat, mat, mat, mat, mat, mat] : mat);
  if (noCorte) mm[0] = M.corte;
  const m = new THREE.Mesh(g, mm);
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  m.name = nome; m.castShadow = true; m.receiveShadow = true;
  return m;
}

// painel retangular com furos retangulares (decomposição em células)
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

// ---------- guias (perfil T) ----------
function guiaT(THREE, M, alturaY, base, alma, esp, lado, eixo = 'x', nome = 'guia') {
  // lado: +1 → a alma aponta para +eixo; a base fica do lado oposto
  const g = new THREE.Group();
  const h = alturaY[1] - alturaY[0], yc = (alturaY[0] + alturaY[1]) / 2;
  const espBase = 0.0105;
  const almaM = new THREE.Mesh(new THREE.BoxGeometry(eixo === 'x' ? alma : esp, h, eixo === 'x' ? esp : alma), M.trilho);
  const baseM = new THREE.Mesh(new THREE.BoxGeometry(eixo === 'x' ? espBase : base, h, eixo === 'x' ? base : espBase), M.trilho);
  if (eixo === 'x') { almaM.position.set(lado * alma / 2, yc, 0); baseM.position.set(-lado * espBase / 2, yc, 0); }
  else { almaM.position.set(0, yc, lado * alma / 2); baseM.position.set(0, yc, -lado * espBase / 2); }
  almaM.name = nome + '_alma'; baseM.name = nome + '_base';
  almaM.castShadow = baseM.castShadow = true; almaM.receiveShadow = baseM.receiveShadow = true;
  g.add(almaM, baseM); return g;
}

// ---------- corrediça (sapata de guia): corpo até 8 mm da ponta da alma + duas mandíbulas, uma de cada lado ----------
function sapataGuia(THREE, M, pai, s, xBase, xTip, espAlma, y, zc) {
  const a = s > 0 ? [xBase, xTip - 0.008] : [-(xTip - 0.008), -xBase];
  pai.add(caixa(THREE, M, a[0], a[1], y - 0.06, y + 0.06, zc - 0.05, zc + 0.05, M.ferro, null, 'corredica'));
  const j = s > 0 ? [xTip - 0.008, xTip + 0.03] : [-(xTip + 0.03), -(xTip - 0.008)];
  for (const lz of [-1, 1]) {
    const z0 = lz > 0 ? espAlma / 2 + 0.002 : -espAlma / 2 - 0.022, z1 = lz > 0 ? espAlma / 2 + 0.022 : -espAlma / 2 - 0.002;
    pai.add(caixa(THREE, M, j[0], j[1], y - 0.05, y + 0.05, zc + z0, zc + z1, M.borracha, null, 'mandibula'));
  }
}

// ---------- polia com canais (perfil de revolução em torno de x) ----------
function polia(THREE, M, raio, largura, canais, passo, nome) {
  const pts = [], rc = 0.0058, prof = 0.0042;     // canal com rebaixo para cabo de 10 mm (acabamento)
  const x0 = -largura / 2;
  pts.push(new THREE.Vector2(raio * 0.25, x0));
  pts.push(new THREE.Vector2(raio + 0.008, x0));
  const centros = Array.from({ length: canais }, (_, k) => (k - (canais - 1) / 2) * passo);
  for (const c of centros) {
    for (let i = 0; i <= 10; i++) { const a = Math.PI * (i / 10); pts.push(new THREE.Vector2(raio + 0.008 - prof - rc * Math.sin(a) + 0.0, c - rc * Math.cos(a))); }
  }
  pts.push(new THREE.Vector2(raio + 0.008, -x0));
  pts.push(new THREE.Vector2(raio * 0.25, -x0));
  const geo = new THREE.LatheGeometry(pts, 96);
  geo.rotateZ(-Math.PI / 2);                     // eixo de revolução y → x
  const grp = new THREE.Group(); grp.name = nome;
  const aro = new THREE.Mesh(geo, M.canal); aro.name = nome + '_aro'; aro.castShadow = aro.receiveShadow = true; grp.add(aro);
  // alma com furos de alívio (faces laterais) + cubo
  const alma = new THREE.Mesh(new THREE.CylinderGeometry(raio * 0.8, raio * 0.8, largura * 0.55, 64), M.polia);
  alma.rotation.z = Math.PI / 2; alma.name = nome + '_disco'; grp.add(alma);
  for (let k = 0; k < 6; k++) {
    const a = k * Math.PI / 3, f = new THREE.Mesh(new THREE.CylinderGeometry(raio * 0.13, raio * 0.13, largura * 0.56, 24), M.ferro);
    f.rotation.z = Math.PI / 2; f.position.set(0, Math.sin(a) * raio * 0.5, Math.cos(a) * raio * 0.5); f.name = nome + '_furo'; grp.add(f);
  }
  const cubo = new THREE.Mesh(new THREE.CylinderGeometry(raio * 0.22, raio * 0.22, largura * 1.1, 32), M.ferro);
  cubo.rotation.z = Math.PI / 2; cubo.name = nome + '_cubo'; grp.add(cubo);
  // marca de referência (deixa a rotação legível)
  const marca = new THREE.Mesh(new THREE.BoxGeometry(largura * 0.57, raio * 0.05, raio * 0.3), M.amarelo);
  marca.position.set(0, raio * 0.55, 0); marca.name = 'marca_' + nome; grp.add(marca);
  return grp;
}

// ---------- cabine (com arcada, corrediças, portas e interior) ----------
function criarCabine(THREE, M, geo) {
  const C = geo.cabine, I = C.interno, P = C.porta;
  const zc = C.centro_z, w = I.largura / 2 + C.parede, d = I.profundidade / 2 + C.parede;
  const raiz = new THREE.Group(); raiz.name = 'cabine';
  const corpo = new THREE.Group(); raiz.add(corpo);
  const add = (m, pai = corpo) => { pai.add(m); return m; };
  const bx = (x0, x1, y0, y1, z0, z1, mat, nome) => add(caixa(THREE, M, x0, x1, y0, y1, zc + z0, zc + z1, mat, null, nome));
  // plataforma e piso
  bx(-w, w, -C.piso, -0.02, -d, d, M.pintado, 'plataforma');
  bx(-I.largura / 2, I.largura / 2, -0.02, 0, -I.profundidade / 2, I.profundidade / 2, M.granito, 'piso_cabine');
  // paredes laterais e fundo (painéis com juntas: 3 painéis por parede)
  const hP = I.altura;
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const z0 = -I.profundidade / 2 + k * I.profundidade / 3 + 0.002, z1 = -I.profundidade / 2 + (k + 1) * I.profundidade / 3 - 0.002;
      const mats = Array(6).fill(M.chapa); mats[s < 0 ? 0 : 1] = M.inoxInterno;            // +x / −x: a face que olha para dentro
      bx(s < 0 ? -w : I.largura / 2, s < 0 ? -I.largura / 2 : w, 0, hP, z0, z1, mats, 'parede_lateral');
    }
    bx(s < 0 ? -w : I.largura / 2, s < 0 ? -I.largura / 2 : w, 0, hP, -d, -I.profundidade / 2 - 0.0, M.chapa, 'quina');
  }
  { const mats = Array(6).fill(M.chapa); mats[4] = M.inoxInterno; bx(-I.largura / 2, I.largura / 2, 0, hP, -d, -I.profundidade / 2, mats, 'parede_fundo'); }
  // espelho no fundo (metade superior), afastado 4 mm da parede
  bx(-I.largura / 2 + 0.06, I.largura / 2 - 0.06, 0.95, hP - 0.12, -I.profundidade / 2 + 0.004, -I.profundidade / 2 + 0.010, M.espelho, 'espelho');
  // frente: painéis ao lado do vão + bandeira
  const vao = P.vao / 2;
  bx(-w, -vao, 0, hP, I.profundidade / 2, d, M.inox, 'frente_esq');
  bx(vao, w, 0, hP, I.profundidade / 2, d, M.inox, 'frente_dir');
  bx(-vao, vao, P.altura, hP, I.profundidade / 2, d, M.inox, 'bandeira');
  // teto e luminária
  bx(-w, w, hP, hP + C.teto, -d, d, M.pintado, 'teto');
  bx(-I.largura / 2 + 0.12, I.largura / 2 - 0.12, hP - 0.012, hP - 0.002, -I.profundidade / 2 + 0.12, I.profundidade / 2 - 0.12, M.luz, 'luminaria_cabine');
  // corrimão (3 lados), afastado 45 mm das paredes
  const tubo = (a, b) => {
    const v = new THREE.Vector3().subVectors(b, a), m = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, v.length(), 16), M.inox);
    m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); add(m); return m;
  };
  const yc = 0.90, o = 0.045;
  tubo(new THREE.Vector3(-I.largura / 2 + o + 0.06, yc, zc - I.profundidade / 2 + o), new THREE.Vector3(I.largura / 2 - o - 0.06, yc, zc - I.profundidade / 2 + o));
  for (const s of [-1, 1]) tubo(new THREE.Vector3(s * (I.largura / 2 - o), yc, zc - I.profundidade / 2 + o + 0.06), new THREE.Vector3(s * (I.largura / 2 - o), yc, zc + I.profundidade / 2 - 0.2));
  // botoeira (COP) no painel frontal direito, face interna
  const cop = bx(vao + 0.06, vao + 0.26, 0.85, 1.55, I.profundidade / 2 - 0.008, I.profundidade / 2, M.inox, 'botoeira');
  for (let k = 0; k < 10; k++) {
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.006, 20), k === 9 ? M.botaoLuz : M.botao);
    b.rotation.x = Math.PI / 2; b.position.set(vao + 0.12 + (k % 2) * 0.08, 0.95 + Math.floor(k / 2) * 0.1, zc + I.profundidade / 2 - 0.011); add(b);
  }
  const visor = bx(vao + 0.09, vao + 0.23, 1.47, 1.53, I.profundidade / 2 - 0.011, I.profundidade / 2 - 0.008, M.botaoLuz, 'visor');
  // portas da cabine (2 folhas, abertura central), correm por fora da frente
  const portas = [];
  for (const s of [-1, 1]) {
    const f = add(caixa(THREE, M, 0, vao + 0.02, 0, P.altura, 0, P.espessura, M.inox, null, 'porta_cabine'));
    f.userData.s = s; portas.push(f);
  }
  const zPorta = zc + d + 0.004;
  const soleira = bx(-vao - 0.05, vao + 0.05, -0.02, 0.0, d, d + 0.045, M.trilho, 'soleira_cabine');
  // arcada (estrutura): montantes, travessa superior, travessa inferior
  const xm = w + 0.04, topo = C.arcada_altura;          // montante: x ∈ [w+0.01, w+0.07]
  const xTip = w + geo.guias.cabine.folga_lateral, eA = geo.guias.cabine.espessura_alma;
  const arc = new THREE.Group(); arc.name = 'arcada'; raiz.add(arc);
  for (const s of [-1, 1]) {
    arc.add(caixa(THREE, M, s > 0 ? xm - 0.03 : -xm - 0.03, s > 0 ? xm + 0.03 : -xm + 0.03, -C.piso - 0.02, topo - 0.12, zc - 0.07, zc + 0.07, M.pintado, null, 'montante'));
    for (const yy of [topo - 0.32, -C.piso - 0.10]) sapataGuia(THREE, M, arc, s, xm + 0.03, xTip, eA, yy, zc);
  }
  arc.add(caixa(THREE, M, -xm - 0.03, xm + 0.03, topo - 0.12, topo, zc - 0.08, zc + 0.08, M.pintado, null, 'travessa_superior'));
  arc.add(caixa(THREE, M, -xm - 0.03, xm + 0.03, -C.piso - 0.18, -C.piso - 0.02, zc - 0.08, zc + 0.08, M.pintado, null, 'travessa_inferior'));
  // terminais dos cabos (luva + mola) sobre a travessa superior
  const n = geo.cabos.quantidade, passo = geo.cabos.passo_canal;
  for (let k = 0; k < n; k++) {
    const x = (k - (n - 1) / 2) * passo;
    const mola = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.09, 12), M.amarelo); mola.position.set(x, topo + 0.045, zc); arc.add(mola);
    const luva = new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.006, 0.12, 12), M.trilho); luva.position.set(x, topo + 0.15, zc); arc.add(luva);
  }
  // caixa de inspeção no teto
  raiz.add(caixa(THREE, M, -w + 0.1, -w + 0.4, hP + C.teto, hP + C.teto + 0.12, zc - 0.5, zc - 0.3, M.amarelo, null, 'inspecao'));
  // luz interna: só a luminária emissiva. Uma luz pontual sem sombra atravessaria as paredes e iluminaria o poço;
  // planos de interior acrescentam a própria luz com sombra.

  return {
    grupo: raiz, alturaTopoArcada: topo + 0.21,
    caixaPlanta: { x: [-xTip - 0.04, xTip + 0.04], z: [zc - d, zc + d + 0.045] },
    definirPortas(f) {   // f = 0 fechada, 1 aberta
      for (const p of portas) { const s = p.userData.s, aberto = f * (vao - 0.005);
        p.position.set(s * ((vao + 0.02) / 2 + 0.0005 + aberto), P.altura / 2, zPorta + P.espessura / 2); }
    },
  };
}

// ---------- contrapeso (armação + chapas de ferro fundido) ----------
function criarContrapeso(THREE, M, geo) {
  const K = geo.contrapeso, ch = K.chapa;
  const raiz = new THREE.Group(); raiz.name = 'contrapeso';
  const zc = K.centro_z, hx = K.largura_x / 2, ez = K.espessura_z / 2;
  const h = K.altura;                    // altura total, do topo (alça) para baixo
  const topoChapas = -0.30, baseChapas = topoChapas - K.chapas * ch.espessura;
  // montantes (perfil U)
  for (const s of [-1, 1]) {
    raiz.add(caixa(THREE, M, s * hx - (s > 0 ? 0.05 : 0), s * hx + (s < 0 ? 0.05 : 0), -h, -0.12, zc - ez, zc + ez, M.pintado, null, 'montante_cp'));
    for (const yy of [-0.22, -h + 0.08]) sapataGuia(THREE, M, raiz, s, hx + (s > 0 ? 0 : 0), hx + geo.guias.contrapeso.folga_lateral, geo.guias.contrapeso.espessura_alma, yy, zc);
  }
  raiz.add(caixa(THREE, M, -hx + 0.05, hx - 0.05, -0.30, -0.12, zc - ez, zc + ez, M.pintado, null, 'travessa_cp_sup'));
  raiz.add(caixa(THREE, M, -hx + 0.05, hx - 0.05, -h, baseChapas, zc - ez, zc + ez, M.pintado, null, 'travessa_cp_inf'));
  // chapas com 1,5 mm de folga entre si (nada coplanar)
  const chapas = new THREE.InstancedMesh(new RoundedBoxGeometry(ch.x, ch.espessura - 0.0015, ch.z, 2, 0.004), M.ferro, K.chapas);
  const mtx = new THREE.Matrix4();
  for (let k = 0; k < K.chapas; k++) { mtx.makeTranslation(0, topoChapas - (k + 0.5) * ch.espessura, zc); chapas.setMatrixAt(k, mtx); }
  chapas.castShadow = chapas.receiveShadow = true; chapas.name = 'chapas'; raiz.add(chapas);
  // barra de travamento das chapas
  raiz.add(caixa(THREE, M, -0.015, 0.015, baseChapas, topoChapas, zc + ch.z / 2 + 0.001, zc + ch.z / 2 + 0.012, M.trilho, null, 'trava_chapas'));
  // terminais dos cabos
  const n = geo.cabos.quantidade, passo = geo.cabos.passo_canal;
  for (let k = 0; k < n; k++) {
    const x = (k - (n - 1) / 2) * passo;
    const mola = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.08, 12), M.amarelo); mola.position.set(x, -0.08, zc); raiz.add(mola);
  }
  return { grupo: raiz, chapas, altura: h, caixaPlanta: { x: [-hx - 0.04, hx + 0.04], z: [zc - ez, zc + ez] } };
}

// ---------- máquina de tração sem engrenagem + freio + base ----------
function criarMaquina(THREE, M, geo) {
  const PM = geo.polia_motriz, [_, yc, zc] = PM.centro, piso = geo.piso_casa_maquinas;
  const raiz = new THREE.Group(); raiz.name = 'maquina';
  const giro = new THREE.Group(); giro.position.set(0, yc, zc); raiz.add(giro);
  giro.add(polia(THREE, M, PM.raio, PM.largura, geo.cabos.quantidade, geo.cabos.passo_canal, 'polia_motriz'));
  // motor síncrono de ímãs permanentes (carcaça) no lado −x
  const carc = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.36, 64), M.motor); carc.rotation.z = Math.PI / 2;
  carc.position.set(-0.42, yc, zc); carc.castShadow = carc.receiveShadow = true; carc.name = 'motor'; raiz.add(carc);
  for (let k = 0; k < 14; k++) {      // aletas de arrefecimento
    const a = new THREE.Mesh(new THREE.TorusGeometry(0.345, 0.008, 6, 64), M.motor); a.rotation.y = Math.PI / 2;
    a.position.set(-0.58 + k * 0.024, yc, zc); raiz.add(a);
  }
  const tampa = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.34, 0.05, 64), M.motor); tampa.rotation.z = Math.PI / 2; tampa.position.set(-0.625, yc, zc); raiz.add(tampa);
  const caixaLig = caixa(THREE, M, -0.52, -0.32, yc + 0.335, yc + 0.44, zc - 0.10, zc + 0.10, M.motor, null, 'caixa_ligacao'); raiz.add(caixaLig);
  // freio de tambor no lado +x: tambor gira com a polia; sapatas e eletroímã ficam
  const tambor = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.09, 64), M.trilho); tambor.name = 'tambor_freio'; tambor.rotation.z = Math.PI / 2; tambor.position.set(-0.135, 0, 0); giro.add(tambor);
  const freio = new THREE.Group(); freio.name = 'freio'; raiz.add(freio);
  const sapatas = [];
  for (const s of [-1, 1]) {
    const braco = new THREE.Group(); braco.position.set(-0.135, yc - 0.30, zc + s * 0.25); freio.add(braco);
    braco.add(caixa(THREE, M, -0.03, 0.03, 0, 0.52, -0.02, 0.02, M.amarelo, null, 'braco_freio'));
    const sap = caixa(THREE, M, -0.04, 0.04, 0.18, 0.42, s > 0 ? -0.05 : 0.02, s > 0 ? -0.02 : 0.05, M.borracha, null, 'sapata'); braco.add(sap);
    braco.userData.s = s; sapatas.push(braco);
  }
  freio.add(caixa(THREE, M, -0.20, -0.07, yc + 0.24, yc + 0.36, zc - 0.29, zc + 0.29, M.motor, null, 'eletroima'));
  // mancal externo (estreito, abaixo do eixo: a face da polia fica à vista) e base
  raiz.add(caixa(THREE, M, 0.11, 0.17, piso + 0.20, yc - 0.03, zc - 0.07, zc + 0.07, M.pintado, null, 'mancal'));
  const eixo = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.41, 24), M.trilho); eixo.name = 'eixo_motriz'; eixo.rotation.z = Math.PI / 2; eixo.position.set(-0.025, yc, zc); raiz.add(eixo);
  // base em dois blocos que NÃO cruzam o plano dos cabos (x ∈ ±0,04): perfis do lado do motor e chapa sob o mancal
  for (const s of [-1, 1]) raiz.add(caixa(THREE, M, -0.72, -0.07, piso + 0.04, piso + 0.20, zc + s * 0.30 - 0.06, zc + s * 0.30 + 0.06, M.pintado, null, 'base_perfil'));
  raiz.add(caixa(THREE, M, 0.07, 0.22, piso + 0.04, piso + 0.20, zc - 0.12, zc + 0.12, M.pintado, null, 'base_mancal'));
  raiz.add(caixa(THREE, M, -0.60, -0.24, piso + 0.20, yc - 0.342, zc - 0.22, zc + 0.22, M.pintado, null, 'pedestal_motor'));
  for (const s of [-1, 1]) {
    for (const xx of [-0.65, -0.14]) raiz.add(caixa(THREE, M, xx - 0.05, xx + 0.05, piso, piso + 0.04, zc + s * 0.30 - 0.05, zc + s * 0.30 + 0.05, M.borracha, null, 'amortecedor_base'));
    raiz.add(caixa(THREE, M, 0.10, 0.19, piso, piso + 0.04, zc + s * 0.07 - 0.04, zc + s * 0.07 + 0.04, M.borracha, null, 'amortecedor_base'));
  }
  // quadro de comando (com inversor regenerativo) e eletrocalha até o motor
  raiz.add(caixa(THREE, M, -1.75, -1.15, piso, piso + 1.9, zc - 0.65, zc - 0.25, M.painel, null, 'quadro_comando'));
  raiz.add(caixa(THREE, M, -1.74, -1.16, piso + 1.2, piso + 1.85, zc - 0.25, zc - 0.244, M.suporte, null, 'porta_quadro'));
  raiz.add(caixa(THREE, M, -1.45, -0.30, piso + 2.05, piso + 2.11, zc - 0.50, zc - 0.36, M.suporte, null, 'eletrocalha'));
  raiz.add(caixa(THREE, M, -0.36, -0.30, yc + 0.44, piso + 2.05, zc - 0.50, zc - 0.36, M.suporte, null, 'eletrocalha_desce'));
  return {
    grupo: raiz, giro,
    definirFreio(aberto) { for (const b of sapatas) b.rotation.x = b.userData.s * aberto * 0.035; },
  };
}

// ---------- cabos: trechos verticais (variam com x), arcos e tangente (fixos), textura acompanha o cabo ----------
function criarCabos(THREE, M, geo) {
  const raiz = new THREE.Group(); raiz.name = 'cabos';
  const n = geo.cabos.quantidade, passo = geo.cabos.passo_canal, r = geo.cabos.diametro / 2;
  const PM = geo.polia_motriz, PD = geo.polia_desvio, T = geo.tangente;
  const cm = new THREE.Vector2(PM.centro[2], PM.centro[1]), cd = new THREE.Vector2(PD.centro[2], PD.centro[1]);
  const LAY = 0.065;                        // passo de cocha do cabo (acabamento visual)
  const trechos = [];
  const mat = () => { const m = M.cabo.clone(); m.map = M._texCabo.clone(); m.map.needsUpdate = true; return m; };
  // tubo ao longo de pontos (z, y) no plano x
  const tubo = (pts2, x) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts2.map(p => new THREE.Vector3(x, p.y, p.x))), Math.max(8, pts2.length * 2), r, 10, false);
  const arco = (c, raio, a0, a1, k = 48) => Array.from({ length: k + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / k; return new THREE.Vector2(c.x + raio * Math.cos(a), c.y + raio * Math.sin(a)); });
  const beta = Math.atan2(T.normal[1], T.normal[0]);
  const Larco1 = PM.raio * geo.abracamento_motriz_rad, Larco2 = PD.raio * geo.abracamento_desvio_rad, Lt = T.comprimento;
  for (let k = 0; k < n; k++) {
    const x = (k - (n - 1) / 2) * passo;
    // verticais: cilindro unitário (altura 1) escalado em y
    const vert = (nome) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 10, 1, true), mat()); m.name = nome; m.castShadow = true; raiz.add(m); return m; };
    const vc = vert('cabo_lado_cabine'), vp = vert('cabo_lado_contrapeso');
    // fixos: arco na motriz, tangente, arco na polia de desvio (raio + r: o cabo apoia no fundo do canal)
    const pa = arco(cm, PM.raio + r - 0.002, 0, beta), pb = arco(cd, PD.raio + r - 0.002, beta, Math.PI);
    const ma = new THREE.Mesh(tubo(pa, x), mat()), mt = new THREE.Mesh(tubo([pa[pa.length - 1], pb[0]], x), mat()), mb = new THREE.Mesh(tubo(pb, x), mat());
    for (const m of [ma, mt, mb]) { m.castShadow = true; m.name = 'cabo_fixo'; raiz.add(m); }
    trechos.push({ x, vc, vp, ma, mt, mb });
  }
  const yTopoCab = PM.centro[1], yTopoCp = PD.centro[1];
  const zCab = PM.centro[2] + PM.raio + r - 0.002, zCp = PD.centro[2] - PD.raio - r + 0.002;
  // UV: TubeGeometry: u ao longo (0..1) em .x ; CylinderGeometry: v ao longo em .y → ajustar repeat/offset por trecho
  const ajustar = (m, s0, L, eixoU) => { const t = m.material.map; if (eixoU) { t.repeat.set(L / LAY, 1); t.offset.set(s0 / LAY % 1, 0); } else { t.repeat.set(1, L / LAY); t.offset.set(0, s0 / LAY % 1); } };
  return {
    grupo: raiz,
    atualizar(yAlcaCab, yAlcaCp) {
      const Lc = yTopoCab - yAlcaCab, Lp = yTopoCp - yAlcaCp;
      for (const t of trechos) {
        t.vc.scale.set(1, Lc, 1); t.vc.position.set(t.x, (yTopoCab + yAlcaCab) / 2, zCab);
        t.vp.scale.set(1, Lp, 1); t.vp.position.set(t.x, (yTopoCp + yAlcaCp) / 2, zCp);
        // coordenada do cabo s medida a partir da alça da cabine (o padrão das pernas "anda" com o cabo)
        ajustar(t.vc, 0, Lc, false);
        ajustar(t.ma, Lc, Larco1, true); ajustar(t.mt, Lc + Larco1, Lt, true); ajustar(t.mb, Lc + Larco1 + Lt, Larco2, true);
        ajustar(t.vp, Lc + Larco1 + Lt + Larco2, Lp, false);
      }
      return Lc + Larco1 + Lt + Larco2 + Lp;
    },
    pontas: { zCab, zCp, yTopoCab, yTopoCp },
  };
}

// ---------- poço, prédio em corte, casa de máquinas, portas de pavimento ----------
function criarPredio(THREE, M, geo, o) {
  const raiz = new THREE.Group(); raiz.name = 'predio';
  const P = geo.poco, e = P.parede, cx = o.corteX;
  const yb = geo.fundo_poco - 0.3, yt = geo.teto_poco;
  const W = (x0, x1, y0, y1, z0, z1, mat = M.concreto, nome = 'parede') => raiz.add(caixa(THREE, M, x0, Math.min(x1, cx), y0, y1, z0, z1, mat, cx, nome));
  // fundo do poço
  const yf = geo.fundo_poco;
  W(P.x[0] - e, cx, yb, yf, P.z[0] - e, P.z[1] + e, M.concreto, 'fundo_poco');
  // parede lateral −x e parede do fundo (contínuas); a lateral +x é removida pelo corte
  W(P.x[0] - e, P.x[0], yf, yt, P.z[0] - e, P.z[1] + e, M.concreto, 'parede_lateral');
  W(P.x[0], cx, yf, yt, P.z[0] - e, P.z[0], M.concreto, 'parede_fundo');
  if (cx > P.x[1] + e - 1e-6) W(P.x[1], P.x[1] + e, yf, yt, P.z[0] - e, P.z[1] + e, M.concreto, 'parede_lateral_x');
  // parede frontal com vãos de porta em cada pavimento
  const vao = geo.cabine.porta.vao / 2, hp = geo.cabine.porta.altura;
  const niveis = geo.niveis;
  for (let k = 0; k < niveis.length; k++) {
    const y0 = niveis[k], y1 = k + 1 < niveis.length ? niveis[k + 1] : yt;
    W(P.x[0], -vao - 0.05, k ? y0 : yf, y1, P.z[1], P.z[1] + e, M.concreto, 'parede_frontal');
    W(vao + 0.05, cx, k ? y0 : yf, y1, P.z[1], P.z[1] + e, M.concreto, 'parede_frontal');
    W(-vao - 0.05, vao + 0.05, y0 + hp + 0.08, y1, P.z[1], P.z[1] + e, M.concreto, 'verga');
    if (k === 0) W(-vao - 0.05, vao + 0.05, yf, y0, P.z[1], P.z[1] + e, M.concreto, 'parede_frontal');
  }
  // lajes dos andares (fora do poço), com o corte em x = corteX
  const ext = o.predioExt || { x: [-7.0, cx], z: [-5.0, 5.0] };
  const pegada = { x: [P.x[0] - e, cx + 1], z: [P.z[0] - e, P.z[1] + e] };
  for (let k = 0; k < niveis.length; k++) {
    raiz.add(placaComFuros(THREE, M, ext.x, [niveis[k] - geo.laje, niveis[k]], ext.z, [pegada], M.laje, cx, 'laje_andar'));
    // piso acabado do hall (na frente das portas)
    raiz.add(caixa(THREE, M, -1.6, Math.min(1.6, cx), niveis[k], niveis[k] + 0.012, P.z[1] + e, P.z[1] + e + 1.6, M.piso, cx, 'piso_hall'));
  }
  // pilares (grade de 3,5 m) e fachada nas faces −x, +z e −z; luminárias de teto em cada andar
  if (o.fachada !== false) {
    const xs = [], zs = [];
    for (let xx = ext.x[0] + 0.072; xx < cx - 0.5; xx += 3.5) xs.push(xx);   // 1ª coluna atrás da fachada oeste (2 mm)
    for (let zz = ext.z[0]; zz <= ext.z[1] + 1e-6; zz += 2.5) zs.push(zz);
    for (let k = 0; k < niveis.length; k++) {
      const y0 = niveis[k], y1 = (k + 1 < niveis.length ? niveis[k + 1] : niveis[k] + 3.0) - geo.laje;
      for (const xx of xs) for (const zz of [ext.z[0], ext.z[1]]) raiz.add(caixa(THREE, M, xx, xx + 0.3, y0, y1, zz > 0 ? zz - 0.372 : zz + 0.072, zz > 0 ? zz - 0.072 : zz + 0.372, M.concreto, cx, 'pilar'));   // atrás da fachada-cortina (2 mm do caixilho)
      // fachada +z e −z: peitoril de 0,9 m + vidro + caixilhos verticais a cada 1,75 m
      for (const zz of [ext.z[0], ext.z[1]]) {
        const zf0 = zz > 0 ? zz - 0.06 : zz, zf1 = zz > 0 ? zz : zz + 0.06;
        raiz.add(caixa(THREE, M, ext.x[0], cx, y0, y0 + 0.9, zf0, zf1, M.laje, cx, 'peitoril'));
        raiz.add(caixa(THREE, M, ext.x[0] + 0.003, cx, y0 + 0.903, y1 - 0.003, zf0 + 0.02, zf1 - 0.02, M.vidro, cx, 'vidro'));
        for (let xx = ext.x[0]; xx <= cx - 0.05; xx += 1.75) raiz.add(caixa(THREE, M, xx, Math.min(xx + 0.05, cx), y0 + 0.9, y1, zf0 - 0.01, zf1 + 0.01, M.caixilho, cx, 'caixilho'));
      }
      raiz.add(caixa(THREE, M, ext.x[0], ext.x[0] + 0.06, y0, y0 + 0.9, ext.z[0] + 0.06, ext.z[1] - 0.06, M.laje, null, 'peitoril'));
      raiz.add(caixa(THREE, M, ext.x[0] + 0.02, ext.x[0] + 0.04, y0 + 0.903, y1 - 0.003, ext.z[0] + 0.06, ext.z[1] - 0.06, M.vidro, null, 'vidro'));
      // luminárias lineares de teto (vida nos andares; sem luz real: só emissivo + bloom)
      for (let xx = ext.x[0] + 1.2; xx < cx - 1.5; xx += 2.4) for (const zz of [-3.2, 3.2])
        raiz.add(caixa(THREE, M, xx, xx + 1.2, y1 - 0.025, y1 - 0.001, zz - 0.06, zz + 0.06, M.luzAndar, null, 'luminaria_andar'));
    }
  }

  // cobertura do último andar (o poço continua até a casa de máquinas) e platibanda
  { const yr = niveis[niveis.length - 1] + 3.0;
    raiz.add(placaComFuros(THREE, M, ext.x, [yr - geo.laje, yr], ext.z, [pegada], M.laje, cx, 'cobertura'));
    for (const zz of [ext.z[0], ext.z[1] - 0.15]) raiz.add(caixa(THREE, M, ext.x[0], cx, yr, yr + 1.0, zz, zz + 0.15, M.laje, cx, 'platibanda'));
    raiz.add(caixa(THREE, M, ext.x[0], ext.x[0] + 0.15, yr, yr + 1.0, ext.z[0] + 0.15, ext.z[1] - 0.15, M.laje, null, 'platibanda')); }
  // chão (calçada) em volta do prédio — nada flutua no vazio; o fundo é dado pela névoa da cena
  // terreno com furo exato do poço (o poço continua abaixo do térreo)
  if (o.chao !== false) raiz.add(placaComFuros(THREE, M, [-150, 150], [-3.0, -0.2 - 0.001], [-150, 150], [pegada], M.piso, cx, 'chao'));

  // laje da casa de máquinas com furos para os cabos
  const T = geo.tangente, yL0 = geo.teto_poco, yL1 = geo.piso_casa_maquinas;
  const zDiag = (y) => T.p_motriz[0] + (T.p_desvio[0] - T.p_motriz[0]) * (y - T.p_motriz[1]) / (T.p_desvio[1] - T.p_motriz[1]);
  const zd = [zDiag(yL0), zDiag(yL1)].sort((a, b) => a - b);
  const furos = [{ x: [-0.08, 0.08], z: [geo.cabine.centro_z - 0.05, geo.cabine.centro_z + 0.05] },
                 { x: [-0.08, 0.08], z: [zd[0] - 0.05, zd[1] + 0.05] }];
  raiz.add(placaComFuros(THREE, M, [P.x[0] - e - 1.2, cx], [yL0, yL1], [P.z[0] - e - 0.5, P.z[1] + e], furos, M.laje, cx, 'laje_casa_maquinas'));
  // paredes da casa de máquinas (fundo e lateral −x) e laje de cobertura
  const yc = yL1 + geo.pe_direito_cm;
  W(P.x[0] - e - 1.2 - e, P.x[0] - e - 1.2, yL0, yc, P.z[0] - e - 0.5, P.z[1] + e, M.concreto, 'parede_cm');
  W(P.x[0] - e - 1.2, cx, yL0, yc, P.z[0] - e - 0.5 - e, P.z[0] - e - 0.5, M.concreto, 'parede_cm');
  if (o.cobertura !== false) W(P.x[0] - e - 1.2 - e, cx, yc, yc + 0.2, P.z[0] - e - 0.5 - e, P.z[1] + e, M.laje, 'cobertura_cm');
  // luminárias do poço (uma por pavimento, parede do fundo): iluminação de poço exigida por norma
  for (let k = 0; k < niveis.length; k++) {
    raiz.add(caixa(THREE, M, -0.75, -0.45, niveis[k] + 1.5, niveis[k] + 1.56, P.z[0], P.z[0] + 0.04, M.luminaria, null, 'luminaria_poco'));
  }
  // portas de pavimento (2 folhas, lado do poço) + marco e soleira
  const portasPav = [];
  for (let k = 0; k < niveis.length; k++) {
    const y = niveis[k], zf = P.z[1] - 0.0145;   // folha de 25 mm, 2 mm atrás da face da parede
    const fs = [];
    for (const s of [-1, 1]) { const f = caixa(THREE, M, 0, vao + 0.02, 0, hp, 0, 0.025, M.inox, null, 'porta_pavimento'); f.userData = { s, y, zf }; raiz.add(f); fs.push(f); }
    raiz.add(caixa(THREE, M, -vao - 0.06, vao + 0.06, y - 0.02, y + 0.0, P.z[1] - 0.04, P.z[1], M.trilho, null, 'soleira_pavimento'));
    for (const s of [-1, 1]) raiz.add(caixa(THREE, M, s > 0 ? vao : -vao - 0.05, s > 0 ? vao + 0.05 : -vao, y + 0.012, y + hp, P.z[1] + e, P.z[1] + e + 0.02, M.inox, null, 'marco'));
    raiz.add(caixa(THREE, M, -vao - 0.05, vao + 0.05, y + hp, y + hp + 0.08, P.z[1] + e, P.z[1] + e + 0.02, M.inox, null, 'marco'));
    raiz.add(caixa(THREE, M, vao + 0.16, vao + 0.26, y + 1.05, y + 1.25, P.z[1] + e, P.z[1] + e + 0.012, M.inox, null, 'botoeira_pavimento'));
    portasPav.push(fs);
  }
  // amortecedores no fundo do poço (cabine: 2; contrapeso: 1)
  for (const [xx, zz] of [[-0.3, geo.cabine.centro_z], [0.3, geo.cabine.centro_z], [0, geo.contrapeso.centro_z]]) {
    raiz.add(caixa(THREE, M, xx - 0.08, xx + 0.08, geo.fundo_poco, geo.fundo_poco + 0.05, zz - 0.08, zz + 0.08, M.pintado, null, 'base_amortecedor'));
    const a = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.45, 20), M.amarelo); a.position.set(xx, geo.fundo_poco + 0.275, zz); raiz.add(a);
  }
  return {
    grupo: raiz,
    definirPortasPavimento(xCab, abertura) {      // só a porta do pavimento onde a cabine está nivelada abre (acoplada à da cabine)
      for (const fs of portasPav) for (const f of fs) {
        const { s, y, zf } = f.userData, nivelada = Math.abs(xCab - y) < 0.01;
        const a = nivelada ? abertura * (vao - 0.005) : 0;
        f.position.set(s * ((vao + 0.02) / 2 + 0.0005 + a), y + hp / 2, zf);
      }
    },
  };
}

// ---------- guias e suportes ----------
function criarGuias(THREE, M, geo) {
  const raiz = new THREE.Group(); raiz.name = 'guias';
  const C = geo.cabine, Gc = geo.guias.cabine, Gp = geo.guias.contrapeso, K = geo.contrapeso, P = geo.poco;
  const y = [geo.fundo_poco, geo.teto_poco - 0.05];
  const xg = C.ext_x + Gc.folga_lateral;           // ponta da alma da guia da cabine
  for (const s of [-1, 1]) {
    const g = guiaT(THREE, M, y, Gc.base, Gc.alma, Gc.espessura_alma, -s, 'x', 'guia_cabine'); g.position.set(s * (xg + Gc.alma), 0, C.centro_z); raiz.add(g);
    // suportes a cada 2,5 m até a parede lateral (−x); do lado +x vão até o plano da parede removida
    for (let yy = geo.fundo_poco + 0.6; yy < geo.teto_poco - 0.3; yy += 2.5) {
      const x0 = s * (xg + Gc.alma + 0.0115), x1 = s * P.x[1];
      raiz.add(caixa(THREE, M, Math.min(x0, x1), Math.max(x0, x1), yy, yy + 0.10, C.centro_z - 0.06, C.centro_z + 0.06, M.suporte, null, 'suporte_guia'));
    }
  }
  const xp = K.largura_x / 2 + Gp.folga_lateral;
  for (const s of [-1, 1]) {
    const g = guiaT(THREE, M, y, Gp.base, Gp.alma, Gp.espessura_alma, -s, 'x', 'guia_cp'); g.position.set(s * (xp + Gp.alma), 0, K.centro_z); raiz.add(g);
    for (let yy = geo.fundo_poco + 0.6; yy < geo.teto_poco - 0.3; yy += 2.5)
      raiz.add(caixa(THREE, M, s > 0 ? xp + Gp.alma + 0.0115 : -(xp + Gp.alma + 0.0515), s > 0 ? xp + Gp.alma + 0.0515 : -(xp + Gp.alma + 0.0115), yy, yy + 0.08, P.z[0], K.centro_z + 0.03, M.suporte, null, 'suporte_guia_cp'));
  }
  return { grupo: raiz, xGuiaCab: xg, xGuiaCp: xp };
}

// ---------- montagem ----------
export function criarElevador(THREE, geo, o = {}) {
  o = Object.assign({ corteX: geo.poco.x[1], predio: true, maquina: true }, o);
  const M = o.materiais || materiais(THREE);
  const raiz = new THREE.Group(); raiz.name = 'elevador';
  const predio = o.predio ? criarPredio(THREE, M, geo, o) : null; if (predio) raiz.add(predio.grupo);
  const guias = criarGuias(THREE, M, geo); raiz.add(guias.grupo);
  const cab = criarCabine(THREE, M, geo); raiz.add(cab.grupo);
  const cp = criarContrapeso(THREE, M, geo); raiz.add(cp.grupo);
  cab.grupo.traverse(m => { if (m.isMesh) m.name = 'CAB:' + (m.name || 'peca'); });
  cp.grupo.traverse(m => { if (m.isMesh) m.name = 'CP:' + (m.name || 'peca'); });
  const maq = criarMaquina(THREE, M, geo); raiz.add(maq.grupo);
  const PD = geo.polia_desvio;
  const desvio = new THREE.Group(); desvio.position.set(0, PD.centro[1], PD.centro[2]); raiz.add(desvio);
  desvio.add(polia(THREE, M, PD.raio, PD.largura, geo.cabos.quantidade, geo.cabos.passo_canal, 'polia_desvio'));
  // suporte da polia de desvio (duas chapas penduradas na laje)
  for (const s of [-1, 1]) raiz.add(caixa(THREE, M, s * 0.085 - 0.012, s * 0.085 + 0.012, PD.centro[1] - 0.06, geo.teto_poco, PD.centro[2] - 0.08, PD.centro[2] + 0.08, M.pintado, null, 'suporte_desvio'));
  const cabos = criarCabos(THREE, M, geo); raiz.add(cabos.grupo);

  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const est = { x: 0, portas: 0, freio: 1, L: 0 };
  const yAlcaCab = x => x + geo.cabine.arcada_altura;
  const yAlcaCp = x => geo.y_alca_contrapeso_0 - x;
  const api = {
    grupo: raiz, M, partes: { predio, guias, cab, cp, maq, desvio, cabos },
    estado: est,
    definir({ x = est.x, portas = est.portas, freio = est.freio } = {}) {
      est.x = x; est.portas = portas; est.freio = freio;
      cab.grupo.position.y = x;
      cp.grupo.position.y = yAlcaCp(x);
      const th = -x;                                         // cabo sem escorregar: θ = −s/r (sentido conferido: cabine sobe ⇒ lado +z do cabo sobe)
      maq.giro.rotation.x = th / geo.polia_motriz.raio;
      desvio.rotation.x = th / PD.raio;
      maq.definirFreio(freio);
      cab.definirPortas(portas);
      if (predio) predio.definirPortasPavimento(x, portas);
      est.L = cabos.atualizar(yAlcaCab(x), yAlcaCp(x) + 0.0);
      return api;
    },
    ancoras: {
      'cabine.centro': () => v3(0, est.x + 1.2, geo.cabine.centro_z),
      'cabine.topo': () => v3(0, yAlcaCab(est.x), geo.cabine.centro_z),
      'contrapeso.centro': () => v3(0, yAlcaCp(est.x) - cp.altura / 2, geo.contrapeso.centro_z),
      'contrapeso.topo': () => v3(0, yAlcaCp(est.x), geo.contrapeso.centro_z),
      'polia_motriz': () => v3(0, geo.polia_motriz.centro[1], geo.polia_motriz.centro[2]),
      'polia_desvio': () => v3(0, PD.centro[1], PD.centro[2]),
      'motor': () => v3(-0.42, geo.polia_motriz.centro[1] + 0.35, geo.polia_motriz.centro[2]),
      'freio': () => v3(-0.135, geo.polia_motriz.centro[1] + 0.3, geo.polia_motriz.centro[2]),
      'cabos.meio_cabine': () => v3(0, (yAlcaCab(est.x) + geo.polia_motriz.centro[1]) / 2, geo.cabine.centro_z),
      'cabos.meio_contrapeso': () => v3(0, (yAlcaCp(est.x) + PD.centro[1]) / 2, geo.contrapeso.centro_z),
    },
    // medidas para os testes automáticos (não desenha nada)
    verificar() {
      const p = cabos.pontas;
      return {
        x: est.x,
        comprimento_cabo: est.L, comprimento_ref: geo.comprimento_cabo,
        ponta_cabine_dy: (yAlcaCab(est.x)) - (cab.grupo.position.y + geo.cabine.arcada_altura),
        ponta_cabine_dz: p.zCab - geo.cabine.centro_z,
        ponta_cp_dz: p.zCp - geo.contrapeso.centro_z,
        cabine_planta: cab.caixaPlanta, cp_planta: cp.caixaPlanta,
        cabine_y: [est.x - geo.cabine.piso - 0.18, yAlcaCab(est.x) + 0.21], cp_y: [yAlcaCp(est.x) - cp.altura, yAlcaCp(est.x)],
        guias_x: { cabine: guias.xGuiaCab, contrapeso: guias.xGuiaCp },
        rot_motriz: maq.giro.rotation.x, rot_desvio: desvio.rotation.x,
      };
    },
  };
  return api.definir({ x: 0 });
}
