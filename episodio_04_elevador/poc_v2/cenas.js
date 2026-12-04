// Cenas da PoC v2 do EP04 (mesmo trecho da narração da v1, para comparação direta).
// Regra mantida: a posição da cabine vem SEMPRE do perfil físico (U.CURVAS.perfil_viagem); nada de keyframe de posição.
// Novidades: mesmo conjunto de luzes em todos os planos (chave com sombra, contraluz fria, céu/chão, destaque, luz da cabine),
// câmeras por chaves suavizadas (entrada e saída), revelação do contrapeso por cor + luz na palavra, setas ↑/↓ presas aos objetos.
import * as THREE from 'three';
import { criarElevador, materiais } from '/episodio_04_elevador/modelos/elevador_v2.js';

let MAT = null;

function posicaoCabine(plano, U, t) {
  const v = plano.viagem, P = U.CURVAS.perfil_viagem;
  const s = U.A.amostrar(P.x_m, P.fps, v.tau_em_t0 + t);
  return v.sentido > 0 ? s : P.distancia_m - s;
}

// ---------- palco: identidade no fundo; mesmas luzes em todos os planos (só intensidades e posições mudam) ----------
function palco(U, o) {
  const s = new THREE.Scene();
  s.background = U.corFundo(U.ID.fundo);
  s.fog = new THREE.Fog(s.background.clone(), o.nevoa?.[0] ?? 60, o.nevoa?.[1] ?? 150);
  s.environment = U.ENV; s.environmentIntensity = o.env ?? 0.85;
  const alvo = new THREE.Vector3(...o.alvoLuz);
  const key = new THREE.DirectionalLight(0xfff0dc, o.sol ?? 2.3);
  key.position.copy(alvo).add(new THREE.Vector3(...(o.solDir ?? [6, 7, 4])));
  key.target.position.copy(alvo);
  if (U.P.sombras) {
    key.castShadow = true; key.shadow.mapSize.set(U.P.mapa_sombra || 1024, U.P.mapa_sombra || 1024);
    const c = key.shadow.camera, e = o.sombraTam; c.left = c.bottom = -e; c.right = c.top = e; c.near = 0.5; c.far = o.sombraLonge ?? 40;
    key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 3;
  }
  const rim = new THREE.DirectionalLight(0xa8c2ff, o.contra ?? 0.7);
  rim.position.copy(alvo).add(new THREE.Vector3(-5, 6, -8)); rim.target.position.copy(alvo);
  const hemi = new THREE.HemisphereLight(0xd6e2ff, 0x3a332c, o.ceu ?? 0.45);
  const spot = new THREE.SpotLight(0xffe0b0, 0, 7, 0.32, 0.75, 1.6);
  s.add(key, key.target, rim, rim.target, hemi, spot, spot.target);
  return { s, spot };
}

function montar(plano, U, o) {
  MAT = MAT || materiais(THREE);
  const { s, spot } = palco(U, o);
  const E = criarElevador(THREE, U.CURVAS.geometria, { materiais: MAT, corteX: U.CURVAS.geometria.poco.x[1] });
  s.add(E.grupo);
  E.grupo.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  for (const l of E.luzesCabine) l.intensity = o.luzCabine ?? 0.7;
  return { s, E, spot };
}

