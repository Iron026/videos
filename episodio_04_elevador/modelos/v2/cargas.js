// Cargas do EP04: carrinho de plataforma com caixas (hall), paletes de 400 kg (experimentos de peso).
// Tudo gerado aqui (texturas por canvas, sem recursos externos).
import { caixa, cilindro } from './base.js';

let TEX = null;
function papelao(THREE) {
  if (TEX) return TEX;
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  g.fillStyle = '#b58a5c'; g.fillRect(0, 0, 256, 256);
  // fibras e variação suave (determinístico)
  let a = 12345; const r = () => ((a = (a * 1103515245 + 12345) >>> 0) / 4294967296);
  for (let k = 0; k < 1400; k++) { g.fillStyle = `rgba(${90 + r() * 60},${60 + r() * 40},${30 + r() * 20},${0.05 + r() * 0.06})`; g.fillRect(r() * 256, r() * 256, 1 + r() * 10, 1); }
  // fita adesiva no meio + setas "este lado para cima" num canto
  g.fillStyle = 'rgba(214,190,150,0.85)'; g.fillRect(112, 0, 32, 256);
  g.strokeStyle = 'rgba(40,30,25,0.7)'; g.lineWidth = 4; g.fillStyle = 'rgba(40,30,25,0.7)';
  for (const x of [34, 62]) { g.beginPath(); g.moveTo(x, 222); g.lineTo(x, 190); g.stroke(); g.beginPath(); g.moveTo(x - 9, 196); g.lineTo(x, 182); g.lineTo(x + 9, 196); g.closePath(); g.fill(); }
  g.strokeRect(22, 174, 52, 56);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  TEX = t; return t;
}

// caixa de papelão com UV 0..1 por face (a textura vale para cada face)
function caixaPapelao(THREE, w, h, d, mat) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.castShadow = m.receiveShadow = true; m.name = 'caixa_papelao'; return m;
}

export function materiaisCarga(THREE, M) {
  const pap = new THREE.MeshStandardMaterial({ map: papelao(THREE), roughness: 0.92, metalness: 0 });
  const madeira = new THREE.MeshStandardMaterial({ color: 0xa8875e, roughness: 0.85, map: M.pisoMadeira?.map || null });
  return { pap, madeira, plat: M.acoEscuro, alca: M.inox, roda: M.borracha, aro: M.galvanizado, filme: new THREE.MeshPhysicalMaterial({ color: 0xdfe6ea, roughness: 0.25, metalness: 0, transmission: 0, transparent: true, opacity: 0.35 }) };
}

