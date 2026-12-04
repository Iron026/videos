// Texturas LIMPAS da direção de arte da produção (v9). Estilo: animação didática estilizada — superfícies lisas com
// poucas divisões bem desenhadas (painéis, ladrilhos, tábuas), variação de tom pequena e grande, sem ruído fino, sem
// manchas, sem relevo. Lê bem num celular e não "suja" a imagem. Determinísticas (semente fixa).
// 1 repetição = 1,6 m (mesma escala de UV de base.js: uvMundo, tile 1,6).
import { rng } from './texturas.js';

function canvas(t) { const c = document.createElement('canvas'); c.width = c.height = t; return c; }
function tex(THREE, c) {
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; return t;
}
const rgb = (c, k = 1) => `rgb(${Math.round(Math.min(255, c[0] * k))},${Math.round(Math.min(255, c[1] * k))},${Math.round(Math.min(255, c[2] * k))})`;

// Painéis retangulares (nx × ny por repetição), cada um com tom levemente diferente e um degradê vertical suave; juntas
// finas um pouco mais escuras. desloc: fiadas desencontradas (meio painel), como placas de revestimento.
export function paineis(THREE, base, { nx = 2, ny = 2, junta = 0.84, larg = 2, variacao = 0.035, degrade = 0.03, desloc = false, semente = 1, t = 512 } = {}) {
  const r = rng(semente), c = canvas(t), g = c.getContext('2d'), pw = t / nx, ph = t / ny;
  for (let j = 0; j < ny; j++) for (let i = -1; i < nx + 1; i++) {
    const x = i * pw + (desloc && j % 2 ? pw / 2 : 0), y = j * ph, k = 1 + (r() - 0.5) * 2 * variacao;
    const gr = g.createLinearGradient(0, y, 0, y + ph);
    gr.addColorStop(0, rgb(base, k * (1 + degrade))); gr.addColorStop(1, rgb(base, k * (1 - degrade)));
    g.fillStyle = gr; g.fillRect(x, y, pw, ph);
    g.fillStyle = rgb(base, junta); g.fillRect(x, y, larg, ph); g.fillRect(x, y, pw, larg);
  }
  return tex(THREE, c);
}

// Tábuas (piso de madeira / porta): fiadas horizontais com emendas desencontradas, tom por tábua e dois veios largos e
// suaves — nada de grão fino.
export function tabuas(THREE, base, { n = 8, semente = 3, t = 512, variacao = 0.07 } = {}) {
  const r = rng(semente), c = canvas(t), g = c.getContext('2d'), h = t / n;
  for (let j = 0; j < n; j++) {
    const x0 = r() * t; let x = x0;
    while (x < x0 + t - 1) {
      const L = Math.min(t * (0.45 + 0.4 * r()), x0 + t - x), k = 1 + (r() - 0.5) * 2 * variacao, vs = [r(), r()];
      for (const dx of [0, -t]) {          // desenha também deslocada de −t: a fiada fecha sem emenda na repetição
        const xx = x + dx;
        g.fillStyle = rgb(base, k); g.fillRect(xx, j * h, L, h);
        g.strokeStyle = rgb(base, k * 0.94); g.lineWidth = 3;
        for (let v = 0; v < 2; v++) { const yy = j * h + h * (0.3 + 0.4 * v) + (vs[v] - 0.5) * h * 0.15; g.beginPath(); g.moveTo(xx + 6, yy); g.bezierCurveTo(xx + L * 0.3, yy - 3, xx + L * 0.7, yy + 3, xx + L - 6, yy); g.stroke(); }
        g.fillStyle = rgb(base, 0.8); g.fillRect(xx, j * h, 2, h);
      }
      x += L;
    }
    g.fillStyle = rgb(base, 0.8); g.fillRect(0, j * h, t, 2);
  }
  return tex(THREE, c);
}

// Ladrilhos (porcelanato / calçada): grade nx × nx com rejunte fino claro, tom quase uniforme
export function ladrilhos(THREE, base, { n = 3, rejunte = [0, 0, 0], semente = 5, t = 512, variacao = 0.02 } = {}) {
  const r = rng(semente), c = canvas(t), g = c.getContext('2d'), p = t / n;
  g.fillStyle = rgb(rejunte); g.fillRect(0, 0, t, t);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const k = 1 + (r() - 0.5) * 2 * variacao, gr = g.createLinearGradient(i * p, j * p, i * p + p, j * p + p);
    gr.addColorStop(0, rgb(base, k * 1.015)); gr.addColorStop(1, rgb(base, k * 0.985));
    g.fillStyle = gr; g.fillRect(i * p + 1.5, j * p + 1.5, p - 3, p - 3);
  }
  return tex(THREE, c);
}
