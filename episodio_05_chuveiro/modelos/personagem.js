// EP05 v6 — personagem expressivo com ESQUELETO HIERÁRQUICO (código novo do EP05; nenhum recurso de terceiros).
// v6 (revisão estrutural pedida pelo proprietário; diagnóstico em docs/v6/01_diagnostico.md):
//   · as malhas são filhas dos ossos de modelos/rig.js (antes eram cápsulas soltas no mundo, recalculadas uma a uma);
//   · braços e pernas por IK de 2 ossos com polo e limites; mãos com orientação controlada (contato com objetos);
//   · dedos com duas falanges (pegada); tronco em duas partes (lombar e peito) para curvar sem quebrar;
//   · cabeça e olhos com alvos independentes (os olhos lideram; piscadas vêm da camada de atuação).
// O estilo (proporções, cores, rosto, cabelo) é o da v5 — o rosto foi mantido como estava (aprovado na folha t01).
// A v5 está preservada em modelos/historico/personagem_v5.js e na tag git ep05-previa-v5.
//
// Convenções: metros, y para cima; com yaw = 0 o personagem olha para +z. Lado DIREITO = −x local. Índice 0 = direito.
// API: criarPersonagem(THREE, variante) → { grupo, posar(estado), ancoras, D, s, V, materiais, esqueleto, diag }
//   estado = { pose: {...} (ver atuacao.js: posePadrao), rosto: {...}, olhar: [x,y,z]|null, choque: 0..1, t }
import { criarEsqueleto, criarSolver, LIMITES } from './rig.js';

export const ROSTO_NEUTRO = {
  palpebra: 0.08, sorriso: 0.45, boca: 0, bocaForma: 'O', sobrancelha: [0, 0], sobrancelhaAng: [0, 0], pupila: 1, arrepio: 0,
};

function cap(THREE, r, L, mat, seg = 16) {     // cápsula com eixo +y, centrada, comprimento total L
  const g = new THREE.CapsuleGeometry(r, Math.max(0.001, L - 2 * r), 6, seg);
  const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; return m;
}

export const VARIANTES = {
  banhista: { altura: 1.72, pele: 0xb07a55, cabelo: 0x1f1612, roupa: 'bermuda', bermuda: 0x2a9d8f, ombro: 1.0, cabeloTipo: 'mechas' },
  eletricista: { altura: 1.76, pele: 0xd8a07c, cabelo: 0x4a3426, roupa: 'uniforme', camisa: 0x2f4b7c, calca: 0x2b2f3a, faixa: 0xd9dde3,
                 bone: 0x22344f, sapato: 0x2a2320, ombro: 1.0, cabeloTipo: 'curto' },
};

// gestos de dedos (rad por falange: [proximal, distal] × 4 dedos) e direção do polegar no referencial da mão
// (−y = dedos; +z = lado do polegar; ±x = palma/dorso). A camada de atuação interpola os números (nada em degrau).
export const GESTOS = {
  relaxada: { dedos: [[0.35, 0.3], [0.42, 0.35], [0.5, 0.4], [0.58, 0.45]], polegar: [0.25, -0.75, 0.6] },
  aberta:   { dedos: [[0.08, 0.05], [0.06, 0.05], [0.08, 0.05], [0.12, 0.08]], polegar: [0.1, -0.55, 0.85] },
  segura:   { dedos: [[1.15, 1.0], [1.2, 1.05], [1.25, 1.05], [1.3, 1.1]], polegar: [0.75, -0.55, 0.35] },
  punho:    { dedos: [[1.55, 1.45], [1.6, 1.5], [1.6, 1.5], [1.6, 1.5]], polegar: [0.8, -0.35, 0.45] },
  polegar:  { dedos: [[1.55, 1.45], [1.6, 1.5], [1.6, 1.5], [1.6, 1.5]], polegar: [0.0, 0.15, 1.0] },
  apontar:  { dedos: [[0.05, 0.03], [1.55, 1.45], [1.6, 1.5], [1.6, 1.5]], polegar: [0.7, -0.4, 0.5] },
  esfrega:  { dedos: [[0.25, 0.2], [0.25, 0.2], [0.28, 0.22], [0.3, 0.25]], polegar: [0.2, -0.6, 0.7] },
};

