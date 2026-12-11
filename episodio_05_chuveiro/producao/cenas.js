// EP05 — fábricas de cena (produção). Motor: infra_v2 (função pura de t; nada guarda estado entre quadros).
// Regra de tempo: TODAS as chaves (câmera, personagem, chuveiro, água) estão em TEMPO GLOBAL da narração (s). Planos vizinhos
// que repetem as mesmas chaves ficam contínuos por construção. Rótulos do motor (p.rotulos) usam tempo LOCAL (de_s/ate_s).
// Estados físicos do chuveiro vêm do storyboard, gerado a partir de ciencia/modelo.json (nada é inventado aqui).
import * as THREE from 'three';
import { criarPersonagem } from '/episodio_05_chuveiro/modelos/personagem.js';
import { avaliar } from '/episodio_05_chuveiro/modelos/atuacao.js';
import { frameRegistro } from '/episodio_05_chuveiro/modelos/objetos.js';
import { criarBanheiro, criarAgua, criarFios, criarVapor } from '/episodio_05_chuveiro/modelos/banheiro.js';
import { criarChuveiro, corTemperatura } from '/episodio_05_chuveiro/modelos/chuveiro.js';

const sm = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const lerp = (a, b, k) => a + (b - a) * k;
// chaves [[t, v], ...] (v: número, array, objeto plano de números, ou string = degrau) → valor em t (transição suave)
export function K(ch, t, padrao = 0) {
  if (!ch || !ch.length) return padrao;
  if (t <= ch[0][0]) return ch[0][1];
  for (let i = 0; i + 1 < ch.length; i++) {
    const [t0, a] = ch[i], [t1, b] = ch[i + 1];
    if (t <= t1) {
      if (typeof a === 'string' || typeof b === 'string' || a === null || b === null) return t < t1 ? a : b;
      const k = sm((t - t0) / Math.max(1e-6, t1 - t0));
      if (Array.isArray(a)) return a.map((x, j) => lerp(x, b[j], k));
      if (typeof a === 'object') { const o = {}; for (const c in a) o[c] = Array.isArray(a[c]) ? a[c].map((x, j) => lerp(x, b[c][j], k)) : lerp(a[c], b[c], k); return o; }
      return lerp(a, b, k);
    }
  }
  return ch[ch.length - 1][1];
}
const V3 = a => new THREE.Vector3(...a);
const fmtBR = (v, d = 0) => v.toFixed(d).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');

// ---------- câmera por chaves (pos, alvo, fov) em tempo global; deriva mínima em velocidade constante (Manual A3 v2.1) ----------
// interpolação LINEAR (velocidade constante) para câmera que atravessa vários cortes da mesma cena sem parar (P17–P20):
// com smoothstep por trecho a câmera parava em cada emenda e o vídeo quase congelava (padrão alternado de quadros repetidos).
function KL(ch, t) {
  if (t <= ch[0][0]) return ch[0][1];
  for (let i = 0; i + 1 < ch.length; i++) {
    const [t0, a] = ch[i], [t1, b] = ch[i + 1];
    if (t <= t1) { const k = (t - t0) / Math.max(1e-6, t1 - t0), o = {}; for (const c in a) o[c] = Array.isArray(a[c]) ? a[c].map((x, j) => lerp(x, b[c][j], k)) : lerp(a[c], b[c], k); return o; }
  }
  return ch[ch.length - 1][1];
}
// v9: interpolação CONTÍNUA (curva 'continua') para trajetórias que atravessam vários planos da mesma cena: Hermite cúbica por
// trecho com tangentes de Catmull-Rom não uniformes (velocidade contínua nas chaves internas; tangente nula nas pontas e em
// chaves repetidas → aceleração e desaceleração naturais). A mesma fórmula está em gerar_storyboard.py (verificador de câmera)
// e em auditoria_ritmo.py. Os planos de uma cadeia compartilham a MESMA lista de chaves: o corte entre eles fica invisível.
function KC(ch, t) {
  const n = ch.length; if (t <= ch[0][0]) return ch[0][1]; if (t >= ch[n - 1][0]) return ch[n - 1][1];
  const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const tang = (k, c, j) => {
    if (k === 0 || k === n - 1 || igual(ch[k][1], ch[k - 1][1]) || igual(ch[k][1], ch[k + 1][1])) return 0;
    const a = ch[k - 1][1][c], b = ch[k + 1][1][c], x = j == null ? b - a : b[j] - a[j]; return x / (ch[k + 1][0] - ch[k - 1][0]);
  };
  let i = 0; while (i + 1 < n && t > ch[i + 1][0]) i++;
  const [t0, a] = ch[i], [t1, b] = ch[i + 1], h = Math.max(1e-6, t1 - t0), s = (t - t0) / h;
  const h00 = 2 * s ** 3 - 3 * s ** 2 + 1, h10 = s ** 3 - 2 * s ** 2 + s, h01 = -2 * s ** 3 + 3 * s ** 2, h11 = s ** 3 - s ** 2;
  const o = {};
  for (const c in a) {
    if (Array.isArray(a[c])) o[c] = a[c].map((x, j) => h00 * x + h10 * h * tang(i, c, j) + h01 * b[c][j] + h11 * h * tang(i + 1, c, j));
    else o[c] = h00 * a[c] + h10 * h * tang(i, c) + h01 * b[c] + h11 * h * tang(i + 1, c);
  }
  return o;
}
function cameraDe(p, U) {
  const cam = U.A.camera(p.camera?.fov ?? 40, U.W / U.H);
  return { cam, atualizar(t) {
    const ch = p.camera.chaves; const e = (p.camera.curva === 'linear' ? KL : p.camera.curva === 'continua' ? KC : K)(ch.map(([ti, c]) => [ti, { pos: c.pos, alvo: c.alvo, fov: c.fov ?? p.camera.fov ?? 40 }]), t);
    cam.fov = e.fov; cam.updateProjectionMatrix(); U.A.posicionar(cam, e.pos, e.alvo);
  } };
}

