// Direção de arte da PRODUÇÃO do EP04 (prévia v9): materiais estilizados, limpos e consistentes.
// Aplicado por cima de materiais() de base.js SÓ nas cenas da produção (cenas.js, bancada.js): a PoC V2 aprovada usa
// base.js sem esta camada e continua bit a bit igual.
//
// Regras (Manual de Produção, direção de arte):
//  - nada de ruído fino, manchas, poros, escovado em listras ou relevo por mapa de normais: em tela de celular isso vira
//    "sujeira" e textura esticada; a forma vem da geometria arredondada e da luz;
//  - textura só onde ela conta o material e ajuda a escala (painéis, ladrilhos, tábuas), com divisões grandes e
//    variação de tom pequena;
//  - paleta única e saturação moderada: concreto quente claro, metais acetinados claros, máquina azul do canal,
//    amarelo de segurança, âmbar do contrapeso (cor de PAPEL científico: não usar em mais nada);
//  - metais acetinados (rugosidade média, metalicidade moderada): metal espelhado escurece sem um ambiente rico.
import * as TE from './texturas_estilo.js';

export const PALETA = {
  concreto: [176, 170, 160], laje: [204, 198, 188], corte: 0xeee6d6, parede: 0xece3d3, paredeAcento: 0x7895a3,
  revest: [228, 214, 192], piso: [206, 199, 188], rejunte: [172, 164, 152], madeira: [196, 146, 98], madeiraPorta: [160, 112, 74],
  metalClaro: 0xcfd5db, metalMedio: 0xa9b1b9, metalEscuro: 0x5e666f, cabineInt: [226, 223, 216],
  maquina: 0x2f6c9e, estrutura: 0x56697b, base: 0x3a4048, amarelo: 0xf2b72a, ambarCP: 0xe39a2b, ferro: 0x6f767e,
  painel: 0xe1e4e5, chapaCabine: 0xd6dbe0, pisoMaq: 0xaab3b9,
};

export function estilizar(THREE, M) {
  if (M._estilo) return M;
  const P = PALETA;
  const set = (k, o) => {
    const m = M[k]; if (!m) return;
    for (const [p, v] of Object.entries(o)) { if (p === 'color') m.color.set(v); else m[p] = v; }
    m.needsUpdate = true;
  };
  const liso = (cor, extra = {}) => ({ map: null, normalMap: null, color: cor, ...extra });
  const mapa = (t, extra = {}) => ({ map: t, normalMap: null, color: 0xffffff, ...extra });
  // estrutura do prédio: concreto claro em painéis grandes de fôrma (1,6 × 0,8 m), sem manchas nem poros
  set('concreto', mapa(TE.paineis(THREE, P.concreto, { nx: 1, ny: 2, junta: 0.9, variacao: 0.03, degrade: 0.02, semente: 41 }), { roughness: 0.92 }));
  set('laje', mapa(TE.paineis(THREE, P.laje, { nx: 2, ny: 2, junta: 0.93, variacao: 0.02, degrade: 0.015, semente: 19 }), { roughness: 0.9 }));
  set('corte', liso(P.corte, { roughness: 0.95 }));
  set('calcada', mapa(TE.ladrilhos(THREE, [200, 196, 189], { n: 4, rejunte: [178, 173, 165], semente: 8 }), { roughness: 0.9 }));
  // acabamentos dos andares e do hall
  set('parede', liso(P.parede, { roughness: 0.88 }));
  set('paredeAcento', liso(P.paredeAcento, { roughness: 0.85 }));
  set('revest', mapa(TE.paineis(THREE, P.revest, { nx: 2, ny: 3, junta: 0.9, variacao: 0.025, degrade: 0.02, desloc: true, semente: 23 }), { roughness: 0.5 }));
  set('piso', mapa(TE.ladrilhos(THREE, P.piso, { n: 3, rejunte: P.rejunte, semente: 23 }), { roughness: 0.38 }));
  set('pisoMadeira', mapa(TE.tabuas(THREE, P.madeira, { n: 8, semente: 29 }), { roughness: 0.6 }));
  set('madeiraPorta', mapa(TE.tabuas(THREE, P.madeiraPorta, { n: 6, semente: 31, variacao: 0.04 }), { roughness: 0.55 }));
  set('forro', liso(0xf6f4ef));
  set('rodape', liso(0x575350));
  set('pisoMaq', liso(P.pisoMaq, { roughness: 0.5, clearcoat: 0.2, clearcoatRoughness: 0.5 }));
  // metais: acetinados e claros (portas, cabine, trilhos); sem escovado em listras
  set('inox', liso(P.metalClaro, { metalness: 0.55, roughness: 0.32, anisotropy: 0, envMapIntensity: 1.0 }));
  set('inoxInterno', mapa(TE.paineis(THREE, P.cabineInt, { nx: 4, ny: 1, junta: 0.86, larg: 3, variacao: 0.015, degrade: 0.05, semente: 7 }),
    { metalness: 0.15, roughness: 0.5, anisotropy: 0, envMapIntensity: 0.8 }));
  set('trilho', liso(P.metalMedio, { metalness: 0.6, roughness: 0.38 }));
  set('galvanizado', liso(P.metalMedio, { metalness: 0.45, roughness: 0.45 }));
  set('aco', liso(0xd3d8dd, { metalness: 0.75, roughness: 0.25 }));
  set('acoEscuro', liso(P.metalEscuro, { metalness: 0.5, roughness: 0.45 }));
  set('chapaCabine', liso(P.chapaCabine, { metalness: 0.2, roughness: 0.42, clearcoat: 0.15 }));
  // pinturas industriais: cor lisa, verniz leve (sem "martelado")
  set('maquina', liso(P.maquina, { metalness: 0.05, roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.35 }));
  set('estrutura', liso(P.estrutura, { metalness: 0.05, roughness: 0.48, clearcoat: 0.2, clearcoatRoughness: 0.4 }));
  set('base', liso(P.base, { metalness: 0.05, roughness: 0.55, clearcoat: 0.15 }));
  set('amarelo', liso(P.amarelo, { metalness: 0.02, roughness: 0.48, clearcoat: 0.2 }));
  set('cpQuadro', liso(P.ambarCP, { metalness: 0.02, roughness: 0.46, clearcoat: 0.25 }));
  set('ferro', liso(P.ferro, { metalness: 0.25, roughness: 0.55 }));
  set('painel', liso(P.painel, { metalness: 0.02, roughness: 0.5, clearcoat: 0.15 }));
  set('granito', liso(0x7b7c82, { roughness: 0.3 }));
  set('tecido', liso(0x5d7487)); set('tecido2', liso(0xb98a62)); set('tecido3', liso(0x86a070));
  set('tampo', liso(0x3a3633, { roughness: 0.45 })); set('folha', liso(0x4f8a46, { roughness: 0.7 }));
  M._estilo = true;
  return M;
}
