// Pessoas estilizadas e articuladas para o EP04 (sem recursos de terceiros: tudo gerado aqui).
// Estilo (v9): personagem de animação didática — proporções próximas das reais com cabeça levemente maior, rosto simples
// e simpático, roupas em cores lisas e vivas; a atenção continua no elevador (nada de detalhe fino). Animação 100 % procedural e DETERMINÍSTICA: o motor renderiza quadros fora de
// ordem e em processos separados, então nada aqui guarda estado entre quadros. A marcha é simulada UMA vez, na
// construção (passos plantados no chão: o pé de apoio não escorrega), e depois só é consultada em função de t.
//
// Convenções: metros, y para cima; a pessoa olha para +z local quando yaw = 0; yaw gira em torno de +y.
// Esqueleto por pontos: cada osso é uma cápsula de comprimento fixo entre duas juntas; pernas e braços por IK de 2 ossos.

const ALT_REF = 1.72;
// v9 (direção de arte): personagens simpáticos e legíveis no celular — cabeça um pouco maior (KH), rosto simples (olhos,
// sobrancelhas, sorriso, bochechas), membros um pouco mais cheios (KM) e cores mais vivas. Proporção ~6,2 cabeças.
const KH = 1.2, KM = 1.1;

function cap(THREE, r, L, mat, seg = 10) {          // cápsula com eixo +y, centrada, comprimento total L (inclui as pontas)
  const g = new THREE.CapsuleGeometry(r, Math.max(0.001, L - 2 * r), 4, seg);
  const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; return m;
}
const Y = [0, 1, 0];

// tronco anatômico por revolução (quadril → cintura → peito → ombros → base do pescoço), achatado na profundidade
function troncoLathe(THREE, s, mat) {
  // v9: barra levemente aberta (raio 0,168 em baixo, era 0,14): com coxas mais grossas (KM) a calça furava a barra e a borda
  // ficava serrilhada (S36); mais segmentos e um vivo de barra (toro) dão um acabamento limpo
  const pr = [[0.168, -0.14], [0.16, -0.085], [0.153, -0.02], [0.14, 0.1], [0.146, 0.22], [0.162, 0.33], [0.164, 0.41], [0.15, 0.455], [0.115, 0.49], [0.062, 0.515], [0.001, 0.525]];
  const g = new THREE.LatheGeometry(pr.map(([r, y]) => new THREE.Vector2(r * s, y * s)), 44);
  g.scale(1.1, 1, 0.66); g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true;
  const gb = new THREE.TorusGeometry(0.168 * s, 0.0085 * s, 8, 44); gb.rotateX(Math.PI / 2); gb.translate(0, -0.14 * s, 0); gb.scale(1.1, 1, 0.66);
  const barra = new THREE.Mesh(gb, mat); barra.name = 'pessoa'; barra.castShadow = barra.receiveShadow = true; m.add(barra);
  return m;
}

// ---------- IK de 2 ossos: junta do meio (joelho/cotovelo) a partir da raiz A, alvo T, comprimentos l1, l2, dica de dobra ----------
function ik2(THREE, A, T, l1, l2, dica) {
  const d0 = T.clone().sub(A); let d = d0.length();
  const dir = d0.clone().divideScalar(Math.max(d, 1e-6));
  d = Math.min(Math.max(d, Math.abs(l1 - l2) + 1e-3), l1 + l2 - 1e-4);
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const p = dica.clone().addScaledVector(dir, -dica.dot(dir));
  if (p.lengthSq() < 1e-8) p.set(0, 0, 1).addScaledVector(dir, -dir.z); p.normalize();
  const meio = A.clone().addScaledVector(dir, a).addScaledVector(p, h);
  const fim = A.clone().addScaledVector(dir, d);
  return [meio, fim];
}

// coloca uma cápsula (eixo +y) entre os pontos a e b
function entre(THREE, m, a, b, q = new THREE.Quaternion(), v = new THREE.Vector3()) {
  v.subVectors(b, a); const L = v.length();
  m.position.copy(a).addScaledVector(v, 0.5);
  if (L > 1e-6) m.quaternion.setFromUnitVectors(new THREE.Vector3(...Y), v.divideScalar(L));
}

