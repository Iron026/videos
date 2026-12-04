// Bancada didática do EP04 (planos S14–S25, S28–S30): a MESMA cabine e o MESMO contrapeso do modelo V2, pendurados numa
// polia grande (eixo z, vista de frente), sobre uma laje com fosso sob a cabine. Fundo: cor da identidade.
// Variantes: só a cabine; cabine + guincho de tambor (experimento simplificado, sem contrapeso); cabine + contrapeso;
// duas bancadas empilhadas (comparação lado a lado no formato vertical).
// Setas de força 3D numa ÚNICA escala: 2,0 m ↔ 17.658 N (ESCALA_N). Cor: cabine = papel, contrapeso = destaque,
// força resultante = verde (não é o ciano da energia elétrica: força ≠ consumo).
import { estilizar } from '/episodio_04_elevador/modelos/v2/estilo.js';
import * as THREE from 'three';
import { criarCabine, criarContrapeso, polia, materiais } from '/episodio_04_elevador/modelos/elevador_v2.js';
import { caixa, cilindro } from '/episodio_04_elevador/modelos/v2/base.js';
import { criarPalete, materiaisCarga } from '/episodio_04_elevador/modelos/v2/cargas.js';
import { afastarCoplanares } from '/episodio_04_elevador/modelos/v2/coplanares.js';
import { palco, cameraChaves, valorChaves, montarPessoas, semAnisotropia } from './cenas.js';

export const ESCALA_N = 2.0 / 17658;          // m de seta por newton
export const COR_RESULTANTE = '#9be15d';
const R = 0.8, YS = 5.2, XC = R, XK = -R;       // raio da polia, altura do eixo, x da cabine e do contrapeso
const Y_CP0 = 2.9;                              // topo do contrapeso com a cabine no piso (y = 0)
let MAT = null, MCG = null;
const mats = () => (MAT = MAT || estilizar(THREE, materiais(THREE)));   // v9: direção de arte da produção (modelos/v2/estilo.js)
const matsCarga = () => (MCG = MCG || materiaisCarga(THREE, mats()));
const V3 = a => new THREE.Vector3(...a);
const sm = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

// ---------- deslocamento da cabine na bancada (m, + = sobe), tempo global ----------
// {tipo:'constante', v, t0}: velocidade constante desde t0 (guincho lento, já em regime)
// {tipo:'suave', a, v, t0, rampa}: acelera até v com aceleração a de bordas suaves (sem degrau), integrada numericamente
const CACHE = new WeakMap();
function aceleracao(mv, t) {
  if (!mv || mv.tipo !== 'suave') return 0;
  const u = t - mv.t0, T = mv.v / mv.a, r = mv.rampa ?? 0.25;
  return u <= 0 ? 0 : mv.a * sm(u / r) * (1 - sm((u - T) / r));
}
function deslocamento(mv, t) {
  if (!mv) return 0;
  const u = Math.max(0, t - mv.t0);
  if (mv.tipo === 'constante') return mv.v * u;
  let tab = CACHE.get(mv);
  if (!tab) {   // integra a(t) (Δt = 1/480 s) até 12 s
    const dt = 1 / 480, N = 12 * 480, x = new Float64Array(N + 1); let v = 0;
    for (let i = 0; i < N; i++) { const a0 = aceleracao(mv, mv.t0 + i * dt), a1 = aceleracao(mv, mv.t0 + (i + 1) * dt); const v1 = v + 0.5 * (a0 + a1) * dt; x[i + 1] = x[i] + 0.5 * (v + v1) * dt; v = v1; }
    tab = { x, dt, N }; CACHE.set(mv, tab);
  }
  const f = Math.min(tab.N - 1, u / tab.dt), i = Math.floor(f);
  return tab.x[i] + (tab.x[i + 1] - tab.x[i]) * (f - i);
}

