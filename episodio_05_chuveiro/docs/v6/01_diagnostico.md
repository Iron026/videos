# EP05 v6 — diagnóstico da animação dos personagens (prévia v5, reprovada)

Base: leitura integral de `modelos/personagem.js` (v5), `modelos/expressoes.js`, `producao/cenas.js` (`dirigir`, `K`, cena `quadro`) e das chaves de personagem do storyboard.

A medição usou uma cópia instrumentada do personagem v5, avaliada em Node, quadro a quadro, nos 18 pares plano × papel com personagem:
- script: `docs/v6/diag/diag_v5.mjs`;
- números: `docs/v6/diag/diag_v5.json`.

Nada do projeto foi alterado para medir.

## 1. Números medidos na v5

| Plano | Mão-alvo fora do alcance (quadros) | Cotovelo mínimo | Antebraço/mão dentro do tronco (quadros) | Pé deslizando (quadros; máx mm/quadro) | Maior salto de junta (cm/quadro) |
|---|---|---|---|---|---|
| P01 (choque) | 0 | **8°** (antebraço dobrado dentro do braço) | **93 / 98** | **71; 29 mm** | **48 cm** |
| P04 (investigação) | **84** (braço esticado até travar) | 26° | 8 | 0 | 9 cm |
| P16 (vazão) | 0 | 32° | **136 / 169** | 0 | **47 cm** |
| P25 (2º choque) | 0 | **5°** | 48 | **66; 26 mm** | 13 cm |
| P26 | 0 | 32° | 18 | 8; **58 mm** | 8 cm |
| P28 eletricista | **57** | 73° | **150 / 75** | 34; 13 mm | 5 cm |
| P29 (banho feliz) | **62** (mãos acima da cabeça, fora do alcance) | 135° | 0 | 1,5 mm | 0,6 cm |
| P31 | 0 | 40° | **126** | 38; 4 mm | 3 cm |
| P32 | 2 | **10°** | **147 / 171** | **95; 15 mm** | **28 cm** |

Continuidade nos cortes da mesma cena:
- **P02 → P03:** salto de 2,57 m. O personagem some do box no P02 e reaparece no P03.
- **P25 → P26:** 19 cm.
- **P29 → P30:** 37 cm.

Rosto e olhar:
- **nenhuma piscada** em todo o vídeo;
- a expressão fica parada entre as chaves;
- em 9 planos o olhar é nulo, e as pupilas ficam centradas, "mortas".

## 2. Causas reais (não é velocidade)

1. **Não existe esqueleto.**
   - Cada parte é uma malha solta no mundo, posta entre dois pontos (`entre(a, b)`), sem hierarquia.
   - A rotação de cada cilindro em torno do próprio eixo fica indefinida (`setFromUnitVectors`). Por isso os membros parecem "cilindros movidos independentemente".
   - Não há transformações locais: girar o tronco não leva braços nem cabeça junto. Cada parte é recalculada à parte.
2. **O polo do cotovelo é fixo e não há limites articulares.**
   - O `ik2` usa uma "dica" constante, `(0, −1, 0) + lado·0,9 − frente·0,3`, qualquer que seja o alvo.
   - Com o alvo acima do ombro ou cruzando o corpo, o plano do cotovelo vira. Daí o cotovelo de 5–10° (antebraço atravessando o braço) e o braço passando por dentro do tronco.
   - Não há limite de flexão, de elevação do ombro nem de torção.
3. **Alvos de mão em coordenadas absolutas do mundo, independentes do corpo.**
   - As chaves `mao0`/`mao1` são pontos fixos na cena.
   - Quando o corpo gira ou anda (`yaw`, `raiz`), a mão fica para trás e o braço estica, cruza o peito ou entra no tronco (P16, P31, P32).
   - Alvos fora do alcance esticam o braço até travar (P04, P28, P29), e ninguém detectava.
4. **Não há contato com objetos.**
   - A "pegada" no registro é só um ponto fixo e a curvatura dos dedos (`gesto 'segura'`).
   - A manopla gira, a mão não: não existe referencial do objeto nem orientação de palma.
   - A orientação da mão é deduzida do antebraço e sai arbitrária.
5. **Os pés estão presos à raiz, não ao chão.**
   - Mover a `raiz` arrasta os dois pés junto: o "pulo para trás" do P01 é um deslize de 29 mm/quadro.
   - Não há passos, transferência de peso nem equilíbrio.
6. **Interpolação.**
   - Cada chave é um smoothstep completo, então tudo **para** em cada chave.
   - Todos os membros mudam nos mesmos instantes, sem sobreposição, antecipação ou arcos (a mão anda em linha reta).
   - Chaves em t = 0 em planos tardios produzem interpolações longas e sem sentido.
   - Gestos (`string`) e chaves `null` viram degraus.
7. **O choque é um tremor de 6–8 Hz em todas as juntas** (raiz, yaw, mãos), somado a braços jogados para o alto. No vídeo isso lê como dança, não como uma contração breve. O P25 repetia o choque no presente.
8. **Rosto.**
   - Não há piscadas nem micromovimentos.
   - Olhos e cabeça usam o mesmo alvo ao mesmo tempo (peso fixo 0,6), e não há liderança dos olhos.
   - A pupila satura (×1,8 e corte) quando o alvo está fora do eixo.
   - Sem alvo, os olhos ficam fixos para a frente.
9. **A continuidade não é garantida.** Cada plano tem chaves próprias e independentes, e não há teste de pose no corte.
10. **Direção de atuação.**
    - Faltava motivação para vários gestos: braços erguidos no banho (P29), desenho no vidro (P32), segundo choque (P25).
    - Isso é decisão de roteiro de ação, não de técnica.

## 3. Conclusão

O rig precisa ser **reconstruído**. Ajustar chaves ou reduzir a velocidade não resolve as causas 1 a 5 e 8.

A modelagem (estilo, proporções, rosto) pode ser preservada: as malhas passam a ser filhas de ossos. Duas mudanças de geometria são necessárias:
- tronco articulado em duas partes (lombar e peito), com cobertura na junta;
- mãos com palma e dedos em hierarquia própria, para a pegada.
