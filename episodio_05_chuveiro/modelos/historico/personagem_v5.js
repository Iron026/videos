// EP05 — personagem expressivo (código novo do EP05; nenhum recurso de terceiros).
// Técnicas reaproveitadas do EP04 (episodio_04_elevador/modelos/v2/pessoas.js, que NÃO foi alterado): cápsulas entre juntas,
// IK de 2 ossos para braços, tudo função PURA dos parâmetros (o motor renderiza quadros fora de ordem e em paralelo).
// Novo aqui: rosto articulado (pálpebras, pupilas que olham, sobrancelhas, boca com sorriso/tristeza e abertura "O"/"D"),
// cabelo em mechas que arrepiam (choque), mãos com gestos (aberta, polegar para cima, apontar), tremor determinístico.
//
// Convenções: metros, y para cima; com yaw = 0 o personagem olha para +z. Lado DIREITO do personagem = −x local.
// Índice de braço/olho: 0 = direito, 1 = esquerdo.  Pose = objeto `e` (ver posar()); parâmetros omitidos usam o neutro.

const NEUTRO = {
  raiz: [0, 0, 0], yaw: 0, agacha: 0, inclina: 0, lateral: 0, torcao: 0,
  cabeca: [0, 0, 0],            // [yaw, pitch(+ baixa), roll] relativos ao tronco (rad)
  olhar: null,                  // ponto em mundo para os olhos (e, com pesoOlharCabeca, a cabeça)
  pesoOlharCabeca: 0.6,
  maos: [null, null],           // alvo em mundo [x,y,z] para cada mão (null = braço solto)
  gestos: ['aberta', 'aberta'], // aberta | polegar | apontar | punho
  // rosto (0..1 salvo indicação)
  palpebra: 0.08, sorriso: 0.45, boca: 0, bocaForma: 'O',  // sorriso −1 (tristeza) … +1 ; boca = abertura; forma 'O' (susto) | 'D' (riso)
  sobrancelha: [0, 0],          // altura (−1 franze … +1 levanta), por lado
  sobrancelhaAng: [0, 0],       // + interno para cima (preocupado) ; − interno para baixo (bravo/concentrado)
  pupila: 1,                    // escala da pupila (susto: 0,6)
  arrepio: 0,                   // cabelo em pé
  choque: 0,                    // intensidade do tremor + clarão no contorno (só no DEFEITO; nunca no funcionamento normal)
  t: 0,                         // tempo global (para tremor determinístico e respiração)
  respira: 1,
};

function cap(THREE, r, L, mat, seg = 16) {     // cápsula com eixo +y, centrada, comprimento total L
  const g = new THREE.CapsuleGeometry(r, Math.max(0.001, L - 2 * r), 6, seg);
  const m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; return m;
}
function entre(THREE, m, a, b) {               // cápsula (eixo +y) entre a e b
  const v = new THREE.Vector3().subVectors(b, a), L = v.length();
  m.position.copy(a).addScaledVector(v, 0.5);
  if (L > 1e-6) m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.divideScalar(L));
}
// IK de 2 ossos (mesma formulação do EP04)
function ik2(THREE, A, T, l1, l2, dica) {
  const d0 = T.clone().sub(A); let d = d0.length();
  const dir = d0.clone().divideScalar(Math.max(d, 1e-6));
  d = Math.min(Math.max(d, Math.abs(l1 - l2) + 1e-3), l1 + l2 - 1e-4);
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const p = dica.clone().addScaledVector(dir, -dica.dot(dir));
  if (p.lengthSq() < 1e-8) p.set(0, 0, 1).addScaledVector(dir, -dir.z); p.normalize();
  return [A.clone().addScaledVector(dir, a).addScaledVector(p, h), A.clone().addScaledVector(dir, d)];
}
// ruído determinístico (soma de senos incomensuráveis) para o tremor do choque
const tremor = (t, k) => Math.sin(t * 38.3 + k * 1.7) * 0.6 + Math.sin(t * 51.1 + k * 2.9) * 0.4;   // 6–8 Hz (a 10–15 Hz havia aliasing a 30 qps)

export const VARIANTES = {
  // banhista: pele morena, cabelo escuro cacheado (mechas), bermuda de banho turquesa (cores fora do azul-frio/laranja-quente
  // que codificam temperatura e fora do âmbar de destaque)
  banhista: { altura: 1.72, pele: 0xb07a55, cabelo: 0x1f1612, roupa: 'bermuda', bermuda: 0x2a9d8f, ombro: 1.0, cabeloTipo: 'mechas' },
  eletricista: { altura: 1.76, pele: 0xd8a07c, cabelo: 0x4a3426, roupa: 'uniforme', camisa: 0x2f4b7c, calca: 0x2b2f3a, faixa: 0xd9dde3,
                 bone: 0x22344f, sapato: 0x2a2320, ombro: 1.0, cabeloTipo: 'curto' },
};

