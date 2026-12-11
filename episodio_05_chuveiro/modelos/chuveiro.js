// EP05 — chuveiro elétrico: reconstrução FUNCIONAL e DIDÁTICA (não reproduz dimensões nem configuração industrial de nenhum
// produto; sem logotipos). Fontes do princípio de funcionamento: referencias/anatomia_chuveiro.md.
// v7: acabamento visual (referência de aparência: duchas elétricas brasileiras de corpo arredondado e espalhador amplo, como a
// linha Maxi Ducha — só como referência de forma e acabamento; nenhuma cota industrial é reproduzida). A GEOMETRIA FUNCIONAL
// medida pelos testes científicos é a mesma da v6: diafragma (raio 31 mm, flecha def·6,2 mm, centro em y = 0,0735), ponte
// (base 0,05177 em repouso), contatos fixos (topo 0,0465), atuador, resistência (espiral plana r 21→72 mm em y = 0,024),
// câmara de aquecimento e seletor (mesma posição e mesmo giro). Histórico: modelos/historico/chuveiro_v6.js.
// Referencial local (metros, escala real): y para cima; origem no centro da face de baixo do espalhador; a parede fica em −z
// (o braço/cano entra por trás). Escala do grupo ajustável (a cena em corte usa o modelo ampliado, só para leitura).
//
// Estado (definir): todos os valores vêm do storyboard, que os toma da física (ciencia/modelo.json) — nada inventado aqui:
//   corte 0..1      0 = chuveiro inteiro; 1 = metade da frente removida (corte ilustrativo) e faces de corte fechadas
//   vazao 0..1      fluxo interno de água — 0 = registro fechado
//   def 0..1        deformação do diafragma (pressão da água)
//   contato 0..1    0 = ponte afastada (contatos abertos); 1 = encostada (fechados)
//   energia 0..1    condutores energizados (realce discreto; NÃO é "fluido", não corre pelo fio)
//   calor 0..1      cor térmica INFORMATIVA (água e um véu translúcido sobre a resistência; o metal continua metal);
//                   0 = fria (24 °C), 1 = regime (fixado pela cena). Nunca incandescente; água nunca ferve
//   seletor 0..1    0 = verão, 1 = inverno (só a posição externa; a topologia interna NÃO é mostrada)
import * as THREE from 'three';

const FRIA = new THREE.Color(0x3f8fd8), QUENTE = new THREE.Color(0xe8733a);
export const corTemperatura = (k) => FRIA.clone().lerp(QUENTE, Math.max(0, Math.min(1, k)));
const rngSem = (semente) => { let a = semente >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// ---------------------------------------------------------------------------------------------------------- texturas
// faces de corte: tom de "material cortado" com hachura diagonal de baixa frequência (sem moiré na prévia)
function texCorte(px = 256) {
  const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d');
  g.fillStyle = '#c9d2db'; g.fillRect(0, 0, px, px);
  g.strokeStyle = 'rgba(70,90,112,0.22)'; g.lineWidth = px * 0.035;
  for (let k = -px; k < 2 * px; k += px / 4) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + px, px); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
// escoamento interno: faixas suaves ao longo do tubo (alfa). O deslocamento da textura mostra o sentido do fluxo sem partículas
function texFaixas(px = 256) {
  const c = document.createElement('canvas'); c.width = 8; c.height = px; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, px);
  for (let k = 0; k <= 4; k++) { gr.addColorStop(k / 4, '#1e1e1e'); if (k < 4) gr.addColorStop((k + 0.5) / 4, '#ffffff'); }
  g.fillStyle = gr; g.fillRect(0, 0, 8, px);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// ---------------------------------------------------------------------------------------------------------- geometria
// perfil 2D (r, y) suave a partir de pontos de controle (Catmull-Rom centrípeto), com n amostras
const suave = (pts, n) => new THREE.SplineCurve(pts.map(([r, y]) => new THREE.Vector2(r, y))).getSpacedPoints(n);
// desloca uma polilinha 2D para o lado esquerdo da direção de percurso (normal), distância d
function deslocar(pts, d) {
  return pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const tx = b.x - a.x, ty = b.y - a.y, l = Math.hypot(tx, ty) || 1; return new THREE.Vector2(p.x - ty / l * d, p.y + tx / l * d); });
}
// caixa com cantos arredondados (bisel) — peças plásticas e metálicas sem quinas vivas
function caixaR(w, h, d, r = Math.min(w, h, d) * 0.18, seg = 3) {
  const s = new THREE.Shape(), x = w / 2 - r, y = h / 2 - r;
  s.moveTo(-x, -h / 2); s.lineTo(x, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -y); s.lineTo(w / 2, y); s.quadraticCurveTo(w / 2, h / 2, x, h / 2);
  s.lineTo(-x, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, y); s.lineTo(-w / 2, -y); s.quadraticCurveTo(-w / 2, -h / 2, -x, -h / 2);
  const gg = new THREE.ExtrudeGeometry(s, { depth: d - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r * 0.6, bevelSegments: seg, curveSegments: 4 });
  gg.translate(0, 0, -(d - 2 * r) / 2); gg.computeVertexNormals(); return gg;
}
// mola helicoidal (eixo y), altura h, raio r, espira de raio e
function mola(r, h, voltas, e) {
  const pts = []; for (let k = 0; k <= voltas * 24; k++) { const a = k / 24 * Math.PI * 2; pts.push(new THREE.Vector3(r * Math.cos(a), h * k / (voltas * 24) - h / 2, r * Math.sin(a))); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), voltas * 24, e, 6);
}