// ---------- câmera por chaves: tempo com entrada/saída suaves, posições em Catmull-Rom; alvo pode seguir uma âncora ----------
const vec = (v, E) => Array.isArray(v) ? new THREE.Vector3(...v) : E.ancoras[v.ancora]().add(new THREE.Vector3(...(v.d || [0, 0, 0])));
function cameraChaves(plano, U, lt, E) {
  const c = plano.camera, dur = plano.quadros / U.FPS - (c.segurar_s ?? 0);
  // curva de tempo: 'suave' (smoothstep, pico de velocidade 1,5× a média) é o padrão da v2; o easeInOut cúbico do motor
  // tem pico de 3× a média e fazia o fundo do P2 andar > 3 % da largura por quadro (estroboscopia medida).
  const curvas = { linear: x => x, cubica: U.A.easeInOut, suave: x => x * x * (3 - 2 * x) };
  const u = (curvas[c.curva || 'suave'])(Math.min(1, Math.max(0, lt / dur)));
  const ch = c.chaves, n = ch.length - 1;
  let i = Math.min(n - 1, Math.floor(u * n)); const s = u * n - i;
  const P = ch.map(k => vec(k.pos, E)), A = ch.map(k => vec(k.alvo, E));
  const cr = (L) => { const p0 = L[Math.max(0, i - 1)], p1 = L[i], p2 = L[i + 1], p3 = L[Math.min(n, i + 2)];
    const s2 = s * s, s3 = s2 * s;
    return new THREE.Vector3().addScaledVector(p0, -0.5 * s3 + s2 - 0.5 * s).addScaledVector(p1, 1.5 * s3 - 2.5 * s2 + 1).addScaledVector(p2, -1.5 * s3 + 2 * s2 + 0.5 * s).addScaledVector(p3, 0.5 * s3 - 0.5 * s2); };
  const fov = U.A.lerp(ch[i].fov ?? c.fov, ch[i + 1].fov ?? c.fov, s);
  const cam = new THREE.PerspectiveCamera(fov, U.W / U.H, c.perto ?? 0.05, c.longe ?? 400);
  const p = cr(P), a = cr(A);
  U.A.posicionar(cam, [p.x, p.y, p.z], [a.x, a.y, a.z]);
  return cam;
}

// afastamento logarítmico (P5): variação de imagem uniforme por quadro; enquadramento final mantido
function cameraLog(plano, U, lt) {
  const c = plano.camera, dur = plano.quadros / U.FPS - (c.segurar_s ?? 0);
  const cam = new THREE.PerspectiveCamera(c.fov, U.W / U.H, c.perto ?? 0.05, c.longe ?? 400);
  const u = Math.min(1, lt / dur), kl = U.A.smooth(u) * 0.35 + u * 0.65;
  const alvo = c.alvo_de.map((x, j) => U.A.lerp(x, c.alvo_para[j], kl));
  const o0 = new THREE.Vector3(...c.de).sub(new THREE.Vector3(...c.alvo_de)), o1 = new THREE.Vector3(...c.para).sub(new THREE.Vector3(...c.alvo_para));
  const d = o0.length() * Math.pow(o1.length() / o0.length(), kl);
  const dir = o0.clone().normalize().lerp(o1.clone().normalize(), kl).normalize();
  U.A.posicionar(cam, [alvo[0] + dir.x * d, alvo[1] + dir.y * d, alvo[2] + dir.z * d], alvo);
  return cam;
}