export function criarPersonagem(THREE, variante = 'banhista', extra = {}) {
  const V = Object.assign({}, VARIANTES[variante] || variante, extra);
  const s = V.altura / 1.72, KH = 1.32;          // cabeça maior (expressividade no celular)
  const M = (c, r = 0.7, extraM = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: 0 }, extraM));
  const Mt = {
    pele: M(V.pele, 0.55), cabelo: M(V.cabelo, 0.6), branco: M(0xf7f5f0, 0.25), pupila: M(0x1d1a19, 0.2),
    brilho: new THREE.MeshBasicMaterial({ color: 0xffffff }), bocaDentro: M(0x5a1f1d, 0.7), lingua: M(0xc0505a, 0.6), dente: M(0xfaf8f2, 0.35),
    labio: M(new THREE.Color(V.pele).lerp(new THREE.Color(0x7a2a24), 0.55).getHex(), 0.6),
    bochecha: M(new THREE.Color(V.pele).lerp(new THREE.Color(0xe0706a), 0.32).getHex(), 0.7),
    bermuda: M(V.bermuda ?? 0x2a9d8f, 0.75), camisa: M(V.camisa ?? 0x2f4b7c, 0.8), calca: M(V.calca ?? 0x2b2f3a, 0.82),
    faixa: M(V.faixa ?? 0xd9dde3, 0.4), bone: M(V.bone ?? 0x22344f, 0.7), sapato: M(V.sapato ?? 0x2a2320, 0.5),
  };
  const roupaTronco = V.roupa === 'uniforme' ? Mt.camisa : Mt.pele, roupaBraco = V.roupa === 'uniforme' ? Mt.camisa : Mt.pele;
  const roupaPerna = V.roupa === 'uniforme' ? Mt.calca : Mt.pele, pe = V.roupa === 'uniforme' ? Mt.sapato : Mt.pele;
  const D = { quadril: 0.1 * s, coxa: 0.37 * s, canela: 0.36 * s, tornozelo: 0.07 * s, tronco: 0.46 * s, ombro: 0.185 * s * V.ombro,
              braco: 0.27 * s, antebraco: 0.25 * s, mao: 0.09 * s, rh: 0.112 * s * KH };   // v2: pernas mais curtas, cabeça maior (cartum)
  D.yQuadril = D.tornozelo + (D.coxa + D.canela) * 0.99;
  const g = new THREE.Group(); g.name = 'personagem';
  const add = (m, nome = 'personagem') => { g.add(m); m.name = nome; return m; };

  // ---------- corpo ----------
  const pr = (V.roupa === 'bermuda' ? [[0.146, 0.02], [0.15, 0.04]] : [[0.15, -0.12], [0.158, -0.05], [0.15, 0.04]]).concat([ [0.142, 0.14], [0.152, 0.25], [0.168, 0.34], [0.17, 0.41], [0.155, 0.455], [0.115, 0.49], [0.06, 0.515], [0.001, 0.522]]);
  const gT = new THREE.LatheGeometry(pr.map(([r, y]) => new THREE.Vector2(r * s, y * s)), 40); gT.scale(1.2, 1, 0.74); gT.computeVertexNormals();
  const P = { tronco: add(new THREE.Mesh(gT, roupaTronco)) };
  P.tronco.castShadow = P.tronco.receiveShadow = true;
  if (V.roupa === 'bermuda') {          // bermuda de banho: da cintura até meia coxa (cobre a pelve com folga)
    const pb = [[0.001, -0.11], [0.15, -0.1], [0.172, -0.06], [0.168, 0.0], [0.158, 0.06], [0.146, 0.09]];   // v6: de baixo para cima (na ordem inversa as normais apontavam para dentro e a parede de trás sumia, mostrando o topo das coxas)   // v4: cintura até a virilha; as pernas da bermuda seguem as coxas   // v3: sobe até 0,09 (cobre a cintura do tronco)
    const gB = new THREE.LatheGeometry(pb.map(([r, y]) => new THREE.Vector2(r * s, y * s)), 40); gB.scale(1.2, 1, 0.78); gB.computeVertexNormals();
    P.bermuda = add(new THREE.Mesh(gB, Mt.bermuda)); P.bermuda.castShadow = P.bermuda.receiveShadow = true;
  } else {
    // uniforme: faixas refletivas na camisa (vivo horizontal no peito) — anel fino um pouco fora do tronco
    const gF = new THREE.TorusGeometry(0.153 * s, 0.009 * s, 6, 40); gF.rotateX(Math.PI / 2); gF.scale(1.12 * 1.02, 1, 0.68 * 1.06);
    P.faixa = add(new THREE.Mesh(gF, Mt.faixa));
  }
  P.pelve = add(new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), V.roupa === 'bermuda' ? Mt.bermuda : Mt.calca));
  P.pelve.scale.set(0.15 * s, 0.085 * s, 0.085 * s); P.pelve.visible = V.roupa !== 'bermuda';   // dentro do volume da bermuda (antes saltava na frente)
  P.pescoco = add(cap(THREE, 0.05 * s, 0.13 * s, Mt.pele, 14));
  P.cabeca = add(new THREE.Mesh(new THREE.SphereGeometry(1, 36, 28), Mt.pele));
  P.ombros = [0, 1].map(() => add(new THREE.Mesh(new THREE.SphereGeometry(0.052 * s, 18, 12), roupaBraco)));
  P.bracos = [0, 1].map(() => add(cap(THREE, 0.052 * s, D.braco + 0.094 * s, roupaBraco, 18)));
  P.cotovelos = [0, 1].map(() => add(new THREE.Mesh(new THREE.SphereGeometry(0.043 * s, 14, 10), roupaBraco)));
  P.antebracos = [0, 1].map(() => add(cap(THREE, 0.045 * s, D.antebraco + 0.06 * s, V.roupa === 'uniforme' ? Mt.camisa : Mt.pele, 18)));
  P.maos = [0, 1].map(() => add(new THREE.Mesh(new THREE.SphereGeometry(1, 18, 14), Mt.pele)));
  P.polegares = [0, 1].map(() => add(cap(THREE, 0.0125 * s, 0.055 * s, Mt.pele, 10)));
  // v2: quatro dedos por mão (antes a mão era uma "luva" lisa que, em close, ficava com forma infeliz)
  P.dedos = [0, 1].map(() => [0, 1, 2, 3].map(k => add(cap(THREE, (k === 3 ? 0.0085 : 0.0098) * s, (k === 3 ? 0.04 : 0.05) * s, Mt.pele, 10))));
  P.coxas = [0, 1].map(() => add(cap(THREE, 0.082 * s, D.coxa + 0.07 * s, roupaPerna, 18)));
  P.canelas = [0, 1].map(() => add(cap(THREE, 0.062 * s, D.canela + 0.04 * s, roupaPerna, 18)));
  P.pes = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.045 * s, 0.15 * s, 4, 12), pe); m.geometry.rotateX(Math.PI / 2); m.geometry.scale(1.05, 0.7, 1); m.castShadow = m.receiveShadow = true; return add(m); });
  if (V.roupa === 'bermuda') {          // barra da bermuda sobre a coxa (anel), para não ver a junta da cápsula
    P.barras = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * s, 0.094 * s, 0.2 * s, 24, 1, true), Mt.bermuda); m.castShadow = m.receiveShadow = true; return add(m); });   // v5: tubos abertos (as tampas apareciam como um "V" claro)
  }

  // ---------- cabeça e rosto (posições em unidades de rh, no referencial da cabeça) ----------
  const rh = D.rh;
  const H = new THREE.Group(); H.name = 'cabeca'; g.add(H);   // tudo do rosto é filho de H (gira junto com a cabeça)
  const hAdd = (m, nome = 'personagem') => { H.add(m); m.name = nome; return m; };
  const cabecaMalha = P.cabeca; g.remove(cabecaMalha); H.add(cabecaMalha); cabecaMalha.scale.set(0.9 * rh, 1.0 * rh, 0.94 * rh);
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
  const ancoras = {};
  function posar(e0) {
    const e = Object.assign({}, NEUTRO, e0);
    const t = e.t, ch = e.choque;
    const tr = k => ch * tremor(t, k);
    // raiz e eixos do corpo
    const yaw = e.yaw + tr(1) * 0.05;
    const fwd = v3(Math.sin(yaw), 0, Math.cos(yaw)), esq = v3(Math.cos(yaw), 0, -Math.sin(yaw));     // esq = +x local
    const raiz = v3(...e.raiz).addScaledVector(esq, e.lateral + tr(2) * 0.012).addScaledVector(fwd, tr(3) * 0.01);
    const resp = Math.sin(t * 2 * Math.PI / 3.6) * 0.004 * s * e.respira;
    // pernas: pés plantados sob os quadris; agachar dobra os joelhos
    const yP = raiz.y + D.yQuadril - e.agacha + tr(4) * 0.01;
    const pelve = raiz.clone().setY(yP);
    P.pelve.position.copy(pelve); P.pelve.rotation.set(0, yaw, 0);
    for (let i = 0; i < 2; i++) {
      const sd = i ? 1 : -1, hq = pelve.clone().addScaledVector(esq, sd * D.quadril);
      const tz = raiz.clone().addScaledVector(esq, sd * (D.quadril + 0.02 * s)).add(v3(0, D.tornozelo, 0));
      const [jo, t2] = ik2(THREE, hq, tz, D.coxa, D.canela, fwd);
      entre(THREE, P.coxas[i], hq, jo); entre(THREE, P.canelas[i], jo, t2);
      P.pes[i].position.copy(t2).addScaledVector(fwd, 0.05 * s).add(v3(0, -0.04 * s, 0)); P.pes[i].rotation.set(0, yaw, 0);
      if (P.barras) { const u = jo.clone().sub(hq).normalize(); P.barras[i].position.copy(hq).addScaledVector(u, 0.1 * s); P.barras[i].quaternion.setFromUnitVectors(v3(0, 1, 0), u.multiplyScalar(-1)); }
    }
    // tronco: inclinação (frente), lateral e torção
    const yawT = yaw + e.torcao;
    const fT = v3(Math.sin(yawT), 0, Math.cos(yawT)), lT = v3(Math.cos(yawT), 0, -Math.sin(yawT));
    const eixo = v3(0, 1, 0).applyAxisAngle(lT, -e.inclina - tr(5) * 0.03).applyAxisAngle(fT, tr(6) * 0.03);
    const base = pelve.clone().add(v3(0, 0.06 * s, 0));
    const zT = fT.clone().addScaledVector(eixo, -fT.dot(eixo)).normalize(), xT = v3().crossVectors(eixo, zT);
    P.tronco.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xT, eixo, zT));
    P.tronco.position.copy(base); P.tronco.scale.set(1 + resp * 4, 1, 1 + resp * 6);
    if (P.bermuda) { P.bermuda.position.copy(base); P.bermuda.quaternion.copy(P.tronco.quaternion); }
    if (P.faixa) { P.faixa.position.copy(base).addScaledVector(eixo, 0.33 * s); P.faixa.quaternion.copy(P.tronco.quaternion); }
    const peito = base.clone().addScaledVector(eixo, D.tronco + resp);
    // pescoço e cabeça
    const topo = peito.clone().addScaledVector(eixo, 0.03 * s);
    const cabC = topo.clone().addScaledVector(eixo, 0.1 * s + rh * 0.95).addScaledVector(fT, 0.015 * s);
    let [hy, hp, hr] = e.cabeca;
    if (e.olhar) {
      const d = v3(...e.olhar).sub(cabC); let dy = Math.atan2(d.x, d.z) - yawT; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      const pit = -Math.atan2(d.y, Math.hypot(d.x, d.z));
      hy += Math.max(-1.1, Math.min(1.1, dy)) * e.pesoOlharCabeca; hp += Math.max(-0.6, Math.min(0.6, pit)) * e.pesoOlharCabeca;
    }
    hy += tr(7) * 0.06; hp += tr(8) * 0.05; hr += tr(9) * 0.05;
    entre(THREE, P.pescoco, topo, cabC.clone().addScaledVector(eixo, -rh * 0.7));
    const qT = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xT, eixo, zT));
    const qH = new THREE.Quaternion().setFromEuler(new THREE.Euler(hp, hy, hr, 'YXZ'));
    H.position.copy(cabC); H.quaternion.copy(qT).multiply(qH);
    // ---------- rosto ----------
    const abre = Math.max(0, Math.min(1, e.boca)), sor = e.sorriso, forma = e.bocaForma;
    olhos.forEach((O, i) => {
      const sd = i ? 1 : -1, sus = Math.max(0, 1 - e.pupila) * 1.6;      // susto arregala (olho maior)
      O.o.scale.setScalar(1 + 0.18 * sus);
      // pupila: olha para o ponto (no referencial da cabeça) ou à frente
      let px = 0, py = 0;
      if (e.olhar) {
        H.updateMatrixWorld(true);
        const loc = H.worldToLocal(v3(...e.olhar)); const d = loc.sub(O.o.position).normalize();
        px = Math.max(-1, Math.min(1, d.x * 1.8)); py = Math.max(-1, Math.min(1, d.y * 1.8));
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
    // ---------- braços e mãos ----------
    for (let i = 0; i < 2; i++) {
      const sd = i ? 1 : -1;
      const om = peito.clone().addScaledVector(lT, sd * D.ombro).addScaledVector(eixo, -0.04 * s);
      P.ombros[i].position.copy(om);
      const alvoM = e.maos[i];
      const solto = om.clone().addScaledVector(eixo, -(D.braco + D.antebraco) * 0.92).addScaledVector(fT, 0.04 * s).addScaledVector(lT, sd * 0.05 * s);
      const alvo = alvoM ? v3(...alvoM).add(v3(tr(10 + i) * 0.02, tr(12 + i) * 0.02, 0)) : solto;
      const dica = alvoM ? v3(0, -1, 0).addScaledVector(lT, sd * 0.9).addScaledVector(fT, -0.3) : fT.clone().multiplyScalar(-1).addScaledVector(lT, sd * 0.3);
      const [cot, pu] = ik2(THREE, om, alvo, D.braco, D.antebraco, dica);
      entre(THREE, P.bracos[i], om, cot); P.cotovelos[i].position.copy(cot);
      const u = pu.clone().sub(cot).normalize();
      entre(THREE, P.antebracos[i], cot, pu.clone().addScaledVector(u, 0.01 * s));
      // mão (v2): palma achatada + 4 dedos + polegar. Eixos da mão: u (antebraço → dedos), w (largura da palma), nP (normal da palma)
      const centro = pu.clone().addScaledVector(u, D.mao * 0.42);
      const gesto = e.gestos[i] || 'aberta';
      let w = lT.clone().addScaledVector(u, -lT.dot(u)); if (w.lengthSq() < 1e-6) w.set(1, 0, 0); w.normalize();
      const nP = v3().crossVectors(u, w).multiplyScalar(sd);          // palma voltada para dentro/baixo
      P.maos[i].position.copy(centro);
      P.maos[i].quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(w, u, nP));
      P.maos[i].scale.set(0.043 * s, 0.05 * s, 0.022 * s);
      // curvatura dos dedos por gesto (rad): aberta 0,15; segura 1,5; punho/polegar 2,3; apontar: indicador reto, os outros fechados
      const curva = { aberta: [0.15, 0.15, 0.15, 0.2], segura: [1.4, 1.5, 1.5, 1.5], punho: [2.3, 2.3, 2.3, 2.3], polegar: [2.3, 2.3, 2.3, 2.3], apontar: [0.05, 2.3, 2.3, 2.3] }[gesto] || [0.15, 0.15, 0.15, 0.2];
      P.dedos[i].forEach((dd, k) => {
        const L = (k === 3 ? 0.04 : 0.052) * s * (gesto === 'apontar' && k === 0 ? 1.15 : 1);
        const base = centro.clone().addScaledVector(u, 0.042 * s).addScaledVector(w, -sd * (k - 1.5) * 0.0215 * s);
        const c = curva[k], dir = u.clone().multiplyScalar(Math.cos(c)).addScaledVector(nP, -Math.sin(c));
        entre(THREE, dd, base, base.clone().addScaledVector(dir, L));
      });
      const pol = P.polegares[i]; pol.visible = true;
      const bp = centro.clone().addScaledVector(w, sd * 0.03 * s).addScaledVector(u, -0.005 * s);
      if (gesto === 'polegar') entre(THREE, pol, bp, bp.clone().add(v3(0, 0.065 * s, 0)));                       // polegar para cima (mundo +y)
      else if (gesto === 'aberta') entre(THREE, pol, bp, bp.clone().addScaledVector(u, 0.035 * s).addScaledVector(w, sd * 0.025 * s));
      else entre(THREE, pol, bp, bp.clone().addScaledVector(u, 0.03 * s).addScaledVector(nP, -0.02 * s).addScaledVector(w, -sd * 0.012 * s));
      ancoras['mao' + i] = centro.clone();
    }
    ancoras.cabeca = cabC.clone(); ancoras.topo = cabC.clone().add(v3(0, rh * 1.2, 0)); ancoras.peito = peito.clone();
    // clarão do choque: emissivo quente fraco no contorno (pele) — só durante o defeito
    const fl = Math.max(0, ch) * (0.55 + 0.45 * Math.sin(t * 40));
    Mt.pele.emissive.setRGB(0.1 * fl, 0.11 * fl, 0.16 * fl);
  }
  posar({});
  return { grupo: g, posar, ancoras, D, s, V, materiais: Mt };
}