// ---------- materiais e variantes ----------
export const VARIANTES = {
  // cores longe do âmbar (papel do contrapeso) e do branco da cabine
  homem_camisa: { altura: 1.78, pele: 0xc98d6a, camisa: 0x3d7fc1, manga: 'longa', calca: 0x2f3a52, sapato: 0x4a3326, cabelo: 0x2e1f17, penteado: 'curto', ombro: 1.0 },
  mulher_terracota: { altura: 1.65, pele: 0xe2b394, camisa: 0xd0583e, manga: 'curta', calca: 0x2c3f6e, sapato: 0x2a2228, cabelo: 0x4a2a1a, penteado: 'longo', ombro: 0.9 },
  homem_verde: { altura: 1.74, pele: 0x8a5a40, camisa: 0x3f9468, manga: 'longa', calca: 0xc2ad84, sapato: 0x5a4532, cabelo: 0xb9b6b0, penteado: 'curto', ombro: 1.0 },
  mulher_jaqueta: { altura: 1.69, pele: 0xd39c78, camisa: 0x5a4f9a, manga: 'longa', calca: 0x5f6672, sapato: 0x2b2421, cabelo: 0x1d140f, penteado: 'coque', ombro: 0.92 },
};

export function criarPessoa(THREE, variante = 'homem_camisa', extra = {}) {
  const V = Object.assign({}, VARIANTES[variante] || variante, extra);
  const s = V.altura / ALT_REF, F = (c, r = 0.82) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0 });
  const Mt = { pele: F(V.pele, 0.62), camisa: F(V.camisa, 0.8), calca: F(V.calca, 0.82), sapato: F(V.sapato, 0.5), cabelo: F(V.cabelo, 0.66),
               olho: F(0x22252e, 0.3), brilho: new THREE.MeshBasicMaterial({ color: 0xffffff }), boca: F(0x4a1c18, 0.6),
               bochecha: F(new THREE.Color(V.pele).lerp(new THREE.Color(0xe8837a), 0.45).getHex(), 0.7) };
  const D = {     // dimensões (m)
    quadril: 0.092 * s, coxa: 0.445 * s, canela: 0.425 * s, tornozelo: 0.075 * s,
    tronco: 0.47 * s, ombro: 0.168 * s * V.ombro, braco: 0.29 * s, antebraco: 0.255 * s, mao: 0.095 * s, pescoco: 0.085 * s,
  };
  D.pernaMax = (D.coxa + D.canela) * 0.988;
  D.rAnte = (V.manga === 'longa' ? 0.039 : 0.034) * s * KM;
  D.yQuadril = D.tornozelo + D.pernaMax;
  const g = new THREE.Group(); g.name = 'pessoa';
  const add = m => { g.add(m); m.name = 'pessoa'; return m; };
  const P = {
    pelve: add(new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), Mt.calca)),
    tronco: add(troncoLathe(THREE, s, Mt.camisa)),
    pescoco: add(cap(THREE, 0.046 * s, 0.14 * s, Mt.pele, 10)),
    cabeca: add(new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), Mt.pele)),
    cabelo: add(new THREE.Mesh(new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.56), Mt.cabelo)),
    nariz: add(new THREE.Mesh(new THREE.SphereGeometry(0.017 * s * KH, 10, 8), Mt.pele)),
    orelhas: [0, 1].map(() => add(new THREE.Mesh(new THREE.SphereGeometry(0.024 * s * KH, 10, 8), Mt.pele))),
    olhos: [0, 1].map(() => add(new THREE.Mesh(new THREE.SphereGeometry(0.0165 * s * KH, 12, 10), Mt.olho))),
    brilhos: [0, 1].map(() => add(new THREE.Mesh(new THREE.SphereGeometry(0.0052 * s * KH, 6, 5), Mt.brilho))),
    sobrancelhas: [0, 1].map(() => add(cap(THREE, 0.0055 * s * KH, 0.036 * s * KH, Mt.cabelo, 6))),
    boca: add(new THREE.Mesh(new THREE.TorusGeometry(0.026 * s * KH, 0.0068 * s * KH, 6, 18, Math.PI * 0.62), Mt.boca)),
    bochechas: [0, 1].map(() => add(new THREE.Mesh(new THREE.SphereGeometry(0.017 * s * KH, 10, 8), Mt.bochecha))),
    ombros: [0, 1].map(() => add(new THREE.Mesh(new THREE.SphereGeometry(0.05 * s * KM, 14, 10), Mt.camisa))),
    // v9: 18 segmentos radiais (eram 10: facetado) e cotovelo limpo: as pontas arredondadas do braço ficam CENTRADAS nas juntas
    // (a do cotovelo é a própria articulação) e o antebraço é mais fino (0,039 × 0,046) — o antebraço sai da esfera do cotovelo
    // num círculo nítido. Antes, duas cápsulas de raios quase iguais se cruzavam e a manga ficava serrilhada (S36).
    bracos: [0, 1].map(() => add(cap(THREE, 0.046 * s * KM, D.braco + 2 * 0.046 * s * KM, Mt.camisa, 18))),
    // no punho a manga continua terminando 2,5 cm além do pulso (como antes): a cápsula vai de cotovelo − r até pulso + 2,5 cm
    antebracos: [0, 1].map(() => add(cap(THREE, D.rAnte, D.antebraco + D.rAnte + 0.025 * s, V.manga === 'longa' ? Mt.camisa : Mt.pele, 18))),
    pulsos: [0, 1].map(() => add(cap(THREE, 0.031 * s * KM, 0.07 * s, Mt.pele, 8))),
    maos: [0, 1].map(() => add(cap(THREE, 0.037 * s * KM, D.mao, Mt.pele, 8))),
    dedos: [0, 1].map(() => add(cap(THREE, 0.0095 * s, 0.075 * s, Mt.pele, 6))),
    coxas: [0, 1].map(() => add(cap(THREE, 0.074 * s * KM, D.coxa + 0.08 * s, Mt.calca, 20))),
    canelas: [0, 1].map(() => add(cap(THREE, 0.056 * s * KM, D.canela + 0.04 * s, Mt.calca, 18))),
    pes: [0, 1].map(() => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.048 * s, 0.17 * s, 4, 10), Mt.sapato); m.castShadow = m.receiveShadow = true; m.geometry.rotateX(Math.PI / 2); m.geometry.scale(1.0, 0.72, 1); return add(m); }),
  };
  P.pelve.scale.set(0.132 * s, 0.09 * s, 0.076 * s);
  P.cabeca.scale.set(0.094 * s * KH, 0.112 * s * KH, 0.104 * s * KH);
  P.cabelo.scale.set(0.102 * s * KH, 0.12 * s * KH, 0.113 * s * KH);
  P.olhos.forEach(m => m.scale.set(0.85, 1.2, 0.55));
  P.bochechas.forEach(m => m.scale.set(1.2, 0.8, 0.45));
  if (V.penteado === 'longo') { P.rabo = add(cap(THREE, 0.08 * s * KH, 0.3 * s * KH, Mt.cabelo, 12)); P.rabo.scale.set(1.3, 1, 0.6); }
  if (V.penteado === 'coque') P.coque = add(new THREE.Mesh(new THREE.SphereGeometry(0.056 * s * KH, 14, 10), Mt.cabelo));
  P.dedos.forEach(m => { m.visible = false; });

  const v = () => new THREE.Vector3(), q = new THREE.Quaternion();
  const tmp = { a: v(), b: v(), c: v() };
  // Pose completa a partir de: raiz (chão, abaixo da pelve), yaw do corpo, pés {pos (tornozelo no chão), yaw, ergue (calcanhar), bico (ponta)},
  // mãos (alvos em mundo ou null), inclinação do tronco, torção, olhar (ponto ou null), pelve y (opcional)
  function posar(e) {
    const fwd = new THREE.Vector3(Math.sin(e.yaw), 0, Math.cos(e.yaw)), lat = new THREE.Vector3(fwd.z, 0, -fwd.x);   // lat = esquerda
    // pés: tornozelo = ponto de apoio + altura; calcanhar erguido gira em torno da ponta (ball), bico erguido em torno do calcanhar
    const tornozelos = e.pes.map((p, i) => {
      const f = new THREE.Vector3(Math.sin(p.yaw), 0, Math.cos(p.yaw));
      const a = (p.ergue || 0), b = (p.bico || 0), base = new THREE.Vector3(p.pos.x, p.pos.y, p.pos.z);
      const pivoBall = base.clone().addScaledVector(f, 0.12 * s), pivoCalc = base.clone().addScaledVector(f, -0.045 * s);
      let t = base.clone(); t.y += D.tornozelo;
      if (a > 0) { const r = t.clone().sub(pivoBall); r.applyAxisAngle(new THREE.Vector3(f.z, 0, -f.x), -a); t = pivoBall.clone().add(r); }
      if (b > 0) { const r = t.clone().sub(pivoCalc); r.applyAxisAngle(new THREE.Vector3(f.z, 0, -f.x), b); t = pivoCalc.clone().add(r); }
      t.y += p.alto || 0;
      const pe = P.pes[i]; const pitch = -a + b;
      pe.position.copy(t).addScaledVector(f, 0.05 * s); pe.position.y -= 0.045 * s;
      pe.rotation.set(0, 0, 0); pe.rotation.order = 'YXZ'; pe.rotation.y = p.yaw; pe.rotation.x = pitch;
      // ponta do pé acompanha o giro em torno do tornozelo
      pe.position.copy(t).add(new THREE.Vector3(0, -0.045 * s, 0.055 * s).applyEuler(pe.rotation));
      // a sola nunca entra no piso: ponto mais baixo da cápsula do sapato (eixo ±0,085·s, raio 0,048·s achatado 0,72 em y, girado
      // pelo pitch). A ponta passa do apoio (ball) e o calcanhar passa do pivô do calcanhar: sem isto desciam até ~5 cm no passo.
      const ax = new THREE.Vector3(0, 0, 0.085 * s).applyEuler(pe.rotation);
      const baixo = pe.position.y - Math.abs(ax.y) - 0.048 * s * Math.hypot(0.72 * Math.cos(pitch), Math.sin(pitch));
      const sobe = p.pos.y + 0.001 - baixo;
      if (sobe > 0) { t.y += sobe; pe.position.y += sobe; }
      return t;
    });
    // pelve: o mais alta possível com as duas pernas alcançando os tornozelos (balanço vertical natural), + deslocamento lateral
    const raiz = new THREE.Vector3(e.raiz.x, e.raiz.y, e.raiz.z).addScaledVector(lat, e.lateral || 0);
    let yP = e.raiz.y + D.yQuadril - (e.agacha || 0);
    const quadris = [1, -1].map(sd => ({ sd }));
    for (let i = 0; i < 2; i++) {
      const hq = raiz.clone().addScaledVector(lat, [1, -1][i] * D.quadril);
      const dh = Math.hypot(hq.x - tornozelos[i].x, hq.z - tornozelos[i].z);
      const yMax = tornozelos[i].y + Math.sqrt(Math.max(0.01, D.pernaMax * D.pernaMax - dh * dh)) - 0.004;
      yP = Math.min(yP, yMax);
    }
    if (e.medirPelve) return yP;                              // só a altura máxima que as pernas permitem (marcha.pose suaviza)
    if (e.yPelve != null) yP = Math.min(yP, e.yPelve);       // altura suavizada, nunca acima do alcance das pernas neste instante
    const yawP = e.yaw + (e.giroPelve || 0);
    const fP = new THREE.Vector3(Math.sin(yawP), 0, Math.cos(yawP)), lP = new THREE.Vector3(fP.z, 0, -fP.x);
    const pelve = raiz.clone(); pelve.y = yP;
    P.pelve.position.copy(pelve).add(new THREE.Vector3(0, 0.01 * s, 0)); P.pelve.rotation.set(0, yawP, 0);
    // pernas
    for (let i = 0; i < 2; i++) {
      const hq = pelve.clone().addScaledVector(lP, [1, -1][i] * D.quadril);
      const fPe = new THREE.Vector3(Math.sin(e.pes[i].yaw), 0, Math.cos(e.pes[i].yaw));
      const [joelho, tz] = ik2(THREE, hq, tornozelos[i], D.coxa, D.canela, fPe.clone().add(fP).normalize());
      entre(THREE, P.coxas[i], hq, joelho); entre(THREE, P.canelas[i], joelho, tz);
    }
    // tronco: inclinação para frente (e.inclina, rad) e torção (contra a pelve)
    const yawT = e.yaw + (e.torcao || 0);
    const fT = new THREE.Vector3(Math.sin(yawT), 0, Math.cos(yawT)), lT = new THREE.Vector3(fT.z, 0, -fT.x);
    const eixo = new THREE.Vector3(0, 1, 0).applyAxisAngle(lT, -(e.inclina || 0)).applyAxisAngle(fT, e.lateralTronco || 0);
    const baseT = pelve.clone().add(new THREE.Vector3(0, 0.07 * s, 0));
    const peito = baseT.clone().addScaledVector(eixo, D.tronco);
    {   // tronco: eixo y = coluna, z = frente (ortogonalizada), largura em x
      const zT = fT.clone().addScaledVector(eixo, -fT.dot(eixo)).normalize(), xT = new THREE.Vector3().crossVectors(eixo, zT);
      P.tronco.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xT, eixo, zT));
      P.tronco.position.copy(baseT);
    }
    // pescoço e cabeça (olhar limitado a ±70° de yaw e ±35° de pitch)
    const topo = peito.clone().addScaledVector(eixo, 0.02 * s);
    const cabC = topo.clone().addScaledVector(eixo, 0.14 * s + 0.112 * s * (KH - 1)).addScaledVector(fT, 0.015 * s);
    let yawH = yawT, pitchH = e.inclinaCabeca || 0;
    if (e.olhar) {
      const d = new THREE.Vector3(e.olhar.x, e.olhar.y, e.olhar.z).sub(cabC);
      let dy = Math.atan2(d.x, d.z) - yawT; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      yawH = yawT + Math.max(-1.2, Math.min(1.2, dy)) * (e.pesoOlhar ?? 1);
      pitchH = Math.max(-0.6, Math.min(0.6, -Math.atan2(d.y, Math.hypot(d.x, d.z)))) * (e.pesoOlhar ?? 1);
    }
    entre(THREE, P.pescoco, topo, cabC.clone().addScaledVector(eixo, -0.06 * s));
    const rotH = new THREE.Euler(pitchH, yawH, 0, 'YXZ');
    P.cabeca.position.copy(cabC); P.cabeca.rotation.copy(rotH);
    const kh = s * KH, naCabeca = (m, x, y, z) => { m.position.copy(cabC).add(new THREE.Vector3(x * kh, y * kh, z * kh).applyEuler(rotH)); m.rotation.copy(rotH); return m; };
    naCabeca(P.cabelo, 0, 0.014, -0.012).rotateX(-0.5);
    naCabeca(P.nariz, 0, -0.012, 0.102);
    P.orelhas.forEach((o, i) => naCabeca(o, (i ? -1 : 1) * 0.092, -0.004, -0.004));
    // rosto: olhos (com brilho), sobrancelhas, sorriso e bochechas, na superfície do elipsoide da cabeça
    P.olhos.forEach((o, i) => naCabeca(o, (i ? -1 : 1) * 0.036, 0.014, 0.093));
    P.brilhos.forEach((o, i) => naCabeca(o, (i ? -1 : 1) * 0.036 + 0.006, 0.021, 0.1));
    P.sobrancelhas.forEach((o, i) => naCabeca(o, (i ? -1 : 1) * 0.037, 0.047, 0.087).rotateZ(Math.PI / 2 + (i ? -1 : 1) * 0.12));
    naCabeca(P.boca, 0, -0.026, 0.096).rotateZ(Math.PI * 1.5 - Math.PI * 0.31);
    P.bochechas.forEach((o, i) => naCabeca(o, (i ? -1 : 1) * 0.058, -0.022, 0.08).rotateY((i ? -1 : 1) * 0.55));
    if (P.rabo) { naCabeca(P.rabo, 0, -0.11, -0.072).rotateX(0.18); }
    if (P.coque) naCabeca(P.coque, 0, 0.068, -0.085);
    // braços: ombros no topo do tronco; mão por alvo (IK) ou pendurada com balanço
    for (let i = 0; i < 2; i++) {
      const sd = [1, -1][i];
      const om = peito.clone().addScaledVector(lT, sd * D.ombro).addScaledVector(eixo, -0.045 * s);
      P.ombros[i].position.copy(om);
      const dado = e.maos && e.maos[i], w = dado ? (e.pesoMao?.[i] ?? 1) : 0;
      const bal = (e.balancoBracos?.[i] || 0);      // m à frente
      const solto = om.clone().addScaledVector(eixo, -(D.braco + D.antebraco) * 0.93).addScaledVector(fT, bal + 0.03 * s).addScaledVector(lT, sd * 0.035 * s);
      const alvo = w > 0 ? solto.clone().lerp(new THREE.Vector3(dado.x, dado.y, dado.z), w) : solto;
      const dica = fT.clone().multiplyScalar(-1).addScaledVector(lT, sd * 0.25).lerp(new THREE.Vector3(0, -1, 0).addScaledVector(lT, sd * 0.8).addScaledVector(fT, -0.4), w);
      const [cot, pu] = ik2(THREE, om, alvo, D.braco, D.antebraco, dica);
      entre(THREE, P.bracos[i], om, cot); { const u = pu.clone().sub(cot).normalize(); entre(THREE, P.antebracos[i], cot.clone().addScaledVector(u, -D.rAnte), pu.clone().addScaledVector(u, 0.025 * s)); }
      const dirM = pu.clone().sub(cot).normalize();
      const pm = pu.clone().addScaledVector(dirM, D.mao * 0.55);
      entre(THREE, P.pulsos[i], pu.clone().addScaledVector(dirM, -0.02 * s), pu.clone().addScaledVector(dirM, 0.03 * s));
      entre(THREE, P.maos[i], pu, pm.clone().addScaledVector(dirM, D.mao * 0.45));
      P.maos[i].scale.set(1.0, 1, 0.62);
      const aponta = e.aponta && e.aponta[i];
      P.dedos[i].visible = !!aponta;
      if (aponta) entre(THREE, P.dedos[i], pm, pm.clone().addScaledVector(dirM, 0.075 * s));
    }
  }
  return { grupo: g, D, V, posar, s };
}

