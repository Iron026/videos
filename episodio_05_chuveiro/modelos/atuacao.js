// EP05 v6 — camada de ATUAÇÃO: transforma a "partitura" de um personagem (dados gerados por producao/acoes.py) no estado de
// pose do instante t. Função PURA de (dados, t, objetos): o motor renderiza quadros fora de ordem e em paralelo.
// Código novo do EP05; nenhum recurso de terceiros. Usada pelas cenas (producao/cenas.js), pelos testes isolados (testes/v6)
// e pelos testes métricos em Node (testes/v6/metricas) — o MESMO código nos três lugares.
//
// Princípios aplicados (pedido do proprietário, v6):
//   · transições com curvas de aceleração/desaceleração (smootherstep), antecipação ('antecipa') e acomodação ('mola');
//   · a mão anda em ARCO (curva de Bézier afastada do corpo), não em linha reta;
//   · sobreposição: chaves de mão, corpo, cabeça e olhos têm tempos próprios (os olhos lideram, a cabeça segue);
//   · contato: alvo de mão preso ao referencial de um OBJETO (ex.: manopla do registro) → a mão acompanha o objeto;
//   · pés plantados no mundo; passos explícitos com arco do pé e transferência de peso (a pelve vai sobre o pé de apoio);
//   · piscadas determinísticas (intervalos variados + nas grandes mudanças de olhar), respiração e balanço sutil;
//   · choque = contração breve (ombros sobem, tronco recua, cabeça encolhe) e vibração pequena, NÃO tremor de corpo inteiro.
import { EXPRESSOES } from './expressoes.js';
import { GESTOS } from './personagem.js';

// ----------------------------------------------------------------------------------------------- curvas
const cl = x => Math.max(0, Math.min(1, x));
export const CURVAS = {
  linear: x => x,
  suave: x => x * x * x * (x * (x * 6 - 15) + 10),                 // smootherstep: sai e chega devagar
  entra: x => x * x * x,                                              // acelera (sai devagar, chega rápido)
  sai: x => 1 - Math.pow(1 - x, 3),                                   // desacelera (chega devagar: contato, pouso)
  rapido: x => 1 - Math.pow(1 - x, 4),                                // reação (choque, susto)
  antecipa: x => { const c = 1.3; return x < 0.5 ? (Math.pow(2 * x, 2) * ((c + 1) * 2 * x - c)) / 2 : (Math.pow(2 * x - 2, 2) * ((c + 1) * (x * 2 - 2) + c) + 2) / 2; },
  mola: x => { const c = 1.25; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); },   // passa um pouco e acomoda
};
const curva = n => CURVAS[n || 'suave'] || CURVAS.suave;

// ----------------------------------------------------------------------------------------------- utilidades
const lerp = (a, b, k) => a + (b - a) * k;
const mix = (a, b, k) => Array.isArray(a) ? a.map((x, i) => mix(x, b[i], k)) : (typeof a === 'number' ? lerp(a, b, k) : (k < 0.5 ? a : b));
const hash = (k, sem) => { const x = Math.sin(k * 12.9898 + sem * 78.233) * 43758.5453; return x - Math.floor(x); };
// dobra uma lista de chaves [t, dur, valor, curva] sobre um valor inicial (as chaves se encadeiam: cada uma parte do valor
// corrente — sobreposição natural, sem degraus)
function dobrar(chaves, t, ini, combina = mix) {
  let v = ini;
  for (const [t0, d, alvo, c] of chaves || []) { if (t <= t0) break; const k = curva(c)(cl((t - t0) / Math.max(1e-6, d))); v = combina(v, alvo, k); }
  return v;
}

