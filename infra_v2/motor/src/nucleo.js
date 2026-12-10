// Núcleo do motor da infraestrutura v2.
// Ideia herdada do kit (zach-d-films): window.renderAt(t) é função PURA do tempo; cada plano é {scene, camera, update(lt,t)}.
// Herdado do sistema anterior (Ep. 01/02): configuração única de perfis (config/perfis.json), rótulos presos a pontos do
// modelo, exportação da geometria no formato cena.json/.bin (para varrer_faces_coplanares.py) e o mesmo arredondamento.
// Novo: storyboard estruturado dirige os planos; saída num canvas 2D único (3D + fusões + rótulos + gráficos), capturado
// sem perdas em PNG.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import * as A from './anim.js';

const Q = new URLSearchParams(location.search);
const PROJ = Q.get('projeto');                       // ex.: /poc_pendulo/
const PERFIS = await (await fetch('/config/perfis.json')).json();
const nomePerfil = Q.get('perfil') || 'previa';
const P = Object.assign({}, PERFIS.perfis[nomePerfil]);
for (const k of ['escala', 'msaa', 'sombras', 'mapa_sombra', 'ao', 'bloom', 'pixel'])
  if (Q.has(k)) P[k] = parseFloat(Q.get(k));
const SB = await (await fetch(PROJ + 'storyboard_resolvido.json')).json();
const CURVAS = await (await fetch(PROJ + SB.ciencia)).json();
const CENAS = await import(PROJ + 'cenas.js');
const FPS = SB.fps;
const W = Math.round(SB.formato.largura * P.escala), H = Math.round(SB.formato.altura * P.escala);
const ID = SB.identidade;

// ---------- saída 2D (o que é capturado) ----------
const saida = document.getElementById('saida'); saida.width = W; saida.height = H;
const ctx = saida.getContext('2d');
const aux = document.createElement('canvas'); aux.width = W; aux.height = H; const actx = aux.getContext('2d');

// ---------- 3D ----------
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = !!P.sombras; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const pmrem = new THREE.PMREMGenerator(renderer);
const ENV = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const rt = new THREE.WebGLRenderTarget(W, H, { samples: P.msaa | 0, type: THREE.HalfFloatType });
const composer = new EffectComposer(renderer, rt);
const renderPass = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera());
composer.addPass(renderPass);
let gtao = null;
// GTAOPass monta a textura de ruído com SimplexNoise(Math.random): sem semente, o AO muda de um processo para outro
// (medido: 0,1–0,2 % dos pixels, até 80 níveis). Semente fixa só durante a construção → AO determinístico.
const comSemente = (f, semente = 20261203) => { const orig = Math.random; let a = semente >>> 0;
  Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  try { return f(); } finally { Math.random = orig; } };
if (P.ao) { gtao = comSemente(() => new GTAOPass(new THREE.Scene(), new THREE.PerspectiveCamera(), W, H)); gtao.blendIntensity = P.ao; composer.addPass(gtao); }
const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), P.bloom || 0, 0.35, 0.92);
bloom.enabled = (P.bloom || 0) > 0; composer.addPass(bloom);
composer.addPass(new OutputPass());

// Fundo sólido da marca com cor EXATA: o NeutralToneMapping tira um "toe" (offset = x − 6,25x², x = menor canal) dos
// tons escuros; aqui aplicamos a inversa exata (válida enquanto o menor canal linear < 0,04) para que o pixel final seja a
// cor da identidade. Conferido pelo validador (cor do fundo medida no quadro).
function corFundo(hex) {
  const c = new THREE.Color(hex);                       // linear
  const m = Math.min(c.r, c.g, c.b);
  if (m >= 0.04) return c;
  const x = Math.sqrt(m / 6.25), off = x - m;
  return new THREE.Color(c.r + off, c.g + off, c.b + off);
}
const ZL = SB.formato.zona_legenda;   // [y0, y1] em fração da altura: reservada às legendas (nada importante ali)
const AS = SB.formato.area_segura;    // {x:[a,b], y:[a,b]} em fração