// ---------- trajetória: deslocamentos por pontos (Catmull-Rom), velocidade com rampas suaves, pausas e giros ----------
// plano: [{ de_t, ate_t, pontos: [[x, z], ...] }]  (entre deslocamentos a pessoa fica parada)
// giros: [{ t, yaw, dur }]  (yaw absoluto em rad, quando parada) ;  y(x, z, t): altura do piso (ex.: cabine em movimento)
export function trajetoria(THREE, movs, giros = [], yaw0 = 0) {
  const segs = movs.map(m => {
    const pts = m.pontos.map(([x, z]) => new THREE.Vector3(x, 0, z));
    const curva = pts.length > 2 ? new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5) : new THREE.LineCurve3(pts[0], pts[1]);
    const L = curva.getLength(); return { ...m, curva, L, fim: Math.max(0, (L - (m.recuo || 0)) / L) };   // recuo: para antes do fim (o carrinho vai à frente)
  });
  // perfil de velocidade: trapézio suavizado (rampas de 22 % do tempo) — posição contínua, velocidade contínua
  const perfil = (u, r = m => 0.22) => {
    const a = 0.22, vmax = 1 / (1 - a);
    if (u <= 0) return 0; if (u >= 1) return 1;
    const sm = x => x * x * x * (x * (x * 6 - 15) + 10);
    // integra numericamente a velocidade com rampas suaves (pré-cálculo fino seria exagero: 64 pontos bastam)
    let s = 0; const n = 64;
    for (let k = 0; k < n; k++) { const x = (k + 0.5) / n * u; const vel = x < a ? sm(x / a) : x > 1 - a ? sm((1 - x) / a) : 1; s += vel * u / n; }
    let tot = 0; for (let k = 0; k < n; k++) { const x = (k + 0.5) / n; const vel = x < a ? sm(x / a) : x > 1 - a ? sm((1 - x) / a) : 1; tot += vel / n; }
    return s / tot;
  };
  function estado(t) {
    let ult = null;
    for (const m of segs) {
      if (t < m.de_t) break;
      ult = m;
      if (t <= m.ate_t) {
        const u = (t - m.de_t) / (m.ate_t - m.de_t), k = perfil(u) * m.fim;
        const p = m.curva.getPointAt(Math.min(1, k)), tg = m.curva.getTangentAt(Math.min(0.999, Math.max(0.001, k)));
        return { pos: p, yawMov: Math.atan2(tg.x, tg.z), movendo: true, mov: m, s: k * m.L };
      }
    }
    if (!ult) { const m = segs[0]; return { pos: m.curva.getPointAt(0), yawMov: null, movendo: false, mov: m, s: 0 }; }
    const tg = ult.curva.getTangentAt(Math.min(0.999, ult.fim));
    return { pos: ult.curva.getPointAt(ult.fim), yawMov: Math.atan2(tg.x, tg.z), movendo: false, parado: true, mov: ult, s: ult.fim * ult.L };
  }
  const difAng = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  function yaw(t) {
    const e = estado(t);
    // durante o deslocamento: direção do movimento (suavizada nas pontas pela própria curva)
    let y = e.yawMov ?? yaw0;
    if (!segs.length || t < segs[0].de_t) y = yaw0;
    for (const gk of giros) if (t >= gk.t) { const u = Math.min(1, (t - gk.t) / gk.dur), sm = u * u * (3 - 2 * u); y = y + difAng(gk.yaw, y) * sm; }
    return y;
  }
  return { estado, yaw, segs };
}

