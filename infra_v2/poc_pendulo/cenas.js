// Cenas da prova de conceito (específicas deste projeto). Tudo o que é genérico está em /motor/src.
// Cada fábrica recebe (plano do storyboard resolvido, utilidades U) e devolve {scene, camera, update(lt,t), ancoras, overlay?}.
// A física vem de U.CURVAS (ciencia/curvas.json): o ângulo de cada pêndulo é LIDO da simulação, nunca inventado.
import * as THREE from 'three';
import { criarPendulo, criarSuporte, materiais } from '/motor/src/objetos/pendulo.js';

const deg = Math.PI / 180;

function cameraDe(plano, U, lt) {
  const c = plano.camera, cam = U.A.camera(c.fov || 30, U.W / U.H);
  const dur = plano.quadros / U.FPS;
  if (c.tipo === 'orbita') {
    const g = U.A.lerp(c.graus[0], c.graus[1], U.A.easeInOut(lt / dur)) * deg;
    U.A.posicionar(cam, [c.alvo[0] + Math.sin(g) * c.raio, c.alvo[1] + c.altura, c.alvo[2] + Math.cos(g) * c.raio], c.alvo);
  } else {
    const k = c.para ? U.A.easeInOut(lt / dur) : 0;
    U.A.posicionar(cam, c.para ? c.de.map((x, j) => U.A.lerp(x, c.para[j], k)) : c.de, c.alvo);
  }
  return cam;
}

function curva(U, nome) { return U.CURVAS.curvas[nome].theta_rad; }

// ---------- P1: dois pêndulos iguais, amplitudes 15° e 4° (simulação desde t = 0) ----------
export function dois_pendulos(plano, U, extra = {}) {
  const s = U.palco({ solAlvo: [0, 0.4, 0] });
  const M = materiais(U.ID), xa = -0.26, xb = 0.24;
  const sup = criarSuporte(0.7, [xa - 0.015, xb - 0.015], M); sup.position.set(0.015, 1.0, 0); s.add(sup);
  const a = criarPendulo({ L: U.CURVAS.curvas.grande.L_m, nome: 'grande', mats: M });
  const b = criarPendulo({ L: U.CURVAS.curvas.pequeno.L_m, nome: 'pequeno', mats: M });
  a.raiz.position.set(xa, 1.0, 0); b.raiz.position.set(xb, 1.0, 0); s.add(a.raiz, b.raiz);
  const cg = curva(U, 'grande'), cp = curva(U, 'pequeno');
  const cena = {
    scene: s, camera: cameraDe(plano, U, 0),
    ancoras: { 'grande.peso': a.ancoras.peso, 'pequeno.peso': b.ancoras.peso },
    update(lt, t) {
      cena.camera = cameraDe(plano, U, lt); cena.camera.aspect = U.W / U.H; cena.camera.updateProjectionMatrix();
      a.setTheta(U.A.amostrar(cg, U.FPS, t)); b.setTheta(U.A.amostrar(cp, U.FPS, t));   // tempo GLOBAL: P2 continua a mesma simulação
    },
  };
  return cena;
}