// ---------- seta 3D (haste + ponta) com contorno escuro; desenhada por cima de tudo ----------
function criarSeta3D(cor, esp = 1) {
  const g = new THREE.Group();
  const mk = (c, op) => new THREE.MeshBasicMaterial({ color: c, depthTest: false, depthWrite: false, transparent: true, opacity: op, toneMapped: false });
  const corM = mk(new THREE.Color(cor), 1), escM = mk(0x0a0f24, 0.55);
  const haste = new THREE.CylinderGeometry(1, 1, 1, 20), ponta = new THREE.ConeGeometry(1, 1, 28);
  const partes = [];
  for (const [mat, ex, ord] of [[escM, 1.45, 20], [corM, 1, 21]]) {
    const h = new THREE.Mesh(haste, mat), p = new THREE.Mesh(ponta, mat);
    h.renderOrder = p.renderOrder = ord; h.name = 'seta_haste'; p.name = 'seta_ponta'; g.add(h, p); partes.push({ h, p, ex });
  }
  return {
    grupo: g, mats: [corM, escM],
    definir(origem, dir, L, alfa) {
      g.visible = L > 0.004 && alfa > 0.01;
      for (const { h, p } of partes) h.visible = p.visible = g.visible;   // a exportação de geometria só olha a própria malha
      if (!g.visible) return;
      const cab = Math.min(0.19 * esp, L * 0.55), rH = 0.034 * esp, rP = 0.092 * esp * Math.min(1, cab / (0.19 * esp) + 0.35);
      g.position.copy(origem); g.rotation.set(0, 0, dir > 0 ? 0 : Math.PI);
      for (const { h, p, ex } of partes) {
        const e = ex === 1 ? 0 : 0.012;
        h.scale.set(rH * ex, Math.max(0.001, L - cab) + e, rH * ex); h.position.set(0, (L - cab) / 2, 0);
        p.scale.set(rP * ex, cab + 2.4 * e, rP * ex); p.position.set(0, L - cab / 2, 0);
      }
      corM.opacity = alfa; escM.opacity = 0.55 * alfa;
    },
  };
}

// ---------- visor de força (célula de carga) ----------
function visor(texto) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  let ult = null;
  const desenhar = (v) => {
    if (v === ult) return; ult = v;
    g.fillStyle = '#071018'; g.fillRect(0, 0, 512, 256);
    g.fillStyle = '#7f93a6'; g.font = '700 34px Montserrat, sans-serif'; g.textAlign = 'center'; g.fillText(texto, 256, 58);
    g.fillStyle = '#b6ff8a'; g.font = '800 104px Montserrat, sans-serif'; g.textBaseline = 'middle'; g.fillText(v, 256, 160); g.textBaseline = 'alphabetic';
    tex.needsUpdate = true;
  };
  desenhar('0 N');
  return { mat: new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), desenhar };
}
const fmtN = n => Math.round(n).toLocaleString('pt-BR').replace(/,/g, '.') + ' N';

