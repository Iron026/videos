// EP05 — chuveiro elétrico: reconstrução FUNCIONAL e DIDÁTICA (não reproduz dimensões nem configuração industrial de nenhum
// produto; sem logotipos). Fontes do princípio de funcionamento: referencias/anatomia_chuveiro.md.
// Referencial local (metros, escala real): y para cima; origem no centro da face de baixo do espalhador; a parede fica em −z
// (o braço/cano entra por trás). Escala do grupo ajustável (a cena em corte usa o modelo ampliado, só para leitura).
//
// Estado (definir): todos os valores vêm do storyboard, que os toma da física (ciencia/modelo.json) — nada inventado aqui:
//   corte 0..1      0 = chuveiro inteiro; 1 = metade da frente removida (corte ilustrativo) e faces de corte fechadas
//   vazao 0..1      fluxo interno de água (partículas) — 0 = registro fechado
//   def 0..1        deformação do diafragma (pressão da água)
//   contato 0..1    0 = ponte afastada (contatos abertos); 1 = encostada (fechados)
//   energia 0..1    condutores energizados (realce discreto; NÃO é "fluido", não corre pelo fio)
//   calor 0..1      cor térmica didática (água e resistência); 0 = fria (24 °C), 1 = regime (fixado pela cena)
//   seletor 0..1    0 = verão, 1 = inverno (só a posição externa; a topologia interna NÃO é mostrada)
import * as THREE from 'three';

