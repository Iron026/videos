// Utilidades de animação. Base: kit claude-animation-skills (zach-d-films/engine/src/anim.js, MIT, Artem Novitckii),
// reduzida ao que é genérico e acrescida de amostragem de curvas físicas exportadas pelos modelos (ciencia/*.json).
import * as THREE from 'three';

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
export const easeOut = t => 1 - (1 - clamp(t)) ** 3;
export const easeInOut = t => { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2; };
export const range = (t, a, b) => clamp((t - a) / (b - a));

// keyframes [[t, valor|array], ...]
export function kf(t, keys, ease = smooth) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, v0] = keys[i], [t1, v1] = keys[i + 1];
    if (t <= t1) {
      const k = ease((t - t0) / (t1 - t0));
      return Array.isArray(v0) ? v0.map((x, j) => lerp(x, v1[j], k)) : lerp(v0, v1, k);
    }
  }
  return keys[keys.length - 1][1];
}

// Curva física amostrada a fps (do modelo Python). Interpolação linear entre amostras; fora do intervalo, prende.
// A animação NUNCA inventa valores: só lê a curva.
export function amostrar(curva, fps, t) {
  const x = t * fps, i = Math.floor(x), f = x - i, a = curva.length - 1;
  if (i < 0) return curva[0];
  if (i >= a) return curva[a];
  return curva[i] + (curva[i + 1] - curva[i]) * f;
}

export function camera(fov, aspecto) { return new THREE.PerspectiveCamera(fov, aspecto, 0.005, 100); }
export function posicionar(c, pos, alvo) { c.position.set(...pos); c.up.set(0, 1, 0); c.lookAt(...alvo); }