// ---------- marcha simulada (uma vez) → consulta determinística ----------
// opts: { t0, t1, cadencia (passos/s), largura (m), y(x,z,t) }
export function marcha(THREE, pessoa, traj, opts) {
  const { t0, t1 } = opts, dt = 1 / 240, D = pessoa.D, s = pessoa.s;
  // v10: balanço (pé no ar) de até 0,46 s e 78 % do passo. Era 0,36 s / 72 %: ≈ 28 % do ciclo da marcha calma, contra
  // ≈ 38–40 % na marcha real — o pé (e o braço, que acompanha o pé) disparava à frente; perto da câmera passava de 3 %/quadro
  // (S01 q15, S43 q3428). A cadência, o comprimento do passo e o instante em que cada pé sai do chão não mudam.
  const Tbase = 1 / (opts.cadencia ?? 1.85), Tbal = 0.46, fBal = 0.78, larg = (opts.largura ?? 0.1) * s;
  const yPiso = opts.y || (() => 0);
  const vel = t => { const a = traj.estado(t - 0.02).pos, b = traj.estado(t + 0.02).pos; return b.sub(a).divideScalar(0.04); };
  const ideal = (t, i, lead = 0) => {
    const e = traj.estado(t), y = traj.yaw(t), lat = new THREE.Vector3(Math.cos(y), 0, -Math.sin(y));
    const p = e.pos.clone().addScaledVector(lat, [1, -1][i] * larg);
    if (lead) p.add(vel(t).multiplyScalar(lead));
    return { p, y };
  };
  const pes = [0, 1].map(i => { const id = ideal(t0, i); return { pos: id.p, yaw: id.y, passos: [] }; });
  let prox = 0, tProx = t0, emBal = null, ultPouso = t0 - 1;
  for (let t = t0; t <= t1; t += dt) {
    if (emBal && t >= emBal.t1) { pes[emBal.i].pos = emBal.para.clone(); pes[emBal.i].yaw = emBal.yawPara; ultPouso = emBal.t1; emBal = null; }
    if (emBal) continue;
    const v = vel(t).length();
    if (v > 0.12) {
      // o pé que está mais para trás em relação ao sentido do movimento dá o passo
      const vv = vel(t).normalize(), atras = [0, 1].map(i => pes[i].pos.clone().sub(traj.estado(t).pos).dot(vv));
      const i = atras[0] < atras[1] ? 0 : 1;
      // passo antecipado: se o corpo já passou ~0,15·altura do pé de trás, o passo sai agora — senão a perna esticava e o quadril
      // descia (agachamento). v9: era 0,22·altura; em passo calmo (≤ 0,6 m/s) o pé de trás ficava até 0,36 m atrás do corpo e a
      // pelve descia 11–13 cm, subindo de uma vez quando o pé decolava (tranco em S42 q3407). Com 0,15: 5–8 cm, passos mais curtos.
      if (t >= tProx || -Math.min(atras[0], atras[1]) > 0.15 * s * ALT_REF) {
        // duração do passo pela velocidade que o corpo terá logo adiante (na arrancada, a do instante subestimava e o passo ficava longo)
        const vp = Math.max(v, vel(t + 0.3).length(), vel(t + 0.6).length());
        const Tpasso = Math.min(0.64, Math.max(Tbase * 0.8, 0.52 * s / vp)), tl = t + Math.min(Tbal, Tpasso * fBal), alvo = ideal(tl, i, 0.45 * Tpasso);   // passo ≤ 0,52·altura; o pé pousa ~meio passo à frente do corpo (o corpo passa sobre ele)
        pes[i].passos.push(emBal = { i, t0: t, t1: tl, de: pes[i].pos.clone(), para: alvo.p, yawDe: pes[i].yaw, yawPara: alvo.y, alto: 0.075 * s });
        tProx = t + Tpasso;
      }
    } else {
      tProx = Math.max(tProx, t);
      if (t - ultPouso > 0.08) {
        let pior = -1, erro = 0;
        for (const i of [0, 1]) {
          const id = ideal(t, i), e = pes[i].pos.distanceTo(id.p) / 0.06 + Math.abs(Math.atan2(Math.sin(pes[i].yaw - id.y), Math.cos(pes[i].yaw - id.y))) / 0.3;
          if (e > 1 && e > erro) { erro = e; pior = i; }
        }
        if (pior >= 0) {
          const tl = t + 0.3, alvo = ideal(tl, pior);
          pes[pior].passos.push(emBal = { i: pior, t0: t, t1: tl, de: pes[pior].pos.clone(), para: alvo.p, yawDe: pes[pior].yaw, yawPara: alvo.y, alto: 0.045 * s });
        }
      }
    }
  }
  const pes0 = [0, 1].map(i => ideal(t0, i));
  const sm = u => u * u * (3 - 2 * u);
  function pe(i, t) {
    const ps = pes[i].passos;
    let pos = pes0[i].p.clone(), yaw = pes0[i].y, ergue = 0, bico = 0, alto = 0, prox = null;
    for (const b of ps) {
      if (t >= b.t1) { pos = b.para.clone(); yaw = b.yawPara; continue; }
      if (t >= b.t0) {
        const u = (t - b.t0) / (b.t1 - b.t0), k = sm(u);
        pos = b.de.clone().lerp(b.para, k);
        yaw = b.yawDe + Math.atan2(Math.sin(b.yawPara - b.yawDe), Math.cos(b.yawPara - b.yawDe)) * k;
        alto = b.alto * Math.sin(Math.PI * Math.min(1, u * 1.15));
        ergue = b.alto > 0.06 ? 0.45 * Math.max(0, 1 - u / 0.3) : 0;            // sai na ponta do pé
        bico = b.alto > 0.06 ? 0.3 * sm(Math.max(0, (u - 0.7) / 0.3)) * (1 - sm(Math.max(0, (u - 0.97) / 0.03))) : 0;   // chega no calcanhar
        return { pos, yaw, ergue, bico, alto, emBalanco: true, u };
      }
      prox = b; break;
    }
    // apoio: o calcanhar sobe nos últimos 0,2 s antes de sair (rolamento do pé)
    if (prox && prox.alto > 0.06) ergue = 0.45 * sm(Math.max(0, 1 - (prox.t0 - t) / 0.2));
    return { pos, yaw, ergue, bico, alto, emBalanco: false };
  }
  return {
    pe,
    // estado completo de pose em t (mãos/olhar podem ser sobrescritos por quem chama)
    // v10: a pelve não salta. A altura "o mais alta que as pernas alcançam" afundava devagar no apoio e subia 2–4 cm em
    // 1–2 quadros quando o calcanhar de trás saía do chão (um pulinho a cada passo, S43 q3502 e q3516). Agora: mínimo móvel
    // (±0,08 s) seguido de média (±0,08 s) dessa altura, medida em relação ao piso. Cada janela do mínimo contém t, então o
    // resultado nunca passa do alcance das pernas em t (pé plantado, perna sem esticar além do comprimento). Sem estado entre
    // quadros: tudo é recalculado em função de t.
    pose(t, extra = {}) {
      const e = bruta(t, extra);
      if (!pessoa.posar) return e;
      const h = 1 / 60, K = 5, rel = [];
      for (let i = -2 * K; i <= 2 * K; i++) { const b = bruta(t + i * h, extra); b.medirPelve = true; rel.push(pessoa.posar(b) - b.raiz.y); }
      let soma = 0;
      for (let j = 0; j <= 2 * K; j++) { let m = Infinity; for (let i = j; i <= j + 2 * K; i++) m = Math.min(m, rel[i]); soma += m; }
      e.yPelve = e.raiz.y + soma / (2 * K + 1);
      return e;
    },
  };
  function bruta(t, extra = {}) {
    {
      const e = traj.estado(t), y = traj.yaw(t), v = vel(t).length();
      const p = [pe(0, t), pe(1, t)];
      for (const q of p) q.pos.y = yPiso(q.pos.x, q.pos.z, t);
      const raiz = e.pos.clone(); raiz.y = yPiso(raiz.x, raiz.z, t);
      const fwd = new THREE.Vector3(Math.sin(y), 0, Math.cos(y));
      const frente = p.map(q => q.pos.clone().sub(raiz).dot(fwd));
      const k = Math.min(1, v / 1.1);
      return Object.assign({
        raiz, yaw: y, pes: p,
        // balanço dos braços oposto às pernas; tronco levemente à frente com a velocidade
        balancoBracos: [0.55 * frente[1] * k, 0.55 * frente[0] * k],
        giroPelve: 0.35 * (frente[0] - frente[1]) * k, torcao: -0.2 * (frente[0] - frente[1]) * k,
        inclina: 0.06 * k + 0.012 * Math.sin(t * 1.6) * (1 - k),
        // v10: o corpo passa sobre o pé de apoio de forma contínua (seno do avanço do balanço). Antes saltava 1,2 cm num quadro
        // quando um pé saía ou pousava.
        lateral: (p[0].emBalanco ? -Math.sin(Math.PI * p[0].u) : p[1].emBalanco ? Math.sin(Math.PI * p[1].u) : 0) * 0.012 * s,
      }, extra);
    }
  }
}
