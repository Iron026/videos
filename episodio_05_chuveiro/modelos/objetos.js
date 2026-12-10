// EP05 v6 — referenciais dos objetos que os personagens manipulam (função PURA do estado). Usado pela cena (desenho do
// objeto), pela atuação (alvo de contato da mão) e pelos testes métricos — o MESMO número nos três lugares.
// Registro: "1/4 de volta" (aberto = 90°; antes 135°, giro que um punho não acompanha numa pegada só). Gira em torno de +z
// (normal da parede); sinal negativo = horário visto de frente (de quem está no box).
export const REGISTRO = { centro: [0.32, 1.12, -0.56], giro: Math.PI / 2 };
export function anguloRegistro(r) { return -r * REGISTRO.giro; }
export function frameRegistro(THREE, r) {
  return { pos: REGISTRO.centro.slice(), quat: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), anguloRegistro(r)) };
}