// ---------- painéis 2D (leituras de instrumentos) com caixas registradas para os validadores ----------
// p.paineis: [{texto: 'Entrada {v} °C', valor: [[t, v]...] | número, casas, x, y (fração da tela, centro), de, ate (tempo GLOBAL),
//              cor: 'fria'|'quente'|'papel'|'destaque'|[r,g,b], ancora (opcional: linha-guia até a âncora 3D)}]
function desenharPaineis(g, p, U, t, ctx, ancoras) {
  const W = U.W, H = U.H, e = U.P.escala;
  for (const q of p.paineis || []) {
    const a = sm((t - q.de) / 0.3) * (q.ate !== undefined ? 1 - sm((t - q.ate) / 0.3) : 1); if (a <= 0.01) continue;
    const v = typeof q.valor === 'number' ? q.valor : K(q.valor, t, 0);
    const txt = q.texto.replace('{v}', fmtBR(v, q.casas ?? 0));
    const px = (q.px ?? 46) * e;
    g.save(); g.globalAlpha *= a; g.font = `800 ${Math.round(px)}px Montserrat`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const w = g.measureText(txt).width, cx = q.x * W, cy = q.y * H, padx = 22 * e, h = px * 1.5;
    let cor = q.cor === 'fria' ? '#7cc2ff' : q.cor === 'quente' ? '#ffab73' : q.cor === 'destaque' ? U.ID.destaque : U.ID.papel;
    if (Array.isArray(q.cor)) cor = `rgb(${q.cor.join(',')})`;
    if (q.ancora && ancoras[q.ancora]) {      // linha-guia do painel até o ponto do modelo
      const [ax, ay] = ctx.telaDe(ancoras[q.ancora]());
      g.strokeStyle = U.ID.papel; g.lineWidth = Math.max(1, 3 * e); g.globalAlpha *= 0.9; g.beginPath(); g.moveTo(ax, ay); g.lineTo(cx, cy + (ay > cy ? h / 2 : -h / 2)); g.stroke();
      g.beginPath(); g.arc(ax, ay, 5 * e, 0, Math.PI * 2); g.fillStyle = U.ID.papel; g.fill(); g.globalAlpha /= 0.9;
    }
    g.fillStyle = 'rgba(14,18,34,0.62)'; g.beginPath(); g.roundRect(cx - w / 2 - padx, cy - h / 2, w + 2 * padx, h, h / 2); g.fill();
    g.strokeStyle = cor; g.lineWidth = Math.max(1, 2.5 * e); g.stroke();
    g.fillStyle = cor; g.fillText(txt, cx, cy + px * 0.04);
    ctx.caixas.push({ plano: p.id, texto: txt, x0: cx - w / 2 - padx, x1: cx + w / 2 + padx, y0: cy - h / 2, y1: cy + h / 2, alfa: a, painel: true });
    g.restore();
  }
}

// ---------- palco de estúdio (cenas técnicas): fundo da identidade, luz suave, piso que só recebe sombra ----------
function estudio(U, o = {}) {
  const s = new THREE.Scene(); s.background = U.corFundo(o.fundo || U.ID.fundo);
  s.environment = U.ENV; s.environmentIntensity = o.env ?? 0.8;
  const key = new THREE.DirectionalLight(0xfff2e2, o.sol ?? 2.4); key.position.set(...(o.solDir || [2.5, 4, 3.5])); key.target.position.set(...(o.alvo || [0, 0.4, 0]));
  if (U.P.sombras) { key.castShadow = true; key.shadow.mapSize.set(U.P.mapa_sombra || 1024, U.P.mapa_sombra || 1024); const c = key.shadow.camera, e = o.sombraTam ?? 1.5; c.left = c.bottom = -e; c.right = c.top = e; c.near = 0.5; c.far = 15; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 3; }
  const rim = new THREE.DirectionalLight(0xa9c4ff, o.contra ?? 0.9); rim.position.set(-3, 3, -4);
  s.add(key, key.target, rim, new THREE.HemisphereLight(0xdfe8ff, 0x1c2340, o.ceu ?? 0.55));
  return s;
}