// Utilidades entregues às cenas
const U = {
  ZL, AS, corFundo,
  THREE, A, W, H, FPS, P, ID, CURVAS, ENV,
  palco(opts = {}) {
    const s = new THREE.Scene();
    s.background = corFundo(opts.fundo || ID.fundo);
    s.environment = ENV; s.environmentIntensity = opts.env ?? 0.55;
    const key = new THREE.DirectionalLight(0xfff4e6, opts.sol ?? 2.2);
    key.position.set(...(opts.solDir || [-1.6, 2.6, 2.2]));
    if (P.sombras) {
      key.castShadow = true; key.shadow.mapSize.set(P.mapa_sombra || 1024, P.mapa_sombra || 1024);
      const c = key.shadow.camera, e = opts.sombraTam || 1.6; c.left = c.bottom = -e; c.right = c.top = e; c.near = 0.1; c.far = 10;
      key.shadow.bias = -0.0003; key.shadow.normalBias = 0.01; key.shadow.radius = 3;
    }
    s.add(key, key.target); key.target.position.set(...(opts.solAlvo || [0, 0.4, 0]));
    s.add(new THREE.HemisphereLight(0xdfe8ff, 0x1c2340, opts.ceu ?? 0.6));
    return s;
  },
  // fundo translúcido atrás de texto que cruza objetos (legibilidade)
  pilula(g, texto, cx, base, px) {
    const w = g.measureText(texto).width, e = P.escala, h = px * 1.25 * e;
    g.save(); g.globalAlpha *= 0.85; g.fillStyle = 'rgba(14,20,52,0.78)';
    g.beginPath(); g.roundRect(cx - w / 2 - 16 * e, base - h + 6 * e, w + 32 * e, h + 4 * e, h / 2); g.fill(); g.restore();
  },
  // parede que só recebe sombra (o fundo continua sendo a cor sólida da marca)
  paredeSombra(s, z = -0.3, opacidade = 0.28) {
    if (!P.sombras) return null;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.ShadowMaterial({ color: 0x0a0f24, opacity: opacidade }));
    m.position.set(0, 0.5, z); m.receiveShadow = true; m.name = 'parede_sombra'; s.add(m); return m;
  },
};

// ---------- planos ----------
const planos = SB.planos;
const construidos = new Map();
function plano(i) {
  if (!construidos.has(i)) {
    const p = planos[i], fab = CENAS[p.cena];
    if (!fab) throw new Error('cena desconhecida: ' + p.cena);
    const c = fab(p, U);
    c.camera.aspect = W / H; c.camera.updateProjectionMatrix();
    construidos.set(i, c);
  }
  return construidos.get(i);
}
const t0 = p => p.q0 / FPS;
function indicePlano(t) {
  for (let i = planos.length - 1; i >= 0; i--) if (t >= t0(planos[i]) - 1e-9) return i;
  return 0;
}
const fusao = p => { const m = /^fusao_([\d.]+)$/.exec(p.transicao_entrada || ''); return m ? parseFloat(m[1]) : 0; };

function render3D(i, t) {
  const p = planos[i], c = plano(i), lt = t - t0(p);
  const r = c.update(lt, t) || {};
  renderPass.scene = c.scene; renderPass.camera = c.camera;
  if (gtao) { gtao.scene = c.scene; gtao.camera = c.camera; }
  renderer.toneMappingExposure = r.exposicao ?? 1.0;
  composer.render();
  return { c, p, lt };
}

const proj = new THREE.Vector3();
function telaDe(c, v) { proj.copy(v).project(c.camera); return [(proj.x * 0.5 + 0.5) * W, (-proj.y * 0.5 + 0.5) * H, proj.z]; }

