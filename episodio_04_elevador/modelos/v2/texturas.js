// Texturas procedurais determinísticas do modelo v2 (semente fixa: o mesmo quadro sai idêntico em qualquer processo).
// Cada textura de superfície tem mapa de cor e, quando o relevo importa, mapa de normais gerado do mesmo campo de altura.

export function rng(semente) {
  let a = semente >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ruído de valor suave (grade n×n, periódico: a textura repete sem emenda)
function grade(r, n) { const v = new Float32Array(n * n); for (let i = 0; i < n * n; i++) v[i] = r(); return v; }
function ruido(v, n, x, y) {
  const fx = x * n, fy = y * n, i = Math.floor(fx), j = Math.floor(fy), u = fx - i, w = fy - j, s = t => t * t * (3 - 2 * t);
  const g = (a, b) => v[((b % n + n) % n) * n + ((a % n + n) % n)];
  const a = g(i, j), b = g(i + 1, j), c = g(i, j + 1), d = g(i + 1, j + 1);
  return a + (b - a) * s(u) + (c + (d - c) * s(u) - (a + (b - a) * s(u))) * s(w);
}

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function tex(THREE, c, srgb = true, aniso = 8) {
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
}
// mapa de normais (espaço tangente) a partir de um campo de altura [0..1]
function normalDe(THREE, alt, w, h, forca) {
  const c = canvas(w, h), g = c.getContext('2d'), img = g.createImageData(w, h);
  const H = (x, y) => alt[((y + h) % h) * w + ((x + w) % w)];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (H(x + 1, y) - H(x - 1, y)) * forca, dy = (H(x, y + 1) - H(x, y - 1)) * forca;
    const l = Math.hypot(dx, dy, 1), o = (y * w + x) * 4;
    img.data[o] = (-dx / l * 0.5 + 0.5) * 255; img.data[o + 1] = (dy / l * 0.5 + 0.5) * 255; img.data[o + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[o + 3] = 255;
  }
  g.putImageData(img, 0, 0); return tex(THREE, c, false);
}
function colorir(THREE, alt, w, h, f) {
  const c = canvas(w, h), g = c.getContext('2d'), img = g.createImageData(w, h);
  for (let k = 0; k < w * h; k++) { const [r, gg, b] = f(alt[k], k % w, Math.floor(k / w)); img.data[k * 4] = r; img.data[k * 4 + 1] = gg; img.data[k * 4 + 2] = b; img.data[k * 4 + 3] = 255; }
  g.putImageData(img, 0, 0); return tex(THREE, c);
}

// Concreto aparente moldado in loco: 1 repetição = 1,6 m. Juntas de fôrma (painel 1,6 × 0,8 m), furos de tirante,
// manchas de cura e poros. Base de cor e intensidade de relevo ajustáveis.
export function concreto(THREE, semente, base = [150, 147, 141], { juntas = true, tam = 512 } = {}) {
  const r = rng(semente), g1 = grade(r, 6), g2 = grade(r, 24), g3 = grade(r, 96), alt = new Float32Array(tam * tam), mancha = new Float32Array(tam * tam);
  for (let y = 0; y < tam; y++) for (let x = 0; x < tam; x++) {
    const u = x / tam, v = y / tam, k = y * tam + x;
    alt[k] = 0.5 + 0.18 * ruido(g2, 24, u, v) + 0.12 * ruido(g3, 96, u, v);
    mancha[k] = ruido(g1, 6, u, v);
  }
  if (juntas) {
    for (let x = 0; x < tam; x++) for (const yj of [0, tam / 2]) for (let d = -1; d <= 1; d++) alt[((yj + d + tam) % tam) * tam + x] -= 0.35 * (1 - Math.abs(d) * 0.5);
    for (let y = 0; y < tam; y++) for (let d = -1; d <= 1; d++) alt[y * tam + ((d + tam) % tam)] -= 0.35 * (1 - Math.abs(d) * 0.5);
    for (const [cx, cy] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) {      // furos de tirante com cone
      for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) { const d = Math.hypot(x, y); if (d < 9) alt[((cy * tam + y) | 0) * tam + ((cx * tam + x) | 0)] -= 0.5 * (1 - d / 9); }
    }
  }
  for (let i = 0; i < tam / 3; i++) { const x = (r() * tam) | 0, y = (r() * tam) | 0, rr = 0.6 + r() * 1.1; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (Math.hypot(a, b) < rr) alt[((y + b + tam) % tam) * tam + ((x + a + tam) % tam)] -= 0.16; }   // poros pequenos e esparsos
  const map = colorir(THREE, alt, tam, tam, (h, x, y) => {
    const m = mancha[y * tam + x], k = 0.78 + 0.32 * h + 0.10 * (m - 0.5);
    return [Math.min(255, base[0] * k), Math.min(255, base[1] * k), Math.min(255, base[2] * k)];
  });
  return { map, normalMap: normalDe(THREE, alt, tam, tam, 3.0) };
}

