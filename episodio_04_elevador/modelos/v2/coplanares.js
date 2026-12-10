// Faces coplanares de MESMA orientação entre peças diferentes (z-fighting): duas faces no mesmo plano, voltadas para o mesmo
// lado e com área comum — p.ex. a ponta de uma parede lateral rente à face da parede frontal, barras de um quadro que se
// encontram no canto, coluna e base com o fundo no mesmo plano. A validação (camada 3, ferramenta herdada do Ep. 02) reprova
// esses pares. Este passe roda DEPOIS de montar a cena e recua 0,5 mm, para dentro da própria peça, a face MENOR de cada par.
// Assim o modelo de referência (elevador_v2.js, que não é alterado) fica intacto no arquivo; só a cópia da geometria usada na
// cena muda, e só nas peças com par coplanar. 0,5 mm não aparece em nenhum enquadramento (1 px ≈ 2–20 mm nesta prévia).
// Só peças com transformação alinhada aos eixos (giros múltiplos de 90°); malhas instanciadas, fundidas do ambiente (ENT/AMB/USO),
// pessoas e cabos (refeitos a cada quadro), setas de força (reescaladas a cada quadro), polias (giram) e as peças medidas pela validação (plataforma, travessa, marcas) ficam
// de fora. Peças que se movem (grupos com userData.movel: cabine, contrapeso) só formam par com peças do MESMO grupo: o par
// móvel × fixo é passageiro (muda a cada quadro) e mexer nele alteraria peças que a validação mede.

export function afastarCoplanares(THREE, raiz, { folga = 0.0005, ignorar = () => false } = {}) {
  raiz.updateMatrixWorld(true);
  const eps = 1e-6, itens = [];
  const alinhado = m => {   // matriz de rotação (sem escala negativa) com cada coluna em um eixo: devolve [eixoLocal, sinal, escala] por eixo do mundo
    const e = m.elements, cols = [0, 1, 2].map(j => [e[4 * j], e[4 * j + 1], e[4 * j + 2]]), mapa = [null, null, null];
    for (let j = 0; j < 3; j++) {
      const c = cols[j], n = Math.hypot(...c); if (n < 1e-9) return null;
      const k = [0, 1, 2].filter(i => Math.abs(c[i]) > 1e-6 * n);
      if (k.length !== 1) return null;
      mapa[k[0]] = [j, Math.sign(c[k[0]]), n];
    }
    return mapa.every(Boolean) ? mapa : null;
  };
  raiz.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.geometry?.attributes?.position) return;
    const nm = o.name || '';
    if (/^(ENT|AMB|USO):/.test(nm) || nm === 'pessoa' || /cabo|polia|marca_|plataforma|travessa_cp_sup|^seta_/.test(nm) || ignorar(nm, o)) return;
    let g = o, grupo = 'fixo'; while (g && g !== raiz) { if (g.userData?.movel) { grupo = g.uuid; break; } g = g.parent; }
    const mapa = alinhado(o.matrixWorld); if (!mapa) return;
    o.geometry.computeBoundingBox();
    const b = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);
    itens.push({ o, mapa, grupo, mn: b.min.toArray(), mx: b.max.toArray(), propria: false, movidas: new Set() });
  });
  const recuar = (it, eixo, lado) => {   // lado +1: face máxima (recua para −); −1: face mínima (recua para +)
    const o = it.o;
    if (!it.propria) { o.geometry = o.geometry.clone(); it.propria = true; }
    const [jl, sg, esc] = it.mapa[eixo], p = o.geometry.attributes.position, d = folga / esc;
    // valor da face em coordenadas locais: a face máxima no mundo é a máxima local se sg > 0
    const g = o.geometry; g.computeBoundingBox();
    const maxLocal = (lado * sg) > 0, alvo = maxLocal ? g.boundingBox.max.getComponent(jl) : g.boundingBox.min.getComponent(jl);
    const tol = 1e-6 / esc + Math.abs(alvo) * 1e-7;
    for (let i = 0; i < p.count; i++) {
      const v = p.getComponent(i, jl);
      if (Math.abs(v - alvo) <= tol) p.setComponent(i, jl, v + (maxLocal ? -d : d));
    }
    p.needsUpdate = true; g.computeBoundingBox(); g.computeBoundingSphere();
    if (lado > 0) it.mx[eixo] -= folga; else it.mn[eixo] += folga;
  };
  // Várias passadas: recuar uma face pode criar outro par (ela cai no plano de uma terceira peça que também já recuou — p.ex. as
  // barras do quadro que se encontram no canto). Em cada par, recua a face que ainda não foi recuada naquele lado; se as duas já
  // foram, a menor recua de novo. Repete até não sobrar par (ou 6 passadas).
  let pares = 0;
  for (let passada = 0; passada < 6; passada++) {
    let nesta = 0;
    for (let a = 0; a < itens.length; a++) for (let b = a + 1; b < itens.length; b++) {
      const A = itens[a], B = itens[b];
      if (A.grupo !== B.grupo) continue;
      for (let ax = 0; ax < 3; ax++) {
        const u = (ax + 1) % 3, w = (ax + 2) % 3;
        const ou = Math.min(A.mx[u], B.mx[u]) - Math.max(A.mn[u], B.mn[u]), ow = Math.min(A.mx[w], B.mx[w]) - Math.max(A.mn[w], B.mn[w]);
        if (ou <= 1e-4 || ow <= 1e-4) continue;
        for (const lado of [1, -1]) {
          const va = lado > 0 ? A.mx[ax] : A.mn[ax], vb = lado > 0 ? B.mx[ax] : B.mn[ax];
          if (Math.abs(va - vb) > eps) continue;
          const area = X => (X.mx[u] - X.mn[u]) * (X.mx[w] - X.mn[w]), k = ax + ':' + lado;
          const ma = A.movidas.has(k), mb = B.movidas.has(k);
          const alvo = ma !== mb ? (ma ? B : A) : (area(A) <= area(B) ? A : B);
          recuar(alvo, ax, lado); alvo.movidas.add(k); nesta++;
        }
      }
    }
    pares += nesta;
    if (!nesta) break;
  }
  return pares;
}
