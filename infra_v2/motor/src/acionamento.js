// Estado do acionamento de um elevador de tração com contrapeso — MESMA regra de infra_v2/ciencia/acionamento.py
// (a validação em Python é a fonte da verdade; este espelho deixa as cenas DERIVAREM indicadores e fluxo de energia
// da física, em vez de declará-los à mão). x = cabine para cima; v, a da cabine.
//   F = (m_cab − m_cp)·g + (m_cab + m_cp + J/r²)·a + atrito·sinal(v);  P = F·v (> 0 motor, < 0 gerador)
//   regeneração sustentada ⇔ P(a = 0) < 0 ⇔ o lado mais pesado desce e Δm·g > atrito.
export function estadoAcionamento(mCab, mCp, v, a = 0, { g = 9.81, atrito = 0, inerciaEq = 0, eta = 1, tolW = 1, vParado = 1e-3 } = {}) {
  const sv = Math.abs(v) < vParado ? 0 : Math.sign(v);
  const Fg = (mCab - mCp) * g, Fi = (mCab + mCp + inerciaEq) * a, F = Fg + Fi + atrito * sv, P = F * v, Pcte = (Fg + atrito * sv) * v;
  const modo = sv === 0 ? 'parado' : P > tolW ? 'motor' : P < -tolW ? 'gerador' : 'neutro';
  return { F, Fg, P, Pcte, modo, regenSustentada: sv !== 0 && Pcte < -tolW, Peletrica: P > 0 ? P / eta : P * eta };
}