// ---------- personagem dirigido por chaves globais ----------
// v6: o personagem é dirigido por uma PARTITURA (producao/acoes.py → modelos/atuacao.js): rig hierárquico, IK com polo e
// limites, contato com objetos, olhar com olhos e cabeça independentes, piscadas, passos. Sem partitura, o personagem some.
function dirigir(pv, dados, t, objetos) {
  pv.grupo.visible = !!dados;
  if (!dados) return null;
  const est = avaliar(THREE, dados, t, objetos); pv.posar(est); return est;
}
// tempo da ação: produção = t; teste isolado = t + t_desloc (avalia a MESMA partitura de produção); retomada (P25) = trecho
// de outro instante reapresentado com tratamento visual de lembrança
function tempoAcao(p, t) { return p.retomada ? p.retomada.de + (t - p.t0) * (p.retomada.ritmo ?? 1) : (p.inicio_acao != null ? p.inicio_acao + (t - p.t0) : t); }

// ======================================================================================================
// 1) BANHEIRO (escala real): personagem, chuveiro inteiro, registro, água, vapor, vidro embaçado
// ======================================================================================================
export function banheiro(p, U) {
  const s = new THREE.Scene(); s.background = new THREE.Color(0x0b0d14);
  s.environment = U.ENV; s.environmentIntensity = p.luz?.env ?? 0.55;
  // luz do dia pela janela (lado −x, alta) + luz quente do teto + preenchimento frio
  const sol = new THREE.DirectionalLight(0xfff1dc, p.luz?.sol ?? 1.6); sol.position.set(-2.4, 3.6, 1.6); sol.target.position.set(0.2, 1.0, -0.2);
  if (U.P.sombras) { sol.castShadow = true; sol.shadow.mapSize.set(U.P.mapa_sombra || 1024, U.P.mapa_sombra || 1024); const c = sol.shadow.camera; c.left = c.bottom = -2.4; c.right = c.top = 2.4; c.near = 0.5; c.far = 9; sol.shadow.bias = -0.0005; sol.shadow.normalBias = 0.02; sol.shadow.radius = 3; }
  const teto = new THREE.PointLight(0xffd9a8, p.luz?.teto ?? 2.2, 6, 1.6); teto.position.set(1.4, 2.45, 0.4);
  const box = new THREE.PointLight(0xfff0dc, p.luz?.box ?? 1.4, 4, 1.7); box.position.set(0.1, 2.3, 0.6);
  s.add(sol, sol.target, teto, box, new THREE.HemisphereLight(0xe6eeff, 0x4a3f36, p.luz?.ceu ?? 0.45));
  const B = criarBanheiro(); s.add(B.grupo);
  const Ch = criarChuveiro(); Ch.grupo.position.set(0, 1.995, -0.26); s.add(Ch.grupo);
  const agua = criarAgua({ origem: [0, 1.993, -0.26] }); s.add(agua.malha);
  const vapor = criarVapor({ centro: [0.05, 1.25, -0.15] }); s.add(vapor.grupo);
  const pv = criarPersonagem(THREE, 'banhista'); s.add(pv.grupo);
  const pv2 = p.eletricista ? criarPersonagem(THREE, 'eletricista') : null; if (pv2) s.add(pv2.grupo);
  const { cam, atualizar } = cameraDe(p, U);
  const ancoras = { ...Object.fromEntries(Object.entries(Ch.ancoras).map(([k, f]) => ['chuveiro_' + k, f])), ...B.ancoras,
    cabeca: () => pv.ancoras.cabeca.clone(), mao0: () => pv.ancoras.mao0.clone(), mao1: () => pv.ancoras.mao1.clone() };
  const E = p.estado || {};
  // só nos testes isolados (vista frontal de quem está de frente para a parede): ocultar peças pelo nome
  if (p.ocultar) s.traverse(o => { if (p.ocultar.includes(o.name)) o.visible = false; });
  let ultimo = null;
  return { scene: s, camera: cam, ancoras, update(lt, t0g) {
    const t = tempoAcao(p, t0g);
    atualizar(p.retomada || p.camera_tempo_acao ? t : t0g);   // camera_tempo_acao: só nos testes (câmera de produção no tempo da ação)
    const objetos = { registro: tt => frameRegistro(THREE, K(E.registro, tt, 0)), camera: tt => ({ pos: p.camera_olhar ? K(p.camera_olhar, tt, [0, 1.5, 2]) : cam.position.toArray(), quat: new THREE.Quaternion() }) };   // camera_olhar: só nos testes (olhar para a câmera de PRODUÇÃO)
    ultimo = dirigir(pv, p.personagem, t, objetos); if (pv2) dirigir(pv2, p.eletricista, t, objetos);
    B.definir({ registro: K(E.registro, t, 0), embaçado: K(E.embacado, t, 0), desenho: K(E.desenho, t, 0) });
    Ch.definir({ corte: K(E.raioX, t, 0), t, vazao: K(E.vazaoInterna, t, 0), def: K(E.def, t, 0), contato: K(E.def, t, 0), energia: K(E.energia, t, 0), calor: K(E.calor, t, 0), seletor: K(E.seletor, t, 1) });
    agua.definir(t, { vazao: K(E.vazao, t, 0) });
    vapor.definir(t, K(E.vapor, t, 0), pv.ancoras.cabeca ? { a: cam.position, b: pv.ancoras.cabeca, r: 0.3 } : null);   // rosto sempre legível
    return { exposicao: p.exposicao ?? 0.9 };
  }, overlay(g, lt, t, ctx) {
    // traços de choque (cartum) junto da mão no registro — SÓ no defeito (prólogo e sua retomada), nunca no funcionamento normal
    const ch = ultimo ? ultimo.choque : 0;
    if (ch > 0.25 && p.tracos_choque && pv.grupo.visible) {
      const [x, y] = ctx.telaDe(pv.ancoras[p.tracos_choque].clone()); const e = U.P.escala;
      g.save(); g.strokeStyle = 'rgba(255,244,170,0.95)'; g.lineWidth = 5 * e; g.lineJoin = 'round'; g.globalAlpha = Math.min(1, (ch - 0.25) * 2);
      for (let k = 0; k < 4; k++) {
        const a = -0.9 + k * 0.6, r0 = 34 * e, r1 = 92 * e;   // v6: forma fixa (a oscilação a cada quadro estroboscopava em close)
        g.beginPath();
        for (let j = 0; j <= 4; j++) { const r = r0 + (r1 - r0) * j / 4, o = (j % 2 ? 1 : -1) * 9 * e; g.lineTo(x + Math.cos(a) * r - Math.sin(a) * o, y + Math.sin(a) * r + Math.cos(a) * o); }
        g.stroke();
      }
      g.restore();
    }
    if (p.retomada) lembranca(g, U, lt);
    desenharPaineis(g, p, U, t, ctx, ancoras);
  } };
}

