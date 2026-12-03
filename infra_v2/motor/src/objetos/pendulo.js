// Objeto reutilizável: pêndulo de relógio (suporte, haste, peso lenticular, porca de regulagem na rosca).
// Unidades: metros. Pivô na origem local; o braço gira em torno de z (θ > 0 = para a direita).
// Regras de modelagem do Manual (A2): peças vizinhas não compartilham planos — o peso encosta na porca por
// um PONTO (lente), a porca tem folga radial na rosca, o pino do pivô atravessa o suporte com sobra.
import * as THREE from 'three';

export function materiais(ID) {
  return {
    latao: new THREE.MeshStandardMaterial({ color: 0xc9a24a, metalness: 1.0, roughness: 0.32 }),
    aco: new THREE.MeshStandardMaterial({ color: 0xb9bec6, metalness: 1.0, roughness: 0.38 }),
    acoEscuro: new THREE.MeshStandardMaterial({ color: 0x6f7682, metalness: 1.0, roughness: 0.45 }),
    madeira: new THREE.MeshStandardMaterial({ color: 0x4a2f22, metalness: 0.0, roughness: 0.7 }),
    destaque: new THREE.MeshStandardMaterial({ color: new THREE.Color(ID.destaque), metalness: 0.2, roughness: 0.45 }),
  };
}

