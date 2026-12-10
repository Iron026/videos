// Teste R00 (v6): poses estáticas do esqueleto novo — conferência de malhas × ossos. Motor oficial da infra_v2.
import * as THREE from 'three';
import { criarPersonagem } from '/episodio_05_chuveiro/modelos/personagem.js';
export function palco(p, U) {
  const s = U.palco({ fundo: '#2a3566', sol: 2.4, env: 0.7, solDir: [1.2, 2.2, 2.6], solAlvo: [0, 1.0, 0], sombraTam: 1.6 });
  const piso = new THREE.Mesh(new THREE.CircleGeometry(1.6, 48), new THREE.MeshStandardMaterial({ color: 0x3a4677, roughness: 0.9 })); piso.rotation.x = -Math.PI / 2; piso.receiveShadow = true; piso.name = 'piso'; s.add(piso);
  const pv = criarPersonagem(THREE, p.variante || 'banhista'); s.add(pv.grupo);
  const cam = U.A.camera(p.fov || 34, U.W / U.H);
  return { scene: s, camera: cam, ancoras: {}, update(lt, t) {
    const est = JSON.parse(JSON.stringify(p.estado || {})); est.t = t;
    if (est.pose && est.pose.bracos) est.pose.bracos.forEach(b => { if (b && b.orientEuler) b.orient = new THREE.Quaternion().setFromEuler(new THREE.Euler(...b.orientEuler, 'YXZ')); });
    pv.posar(est);
    U.A.posicionar(cam, p.cam || [0, 1.1, 3.2], p.alvo || [0, 0.95, 0]);
  } };
}