// retomada (P25): tratamento de LEMBRANÇA sobre a imagem já composta — sem cor, tom quente, vinheta e moldura arredondada.
// Distingue claramente "o incidente do começo" de "o presente" (o personagem não volta a usar o chuveiro defeituoso).
function lembranca(g, U, lt) {
  const W = U.W, H = U.H, e = U.P.escala;
  g.save();
  g.globalCompositeOperation = 'saturation'; g.fillStyle = 'hsl(0, 0%, 50%)'; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgba(214, 186, 150, 1)'; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'source-over';
  const r = g.createRadialGradient(W / 2, H * 0.45, H * 0.22, W / 2, H * 0.5, H * 0.7); r.addColorStop(0, 'rgba(20,14,8,0)'); r.addColorStop(1, 'rgba(20,14,8,0.55)');
  g.fillStyle = r; g.fillRect(0, 0, W, H);
  const m = 22 * e, rr = 36 * e; g.lineWidth = 7 * e; g.strokeStyle = 'rgba(246,240,228,0.9)';
  g.beginPath(); g.roundRect(m, m, W - 2 * m, H - 2 * m, rr); g.stroke();
  g.restore();
}

// ======================================================================================================
// 2) CORTE (chuveiro ampliado, estúdio): mecanismo, fluxo, Joule, seletor
// ======================================================================================================
export function corte(p, U) {
  const s = estudio(U, { sol: 2.6, env: 0.95, sombraTam: 1.6, alvo: [0, 0.4, 0] });
  const ESC = p.escala_modelo ?? 7;
  const Ch = criarChuveiro(); Ch.grupo.scale.setScalar(ESC); Ch.grupo.position.set(0, 0, 0); s.add(Ch.grupo);
  // jatos de saída (didáticos) abaixo do espalhador, na escala do modelo
  const agua = criarFios({ origem: [0, 0, 0], raio: 0.088 * ESC, alcance: 1.6, espalha: 0.05 * ESC, raioFio: 0.0042, opacidade: 0.4, pontos: Ch.bicos.map(([x, y, z]) => [x * ESC, y * ESC, z * ESC]) }); s.add(agua.malha);   // v3: fios contínuos; v7: um fio por bico, nascendo na ponta
  const sombra = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.ShadowMaterial({ color: 0x0a0f24, opacity: 0.25 })); sombra.rotation.x = -Math.PI / 2; sombra.position.y = -1.62; sombra.receiveShadow = true; sombra.name = 'parede_sombra'; s.add(sombra);
  const { cam, atualizar } = cameraDe(p, U);
  const E = p.estado || {};
  return { scene: s, camera: cam, ancoras: Ch.ancoras, update(lt, t) {
    atualizar(t);
    const calor = K(E.calor, t, 0);
    // v9: o REALCE visual dos condutores acompanha a energia em 0,25 s a partir do instante do contato (média causal): o estado
    // físico continua um degrau no instante exato (validado), mas o brilho não "pisca" num quadro. A água da câmara usa o nível
    // numérico (enche e escoa aos poucos) em vez de aparecer/sumir num quadro.
    let eVis = 0; for (let j = 0; j < 6; j++) eVis += K(E.energia, t - j * 0.05, 0) / 6;
    Ch.definir({ corte: K(E.corte, t, 1), t, vazao: K(E.vazao, t, 0), def: K(E.def, t, 0), contato: K(E.def, t, 0), energia: eVis, calor, seletor: K(E.seletor, t, 1), cheia: K(E.cheia, t, 0) > 0.5, cheiaN: K(E.cheia, t, 0) });
    // jatos: só com o registro aberto; cor da água na saída segue a temperatura (didática, discreta)
    agua.definir(t, { vazao: K(E.jatos, t, 0), corGota: new THREE.Color(0xdff2f7).lerp(corTemperatura(calor), 0.55 * calor) });
    return { exposicao: p.exposicao ?? 0.82 };
  }, overlay(g, lt, t, ctx) { desenharPaineis(g, p, U, t, ctx, Ch.ancoras); } };
}