// ----------------------------------------------------------------------------------------------- avaliação
// dados: partitura (ver producao/acoes.py); objetos: { nome: (t) => ({ pos:[x,y,z], quat:Quaternion }) } fornecidos pela cena
export function avaliar(THREE, dados, t, objetos = {}) {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Qn = () => new THREE.Quaternion();
  const sem = dados.semente ?? 1;
  // ---------- pés e passos ----------
  const pes = (dados.pes?.ini || [[-0.12, 0, 0], [0.12, 0, 0]]).map(p => ({ x: p[0], z: p[1], yaw: p[2], y: 0, pitch: 0 }));
  let pesoPasso = 0;                                                    // −1 apoio no pé esquerdo … +1 apoio no direito
  // pés "vistos pela pelve": cada pé conta para o centro do corpo numa janela estendida (da saída do pé até o assentamento,
  // 0,18 s depois do pouso), não só no voo do pé. Assim passos seguidos somam um deslocamento ÚNICO e contínuo do quadril
  // (antes: a pelve seguia o ponto médio dos pés e andava aos trancos, 33 mm/quadro, parava e dava outro tranco)
  const pesC = pes.map(f => ({ ...f }));
  for (const [t0, t1, i, alvo, alt, pre = 0.12] of dados.pes?.passos || []) {
    const a0 = t0, a1 = t1 + 0.18; if (t <= a0) continue;   // começa quando o pé sai (antes disso a perna de apoio esticaria além do alcance)
    const kC = CURVAS.suave(cl((t - a0) / (a1 - a0))), fc = pesC[i], dc = { ...fc };
    fc.x = lerp(dc.x, alvo[0], kC); fc.z = lerp(dc.z, alvo[1], kC);
  }
  for (const [t0, t1, i, alvo, alt, pre = 0.12] of dados.pes?.passos || []) {
    // transferência de peso: envelope contínuo que começa `pre` s antes do pé sair (0,12 s por padrão; 0,25 s no 1º passo
    // de um deslocamento) e se desfaz depois que ele pousa (soma de todos os passos: sem degrau quando um passo começa antes
    // do anterior terminar)
    const sE = x => x * x * (3 - 2 * x), envP = sE(cl((t - (t0 - pre)) / pre)) * (1 - sE(cl((t - t1) / 0.2)));   // subida e soltura suaves
    pesoPasso += (i === 0 ? -1 : 1) * 0.6 * envP;   // em passo (transferência dinâmica) o centro de massa não chega todo sobre o pé
    if (t <= t0) continue;
    const u = cl((t - t0) / (t1 - t0)), k = CURVAS.suave(u), f = pes[i];
    const de = { ...f };
    f.x = lerp(de.x, alvo[0], k); f.z = lerp(de.z, alvo[1], k); f.yaw = lerp(de.yaw, alvo[2], k);
    f.y = (alt ?? 0.06) * Math.sin(Math.PI * u) * (u < 1 ? 1 : 0); f.pitch = -0.25 * Math.sin(Math.PI * u) * (u < 1 ? 1 : 0);
  }
  pesoPasso = Math.max(-1, Math.min(1, pesoPasso));
  // ---------- corpo ----------
  const corpo = dobrar(dados.corpo, t, Object.assign({ yaw: 0, flexao: 0, lateral: 0, torcao: 0, agacha: 0, dx: 0, dz: 0, pelvePitch: 0, elev: [0, 0], prot: [0, 0], peso: 0 }, dados.corpo0 || {}),
    (a, b, k) => { const o = { ...a }; for (const c in b) o[c] = mix(a[c] ?? (Array.isArray(b[c]) ? b[c].map(() => 0) : 0), b[c], k); return o; });
  const yaw = corpo.yaw;
  const fw = V(Math.sin(yaw), 0, Math.cos(yaw)), lt = V(Math.cos(yaw), 0, -Math.sin(yaw));
  const meio = V((pesC[0].x + pesC[1].x) / 2, 0, (pesC[0].z + pesC[1].z) / 2);
  // balanço sutil (ação secundária) e peso: a pelve vai sobre o pé de apoio
  const balanco = (dados.balanco ?? 1) * 0.006 * Math.sin(2 * Math.PI * t / 7.3 + sem);
  const peso = Math.max(-1, Math.min(1, corpo.peso + pesoPasso));
  // peso < 0 → sobre o pé esquerdo (1); peso > 0 → sobre o direito (0). Contínuo: a pelve vai ao longo da linha entre os pés
  const desloc = V(pesC[0].x - pesC[1].x, 0, pesC[0].z - pesC[1].z).multiplyScalar(0.19 * peso);
  // ---------- choque (contração breve) ----------
  let env = 0;
  for (const [t0, d] of dados.choque || []) { const e0 = cl((t - t0) / 0.22), e = e0 * e0 * (3 - 2 * e0) * (1 - cl((t - t0 - d) / 0.3)); /* subida em 0,22 s (≈7 quadros; em close, mais rápido que isso estrobosca), suave: reflexo rápido sem salto de imagem */ env = Math.max(env, e); }
  const vib = env * Math.sin(2 * Math.PI * 7 * t);                     // 7 Hz, pequena (a 30 qps não serrilha)
  // ---------- respiração ----------
  const resp = dobrar(dados.respira, t, { amp: 1, periodo: 3.8 });
  const fase = Math.sin(2 * Math.PI * t / resp.periodo);
  const raiz = { x: meio.x, z: meio.z, yaw: yaw + 0.012 * Math.sin(2 * Math.PI * t / 9.1 + sem) * (dados.balanco ?? 1) };
  const pelve = {
    dx: desloc.dot(lt) + balanco + 0.004 * vib + corpo.dx,          // no referencial da raiz (x lateral, z frente)
    dz: desloc.dot(fw) + corpo.dz - 0.02 * env,
    dy: -corpo.agacha - 0.01 * Math.abs(pesoPasso) - 0.015 * env, pitch: corpo.pelvePitch, yaw: 0, roll: 0.03 * peso,
  };
  const coluna = { flexao: corpo.flexao - 0.12 * env, lateral: corpo.lateral - 0.04 * peso, torcao: corpo.torcao };
  const clav = [0, 1].map(i => ({ elev: (corpo.elev[i] ?? 0) + 0.24 * env + 0.012 * resp.amp * (fase + 1), prot: (corpo.prot[i] ?? 0) + 0.12 * env }));
  // ---------- olhar (olhos lideram; a cabeça segue com atraso) ----------
  const alvoMundo = (a) => {
    if (!a) return null;
    if (Array.isArray(a)) return V(...a);
    if (a.ref === 'corpo') return V(meio.x, 0, meio.z).addScaledVector(lt, a.p[0]).add(V(0, a.p[1], 0)).addScaledVector(fw, a.p[2]);
    if (a.ref === 'obj' && objetos[a.obj]) { const o = objetos[a.obj](t); return V(...o.pos).add(V(...(a.p || [0, 0, 0])).applyQuaternion(o.quat)); }
    return null;
  };
  // mudanças grandes de olhar (> 45°): os olhos lideram só parte do caminho e acompanham a cabeça (olho não gira além do
  // que a cabeça permite — coerência do olhar); mudanças pequenas: os olhos vão rápido (0,14 s)
  const olhoAprox = V(meio.x, 1.55, meio.z);
  let antes = null;
  const olharK = (dados.olhar || []).map(([t0, alvo, o = {}]) => {
    const a = alvoMundo(alvo) || V(meio.x, 1.55, meio.z).addScaledVector(fw, 2);
    const ang = antes ? a.clone().sub(olhoAprox).angleTo(antes.clone().sub(olhoAprox)) : 0; antes = a;
    const dCab = o.durCabeca ?? 0.45, dOlho = o.dur ?? (ang > 0.8 ? Math.max(0.14, dCab * 0.7) : 0.14);
    return [t0, dOlho, a, o.curva || 'sai', dCab];
  });
  const combV = (a, b, k) => a.clone().lerp(b, k);
  const ini0 = olharK.length ? olharK[0][2] : V(meio.x, 1.55, meio.z).addScaledVector(fw, 2);
  const olhos = dobrar(olharK, t, ini0, combV);
  const cabK = (dados.olhar || []).map(([t0, alvo, o = {}], j) => [t0 + (o.atrasoCabeca ?? 0.06), olharK[j][4], olharK[j][2], 'suave']);
  const alvoCab = dobrar(cabK, t, ini0, combV);
  const pesoCab = dobrar((dados.olhar || []).map(([t0, , o = {}]) => [t0, 0.4, o.peso ?? 0.75, 'suave']), t, (dados.olhar?.[0]?.[2]?.peso) ?? 0.75);
  const cabeca = dobrar(dados.cabeca, t, { yaw: 0, pitch: 0, roll: 0 }, (a, b, k) => ({ yaw: lerp(a.yaw, b.yaw ?? 0, k), pitch: lerp(a.pitch, b.pitch ?? 0, k), roll: lerp(a.roll, b.roll ?? 0, k) }));
  cabeca.pitch += 0.1 * env; cabeca.roll += 0.02 * vib;   // no choque a cabeça encolhe (queixo para baixo)
  // micro-sacadas dos olhos (pequenas, a cada ~1,3 s), só quando o olhar está parado
  const ks = Math.floor(t / 1.3), sac = 0.012;
  olhos.add(V((hash(ks, sem) - 0.5) * sac, (hash(ks + 7, sem) - 0.5) * sac, 0));
  // ---------- mãos ----------
  const corpoParaMundo = (p) => V(meio.x, 0, meio.z).addScaledVector(lt, p[0]).add(V(0, p[1], 0)).addScaledVector(fw, p[2]);
  const dirCorpo = (d) => V(0, 0, 0).addScaledVector(lt, d[0]).add(V(0, d[1], 0)).addScaledVector(fw, d[2]).normalize();
  // orientação da mão a partir de "dedos" (direção dos dedos) e "palma" (normal da palma), em mundo
  const orientDe = (i, dedos, palma) => {
    const sd = i ? 1 : -1, yW = dedos.clone().negate().normalize(), pal = palma.clone().addScaledVector(yW, -palma.dot(yW)).normalize();
    const xW = pal.multiplyScalar(-sd), zW = V().crossVectors(xW, yW).normalize(); xW.crossVectors(yW, zW).normalize();
    return Qn().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xW, yW, zW));
  };
  const alvoMao = (i, a) => {
    const sd = i ? 1 : -1;
    if (!a || a.ref === 'solto') {                                      // braço solto: pende junto à coxa, cotovelo para TRÁS, palma para dentro
      // o braço solto pende do CORPO: acompanha a pelve (peso transferido, deslocamentos), não o ponto médio dos pés
      const p = corpoParaMundo([sd * 0.262, 0.745 - corpo.agacha, 0.03]).add(desloc).addScaledVector(lt, corpo.dx).addScaledVector(fw, corpo.dz);
      return { pos: p, quat: orientDe(i, dirCorpo([0.04 * sd, -1, 0.08]), dirCorpo([-sd, 0, 0.1])), polo: dirCorpo([sd * 0.3, -0.25, -1]) };
    }
    if (a.ref === 'obj') {
      const o = objetos[a.obj] ? objetos[a.obj](t) : { pos: [0, 1, 0], quat: Qn() };
      const pos = V(...o.pos).add(V(...a.p).applyQuaternion(o.quat));
      const quat = o.quat.clone().multiply(orientDe(i, V(...a.dedos), V(...a.palma)));
      return { pos, quat, polo: a.polo ? dirCorpo(a.polo) : null };
    }
    const pos = a.ref === 'mundo' ? V(...a.p) : corpoParaMundo(a.p);
    const dd = a.ref === 'mundo' ? V(...(a.dedos || [0, -1, 0])).normalize() : dirCorpo(a.dedos || [0, -1, 0.2]);
    const pp = a.ref === 'mundo' ? V(...(a.palma || [-sd, 0, 0])).normalize() : dirCorpo(a.palma || [-sd, 0, 0]);
    return { pos, quat: orientDe(i, dd, pp), polo: a.polo ? dirCorpo(a.polo) : null };
  };
  // polo padrão (o mesmo do rig): cotovelo para fora, um pouco para trás e para baixo — concreto, para INTERPOLAR (sem degrau)
  const poloPadrao = i => V().addScaledVector(lt, (i ? 1 : -1) * 0.85).addScaledVector(fw, -0.45).add(V(0, -0.55, 0)).normalize();
  const bracos = [0, 1].map(i => {
    const ks = (dados.maos?.[i]) || [];
    let cur = alvoMao(i, dados.maos0?.[i] || { ref: 'solto' });
    let polo = cur.polo || poloPadrao(i);
    for (const [t0, d, a, c, o = {}] of ks) {
      if (t <= t0) break;
      const k = curva(c)(cl((t - t0) / Math.max(1e-6, d))); const al = alvoMao(i, a);
      // arco: ponto de controle afastado do eixo do corpo (a mão não corta caminho por dentro do tronco)
      const meioP = cur.pos.clone().lerp(al.pos, 0.5), dist = cur.pos.distanceTo(al.pos);
      const fora = V(meioP.x - meio.x, 0, meioP.z - meio.z); if (fora.lengthSq() < 1e-6) fora.copy(fw); fora.normalize();
      const C = meioP.clone().addScaledVector(fora, Math.min(0.12, (o.arco ?? 0.22) * dist)).add(V(0, Math.min(0.05, 0.08 * dist), 0));
      const pos = cur.pos.clone().multiplyScalar((1 - k) * (1 - k)).addScaledVector(C, 2 * k * (1 - k)).addScaledVector(al.pos, k * k);
      polo = polo.clone().lerp(al.polo || poloPadrao(i), k).normalize();
      cur = { pos, quat: cur.quat.clone().slerp(al.quat, k), polo };
    }
    return { alvo: cur.pos, orient: cur.quat, polo };
  });
  const maos = [0, 1].map(i => {
    const g = dobrar((dados.dedos?.[i] || []).map(([t0, d, nome]) => [t0, d, GESTOS[nome] || GESTOS.relaxada, 'suave']), t, GESTOS[dados.dedos0?.[i]] || GESTOS.relaxada,
      (a, b, k) => ({ dedos: mix(a.dedos, b.dedos, k), polegar: mix(a.polegar, b.polegar, k) }));
    return g;
  });
  // ---------- rosto ----------
  const exprK = (dados.expr || []).map(([t0, d, e]) => [t0, d, typeof e === 'string' ? EXPRESSOES[e] : e, 'suave']);
  const base = Object.assign({}, EXPRESSOES.neutro, typeof dados.expr0 === 'string' ? EXPRESSOES[dados.expr0] : (dados.expr0 || {}));
  const rosto = dobrar(exprK, t, base, (a, b, k) => { const o = { ...a }; for (const c in b) o[c] = mix(a[c] ?? b[c], b[c], k); return o; });
  // piscadas: automáticas (intervalos 2,4–4,6 s, determinísticos) + nas grandes mudanças de olhar + extras; nunca no choque
  const piscar = [];
  const ti = dados.inicio ?? 0, tf = dados.fim ?? (ti + 200);
  for (let k = 0, tb = ti + 0.7 + hash(1, sem); tb < tf; k++, tb += 2.4 + 2.2 * hash(k + 3, sem)) piscar.push(tb);
  (dados.olhar || []).forEach(([t0, , o = {}]) => { if (o.piscar) piscar.push(t0 + 0.02); });
  for (const tb of dados.piscarExtra || []) piscar.push(tb);
  let pis = 0;
  for (const tb of piscar) {
    if ((dados.semPiscar || []).some(([a, b]) => tb >= a && tb <= b) || env > 0.05) continue;
    const u = t - tb; if (u < 0 || u > 0.2) continue;
    pis = Math.max(pis, u < 0.06 ? u / 0.06 : (u < 0.1 ? 1 : 1 - (u - 0.1) / 0.1));
  }
  rosto.palpebra = Math.max(rosto.palpebra, lerp(rosto.palpebra, 0.98, pis));
  rosto.arrepio = Math.max(rosto.arrepio ?? 0, dobrar(dados.arrepio, t, 0));
  return {
    pose: { raiz, pelve, coluna, clav, olharCabeca: alvoCab.toArray(), pesoCabeca: pesoCab, cabeca, bracos, pes, maos, respira: resp.amp * fase },
    rosto, olhar: olhos.toArray(), choque: env, t, /* intensidade contínua: o clarão não alterna quadro a quadro */ toalha: !!dados.toalha,
    _info: { env, pis, pesoPasso, peso },
  };
}