// ---------- P2: os mesmos pêndulos (em cima) + gráfico θ(t) desenhado a partir da mesma curva ----------
export function grafico_isocronismo(plano, U) {
  const base = dois_pendulos(plano, U);
  const cg = curva(U, 'grande'), cp = curva(U, 'pequeno'), G = plano.grafico;
  const Tg = U.CURVAS.curvas.grande.periodo_s;
  base.overlay = (g, lt, t, util) => {
    const W = U.W, H = U.H, e = U.P.escala;
    const x0 = W * 0.12, x1 = W * 0.88, yc = H * 0.555, ah = H * 0.075;            // eixo central e meia-altura
    const ap = U.A.range(lt, 0, 0.5);
    g.save(); g.globalAlpha *= ap;
    // painel
    g.fillStyle = 'rgba(14,20,52,0.72)'; g.beginPath(); g.roundRect(x0 - 40 * e, yc - ah - 90 * e, x1 - x0 + 80 * e, 2 * ah + 190 * e, 28 * e); g.fill();
    g.strokeStyle = 'rgba(246,244,236,0.35)'; g.lineWidth = 2 * e;
    g.beginPath(); g.moveTo(x0, yc); g.lineTo(x1, yc); g.stroke();
    g.font = util.fonte(600, 30); g.fillStyle = 'rgba(246,244,236,0.8)'; g.textAlign = 'left';
    g.fillText(G.eixo_y, x0, yc - ah - 40 * e); g.textAlign = 'right'; g.fillText(G.eixo_x, x1, yc + ah + 70 * e);
    // marcas de período (a cada T do pêndulo grande, a partir de t = 0)
    const sx = (x1 - x0) / G.janela_s, sy = ah / (15 * deg);
    for (let k = 1; k * Tg <= G.janela_s; k++) {
      const xx = x0 + k * Tg * sx; g.beginPath(); g.moveTo(xx, yc - 8 * e); g.lineTo(xx, yc + 8 * e); g.stroke();
      g.textAlign = 'center'; g.fillText(`${(k * Tg).toFixed(0)} s`, xx, yc + ah + 30 * e);
    }
    // curvas até o instante atual (mesma simulação que move os pêndulos)
    const desenhar = (c, cor, larg) => {
      g.strokeStyle = cor; g.lineWidth = larg * e; g.lineJoin = 'round'; g.beginPath();
      const n = Math.min(Math.floor(t * U.FPS), Math.floor(G.janela_s * U.FPS));
      for (let i = 0; i <= n; i++) { const xx = x0 + (i / U.FPS) * sx, yy = yc - c[i] * sy; i ? g.lineTo(xx, yy) : g.moveTo(xx, yy); }
      g.stroke();
    };
    desenhar(cg, U.ID.destaque, 6); desenhar(cp, U.ID.papel, 6);
    g.font = util.fonte(800, 34); g.textAlign = 'left';
    g.fillStyle = U.ID.destaque; g.fillText('15°', x0 + 12 * e, yc - ah - 2 * e);
    g.fillStyle = U.ID.papel; g.fillText('4°', x0 + 110 * e, yc - ah - 2 * e);
    util.caixas.push({ plano: plano.id, texto: 'grafico', x0: x0 - 40 * e, x1: x1 + 40 * e, y0: yc - ah - 90 * e, y1: yc + ah + 100 * e, alfa: ap });
    g.restore();
  };
  return base;
}

// ---------- P3: L e L/4, mesma amplitude (10°), soltos no início do plano ----------
export function comprimentos(plano, U) {
  const s = U.palco();
  const M = materiais(U.ID), x = 0.2;
  const sup = criarSuporte(0.7, [-x, x], M); sup.position.y = 1.0; s.add(sup);
  const a = criarPendulo({ L: U.CURVAS.curvas.longo10.L_m, nome: 'longo', mats: M });
  const b = criarPendulo({ L: U.CURVAS.curvas.curto10.L_m, nome: 'curto', mats: M, raioPeso: 0.045 });
  a.raiz.position.set(-x, 1.0, 0); b.raiz.position.set(x, 1.0, 0); s.add(a.raiz, b.raiz);
  const cl = curva(U, 'longo10'), cc = curva(U, 'curto10');
  const cena = {
    scene: s, camera: cameraDe(plano, U, 0),
    ancoras: { 'longo.meio': a.ancoras.meio, 'curto.meio': b.ancoras.meio, 'longo.peso': a.ancoras.peso, 'curto.peso': b.ancoras.peso },
    update(lt) {
      cena.camera = cameraDe(plano, U, lt); cena.camera.aspect = U.W / U.H; cena.camera.updateProjectionMatrix();
      a.setTheta(U.A.amostrar(cl, U.FPS, lt)); b.setTheta(U.A.amostrar(cc, U.FPS, lt));   // tempo LOCAL: soltos no corte
    },
  };
  return cena;
}

// ---------- P4: vista explodida do conjunto do peso (pêndulo parado) ----------
function closeUp(plano, U) {
  const s = U.palco({ solDir: [-0.6, 0.9, 1.2], solAlvo: [0, 0, 0], sombraTam: 0.3, env: 0.75 });
  const M = materiais(U.ID);
  const L = U.CURVAS.curvas.pequeno.L_m;
  const p = criarPendulo({ L, nome: 'conjunto', mats: M });
  p.raiz.position.set(0, L, 0); s.add(p.raiz);       // centro do peso na origem do mundo
  return { s, p };
}

