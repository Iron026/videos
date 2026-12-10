// EP05 v6 — esqueleto hierárquico do personagem (código novo do EP05; nenhum recurso de terceiros).
// Substitui o "boneco de cápsulas soltas" da v5 (diagnóstico: docs/v6/01_diagnostico.md):
//   · ossos em hierarquia (raiz → pelve → lombar → peito → clavícula → braço → antebraço → mão; pelve → coxa → canela → pé;
//     peito → pescoço → cabeça). As malhas são FILHAS dos ossos: girar o tronco leva braços e cabeça; nada fica "solto".
//   · cada osso tem eixos anatômicos fixos (−y ao longo do osso, +z anterior, x = eixo da dobradiça) → a torção dos membros
//     é sempre definida (na v5 era arbitrária).
//   · IK de 2 ossos com VETOR DE POLO e LIMITES (cotovelo 0–145°, joelho 0–150°, torção do antebraço ±100°, desvio do punho 75°),
//     alcance com margem (o braço nunca trava esticado), alvo empurrado para fora do tronco e polo girado se o cotovelo entrar
//     no tronco (prevenção de interpenetração).
//   · tudo é função PURA da pose pedida (o motor renderiza quadros fora de ordem e em paralelo).
// Convenção do personagem: metros; y para cima; com yaw = 0 ele olha para +z; LADO DIREITO = −x local. Índice 0 = direito.

export const LIMITES = {
  cotovelo_flexao_max: 145 * Math.PI / 180,   // ângulo de flexão (0 = esticado). Interior mínimo = 35°
  joelho_flexao_max: 150 * Math.PI / 180,
  alcance: 0.985,                              // fração do comprimento total do membro (nunca trava reto)
  torcao_antebraco: 1.75,                      // rad (pronação/supinação somadas ao antebraço)
  desvio_punho: 75 * Math.PI / 180,            // ângulo máximo da mão em relação ao antebraço (após a torção)
  elevacao_braco: 150 * Math.PI / 180,         // ângulo máximo entre o braço e a vertical para baixo do tronco
  cabeca_yaw: 1.2, cabeca_pitch: 0.7, cabeca_roll: 0.35,
};

export function criarEsqueleto(THREE, D, s) {
  const O = (nome, pai, x = 0, y = 0, z = 0) => { const o = new THREE.Object3D(); o.name = nome; o.position.set(x, y, z); if (pai) pai.add(o); return o; };
  const raiz = O('raiz', null);
  const pelve = O('pelve', raiz, 0, D.yQuadril, 0);
  const lombar = O('lombar', pelve, 0, 0.06 * s, 0);
  const peito = O('peito', lombar, 0, 0.24 * s, 0);
  const pescoco = O('pescoco', peito, 0, 0.25 * s, 0);
  const cabeca = O('cabeca', pescoco, 0, 0.1 * s + D.rh * 0.95, 0.015 * s);
  const clav = [0, 1].map(i => O('clavicula' + i, peito, (i ? 1 : -1) * 0.04 * s, 0.18 * s, 0));
  const braco = [0, 1].map(i => O('braco' + i, clav[i], (i ? 1 : -1) * (D.ombro - 0.04 * s), 0, 0));
  const antebraco = [0, 1].map(i => O('antebraco' + i, braco[i], 0, -D.braco, 0));
  const mao = [0, 1].map(i => O('mao' + i, antebraco[i], 0, -D.antebraco, 0));
  const coxa = [0, 1].map(i => O('coxa' + i, pelve, (i ? 1 : -1) * D.quadril, 0, 0));
  const canela = [0, 1].map(i => O('canela' + i, coxa[i], 0, -D.coxa, 0));
  const pe = [0, 1].map(i => O('pe' + i, canela[i], 0, -D.canela, 0));
  return { raiz, pelve, lombar, peito, pescoco, cabeca, clav, braco, antebraco, mao, coxa, canela, pe };
}