// ---------- setas ↑/↓ presas ao lado dos objetos (sobreposição 2D, com caixa registrada para os validadores) ----------
function seta(g, x, y, dir, cor, tam, alfa) {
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
function overlaySetas(plano, U, E) {
  const cfg = plano.setas; if (!cfg) return null;
  return (g, lt, t, { telaDe, caixas }) => {
    const W = g.canvas.width, H = g.canvas.height, AS = U.AS;
    for (const s of cfg.itens) {
      const a = U.A.range(lt, cfg.de_s, cfg.de_s + 0.35) * (1 - U.A.range(lt, cfg.ate_s ?? 99, (cfg.ate_s ?? 99) + 0.3));
      if (a <= 0) continue;
      const v = E.ancoras[s.ancora]().add(new THREE.Vector3(...(s.d || [0, 0, 0])));
      let [x, y] = telaDe(v); const tam = (cfg.tam ?? 0.085) * W;
      x = Math.min(AS.x[1] * W - tam * 0.5, Math.max(AS.x[0] * W + tam * 0.5, x));
      y = Math.min(AS.y[1] * H - tam * 0.6, Math.max(AS.y[0] * H + tam * 0.6, y));
      if (y + tam / 2 > U.ZL[0] * H && y - tam / 2 < U.ZL[1] * H) y = U.ZL[0] * H - tam / 2 - 2;   // fora da faixa de legenda
      seta(g, x, y, s.dir, s.cor === 'destaque' ? U.ID.destaque : U.ID.papel, tam, a);
      caixas.push({ plano: plano.id, texto: s.dir > 0 ? '↑' : '↓', x0: x - tam * 0.42, x1: x + tam * 0.42, y0: y - tam / 2, y1: y + tam / 2, alfa: a });
    }
  };
}

function fabrica(o, camFn = cameraChaves, extra = null) {
  return (plano, U) => {
    const { s, E, spot } = montar(plano, U, o);
    const cena = {
      scene: s, camera: camFn(plano, U, 0, E), ancoras: E.ancoras, elevador: E,
      overlay: overlaySetas(plano, U, E),
      update(lt, t) {
        const dt = 1 / (2 * U.FPS), v = (posicaoCabine(plano, U, t + dt) - posicaoCabine(plano, U, t - dt)) / (2 * dt);   // do perfil físico
        E.definir({ x: posicaoCabine(plano, U, t), v, portas: 0, freio: 1 });
        E.destacarContrapeso(plano.revelacao_t !== undefined ? U.A.smooth((t - plano.revelacao_t) / 0.4) : (o.destaque ?? 1));
        // v2c: pulso de brilho na palavra (sobe em 0,15 s, some em ~0,8 s): reforça a revelação sem piscar
        { const u = plano.revelacao_t !== undefined ? t - plano.revelacao_t : -1;   // só depois da palavra (antes, a armação cinza ficava rosada)
          E.pulsoContrapeso(u <= 0.1 ? 0 : U.A.smooth((u - 0.1) / 0.25) * Math.exp(-Math.max(0, u - 0.35) / 0.35)); }
        cena.camera = camFn(plano, U, lt, E);
        if (extra) extra(cena, E, spot, lt, t, plano, U);
        return { exposicao: o.exposicao ?? 1.0 };
      },
    };
    return cena;
  };
}

// P1 — casa de máquinas: a polia motriz gira, os cabos correm; o olhar desce pelos cabos do lado do contrapeso
export const maquina = fabrica({ alvoLuz: [-0.2, 31.8, -0.1], solDir: [5, 6, 6], sombraTam: 3.2, sombraLonge: 25, sol: 2.4, env: 0.9, contra: 0.8, destaque: 0, luzCabine: 0 },
  cameraChaves, (cena, E, spot) => { spot.intensity = 5; spot.distance = 4; spot.angle = 0.5; spot.position.set(0.9, 33.6, 0.9); spot.target.position.set(-0.1, 31.8, -0.1); });

// P2 — a câmera desce acompanhando o contrapeso; revelação (cor + luz + rótulo) na palavra "contrapeso"
export const descida_ao_contrapeso = fabrica({ alvoLuz: [0, 19, -0.6], solDir: [7, 9, 3], sombraTam: 6, sombraLonge: 40, sol: 2.0, env: 0.8, contra: 0.9 }, cameraChaves,
  (cena, E, spot, lt, t, plano, U) => {
    const k = U.A.smooth((t - plano.revelacao_t) / 0.4), c = E.ancoras['contrapeso.centro']();
    spot.intensity = 9 * k; spot.distance = 5; spot.angle = 0.42; spot.position.set(1.9, c.y + 1.6, 0.5); spot.target.position.copy(c);
  });

// P3 — corte lateral 3/4: a cabine sobe, o contrapeso desce, os dois se cruzam (setas presas aos objetos)
export const corte_lateral = fabrica({ alvoLuz: [0, 15, -0.3], solDir: [6, 6, 5], sombraTam: 5, sombraLonge: 40, sol: 2.2, env: 0.85, contra: 0.8 });

// P4 — outra viagem, descendo: vista alta por trás do contrapeso
export const tres_quartos = fabrica({ alvoLuz: [0, 14.5, -0.5], solDir: [6, 8, -2], sombraTam: 5, sombraLonge: 40, sol: 2.2, env: 0.85, contra: 0.9 });

// P5 — afastamento até o prédio inteiro em corte
export const predio_inteiro = fabrica({ alvoLuz: [-2, 15, 0], solDir: [30, 45, 30], sombraTam: 24, sombraLonge: 120, sol: 2.5, env: 0.8, contra: 0.6 }, cameraLog);