export function vista_explodida(plano, U) {
  const { s, p } = closeUp(plano, U), dur = plano.quadros / U.FPS;
  const cena = {
    scene: s, camera: cameraDe(plano, U, 0),
    ancoras: { haste: () => p.braco.localToWorld(new THREE.Vector3(0.006, -p.L - 0.072, 0)), peso: p.ancoras.peso, porca: p.ancoras.porca },
    update(lt) {
      cena.camera = cameraDe(plano, U, lt); cena.camera.aspect = U.W / U.H; cena.camera.updateProjectionMatrix();
      const e = U.A.kf(lt, [[0.15, 0], [0.85, 1], [dur - 0.75, 1], [dur - 0.1, 0]], U.A.easeInOut);
      p.setExplodir(e); cena._e = e;
    },
    overlay(g, lt, t, util) {      // eixo de montagem tracejado (linguagem de vista explodida)
      if (!(cena._e > 0.02)) return;
      const a = util.telaDe(p.braco.localToWorld(new THREE.Vector3(0, -p.L - 0.06, 0)));
      const b = util.telaDe(p.braco.localToWorld(new THREE.Vector3(0, -p.L - 0.06 - 0.09 * cena._e, 0)));
      g.save(); g.globalAlpha *= Math.min(1, cena._e * 1.5); g.setLineDash([10 * U.P.escala, 8 * U.P.escala]);
      g.strokeStyle = 'rgba(246,244,236,0.7)'; g.lineWidth = 2.5 * U.P.escala;
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.restore();
    },
  };
  return cena;
}

// ---------- P5: regulagem — 1 volta da porca; subida de 0,5 mm mostrada ampliada 20× ----------
export function regulagem(plano, U) {
  const { s, p } = closeUp(plano, U);
  const REG = U.CURVAS.regulagem, AMPL = 20, passo = REG.passo_mm / 1000;
  const voltas = lt => U.A.kf(lt, [[0.25, 0], [2.0, 1]], U.A.easeInOut);
  const cena = {
    scene: s, camera: cameraDe(plano, U, 0), ancoras: {},
    update(lt) { p.setPorca(voltas(lt), passo, AMPL); cena._v = voltas(lt); },
    overlay(g, lt, t, util) {
      const e = U.P.escala;
      // régua: posição do peso antes × agora (mesmo ponto do modelo)
      const y0 = util.telaDe(new THREE.Vector3(0.075, 0, 0)), y1 = util.telaDe(p.ancoras.peso().add(new THREE.Vector3(0.075, 0, 0)));
      g.save(); g.strokeStyle = 'rgba(246,244,236,0.8)'; g.lineWidth = 3 * e;
      g.beginPath(); g.moveTo(y0[0] - 18 * e, y0[1]); g.lineTo(y0[0] + 18 * e, y0[1]); g.stroke();
      g.strokeStyle = U.ID.destaque; g.beginPath(); g.moveTo(y1[0] - 18 * e, y1[1]); g.lineTo(y1[0] + 18 * e, y1[1]); g.stroke();
      if (cena._v > 0.05) {
        g.font = util.fonte(800, 44); g.fillStyle = U.ID.destaque; g.textAlign = 'left'; g.textBaseline = 'middle';
        const mm = (cena._v * REG.passo_mm).toFixed(2).replace('.', ',');
        const wmm = g.measureText(`+${mm} mm`).width;
        const xm = Math.min(y1[0] + 30 * e, U.AS.x[1] * U.W - wmm);   // nunca sai da área segura
        g.fillText(`+${mm} mm`, xm, (y0[1] + y1[1]) / 2);
        util.caixas.push({ plano: plano.id, texto: '+mm', x0: xm, x1: xm + wmm, y0: (y0[1] + y1[1]) / 2 - 25 * e, y1: (y0[1] + y1[1]) / 2 + 25 * e, alfa: 1 });
      }
      // resultado do modelo, quando a narração chega em "adianta"
      const a = U.A.range(lt, 2.75, 3.15);
      if (a > 0) {
        g.globalAlpha *= a; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
        g.font = util.fonte(800, 96);
        const txt = `+${REG.adianta_s_por_dia.toFixed(1).replace('.', ',')} s/dia`;
        U.pilula(g, txt, U.W / 2, U.H * 0.215, 96); g.fillStyle = U.ID.destaque;
        g.fillText(txt, U.W / 2, U.H * 0.215);
        g.font = util.fonte(600, 34); g.fillStyle = 'rgba(246,244,236,0.9)';
        const sub = `1 volta · rosca de ${String(REG.passo_mm).replace('.', ',')} mm (valor ilustrativo)`;
        U.pilula(g, sub, U.W / 2, U.H * 0.215 + 56 * e, 34); g.fillStyle = 'rgba(246,244,236,0.9)';
        g.fillText(`1 volta · rosca de ${String(REG.passo_mm).replace('.', ',')} mm (valor ilustrativo)`, U.W / 2, U.H * 0.215 + 56 * e);
        util.caixas.push({ plano: plano.id, texto: txt, x0: U.W * 0.15, x1: U.W * 0.85, y0: U.H * 0.215 - 96 * e, y1: U.H * 0.215 + 70 * e, alfa: a });
      }
      g.restore();
    },
  };
  return cena;
}