// Rótulos presos ao modelo (âncoras das cenas), com caixas registradas para os validadores
const fonte = (peso, px) => `${peso} ${Math.round(px * P.escala)}px Montserrat`;
// Rótulos: tamanho, afastamento e fundo vêm de SB.formato.rotulos (por projeto). Sem esse bloco o desenho é o mesmo
// de sempre (PoC V2 bit a bit igual). Cada caixa registra a âncora (validadores: rótulo × objeto na tela).
const RF = SB.formato.rotulos || {};
// Fusão com formato.fusao_textos_saem: um texto presente nos DOIS planos (mesmo rótulo/aviso) não pisca na troca —
// o plano que sai não o desenha (pular) e o que entra o desenha sem o fator da fusão (inteiro).
const FUS = { pular: null, inteiro: null };
function desenharRotulos(g, c, p, lt, alfa, caixas) {
  const ER = RF.escala ?? 1, EV = RF.escala_valor ?? ER, AF = RF.afastar ?? 1;
  for (const r of (p.rotulos || [])) {
    if (FUS.pular && FUS.pular.has(r.texto)) continue;
    const a = A.range(lt, r.de_s, r.de_s + 0.35) * (r.ate_s !== undefined ? 1 - A.range(lt, r.ate_s, r.ate_s + 0.3) : 1) * (FUS.inteiro && FUS.inteiro.has(r.texto) ? 1 : alfa);   // ate_s: some em 0,3 s
    if (a <= 0) continue;
    const anc = c.ancoras[r.ancora];
    if (!anc) throw new Error(`âncora ${r.ancora} não existe na cena ${p.cena}`);
    const pa = anc(); if (r.d) pa.add(new THREE.Vector3(...r.d));     // d: deslocamento opcional do ponto apontado (m)
    const [x, y] = telaDe(c, pa);
    const ek = r.estilo === 'valor' ? EV : ER;
    g.font = fonte(800, r.estilo === 'valor' ? 58 * EV : 50 * ER);
    const wt = g.measureText(r.texto).width, folga = RF.fundo ? 18 * P.escala : 0;
    // Largura usada só na DECISÃO de lado: com formato.rotulos, medida na escala de referência (1 = definitivo) e
    // convertida para este perfil. A fonte arredondada em pixels deixava o texto relativamente mais largo no definitivo,
    // e um rótulo no limite trocava de lado só lá (EP04 v9: "1.400 kg" do contrapeso caía sobre a cabine no 1080).
    // Assim a prévia decide igual ao definitivo. Sem formato.rotulos: desenho de sempre (PoC V2 bit a bit igual).
    let wd = wt;
    if (SB.formato.rotulos) { const f0 = g.font; g.font = `800 ${r.estilo === 'valor' ? 58 * EV : 50 * ER}px Montserrat`; wd = g.measureText(r.texto).width * P.escala; g.font = f0; }
    let lado = r.lado ?? (x < W / 2 ? -1 : 1);
    const AFr = AF * (r.afastar ?? 1);    // afastar por rótulo (padrão 1: desenho original)
    const cabe = l => { const tx = x + l * 120 * AFr * P.escala; return l < 0 ? tx - wd - folga >= AS.x[0] * W : tx + wd + folga <= AS.x[1] * W; };
    if (!r.fixo && !cabe(lado) && cabe(-lado)) lado = -lado;     // fixo: nunca troca de lado (com conter, desliza)
    const dx = lado * 120 * AFr * P.escala, h = 58 * P.escala * ek;
    // o texto nunca entra na faixa de legenda nem sai da área segura: sobe (ou desce) e a linha-guia continua presa ao objeto
    let ty = y - 40 * P.escala * (r.subir ?? 1);
    if (ty + h / 2 > ZL[0] * H && ty - h / 2 < ZL[1] * H) ty = ZL[0] * H - h / 2 - 2;
    ty = Math.min(AS.y[1] * H - h / 2, Math.max(AS.y[0] * H + h / 2, ty));
    const dy = ty - y;
    let tx = x + dx;      // x + dx·0,8 = fim da linha-guia (tx − dx·0,2): idêntico ao desenho original quando não desliza
    if (RF.conter) {      // sem espaço dos dois lados: desliza o texto para dentro da área segura (a linha-guia continua no objeto)
      const xmin = AS.x[0] * W + folga, xmax = AS.x[1] * W - folga;
      tx = dx < 0 ? Math.min(Math.max(tx, xmin + wt), xmax) : Math.max(Math.min(tx, xmax - wt), xmin);
    }
    g.save(); g.globalAlpha = a;
    g.strokeStyle = ID.papel; g.lineWidth = Math.max(1, 3 * P.escala * (RF.linha ?? 1));
    g.beginPath(); g.moveTo(x, y); g.lineTo(RF.conter ? tx - dx * 0.2 : x + dx * 0.8, y + dy); g.stroke();
    g.beginPath(); g.arc(x, y, 5 * P.escala * (RF.linha ?? 1), 0, Math.PI * 2); g.fillStyle = ID.papel; g.fill();
    if (RF.fundo) {        // pílula escura atrás do texto: contraste sobre qualquer fundo (metal, concreto, céu)
      const w0 = g.measureText(r.texto).width, bx = dx < 0 ? tx - w0 - folga : tx - folga;
      g.save(); g.fillStyle = RF.fundo; g.beginPath(); g.roundRect(bx, ty - h * 0.52, w0 + 2 * folga, h * 1.04, h * 0.52); g.fill(); g.restore();
    }
    g.fillStyle = r.estilo === 'valor' ? ID.destaque : ID.papel;
    g.textAlign = dx < 0 ? 'right' : 'left'; g.textBaseline = 'middle';
    g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 8 * P.escala;
    g.fillText(r.texto, tx, ty);
    const w = g.measureText(r.texto).width + folga;
    caixas.push({ plano: p.id, texto: r.texto, x0: dx < 0 ? tx - w : tx - folga, x1: dx < 0 ? tx + folga : tx + w, y0: ty - h / 2, y1: ty + h / 2, alfa: a,
                  ancora: r.ancora, ponto: [x, y] });
    g.restore();
  }
}