// ======================================================================================================
// 3) JOULE (escala atômica, ilustrativa): rede de íons que vibra mais à medida que os elétrons transferem energia
// ======================================================================================================
export function joule(p, U) {
  const s = estudio(U, { fundo: '#1a2147', sol: 2.0, env: 0.9, sombraTam: 3 });
  const NX = 6, NY = 9, NZ = 2, d = 0.28;   // v2: rede mais arejada (v1 transbordava o quadro)
  const mIon = new THREE.MeshStandardMaterial({ color: 0xa7b0bb, roughness: 0.35, metalness: 0.6 });
  const ions = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 20, 14), mIon, NX * NY * NZ); ions.name = 'ions'; ions.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(NX * NY * NZ * 3), 3); s.add(ions);
  const NE = 60, mEl = new THREE.MeshStandardMaterial({ color: 0x59c3ff, roughness: 0.2, emissive: 0x0a3a66, emissiveIntensity: 0.6 });
  const els = new THREE.InstancedMesh(new THREE.SphereGeometry(0.026, 12, 10), mEl, NE); els.name = 'eletrons'; s.add(els);
  const base = []; for (let k = 0; k < NZ; k++) for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) base.push([(i - (NX - 1) / 2) * d, (j - (NY - 1) / 2) * d, (k - (NZ - 1) / 2) * d, (i * 7 + j * 13 + k * 29) % 17]);
  const { cam, atualizar } = cameraDe(p, U); const E = p.estado || {};
  const m4 = new THREE.Matrix4(), c = new THREE.Color(), cFria = new THREE.Color(0xa7b0bb), cQ = new THREE.Color(0xe8733a);
  const ancoras = { ion: () => new THREE.Vector3(base[NX * 3 + 1][0], base[NX * 3 + 1][1], base[NX * 3 + 1][2] + 0.1), eletron: () => new THREE.Vector3(-0.2, 0.55, 0.3), rede: () => new THREE.Vector3(0.45, -0.6, 0.25) };
  return { scene: s, camera: cam, ancoras, update(lt, t) {
    atualizar(t);
    const ag = K(E.agitacao, t, 0.15), fluxo = K(E.eletrons, t, 0);
    base.forEach(([x, y, z, f], n) => {
      // v2: vibração lenta (3,5–6 rad/s; v1 até 22 rad/s piscava quadro a quadro — render parou em P11 q1220) e amplitude que
      // cresce com a agitação térmica (ilustrativo: nem a frequência nem a amplitude estão em escala)
      const a = 0.006 + 0.032 * ag, w = 3.5 + f * 0.15;
      m4.makeTranslation(x + a * Math.sin(t * w + f), y + a * Math.sin(t * w * 1.13 + 2 * f), z + a * Math.sin(t * w * 0.91 + 3 * f)); ions.setMatrixAt(n, m4);
      ions.setColorAt(n, c.copy(cFria).lerp(cQ, Math.min(1, ag * 0.85)));
    });
    ions.instanceMatrix.needsUpdate = true; ions.instanceColor.needsUpdate = true;
    // elétrons: atravessam a rede no sentido −x → +x (ilustrativo), desviando entre os íons (trajetória determinística)
    let n = 0;
    for (let k = 0; k < NE; k++) {
      if (k / NE > fluxo) continue;
      const fase = (k * 0.618) % 1, y = ((k * 37) % 9 - 4) * d + d / 2, z = ((k * 5) % 2 - 0.5) * d;
      const u = (t * 0.22 + fase) % 1, x = -1.0 + 2.0 * u;
      m4.makeTranslation(x, y + 0.04 * Math.sin(u * 14 + k), z + 0.04 * Math.cos(u * 11 + k)); els.setMatrixAt(n++, m4);
    }
    els.count = n; els.instanceMatrix.needsUpdate = true;
  }, overlay(g, lt, t, ctx) { desenharPaineis(g, p, U, t, ctx, ancoras); } };
}