// ---------- uma bancada completa (grupo em coordenadas locais; origem = piso no centro da polia) ----------
function montarBancada(U, geo, cfg, s) {
  const M = mats(), raiz = new THREE.Group(); raiz.name = 'bancada'; s.add(raiz);
  const add = m => { raiz.add(m); return m; };
  const bx = (x0, x1, y0, y1, z0, z1, mat, nome, op) => add(caixa(THREE, M, x0, x1, y0, y1, z0, z1, mat, null, nome, op));
  // laje com fosso sob a cabine
  const fx = [0.05, 1.55], fz = [-0.85, 0.85], yF = cfg.compacta ? -0.75 : -1.5;   // compacta: fosso raso (não invade a bancada de baixo)
  const LX = cfg.compacta ? 2.45 : 4.5, LZ = cfg.compacta ? [-1.4, 1.5] : [-2.6, 18];   // compacta: bancadas empilhadas; normal: a laje vai até atrás da câmera (sem borda flutuando no fundo)
  bx(-LX, fx[0], -0.35, 0, LZ[0], LZ[1], M.concreto, 'laje');
  bx(fx[1], LX, -0.35, 0, LZ[0], LZ[1], M.concreto, 'laje');
  bx(fx[0], fx[1], -0.35, 0, LZ[0], fz[0], M.concreto, 'laje');
  bx(fx[0], fx[1], -0.35, 0, fz[1], LZ[1], M.concreto, 'laje');
  bx(fx[0] - 0.12, fx[1] + 0.12, yF - 0.2, yF, fz[0] - 0.12, fz[1] + 0.12, M.concreto, 'fosso_fundo');
  for (const [a, b, c, d] of [[fx[0] - 0.12, fx[0], fz[0], fz[1]], [fx[1], fx[1] + 0.12, fz[0], fz[1]]]) bx(a, b, yF, -0.35, c, d, M.concreto, 'fosso_parede');
  bx(fx[0] - 0.12, fx[1] + 0.12, yF, -0.35, fz[0] - 0.12, fz[0], M.concreto, 'fosso_parede');
  // faixa zebrada na borda do fosso (frente) e soleira metálica
  bx(fx[0], fx[1], 0, 0.004, fz[1], fz[1] + 0.08, M.zebrado, 'borda_fosso');
  // pórtico de aço atrás (z = −1,05): colunas, viga, mão-francesa e chapa de suporte da polia
  const zP = -1.05;
  for (const x of [-2.0, 2.0]) { bx(x - 0.1, x + 0.1, 0, 6.55, zP - 0.1, zP + 0.1, M.estrutura, 'portico_coluna', { raio: 0.006 }); bx(x - 0.2, x + 0.2, 0, 0.03, zP - 0.2, zP + 0.2, M.acoEscuro, 'portico_base'); }
  bx(-2.1, 2.1, 6.35, 6.6, zP - 0.12, zP + 0.12, M.estrutura, 'portico_viga', { raio: 0.006 });
  bx(-0.32, 0.32, YS - 0.55, 6.35, -0.92, -0.86, M.estrutura, 'suporte_polia', { raio: 0.004 });
  bx(-0.32, 0.32, 6.35, 6.45, -0.92, zP + 0.12, M.estrutura, 'suporte_polia');
  // guias verticais (cabine e contrapeso), presas ao pórtico por consoles
  // trilho T: alma (fina em z) voltada para o objeto, com a ponta dentro da sapata; base do lado de fora; consoles até o pórtico
  const guia = (xPonta, sd, y0, y1, nome) => {
    const xb = xPonta - sd * 0.09, lo = (p, q) => [Math.min(p, q), Math.max(p, q)];
    let [p, q] = lo(xPonta, xb); bx(p, q, y0, y1, -0.008, 0.008, M.aco, nome);
    [p, q] = lo(xb, xb - sd * 0.012); bx(p, q, y0, y1, -0.065, 0.065, M.aco, nome);
    for (let y = y0 + 0.9; y < y1 - 0.2; y += 1.5) { [p, q] = lo(xb - sd * 0.012, xb - sd * 0.06); bx(p, q, y - 0.05, y + 0.05, zP + 0.1, 0.065, M.acoEscuro, 'console_guia'); }
  };
  const fc = geo.guias.cabine.folga_lateral, fk = geo.guias.contrapeso.folga_lateral;
  guia(XC - (geo.cabine.ext_x + fc - 0.025), 1, yF, YS - 1.0, 'guia_cabine'); guia(XC + (geo.cabine.ext_x + fc - 0.025), -1, yF, YS - 1.0, 'guia_cabine');
  if (cfg.contrapeso) { const xk = geo.contrapeso.largura_x / 2 + fk - 0.025; guia(XK - xk, 1, 0, YS - 1.0, 'guia_cp'); guia(XK + xk, -1, 0, YS - 1.0, 'guia_cp'); }
  // polia (eixo z) + eixo + motor atrás (só nas variantes com contrapeso: no guincho a polia é livre)
  const pol = new THREE.Group(); pol.position.set(0, YS, 0); raiz.add(pol); pol.userData.movel = true;
  const pInt = polia(THREE, M, R, 0.13, geo.cabos.quantidade, geo.cabos.passo_canal, 'polia_bancada'); pInt.rotation.y = Math.PI / 2; pol.add(pInt);
  add(cilindro(THREE, V3([0, YS, -0.86]), V3([0, YS, 0.12]), 0.06, M.aco, 'eixo_polia', 24));
  if (!cfg.guincho) {
    const mot = new THREE.Group(); mot.position.set(0, YS, 0); raiz.add(mot);
    mot.add(cilindro(THREE, V3([0, 0, -0.16]), V3([0, 0, -0.78]), 0.46, M.maquina, 'motor_bancada', 64));
    for (const z of [-0.26, -0.4, -0.54, -0.68]) mot.add(cilindro(THREE, V3([0, 0, z - 0.012]), V3([0, 0, z + 0.012]), 0.475, M.maquina, 'aleta_motor', 64));
    mot.add(cilindro(THREE, V3([0, 0, -0.1]), V3([0, 0, -0.16]), 0.3, M.acoEscuro, 'flange_motor', 48));
    bx(0.36, 0.56, YS + 0.1, YS + 0.32, -0.62, -0.3, M.acoEscuro, 'caixa_ligacao', { raio: 0.01 });
  }
  // cabine real do modelo (recorte lateral +x para ver a carga) e cargas presas ao piso dela
  const cab = criarCabine(THREE, M, geo, { corteCabine: cfg.corteCabine !== false }); cab.grupo.userData.movel = true;
  cab.grupo.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; } });
  raiz.add(cab.grupo);
  const folhas = []; cab.grupo.traverse(m => { if (m.name === 'porta_cabine') folhas.push(m); });
  for (const [k, c] of (cfg.cargas || []).entries()) {
    const pl = criarPalete(THREE, M, matsCarga(), { semente: c.semente ?? 21 + k });
    pl.grupo.position.set(c.pos[0], 0, geo.cabine.centro_z + c.pos[1]); cab.grupo.add(pl.grupo);
  }
  // contrapeso real do modelo
  let cp = null;
  if (cfg.contrapeso) { cp = criarContrapeso(THREE, M, geo); cp.grupo.userData.movel = true; cp.grupo.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; } }); raiz.add(cp.grupo); }
  // guincho de tambor (experimento simplificado): tambor à esquerda do cabo, motor atrás, visor da célula de carga
  let gu = null;
  if (cfg.guincho) {
    const rd = 0.2, xd = XK - rd - 0.006, yd = 0.62;
    const tb = new THREE.Group(); tb.position.set(xd, yd, 0); raiz.add(tb); tb.userData.movel = true;
    tb.add(cilindro(THREE, V3([0, 0, -0.24]), V3([0, 0, 0.24]), rd, M.acoEscuro, 'tambor', 48));
    for (const z of [-0.25, 0.25]) tb.add(cilindro(THREE, V3([0, 0, z - 0.014]), V3([0, 0, z + 0.014]), rd + 0.1, M.estrutura, 'tambor_flange', 48));
    const marca = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.008), M.amarelo); marca.position.set(0, rd + 0.05, 0.27); tb.add(marca);
    // cabo enrolado: espiras justapostas (o feixe de 5 cabos vira uma faixa no tambor)
    for (let k = 0; k < 14; k++) { const t = new THREE.Mesh(new THREE.TorusGeometry(rd + 0.006, 0.0058, 8, 48), M.aco); t.position.z = -0.08 + k * 0.0123; tb.add(t); }
    for (const z of [-0.33, 0.33]) {
      bx(xd - 0.2, xd + 0.2, 0, 0.08, z - 0.05, z + 0.05, M.estrutura, 'guincho_base', { raio: 0.006 });
      add(cilindro(THREE, V3([xd, 0.08, z]), V3([xd, yd, z]), 0.05, M.estrutura, 'guincho_mancal', 16));
    }
    add(cilindro(THREE, V3([xd, yd, -0.4]), V3([xd, yd, 0.36]), 0.035, M.aco, 'guincho_eixo', 16));
    bx(xd - 0.17, xd + 0.17, yd - 0.17, yd + 0.17, -0.62, -0.4, M.acoEscuro, 'redutor', { raio: 0.012 });
    add(cilindro(THREE, V3([xd, yd, -0.62]), V3([xd, yd, -1.0]), 0.17, M.maquina, 'motor_guincho', 40));
    bx(xd - 0.24, xd + 0.24, 0, 0.05, -1.0, -0.36, M.acoEscuro, 'guincho_chassi');
    for (const z of [-0.95, -0.62]) bx(xd - 0.12, xd + 0.12, 0.05, yd - 0.15, z - 0.03, z + 0.03, M.estrutura, 'motor_pe');
    // célula de carga + visor num pedestal à frente do guincho
    const xv = xd - 0.18, zv = 0.62;
    add(cilindro(THREE, V3([xv, 0, zv]), V3([xv, 1.05, zv]), 0.03, M.acoEscuro, 'visor_poste', 12));
    bx(xv - 0.2, xv + 0.2, 1.02, 1.26, zv - 0.03, zv + 0.03, M.acoEscuro, 'visor_caixa', { raio: 0.01 });
    const vi = visor(cfg.visor_titulo || 'FORÇA NO CABO');
    const tela = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.18), vi.mat); tela.position.set(xv, 1.14, zv + 0.032); raiz.add(tela);
    gu = { tb, rd, xd, yd, vi, tela, cel: V3([XK, yd + 0.55, 0]) };
    add(cilindro(THREE, V3([XK - 0.03, yd + 0.48, 0]), V3([XK - 0.03, yd + 0.62, 0]), 0.03, M.galvanizado, 'celula_carga', 16));
  }
  // cabos: trechos retos (cilindros escalados a cada quadro) + abraçamento fixo na polia
  const n = geo.cabos.quantidade, passo = geo.cabos.passo_canal, rc = geo.cabos.diametro / 2, rA = R + 0.003;
  const unit = new THREE.CylinderGeometry(rc, rc, 1, 10);
  const reto = () => { const m = new THREE.Mesh(unit, M.aco); m.castShadow = true; m.name = 'cabo_bancada'; raiz.add(m); return m; };
  const cabos = [];
  for (let k = 0; k < n; k++) {
    const z = (k - (n - 1) / 2) * passo, xo = (k - (n - 1) / 2) * passo;
    const arco = new THREE.Mesh(new THREE.TorusGeometry(rA, rc, 8, 64, Math.PI), M.aco); arco.position.set(0, YS, z); raiz.add(arco); arco.name = 'cabo_bancada';
    cabos.push({ z, xo, dir: reto(), esq: reto() });
  }
  const segmento = (m, a, b) => { const v = b.clone().sub(a), L = v.length(); m.visible = L > 0.002; m.position.copy(a).add(b).multiplyScalar(0.5); m.scale.set(1, Math.max(L, 0.001), 1); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); };
  return {
    raiz, cab, cp, gu, pol,
    atualizar({ x, yCp, portas }) {
      cab.grupo.position.set(XC, x, -geo.cabine.centro_z); cab.definirPortas(portas);
      // na bancada não há parede de hall escondendo as folhas abertas: elas se recolhem (telescópicas) dentro da largura da cabine
      { const v = geo.cabine.porta.vao / 2, we = geo.cabine.ext_x, a0 = 0.0005 + (v - 0.005) * portas, a1 = (v + 0.02) + (we - 0.01 - v - 0.02) * portas;
        for (const f of folhas) { f.scale.x = (a1 - a0) / (v + 0.02); f.position.x = f.userData.s * (a0 + a1) / 2; } }
      for (const l of cab.luzes) l.intensity = 0;   // sem luz interna na bancada: o reflexo dela no inox das folhas e painéis estourava no bloom
      if (cp) cp.grupo.position.set(XK, yCp, -geo.contrapeso.centro_z);
      pol.rotation.z = -x / R;
      for (const c of cabos) {
        segmento(c.dir, V3([XC + c.xo, x + cab.alturaTopoArcada, c.z]), V3([XC, YS, c.z]));
        if (cp) segmento(c.esq, V3([XK, YS, c.z]), V3([XK + c.xo, yCp + 0.09, c.z]));
        else if (gu) segmento(c.esq, V3([XK, YS, c.z]), V3([XK, gu.yd, c.z * 0.4]));
        else c.esq.visible = false;
      }
      if (gu) gu.tb.rotation.z = -x / gu.rd;   // o cabo entra pelo lado direito do tambor, descendo: giro horário
    },
  };
}

