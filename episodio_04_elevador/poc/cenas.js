// Cenas da PoC do EP04. Cada fábrica recebe (plano resolvido, U) e devolve {scene, camera, update(lt, t), ancoras}.
// Regra: a posição da cabine vem SEMPRE do perfil físico (U.CURVAS.perfil_viagem); nada de keyframe de posição.
import * as THREE from 'three';
import { criarElevador, materiais } from '/episodio_04_elevador/modelos/elevador.js';

let MAT = null;                           // materiais compartilhados entre planos do mesmo processo (texturas iguais)

// ---------- viagem: x(t) lido do perfil de 27 m ----------
function posicaoCabine(plano, U, t) {
  const v = plano.viagem, P = U.CURVAS.perfil_viagem;
  const tau = v.tau_em_t0 + t;
  const s = U.A.amostrar(P.x_m, P.fps, tau);
  return v.sentido > 0 ? s : P.distancia_m - s;
}

// ---------- palco: fundo da identidade, ambiente, luz principal com sombra ajustável ----------
function palco(U, o) {
  const s = new THREE.Scene();
  s.background = U.corFundo(U.ID.fundo);
  s.fog = new THREE.Fog(s.background.clone(), o.nevoa?.[0] ?? 55, o.nevoa?.[1] ?? 135);   // o chão se dissolve no fundo da marca
  s.environment = U.ENV; s.environmentIntensity = (o.env ?? 0.45) * 0.7;
  const key = new THREE.DirectionalLight(0xfff1e0, o.sol ?? 2.4);
  key.position.set(...o.solPos); key.target.position.set(...o.solAlvo);
  if (U.P.sombras) {
    key.castShadow = true; key.shadow.mapSize.set(U.P.mapa_sombra || 1024, U.P.mapa_sombra || 1024);
    const c = key.shadow.camera, e = o.sombraTam; c.left = c.bottom = -e; c.right = c.top = e;
    c.near = 0.5; c.far = o.sombraLonge ?? 60;
    key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 3;
  }
  s.add(key, key.target);
  s.add(new THREE.HemisphereLight(0xcfdcff, 0x2a2622, o.ceu ?? 0.3));
  if (o.contra) { const r = new THREE.DirectionalLight(0x9fb8ff, o.contra); r.position.set(-6, 40, -10); s.add(r); }
  return s;
}

function montar(plano, U, o) {
  MAT = MAT || materiais(THREE);
  const s = palco(U, o);
  const E = criarElevador(THREE, U.CURVAS.geometria, { materiais: MAT, corteX: U.CURVAS.geometria.poco.x[1] });
  s.add(E.grupo);
  E.grupo.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  return { s, E };
}

function cameraLinear(plano, U, lt) {
  const c = plano.camera, dur = plano.quadros / U.FPS - (c.segurar_s ?? 0), k = U.A.easeInOut(Math.min(1, lt / dur));   // segurar_s: a câmera para e mantém o enquadramento final
  const cam = new THREE.PerspectiveCamera(c.fov, U.W / U.H, c.perto ?? 0.05, c.longe ?? 400);
  let pos, alvo;
  if (c.log) {
    // afastamento logarítmico: a distância ao alvo cresce em proporção constante (variação de imagem uniforme por quadro)
    const u = Math.min(1, lt / dur), kl = U.A.smooth(u) * 0.35 + u * 0.65;
    alvo = c.alvo_de.map((x, j) => U.A.lerp(x, c.alvo_para[j], kl));
    const o0 = new THREE.Vector3(...c.de).sub(new THREE.Vector3(...c.alvo_de)), o1 = new THREE.Vector3(...c.para).sub(new THREE.Vector3(...c.alvo_para));
    const d = o0.length() * Math.pow(o1.length() / o0.length(), kl);
    const dir = o0.clone().normalize().lerp(o1.clone().normalize(), kl).normalize();
    pos = [alvo[0] + dir.x * d, alvo[1] + dir.y * d, alvo[2] + dir.z * d];
  } else {
    pos = c.de.map((x, j) => U.A.lerp(x, c.para[j], k));
    alvo = c.alvo_de.map((x, j) => U.A.lerp(x, c.alvo_para[j], k));
  }
  U.A.posicionar(cam, pos, alvo);
  return cam;
}

function fabrica(o, camFn = cameraLinear, extra = null) {
  return (plano, U) => {
    const { s, E } = montar(plano, U, o);
    const cena = {
      scene: s, camera: camFn(plano, U, 0, E),
      ancoras: E.ancoras,
      update(lt, t) {
        E.definir({ x: posicaoCabine(plano, U, t), portas: 0, freio: 1 });   // em viagem: freio aberto
        cena.camera = camFn(plano, U, lt, E);
        if (extra) extra(cena, E, lt, t, plano, U);
        return {};
      },
      elevador: E,
    };
    return cena;
  };
}

// P1 — casa de máquinas
export const maquina = fabrica({ solPos: [6, 34.5, 5], solAlvo: [0, 31.7, -0.2], sombraTam: 3.5, sol: 2.6, env: 0.5 });

// P2 — a câmera desce com os cabos do contrapeso e chega nele; destaque discreto na palavra
function cameraDescida(plano, U, lt, E) {
  const c = plano.camera;
  const cam = new THREE.PerspectiveCamera(c.fov, U.W / U.H, 0.05, 400);
  const yCp = E.ancoras['contrapeso.centro']().y + c.acima_do_cp;
  const k = U.A.easeInOut(lt / c.chegada_s);
  const y = U.A.lerp(c.y_inicio, yCp, k);
  U.A.posicionar(cam, [c.x, y + 0.35, c.z], [0, y - 0.05, c.alvo_z]);
  return cam;
}
let spot = null;
export const descida_ao_contrapeso = (plano, U) => {
  const f = fabrica({ solPos: [9, 40, 4], solAlvo: [0, 20, -0.5], sombraTam: 16, sombraLonge: 60, sol: 2.2, env: 0.42, contra: 0.5 }, cameraDescida,
    (cena, E, lt, t) => {
      // luz de destaque: entra em 0,4 s a partir do início da palavra "contrapeso" (sem brilho exagerado)
      const k = U.A.smooth((t - plano.revelacao_t) / 0.4);
      spot.intensity = 9 * k;
      const c = E.ancoras['contrapeso.centro']();
      spot.position.set(1.6, c.y + 1.2, 0.4); spot.target.position.copy(c);
    });
  const cena = f(plano, U);
  spot = new THREE.SpotLight(0xffe2b0, 0, 6, 0.30, 0.7, 1.5); cena.scene.add(spot, spot.target);
  return cena;
};

// P3 — corte lateral, cabine e contrapeso se cruzam
export const corte_lateral = fabrica({ solPos: [10, 26, 3], solAlvo: [0, 15, -0.3], sombraTam: 6, sombraLonge: 40, sol: 2.4, env: 0.42, contra: 0.5 });

// P4 — 3/4 pelo corte, viagem de descida
export const tres_quartos = fabrica({ solPos: [7, 24, 6], solAlvo: [0, 14.5, -0.3], sombraTam: 5, sombraLonge: 40, sol: 2.4, env: 0.45, contra: 0.4 });

// P5 — afastamento até o prédio inteiro
export const predio_inteiro = fabrica({ solPos: [30, 60, 30], solAlvo: [-2, 15, 0], sombraTam: 24, sombraLonge: 120, sol: 2.6, env: 0.45, contra: 0.4 });
