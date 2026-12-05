// Cenas do EP04 completo (produção da prévia). Padrão mínimo: PoC V2 aprovada (mesmo modelo, luzes, câmeras e regras).
// Regras herdadas: a posição da cabine vem SEMPRE de um perfil físico (ciencia/modelo.json); nada de keyframe de posição.
// Pessoas e carrinho: tempos em tempo GLOBAL da narração (a mesma definição vale em planos vizinhos: continuidade).
import { estilizar } from '/episodio_04_elevador/modelos/v2/estilo.js';
import * as THREE from 'three';
import { criarElevador, materiais } from '/episodio_04_elevador/modelos/elevador_v2.js';
import { criarPessoa, trajetoria, marcha } from '/episodio_04_elevador/modelos/v2/pessoas.js';
import { criarCarrinho, criarPalete, criarPaleteira, materiaisCarga } from '/episodio_04_elevador/modelos/v2/cargas.js';
import * as EXTRA from './cenas_extra.js';
import { criarEntorno, ambientarHalls, ambientarUsos } from '/episodio_04_elevador/modelos/v2/entorno.js';
import { afastarCoplanares } from '/episodio_04_elevador/modelos/v2/coplanares.js';

let MAT = null, MCG = null;
const mats = () => (MAT = MAT || estilizar(THREE, materiais(THREE)));   // v9: direção de arte da produção (modelos/v2/estilo.js)
const matsCarga = () => (MCG = MCG || materiaisCarga(THREE, mats()));
// Inox sem anisotropia (só na produção do EP04; a PoC V2 não muda). Na geometria com UV de mundo e chanfros (RoundedBox),
// a anisotropia do MeshPhysicalMaterial gerava pixels isolados muito acima do limiar do bloom ("vaga-lumes") que piscavam
// com o movimento das folhas de porta (S41, q3301–3305). Diagnóstico: tingir a folha de vermelho tingiu os pontos;
// rugosidade e mapa de normais não os alteravam; anisotropia 0 os eliminou (0 reprovações no verificador). Demais
// parâmetros (cor, mapa escovado, rugosidade, normais) idênticos aos da V2.
const MSA = new Map();
const semAniso = (x) => {
  if (!x || !(x.anisotropy > 0)) return x;
  if (!MSA.has(x)) MSA.set(x, Object.assign(x.clone(), { anisotropy: 0 }));
  return MSA.get(x);
};
export function semAnisotropia(grupo) {
  grupo.traverse(m => { if (m.isMesh) m.material = Array.isArray(m.material) ? m.material.map(semAniso) : semAniso(m.material); });
}
const V3 = a => new THREE.Vector3(...a);
const rngPed = (semente) => { let a = semente >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const sm = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

// ---------- estado da cabine: viagem (perfil físico) ou parada num nível; portas por chaves (tempo local) ----------
export function posicaoCabine(plano, U, t) {
  const c = plano.cabine || {};
  if (c.sequencia) {   // várias viagens em tempo real τ = (t − t_ref) × escala (time-lapse); entre viagens a cabine fica parada
    const tr = (t - c.t_ref) * (c.escala_tempo || 1); let x = c.x0 ?? 0;
    for (const q of c.sequencia) { if (tr < q.t_ini) break; const P = U.CURVAS[q.perfil || 'perfil_viagem'], s = U.A.amostrar(P.x_m, P.fps, tr - q.t_ini); x = q.base + q.sentido * s; }
    return x;
  }
  const v = c.viagem || plano.viagem;
  if (!v) return c.x ?? 0;
  const P = U.CURVAS[v.perfil || 'perfil_viagem'];
  const tau = (v.tau_em_t0 + t) * (v.escala_tempo || 1);
  const s = U.A.amostrar(P.x_m, P.fps, tau);
  const base = v.base ?? (v.sentido > 0 ? 0 : P.distancia_m);
  return base + (v.sentido > 0 ? s : -s);
}
export function valorChaves(ch, lt, padrao = 0) {
  if (!ch || !ch.length) return padrao;
  if (lt <= ch[0][0]) return ch[0][1];
  for (let k = 0; k + 1 < ch.length; k++) if (lt <= ch[k + 1][0]) return U_lerp(ch[k][1], ch[k + 1][1], sm((lt - ch[k][0]) / Math.max(1e-6, ch[k + 1][0] - ch[k][0])));
  return ch[ch.length - 1][1];
}
const U_lerp = (a, b, k) => a + (b - a) * k;

// ---------- palco: identidade no fundo; mesmo conjunto de luzes da PoC V2 ----------
export function palco(U, o) {
  const s = new THREE.Scene();
  s.background = U.corFundo(o.fundo || U.ID.fundo);
  s.fog = new THREE.Fog(s.background.clone(), o.nevoa?.[0] ?? 60, o.nevoa?.[1] ?? 150);
  s.environment = U.ENV; s.environmentIntensity = o.env ?? 0.85;
  const alvo = V3(o.alvoLuz || [0, 1, 0]);
  const key = new THREE.DirectionalLight(o.corSol ?? 0xfff0dc, o.sol ?? 2.3);
  key.position.copy(alvo).add(V3(o.solDir ?? [6, 7, 4]));
  key.target.position.copy(alvo);
  if (U.P.sombras) {
    key.castShadow = true; key.shadow.mapSize.set(U.P.mapa_sombra || 1024, U.P.mapa_sombra || 1024);
    const c = key.shadow.camera, e = o.sombraTam ?? 5; c.left = c.bottom = -e; c.right = c.top = e; c.near = 0.5; c.far = o.sombraLonge ?? 40;
    key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 3;
  }
  const rim = new THREE.DirectionalLight(o.corContra ?? 0xa8c2ff, o.contra ?? 0.7);
  rim.position.copy(alvo).add(V3(o.contraDir ?? [-5, 6, -8])); rim.target.position.copy(alvo);
  const hemi = new THREE.HemisphereLight(0xd6e2ff, 0x3a332c, o.ceu ?? 0.45);
  const spot = new THREE.SpotLight(0xffe0b0, 0, 7, 0.32, 0.75, 1.6);
  s.add(key, key.target, rim, rim.target, hemi, spot, spot.target);
  // luzes pontuais extras (ex.: luminárias do hall): [{pos, cor, i, dist}]
  for (const l of o.pontuais || []) { const p = new THREE.PointLight(l.cor ?? 0xfff1dc, l.i ?? 1, l.dist ?? 4, 1.6); p.position.set(...l.pos); s.add(p); }
  return { s, spot, key, rim, hemi };
}

// ---------- câmeras ----------
const vec = (v, E) => Array.isArray(v) ? V3(v) : E.ancoras[v.ancora]().add(V3(v.d || [0, 0, 0]));
export function cameraChaves(plano, U, lt, E) {
  const c = plano.camera, dur = plano.quadros / U.FPS - (c.segurar_s ?? 0) - (c.atraso_s ?? 0);
  const curvas = { linear: x => x, cubica: U.A.easeInOut, suave: x => x * x * (3 - 2 * x) };
  const u = (curvas[c.curva || 'suave'])(Math.min(1, Math.max(0, (lt - (c.atraso_s ?? 0)) / dur)));
  const ch = c.chaves, n = ch.length - 1;
  const cam = new THREE.PerspectiveCamera(c.fov, U.W / U.H, c.perto ?? 0.05, c.longe ?? 400);
  if (n === 0) { const p = vec(ch[0].pos, E), a = vec(ch[0].alvo, E); U.A.posicionar(cam, [p.x, p.y, p.z], [a.x, a.y, a.z]); return cam; }
  let i = Math.min(n - 1, Math.floor(u * n)); const s = u * n - i;
  const P = ch.map(k => vec(k.pos, E)), A = ch.map(k => vec(k.alvo, E));
  const cr = (L) => { const p0 = L[Math.max(0, i - 1)], p1 = L[i], p2 = L[i + 1], p3 = L[Math.min(n, i + 2)];
    const s2 = s * s, s3 = s2 * s;
    return new THREE.Vector3().addScaledVector(p0, -0.5 * s3 + s2 - 0.5 * s).addScaledVector(p1, 1.5 * s3 - 2.5 * s2 + 1).addScaledVector(p2, -1.5 * s3 + 2 * s2 + 0.5 * s).addScaledVector(p3, 0.5 * s3 - 0.5 * s2); };
  cam.fov = U.A.lerp(ch[i].fov ?? c.fov, ch[i + 1].fov ?? c.fov, s); cam.updateProjectionMatrix();
  const p = cr(P), a = cr(A);
  U.A.posicionar(cam, [p.x, p.y, p.z], [a.x, a.y, a.z]);
  return cam;
}
export function cameraLog(plano, U, lt) {
  const c = plano.camera, dur = plano.quadros / U.FPS - (c.segurar_s ?? 0);
  const cam = new THREE.PerspectiveCamera(c.fov, U.W / U.H, c.perto ?? 0.05, c.longe ?? 400);
  const u = Math.min(1, lt / dur), kl = U.A.smooth(u) * 0.35 + u * 0.65;
  const alvo = c.alvo_de.map((x, j) => U.A.lerp(x, c.alvo_para[j], kl));
  const o0 = V3(c.de).sub(V3(c.alvo_de)), o1 = V3(c.para).sub(V3(c.alvo_para));
  const d = o0.length() * Math.pow(o1.length() / o0.length(), kl);
  const dir = o0.clone().normalize().lerp(o1.clone().normalize(), kl).normalize();
  U.A.posicionar(cam, [alvo[0] + dir.x * d, alvo[1] + dir.y * d, alvo[2] + dir.z * d], alvo);
  return cam;
}
const camDe = (plano) => plano.camera?.log ? cameraLog : cameraChaves;

// ---------- setas ↑/↓ 2D presas aos objetos (as mesmas da PoC V2) ----------
export function seta(g, x, y, dir, cor, tam, alfa) {
  const h = tam, w = tam * 0.42, hc = tam * 0.42;
  g.save(); g.globalAlpha *= alfa; g.translate(x, y); if (dir < 0) g.scale(1, -1);
  g.beginPath();
  g.moveTo(0, -h / 2); g.lineTo(w, -h / 2 + hc); g.lineTo(w * 0.36, -h / 2 + hc); g.lineTo(w * 0.36, h / 2);
  g.lineTo(-w * 0.36, h / 2); g.lineTo(-w * 0.36, -h / 2 + hc); g.lineTo(-w, -h / 2 + hc); g.closePath();
  g.shadowColor = 'rgba(5,8,25,0.55)'; g.shadowBlur = tam * 0.12;
  g.fillStyle = cor; g.fill(); g.shadowBlur = 0;
  g.lineWidth = Math.max(1, tam * 0.035); g.strokeStyle = 'rgba(20,26,50,0.65)'; g.stroke();
  g.restore();
}
export function overlaySetas(plano, U, anc) {
  const cfg = plano.setas; if (!cfg) return null;
  return (g, lt, t, { telaDe, caixas }) => {
    const W = g.canvas.width, H = g.canvas.height, AS = U.AS;
    for (const s of cfg.itens) {
      const a = U.A.range(lt, cfg.de_s ?? 0, (cfg.de_s ?? 0) + 0.35) * (1 - U.A.range(lt, cfg.ate_s ?? 99, (cfg.ate_s ?? 99) + 0.3));
      if (a <= 0) continue;
      const v = anc[s.ancora]().add(V3(s.d || [0, 0, 0]));
      let [x, y] = telaDe(v); const tam = (cfg.tam ?? 0.085) * W;
      x = Math.min(AS.x[1] * W - tam * 0.5, Math.max(AS.x[0] * W + tam * 0.5, x));
      y = Math.min(AS.y[1] * H - tam * 0.6, Math.max(AS.y[0] * H + tam * 0.6, y));
      if (y + tam / 2 > U.ZL[0] * H && y - tam / 2 < U.ZL[1] * H) y = U.ZL[0] * H - tam / 2 - 2;
      seta(g, x, y, s.dir, s.cor === 'destaque' ? U.ID.destaque : U.ID.papel, tam, a);
      caixas.push({ plano: plano.id, texto: s.dir > 0 ? '↑' : '↓', x0: x - tam * 0.42, x1: x + tam * 0.42, y0: y - tam / 2, y1: y + tam / 2, alfa: a });
    }
  };
}
// Projeção na tela da cabine e do contrapeso (caixas INVISÍVEIS, alfa 0, objeto: true): o validador científico confere
// que um rótulo de massa fica associado ao objeto certo — p.ex. o "1.400 kg" do contrapeso não pode cair sobre a cabine.
// v9: além da caixa geral, cada objeto registra 'partes' — a caixa PROJETADA de cada peça (8 quinas da caixa local de
// cada malha, na matriz da malha). Em close, uma caixa única (do grupo, ou a união das peças) inclui o vazio entre peças
// finas (cabos, tirantes) e "cobria" até ~70 % da tela (S11). Os validadores medem a cobertura sobre as partes.
// Só muda o registro das caixas (nenhum pixel).
const _cn = new THREE.Vector3(), _mi = new THREE.Matrix4(), _mw = new THREE.Matrix4();
export function overlayObjetos(plano, E) {
  const alvos = [['cabine', E.partes.cab?.grupo], ['contrapeso', E.partes.cp?.grupo]].filter(([, gr]) => gr);
  if (!alvos.length) return null;
  return (g, lt, t, { telaDe, caixas }) => {
    const W = g.canvas.width, H = g.canvas.height;
    for (const [nome, gr] of alvos) {
      if (!gr.visible) continue;
      gr.updateMatrixWorld(true);
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, n = 0; const partes = [];
      gr.traverseVisible(o => {
        if (!o.isMesh || !o.geometry?.attributes?.position) return;
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        const bb = o.geometry.boundingBox, nInst = o.isInstancedMesh ? o.count : 1;
        for (let q = 0; q < nInst; q++) {
          if (o.isInstancedMesh) { o.getMatrixAt(q, _mi); _mw.multiplyMatrices(o.matrixWorld, _mi); } else _mw.copy(o.matrixWorld);
          let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9, m = 0;
          for (let k = 0; k < 8; k++) {
            _cn.set(k & 1 ? bb.max.x : bb.min.x, k & 2 ? bb.max.y : bb.min.y, k & 4 ? bb.max.z : bb.min.z).applyMatrix4(_mw);
            const [x, y, z] = telaDe(_cn); if (z > 1) continue; n++; m++;
            a0 = Math.min(a0, x); a1 = Math.max(a1, x); b0 = Math.min(b0, y); b1 = Math.max(b1, y);
          }
          if (!m) continue;
          x0 = Math.min(x0, a0); x1 = Math.max(x1, a1); y0 = Math.min(y0, b0); y1 = Math.max(y1, b1);
          a0 = Math.max(0, a0); b0 = Math.max(0, b0); a1 = Math.min(W, a1); b1 = Math.min(H, b1);
          if (a1 > a0 && b1 > b0) partes.push([Math.floor(a0), Math.ceil(a1), Math.floor(b0), Math.ceil(b1)]);
        }
      });
      if (!n) continue;
      x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(W, x1); y1 = Math.min(H, y1);
      if (x1 > x0 && y1 > y0) caixas.push({ plano: plano.id, texto: 'obj:' + nome, x0, x1, y0, y1, alfa: 0, objeto: true, partes });
    }
  };
}
const juntarOverlays = (...fs) => { fs = fs.filter(Boolean); return fs.length ? (g, lt, t, o) => { for (const f of fs) f(g, lt, t, o); } : null; };

// ---------- pessoas e carrinho (tempos globais) ----------
export function montarPessoas(plano, U, s, E, geo, yPisoFn = null) {
  const lista = [];
  const yHall = geo.niveis[plano.andar ?? 0] + 0.012;
  const P = geo.poco;
  const yPiso = yPisoFn || ((x, z, t) => (z < P.z[1] + 0.02 && Math.abs(x) < 0.62) ? posicaoCabine(plano, U, t) : yHall);
  for (const d of plano.pessoas || []) {
    const pe = criarPessoa(THREE, d.variante, d.extra || {});
    s.add(pe.grupo); pe.grupo.userData.movel = true;
    const tr = trajetoria(THREE, d.movs || [{ de_t: -99, ate_t: -98, pontos: [d.pos, [d.pos[0] + 1e-3, d.pos[1] + 1e-3]] }], d.giros || [], d.yaw0 ?? 0);
    const t0 = plano.t0 - 1.5, t1 = plano.t0 + plano.quadros / U.FPS + 0.1;
    const mc = marcha(THREE, pe, tr, { t0, t1, y: yPiso, cadencia: d.cadencia });
    let car = null;
    if (d.carrinho?.tipo === 'paleteira') {   // paleteira de garfos longos com paletes de 400 kg em tandem
      car = criarPaleteira(THREE, mats(), matsCarga()); car.erguer(0.03); s.add(car.grupo); car.grupo.userData.movel = true;
      for (const [k, z] of (d.carrinho.paletes || [-0.31, 0.31]).entries()) { const pl = criarPalete(THREE, mats(), matsCarga(), { semente: 11 + k }); pl.grupo.position.set(0, 0.085, z); car.garfos.add(pl.grupo); }
    } else if (d.carrinho) { car = criarCarrinho(THREE, mats(), matsCarga()); s.add(car.grupo); car.grupo.userData.movel = true; }
    lista.push({ d, pe, tr, mc, car });
  }
  return {
    lista,
    atualizar(t) {
      for (const { d, pe, tr, mc, car } of lista) {
        const extra = {};
        if (car) {   // carrinho na mesma curva, à frente da pessoa (recuo do deslocamento)
          const e = tr.estado(t), m = e.mov, sCar = Math.min(m.L, e.s + (d.carrinho.recuo ?? 0.72));
          const p = m.curva.getPointAt(sCar / m.L), tg = m.curva.getTangentAt(Math.min(0.999, Math.max(0.001, sCar / m.L)));
          car.grupo.position.set(p.x, yPiso(p.x, p.z, t), p.z); car.grupo.rotation.y = Math.atan2(tg.x, tg.z); car.rodar(sCar);
          extra.maos = car.alcas(); extra.inclina = d.carrinho.inclina ?? 0.13;
        }
        if (d.botao) {   // apertar botão: alcança, segura, volta
          // b.alvo é onde a PONTA DO DEDO toca (centro do botão). O IK leva o PULSO ao alvo; por isso o pulso para antes,
          // recuado na direção do ombro pelo comprimento mão + dedo (antes o pulso ia ao botão e a mão entrava na parede).
          const b = d.botao, ta = b.alcance ?? 0.55, tv = b.volta ?? 0.6;
          const w = sm((t - b.t) / ta) * (1 - sm((t - b.t - ta - (b.segura ?? 0.35)) / tv));
          if (w > 0) {
            const ponta = V3(b.alvo), c = tr.estado(t).pos, om = new THREE.Vector3(c.x, yPiso(c.x, c.z, t) + 0.82 * pe.V.altura, c.z);
            const u = ponta.clone().sub(om).normalize(), pulso = ponta.clone().addScaledVector(u, -(pe.D.mao * 0.55 + 0.075 * pe.s + 0.004));
            const m = [null, null]; m[b.mao ?? 1] = pulso; extra.maos = m; extra.pesoMao = [b.mao === 0 ? w : 0, b.mao === 0 ? 0 : w]; extra.aponta = [b.mao === 0, b.mao !== 0];
          }
        }
        if (d.olhar) extra.olhar = Array.isArray(d.olhar) ? V3(d.olhar) : E.ancoras[d.olhar]();
        if (d.olhar_de !== undefined) extra.pesoOlhar = sm((t - d.olhar_de) / 0.5);
        pe.posar(mc.pose(t, extra));
      }
    },
  };
}

// ---------- indicador de andar (display sobre a porta) e botão aceso ----------
function montarIndicador(U, s, geo, andar, o) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 96; const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  const y0 = geo.niveis[andar], zH0 = geo.poco.z[1] + geo.poco.parede;
  const caixaM = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.12, 0.012), mats().acoEscuro); caixaM.position.set(0, y0 + 2.48, zH0 + 0.022); s.add(caixaM); caixaM.name = 'indicador_caixa';
  const tela = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.095), mat); tela.position.set(0, y0 + 2.48, zH0 + 0.0285); s.add(tela); tela.name = 'indicador_tela';
  let ult = '';
  return (x, v) => {
    const k = Math.round(x / 3), txt = (k === 0 ? 'T' : String(k)) + (v > 0.05 ? '▲' : v < -0.05 ? '▼' : '');
    if (txt === ult) return; ult = txt;
    g.fillStyle = '#05070c'; g.fillRect(0, 0, 256, 96);
    g.fillStyle = '#dff1ff'; g.font = '700 64px Montserrat, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(txt, 128, 52); tex.needsUpdate = true;
  };
}
function montarBotao(U, s, geo, andar) {
  const y0 = geo.niveis[andar], zH0 = geo.poco.z[1] + geo.poco.parede, vao = geo.cabine.porta.vao / 2;
  const m = new THREE.MeshStandardMaterial({ color: 0xcfd6dc, metalness: 0.6, roughness: 0.3, emissive: 0x9fd8ff, emissiveIntensity: 0 });
  const anel = new THREE.Mesh(new THREE.TorusGeometry(0.0175, 0.0028, 8, 28), m); anel.position.set(vao + 0.21, y0 + 1.07, zH0 + 0.0285); s.add(anel); anel.name = 'botao_anel';
  return (k) => { m.emissiveIntensity = 2.2 * k; };
}

