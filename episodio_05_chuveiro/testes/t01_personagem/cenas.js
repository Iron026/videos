// Teste T01: referência visual do personagem (expressões e gestos) — motor oficial da infra_v2.
import * as THREE from 'three';
import { criarPersonagem } from '/episodio_05_chuveiro/modelos/personagem.js';
import { EXPRESSOES } from '/episodio_05_chuveiro/modelos/expressoes.js';
export function retrato(p, U) {
  const s = U.palco({ fundo: '#2a3566', sol: 2.4, env: 0.7, solDir: [1.2, 2.2, 2.6], solAlvo: [0, 1.4, 0], sombraTam: 1.2 });
  const piso = new THREE.Mesh(new THREE.CircleGeometry(1.4, 48), new THREE.MeshStandardMaterial({ color: 0x3a4677, roughness: 0.9 })); piso.rotation.x = -Math.PI / 2; piso.receiveShadow = true; piso.name = 'piso'; s.add(piso);
  const pv = criarPersonagem(THREE, p.variante || 'banhista'); s.add(pv.grupo);
  const cam = U.A.camera(p.fov || 30, U.W / U.H);
  return { scene: s, camera: cam, ancoras: {}, update(lt, t) {
    const e = Object.assign({ t, yaw: p.yaw || 0, cabeca: p.cabeca || [0, 0, 0], maos: p.maos || [null, null], gestos: p.gestos || ['aberta', 'aberta'], choque: p.choque || 0 }, EXPRESSOES[p.expressao]);
    pv.posar(e);
    U.A.posicionar(cam, p.cam || [0, 1.52, 1.35], p.alvo || [0, 1.5, 0]);
  } };
}