function desenharAvisos(g, p, lt, alfa, caixas) {
  const av = p.avisos || []; if (!av.length) return;
  const EA = SB.formato.avisos?.escala ?? 1;
  g.save(); g.globalAlpha = A.range(lt, 0.2, 0.5); g.font = fonte(600, 34 * EA);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  // cada aviso: texto, ou {texto, de_s} (entra em 0,3 s a partir de de_s; a linha fica reservada desde o início)
  const a0 = g.globalAlpha;
  av.forEach((item, k) => {
    const s = typeof item === 'string' ? item : item.texto, ka = typeof item === 'string' ? 1 : A.range(lt, item.de_s, item.de_s + 0.3);
    if (ka <= 0 || (FUS.pular && FUS.pular.has(s))) return;
    // texto compartilhado com o plano anterior numa fusão: já estava na tela, continua inteiro (sem a entrada de 0,2–0,5 s)
    const cont = FUS.inteiro && FUS.inteiro.has(s);
    g.globalAlpha = (cont ? 1 : a0 * alfa) * ka;
    const y = H * 0.115 + k * 46 * P.escala * EA;
    U.pilula(g, s, W / 2, y, 34 * EA);
    g.fillStyle = 'rgba(246,244,236,0.9)'; g.fillText(s, W / 2, y);
    const w = g.measureText(s).width; caixas.push({ plano: p.id, texto: s, x0: W / 2 - w / 2, x1: W / 2 + w / 2, y0: y - 34 * P.escala * EA, y1: y, alfa: ka, aviso: true });
  });
  g.restore();
}

// alfaTexto (opcional): opacidade de rótulos, avisos e overlay, separada da imagem 3D. Padrão = alfa (comportamento anterior).
// peso3D (opcional, só nas fusões com formato.fusao_textos_saem): peso visível da imagem 3D desta camada na fusão (1 − k na que
// sai, k na que entra). As caixas que o overlay registra passam a valer o alfa realmente visto: as de peças 3D medidas (setas,
// `medida`) × peso3D; as de texto do overlay × alfaTexto. Só muda o registro para os validadores, não o desenho.
function compor(i, t, alfa, caixas, alvo, alfaTexto = alfa, peso3D = null) {
  const { c, p, lt } = render3D(i, t);
  alvo.globalAlpha = alfa; alvo.drawImage(renderer.domElement, 0, 0); alvo.globalAlpha = 1;
  if (alfaTexto > 0) {
    if (c.overlay) {
      const n0 = caixas.length;
      alvo.save(); alvo.globalAlpha = alfaTexto; c.overlay(alvo, lt, t, { telaDe: v => telaDe(c, v), fonte, caixas }); alvo.restore();
      if (peso3D !== null) for (let j = n0; j < caixas.length; j++) caixas[j].alfa *= caixas[j].medida ? peso3D : alfaTexto;
    }
    desenharRotulos(alvo, c, p, lt, alfaTexto, caixas);
    desenharAvisos(alvo, p, lt, alfaTexto, caixas);
  }
}

// vinheta suave (determinística, sem grão aleatório: grão muda a cada quadro e engorda o arquivo)
function vinheta(g) {
  const r = g.createRadialGradient(W / 2, H * 0.45, H * 0.25, W / 2, H * 0.5, H * 0.75);
  r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(1, 'rgba(5,8,25,0.38)');
  g.fillStyle = r; g.fillRect(0, 0, W, H);
}