// Carrinho de plataforma (0,8 × 0,5 m, alça a 0,9 m) com caixas. Origem: centro da plataforma no chão; frente = +z local.
// alcas(): pontos de pega da alça (mundo, depois de posicionado). rodar(dist): gira as rodas pela distância percorrida.
export function criarCarrinho(THREE, M, MC, { caixas = true } = {}) {
  const g = new THREE.Group(); g.name = 'carrinho';
  const Lx = 0.5, Lz = 0.8, hP = 0.17;
  g.add(caixa(THREE, M, -Lx / 2, Lx / 2, hP - 0.03, hP, -Lz / 2, Lz / 2, MC.plat, null, 'carrinho_plataforma', { raio: 0.008 }));
  g.add(caixa(THREE, M, -Lx / 2 + 0.01, Lx / 2 - 0.01, hP, hP + 0.006, -Lz / 2 + 0.01, Lz / 2 - 0.01, MC.roda, null, 'carrinho_tapete', { raio: 0.003 }));
  // alça em U atrás (−z)
  const zA = -Lz / 2 + 0.02, yA = 0.9;
  for (const s of [-1, 1]) g.add(cilindro(THREE, new THREE.Vector3(s * (Lx / 2 - 0.03), hP, zA), new THREE.Vector3(s * (Lx / 2 - 0.03), yA, zA - 0.06), 0.013, MC.alca, 'carrinho_alca', 12));
  g.add(cilindro(THREE, new THREE.Vector3(-(Lx / 2 - 0.03), yA, zA - 0.06), new THREE.Vector3(Lx / 2 - 0.03, yA, zA - 0.06), 0.015, MC.alca, 'carrinho_alca', 12));
  for (const s of [-1, 1]) g.add(cilindro(THREE, new THREE.Vector3(s * 0.17, yA, zA - 0.06), new THREE.Vector3(s * 0.07, yA, zA - 0.06), 0.019, MC.roda, 'carrinho_manopla', 12));
  // rodízios (giratórios na frente, fixos atrás)
  const rodas = [];
  for (const [x, z] of [[-0.19, 0.32], [0.19, 0.32], [-0.19, -0.32], [0.19, -0.32]]) {
    const sup = caixa(THREE, M, x - 0.025, x + 0.025, 0.07, hP - 0.03, z - 0.03, z + 0.03, MC.aro, null, 'rodizio', { raio: 0.004 }); g.add(sup);
    const r = new THREE.Group(); r.position.set(x, 0.055, z); g.add(r);
    const pneu = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.03, 20), MC.roda); pneu.rotation.z = Math.PI / 2; pneu.castShadow = true; r.add(pneu);
    const cubo = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.034, 12), MC.aro); cubo.rotation.z = Math.PI / 2; r.add(cubo);
    rodas.push(r);
  }
  // caixas empilhadas (tamanhos variados, levemente desalinhadas)
  if (caixas) {
    // (com o giro em y, as caixas vizinhas ficam ≥ 5 mm uma da outra: antes os cantos se cruzavam ~1–3 cm)
    const cx = [[0.0, 0.17, -0.17, 0.44, 0.32, 0.38, 0.02], [0.02, 0.17, 0.215, 0.42, 0.28, 0.34, -0.03], [-0.02, 0.49, -0.14, 0.38, 0.26, 0.36, 0.05], [0.03, 0.45, 0.215, 0.34, 0.22, 0.3, -0.06]];
    for (const [x, y, z, w, h, d, r] of cx) { const b = caixaPapelao(THREE, w, h, d, MC.pap); b.position.set(x, y + 0.006 + h / 2, z); b.rotation.y = r; g.add(b); }
  }
  return {
    grupo: g, comprimento: Lz,
    alcas() { g.updateMatrixWorld(true); return [new THREE.Vector3(0.12, yA, zA - 0.06), new THREE.Vector3(-0.12, yA, zA - 0.06)].map(p => p.applyMatrix4(g.matrixWorld)); },
    rodar(dist) { for (const r of rodas) r.rotation.x = dist / 0.055; },
  };
}

// Palete (0,7 × 0,6 m) com caixas: representa 400 kg (unidade didática do episódio: 1 palete = 400 kg). Origem: centro no chão.
// Longarinas ao longo de z (os garfos da paleteira entram por z), tábuas de cima ao longo de x.
export function criarPalete(THREE, M, MC, { altura = 0.95, semente = 1, w = 0.7, d = 0.6 } = {}) {
  const g = new THREE.Group(); g.name = 'palete_400kg';
  for (const x of [-w / 2 + 0.045, 0, w / 2 - 0.045]) g.add(caixa(THREE, M, x - 0.045, x + 0.045, 0, 0.1, -d / 2, d / 2, MC.madeira, null, 'palete_longarina', { raio: 0.004 }));
  for (let k = 0; k < 5; k++) { const z = -d / 2 + 0.05 + k * (d - 0.1) / 4; g.add(caixa(THREE, M, -w / 2, w / 2, 0.1, 0.122, z - 0.045, z + 0.045, MC.madeira, null, 'palete_tabua', { raio: 0.003 })); }
  // caixas em camadas (2 × 2 por camada), levemente desalinhadas (determinístico)
  let a = semente * 7919; const r = () => ((a = (a * 1103515245 + 12345) >>> 0) / 4294967296);
  const camadas = Math.max(1, Math.round((altura - 0.12) / 0.27));
  for (let c = 0; c < camadas; c++) for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    const bw = w / 2 - 0.012, bd = d / 2 - 0.012, bh = 0.26;
    const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), MC.pap); b.castShadow = b.receiveShadow = true; b.name = 'caixa_papelao';
    b.position.set(-w / 4 + i * w / 2 + (r() - 0.5) * 0.008, 0.122 + 0.002 + c * 0.27 + bh / 2, -d / 4 + j * d / 2 + (r() - 0.5) * 0.008);
    b.rotation.y = (r() - 0.5) * 0.03; g.add(b);
  }
  return { grupo: g, largura: w, profundidade: d, altura: 0.122 + camadas * 0.27 };
}