// ======================================================================================================
// 4) COMPARAÇÃO DE VAZÕES: dois chuveiros iguais (mesma potência), 4 e 8 L/min, termômetros calculados
// ======================================================================================================
export function comparacao(p, U) {
  const s = estudio(U, { sol: 2.4, env: 0.9, sombraTam: 2.2, alvo: [0, 0.3, 0] });
  const ESC = 3.2, X = 0.62, E = p.estado || {};
  const lados = [-1, 1].map((sd, i) => {
    const Ch = criarChuveiro(); Ch.grupo.scale.setScalar(ESC); Ch.grupo.position.set(sd * X, 0.55, 0); s.add(Ch.grupo);   // v2: abaixo dos painéis
    const ag = criarFios({ origem: [sd * X, 0.55, 0], raio: 0.088 * ESC, alcance: 1.7, espalha: 0.03 * ESC, raioFio: 0.0036, opacidade: 0.42, pontos: Ch.bicos.map(([x, y, z]) => [x * ESC, y * ESC, z * ESC]) }); s.add(ag.malha);   // v7: um fio por bico
    return { Ch, ag, sd };
  });
  const sombra = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.ShadowMaterial({ color: 0x0a0f24, opacity: 0.22 })); sombra.rotation.x = -Math.PI / 2; sombra.position.y = -1.15; sombra.receiveShadow = true; sombra.name = 'parede_sombra'; s.add(sombra);
  if (p.recipientes) sombra.material.depthWrite = false;   // v9: o piso de sombra não grava profundidade sob os recipientes transparentes
  // v8: RECIPIENTES transparentes iguais sob cada chuveiro, enchendo no MESMO intervalo (volume = vazão × tempo; seção igual ⇒
  // altura ∝ vazão). Enchimento LINEAR no tempo (vazão constante), nunca suavizado. Os jatos param na superfície da água
  // (descartados abaixo dela no shader do próprio material: nada muda no motor nem em banheiro.js).
  const R = p.recipientes, PISO = -1.15, recs = [];
  if (R) lados.forEach(({ sd, ag }, i) => {
    const gR = new THREE.Group(); gR.position.set(sd * X, PISO + 0.005, 0); s.add(gR);   // v9: 5 mm acima do piso (sem coplanaridade com a sombra)
    const vidro = new THREE.MeshPhysicalMaterial({ color: 0xeaf6fb, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.16, clearcoat: 1, clearcoatRoughness: 0.05, side: THREE.DoubleSide, depthWrite: false });
    // parede em duas passadas (faces de trás primeiro, depois as da frente): com DoubleSide numa malha só, a ordem das faces
    // transparentes criava uma emenda vertical no vidro
    const gP = new THREE.CylinderGeometry(R.raio, R.raio * 0.97, R.altura, 64, 1, true);
    const vidroT = vidro.clone(); vidroT.side = THREE.BackSide; vidro.side = THREE.FrontSide;
    const paredeT = new THREE.Mesh(gP, vidroT); paredeT.position.y = R.altura / 2; paredeT.renderOrder = 1; paredeT.name = 'recipiente_parede_tras'; gR.add(paredeT);
    const parede = new THREE.Mesh(gP, vidro); parede.position.y = R.altura / 2; parede.renderOrder = 4; parede.name = 'recipiente_parede'; gR.add(parede);
    const fundo = new THREE.Mesh(new THREE.CircleGeometry(R.raio * 0.97, 64), vidro); fundo.rotation.x = -Math.PI / 2; fundo.position.y = 0.004; fundo.name = 'recipiente_fundo'; fundo.renderOrder = 1; gR.add(fundo);
    const borda = new THREE.Mesh(new THREE.TorusGeometry(R.raio, 0.007, 10, 72), new THREE.MeshPhysicalMaterial({ color: 0xf4fbff, roughness: 0.15, transparent: true, opacity: 0.55, clearcoat: 1 }));
    borda.rotation.x = Math.PI / 2; borda.position.y = R.altura; borda.name = 'recipiente_borda'; borda.renderOrder = 5; gR.add(borda);
    const mMarca = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false });
    for (let m = 1; m <= 4; m++) {   // marcas iguais nos dois (¼, ½, ¾, cheio): só comparação visual, sem números
      const mk = new THREE.Mesh(new THREE.TorusGeometry(R.raio * (1.0 - 0.03 * m / 4) + 0.001, 0.0025, 6, 72, Math.PI * 0.5), mMarca);
      mk.rotation.set(Math.PI / 2, 0, Math.PI * 0.25); mk.position.y = R.altura * R.nivel_max * m / 4; mk.name = 'recipiente_marca'; mk.renderOrder = 3; gR.add(mk);
    }
    const mAg = new THREE.MeshPhysicalMaterial({ color: 0xbfe6f2, roughness: 0.05, transparent: true, opacity: 0.62, clearcoat: 1, clearcoatRoughness: 0.08, depthWrite: false });
    const agua = new THREE.Mesh(new THREE.CylinderGeometry(R.raio * 0.955, R.raio * 0.93, 1, 64, 1, false), mAg); agua.name = 'recipiente_agua'; agua.renderOrder = 2; agua.frustumCulled = false; gR.add(agua);
    // jatos: descarta o que estiver abaixo da superfície (uniforme por lado)
    const yC = { value: PISO - 1 };
    ag.material.onBeforeCompile = (sh) => {
      sh.uniforms.yCorte = yC;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vYm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvYm = (modelMatrix * vec4(transformed, 1.0)).y;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vYm;\nuniform float yCorte;').replace('void main() {', 'void main() {\n  if (vYm < yCorte) discard;');
    };
    ag.material.needsUpdate = true; ag.malha.renderOrder = 3;
    recs.push({ agua, mAg, yC, i });
  });
  const nivel = (i, t) => { if (!R) return 0; const u = Math.min(1, Math.max(0, (t - R.t_ini) / (R.t_fim - R.t_ini))); return u * R.vazoes_lpm[i] / Math.max(...R.vazoes_lpm) * R.nivel_max; };
  const { cam, atualizar } = cameraDe(p, U);
  const ancoras = { esq: () => lados[0].Ch.ancoras.corpo(), dir: () => lados[1].Ch.ancoras.corpo(), jato_esq: () => new THREE.Vector3(-X, 0.1, 0), jato_dir: () => new THREE.Vector3(X, 0.1, 0),
                    recipiente_esq: () => new THREE.Vector3(-X, PISO + 0.3, R ? R.raio : 0), recipiente_dir: () => new THREE.Vector3(X, PISO + 0.3, R ? R.raio : 0) };
  return { scene: s, camera: cam, ancoras, update(lt, t) {
    atualizar(t);
    lados.forEach(({ Ch, ag }, i) => {
      const k = K(E['calor' + i], t, 0);
      Ch.definir({ corte: 0, t, vazao: 0, def: 1, contato: 1, energia: K(E.energia, t, 0), calor: k, seletor: 1 });
      ag.definir(t, { vazao: K(E['vazao' + i], t, 0), corGota: new THREE.Color(0xdff2f7).lerp(corTemperatura(k), 0.6 * k) });
    });
    recs.forEach(({ agua, mAg, yC, i }) => {
      const h = nivel(i, t) * R.altura, k = K(E['calor' + i], t, 0);
      // v9: a água começa 2 mm acima do fundo do recipiente e ganha opacidade nos primeiros 2 cm (com altura ~0 a face de cima
      // coincidia com o fundo e piscava em quadros alternados no início do enchimento)
      agua.visible = h > 0.0005; agua.scale.y = Math.max(0.0005, h); agua.position.y = 0.006 + h / 2;
      mAg.opacity = 0.62 * Math.min(1, h / 0.02);
      mAg.color.set(0xbfe6f2).lerp(corTemperatura(k), 0.45 * k);
      yC.value = PISO + 0.005 + 0.006 + Math.max(0.0005, h);
    });
    return { exposicao: p.exposicao ?? 0.82 };
  }, overlay(g, lt, t, ctx) { desenharPaineis(g, p, U, t, ctx, ancoras); } };
}