export function criarPersonagem(THREE, variante = 'banhista', extra = {}) {
  const V = Object.assign({}, VARIANTES[variante] || variante, extra);
  const s = V.altura / 1.72, KH = 1.32;
  const M = (c, r = 0.7, extraM = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: 0 }, extraM));
  const Mt = {
    pele: M(V.pele, 0.55), cabelo: M(V.cabelo, 0.6), branco: M(0xf7f5f0, 0.25), pupila: M(0x1d1a19, 0.2),
    brilho: new THREE.MeshBasicMaterial({ color: 0xffffff }), bocaDentro: M(0x5a1f1d, 0.7), lingua: M(0xc0505a, 0.6), dente: M(0xfaf8f2, 0.35),
    labio: M(new THREE.Color(V.pele).lerp(new THREE.Color(0x7a2a24), 0.55).getHex(), 0.6),
    bochecha: M(new THREE.Color(V.pele).lerp(new THREE.Color(0xe0706a), 0.32).getHex(), 0.7),
    bermuda: M(V.bermuda ?? 0x2a9d8f, 0.75), camisa: M(V.camisa ?? 0x2f4b7c, 0.8), calca: M(V.calca ?? 0x2b2f3a, 0.82),
    faixa: M(V.faixa ?? 0xd9dde3, 0.4), bone: M(V.bone ?? 0x22344f, 0.7), sapato: M(V.sapato ?? 0x2a2320, 0.5),
  };
  const uni = V.roupa === 'uniforme';
  const roupaTronco = uni ? Mt.camisa : Mt.pele, roupaBraco = uni ? Mt.camisa : Mt.pele, roupaPerna = uni ? Mt.calca : Mt.pele, pe = uni ? Mt.sapato : Mt.pele;
  const D = { quadril: 0.1 * s, coxa: 0.37 * s, canela: 0.36 * s, tornozelo: 0.07 * s, tronco: 0.46 * s, ombro: 0.185 * s * V.ombro,
              braco: 0.27 * s, antebraco: 0.25 * s, mao: 0.09 * s, rh: 0.112 * s * KH };
  D.yQuadril = D.tornozelo + (D.coxa + D.canela) * 0.96;   // joelhos levemente flexionados (postura relaxada; a perna alcança o chão com o peso transferido)
  const g = new THREE.Group(); g.name = 'personagem';
  const E = criarEsqueleto(THREE, D, s); g.add(E.raiz);
  const SV = criarSolver(THREE, D, s, E);
  const pres = (osso, m, x = 0, y = 0, z = 0, nome = 'personagem') => { m.name = nome; m.position.set(x, y, z); osso.add(m); return m; };
  const torno = (pts, sx, sz) => { const gg = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r * s, y * s)), 40); gg.scale(sx, 1, sz); gg.computeVertexNormals(); return gg; };

  // ---------- tronco em duas partes (pontos SEMPRE de baixo para cima: normais para fora) ----------
  const ptsAbd = (uni ? [[0.15, -0.12], [0.158, -0.05], [0.15, 0.04]] : [[0.146, 0.02], [0.15, 0.04]]).concat([[0.142, 0.14], [0.148, 0.24], [0.14, 0.28], [0.001, 0.3]]   /* topo do abdômen DENTRO do peito (sem faixa de superfícies coincidentes) */);
  const ptsPeito = [[0.001, -0.05], [0.13, -0.045], [0.15, -0.03], [0.152, 0.01], [0.168, 0.1], [0.17, 0.17], [0.155, 0.215], [0.115, 0.25], [0.06, 0.275], [0.001, 0.282]];
  const abd = pres(E.lombar, new THREE.Mesh(torno(ptsAbd, 1.2, 0.74), roupaTronco)); abd.castShadow = abd.receiveShadow = true;
  const torax = pres(E.peito, new THREE.Mesh(torno(ptsPeito, 1.2, 0.74), roupaTronco)); torax.castShadow = torax.receiveShadow = true;
  if (!uni) {
    const pb = [[0.001, -0.11], [0.15, -0.1], [0.172, -0.06], [0.168, 0.0], [0.158, 0.06], [0.146, 0.09]];
    const b = pres(E.pelve, new THREE.Mesh(torno(pb, 1.2, 0.78), Mt.bermuda), 0, 0.06 * s, 0); b.castShadow = b.receiveShadow = true;
    // v6: marcas de FRENTE (leitura da orientação na silhueta): cós mais escuro, cordão com laço na frente e umbigo
    Mt.cos = M(new THREE.Color(V.bermuda ?? 0x2a9d8f).multiplyScalar(0.72).getHex(), 0.7); Mt.cordao = M(0xf2efe6, 0.6); Mt.umbigo = M(new THREE.Color(V.pele).multiplyScalar(0.55).getHex(), 0.8);
    const gC = new THREE.TorusGeometry(0.146 * s, 0.012 * s, 8, 40); gC.rotateX(Math.PI / 2); gC.scale(1.2, 1, 0.78);
    pres(E.pelve, new THREE.Mesh(gC, Mt.cos), 0, 0.06 * s + 0.085 * s, 0);
    for (const sd of [-1, 1]) { const c = pres(E.pelve, cap(THREE, 0.0045 * s, 0.075 * s, Mt.cordao, 8), sd * 0.012 * s, 0.06 * s + 0.05 * s, 0.116 * s); c.rotation.z = sd * 0.18; c.rotation.x = 0.12; }
    const nd = pres(E.pelve, new THREE.Mesh(new THREE.SphereGeometry(0.009 * s, 10, 8), Mt.cordao), 0, 0.06 * s + 0.088 * s, 0.118 * s);
    const umb = pres(E.lombar, new THREE.Mesh(new THREE.SphereGeometry(0.011 * s, 10, 8), Mt.umbigo), 0, 0.12 * s, 0.103 * s); umb.scale.set(1, 1.3, 0.5);
  } else {
    const pel = pres(E.pelve, new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), Mt.calca)); pel.scale.set(0.15 * s, 0.085 * s, 0.085 * s);
    // barra da camisa com vivo, com folga sobre a calça (Manual A10)
    const gF = new THREE.TorusGeometry(0.153 * s, 0.009 * s, 6, 40); gF.rotateX(Math.PI / 2); gF.scale(1.12 * 1.02, 1, 0.68 * 1.06);
    pres(E.peito, new THREE.Mesh(gF, Mt.faixa), 0, 0.09 * s, 0);
    const gB = new THREE.TorusGeometry(0.152 * s, 0.012 * s, 6, 40); gB.rotateX(Math.PI / 2); gB.scale(1.2, 1, 0.76);
    pres(E.lombar, new THREE.Mesh(gB, Mt.camisa), 0, -0.1 * s, 0);
  }
  pres(E.pescoco, cap(THREE, 0.05 * s, 0.13 * s, Mt.pele, 14), 0, 0.07 * s, 0.005 * s);
  // ---------- braços e mãos ----------
  const dedos = [], polegares = [];
  for (let i = 0; i < 2; i++) {
    const sd = i ? 1 : -1;
    pres(E.braco[i], new THREE.Mesh(new THREE.SphereGeometry(0.052 * s, 18, 12), roupaBraco));
    pres(E.braco[i], cap(THREE, 0.052 * s, D.braco + 0.094 * s, roupaBraco, 18), 0, -D.braco / 2, 0);
    pres(E.antebraco[i], new THREE.Mesh(new THREE.SphereGeometry(0.043 * s, 14, 10), roupaBraco));
    pres(E.antebraco[i], cap(THREE, 0.045 * s, D.antebraco + 0.06 * s, uni ? Mt.camisa : Mt.pele, 18), 0, -(D.antebraco + 0.01 * s) / 2, 0);
    if (uni) { const pu = pres(E.antebraco[i], new THREE.Mesh(new THREE.CylinderGeometry(0.049 * s, 0.049 * s, 0.02 * s, 18), Mt.faixa), 0, -D.antebraco + 0.025 * s, 0); pu.castShadow = true; }
    // palma: espessura em x (normal da palma = −sd·x, voltada para o corpo com o braço solto), largura em z, comprimento em −y
    const palma = pres(E.mao[i], new THREE.Mesh(new THREE.SphereGeometry(1, 18, 14), Mt.pele), 0, -0.04 * s, 0); palma.scale.set(0.022 * s, 0.05 * s, 0.043 * s); palma.castShadow = true;
    const dd = [];
    for (let k = 0; k < 4; k++) {
      const r = (k === 3 ? 0.0085 : 0.0098) * s, esc = k === 3 ? 0.8 : (k === 1 ? 1.06 : 1), L1 = 0.029 * s * esc, L2 = 0.024 * s * esc;
      const j1 = new THREE.Group(); j1.position.set(0, -0.08 * s, (1.5 - k) * 0.0215 * s); E.mao[i].add(j1);
      pres(j1, cap(THREE, r, L1 + r, Mt.pele, 10), 0, -L1 / 2, 0);
      const j2 = new THREE.Group(); j2.position.set(0, -L1, 0); j1.add(j2);
      pres(j2, cap(THREE, r * 0.95, L2 + r, Mt.pele, 10), 0, -L2 / 2, 0);
      dd.push({ j1, j2 });
    }
    dedos.push(dd);
    const jp = new THREE.Group(); jp.position.set(-sd * 0.006 * s, -0.022 * s, 0.03 * s); E.mao[i].add(jp);
    const pol = pres(jp, cap(THREE, 0.0125 * s, 0.055 * s, Mt.pele, 10), 0, 0.0215 * s, 0);
    polegares.push(jp);
  }
  // ---------- pernas ----------
  for (let i = 0; i < 2; i++) {
    pres(E.coxa[i], cap(THREE, 0.082 * s, D.coxa + 0.07 * s, roupaPerna, 18), 0, -D.coxa / 2, 0);
    pres(E.canela[i], cap(THREE, 0.062 * s, D.canela + 0.04 * s, roupaPerna, 18), 0, -D.canela / 2, 0);
    const mp = new THREE.Mesh(new THREE.CapsuleGeometry(0.045 * s, 0.15 * s, 4, 12), pe); mp.geometry.rotateX(Math.PI / 2); mp.geometry.scale(1.05, 0.7, 1); mp.castShadow = mp.receiveShadow = true;
    pres(E.pe[i], mp, 0, -0.04 * s, 0.05 * s);
    if (!uni) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * s, 0.094 * s, 0.2 * s, 24, 1, true), Mt.bermuda); b.castShadow = b.receiveShadow = true; pres(E.coxa[i], b, 0, -0.1 * s, 0); }
  }
  // acessório opcional: toalha sobre os ombros (P26–P28: ele interrompeu o banho). Presa ao peito: acompanha o tronco.
  const toalha = new THREE.Group(); toalha.name = 'toalha_ombros'; toalha.visible = false; E.peito.add(toalha);
  { const mt = M(0xe07a5f, 0.85);
    const costas = new THREE.Mesh(new THREE.BoxGeometry(0.40 * s, 0.05 * s, 0.03 * s), mt); costas.position.set(0, 0.25 * s, -0.075 * s); costas.rotation.x = -0.5; toalha.add(costas);
    for (const sd of [-1, 1]) {
      const omb = new THREE.Mesh(new THREE.BoxGeometry(0.1 * s, 0.026 * s, 0.17 * s), mt); omb.position.set(sd * 0.1 * s, 0.262 * s, 0.0); omb.rotation.z = sd * 0.25; toalha.add(omb);
      const aba = new THREE.Mesh(new THREE.BoxGeometry(0.095 * s, 0.30 * s, 0.024 * s), mt); aba.position.set(sd * 0.085 * s, 0.11 * s, 0.13 * s); aba.rotation.set(-0.16, 0, sd * 0.06); toalha.add(aba);
    }
    toalha.traverse(o => { if (o.isMesh) { o.name = 'toalha_ombros'; o.castShadow = true; } }); }
  const P = { cabeca: new THREE.Mesh(new THREE.SphereGeometry(1, 36, 28), Mt.pele) }; P.cabeca.castShadow = true; P.cabeca.name = 'personagem';

  // ---------- cabeça e rosto (posições em unidades de rh, no referencial da cabeça) ----------
  const rh = D.rh;
  const H = new THREE.Group(); H.name = 'cabeca'; E.cabeca.add(H);   // tudo do rosto é filho de H (gira junto com a cabeça)
  const hAdd = (m, nome = 'personagem') => { H.add(m); m.name = nome; return m; };
  const cabecaMalha = P.cabeca; H.add(cabecaMalha); cabecaMalha.scale.set(0.9 * rh, 1.0 * rh, 0.94 * rh);
  const olhos = [0, 1].map(i => {
    const sd = i ? 1 : -1, o = new THREE.Group(); o.position.set(sd * 0.34 * rh, 0.08 * rh, 0.78 * rh); H.add(o);
    const branco = new THREE.Mesh(new THREE.SphereGeometry(0.2 * rh, 22, 16), Mt.branco); branco.scale.set(0.95, 1.15, 0.6); branco.name = 'personagem'; o.add(branco);
    const pup = new THREE.Mesh(new THREE.SphereGeometry(0.1 * rh, 16, 12), Mt.pupila); pup.scale.set(1, 1.15, 0.5); pup.name = 'personagem'; o.add(pup);
    const bri = new THREE.Mesh(new THREE.SphereGeometry(0.025 * rh, 8, 6), Mt.brilho); bri.name = 'personagem'; o.add(bri);
    // pálpebra superior e inferior: calotas de pele um pouco maiores que o olho, giradas para cobrir
    const ps = new THREE.Mesh(new THREE.SphereGeometry(0.212 * rh, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2), Mt.pele); ps.scale.set(0.97, 1.17, 0.66); ps.name = 'personagem';
    const pi = new THREE.Mesh(new THREE.SphereGeometry(0.21 * rh, 22, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), Mt.pele); pi.scale.set(0.97, 1.16, 0.65); pi.name = 'personagem';
    const ps0 = new THREE.Group(), pi0 = new THREE.Group(); ps0.add(ps); pi0.add(pi); o.add(ps0, pi0);
    return { o, branco, pup, bri, ps0, pi0 };
  });
  const sobr = [0, 1].map(() => hAdd(cap(THREE, 0.045 * rh, 0.4 * rh, Mt.cabelo, 10)));
  const nariz = hAdd(new THREE.Mesh(new THREE.SphereGeometry(0.13 * rh, 16, 12), Mt.pele)); nariz.position.set(0, -0.12 * rh, 0.93 * rh); nariz.scale.set(0.9, 0.8, 0.9);
  const orelhas = [0, 1].map(i => { const m = hAdd(new THREE.Mesh(new THREE.SphereGeometry(0.17 * rh, 14, 10), Mt.pele)); m.position.set((i ? 1 : -1) * 0.88 * rh, 0.0, -0.02 * rh); m.scale.set(0.45, 1, 0.75); return m; });
  const boch = [0, 1].map(i => { const m = hAdd(new THREE.Mesh(new THREE.SphereGeometry(0.14 * rh, 14, 10), Mt.bochecha)); m.position.set((i ? 1 : -1) * 0.5 * rh, -0.24 * rh, 0.7 * rh); m.scale.set(0.85, 0.6, 0.4); return m; });
  // boca: arco (sorriso/tristeza) + interior que abre (forma O ou D) + dentes superiores
  const arco = hAdd(new THREE.Mesh(new THREE.TorusGeometry(0.26 * rh, 0.035 * rh, 8, 28, Math.PI * 0.75), Mt.labio));
  const interior = hAdd(new THREE.Mesh(new THREE.SphereGeometry(0.2 * rh, 22, 16), Mt.bocaDentro));
  const lingua = hAdd(new THREE.Mesh(new THREE.SphereGeometry(0.11 * rh, 14, 10), Mt.lingua));
  const dentes = hAdd(new THREE.Mesh(new THREE.CylinderGeometry(0.15 * rh, 0.15 * rh, 0.045 * rh, 20, 1, false, -Math.PI * 0.35, Math.PI * 0.7), Mt.dente));   // faixa curva, por trás do lábio
  const labioO = hAdd(new THREE.Mesh(new THREE.TorusGeometry(0.2 * rh, 0.035 * rh, 8, 28), Mt.labio));
  // cabelo: calota + mechas que se erguem com `arrepio`
  // cabelo (v2): calota com a borda da frente ALTA (testa e sobrancelhas livres) e cachos curtos distribuídos por pontos de
  // Fibonacci (cobertura uniforme, sem acaso) acima da linha do cabelo
  const calota = hAdd(new THREE.Mesh(new THREE.SphereGeometry(1.0, 32, 18, 0, Math.PI * 2, 0, Math.PI * 0.5), Mt.cabelo));
  calota.scale.set(0.96 * rh, 1.04 * rh, 1.0 * rh); calota.position.set(0, 0.1 * rh, -0.05 * rh); calota.rotation.x = -0.62;
  const mechas = [];
  if (V.cabeloTipo === 'mechas') {
    const N = 70, ga = Math.PI * (3 - Math.sqrt(5));
    for (let k = 0; k < N; k++) {
      const y = 1 - (k + 0.5) / N, rr = Math.sqrt(1 - y * y), az = k * ga, dx = Math.cos(az) * rr, dz = Math.sin(az) * rr;
      const lim = -0.15 + 0.77 * Math.max(0, dz);      // linha do cabelo: na frente só acima de y 0,62; atrás desce até −0,15
      if (y < lim) continue;
      const m = hAdd(new THREE.Mesh(new THREE.SphereGeometry(0.15 * rh, 10, 8), Mt.cabelo));
      mechas.push({ m, dir: [dx, y, dz] });
    }
  }
  let bone = null;
  if (V.roupa === 'uniforme') {
    bone = hAdd(new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), Mt.bone));
    bone.scale.set(1.08 * rh, 0.92 * rh, 1.1 * rh); bone.position.set(0, 0.16 * rh, -0.02 * rh); bone.rotation.x = -0.2; calota.visible = false;
    const aba = new THREE.Mesh(new THREE.CylinderGeometry(0.62 * rh, 0.62 * rh, 0.05 * rh, 28, 1, false, -Math.PI / 2, Math.PI), Mt.bone);
    aba.name = 'personagem'; aba.position.set(0, 0.3 * rh, 0.72 * rh); aba.scale.set(1.05, 1, 0.75); aba.rotation.x = 0.05; H.add(aba);
  }

  const v3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const ancoras = {}, diag = {};
  const X = v3(1, 0, 0), Y = v3(0, 1, 0), Z = v3(0, 0, 1);
  const eul = (o, p, yw, r) => o.quaternion.setFromEuler(new THREE.Euler(p, yw, r, 'YXZ'));
  const arr = (v) => (v && v.isVector3) ? v.clone() : (Array.isArray(v) ? v3(...v) : null);

  // estado.pose (todos opcionais; ver atuacao.js):
  //   raiz {x, z, yaw}; pelve {dx, dy, dz (referencial do corpo), pitch, yaw, roll}; coluna {flexao, lateral, torcao};
  //   clav [{elev, prot}]x2; pescoco/cabeca {yaw, pitch, roll} (somados ao olhar); olharCabeca [x,y,z] + pesoCabeca;
  //   bracos [{alvo, polo, orient(Quaternion|null), flexPunho}]x2; pes [{x, z, yaw, y, pitch}]x2;
  //   maos [{dedos: [[p,d]x4], polegar: [x,y,z]}]x2; respira (0..1 fase já calculada → deslocamento)
  function posar(estado = {}) {
    const p = estado.pose || {}, rosto = Object.assign({}, ROSTO_NEUTRO, estado.rosto || {}), t = estado.t ?? 0, ch = estado.choque ?? 0;
    toalha.visible = !!estado.toalha;
    // raiz
    const rz = p.raiz || { x: 0, z: 0, yaw: 0 };
    E.raiz.position.set(rz.x, 0, rz.z); E.raiz.rotation.set(0, rz.yaw, 0);
    const pv = p.pelve || {};
    E.pelve.position.set(pv.dx ?? 0, D.yQuadril + (pv.dy ?? 0), pv.dz ?? 0); eul(E.pelve, pv.pitch ?? 0, pv.yaw ?? 0, pv.roll ?? 0);
    // alcance das pernas: com a base larga (meio de um passo lateral) a pelve na altura de pé não alcança os dois pés e o IK
    // arrastaria o pé plantado. A pelve baixa o necessário (joelhos flexionam), função contínua das posições → sem salto.
    if (p.pes) {
      E.raiz.updateMatrixWorld(true); let baixa = 0; const Lm = (D.coxa + D.canela) * LIMITES.alcance * 0.995;
      for (let i = 0; i < 2; i++) { const pe = p.pes[i]; if (!pe) continue;
        const q = SV.pMundo(E.coxa[i]), dh = Math.hypot(q.x - pe.x, q.z - pe.z), dv = q.y - ((pe.y ?? 0) + D.tornozelo);
        if (dh < Lm) baixa = Math.max(baixa, dv - Math.sqrt(Lm * Lm - dh * dh)); }
      if (baixa > 0) E.pelve.position.y -= baixa;
    }
    const cl = p.coluna || {}, fl = cl.flexao ?? 0, la = cl.lateral ?? 0, to = cl.torcao ?? 0, resp = p.respira ?? 0;
    eul(E.lombar, fl * 0.55, to * 0.4, la * 0.5); eul(E.peito, fl * 0.45 - resp * 0.02, to * 0.6, la * 0.5);
    torax.scale.set(1 + resp * 0.012, 1, 1 + resp * 0.02);   // respiração só na malha do tórax (escalar o osso escalaria braços e cabeça)
    for (let i = 0; i < 2; i++) { const c = (p.clav || [])[i] || {}, sd = i ? 1 : -1; eul(E.clav[i], 0, -sd * (c.prot ?? 0), sd * ((c.elev ?? 0) + resp * 0.02)); }
    E.raiz.updateMatrixWorld(true);
    // cabeça: olhar (peso) + deslocamentos; 40 % no pescoço, 60 % na cabeça; limites anatômicos
    let hy = 0, hp = 0, hr = 0;
    // pureza: a direção do olhar é medida com pescoço e cabeça em repouso (sem herdar a rotação do quadro anterior)
    E.pescoco.quaternion.identity(); E.cabeca.quaternion.identity(); E.raiz.updateMatrixWorld(true);
    if (p.olharCabeca) {
      const alvo = arr(p.olharCabeca), cabW = SV.pMundo(E.cabeca), loc = E.peito.worldToLocal(alvo.clone()).sub(E.peito.worldToLocal(cabW.clone()));
      const yaw = Math.atan2(loc.x, loc.z), pit = -Math.atan2(loc.y, Math.hypot(loc.x, loc.z)), w = p.pesoCabeca ?? 0.75;
      hy = yaw * w; hp = pit * w;
    }
    const hc = p.cabeca || {};
    hy = Math.max(-1.2, Math.min(1.2, hy + (hc.yaw ?? 0))); hp = Math.max(-0.7, Math.min(0.7, hp + (hc.pitch ?? 0))); hr = Math.max(-0.35, Math.min(0.35, hr + (hc.roll ?? 0)));
    eul(E.pescoco, hp * 0.4, hy * 0.4, hr * 0.4); eul(E.cabeca, hp * 0.6, hy * 0.6, hr * 0.6);
    E.raiz.updateMatrixWorld(true);
    // pernas (pés plantados no mundo)
    const fwd = v3(Math.sin(rz.yaw), 0, Math.cos(rz.yaw)), lat = v3(Math.cos(rz.yaw), 0, -Math.sin(rz.yaw));
    diag.pernas = [0, 1].map(i => {
      const pp = (p.pes || [])[i] || { x: rz.x + (i ? 1 : -1) * (D.quadril + 0.02 * s) * lat.x, z: rz.z + (i ? 1 : -1) * (D.quadril + 0.02 * s) * lat.z, yaw: rz.yaw };
      return SV.perna(i, pp);
    });
    // braços
    diag.bracos = [0, 1].map(i => {
      const b = (p.bracos || [])[i] || {};
      return SV.braco(i, { alvo: arr(b.alvo), polo: arr(b.polo), orient: b.orient || null, flexPunho: b.flexPunho, torcao: b.torcao }, fwd, lat);
    });
    // dedos e polegar
    for (let i = 0; i < 2; i++) {
      const sd = i ? 1 : -1, m = (p.maos || [])[i] || GESTOS.relaxada, dg = m.dedos || GESTOS.relaxada.dedos;
      dedos[i].forEach((f, k) => { f.j1.rotation.set(0, 0, -sd * dg[k][0]); f.j2.rotation.set(0, 0, -sd * dg[k][1]); });
      const pd = m.polegar || GESTOS.relaxada.polegar, dir = v3(-sd * pd[0], pd[1], pd[2]).normalize();
      polegares[i].quaternion.setFromUnitVectors(Y, dir);
    }
    E.raiz.updateMatrixWorld(true);
    const H_ = SV.pMundo(E.cabeca);
    // ---------- rosto ----------
    const e = Object.assign({}, rosto, { olhar: estado.olhar ? arr(estado.olhar) : null });
    // ---------- rosto ----------
    const abre = Math.max(0, Math.min(1, e.boca)), sor = e.sorriso, forma = e.bocaForma;
    olhos.forEach((O, i) => {
      const sd = i ? 1 : -1, sus = Math.max(0, 1 - e.pupila) * 1.6;      // susto arregala (olho maior)
      O.o.scale.setScalar(1 + 0.18 * sus);
      // pupila: olha para o ponto (no referencial da cabeça) ou à frente
      let px = 0, py = 0;
      if (e.olhar) {
        H.updateMatrixWorld(true);
        const loc = H.worldToLocal(e.olhar.clone()); const d = loc.sub(O.o.position).normalize();
        px = Math.tanh(d.x * 2.2); py = Math.tanh(d.y * 2.2);   // v6: saturação suave (antes cortava em ±1)
      }
      // profundidades (no grupo do olho): branco até 0,12·rh; pupila até 0,13·rh; pálpebra fechada em 0,14·rh → a pálpebra
      // fechada cobre a pupila e o brilho (nada atravessa).
      O.pup.position.set(px * 0.07 * rh, py * 0.07 * rh, 0.08 * rh); O.pup.scale.set(e.pupila, 1.15 * e.pupila, 0.5);
      O.bri.position.set(px * 0.07 * rh + 0.04 * rh, py * 0.07 * rh + 0.06 * rh, 0.11 * rh);
      // pálpebra superior = calota do hemisfério de cima: rotação −π/2 (atrás do olho) = aberto; 0 = meio fechado; +π/2 = fechado
      const pa = Math.max(-0.08, Math.min(1, e.palpebra - 0.15 * sus));
      O.ps0.rotation.x = -Math.PI / 2 + Math.PI * pa;
      // pálpebra inferior = calota de baixo: +π/2 = recolhida (aberto); o sorriso a empurra para cima (olhos "sorrindo")
      O.pi0.rotation.x = Math.PI / 2 - (Math.PI / 2) * (0.08 + 0.4 * Math.max(0, sor));
    });
    sobr.forEach((m, i) => {
      const sd = i ? 1 : -1, alt = e.sobrancelha[i] ?? 0, ang = e.sobrancelhaAng[i] ?? 0;
      m.position.set(sd * 0.35 * rh, (0.42 + 0.12 * alt) * rh, 0.84 * rh);
      m.rotation.set(0, 0, Math.PI / 2 + sd * (0.12 - 0.42 * ang));    // ang + : ponta interna sobe (preocupado)
    });
    // arco da boca (v2): o ponto médio fica SEMPRE na altura da boca (−0,44·rh) e na superfície da face; sorriso (+) = U,
    // tristeza (−) = ∩. O arco inclina com a face (rotação x) para não entrar na cabeça.
    const k = Math.abs(sor), sx = 0.7 + 0.35 * k, sy = 0.3 + 0.7 * k, R0 = 0.26 * rh;
    arco.scale.set(sx, sy, 1);
    arco.rotation.set(sor >= 0 ? -0.35 : -0.15, 0, sor >= 0 ? Math.PI + Math.PI * 0.125 : Math.PI * 0.125);
    arco.position.set(0, sor >= 0 ? -0.44 * rh + R0 * sy : -0.44 * rh - R0 * sy, sor >= 0 ? 0.86 * rh : 0.84 * rh);
    arco.visible = !(abre > 0.15 && forma === 'O');
    const ehO = forma === 'O';
    interior.visible = abre > 0.12;
    interior.position.set(0, -0.47 * rh - 0.04 * rh * abre, 0.8 * rh);
    interior.scale.set(ehO ? 0.38 + 0.45 * abre : 0.4 + 0.55 * abre, ehO ? 0.38 + 0.5 * abre : 0.08 + 0.55 * abre, 0.42);
    labioO.visible = ehO && abre > 0.15; labioO.position.set(0, -0.47 * rh - 0.04 * rh * abre, 0.87 * rh);
    labioO.scale.set((0.38 + 0.45 * abre) * 0.98, (0.38 + 0.5 * abre) * 0.98, 1); labioO.rotation.x = -0.2;
    lingua.visible = abre > 0.3; lingua.position.set(0, -0.55 * rh - 0.08 * rh * abre, 0.83 * rh); lingua.scale.set(ehO ? 0.8 : 1.0, 0.45 * abre, 0.5);
    dentes.visible = !ehO && abre > 0.15; dentes.position.set(0, -0.43 * rh, 0.73 * rh); dentes.rotation.set(0.15, 0, 0);
    boch.forEach(b => { b.scale.set(0.85, 0.6 + 0.2 * Math.max(0, sor), 0.4); });
    // cabelo
    for (const { m, dir } of mechas) {
      const ar = Math.max(0, Math.min(1, e.arrepio));
      const d = v3(dir[0] * 0.95, dir[1] + ar * 0.55 * (1 - dir[1]), dir[2]).normalize();     // arrepio: as mechas giram para cima
      m.position.copy(d).multiplyScalar(rh * (0.98 + 0.12 * ar)).add(v3(0, 0.04 * rh, -0.03 * rh));
      m.quaternion.setFromUnitVectors(v3(0, 1, 0), d);
      m.scale.set(1, 1 + 1.6 * ar, 1);
    }
    ancorar();
    // clarão do choque: emissivo frio fraco no contorno (pele) — só no defeito
    const flash = 0.3 * Math.max(0, ch);   // v6: brilho leve e contínuo no envelope (a oscilação a 40 rad/s piscava e, em close, a pele inteira mudava de tom num quadro)
    Mt.pele.emissive.setRGB(0.1 * flash, 0.11 * flash, 0.16 * flash);
  }
  // âncoras (mundo) — também chamadas pelos testes depois de uma mutação proposital (controles negativos)
  function ancorar() {
    E.raiz.updateMatrixWorld(true);
    const H_ = SV.pMundo(E.cabeca);
    for (let i = 0; i < 2; i++) {
      ancoras['mao' + i] = E.mao[i].localToWorld(v3(0, -0.04 * s, 0));
      ancoras['punho' + i] = SV.pMundo(E.mao[i]); ancoras['cotovelo' + i] = SV.pMundo(E.antebraco[i]); ancoras['ombro' + i] = SV.pMundo(E.braco[i]);
      ancoras['maoQ' + i] = SV.qMundo(E.mao[i]);
      ancoras['joelho' + i] = SV.pMundo(E.canela[i]); ancoras['tornozelo' + i] = SV.pMundo(E.pe[i]); ancoras['quadril' + i] = SV.pMundo(E.coxa[i]);
    }
    ancoras.cabeca = H_.clone(); ancoras.topo = H_.clone().add(v3(0, rh * 1.2, 0)); ancoras.peito = SV.pMundo(E.peito); ancoras.lombar = SV.pMundo(E.lombar);
    ancoras.pescoco = SV.pMundo(E.pescoco); ancoras.pelve = SV.pMundo(E.pelve);
    ancoras.olhoD = olhos[0].o.getWorldPosition(v3()); ancoras.olhoE = olhos[1].o.getWorldPosition(v3());
    ancoras.frenteCabeca = v3(0, 0, 1).applyQuaternion(SV.qMundo(E.cabeca));
  }
  posar({});
  return { grupo: g, posar, ancoras, diag, D, s, V, materiais: Mt, esqueleto: E, solver: SV, recalcular: ancorar };
}