// Aço inox escovado (riscos ao longo de u) + normal fina
export function escovado(THREE, semente, base = 196) {
  const w = 512, h = 128, r = rng(semente), alt = new Float32Array(w * h).fill(0.5);
  for (let i = 0; i < 2600; i++) { const y = (r() * h) | 0, l = 30 + r() * 260, x0 = r() * w, a = (r() - 0.5) * 0.5; for (let x = 0; x < l; x++) alt[y * w + ((x0 + x) | 0) % w] += a; }
  const map = colorir(THREE, alt, w, h, hh => { const v = Math.max(0, Math.min(255, base + (hh - 0.5) * 38)); return [v, v + 2, v + 4]; });
  return { map, normalMap: normalDe(THREE, alt, w, h, 0.45) };
}

// Pintura industrial: casca de laranja leve (normal) — cor dada pelo material
export function pintura(THREE, semente) {
  const t = 256, r = rng(semente), g = grade(r, 48), alt = new Float32Array(t * t);
  for (let y = 0; y < t; y++) for (let x = 0; x < t; x++) alt[y * t + x] = ruido(g, 48, x / t, y / t);
  return { normalMap: normalDe(THREE, alt, t, t, 1.2) };
}

// Ferro fundido (chapas do contrapeso): granulado + manchas
export function ferroFundido(THREE, semente) {
  const t = 256, r = rng(semente), g1 = grade(r, 8), g2 = grade(r, 64), alt = new Float32Array(t * t);
  for (let y = 0; y < t; y++) for (let x = 0; x < t; x++) alt[y * t + x] = 0.6 * ruido(g2, 64, x / t, y / t) + 0.4 * r();
  const map = colorir(THREE, alt, t, t, (h, x, y) => { const k = 0.82 + 0.25 * ruido(g1, 8, x / t, y / t) + 0.08 * h; return [112 * k, 114 * k, 118 * k]; });
  return { map, normalMap: normalDe(THREE, alt, t, t, 1.6) };
}

// Cabo de aço 6×19: pernas helicoidais (listras diagonais) com relevo — período = passo de cocha.
// borrao (px de 64 = 1 passo de cocha) e eixo ('u' ou 'v' = direção do comprimento do cabo na UV): borrão de movimento do
// obturador de 180° (cabo correndo a v m/s anda v/60 m durante a exposição). Sem ele, a 1 m/s as pernas andam ~3 períodos
// por quadro e o padrão "para" ou treme (efeito roda de carroça), medido no fim do P1.
export function cabo(THREE, borrao = 0, eixo = 'v') {
  const w = 64, h = 64; let alt = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const s = ((x + y * 0.55) / (w / 6)) % 1;                     // 6 pernas por volta
    const fio = 0.5 + 0.5 * Math.cos((x * 3 - y * 2.2) / w * Math.PI * 2 * 6) * 0.15;
    alt[y * w + x] = Math.sin(s * Math.PI) * 0.85 + fio * 0.15;
  }
  if (borrao > 0) {                                                 // média móvel circular (a textura repete) ao longo do eixo
    const n = Math.max(1, Math.round(borrao)), b = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let soma = 0;
      for (let k = 0; k < n; k++) soma += eixo === 'u' ? alt[y * w + (x + k) % w] : alt[((y + k) % h) * w + x];
      b[y * w + x] = soma / n;
    }
    alt = b;
  }
  const map = colorir(THREE, alt, w, h, hh => { const v = 105 + hh * 110; return [v, v + 2, v + 4]; });
  const t = { map, normalMap: normalDe(THREE, alt, w, h, 4.0) };
  t.map.anisotropy = t.normalMap.anisotropy = 8; return t;
}