// ======================================================================================================
// 5) QUADRO DE DISTRIBUIÇÃO (aviso de segurança): profissional qualificado inspeciona — sem ensinar reparo
// ======================================================================================================
export function quadro(p, U) {
  const s = new THREE.Scene(); s.background = new THREE.Color(0x0b0d14); s.environment = U.ENV; s.environmentIntensity = 0.6;
  const sol = new THREE.DirectionalLight(0xfff1dc, 1.7); sol.position.set(2.5, 3.5, 3); sol.target.position.set(0, 1.2, 0);
  if (U.P.sombras) { sol.castShadow = true; sol.shadow.mapSize.set(U.P.mapa_sombra || 1024, U.P.mapa_sombra || 1024); const c = sol.shadow.camera; c.left = c.bottom = -2.5; c.right = c.top = 2.5; c.near = 0.5; c.far = 10; sol.shadow.bias = -0.0005; sol.shadow.normalBias = 0.02; }
  s.add(sol, sol.target, new THREE.HemisphereLight(0xe6eeff, 0x4a3f36, 0.6), new THREE.PointLight(0xffe2b8, 1.2, 5, 1.7));
  const M = (c, r = 0.6, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const parede = new THREE.Mesh(new THREE.PlaneGeometry(6, 3.2), M(0xe9e1d3, 0.9)); parede.position.set(0, 1.6, -0.5); parede.name = 'parede'; parede.receiveShadow = true; s.add(parede);
  const piso = new THREE.Mesh(new THREE.PlaneGeometry(6, 4), M(0x9c8770, 0.7)); piso.rotation.x = -Math.PI / 2; piso.position.z = 1.2; piso.name = 'piso'; piso.receiveShadow = true; s.add(piso);
  // quadro: caixa metálica com porta aberta e uma fileira de disjuntores (sem marcas)
  const cx = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.1), M(0xd5d8dc, 0.4, 0.3)); cx.position.set(0.35, 1.45, -0.449); cx.name = 'quadro'; cx.castShadow = true; s.add(cx);
  const fundo = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.5), M(0x3a3f46, 0.7)); fundo.position.set(0.35, 1.45, -0.3985); fundo.name = 'quadro_fundo'; s.add(fundo);
  const porta = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.552, 0.012), M(0xd9dce0, 0.4, 0.3)); /* v2: 4 mm menor em cima e embaixo (topo/base coplanares com a caixa) */ porta.geometry.translate(0.23, 0, 0); porta.position.set(0.58, 1.45, -0.398); porta.rotation.y = 1.9; porta.name = 'quadro_porta'; s.add(porta);
  for (let k = 0; k < 6; k++) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.11, 0.04), M(k === 2 ? 0x2c5f8a : 0xf2f2f0, 0.4)); d.position.set(0.21 + k * 0.056, 1.5, -0.377); d.name = 'disjuntor'; s.add(d); }
  const pv = criarPersonagem(THREE, 'eletricista'); s.add(pv.grupo);
  const pv2 = p.banhista ? criarPersonagem(THREE, 'banhista') : null; if (pv2) s.add(pv2.grupo);
  // testador (multímetro) na mão do profissional: corpo simples, sem marca
  const tst = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.12, 0.025), M(0xf0b429, 0.5)); tst.name = 'testador'; s.add(tst);
  const tela = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.035), new THREE.MeshBasicMaterial({ color: 0x9fd4a8 })); tela.position.set(0, 0.03, 0.0131); tela.name = 'testador'; tst.add(tela);
  const { cam, atualizar } = cameraDe(p, U);
  const ancoras = { quadro: () => new THREE.Vector3(0.35, 1.62, -0.39), profissional: () => pv.ancoras.cabeca.clone(), testador: () => tst.position.clone() };
  return { scene: s, camera: cam, ancoras, update(lt, t) {
    atualizar(t); const ta = tempoAcao(p, t);
    const ob = { camera: () => ({ pos: cam.position.toArray(), quat: new THREE.Quaternion() }) };
    dirigir(pv, p.eletricista, ta, ob); if (pv2) dirigir(pv2, p.banhista, ta, ob);
    tst.visible = p.testador !== false;
    // testador preso à mão do profissional (p.testador_mao; v6: direita): costas do aparelho na palma, tela para fora, topo para os dedos
    const im = p.testador_mao ?? 1, sd = im ? 1 : -1, qm = pv.ancoras['maoQ' + im];
    const rB = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -sd), new THREE.Vector3(0, -1, 0), new THREE.Vector3(-sd, 0, 0)));
    tst.quaternion.copy(qm).multiply(rB); tst.position.copy(pv.ancoras['mao' + im]).add(new THREE.Vector3(-sd * 0.028, -0.01, 0).applyQuaternion(qm));
  }, overlay(g, lt, t, ctx) { desenharPaineis(g, p, U, t, ctx, ancoras); } };
}
