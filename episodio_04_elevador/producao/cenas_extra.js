// Extras por plano da cena 'elevador' (energia, torque, CTA): cada um exporta { montar(plano, U, s, E, geo) → { update, overlay } }.
// Desenhos 2D seguem a identidade (papel/destaque/fundo) e registram caixas para os validadores (área segura, legenda).
import * as THREE from 'three';
import { caixa, cilindro } from '/episodio_04_elevador/modelos/v2/base.js';
import { estadoAcionamento } from '/motor/src/acionamento.js';

const V3 = a => new THREE.Vector3(...a);
const sm = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
export const COR_ENERGIA = '#8fd6ff';

// ---------- fluxo de energia: pontos luminosos correndo ao longo de uma polilinha 3D (sentido = do 1º ao último ponto) ----------
function polilinha(pts) {
  const P = pts.map(V3), L = [0];
  for (let k = 1; k < P.length; k++) L.push(L[k - 1] + P[k].distanceTo(P[k - 1]));
  return { P, L, total: L[L.length - 1], em(s) { s = Math.max(0, Math.min(this.total, s)); let k = 1; while (k < L.length - 1 && L[k] < s) k++; const u = (s - L[k - 1]) / Math.max(1e-9, L[k] - L[k - 1]); return P[k - 1].clone().lerp(P[k], u); } };
}
function desenharFluxo(g, telaDe, pl, t, { de = 0, alfa = 1, espaco = 0.35, vel = 1.2, raio = 0.012, cor = COR_ENERGIA, crescer = 1.2 } = {}) {
  const W = g.canvas.width, r = raio * W, u = t - de; if (u <= 0) return;
  const alcance = Math.min(pl.total, u / crescer * pl.total);                 // a "frente" do fluxo avança até cobrir o caminho
  g.save(); g.globalAlpha *= alfa;
  // trilha fina
  g.strokeStyle = 'rgba(143,214,255,0.35)'; g.lineWidth = Math.max(1, r * 0.5); g.beginPath();
  for (let s = 0; s <= alcance; s += pl.total / 120) { const [x, y, z] = telaDe(pl.em(s)); if (z > 1) continue; s === 0 ? g.moveTo(x, y) : g.lineTo(x, y); }
  g.stroke();
  // pontos
  for (let s = ((u * vel) % espaco); s <= alcance; s += espaco) {
    const [x, y, z] = telaDe(pl.em(s)); if (z > 1) continue;
    const gr = g.createRadialGradient(x, y, 0, x, y, r * 2.4); gr.addColorStop(0, 'rgba(235,248,255,1)'); gr.addColorStop(0.35, cor); gr.addColorStop(1, 'rgba(143,214,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 2.4, 0, Math.PI * 2); g.fill();
  }
  g.restore();
}

// caminho do motor ao quadro (casa de máquinas): caixa de ligação → conduíte → eletrocalha → quadro do inversor
function caminhoMotorQuadro(geo) {
  const PM = geo.polia_motriz.centro, yL1 = geo.piso_casa_maquinas, yE = yL1 + 2.15, zR0 = geo.poco.z[0] - geo.poco.parede - 0.5;
  return [[-0.43, PM[1] + 0.42, PM[2]], [-0.43, yE + 0.04, PM[2]], [-0.43, yE + 0.04, zR0 + 0.175], [-1.87, yE + 0.04, zR0 + 0.175], [-1.87, yL1 + 2.0, zR0 + 0.175], [-1.3, yL1 + 1.55, zR0 + 0.25]];
}
// prumada do quadro até o quadro geral do térreo (aparece no S35)
function caminhoPrumada(geo) {
  const yL1 = geo.piso_casa_maquinas, zR0 = geo.poco.z[0] - geo.poco.parede - 0.5;
  return [[-1.3, yL1 + 1.55, zR0 + 0.25], [-1.3, yL1 + 0.12, zR0 + 0.3], [-1.3, yL1 + 0.12, -1.62], [-1.3, 1.9, -1.62], [-1.3, 1.2, -1.5]];
}

// Estado do acionamento DERIVADO da física (massas declaradas no plano × viagem da cabine): o fluxo de energia só é
// desenhado no sentido motor → inversor → prédio se o motor estiver de fato como gerador. Uma cena que afirma
// regeneração com os lados equilibrados (ou a cabine cheia subindo) PARA o render com erro, em vez de sair errada.
export function estadoDoPlano(plano, U, fis, t) {
  const F = plano.fisica, V = U.CURVAS.valores;
  if (!F || !fis) throw new Error(`${plano.id}: cena de energia sem bloco 'fisica' (massas) no storyboard`);
  const h = 1 / 60, x0 = fis.xCabine(t - h), x1 = fis.xCabine(t), x2 = fis.xCabine(t + h);
  const v = (x2 - x0) / (2 * h), a = (x2 - 2 * x1 + x0) / (h * h);
  return Object.assign(estadoAcionamento(F.m_cabine, F.m_contrapeso, v, a, { g: V.g.v, atrito: V.atrito.v, inerciaEq: V.inercia_eq.v, eta: V.rendimento.v }), { v, a });
}
function exigirGerador(plano, U, fis, t) {
  const e = estadoDoPlano(plano, U, fis, t);
  if (e.modo !== 'gerador' || !e.regenSustentada)
    throw new Error(`${plano.id} t=${t.toFixed(2)}: fluxo de regeneração pedido, mas a física dá modo '${e.modo}' (m_cab ${plano.fisica.m_cabine} kg, m_cp ${plano.fisica.m_contrapeso} kg, v ${e.v.toFixed(2)} m/s, P ${e.P.toFixed(0)} W)`);
  return e;
}

export const energia_motor = {
  montar(plano, U, s, E, geo, fis) {
    const pl = polilinha(caminhoMotorQuadro(geo)), cfg = plano.fluxo || {};
    return { overlay(g, lt, t, { telaDe }) { exigirGerador(plano, U, fis, t); desenharFluxo(g, telaDe, pl, lt, { de: cfg.de_s ?? 0.3, crescer: cfg.crescer ?? 1.0, raio: cfg.raio ?? 0.011 }); } };
  },
};

export const energia_predio = {
  montar(plano, U, s, E, geo, fis) {
    const M = E.M, cfg = plano.fluxo || {};
    // prumada (eletrocalha vertical) e quadro geral no térreo
    const yL1 = geo.piso_casa_maquinas;
    s.add(caixa(THREE, M, -1.36, -1.24, 0.3, yL1, -1.68, -1.58, M.galvanizado, null, 'prumada_eletrica'));
    s.add(caixa(THREE, M, -1.7, -0.95, 0.02, 1.95, -1.66, -1.4, M.painel, null, 'quadro_geral', { raio: 0.01 }));
    s.add(caixa(THREE, M, -1.62, -1.03, 1.55, 1.7, -1.4, -1.396, M.sinalVerde, null, 'quadro_geral_visor'));
    const p1 = polilinha(caminhoMotorQuadro(geo)), p2 = polilinha(caminhoPrumada(geo));
    return { overlay(g, lt, t, { telaDe }) {
      exigirGerador(plano, U, fis, t);
      desenharFluxo(g, telaDe, p1, lt + 1.2, { de: 0, crescer: 0.6, raio: cfg.raio ?? 0.008 });
      desenharFluxo(g, telaDe, p2, lt, { de: cfg.de_s ?? 0.4, crescer: cfg.crescer ?? 1.6, espaco: 1.6, vel: 4.5, raio: cfg.raio ?? 0.008 });
    } };
  },
};

// ---------- torque: seta curva em volta da polia (sentido do giro × torque do motor) ----------
function arcoSeta(g, cx, cy, r, a0, a1, cor, larg, alfa) {
  g.save(); g.globalAlpha *= alfa; g.strokeStyle = cor; g.lineWidth = larg; g.lineCap = 'round';
  g.shadowColor = 'rgba(5,8,25,0.6)'; g.shadowBlur = larg;
  g.beginPath(); g.arc(cx, cy, r, a0, a1, a1 < a0); g.stroke();
  const ang = a1, dir = a1 > a0 ? 1 : -1, px = cx + r * Math.cos(ang), py = cy + r * Math.sin(ang);
  const tx = -Math.sin(ang) * dir, ty = Math.cos(ang) * dir, h = larg * 2.6;
  g.fillStyle = cor; g.beginPath(); g.moveTo(px + tx * h, py + ty * h);
  g.lineTo(px - tx * h * 0.2 + Math.cos(ang) * h * 0.8, py - ty * h * 0.2 + Math.sin(ang) * h * 0.8);
  g.lineTo(px - tx * h * 0.2 - Math.cos(ang) * h * 0.8, py - ty * h * 0.2 - Math.sin(ang) * h * 0.8); g.closePath(); g.fill();
  g.restore();
}
export const torque = {
  montar(plano, U, s, E, geo) {
    const cfg = plano.torque;
    return { overlay(g, lt, t, { telaDe, caixas }) {
      const W = g.canvas.width, [cx, cy] = telaDe(E.ancoras['polia_motriz']()), [ex] = telaDe(E.ancoras['polia_motriz']().add(new THREE.Vector3(0, 0, geo.polia_motriz.raio)));
      const r = Math.abs(ex - cx) * 1.0 + W * 0.05;
      for (const it of cfg.itens) {
        const a = sm((lt - it.de_s) / 0.35) * (1 - sm((lt - (it.ate_s ?? 99)) / 0.3)); if (a <= 0) continue;
        const rr = r * (it.raio ?? 1), a0 = it.a0 ?? -2.4, a1 = a0 + it.sentido * (it.arco ?? 1.6);
        arcoSeta(g, cx, cy, rr, a0, a1, it.cor === 'destaque' ? U.ID.destaque : it.cor === 'energia' ? COR_ENERGIA : U.ID.papel, W * 0.012, a);
        // caixa = extensão do arco desenhado (amostrado) + ponta da seta, não o círculo inteiro
        const pad = W * 0.012 * 2.6; let bx0 = 1e9, bx1 = -1e9, by0 = 1e9, by1 = -1e9;
        for (let k = 0; k <= 24; k++) { const an = a0 + (a1 - a0) * k / 24, px = cx + rr * Math.cos(an), py = cy + rr * Math.sin(an); bx0 = Math.min(bx0, px); bx1 = Math.max(bx1, px); by0 = Math.min(by0, py); by1 = Math.max(by1, py); }
        caixas.push({ plano: plano.id, texto: '⟳', x0: bx0 - pad, x1: bx1 + pad, y0: by0 - pad, y1: by1 + pad, alfa: a, seta: true });
      }
    } };
  },
};

// ---------- CTA: "Curta" (ícone de curtir), "siga" (botão seguir) e o nome do canal; a cena continua rodando ----------
function polegar(g, x, y, s, cor) {        // ícone de curtir desenhado em vetor (punho + mão com polegar para cima)
  g.save(); g.translate(x, y); g.scale(s / 100, s / 100); g.fillStyle = cor;
  g.beginPath(); g.roundRect(-46, -6, 22, 52, 5); g.fill();                         // punho
  g.beginPath();
  g.moveTo(-18, -4); g.lineTo(-2, -24); g.quadraticCurveTo(4, -34, 4, -46); g.quadraticCurveTo(6, -56, 16, -52);
  g.quadraticCurveTo(26, -46, 22, -26); g.lineTo(18, -10); g.lineTo(40, -10);
  g.quadraticCurveTo(52, -10, 50, 2); g.quadraticCurveTo(54, 10, 48, 16); g.quadraticCurveTo(52, 26, 44, 30);
  g.quadraticCurveTo(46, 42, 34, 44); g.lineTo(-12, 44); g.quadraticCurveTo(-18, 44, -18, 38); g.closePath(); g.fill();
  g.restore();
}
export const cta = {
  montar(plano, U) {
    const c = plano.cta, ID = U.ID;
    return { overlay(g, lt, t, { caixas }) {
      const W = g.canvas.width, H = g.canvas.height, e = W / 1080;
      const yC = H * (c.y ?? 0.155);
      const aCurta = sm((t - c.curta) / 0.25), aSiga = sm((t - c.siga) / 0.3), aNome = sm((t - c.nome) / 0.35);
      const pop = t > c.curta ? 1 + 0.18 * Math.exp(-(t - c.curta) / 0.18) * Math.sin(Math.min(Math.PI, (t - c.curta) / 0.32 * Math.PI)) : 1;
      g.save();
      // cartão discreto
      const wC = 760 * e, hC = 150 * e, x0 = W / 2 - wC / 2, a0 = Math.max(aCurta, aSiga);
      if (a0 > 0) {
        g.globalAlpha = 0.86 * a0; g.fillStyle = 'rgba(14,20,52,0.82)'; g.beginPath(); g.roundRect(x0, yC - hC / 2, wC, hC, hC / 2); g.fill();
        g.globalAlpha = a0; g.strokeStyle = 'rgba(246,244,236,0.18)'; g.lineWidth = 2 * e; g.stroke();
        caixas.push({ plano: plano.id, texto: 'CTA', x0, x1: x0 + wC, y0: yC - hC / 2, y1: yC + hC / 2, alfa: a0 });
      }
      // curtir
      if (aCurta > 0) {
        const cx = x0 + 95 * e;
        g.globalAlpha = aCurta; g.fillStyle = ID.destaque; g.beginPath(); g.arc(cx, yC, 56 * e * pop, 0, Math.PI * 2); g.fill();
        polegar(g, cx + 2 * e, yC + 2 * e, 70 * e * pop, ID.fundo);
        g.fillStyle = ID.papel; g.font = `800 ${Math.round(44 * e)}px Montserrat`; g.textBaseline = 'middle'; g.textAlign = 'left';
        g.fillText('Curta', cx + 78 * e, yC);
      }
      // seguir
      if (aSiga > 0) {
        const bx = x0 + 400 * e, bw = 300 * e, bh = 92 * e;
        g.globalAlpha = aSiga; g.fillStyle = ID.papel; g.beginPath(); g.roundRect(bx, yC - bh / 2, bw, bh, bh / 2); g.fill();
        g.fillStyle = ID.fundo; g.font = `800 ${Math.round(40 * e)}px Montserrat`; g.textAlign = 'left'; g.textBaseline = 'middle';
        g.fillText('+ Seguir', bx + 46 * e, yC + 1 * e);
      }
      // nome do canal, abaixo do cartão
      if (aNome > 0) {
        g.globalAlpha = aNome; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = `800 ${Math.round(50 * e)}px Montserrat`;
        const yN = yC + hC / 2 + 70 * e, txt = 'De Olho no Invisível';
        U.pilula(g, txt, W / 2, yN, 50);
        g.fillStyle = ID.papel; g.fillText(txt, W / 2, yN);
        const w = g.measureText(txt).width; caixas.push({ plano: plano.id, texto: txt, x0: W / 2 - w / 2, x1: W / 2 + w / 2, y0: yN - 50 * e, y1: yN, alfa: aNome });
      }
      g.restore();
    } };
  },
};