window.DURACAO = SB.quadros / FPS;
window.QUADROS = SB.quadros;
window.renderAt = (t) => {
  const i = indicePlano(t), p = planos[i], caixas = [];
  const f = fusao(p), lt = t - t0(p);
  ctx.clearRect(0, 0, W, H);
  if (f > 0 && i > 0 && lt < f) {
    const k = A.smooth(lt / f);
    // formato.fusao_textos_saem (opcional, por projeto): na fusão, os textos do plano que sai somem junto com ele (1 − k) em vez
    // de ficarem inteiros até o fim da fusão e sumirem de uma vez; as caixas deles entram nas conferências de sobreposição.
    if (SB.formato.fusao_textos_saem) {
      const pa = planos[i - 1], txt = q => new Set([...(q.rotulos || []).map(r => r.texto), ...(q.avisos || []).map(a => typeof a === 'string' ? a : a.texto)]);
      const ta = txt(pa), tb = txt(p), comum = new Set([...ta].filter(x => tb.has(x)));
      // os textos que saem somem na primeira metade da fusão; os que entram seguem k (e a própria entrada de cada um)
      FUS.pular = comum; compor(i - 1, t, 1, caixas, ctx, 1 - A.smooth(Math.min(1, lt / (0.5 * f))), 1 - k);
      FUS.pular = null; FUS.inteiro = comum; compor(i, t, k, caixas, ctx, k, k); FUS.inteiro = null;
    } else {
      compor(i - 1, t, 1, [], ctx);
      compor(i, t, k, caixas, ctx);
    }
  } else compor(i, t, 1, caixas, ctx);
  if (p.transicao_entrada === 'abertura' && lt < 0.5) { ctx.fillStyle = `rgba(0,0,0,${1 - A.smooth(lt / 0.5)})`; ctx.fillRect(0, 0, W, H); }
  const fim = window.DURACAO;
  if (t > fim - 0.6) { ctx.fillStyle = `rgba(0,0,0,${A.smooth((t - (fim - 0.6)) / 0.6)})`; ctx.fillRect(0, 0, W, H); }
  vinheta(ctx);
  window.__caixas = caixas;
  return { plano: p.id, caixas };
};
window.quadro = (n) => window.renderAt(n / FPS);
window.capturarPNG = () => saida.toDataURL('image/png');

// Geometria do instante t em espaço de mundo, no formato do Ep. 02 (materiais[] + .bin com 12 floats por vértice),
// para ferramentas_producao/varrer_faces_coplanares.py e para o teste de interpenetração.
window.exportarGeometria = (t) => {
  const i = indicePlano(t); window.renderAt(t);
  const c = plano(i), out = [];
  c.scene.updateMatrixWorld(true);
  c.scene.traverse(o => {
    if (!o.isMesh || !o.visible || o.name === 'parede_sombra') return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
    // InstancedMesh: cada instância sai como uma malha própria (nome#k), com a matriz da instância aplicada
    const nInst = o.isInstancedMesh ? o.count : 1, mi = new THREE.Matrix4(), mw = new THREE.Matrix4();
    for (let q = 0; q < nInst; q++) {
      if (o.isInstancedMesh) { o.getMatrixAt(q, mi); mw.multiplyMatrices(o.matrixWorld, mi); } else mw.copy(o.matrixWorld);
      const pos = g.attributes.position, nor = g.attributes.normal, v = new THREE.Vector3(), n = new THREE.Vector3(), arr = new Float32Array(pos.count * 12);
      const nm = new THREE.Matrix3().getNormalMatrix(mw);
      for (let k = 0; k < pos.count; k++) {
        v.fromBufferAttribute(pos, k).applyMatrix4(mw); arr.set([v.x, v.y, v.z], k * 12);
        if (nor) { n.fromBufferAttribute(nor, k).applyMatrix3(nm).normalize(); arr.set([n.x, n.y, n.z], k * 12 + 3); }   // normal em mundo (floats 3–5)
      }
      const u8 = new Uint8Array(arr.buffer); let s = '';
      for (let k = 0; k < u8.length; k += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(k, k + 0x8000));
      const nome = o.name || o.uuid.slice(0, 8);
      out.push({ nome: o.isInstancedMesh ? `${nome}#${q}` : nome, plano: planos[i].id, b64: btoa(s) });
    }
  });
  // câmera do instante (para o teste de proximidade): posição, matrizes de vista e projeção, campo de visão
  const cm = c.camera; cm.updateMatrixWorld(true);
  window.cameraExportada = { pos: cm.getWorldPosition(new THREE.Vector3()).toArray(), fov: cm.fov, aspecto: cm.aspect, perto: cm.near,
    vista: cm.matrixWorldInverse.toArray(), projecao: cm.projectionMatrix.toArray() };
  return out;
};

window.pronto = document.fonts.load(fonte(800, 50)).then(() => document.fonts.load(fonte(600, 34))).then(() => { window.renderAt(0); return true; });
window.INFO = { W, H, perfil: nomePerfil, P, three: THREE.REVISION };