// ---------- cena genérica do elevador no prédio (hall, poço em corte, casa de máquinas, prédio inteiro) ----------
export function elevador(plano, U) {
  const o = plano.luz || {}, geo = U.CURVAS.geometria, mo = plano.modelo || {};
  const { s, spot, key } = palco(U, o);
  const E = criarElevador(THREE, geo, Object.assign({ materiais: mats(), corteX: geo.poco.x[1] }, mo));
  s.add(E.grupo);
  E.grupo.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  for (const l of E.luzesCabine) l.intensity = o.luzCabine ?? 0.7;
  for (const [k, v] of Object.entries(plano.ancoras_extra || {})) E.ancoras[k] = () => V3(v);
  for (const nome of mo.ocultar || []) E.grupo.traverse(m => { if (m.isMesh && m.name.startsWith(nome)) m.visible = false; });
  // ambientes (produção): entorno urbano com céu e névoa atmosférica + ambientação dos halls por andar.
  // plano.entorno = false desliga (ex.: fundo neutro intencional); {nevoa: [perto, longe], vida: false} ajusta.
  const amb = plano.entorno === false ? null : Object.assign({}, plano.entorno || {});
  let ent = null, ceu = null, extrasPessoas = [];
  if (amb) {
    const ext = mo.predioExt || { x: [-7.0, mo.corteX ?? geo.poco.x[1]], z: [-5.0, 5.0] };
    ent = criarEntorno(THREE, mats(), { pegada: { x: [ext.x[0], Math.min(ext.x[1], mo.corteX ?? geo.poco.x[1])], z: ext.z }, vida: amb.vida });
    s.add(ent.grupo); ceu = ent.grupo.getObjectByName('ENT:ceu');
    s.background = ent.nevoa.cor.clone();
    s.fog = new THREE.Fog(ent.nevoa.cor.clone(), amb.nevoa?.[0] ?? ent.nevoa.perto, amb.nevoa?.[1] ?? ent.nevoa.longe);
    s.add(ambientarHalls(THREE, mats(), geo, { corteX: mo.corteX ?? geo.poco.x[1] }));
    // uso misto: térreo = recepção, 1–4 = escritórios → a mobília residencial sorteada da V2 sai só desses andares
    for (const m of E.partes.predio?.grupo.children || []) if (m.isMesh && (m.name === 'apto_frente' || m.name === 'apto_fundo')) {
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      if (m.geometry.boundingBox.min.y < geo.niveis[5] - 0.5) m.visible = false;
    }
    s.add(ambientarUsos(THREE, mats(), geo, { corteX: mo.corteX ?? geo.poco.x[1] }));
    // pedestres nas calçadas (planos externos): caminhadas retas a ~1,3 m/s, centradas no meio do plano
    if (amb.pedestres) {
      const dur = plano.quadros / U.FPS, tm = plano.t0 + dur / 2, Rp = rngPed(4242 + Math.round(plano.t0 * 10));
      const vias = [[[-25, 8.6], [9, 8.6]], [[10, 9.4], [-25, 9.4]], [[-20, 19.7], [10, 19.7]], [[12.3, -20], [12.3, 6.5]], [[2.2, 7.4], [9.2, -6]], [[23.7, 8], [23.7, -25]], [[-3, 19.1], [-24, 19.1]], [[12.9, 5.5], [12.9, -22]]];
      const vari = ['homem_camisa', 'mulher_terracota', 'homem_verde', 'mulher_jaqueta'], camisas = [0x8a9aa8, 0x6b4f3a, 0xd8d2c4, 0x3b5d78, 0x9b3d3d, 0x5e6b4a, 0x2c2f36, 0xc9a26a];
      extrasPessoas = vias.slice(0, amb.pedestres).map(([a, b], k) => {
        const v = 1.15 + 0.3 * Rp(), L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], meio = 0.35 + 0.3 * Rp();
        const c = [a[0] + u[0] * L * meio, a[1] + u[1] * L * meio], m = v * (dur + 4) / 2;
        return { variante: vari[k % 4], extra: { camisa: camisas[Math.floor(Rp() * camisas.length)] }, yaw0: Math.atan2(u[0], u[1]),
                 movs: [{ de_t: tm - (dur + 4) / 2, ate_t: tm + (dur + 4) / 2, pontos: [[c[0] - u[0] * m, c[1] - u[1] * m], [c[0] + u[0] * m, c[1] + u[1] * m]] }] };
      });
    }
  }
  const extEnt = mo.predioExt || { x: [-7.0, mo.corteX ?? geo.poco.x[1]], z: [-5.0, 5.0] }, xEnt1 = Math.min(extEnt.x[1], mo.corteX ?? geo.poco.x[1]);
  // na cabine o piso acabado está na cota da plataforma (x); a sola é mantida acima do piso em pessoas.js (posar)
  const yPisoP = (x, z, t) => (!ent || (x > extEnt.x[0] && x < xEnt1 && z > extEnt.z[0] && z < extEnt.z[1] + 0.05)) ?
    ((z < geo.poco.z[1] + 0.02 && Math.abs(x) < 0.62) ? posicaoCabine(plano, U, t) : geo.niveis[plano.andar ?? 0] + 0.012) : ent.nivelCalcada;
  const pessoas = montarPessoas(extrasPessoas.length ? Object.assign({}, plano, { pessoas: [...(plano.pessoas || []), ...extrasPessoas] }) : plano, U, s, E, geo, yPisoP);
  const ind = plano.indicador ? montarIndicador(U, s, geo, plano.andar ?? 0, plano.indicador) : null;
  const bot = plano.botao_aceso ? montarBotao(U, s, geo, plano.andar ?? 0) : null;
  const camFn = camDe(plano);
  // cargas presas ao piso da cabine (paletes de 400 kg), em coordenadas da cabine
  for (const c of plano.cargas_cabine || []) {
    const pl = criarPalete(THREE, mats(), matsCarga(), { semente: c.semente ?? 1 });
    pl.grupo.position.set(c.pos[0], 0.0, geo.cabine.centro_z + c.pos[1]); pl.grupo.rotation.y = c.yaw ?? 0;
    E.partes.cab.grupo.add(pl.grupo);
  }
  const extras = [].concat(plano.extra || []).map(n => { if (!EXTRA[n]) throw new Error('extra desconhecido: ' + n); return EXTRA[n].montar(plano, U, s, E, geo, { xCabine: t => posicaoCabine(plano, U, t) }); });
  const ctx = { overlay: juntarOverlays(...extras.map(x => x.overlay)), update: (...a) => extras.forEach(x => x.update?.(...a)) };
  semAnisotropia(s);
  // faces coplanares de mesma orientação (z-fighting): recua 0,5 mm a face menor de cada par (cópia da geometria; o modelo fica intacto)
  for (const k of ['cab', 'cp', 'maq', 'desvio', 'cabos', 'manobra']) if (E.partes[k]?.grupo) E.partes[k].grupo.userData.movel = true;
  afastarCoplanares(THREE, s);
  const cena = {
    scene: s, camera: camFn(plano, U, 0, E), ancoras: E.ancoras, elevador: E,
    overlay: juntarOverlays(overlaySetas(plano, U, E.ancoras), ctx.overlay, overlayObjetos(plano, E)),
    update(lt, t) {
      const dt = 1 / (2 * U.FPS), x = posicaoCabine(plano, U, t), v = (posicaoCabine(plano, U, t + dt) - posicaoCabine(plano, U, t - dt)) / (2 * dt);
      E.definir({ x, v, portas: valorChaves(plano.cabine?.portas, lt, 0), freio: valorChaves(plano.freio, lt, 1) });
      E.destacarContrapeso(plano.revelacao_t !== undefined ? U.A.smooth((t - plano.revelacao_t) / 0.4) : (o.destaque ?? 1));
      { const u = plano.revelacao_t !== undefined ? t - plano.revelacao_t : -1;
        E.pulsoContrapeso(u <= 0.1 ? 0 : U.A.smooth((u - 0.1) / 0.25) * Math.exp(-Math.max(0, u - 0.35) / 0.35)); }
      pessoas.atualizar(t);
      if (ind) ind(x, v);
      if (bot) bot(sm((t - plano.botao_aceso) / 0.12));
      if (o.spot) {
        const k = o.spot.revelacao ? U.A.smooth((t - plano.revelacao_t) / 0.4) : o.spot.de_s !== undefined ? sm((lt - o.spot.de_s) / 0.4) : 1, alvo = o.spot.ancora ? E.ancoras[o.spot.ancora]() : V3(o.spot.alvo);
        spot.intensity = o.spot.i * k; spot.distance = o.spot.dist ?? 6; spot.angle = o.spot.ang ?? 0.4;
        spot.position.copy(o.spot.pos_rel ? alvo.clone().add(V3(o.spot.pos_rel)) : V3(o.spot.pos)); spot.target.position.copy(alvo);
      }
      ctx.update(lt, t, x, v);
      cena.camera = camFn(plano, U, lt, E);
      if (ent) { ent.atualizar(t); ceu.position.copy(cena.camera.position); }
      return { exposicao: valorChaves(o.exposicao_chaves, lt, o.exposicao ?? 1.0) };
    },
  };
  return cena;
}

export { bancada } from './bancada.js';

// ---------- provisória (enquanto a cena definitiva do plano não existe): fundo da identidade + id ----------
export function provisoria(plano, U) {
  const { s } = palco(U, { alvoLuz: [0, 0, 0] });
  const cam = new THREE.PerspectiveCamera(40, U.W / U.H, 0.1, 100); cam.position.set(0, 0, 5);
  return {
    scene: s, camera: cam, ancoras: {},
    overlay: (g) => { const W = g.canvas.width; g.fillStyle = U.ID.papel; g.font = `800 ${Math.round(W * 0.09)}px Montserrat`; g.textAlign = 'center'; g.fillText(plano.id + ' (provisório)', W / 2, g.canvas.height * 0.4); },
    update() { return {}; },
  };
}