// opts: L (m, do pivô ao centro do peso), raioPeso, nome, comRosca, mats
export function criarPendulo(opts) {
  const { L, nome = 'pendulo', raioPeso = 0.06, raioHaste = 0.005, comRosca = true, mats } = opts;
  const raiz = new THREE.Group(); raiz.name = nome;
  const braco = new THREE.Group(); braco.name = nome + '.braco'; raiz.add(braco);
  const sombra = o => { o.castShadow = true; o.receiveShadow = true; return o; };

  // pino do pivô (atravessa o suporte com sobra de 4 mm de cada lado — sem faces coplanares com o suporte)
  const pino = sombra(new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.06, 24), mats.acoEscuro));
  pino.rotation.x = Math.PI / 2; pino.name = nome + '.pino'; raiz.add(pino);

  // haste: começa abaixo do olhal (raio externo 14,5 mm) e termina 9 cm abaixo do centro do peso (rosca + porca)
  const topo = -0.016, fundo = -(L + raioPeso + 0.03), hasteComp = topo - fundo;
  const haste = sombra(new THREE.Mesh(new THREE.CylinderGeometry(raioHaste, raioHaste, hasteComp, 16), mats.aco));
  haste.position.y = (topo + fundo) / 2; haste.name = nome + '.haste'; braco.add(haste);
  // ligação olhal → haste (cilindro mais fino que entra no olhal sem tocar o pino)
  const pescoco = sombra(new THREE.Mesh(new THREE.CylinderGeometry(raioHaste * 0.8, raioHaste * 0.8, 0.0055, 12), mats.aco));
  pescoco.position.y = -0.0135; pescoco.name = nome + '.pescoco'; braco.add(pescoco);
  // olhal no topo (anel em volta do pino)
  const olhal = sombra(new THREE.Mesh(new THREE.TorusGeometry(0.011, 0.0035, 12, 32), mats.aco));
  olhal.name = nome + '.olhal'; braco.add(olhal);

  // rosca: anéis finos no trecho final (raio ligeiramente maior que a haste — não coplanar)
  const rosca = new THREE.Group(); rosca.name = nome + '.rosca';
  if (comRosca) {
    const g = new THREE.TorusGeometry(raioHaste + 0.0006, 0.0009, 6, 20);
    for (let k = 0; k < 24; k++) {
      const a = sombra(new THREE.Mesh(g, mats.aco)); a.rotation.x = Math.PI / 2;
      a.position.y = -L - raioPeso * 0.55 - k * 0.0021; a.name = `${nome}.rosca${k}`; rosca.add(a);
    }
  }
  braco.add(rosca);

  // peso lenticular (esfera achatada em z), com o centro em −L
  const pesoGrupo = new THREE.Group(); pesoGrupo.name = nome + '.pesoGrupo'; pesoGrupo.position.y = -L; braco.add(pesoGrupo);
  const peso = sombra(new THREE.Mesh(new THREE.SphereGeometry(raioPeso, 48, 32), mats.latao));
  peso.scale.set(1, 1, 0.34); peso.name = nome + '.peso'; pesoGrupo.add(peso);

  // porca sextavada logo abaixo do peso (encosta no ponto mais baixo da lente)
  const porcaGrupo = new THREE.Group(); porcaGrupo.name = nome + '.porcaGrupo';
  const hPorca = 0.012, rPorca = 0.0125;
  porcaGrupo.position.y = -L - raioPeso - hPorca / 2 - 0.0002; braco.add(porcaGrupo);
  const porca = sombra(new THREE.Mesh(new THREE.CylinderGeometry(rPorca, rPorca, hPorca, 6), mats.latao.clone()));
  porca.material.color.set(0xb48a3a); porca.name = nome + '.porca'; porcaGrupo.add(porca);
  // marca na porca para enxergar a rotação (pequena saliência, não pintura colada)
  const marca = sombra(new THREE.Mesh(new THREE.BoxGeometry(0.004, hPorca * 0.6, 0.003), mats.destaque));
  marca.position.set(0, 0, rPorca * 0.866 + 0.0012); marca.name = nome + '.marca'; porcaGrupo.add(marca);

  const base = { peso: pesoGrupo.position.y, porca: porcaGrupo.position.y };
  const api = {
    raiz, braco, haste, peso: pesoGrupo, porca: porcaGrupo, L,
    setTheta(th) { braco.rotation.z = th; },
    // explodir ∈ [0,1]: separa peso e porca ao longo da haste (vista explodida)
    setExplodir(e) { pesoGrupo.position.y = base.peso + 0.0 * e; porcaGrupo.position.y = base.porca - 0.05 * e; rosca.visible = true; },
    // regulagem: voltas da porca; subida = voltas × passo × ampliação (ampliação declarada na tela)
    setPorca(voltas, passo_m, ampliacao) {
      const dy = voltas * passo_m * ampliacao;
      porcaGrupo.rotation.y = -voltas * Math.PI * 2;
      porcaGrupo.position.y = base.porca + dy; pesoGrupo.position.y = base.peso + dy;
    },
    // pontos para rótulos (mundo)
    ancoras: {
      peso: () => pesoGrupo.getWorldPosition(new THREE.Vector3()),
      porca: () => porcaGrupo.getWorldPosition(new THREE.Vector3()),
      meio: () => braco.localToWorld(new THREE.Vector3(0, -L / 2, 0)),
      haste: () => braco.localToWorld(new THREE.Vector3(0, -L + 0.05, 0)),
    },
  };
  return api;
}

// Suporte (viga de madeira) com furos implícitos: os pinos atravessam com sobra.
// xs: posições dos pivôs; cada pivô tem uma chapa (atrás do braço) que o pino atravessa.
export function criarSuporte(largura, xs, mats, nome = 'suporte') {
  const g = new THREE.Group(); g.name = nome;
  const viga = new THREE.Mesh(new THREE.BoxGeometry(largura, 0.05, 0.06), mats.madeira);
  viga.castShadow = viga.receiveShadow = true; viga.name = nome + '.viga'; viga.position.y = 0.035; g.add(viga);   // face inferior a +10 mm
  xs.forEach((x, k) => {
    // chapa: de y −0,016 até +0,0125 (entra 2,5 mm na viga, sem face coincidente), atrás do braço (z −0,019…−0,015)
    const ch = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.0285, 0.004), mats.acoEscuro);
    ch.position.set(x, -0.00175, -0.017); ch.castShadow = ch.receiveShadow = true; ch.name = `${nome}.chapa${k}`; g.add(ch);
  });
  return g;
}