// ---------- cena ----------
export function bancada(plano, U) {
  const geo = U.CURVAS.geometria, B = plano.bancada || {};
  const o = Object.assign({ alvoLuz: [0, 2.4, 0], solDir: [5, 8, 7], sombraTam: 6.5, sombraLonge: 40, sol: 2.3, env: 0.85, contra: 0.8, ceu: 0.4 }, plano.luz || {});
  const { s } = palco(U, o);
  const lista = [Object.assign({ dy: 0 }, B)].concat((B.empilhar || []).map(e => Object.assign({}, e)));
  const bs = lista.map(cfg => { const b = montarBancada(U, geo, cfg, s); b.raiz.position.y = cfg.dy || 0; return { cfg, b }; });
  // âncoras (mundo)
  const anc = {};
  const posCab = (k, t) => deslocamento(bs[k].cfg.movimento, t);
  const yCp = (k, t) => { const c = bs[k].cfg; let y = Y_CP0 - posCab(k, t); if (c.contrapeso?.entra_t !== undefined) y += (c.contrapeso.de ?? 1.6) * (1 - sm((t - c.contrapeso.entra_t) / (c.contrapeso.dur ?? 1.0))); return y; };
  let tAtual = plano.t0;
  bs.forEach(({ cfg }, k) => {
    const suf = k ? String(k + 1) : '', dy = cfg.dy || 0;
    anc['cabine' + suf + '.centro'] = () => V3([XC, dy + posCab(k, tAtual) + 1.25, 0.0]);
    anc['cabine' + suf + '.topo'] = () => V3([XC, dy + posCab(k, tAtual) + 3.1, 0.0]);
    anc['contrapeso' + suf + '.centro'] = () => V3([XK, dy + yCp(k, tAtual) - 1.15, 0.0]);
    anc['polia' + suf] = () => V3([0, dy + YS, 0]);
    anc['guincho' + suf] = () => V3([XK - 0.2, dy + 0.62, 0]);
    anc['visor' + suf] = () => V3([XK - 0.38, dy + 1.14, 0.65]);
  });
  // setas 3D
  const setas = (plano.setas3d || []).map((d, i) => {
    const cor = d.cor === 'destaque' ? U.ID.destaque : d.cor === 'resultante' ? COR_RESULTANTE : U.ID.papel;
    const st = criarSeta3D(cor, plano.setas_espessura ?? 1); s.add(st.grupo);
    const origem = () => anc[d.ancora]().add(V3(d.d || [0, 0, 0.95]));
    const L = d.forca * ESCALA_N;
    anc['seta' + i] = () => origem().add(V3([0, d.dir * L * 0.5, 0]));
    anc['seta' + i + '.ponta'] = () => origem().add(V3([0, d.dir * L, 0]));
    return { d, st, origem, L };
  });
  // pessoas (piso da bancada: y = 0)
  const P = montarPessoas(plano, U, s, { ancoras: anc }, geo, () => 0.0);
  const E = { ancoras: anc };
  semAnisotropia(s);
  afastarCoplanares(THREE, s);   // faces coplanares de mesma orientação: recua 0,5 mm a face menor de cada par (ver coplanares.js)
  const cena = {
    scene: s, camera: cameraChaves(plano, U, 0, E), ancoras: anc,
    overlay(g, lt, t, { telaDe, caixas }) {
      for (const { d, origem, L } of setas) {   // extremos da seta na tela (para medir a escala no quadro)
        const a = U.A.range(lt, d.de_s ?? 0, (d.de_s ?? 0) + 0.45) * (1 - U.A.range(lt, d.ate_s ?? 99, (d.ate_s ?? 99) + 0.3));
        if (a <= 0.5) continue;
        const [x0, y0] = telaDe(origem()), [x1, y1] = telaDe(origem().add(V3([0, d.dir * L, 0])));
        caixas.push({ plano: plano.id, texto: 'seta:' + d.forca + 'N', x0: Math.min(x0, x1) - 2, x1: Math.max(x0, x1) + 2, y0: Math.min(y0, y1), y1: Math.max(y0, y1), alfa: a, medida: true });
      }
    },
    update(lt, t) {
      tAtual = t;
      bs.forEach(({ cfg, b }, k) => {
        b.atualizar({ x: posCab(k, t), yCp: yCp(k, t), portas: valorChaves(cfg.portas, lt, 0) });
        if (b.gu) { const a = aceleracao(cfg.movimento, t), m = cfg.massa_cabine ?? 1800; b.gu.vi.desenhar(cfg.movimento && t >= cfg.movimento.t0 ? fmtN(m * (9.81 + a)) : fmtN(m * 9.81)); }
      });
      for (const { d, st, origem, L } of setas) {
        const ent = d.de_s ?? 0, k = sm((lt - ent) / 0.45), sai = 1 - sm((lt - (d.ate_s ?? 99)) / 0.3);
        let Lt = L * k;   // dinâmica 'aceleracao': força = (massa em movimento) × a(t) + perdas (forca); a(t) é a mesma do movimento
        if (d.dinamica === 'aceleracao') { const mv = bs[0].cfg.movimento; Lt = (d.massa_movimento * aceleracao(mv, t) + d.forca) * ESCALA_N * k; }
        st.definir(origem(), d.dir, Lt * sai, Math.min(1, k * 1.5) * sai);
      }
      P.atualizar(t);
      cena.camera = cameraChaves(plano, U, lt, E);
      return { exposicao: o.exposicao ?? 1.0 };
    },
  };
  return cena;
}