// Porcelanato (placas de 0,60 m; 1 repetição = 1,2 m → 2 × 2 placas), rejunte fino
export function porcelanato(THREE, semente, base = [196, 190, 180]) {
  const t = 512, r = rng(semente), g1 = grade(r, 12), alt = new Float32Array(t * t).fill(0.5);
  const placa = new Float32Array(4).map(() => r());
  for (let y = 0; y < t; y++) for (let x = 0; x < t; x++) {
    const jx = Math.min(x % (t / 2), t / 2 - x % (t / 2)), jy = Math.min(y % (t / 2), t / 2 - y % (t / 2));
    if (jx < 1.5 || jy < 1.5) alt[y * t + x] = 0.1;
  }
  const map = colorir(THREE, alt, t, t, (h, x, y) => {
    if (h < 0.2) return [150, 146, 140];
    const p = placa[(x < t / 2 ? 0 : 1) + (y < t / 2 ? 0 : 2)], k = 0.95 + 0.06 * p + 0.05 * ruido(g1, 12, x / t, y / t);
    return [base[0] * k, base[1] * k, base[2] * k];
  });
  return { map, normalMap: normalDe(THREE, alt, t, t, 1.5) };
}

// Madeira (piso e portas): veios ao longo de u
export function madeira(THREE, semente, base = [150, 108, 72], tabuas = true) {
  const w = 512, h = 512, r = rng(semente), g1 = grade(r, 6), alt = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = x / w, v = y / h, tb = Math.floor(v * 8), off = (tb * 0.37) % 1;
    const veio = Math.sin((v * 8 % 1) * 40 + ruido(g1, 6, (u + off) % 1, v) * 12) * 0.5 + 0.5;
    alt[y * w + x] = 0.5 + 0.12 * veio - (tabuas && (v * 8 % 1) < 0.012 ? 0.4 : 0);
  }
  const tom = Array.from({ length: 8 }, () => 0.9 + 0.2 * r());
  const map = colorir(THREE, alt, w, h, (hh, x, y) => { const k = tom[Math.floor(y / h * 8)] * (0.78 + 0.45 * hh); return [base[0] * k, base[1] * k, base[2] * k]; });
  return { map, normalMap: normalDe(THREE, alt, w, h, 1.0) };
}

// Placa de sinalização com número do andar (texto em canvas)
export function placaAndar(THREE, texto) {
  const c = canvas(256, 256), g = c.getContext('2d');
  g.fillStyle = '#2b2f36'; g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#f2efe6'; g.font = '700 150px Montserrat, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(texto, 128, 138);
  return tex(THREE, c);
}

// Faixa zebrada amarelo/preto (sinalização de segurança da armação do contrapeso)
export function zebrado(THREE) {
  const c = canvas(128, 128), g = c.getContext('2d');
  g.fillStyle = '#1d1d1f'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#e2b11f';
  for (let k = -2; k < 4; k++) { g.beginPath(); g.moveTo(k * 64, 0); g.lineTo(k * 64 + 32, 0); g.lineTo(k * 64 + 160, 128); g.lineTo(k * 64 + 128, 128); g.fill(); }
  return tex(THREE, c);
}