// Paleteira manual de garfos longos (leva 2 paletes em tandem). Origem: centro dos garfos no chão; frente (ponta dos garfos) = +z.
// alcas(): pontos de pega no timão (mundo). rodar(dist): gira as rodas. erguer(h): sobe os garfos (0..0,08 m).
export function criarPaleteira(THREE, M, MC, { garfo = 1.25 } = {}) {
  const g = new THREE.Group(); g.name = 'paleteira';
  const gar = new THREE.Group(); g.add(gar);
  const L = garfo, zT = -L / 2;                 // traseira dos garfos
  for (const s of [-1, 1]) {
    gar.add(caixa(THREE, M, s * 0.18 - 0.08, s * 0.18 + 0.08, 0.035, 0.085, zT, L / 2 - 0.08, M.vermelho, null, 'garfo', { raio: 0.006 }));
    gar.add(caixa(THREE, M, s * 0.18 - 0.06, s * 0.18 + 0.06, 0.035, 0.07, L / 2 - 0.08, L / 2, M.vermelho, null, 'garfo_ponta', { raio: 0.01 }));
  }
  gar.add(caixa(THREE, M, -0.27, 0.27, 0.035, 0.2, zT - 0.16, zT, M.vermelho, null, 'paleteira_corpo', { raio: 0.01 }));
  // bomba hidráulica e timão (inclinado para trás)
  g.add(cilindro(THREE, new THREE.Vector3(0, 0.12, zT - 0.12), new THREE.Vector3(0, 0.42, zT - 0.14), 0.05, M.acoEscuro, 'bomba', 16));
  const topo = new THREE.Vector3(0, 1.0, zT - 0.42);
  g.add(cilindro(THREE, new THREE.Vector3(0, 0.42, zT - 0.14), topo, 0.017, M.vermelho, 'timao', 12));
  g.add(cilindro(THREE, topo.clone().add(new THREE.Vector3(-0.17, 0, 0)), topo.clone().add(new THREE.Vector3(0.17, 0, 0)), 0.018, M.borracha, 'timao_pega', 12));
  // rodas: direção (atrás, sob a bomba) e roletes nas pontas dos garfos
  const rodas = [];
  const roda = (x, y, z, r, larg) => { const k = new THREE.Group(); k.position.set(x, y, z); g.add(k); const p = new THREE.Mesh(new THREE.CylinderGeometry(r, r, larg, 20), M.borracha); p.rotation.z = Math.PI / 2; p.castShadow = true; k.add(p); rodas.push({ k, r }); };
  roda(-0.06, 0.08, zT - 0.12, 0.08, 0.05); roda(0.06, 0.08, zT - 0.12, 0.08, 0.05);
  for (const s of [-1, 1]) roda(s * 0.18, 0.035, L / 2 - 0.12, 0.035, 0.07);
  return {
    grupo: g, garfos: gar, comprimento: L,
    alcas() { g.updateMatrixWorld(true); return [topo.clone().add(new THREE.Vector3(0.12, 0, 0)), topo.clone().add(new THREE.Vector3(-0.12, 0, 0))].map(p => p.applyMatrix4(g.matrixWorld)); },
    rodar(dist) { for (const { k, r } of rodas) k.rotation.x = dist / r; },
    erguer(h) { gar.position.y = h; },
  };
}