// ---------------------------------------------------------------------------------------------------------------------
// utilitários (instanciados uma vez por esqueleto, para não alocar a cada quadro)
export function criarSolver(THREE, D, s, E) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
  const tmpQ = Q(), tmpQ2 = Q(), tmpM = new THREE.Matrix4(), up = new THREE.Vector3(0, 1, 0);
  const qMundo = (o, out = Q()) => o.getWorldQuaternion(out);
  const pMundo = (o, out = V()) => o.getWorldPosition(out);
  // define a rotação LOCAL de `o` para que sua orientação no MUNDO seja qW
  function porMundo(o, qW) { qMundo(o.parent, tmpQ); o.quaternion.copy(tmpQ.invert().multiply(qW)); o.updateMatrixWorld(true); }
  // orientação de um osso a partir de eixos de mundo (y = do filho para o pai, isto é, −direção do osso; z = anterior)
  function base(eixoY, eixoZ, out = Q()) {
    const y = eixoY.clone().normalize(); const z = eixoZ.clone().addScaledVector(y, -eixoZ.dot(y));
    if (z.lengthSq() < 1e-10) z.set(0, 0, 1).addScaledVector(y, -y.z); z.normalize();
    const x = V().crossVectors(y, z).normalize();
    tmpM.makeBasis(x, y, z); return out.setFromRotationMatrix(tmpM);
  }
  // distância de um ponto ao segmento ab
  function distSeg(p, a, b) { const ab = V().subVectors(b, a), ap = V().subVectors(p, a); const k = Math.max(0, Math.min(1, ap.dot(ab) / Math.max(1e-9, ab.lengthSq()))); return ap.sub(ab.multiplyScalar(k)).length(); }
  function pontoSeg(p, a, b) { const ab = V().subVectors(b, a); const k = Math.max(0, Math.min(1, V().subVectors(p, a).dot(ab) / Math.max(1e-9, ab.lengthSq()))); return a.clone().addScaledVector(ab, k); }

  // eixo do tronco no mundo (para a prevenção de interpenetração): da lombar ao topo do peito; raio elíptico aproximado
  function eixoTronco() { const a = pMundo(E.lombar), b = pMundo(E.pescoco); return { a, b, r: 0.15 * s }; }

  // ---- IK de 2 ossos com polo e limites. Retorna diagnóstico (para os testes) ----------------------------------------
  // sup/inf: ossos (Object3D) do segmento superior e inferior; ext: osso da extremidade (mão/pé);
  // alvo: posição de mundo da EXTREMIDADE (punho/tornozelo); polo: direção de mundo para onde vai o cotovelo/joelho;
  // dobra: +1 = o inferior dobra para a frente do eixo (+z do sup) [braço]; −1 = para trás [perna]
  function ik2(sup, inf, l1, l2, alvo, polo, dobra, flexMax, desvio = null) {
    sup.parent.updateMatrixWorld(true);
    const S = pMundo(sup); let d0 = V().subVectors(alvo, S); let d = d0.length(); const dir = d0.clone().divideScalar(Math.max(d, 1e-9));
    const dMax = (l1 + l2) * LIMITES.alcance, dMin = Math.sqrt(l1 * l1 + l2 * l2 - 2 * l1 * l2 * Math.cos(Math.PI - flexMax));
    const excesso = Math.max(0, d - dMax), falta = Math.max(0, dMin - d);
    d = Math.min(dMax, Math.max(dMin, d));
    const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    const p = polo.clone().addScaledVector(dir, -polo.dot(dir)); if (p.lengthSq() < 1e-10) p.set(0, 0, 1).addScaledVector(dir, -dir.z); p.normalize();
    const J = S.clone().addScaledVector(dir, a).addScaledVector(p, h);              // cotovelo/joelho
    const W = S.clone().addScaledVector(dir, d);                                     // extremidade efetiva
    // superior: −y ao longo (S→J); +z: lado para onde o inferior dobra (perpendicular, no plano S-J-W)
    const along = V().subVectors(J, S).normalize();
    const lado = V().subVectors(W, J); lado.addScaledVector(along, -lado.dot(along));
    let zS = lado.lengthSq() > 1e-10 ? lado.normalize().multiplyScalar(dobra) : p.clone().multiplyScalar(-dobra);
    porMundo(sup, base(along.clone().negate(), zS));
    // inferior: dobradiça em x local; flexão φ = π − ângulo interior
    const cosI = (l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), phi = Math.PI - Math.acos(Math.max(-1, Math.min(1, cosI)));
    inf.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), -dobra * phi); inf.updateMatrixWorld(true);
    return { junta: J, extremo: W, excesso, falta, flexao: phi, desvio };
  }

  // ---- braço ------------------------------------------------------------------------------------------------------
  // b: { alvo: Vector3 (punho, mundo) | null, polo: Vector3 (mundo) | null, orient: Quaternion (mão, mundo) | null,
  //      torcao: rad (antebraço, quando não há orient), flexPunho: rad }
  function braco(i, b, frente, lateralCorpo) {
    const sd = i ? 1 : -1; const sup = E.braco[i], inf = E.antebraco[i], mao = E.mao[i];
    const L1 = D.braco, L2 = D.antebraco;
    E.clav[i].updateMatrixWorld(true);
    const S = pMundo(sup);
    const baixo = new THREE.Vector3(0, -1, 0).applyQuaternion(qMundo(E.peito, tmpQ2));
    let alvo = b.alvo ? b.alvo.clone() : S.clone().addScaledVector(baixo, (L1 + L2) * 0.97).addScaledVector(frente, 0.05 * s).addScaledVector(lateralCorpo, sd * 0.06 * s);
    const diag = { alvoPedido: alvo.clone(), empurrado: 0, elevacaoLimitada: 0 };
    // limite de elevação do braço (ângulo entre ombro→alvo e o "para baixo" do tronco)
    const v = V().subVectors(alvo, S), el = v.angleTo(baixo);
    if (el > LIMITES.elevacao_braco) {
      const eixo = V().crossVectors(baixo, v).normalize(); const nv = baixo.clone().applyAxisAngle(eixo, LIMITES.elevacao_braco).multiplyScalar(v.length());
      alvo = S.clone().add(nv); diag.elevacaoLimitada = el - LIMITES.elevacao_braco;
    }
    // tronco = cilindro ELÍPTICO no referencial do peito (semi-eixos 0,19 × 0,12 m·s: largura × profundidade do torno)
    const tr = eixoTronco(), qP = qMundo(E.peito, Q()), qPi = qP.clone().invert(), hT = V().subVectors(tr.b, tr.a).applyQuaternion(qPi).y;
    const dentro = (pt, r) => { const l = V().subVectors(pt, tr.a).applyQuaternion(qPi); if (l.y < 0.05 || l.y > hT + 0.02) return 0;
      const a = 0.19 * s + r, b = 0.12 * s + r, re = Math.hypot(l.x / a, l.z / b); return re < 1 ? (1 - re) * Math.min(a, b) : 0; };
    // alvo fora do tronco: a mão não entra no corpo (empurra para a superfície da elipse + raio da mão)
    { const l = V().subVectors(alvo, tr.a).applyQuaternion(qPi), a = 0.19 * s + 0.035 * s, b = 0.12 * s + 0.035 * s, re = Math.hypot(l.x / a, l.z / b);
      if (re < 1 && l.y > 0.05 && l.y < hT + 0.02) { const k = 1 / Math.max(re, 1e-3); const nl = V(l.x * k, l.y, l.z * k); if (re < 1e-3) nl.set(0, l.y, b);
        const novo = nl.applyQuaternion(qP).add(tr.a); diag.empurrado = novo.distanceTo(alvo); alvo = novo; } }
    // polo: padrão = cotovelo para fora, um pouco para trás e para baixo; se entrar no tronco, gira para fora
    const poloBase = b.polo ? b.polo.clone().normalize() : V().addScaledVector(lateralCorpo, sd * 0.85).addScaledVector(frente, -0.45).add(new THREE.Vector3(0, -0.55, 0)).normalize();
    // prevenção de interpenetração do cotovelo/antebraço com o tronco: correção CONTÍNUA do polo, proporcional à penetração
    // medida com o polo pedido (uma escolha discreta entre polos fazia o cotovelo saltar quando a penetração cruzava o limiar)
    const penDe = rr => { let pen = dentro(rr.junta, 0.043 * s); for (let k = 1; k < 6; k++) pen = Math.max(pen, dentro(rr.junta.clone().lerp(rr.extremo, k / 6), 0.045 * s)); return pen; };
    let r = ik2(sup, inf, L1, L2, alvo, poloBase, +1, LIMITES.cotovelo_flexao_max);
    const pen0 = penDe(r), giro = Math.min(1, pen0 / 0.05);
    if (giro > 0) { const polo = poloBase.clone().lerp(lateralCorpo.clone().multiplyScalar(sd), giro * giro * (3 - 2 * giro)).normalize(); r = ik2(sup, inf, L1, L2, alvo, polo, +1, LIMITES.cotovelo_flexao_max); }
    r.giroPolo = giro; r.penetracao = penDe(r);
    // mão: orientação pedida (mundo) → torção do antebraço (limitada) + desvio do punho (limitado)
    const qInfSemTorcao = qMundo(inf, Q());
    let torcao = b.torcao ?? 0, resid = null;
    if (b.orient) {
      const rel = qInfSemTorcao.clone().invert().multiply(b.orient);
      const tw = 2 * Math.atan2(rel.y, rel.w);                       // torção em torno do eixo y do antebraço
      torcao = Math.max(-LIMITES.torcao_antebraco, Math.min(LIMITES.torcao_antebraco, Math.atan2(Math.sin(tw), Math.cos(tw))));
      resid = Q().setFromAxisAngle(up, -torcao).multiply(rel);       // o que sobra para o punho
    }
    inf.quaternion.multiply(Q().setFromAxisAngle(up, torcao)); inf.updateMatrixWorld(true);
    if (resid) {
      const ang = 2 * Math.acos(Math.min(1, Math.abs(resid.w)));
      if (ang > LIMITES.desvio_punho) { const k = LIMITES.desvio_punho / ang; resid = Q().slerp(resid, k); }
      mao.quaternion.copy(resid); r.desvioPunho = Math.min(ang, LIMITES.desvio_punho); r.desvioPedido = ang;
    } else { mao.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), b.flexPunho ?? 0.12); r.desvioPunho = 0; r.desvioPedido = 0; }
    mao.updateMatrixWorld(true);
    return Object.assign(r, diag, { alvoUsado: alvo });
  }

  // ---- perna: pé plantado (posição e yaw no mundo) ----------------------------------------------------------------
  function perna(i, pe) {
    const sup = E.coxa[i], inf = E.canela[i], ext = E.pe[i];
    const tornozelo = new THREE.Vector3(pe.x, (pe.y ?? 0) + D.tornozelo, pe.z);
    const fr = new THREE.Vector3(Math.sin(pe.yaw), 0, Math.cos(pe.yaw)), lat = new THREE.Vector3(Math.cos(pe.yaw), 0, -Math.sin(pe.yaw));
    const polo = fr.clone().addScaledVector(lat, (i ? 1 : -1) * 0.12).normalize();   // joelho para a frente, um pouco para fora
    const r = ik2(sup, inf, D.coxa, D.canela, tornozelo, polo, -1, LIMITES.joelho_flexao_max);
    // pé: plano no chão, com o yaw do pé (e inclinação quando levantado no passo)
    const qPe = Q().setFromEuler(new THREE.Euler(pe.pitch ?? 0, pe.yaw, 0, 'YXZ'));
    porMundo(ext, qPe);
    return r;
  }
  return { braco, perna, porMundo, base, qMundo, pMundo, eixoTronco, distSeg };
}