const FRIA = new THREE.Color(0x3f8fd8), QUENTE = new THREE.Color(0xe8733a);
export const corTemperatura = (k) => FRIA.clone().lerp(QUENTE, Math.max(0, Math.min(1, k)));
const rngSem = (semente) => { let a = semente >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

function texFuros(px = 512) {      // face de baixo do espalhador: anéis de furos (baixa frequência: ~120 furos, sem moiré)
  const c = document.createElement('canvas'); c.width = c.height = px; const g = c.getContext('2d');
  g.fillStyle = '#e9e7e2'; g.fillRect(0, 0, px, px);
  g.fillStyle = '#6f7378';
  for (const [rr, n] of [[0.0, 1], [0.12, 8], [0.22, 14], [0.32, 20], [0.41, 26]]) for (let k = 0; k < n; k++) {
    const a = k / n * Math.PI * 2; g.beginPath(); g.arc(px / 2 + Math.cos(a) * rr * px, px / 2 + Math.sin(a) * rr * px, px * 0.011, 0, Math.PI * 2); g.fill();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function criarChuveiro(opts = {}) {
  const M = {
    plastico: new THREE.MeshStandardMaterial({ color: 0xe6e3dc, roughness: 0.42, metalness: 0 }),
    plasticoFrente: new THREE.MeshStandardMaterial({ color: 0xe6e3dc, roughness: 0.42, metalness: 0 }),
    corte: new THREE.MeshStandardMaterial({ color: 0xbcc8d4, roughness: 0.6, metalness: 0, side: THREE.DoubleSide }),
    interno: new THREE.MeshStandardMaterial({ color: 0x8e99a6, roughness: 0.55, metalness: 0 }),
    furos: new THREE.MeshStandardMaterial({ map: texFuros(), roughness: 0.4 }),
    pvc: new THREE.MeshStandardMaterial({ color: 0xf0eee9, roughness: 0.38 }),
    borracha: new THREE.MeshStandardMaterial({ color: 0x3c4a5c, roughness: 0.75, side: THREE.DoubleSide }),
    haste: new THREE.MeshStandardMaterial({ color: 0xd8dde2, roughness: 0.3, metalness: 0.6 }),
    cobre: new THREE.MeshStandardMaterial({ color: 0xc8834f, roughness: 0.3, metalness: 0.9 }),
    prata: new THREE.MeshStandardMaterial({ color: 0xdfe3e7, roughness: 0.22, metalness: 0.95 }),
    ceramica: new THREE.MeshStandardMaterial({ color: 0xf3efe6, roughness: 0.5 }),
    resist: new THREE.MeshStandardMaterial({ color: 0x9aa1a8, roughness: 0.35, metalness: 0.85, side: THREE.DoubleSide }),
    fioPreto: new THREE.MeshStandardMaterial({ color: 0x1e1f22, roughness: 0.55 }),
    fioVermelho: new THREE.MeshStandardMaterial({ color: 0xa8262a, roughness: 0.55 }),
    fioVerde: new THREE.MeshStandardMaterial({ color: 0x3f8f4c, roughness: 0.55 }),
    agua: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.1, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }),
    particula: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2, transparent: true, opacity: 0.85 }),
    seletor: new THREE.MeshStandardMaterial({ color: 0x5d6670, roughness: 0.4 }),
  };
  const g = new THREE.Group(); g.name = 'chuveiro';
  const add = (m, nome, pai = g) => { m.name = nome; m.castShadow = true; m.receiveShadow = true; pai.add(m); return m; };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---------- casca: perfil fechado (externo + interno, parede 3 mm), revolução em duas metades ----------
  const ext = [[0.0952, 0.0], [0.0955, 0.012], [0.094, 0.018], [0.086, 0.03], [0.074, 0.06], [0.062, 0.085], [0.05, 0.1], [0.03, 0.112], [0.0001, 0.115]];
  const inn = [[0.0001, 0.112], [0.029, 0.109], [0.048, 0.097], [0.06, 0.082], [0.071, 0.058], [0.083, 0.03], [0.09, 0.019], [0.0915, 0.014]];
  const perfil = [...ext.map(([r, y]) => new THREE.Vector2(r, y)), ...inn.map(([r, y]) => new THREE.Vector2(r, y)), new THREE.Vector2(0.0952, 0.014)];
  const tras = add(new THREE.Mesh(new THREE.LatheGeometry(perfil, 48, Math.PI / 2, Math.PI), M.plastico), 'casca_tras');
  const frente = add(new THREE.Mesh(new THREE.LatheGeometry(perfil, 48, -Math.PI / 2, Math.PI), M.plasticoFrente), 'casca_frente');
  frente.renderOrder = 4;
  // faces de corte (plano z = 0, dos dois lados do eixo): a forma do perfil, em cor de corte
  const forma = new THREE.Shape(perfil.map(p => new THREE.Vector2(p.x, p.y)));
  const capD = add(new THREE.Mesh(new THREE.ShapeGeometry(forma), M.corte), 'corte_face'); capD.position.z = 0.0003;
  const capE = add(new THREE.Mesh(new THREE.ShapeGeometry(forma), M.corte), 'corte_face'); capE.scale.x = -1; capE.position.z = 0.0003;
  // espalhador: disco inferior (face de baixo com furos) — duas metades também
  const espT = add(new THREE.Mesh(new THREE.CylinderGeometry(0.0915, 0.0915, 0.004, 48, 1, false, Math.PI / 2, Math.PI), M.plastico), 'espalhador'); espT.position.y = 0.002;
  const espF = add(new THREE.Mesh(new THREE.CylinderGeometry(0.0915, 0.0915, 0.004, 48, 1, false, -Math.PI / 2, Math.PI), M.plasticoFrente), 'espalhador_frente'); espF.position.y = 0.002;
  const face = add(new THREE.Mesh(new THREE.CircleGeometry(0.0915, 48), M.furos), 'espalhador_furos'); face.rotation.x = Math.PI / 2; face.position.y = -0.0006;
  // braço (cano) saindo da parede e entrando na casca por trás/topo
  const braco = add(new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.34, 24), M.pvc), 'braco'); braco.rotation.x = Math.PI / 2; braco.position.set(0, 0.104, -0.19);
  // fios da instalação (2 fases + terra) entrando por trás do braço
  const tubo = (pts, r, mat, nome) => add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), 40, r, 8), mat), nome);
  tubo([[0.016, 0.13, -0.36], [0.017, 0.125, -0.1], [0.016, 0.112, -0.035], [0.018, 0.075, -0.012], [0.019, 0.05, -0.006]], 0.0022, M.fioPreto, 'fio');
  tubo([[-0.016, 0.13, -0.36], [-0.017, 0.125, -0.1], [-0.016, 0.112, -0.035], [-0.018, 0.075, -0.012], [-0.019, 0.05, -0.006]], 0.0022, M.fioVermelho, 'fio');
  tubo([[0.0, 0.14, -0.36], [0.0, 0.135, -0.1], [0.005, 0.118, -0.06], [0.03, 0.1, -0.05]], 0.002, M.fioVerde, 'fio_terra');

  // ---------- interior ----------
  const I = new THREE.Group(); I.name = 'interior'; g.add(I);
  // entrada: tubo vertical do braço até a câmara do diafragma
  const ent = add(new THREE.Mesh(new THREE.CylinderGeometry(0.0075, 0.0075, 0.03, 20, 1, true), M.interno), 'entrada', I); ent.position.set(0, 0.097, 0);
  // câmara do diafragma (meia parede, cortada) e diafragma
  const camD = add(new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.016, 40, 1, true, Math.PI / 2, Math.PI), M.interno), 'camara_diafragma', I); camD.position.y = 0.08;
  const tampaD = add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.003, 40, 1, false, Math.PI / 2, Math.PI), M.interno), 'camara_diafragma', I); tampaD.position.y = 0.0895;
  const gDia = new THREE.CircleGeometry(0.031, 48, 0, Math.PI * 2); gDia.rotateX(-Math.PI / 2);
  const posDia0 = gDia.attributes.position.array.slice();
  const dia = add(new THREE.Mesh(gDia, M.borracha), 'diafragma', I); dia.position.y = 0.0735;
  const anelD = add(new THREE.Mesh(new THREE.TorusGeometry(0.0315, 0.0022, 8, 40, Math.PI), M.interno), 'diafragma_anel', I); anelD.rotation.x = Math.PI / 2; anelD.rotation.z = Math.PI; anelD.position.y = 0.0735;
  // setas de pressão (didáticas): a água empurra a membrana para baixo — aparecem com a pressão
  const mSeta = new THREE.MeshStandardMaterial({ color: 0x59b6ff, roughness: 0.3, transparent: true, opacity: 0, depthWrite: false });
  const setas = [-0.018, 0, 0.018].map(x => { const gS = new THREE.Group(); I.add(gS);
    const c = add(new THREE.Mesh(new THREE.ConeGeometry(0.0035, 0.006, 14), mSeta), 'seta_pressao', gS); c.rotation.x = Math.PI; c.position.y = -0.003;
    const h = add(new THREE.Mesh(new THREE.CylinderGeometry(0.0012, 0.0012, 0.007, 8), mSeta), 'seta_pressao', gS); h.position.y = 0.0035;
    gS.position.set(x, 0.0815, -0.006); return gS; });
  // atuador (haste) e ponte de contato
  const atu = new THREE.Group(); I.add(atu);
  const haste = add(new THREE.Mesh(new THREE.CylinderGeometry(0.0026, 0.0026, 0.0215, 14), M.haste), 'atuador', atu); haste.position.y = 0.06225;   // v3: topo 0,5 mm sob o diafragma (antes coplanar com ele; base igual)
  const ponte = add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.0035, 0.009), M.cobre), 'ponte_contato', atu); ponte.position.y = 0.05352;   // centro em repouso; base 0,05177 = topo dos contatos (0,0465) + 0,85 × 6,2 mm — ver definir()
  const molas = [-1, 1].map(sd => { const m = add(new THREE.Mesh(new THREE.TorusGeometry(0.004, 0.0008, 6, 14), M.haste), 'mola', atu); m.rotation.x = Math.PI / 2; m.position.set(sd * 0.012, 0.058, 0); return m; });
  // bloco isolante e contatos fixos (2), ligados aos fios
  const bloco = add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.006, 0.016), M.ceramica), 'bloco_isolante', I); bloco.position.y = 0.04;
  const cfix = [-1, 1].map(sd => { const m = add(new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.0038, 0.01), M.prata), 'contato_fixo', I); m.position.set(sd * 0.019, 0.0446, 0); return m; });   // topo em 0,0465; base 0,0427 (0,3 mm embutida no bloco: nada coplanar)
  // terminais: dos contatos fixos até as pontas da resistência
  const term = [-1, 1].map(sd => { const m = add(new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.0165, 0.006), M.cobre), 'terminal', I); m.position.set(sd * 0.019, 0.02925, 0); return m; });
  // resistência plana: fita em espiral plana (largura vertical 4 mm, espessura 0,7 mm), 3,25 voltas, r 21 → 72 mm, em y = 0,024
  const gR = (() => {
    const n = 420, voltas = 3.25, r0 = 0.021, r1 = 0.072, h = 0.004, e = 0.0007, y0 = 0.024;
    const pos = [], idx = [];
    for (let k = 0; k <= n; k++) {
      const u = k / n, a = u * voltas * Math.PI * 2, r = r0 + (r1 - r0) * u;
      const cx = Math.cos(a), cz = Math.sin(a);
      for (const [dr, dy] of [[-e / 2, -h / 2], [-e / 2, h / 2], [e / 2, h / 2], [e / 2, -h / 2]]) pos.push((r + dr) * cx, y0 + dy, (r + dr) * cz);
      if (k < n) { const b = k * 4; for (let f = 0; f < 4; f++) { const a0 = b + f, a1 = b + (f + 1) % 4, b0 = a0 + 4, b1 = a1 + 4; idx.push(a0, b0, a1, a1, b0, b1); } }
    }
    const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setIndex(idx); gg.computeVertexNormals(); return gg;
  })();
  const resist = add(new THREE.Mesh(gR, M.resist), 'resistencia', I);
  // ligação terminal → pontas da espiral (fitas curtas)
  const lig = (a, b) => { const v = V(...b).sub(V(...a)), m = add(new THREE.Mesh(new THREE.BoxGeometry(0.003, v.length(), 0.004), M.resist), 'resistencia_ligacao', I);
    m.position.copy(V(...a).add(V(...b)).multiplyScalar(0.5)); m.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize()); return m; };
  lig([0.019, 0.021, 0], [0.021, 0.024, 0.0005]); lig([-0.019, 0.021, 0], [-0.045, 0.024, 0.004]);
  // câmara de aquecimento: lâmina d'água (meio cilindro + face de corte), com cores por vértice (temperatura)
  const gA = new THREE.CylinderGeometry(0.0885, 0.0905, 0.026, 56, 6, false, Math.PI / 2, Math.PI); gA.translate(0, 0.0205, 0);
  const cA = new Float32Array(gA.attributes.position.count * 3); gA.setAttribute('color', new THREE.BufferAttribute(cA, 3));
  const agua = add(new THREE.Mesh(gA, M.agua), 'agua_camara', I); agua.castShadow = false; agua.renderOrder = 3;
  const gAf = new THREE.PlaneGeometry(0.177, 0.026, 28, 6); gAf.translate(0, 0.0205, 0.0002);
  const cAf = new Float32Array(gAf.attributes.position.count * 3); gAf.setAttribute('color', new THREE.BufferAttribute(cAf, 3));
  const aguaF = add(new THREE.Mesh(gAf, M.agua), 'agua_camara', I); aguaF.castShadow = false; aguaF.renderOrder = 3;
  // partículas de fluxo (determinísticas): caminho entrada → diafragma → descida lateral → espiral sobre a resistência → furos
  const NP = 140, rp = rngSem(41), part = [];
  const gP = new THREE.SphereGeometry(0.0022, 8, 6);
  const imP = new THREE.InstancedMesh(gP, M.particula, NP); imP.name = 'fluxo'; imP.frustumCulled = false; imP.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(NP * 3), 3); I.add(imP);
  for (let i = 0; i < NP; i++) part.push({ fase: rp(), dz: -(0.004 + 0.03 * rp()), da: rp() * Math.PI * 0.6, rr: rp() });
  const caminho = (u, p) => {   // u 0..1 ao longo do caminho; só a metade de trás (z < 0), visível no corte
    if (u < 0.15) { const k = u / 0.15; return [V(0, 0.115 - 0.035 * k, p.dz * 0.15), 0]; }                    // desce pela entrada
    if (u < 0.3) { const k = (u - 0.15) / 0.15; return [V(0.03 * k * Math.cos(p.da), 0.08, -Math.abs(0.03 * k * Math.sin(p.da)) - 0.003), 0]; }  // espalha no diafragma
    if (u < 0.45) { const k = (u - 0.3) / 0.15; const r = 0.03 + 0.045 * k; return [V(r * Math.cos(p.da), 0.08 - 0.045 * k, -Math.abs(r * Math.sin(p.da)) - 0.003), 0.05 * k]; }  // desce pela borda
    const k = (u - 0.45) / 0.55; const a = p.da + k * Math.PI * 1.2, r = 0.075 - 0.05 * k * p.rr;                // gira sobre a resistência e sai pelos furos
    return [V(r * Math.cos(a), 0.033 - 0.03 * k, -Math.abs(r * Math.sin(a)) - 0.003), 0.05 + 0.95 * k];
  };
  // seletor externo (v2): botão-alavanca pequeno e rente à casca, no lado +x (normal da casca ≈ (0,94; 0,34; 0))
  const sel = new THREE.Group(); sel.position.set(0.0835, 0.036, 0.0); sel.rotation.z = -0.35; g.add(sel);
  const selBase = add(new THREE.Mesh(new THREE.CylinderGeometry(0.0105, 0.0115, 0.006, 28), M.seletor), 'seletor', sel); selBase.rotation.z = Math.PI / 2; selBase.position.x = 0.002;
  const alavG = new THREE.Group(); alavG.position.x = 0.006; sel.add(alavG);
  const alav = add(new THREE.Mesh(new THREE.CapsuleGeometry(0.0034, 0.016, 4, 10), M.seletor), 'seletor', alavG); alav.position.set(0.0015, -0.008, 0);
  const ancoras = {
    diafragma: () => dia.localToWorld(V(0.018, 0.0, -0.01)), contatos: () => cfix[1].localToWorld(V(0, 0.003, 0)), contato_d: () => cfix[0].localToWorld(V(0, 0.003, 0)),
    resistencia: () => resist.localToWorld(V(-0.05, 0.024, -0.03)), entrada: () => ent.localToWorld(V(0, 0.012, 0)), atuador: () => haste.localToWorld(V(0, 0, 0)),
    espalhador: () => face.localToWorld(V(0.05, 0, 0)), saida: () => face.localToWorld(V(-0.04, 0, 0)), seletor: () => alav.localToWorld(V(0, 0, 0)),
    camara: () => agua.localToWorld(V(0.06, 0.02, -0.02)), braco: () => braco.localToWorld(V(0, 0.1, 0)), fios: () => g.localToWorld(V(0.016, 0.125, -0.1)),
    corpo: () => g.localToWorld(V(0.07, 0.06, 0.04)),
  };
  const corAgua = new THREE.Color(), cMet = new THREE.Color(0x9aa1a8), cQ = new THREE.Color(0xd2552c);
  function definir(e = {}) {
    const { corte = 0, vazao = 0, def = 0, contato = 0, energia = 0, calor = 0, seletor = 0, t = 0, mostrarInterior = null } = e;
    // casca da frente: some com o corte (transparência só durante a transição)
    // corte (v2): a metade da frente sai como uma tampa removida (desliza +z e sobe); some só no fim. Antes: transparência
    // (névoa branca na transição, reprovada no teste t02).
    const cs = corte * corte * (3 - 2 * corte);
    for (const m of [frente, espF]) { m.position.z = cs * 0.2; m.position.y = (m === espF ? 0.002 : 0) + cs * 0.16; }   // sai pelo alto do quadro
    M.plasticoFrente.opacity = 1; frente.visible = espF.visible = corte < 0.98; capD.visible = capE.visible = corte > 0.02;
    I.visible = mostrarInterior ?? corte > 0.02;
    // diafragma: deformação parabólica do centro (≤ 6 mm na escala real), bordas presas
    const p = gDia.attributes.position.array;
    for (let k = 0; k < p.length; k += 3) { const r = Math.hypot(posDia0[k], posDia0[k + 2]) / 0.031; p[k + 1] = posDia0[k + 1] - def * 0.0062 * (1 - r * r); }
    gDia.attributes.position.needsUpdate = true; gDia.computeVertexNormals();
    mSeta.opacity = Math.min(1, def * 2) * (vazao > 0.01 ? 1 : 0); setas.forEach((gS, i) => { gS.visible = mSeta.opacity > 0.01; gS.position.y = 0.0815 - 0.0012 * Math.sin(t * 6 + i * 2) - def * 0.002; });
    // sobrecurso com mola (v2): o atuador desce até 6,2 mm (def = 1); a ponte encosta nos contatos fixos com def = 0,85 (5,27 mm)
    // e, dali em diante, fica parada sobre eles enquanto a mola comprime. Contatos fechados ⇔ def ≥ 0,85 (mesma regra de
    // ciencia/modelo_chuveiro.py: LIMIAR_CONTATO).
    atu.position.y = -def * 0.0062;
    const desce = Math.min(def, 0.85) * 0.0062;                   // deslocamento real da ponte
    ponte.position.y = 0.05352 - desce + def * 0.0062;   // no referencial do atuador (que desce def·6,2 mm): ponte desce só `desce`
    molas.forEach(m => { m.scale.y = 1 - 3 * Math.max(0, def - 0.85); });
    // contato coerente: ponte encosta nos fixos (topo 0,0465) quando o atuador está todo embaixo
    // energia: realce discreto (emissivo baixo) nos condutores; nada corre pelo fio
    const en = Math.max(0, Math.min(1, energia));
    for (const m of [M.cobre, M.prata]) m.emissive.setRGB(0.32 * en, 0.2 * en, 0.04 * en);
    // resistência: cor térmica didática (cinza metálico → laranja), SEM brilho incandescente (abaixo do limiar do bloom)
    const k = Math.max(0, Math.min(1, calor));
    M.resist.color.copy(cMet).lerp(cQ, k * 0.85); M.resist.metalness = 0.85 - 0.5 * k; M.resist.emissive.setRGB(0.12 * k, 0.03 * k, 0.0);
    // água da câmara: entra fria por cima e aquece ao descer junto da resistência
    const pa = gA.attributes.position.array, pf = gAf.attributes.position.array;
    const pinta = (ps, cs) => { for (let i = 0; i < ps.length; i += 3) { const y = (ps[i + 1] - 0.0075) / 0.026, r = Math.hypot(ps[i], ps[i + 2]) / 0.09;
      corAgua.copy(corTemperatura(k * (0.55 + 0.45 * (1 - y)) * (0.8 + 0.2 * r))); cs[i] = corAgua.r; cs[i + 1] = corAgua.g; cs[i + 2] = corAgua.b; } };
    pinta(pa, cA); pinta(pf, cAf); gA.attributes.color.needsUpdate = true; gAf.attributes.color.needsUpdate = true;
    agua.visible = aguaF.visible = vazao > 0.01 || e.cheia;
    M.agua.opacity = 0.5 * Math.min(1, (vazao > 0.01 || e.cheia) ? 1 : 0);
    // partículas de fluxo
    let n = 0; const m4 = new THREE.Matrix4(), c = new THREE.Color();
    if (vazao > 0.01) for (let i = 0; i < NP; i++) {
      if (part[i].rr > vazao * 1.0 + 0.05) continue;
      const u = (t * 0.12 * (0.6 + 0.4 * vazao) + part[i].fase) % 1;   // marcadores ILUSTRATIVOS: 0,32 era rápido demais na tela (detector de velocidade)
      const [pp, aq] = caminho(u, part[i]);
      m4.makeTranslation(pp.x, pp.y, pp.z); imP.setMatrixAt(n, m4); imP.setColorAt(n, c.copy(corTemperatura(k * aq))); n++;
    }
    imP.count = n; imP.instanceMatrix.needsUpdate = true; if (imP.instanceColor) imP.instanceColor.needsUpdate = true;
    // seletor: −35° (verão) … +35° (inverno)
    alavG.rotation.x = (seletor - 0.5) * 1.6;      // ±46°: verão (trás) … inverno (frente)
  }
  definir({});
  return { grupo: g, ancoras, definir, materiais: M, alturaEspalhador: 0.0, raioEspalhador: 0.0915 };
}
