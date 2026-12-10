// Trânsito do entorno com semáforo no cruzamento da esquina do prédio (rua paralela a x × rua paralela a z).
// Antes: velocidade constante por faixa — os carros das duas ruas atravessavam uns aos outros no cruzamento.
// Agora: simulação determinística, calculada uma vez na montagem da cena (t de T0 a T1, passo DT); cada quadro só interpola
// a tabela, então o render continua sendo função pura do tempo (quadros independentes, qualquer ordem, qualquer processo).
// Regras: semáforo de ciclo fixo com vermelho geral entre as fases; o carro só entra no cruzamento com verde suficiente
// (ou se já não consegue parar); segue o carro da frente com distância mínima; acelera e freia com limites suaves.
// Puro (sem THREE): testável no Node (ferramenta: producao/testes ou scratch).

export const CICLO = 26;                                   // s: rua 0 verde [0, 11), vermelho geral [11, 13), rua 1 verde [13, 24), vermelho geral [24, 26)
export const VERDE = [[0, 11], [13, 24]];
export function verdeRestante(rua, t) {
  const f = ((t % CICLO) + CICLO) % CICLO, [a, b] = VERDE[rua];
  return f >= a && f < b ? b - f : 0;
}
// zona de conflito do CENTRO do carro, em coordenadas do mundo ao longo da rua (rua 0: x; rua 1: z), com meia caixa do carro
// (2,17 m de comprimento/2 e 0,88 m de largura/2) e as faixas da outra rua (rua 0 em z 11,9/14,9; rua 1 em x 15,9/18,9)
export const ZONA_MUNDO = [[12.6, 22.2], [8.6, 18.2]];
export const ESPACO = 6.6;                                 // m entre centros de carros na mesma faixa (4,3 m de carro + folga)

// s: coordenada ao longo do sentido de marcha, em [-L/2, L/2). Mundo: rua 0 → x = sentido·s; rua 1 → z = −sentido·s.
export function zonaS(c) {
  const [w0, w1] = ZONA_MUNDO[c.rua];
  if (c.rua === 0) return c.sentido > 0 ? [w0, w1] : [-w1, -w0];
  return c.sentido > 0 ? [-w1, -w0] : [w0, w1];
}

export function simularTransito(moveis, { T0 = -40, T1 = 130, DT = 1 / 60 } = {}) {
  const n = Math.round((T1 - T0) / DT) + 1;
  const wrap = (s, L) => ((s + L / 2) % L + L) % L - L / 2;
  for (const c of moveis) { c.s = ((c.v * T0 + c.fase) % c.L + c.L) % c.L - c.L / 2; c.vel = c.v; c.tab = new Float32Array(n); c.zs = zonaS(c); }
  const faixas = new Map();
  for (const c of moveis) { const k = c.rua + ':' + c.faixa; if (!faixas.has(k)) faixas.set(k, []); faixas.get(k).push(c); }
  for (let i = 0; i < n; i++) {
    const t = T0 + i * DT;
    for (const lista of faixas.values()) {
      const ord = [...lista].sort((a, b) => a.s - b.s);
      ord.forEach((c, j) => {
        const fr = ord[(j + 1) % ord.length];
        let obst = Infinity;
        if (fr !== c) obst = c.s + ((fr.s - c.s + c.L) % c.L) - ESPACO;                 // traseira segura do carro da frente
        // decisão no cruzamento, tomada uma vez a uma distância de frenagem confortável e mantida até sair dele:
        // entra só se o verde restante dá para atravessar a zona inteira (do jeito que está, parado ou andando); senão para na linha
        const [z0, z1] = c.zs, ate = z0 - 0.5 - c.s;
        if (c.s >= z1 + 2 || ate > 60) c.pode = null;
        if (c.s < z0 && ate < c.vel * c.vel / (2 * 3.0) + 4) {
          if (c.pode !== true) {
            const L_ = ate + (z1 - z0) + 1, tCruza = c.vel > 3 ? L_ / c.vel : Math.sqrt(2 * L_ / 2.5);
            if (verdeRestante(c.rua, t) >= tCruza + 0.3) c.pode = true;
          }
          if (c.pode !== true) obst = Math.min(obst, z0 - 0.5);
        }
        const d = obst - c.s, vDes = Math.min(c.v, Math.sqrt(2 * 3.0 * Math.max(0, d - 0.3)));   // frenagem de conforto ~3 m/s² (para 0,3 m antes)
        const a = Math.max(-7, Math.min(2.5, (vDes - c.vel) / 0.12));
        c.vel = Math.max(0, c.vel + a * DT);
        c.vel = Math.min(c.vel, Math.max(0, (obst - c.s) / DT));                         // nunca passa do obstáculo neste passo
      });
      for (const c of lista) { c.s = wrap(c.s + c.vel * DT, c.L); }
    }
    for (const c of moveis) c.tab[i] = c.s;
  }
  const L0 = moveis.length ? moveis[0].L : 300;
  return function sDe(c, t) {
    const u = Math.max(0, Math.min(n - 1.000001, (t - T0) / DT)), i = Math.floor(u), f = u - i;
    const a = c.tab[i], b = c.tab[i + 1];
    let db = b - a; if (Math.abs(db) > c.L / 2) db -= Math.sign(db) * c.L;             // atravessou a emenda do laço
    return wrap(a + db * f, c.L || L0);
  };
}