// junta duas TubeGeometry numa só (posição, normal, uv, índice); userData.mapa(v, uvx) → [trecho, u] para colorir/mapear
function juntar(a, b) {
  const g = new THREE.BufferGeometry(), na = a.attributes.position.count;
  for (const at of ['position', 'normal', 'uv']) g.setAttribute(at, new THREE.Float32BufferAttribute([...a.attributes[at].array, ...b.attributes[at].array], a.attributes[at].itemSize));
  g.setIndex([...a.index.array, ...Array.from(b.index.array, v => v + na)]); g.userData.mapa = (v, u) => [v >= na ? 1 : 0, u]; return g;
}
export function criarChuveiro(opts = {}) {
  const P = (o) => new THREE.MeshPhysicalMaterial(o);
  const M = {
    plastico: P({ color: 0xe6e3dc, roughness: 0.4, metalness: 0, clearcoat: 0.3, clearcoatRoughness: 0.35 }),
    plasticoFrente: P({ color: 0xe6e3dc, roughness: 0.4, metalness: 0, clearcoat: 0.3, clearcoatRoughness: 0.35 }),
    espalhador: P({ color: 0xeceeed, roughness: 0.46, metalness: 0, clearcoat: 0.25, clearcoatRoughness: 0.45, side: THREE.DoubleSide }),
    bico: P({ color: 0xdfe3e6, roughness: 0.62, metalness: 0, sheen: 0.4, sheenRoughness: 0.6, sheenColor: new THREE.Color(0xffffff) }),   // bicos de silicone
    furo: new THREE.MeshStandardMaterial({ color: 0x2a3138, roughness: 0.9 }),
    corte: new THREE.MeshStandardMaterial({ map: texCorte(), roughness: 0.7, metalness: 0, side: THREE.DoubleSide }),
    interno: P({ color: 0xaeb8c3, roughness: 0.5, metalness: 0, clearcoat: 0.2 }),
    internoEsc: P({ color: 0x8693a1, roughness: 0.55, metalness: 0 }),
    pvc: P({ color: 0xf4f3ef, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.25 }),
    cromo: P({ color: 0xe3e7ea, roughness: 0.14, metalness: 1.0 }),
    borracha: P({ color: 0x2f3a47, roughness: 0.58, metalness: 0, sheen: 0.5, sheenRoughness: 0.5, sheenColor: new THREE.Color(0x8fa3b8), side: THREE.DoubleSide }),
    haste: P({ color: 0xcdd3d8, roughness: 0.24, metalness: 0.95 }),
    cobre: P({ color: 0xc27a45, roughness: 0.3, metalness: 1.0 }),
    latao: P({ color: 0xc9a457, roughness: 0.32, metalness: 1.0 }),
    prata: P({ color: 0xe0e4e8, roughness: 0.18, metalness: 1.0 }),
    ceramica: P({ color: 0xf2eee5, roughness: 0.55, clearcoat: 0.3, clearcoatRoughness: 0.5 }),
    suporte: P({ color: 0xe7e2d6, roughness: 0.6 }),
    resist: P({ color: 0x8f959b, roughness: 0.36, metalness: 0.92, side: THREE.DoubleSide }),          // fita de liga resistiva (cinza acetinado)
    calorVeu: new THREE.MeshStandardMaterial({ color: 0xe8733a, roughness: 0.6, transparent: true, opacity: 0, depthWrite: false }),   // véu INFORMATIVO (não é brilho)
    fioPreto: P({ color: 0x1f2124, roughness: 0.38, clearcoat: 0.5 }),
    fioVermelho: P({ color: 0xa8262a, roughness: 0.38, clearcoat: 0.5 }),
    fioVerde: P({ color: 0x3f8f4c, roughness: 0.38, clearcoat: 0.5 }),
    passaFio: P({ color: 0x3a3f46, roughness: 0.7 }),
    agua: P({ vertexColors: true, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide, clearcoat: 1, clearcoatRoughness: 0.05 }),
    fluxo: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.15, transparent: true, opacity: 0.85, depthWrite: false, alphaMap: texFaixas() }),
    seletor: P({ color: 0x66707b, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.2 }),
    espelho: P({ color: 0xe9ebec, roughness: 0.3, clearcoat: 0.5 }),
    iconeVerao: new THREE.MeshStandardMaterial({ color: 0xd9892c, roughness: 0.5 }),
    iconeInverno: new THREE.MeshStandardMaterial({ color: 0x3b6ea8, roughness: 0.5 }),
  };
  const g = new THREE.Group(); g.name = 'chuveiro';
  const add = (m, nome, pai = g) => { m.name = nome; m.castShadow = true; m.receiveShadow = true; pai.add(m); return m; };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const gF = new THREE.Group(); gF.name = 'metade_frente'; g.add(gF);   // tudo o que sai no corte (desliza junto)

  // ---------- carcaça: corpo + espalhador como DUAS peças, com junta visível; parede de 2,6 mm; bordas arredondadas ----------
  // corpo (de cima da junta até o topo, cúpula com ombro suave)
  const extCorpo = suave([[0.0938, 0.0247], [0.0942, 0.029], [0.0925, 0.036], [0.088, 0.046], [0.0805, 0.059], [0.0695, 0.0735], [0.0555, 0.0875], [0.040, 0.0995], [0.024, 0.1085], [0.010, 0.1135], [0.0001, 0.1148]], 48);
  const intCorpo = deslocar(extCorpo, 0.0026).reverse();
  intCorpo[0].x = 0.0001;
  const perfilCorpo = [...extCorpo, ...intCorpo, new THREE.Vector2(0.0912, 0.0247)];
  // espalhador (anel inferior com borda arredondada; a face com bicos é outra malha)
  const extEsp = suave([[0.0885, -0.0002], [0.0918, 0.0012], [0.0948, 0.0045], [0.0961, 0.010], [0.0959, 0.0165], [0.0945, 0.0212], [0.0928, 0.0228]], 24);
  const perfilEsp = [...extEsp, new THREE.Vector2(0.0905, 0.0228), new THREE.Vector2(0.0905, 0.004), new THREE.Vector2(0.0885, 0.0028)];
  const torno = (pf, mat, ini, nome, pai) => add(new THREE.Mesh(new THREE.LatheGeometry(pf, 96, ini, Math.PI), mat), nome, pai);
  const tras = torno(perfilCorpo, M.plastico, Math.PI / 2, 'casca_tras');
  const frente = torno(perfilCorpo, M.plasticoFrente, -Math.PI / 2, 'casca_frente', gF); frente.renderOrder = 4;
  const espT = torno(perfilEsp, M.plastico, Math.PI / 2, 'espalhador');
  const espF = torno(perfilEsp, M.plasticoFrente, -Math.PI / 2, 'espalhador_frente', gF);
  // junta entre corpo e espalhador: anel escuro recuado (sombra da fresta), 0,4 mm para dentro das duas faces
  const junta = [[0.0915, 0.0229], [0.0934, 0.0236], [0.0934, 0.0244], [0.0915, 0.0247]].map(([r, y]) => new THREE.Vector2(r, y));
  torno(junta, M.internoEsc, Math.PI / 2, 'junta'); torno(junta, M.internoEsc, -Math.PI / 2, 'junta', gF);
  // faces de corte (plano z = 0): perfil do corpo e do anel do espalhador, com hachura
  const capa = (pf, nome) => { const f = new THREE.Shape(pf.map(p => new THREE.Vector2(p.x, p.y)));
    const d = add(new THREE.Mesh(new THREE.ShapeGeometry(f), M.corte), nome); d.position.z = 0.0003;
    const e = add(new THREE.Mesh(new THREE.ShapeGeometry(f), M.corte), nome); e.scale.x = -1; e.position.z = 0.0003; return [d, e]; };
  const caps = [...capa(perfilCorpo, 'corte_face'), ...capa(perfilEsp, 'corte_face')];
  caps.forEach(m => { const uv = m.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 18, uv.getY(i) * 18); });

  // face do espalhador: calota levemente convexa (2,4 mm no centro) com bicos de silicone em anéis
  const prof = (r) => -0.0024 * (1 - (r / 0.0885) ** 2);
  const pfFace = []; for (let k = 0; k <= 24; k++) { const r = 0.0885 * k / 24; pfFace.push(new THREE.Vector2(Math.max(0.0001, r), prof(r))); }
  pfFace.reverse();   // normais para baixo
  const faceT = torno(pfFace, M.espalhador, Math.PI / 2, 'espalhador_furos');
  const faceF = torno(pfFace, M.espalhador, -Math.PI / 2, 'espalhador_furos');   // a face do espalhador fica no lugar no corte (como na v6): bicos escuros em movimento estroboscopavam no P30
  const face = faceT;
  const ANEIS = [[0.0, 1], [0.0125, 8], [0.0225, 14], [0.0325, 20], [0.0425, 26], [0.0525, 32], [0.0625, 38], [0.0725, 44], [0.081, 50]];
  const bicos = []; ANEIS.forEach(([r, n], j) => { for (let k = 0; k < n; k++) { const a = (k + (j % 2) * 0.5) / n * Math.PI * 2; bicos.push([r * Math.cos(a), prof(r), r * Math.sin(a)]); } });
  const gBico = new THREE.CylinderGeometry(0.0014, 0.0018, 0.0011, 12); gBico.translate(0, -0.00035, 0);   // 0,9 mm para fora da face
  const gFuro = new THREE.CircleGeometry(0.00062, 10); gFuro.rotateX(Math.PI / 2);
  for (const [lado, pai] of [[-1, g], [1, g]]) {
    const ps = bicos.filter(([, , z]) => lado < 0 ? z <= 0 : z > 0);
    const imB = new THREE.InstancedMesh(gBico, M.bico, ps.length), imF = new THREE.InstancedMesh(gFuro, M.furo, ps.length);
    imB.name = 'espalhador_bico'; imF.name = 'espalhador_bico_furo'; imB.castShadow = imB.receiveShadow = true;
    const m4 = new THREE.Matrix4(); ps.forEach(([x, y, z], i) => { m4.makeTranslation(x, y, z); imB.setMatrixAt(i, m4); m4.makeTranslation(x, y - 0.00092, z); imF.setMatrixAt(i, m4); });
    pai.add(imB, imF);
  }

  // braço (cano) saindo da parede, com canopla na parede, porca serrilhada e luva de entrada na carcaça
  const braco = add(new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.34, 32), M.pvc), 'braco'); braco.rotation.x = Math.PI / 2; braco.position.set(0, 0.104, -0.19);
  const luva = add(new THREE.Mesh(new THREE.CylinderGeometry(0.0158, 0.0172, 0.024, 40), M.plastico), 'luva_entrada'); luva.rotation.x = Math.PI / 2; luva.position.set(0, 0.104, -0.044);
  const porca = add(new THREE.Mesh(new THREE.CylinderGeometry(0.0168, 0.0168, 0.011, 24), M.pvc), 'porca'); porca.rotation.x = Math.PI / 2; porca.position.set(0, 0.104, -0.0615);
  const serr = new THREE.InstancedMesh(new THREE.BoxGeometry(0.0016, 0.0105, 0.0012), M.pvc, 24); serr.name = 'porca'; { const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; q.setFromAxisAngle(V(0, 0, 1), a); m4.compose(V(0.0172 * Math.cos(a), 0.104 + 0.0172 * Math.sin(a), -0.0615), q.multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2)), V(1, 1, 1)); serr.setMatrixAt(k, m4); } }
  g.add(serr);
  const canopla = add(new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.03, 0.006, 40), M.pvc), 'canopla'); canopla.rotation.x = Math.PI / 2; canopla.position.set(0, 0.104, -0.3545);   // 2,5 mm à frente da parede/da ponta do braço (nada coplanar)
  // fios da instalação (2 fases + terra), unidos por duas abraçadeiras ao braço, entram pelo passa-fio no alto da carcaça
  const tubo = (pts, r, mat, nome, pai = g) => add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), 64, r, 10), mat), nome, pai);
  tubo([[0.006, 0.122, -0.356], [0.006, 0.1185, -0.2], [0.006, 0.1185, -0.1], [0.005, 0.117, -0.06], [0.004, 0.1125, -0.032], [0.014, 0.1, -0.022], [0.03, 0.093, -0.027], [0.04, 0.078, -0.023], [0.032, 0.06, -0.016], [0.024, 0.05, -0.012], [0.021, 0.0445, -0.0082]], 0.0021, M.fioPreto, 'fio');
  tubo([[-0.006, 0.122, -0.356], [-0.006, 0.1185, -0.2], [-0.006, 0.1185, -0.1], [-0.005, 0.117, -0.06], [-0.004, 0.1125, -0.032], [-0.014, 0.1, -0.022], [-0.03, 0.093, -0.027], [-0.04, 0.078, -0.023], [-0.032, 0.06, -0.016], [-0.024, 0.05, -0.012], [-0.021, 0.0445, -0.0082]], 0.0021, M.fioVermelho, 'fio');
  tubo([[0.0, 0.1245, -0.356], [0.0, 0.1225, -0.2], [0.0, 0.1215, -0.1], [0.0, 0.1195, -0.06], [0.0, 0.1135, -0.034], [0.012, 0.104, -0.026], [0.03, 0.09, -0.024]], 0.0019, M.fioVerde, 'fio_terra');
  for (const z of [-0.28, -0.15]) { const ab = add(new THREE.Mesh(new THREE.TorusGeometry(0.0128, 0.0011, 6, 40), M.passaFio), 'abracadeira'); ab.position.set(0, 0.1095, z); ab.scale.set(1, 1.08, 1); }
  const bt = add(new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.0014, 16), M.haste), 'borne_terra'); bt.position.set(0.0305, 0.0905, -0.0245); bt.rotation.x = 0.4;
  const pf = add(new THREE.Mesh(new THREE.TorusGeometry(0.0062, 0.0021, 10, 28), M.passaFio), 'passa_fio'); pf.position.set(0, 0.1126, -0.0335); pf.rotation.x = -1.15;

  // ---------- interior ----------
  const I = new THREE.Group(); I.name = 'interior'; g.add(I);
  // entrada: tubo vertical do braço até a câmara do diafragma (com flange)
  const ent = add(new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 0.03, 28, 1, true, Math.PI / 2, Math.PI), M.interno), 'entrada', I); ent.position.set(0, 0.097, 0);
  const entF = add(new THREE.Mesh(new THREE.TorusGeometry(0.0079, 0.0012, 8, 24, Math.PI), M.interno), 'entrada', I); entF.rotation.x = -Math.PI / 2; entF.rotation.z = Math.PI; entF.position.y = 0.0905;
  // câmara do diafragma: copo superior (meia peça, parede visível no corte) + anel de fixação que prende a borda da membrana
  const copo = suave([[0.0352, 0.0745], [0.0356, 0.080], [0.0352, 0.086], [0.033, 0.0893], [0.008, 0.0905]], 16);
  const copoI = deslocar(copo, 0.0022).reverse(); const pfCopo = [...copo, ...copoI];
  const camD = add(new THREE.Mesh(new THREE.LatheGeometry(pfCopo, 64, Math.PI / 2, Math.PI), M.interno), 'camara_diafragma', I);
  const capC = add(new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(pfCopo)), M.corte), 'corte_face', I); capC.position.z = 0.0004;
  const capC2 = add(new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(pfCopo)), M.corte), 'corte_face', I); capC2.scale.x = -1; capC2.position.z = 0.0004;
  const anelFix = add(new THREE.Mesh(new THREE.TorusGeometry(0.0335, 0.0021, 10, 48, Math.PI), M.internoEsc), 'camara_diafragma', I); anelFix.rotation.x = Math.PI / 2; anelFix.rotation.z = Math.PI; anelFix.position.y = 0.0718;
  // diafragma: membrana (forma medida pelos testes: parabólica, borda presa) + onda de borracha na borda (decorativa, presa)
  const gDia = new THREE.CircleGeometry(0.031, 64, 0, Math.PI * 2); gDia.rotateX(-Math.PI / 2);
  const gDiaS = new THREE.BufferGeometry(); { // mais anéis radiais: a flecha parabólica fica lisa (mesma fórmula da v6)
    const pos = [], idx = [], NR = 12, NA = 64;
    pos.push(0, 0, 0); for (let i = 1; i <= NR; i++) for (let j = 0; j < NA; j++) { const r = 0.031 * i / NR, a = j / NA * Math.PI * 2; pos.push(r * Math.cos(a), 0, -r * Math.sin(a)); }
    for (let j = 0; j < NA; j++) idx.push(0, 1 + j, 1 + (j + 1) % NA);
    for (let i = 1; i < NR; i++) for (let j = 0; j < NA; j++) { const a0 = 1 + (i - 1) * NA + j, a1 = 1 + (i - 1) * NA + (j + 1) % NA, b0 = a0 + NA, b1 = a1 + NA; idx.push(a0, b0, a1, a1, b0, b1); }
    gDiaS.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gDiaS.setIndex(idx); gDiaS.computeVertexNormals(); }
  const posDia0 = gDiaS.attributes.position.array.slice();
  const dia = add(new THREE.Mesh(gDiaS, M.borracha), 'diafragma', I); dia.position.y = 0.0735;
  const anelD = add(new THREE.Mesh(new THREE.TorusGeometry(0.0315, 0.0019, 10, 48, Math.PI), M.borracha), 'diafragma_onda', I); anelD.rotation.x = Math.PI / 2; anelD.rotation.z = Math.PI; anelD.position.y = 0.0737;
  // setas de pressão (didáticas): a água empurra a membrana para baixo — aparecem com a pressão
  const mSeta = new THREE.MeshStandardMaterial({ color: 0x59b6ff, roughness: 0.3, transparent: true, opacity: 0, depthWrite: false });
  const setas = [-0.018, 0, 0.018].map(x => { const gS = new THREE.Group(); I.add(gS);
    const c = add(new THREE.Mesh(new THREE.ConeGeometry(0.0035, 0.006, 14), mSeta), 'seta_pressao', gS); c.rotation.x = Math.PI; c.position.y = -0.003;
    const h = add(new THREE.Mesh(new THREE.CylinderGeometry(0.0012, 0.0012, 0.007, 8), mSeta), 'seta_pressao', gS); h.position.y = 0.0035;
    gS.position.set(x, 0.0815, -0.006); return gS; });
  // atuador (haste com colar) e ponte de contato: barra de cobre arredondada + PASTILHAS de prata (a face de contato medida)
  const atu = new THREE.Group(); I.add(atu);
  const haste = add(new THREE.Mesh(new THREE.CylinderGeometry(0.0026, 0.0026, 0.0215, 20), M.haste), 'atuador', atu); haste.position.y = 0.06225;
  const colar = add(new THREE.Mesh(new THREE.CylinderGeometry(0.0046, 0.0046, 0.0012, 24), M.haste), 'atuador_colar', atu); colar.position.y = 0.0614;
  const guia = add(new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0048, 0.004, 24, 1, true), M.internoEsc), 'atuador_guia', I); guia.position.y = 0.0685;
  const ponteG = new THREE.Group(); atu.add(ponteG);   // ponteG.y: posição da ponte no referencial do atuador (ver definir)
  const barra = add(new THREE.Mesh(caixaR(0.05, 0.0031, 0.009, 0.0009), M.cobre), 'ponte_barra', ponteG); barra.position.y = 0.0009 + 0.00155;
  const gPast = new THREE.SphereGeometry(0.0034, 20, 8, 0, Math.PI * 2, Math.PI - 0.75, 0.75);   // calota voltada para baixo (altura 0,9 mm)
  const pastilhas = new THREE.BufferGeometry(); { const a = gPast.clone().translate(-0.019, 0, 0), b = gPast.clone().translate(0.019, 0, 0);
    const pos = [...a.attributes.position.array, ...b.attributes.position.array], nor = [...a.attributes.normal.array, ...b.attributes.normal.array];
    const ia = a.index.array, n0 = a.attributes.position.count, idx = [...ia, ...Array.from(b.index.array, v => v + n0)];
    pastilhas.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); pastilhas.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); pastilhas.setIndex(idx); }
  pastilhas.computeBoundingBox(); const yMinPast = pastilhas.boundingBox.min.y; pastilhas.translate(0, -yMinPast, 0);   // ponto mais baixo em 0
  const ponte = add(new THREE.Mesh(pastilhas, M.prata), 'ponte_contato', ponteG);   // a peça medida pelos testes (ponto mais baixo)
  // molas de sobrecurso (helicoidais) entre a barra e o colar do atuador
  const molas = [-1, 1].map(sd => { const m = add(new THREE.Mesh(mola(0.0028, 0.0052, 4, 0.0005), M.haste), 'mola', atu); m.position.set(sd * 0.0085, 0.0584, 0); return m; });
  // bloco isolante (cerâmica, cantos arredondados) com contatos fixos: base de latão + botão de prata (topo = 0,0465)
  const bloco = add(new THREE.Mesh(caixaR(0.06, 0.006, 0.016, 0.0012), M.ceramica), 'bloco_isolante', I); bloco.position.y = 0.04;
  const cbase = [-1, 1].map(sd => { const m = add(new THREE.Mesh(caixaR(0.01, 0.003, 0.01, 0.0006), M.latao), 'contato_base', I); m.position.set(sd * 0.019, 0.0442, 0); return m; });   // 0,0427 → 0,0457 (o botão assenta 0,06 mm dentro)
  const gBot = new THREE.SphereGeometry(0.0032, 20, 8, 0, Math.PI * 2, 0, 0.75); gBot.computeBoundingBox();   // calota voltada para cima (0,86 mm)
  gBot.translate(0, -gBot.boundingBox.min.y, 0); gBot.computeBoundingBox(); const hBot = gBot.boundingBox.max.y;
  const cfix = [-1, 1].map(sd => { const m = add(new THREE.Mesh(gBot, M.prata), 'contato_fixo', I); m.position.set(sd * 0.019, 0.0465 - hBot, 0); return m; });   // topo exatamente em 0,0465 (o mesmo da v6)
  // parafusos dos bornes (onde os fios da instalação chegam), na face de trás da base de cada contato
  [-1, 1].forEach(sd => { const pa = add(new THREE.Mesh(new THREE.CylinderGeometry(0.0017, 0.0017, 0.0012, 16), M.haste), 'borne', I); pa.rotation.x = Math.PI / 2; pa.position.set(sd * 0.021, 0.0445, -0.0058);
    const fe = add(new THREE.Mesh(new THREE.BoxGeometry(0.0006, 0.0021, 0.0013), M.internoEsc), 'borne', I); fe.position.set(sd * 0.021, 0.0445, -0.0065); });
  // terminais: dos contatos fixos até as pontas da resistência (lâminas de latão)
  const term = [-1, 1].map(sd => { const m = add(new THREE.Mesh(caixaR(0.003, 0.0165, 0.006, 0.0006), M.latao), 'terminal', I); m.position.set(sd * 0.019, 0.02925, 0); return m; });
  // resistência plana: fita em espiral plana (largura vertical 4 mm, espessura 0,7 mm), 3,25 voltas, r 21 → 72 mm, em y = 0,024
  const espiral = (h, e, y0) => {
    const n = 520, voltas = 3.25, r0 = 0.021, r1 = 0.072, pos = [], idx = [];
    for (let k = 0; k <= n; k++) {
      const u = k / n, a = u * voltas * Math.PI * 2, r = r0 + (r1 - r0) * u, cx = Math.cos(a), cz = Math.sin(a);
      for (const [dr, dy] of [[-e / 2, -h / 2], [-e / 2, h / 2], [e / 2, h / 2], [e / 2, -h / 2]]) pos.push((r + dr) * cx, y0 + dy, (r + dr) * cz);
      if (k < n) { const b = k * 4; for (let f = 0; f < 4; f++) { const a0 = b + f, a1 = b + (f + 1) % 4, b0 = a0 + 4, b1 = a1 + 4; idx.push(a0, b0, a1, a1, b0, b1); } }
    }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setIndex(idx); gg.computeVertexNormals(); return gg;
  };
  const resist = add(new THREE.Mesh(espiral(0.004, 0.0007, 0.024), M.resist), 'resistencia', I);
  const veu = add(new THREE.Mesh(espiral(0.0058, 0.0026, 0.024), M.calorVeu), 'resistencia_calor', I); veu.castShadow = false; veu.renderOrder = 2;
  // suporte da fita: 4 pentes radiais (plástico) sob a espiral, com dentes entre as voltas
  for (const ang of [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75]) {
    const pe = add(new THREE.Mesh(caixaR(0.054, 0.0022, 0.0034, 0.0005), M.suporte), 'suporte_resistencia', I);
    pe.position.set(Math.cos(ang) * 0.047, 0.0209, -Math.sin(ang) * 0.047); pe.rotation.y = ang;
  }
  // ligação terminal → pontas da espiral (fitas curtas)
  const lig = (a, b) => { const v = V(...b).sub(V(...a)), m = add(new THREE.Mesh(caixaR(0.003, v.length(), 0.004, 0.0005), M.resist), 'resistencia_ligacao', I);
    m.position.copy(V(...a).add(V(...b)).multiplyScalar(0.5)); m.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize()); return m; };
  lig([0.019, 0.021, 0], [0.021, 0.024, 0.0005]); lig([-0.019, 0.021, 0], [-0.045, 0.024, 0.004]);
  // câmara de aquecimento: lâmina d'água (meio cilindro + face de corte), cores por vértice = temperatura INFORMATIVA
  const gA = new THREE.CylinderGeometry(0.0885, 0.0905, 0.026, 96, 8, false, Math.PI / 2, Math.PI); gA.translate(0, 0.0205, 0);
  const cA = new Float32Array(gA.attributes.position.count * 3); gA.setAttribute('color', new THREE.BufferAttribute(cA, 3));
  const agua = add(new THREE.Mesh(gA, M.agua), 'agua_camara', I); agua.castShadow = false; agua.renderOrder = 3;
  const gAf = new THREE.PlaneGeometry(0.177, 0.026, 48, 8); gAf.translate(0, 0.0205, 0.0002);
  const cAf = new Float32Array(gAf.attributes.position.count * 3); gAf.setAttribute('color', new THREE.BufferAttribute(cAf, 3));
  const aguaF = add(new THREE.Mesh(gAf, M.agua), 'agua_camara', I); aguaF.castShadow = false; aguaF.renderOrder = 3;
  // escoamento: FAIXAS contínuas (tubos translúcidos) no caminho entrada → diafragma → descida pela borda → espiral sobre a
  // resistência → bicos. O movimento é o deslizar da textura ao longo do tubo (sentido do fluxo), sem esferas.
  const NF = 11, rp = rngSem(41), caminhos = [];
  const caminho = (u, p) => {   // u 0..1 ao longo do caminho; só a metade de trás (z < 0), visível no corte
    if (u < 0.15) { const k = u / 0.15; return [V(p.dx * 0.15 * 0.3, 0.112 - 0.032 * k, -0.0035 + p.dz * 0.15), 0]; }
    if (u < 0.3) { const k = (u - 0.15) / 0.15; return [V(0.03 * k * Math.cos(p.da), 0.0795, -Math.abs(0.03 * k * Math.sin(p.da)) - 0.0035), 0]; }
    if (u < 0.45) { const k = (u - 0.3) / 0.15; const r = 0.03 + 0.045 * k; return [V(r * Math.cos(p.da), 0.0795 - 0.045 * k, -Math.abs(r * Math.sin(p.da)) - 0.0035), 0.05 * k]; }
    const k = (u - 0.45) / 0.55; const a = p.da + k * Math.PI * 1.2, r = 0.075 - 0.05 * k * p.rr;
    return [V(r * Math.cos(a), 0.0335 - 0.028 * k, -Math.abs(r * Math.sin(a)) - 0.0035), 0.05 + 0.95 * k];
  };
  for (let i = 0; i < NF; i++) {
    const p = { dz: -(0.004 + 0.02 * rp()), dx: rp() - 0.5, da: 0.1 + (i + rp() * 0.6) / NF * Math.PI * 0.8, rr: 0.3 + 0.7 * rp() };
    // dois trechos visíveis: dentro do copo do diafragma (entrada → espalha) e na câmara de aquecimento (espiral sobre a
    // resistência → bicos). A descida entre eles fica atrás das peças (na v7 inicial parecia "raios de guarda-chuva")
    const rf = 0.0011 + 0.0005 * rp(), seg = (u0, u1) => { const pts = [], aqs = []; for (let k = 0; k <= 60; k++) { const [pp, aq] = caminho(u0 + (u1 - u0) * k / 60, p); pts.push(pp); aqs.push(aq); } return [pts, aqs]; };
    const [pa, aa] = seg(0.02, 0.28), [pb, ab] = seg(0.47, 1.0);
    const ga = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pa), 40, rf, 6), gb = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pb), 90, rf, 6);
    const tg = juntar(ga, gb); const aqs = [...aa.map((v, k) => [k / 60 * 0.3, v]), ...ab.map((v, k) => [0.3 + k / 60 * 0.7, v])];
    const nV = tg.attributes.position.count, cor = new Float32Array(nV * 3); tg.setAttribute('color', new THREE.BufferAttribute(cor, 3));
    const uvs = tg.attributes.uv, mapa = tg.userData.mapa; const aqV = new Float32Array(nV); for (let v = 0; v < nV; v++) { const [seg2, u] = mapa(v, uvs.getX(v)); aqV[v] = (seg2 ? ab : aa)[Math.min(60, Math.round(u * 60))]; uvs.setXY(v, uvs.getY(v), (seg2 ? 2.4 + u * 4 : u * 1.6)); }
    const mat = M.fluxo.clone(); mat.alphaMap = M.fluxo.alphaMap.clone(); mat.alphaMap.needsUpdate = true;
    const m = add(new THREE.Mesh(tg, mat), 'fluxo', I); m.castShadow = false; m.renderOrder = 3; caminhos.push({ m, cor, aqV, ordem: rp(), fase: rp() });
  }
  caminhos.sort((a, b) => a.ordem - b.ordem);
  // seletor externo: espelho curvo rente à casca + alavanca anatômica + marcas das posições (verão / inverno), em relevo
  // posição: a mesma altura da v6 (y = 0,036), assentado na superfície REAL da carcaça v7 (normal calculada do perfil)
  const sup = (() => { let i = extCorpo.findIndex(q => q.y >= 0.036); const a = extCorpo[i - 1], b = extCorpo[i], k = (0.036 - a.y) / (b.y - a.y);
    return { r: a.x + (b.x - a.x) * k, ang: Math.atan2(-(b.x - a.x), b.y - a.y) }; })();
  const sel = new THREE.Group(); sel.position.set(sup.r - 0.0004, 0.036, 0.0); sel.rotation.z = sup.ang; g.add(sel);
  const selBase = add(new THREE.Mesh(new THREE.CylinderGeometry(0.0158, 0.0166, 0.0022, 48), M.espelho), 'seletor', sel); selBase.rotation.z = Math.PI / 2; selBase.position.x = 0.0009;
  const selCubo = add(new THREE.Mesh(new THREE.CylinderGeometry(0.0062, 0.0068, 0.0042, 32), M.seletor), 'seletor', sel); selCubo.rotation.z = Math.PI / 2; selCubo.position.x = 0.0031;
  const alavG = new THREE.Group(); alavG.position.x = 0.0048; sel.add(alavG);
  const pAl = new THREE.Shape(); pAl.moveTo(-0.0032, 0.002); pAl.quadraticCurveTo(-0.0042, -0.008, -0.0034, -0.0145); pAl.quadraticCurveTo(0, -0.0178, 0.0034, -0.0145); pAl.quadraticCurveTo(0.0042, -0.008, 0.0032, 0.002); pAl.quadraticCurveTo(0, 0.0042, -0.0032, 0.002);
  const gAl = new THREE.ExtrudeGeometry(pAl, { depth: 0.0018, bevelEnabled: true, bevelThickness: 0.0009, bevelSize: 0.0007, bevelSegments: 3, curveSegments: 10 }); gAl.rotateY(Math.PI / 2);
  const alav = add(new THREE.Mesh(gAl, M.seletor), 'seletor', alavG); alav.position.x = 0.0004;
  for (let k = 0; k < 3; k++) { const fr = add(new THREE.Mesh(new THREE.BoxGeometry(0.0006, 0.0006, 0.0046), M.internoEsc), 'seletor', alavG); fr.position.set(0.0034, -0.0095 - k * 0.0016, 0); }   // frisos de pega
  // marcas: verão (sol) na posição seletor = 0 e inverno (floco) em seletor = 1 — o giro da alavanca é (seletor − 0,5)·1,6 rad em x
  const marca = (aRot, tipo) => { const gm = new THREE.Group(); gm.position.x = 0.00205; gm.rotation.x = aRot; sel.add(gm); const R = 0.0128;
    if (tipo === 'sol') { const c = add(new THREE.Mesh(new THREE.CylinderGeometry(0.0013, 0.0013, 0.0003, 16), M.iconeVerao), 'seletor_marca', gm); c.rotation.z = Math.PI / 2; c.position.set(0, -R, 0);
      for (let k = 0; k < 8; k++) { const r = add(new THREE.Mesh(new THREE.BoxGeometry(0.0003, 0.0007, 0.00035), M.iconeVerao), 'seletor_marca', gm); const a = k / 8 * Math.PI * 2; r.position.set(0, -R + Math.cos(a) * 0.0021, Math.sin(a) * 0.0021); r.rotation.x = -a; } }
    else for (let k = 0; k < 3; k++) { const b = add(new THREE.Mesh(new THREE.BoxGeometry(0.0003, 0.0038, 0.0005), M.iconeInverno), 'seletor_marca', gm); b.position.set(0, -R, 0); b.rotation.x = k * Math.PI / 3; }
    return gm; };
  marca(-1.2, 'sol'); marca(1.2, 'floco');   // ao lado do fim de curso de cada posição (a alavanca não as cobre)
  const ancoras = {
    diafragma: () => dia.localToWorld(V(0.018, 0.0, -0.01)), contatos: () => cfix[1].localToWorld(V(0, 0.001, 0)), contato_d: () => cfix[0].localToWorld(V(0, 0.001, 0)),
    resistencia: () => resist.localToWorld(V(-0.05, 0.024, -0.03)), entrada: () => ent.localToWorld(V(0, 0.012, 0)), atuador: () => haste.localToWorld(V(0, 0, 0)),
    espalhador: () => faceT.localToWorld(V(0.05, 0, 0)), saida: () => faceT.localToWorld(V(-0.04, 0, 0)), seletor: () => alav.localToWorld(V(0, -0.008, 0)),
    camara: () => agua.localToWorld(V(0.06, 0.02, -0.02)), braco: () => braco.localToWorld(V(0, 0.1, 0)), fios: () => g.localToWorld(V(0.006, 0.1185, -0.1)),
    corpo: () => g.localToWorld(V(0.07, 0.06, 0.04)),
  };
  const corAgua = new THREE.Color(), c = new THREE.Color();
  function definir(e = {}) {
    const { corte = 0, vazao = 0, def = 0, contato = 0, energia = 0, calor = 0, seletor = 0, t = 0, mostrarInterior = null } = e;
    // corte: a metade da frente sai como uma tampa removida (desliza +z e sobe) e some só no fim
    const cs = corte * corte * (3 - 2 * corte);
    gF.position.set(0, cs * 0.16, cs * 0.2); gF.visible = corte < 0.98;
    caps.forEach(m => { m.visible = corte > 0.02; });
    I.visible = mostrarInterior ?? corte > 0.02;
    // diafragma: deformação parabólica do centro (≤ 6 mm na escala real), bordas presas (mesma fórmula da v6)
    const p = gDiaS.attributes.position.array;
    for (let k = 0; k < p.length; k += 3) { const r = Math.hypot(posDia0[k], posDia0[k + 2]) / 0.031; p[k + 1] = posDia0[k + 1] - def * 0.0062 * (1 - r * r); }
    gDiaS.attributes.position.needsUpdate = true; gDiaS.computeVertexNormals();
    mSeta.opacity = Math.min(1, def * 2) * (vazao > 0.01 ? 1 : 0); setas.forEach((gS, i) => { gS.visible = mSeta.opacity > 0.01; gS.position.y = 0.0815 - 0.0012 * Math.sin(t * 6 + i * 2) - def * 0.002; });
    // sobrecurso com mola: o atuador desce até 6,2 mm (def = 1); a ponte encosta nos contatos fixos com def = 0,85 (5,27 mm)
    // e, dali em diante, fica parada sobre eles enquanto a mola comprime. Contatos fechados ⇔ def ≥ 0,85 (ciencia: LIMIAR_CONTATO).
    atu.position.y = -def * 0.0062;
    const desce = Math.min(def, 0.85) * 0.0062;                   // deslocamento real da ponte
    ponteG.position.y = 0.05177 - desce + def * 0.0062;            // base das pastilhas: 0,05177 em repouso (= v6)
    molas.forEach(m => { const comp = Math.max(0, def - 0.85) * 0.0062; m.scale.y = 1 - comp / 0.0052; m.position.y = 0.0584 + comp / 2 + (ponteG.position.y - 0.05177); });
    // energia: realce discreto (emissivo baixo) nos condutores; nada corre pelo fio
    const en = Math.max(0, Math.min(1, energia));
    for (const m of [M.cobre, M.prata, M.latao]) m.emissive.setRGB(0.26 * en, 0.16 * en, 0.03 * en);
    // resistência: o METAL continua metal (escurece levemente: óxido); a temperatura é um VÉU translúcido informativo, sem brilho
    const k = Math.max(0, Math.min(1, calor));
    M.resist.color.setHex(0x8f959b).lerp(c.setHex(0x7a6f6a), 0.35 * k);
    M.calorVeu.opacity = 0.5 * k; veu.visible = k > 0.02;
    // água da câmara: entra fria por cima e aquece ao descer junto da resistência (cor informativa)
    const pa = gA.attributes.position.array, pfA = gAf.attributes.position.array;
    const pinta = (ps, cs) => { for (let i = 0; i < ps.length; i += 3) { const y = (ps[i + 1] - 0.0075) / 0.026, r = Math.hypot(ps[i], ps[i + 2]) / 0.09;
      corAgua.copy(corTemperatura(k * (0.55 + 0.45 * (1 - y)) * (0.8 + 0.2 * r))); cs[i] = corAgua.r; cs[i + 1] = corAgua.g; cs[i + 2] = corAgua.b; } };
    pinta(pa, cA); pinta(pfA, cAf); gA.attributes.color.needsUpdate = true; gAf.attributes.color.needsUpdate = true;
    // v9: com e.cheiaN (0..1, opcional) a água da câmara enche e escoa aos poucos; sem ele, o comportamento é o da v8 (igual)
    const nivelA = e.cheiaN != null ? Math.max(vazao > 0.01 ? 1 : 0, Math.min(1, Math.max(0, e.cheiaN))) : ((vazao > 0.01 || e.cheia) ? 1 : 0);
    agua.visible = aguaF.visible = nivelA > 0.01;
    M.agua.opacity = 0.42 * nivelA;
    // escoamento: quantas faixas aparecem acompanha a vazão; a textura desliza no sentido do fluxo (lento: detector de velocidade)
    caminhos.forEach((cm, i) => {
      const vis = vazao > 0.01 && i < Math.round(NF * Math.min(1, vazao + 0.05)); cm.m.visible = vis; if (!vis) return;
      for (let v = 0; v < cm.aqV.length; v++) { c.copy(corTemperatura(k * cm.aqV[v])).lerp(new THREE.Color(0xffffff), 0.25); cm.cor[3 * v] = c.r; cm.cor[3 * v + 1] = c.g; cm.cor[3 * v + 2] = c.b; }
      cm.m.geometry.attributes.color.needsUpdate = true;
      cm.m.material.alphaMap.offset.y = -(t * 0.85 * (0.6 + 0.4 * vazao) + cm.fase);   // movimento contínuo bem acima do limiar de 'quadro repetido' (plano parado do P13)
      cm.m.material.opacity = 0.7 * Math.min(1, vazao * 1.5);
    });
    // seletor: −46° (verão) … +46° (inverno), em torno do eixo normal à casca
    alavG.rotation.x = (seletor - 0.5) * 1.6;
  }
  definir({});
  return { grupo: g, ancoras, definir, materiais: M, alturaEspalhador: 0.0, raioEspalhador: 0.0915, bicos: bicos.map(([x, y, z]) => [x, y - 0.0009, z]) };
}
