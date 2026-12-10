// EP05 — expressões nomeadas do personagem (dados). O storyboard e as cenas referenciam pelo nome; a transição entre duas
// expressões interpola os números (misturar(a, b, k)). Parâmetros: ver NEUTRO em personagem.js.
export const EXPRESSOES = {
  neutro:     { palpebra: 0.1, sorriso: 0.35, boca: 0, sobrancelha: [0, 0], sobrancelhaAng: [0, 0], pupila: 1, arrepio: 0 },
  relaxado:   { palpebra: 0.42, sorriso: 0.6, boca: 0, sobrancelha: [0.1, 0.1], sobrancelhaAng: [0.1, 0.1], pupila: 1, arrepio: 0 },
  susto:      { palpebra: -0.08, sorriso: -0.2, boca: 0.85, bocaForma: 'O', sobrancelha: [1, 1], sobrancelhaAng: [0.35, 0.35], pupila: 0.55, arrepio: 0.4 },
  choque:     { palpebra: -0.08, sorriso: -0.3, boca: 1.0, bocaForma: 'O', sobrancelha: [1.1, 1.1], sobrancelhaAng: [0.4, 0.4], pupila: 0.5, arrepio: 1.0 },
  preocupado: { palpebra: 0.18, sorriso: -0.55, boca: 0, bocaForma: 'O', sobrancelha: [0.35, 0.35], sobrancelhaAng: [0.75, 0.75], pupila: 0.9, arrepio: 0.15 },
  desconfiado:{ palpebra: 0.38, sorriso: -0.2, boca: 0, sobrancelha: [-0.4, 0.6], sobrancelhaAng: [-0.3, 0.2], pupila: 0.95, arrepio: 0 },
  curioso:    { palpebra: 0.05, sorriso: 0.15, boca: 0.22, bocaForma: 'O', sobrancelha: [0.9, 0.2], sobrancelhaAng: [0.1, -0.1], pupila: 1.05, arrepio: 0 },
  entendeu:   { palpebra: 0.02, sorriso: 0.75, boca: 0.45, bocaForma: 'D', sobrancelha: [0.8, 0.8], sobrancelhaAng: [0.05, 0.05], pupila: 1.1, arrepio: 0 },
  feliz:      { palpebra: 0.3, sorriso: 1.0, boca: 0.55, bocaForma: 'D', sobrancelha: [0.45, 0.45], sobrancelhaAng: [0.15, 0.15], pupila: 1.05, arrepio: 0 },
  riso:       { palpebra: 0.3, sorriso: 1.0, boca: 0.8, bocaForma: 'D', sobrancelha: [0.55, 0.55], sobrancelhaAng: [0.2, 0.2], pupila: 1.0, arrepio: 0 },
  concentrado:{ palpebra: 0.28, sorriso: 0.05, boca: 0, sobrancelha: [-0.35, -0.35], sobrancelhaAng: [-0.35, -0.35], pupila: 1.0, arrepio: 0 },
  // v6: banho tranquilo (olhos semicerrados, sorriso natural, boca quase fechada), alívio e confiança (profissional)
  sereno:     { palpebra: 0.55, sorriso: 0.78, boca: 0.06, bocaForma: 'D', sobrancelha: [0.15, 0.15], sobrancelhaAng: [0.12, 0.12], pupila: 1.0, arrepio: 0 },
  alivio:     { palpebra: 0.32, sorriso: 0.7, boca: 0.18, bocaForma: 'D', sobrancelha: [0.35, 0.35], sobrancelhaAng: [0.3, 0.3], pupila: 1.0, arrepio: 0 },
  confiante:  { palpebra: 0.2, sorriso: 0.65, boca: 0.05, bocaForma: 'D', sobrancelha: [0.2, 0.2], sobrancelhaAng: [-0.05, -0.05], pupila: 1.0, arrepio: 0 },
  atento:     { palpebra: 0.12, sorriso: 0.2, boca: 0, sobrancelha: [0.25, 0.25], sobrancelhaAng: [0.05, 0.05], pupila: 1.05, arrepio: 0 },
};

const num = (x) => typeof x === 'number';
export function misturar(a, b, k) {
  const A = typeof a === 'string' ? EXPRESSOES[a] : a, B = typeof b === 'string' ? EXPRESSOES[b] : b, out = {};
  for (const c of new Set([...Object.keys(A), ...Object.keys(B)])) {
    const x = A[c] ?? B[c], y = B[c] ?? A[c];
    if (Array.isArray(x)) out[c] = x.map((v, i) => v + (y[i] - v) * k);
    else if (num(x)) out[c] = x + (y - x) * k;
    else out[c] = k < 0.5 ? x : y;                                 // bocaForma: troca no meio (a boca passa perto de fechada)
  }
  return out;
}
// chaves [[t, nome|objeto], ...] em tempo GLOBAL → expressão no instante t (transição suave de 0,25 s antes de cada chave)
export function expressaoEm(chaves, t, dur = 0.28) {
  if (!chaves || !chaves.length) return EXPRESSOES.neutro;
  let atual = chaves[0][1];
  for (let i = 1; i < chaves.length; i++) {
    const [ti, ei] = chaves[i];
    if (t < ti - dur) break;
    const k = Math.min(1, (t - (ti - dur)) / dur), sm = k * k * (3 - 2 * k);
    atual = sm >= 1 ? ei : misturar(atual, ei, sm);
  }
  return typeof atual === 'string' ? EXPRESSOES[atual] : atual;
}
