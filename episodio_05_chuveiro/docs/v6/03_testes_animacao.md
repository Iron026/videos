# EP05 v6 — testes de animação dos personagens

O medidor `testes/v6/metricas/medir.mjs` roda em Node e usa o **mesmo código das cenas**: `personagem.js`, `rig.js`, `atuacao.js` e `objetos.js`. Ele avalia **todos os quadros** de todos os planos com personagem:
- nos testes isolados: `bash testes/v6/metricas/medir_teste.sh Tnn_nome`;
- na produção: o plugin de validação (camada 2) o chama sobre `storyboard_resolvido.json`.

Os testes **não** medem naturalidade nem qualidade artística: isso é da revisão humana.

## Métricas e tolerâncias (justificativa)

| Métrica | Tolerância | Justificativa |
|---|---|---|
| Comprimento dos membros (ombro-cotovelo, cotovelo-punho, quadril-joelho, joelho-tornozelo) | ±1 mm | Ossos rígidos: qualquer variação é defeito do rig |
| Flexão do cotovelo e do joelho, medida pela **geometria** | ≤ 145° e 150° (+0,5°) | Limites anatômicos usuais; medidos nos pontos, sem confiar no diagnóstico do próprio rig |
| Desvio do punho pedido | ≤ 75° | Extensão/flexão do punho com folga; acima disso a mão fica "quebrada" |
| Alvo de mão fora do alcance | ≤ 2 cm | Alvo inalcançável = braço esticado até travar (defeito medido na v5) |
| Contato mão-objeto (punho × pegada no referencial do objeto) | ≤ 5 mm | Abaixo de 1 px na prévia, na distância dos closes |
| Orientação da mão na manipulação (× orientação calculada do **objeto**) | ≤ 6° | Rotação perceptível só acima de ~5–10° |
| Mão/antebraço dentro do tronco (elíptico, 0,19 × 0,12 m) | ≤ 1,0 cm; contato declarado ≤ 2,5 cm | Contato intencional com o próprio corpo (ensaboar) encosta; colisão indevida não |
| Mão dentro da cabeça | ≤ 0,5 cm (fora de contato declarado) | Diferencia "tocar" de "atravessar" |
| Corpo × parede do box (raio real de cada parte) | ≤ 0,5 cm | Superfície rígida |
| Pé plantado: deslize / altura | ≤ 1 mm/quadro; ≤ 1 mm | Pé apoiado não se move (defeito "pé desliza" da v5: 29 mm/quadro) |
| Equilíbrio: pelve projetada × linha entre os pés | ≤ 8 cm além de 4 cm | Base de apoio de quem está de pé |
| Salto de pose por quadro (mãos, cotovelos, cabeça, pelve, joelhos) | ≤ 8 cm/quadro (2,4 m/s); reflexo declarado ≤ 15 | Movimento rápido mas contínuo a 30 qps; reflexo do choque é intencionalmente rápido |
| Continuidade no corte (mesma cena): pose do plano anterior avaliada no MESMO instante × deste | ≤ 2 cm | Isola descontinuidade de dados do movimento natural |
| Mudança de expressão por quadro (sorriso, boca, sobrancelhas) | ≤ 0,15; reflexo ≤ 0,5 | Transições de 0,4–0,7 s; susto declarado pode ser abrupto |
| Olhar: alvo fora do cone de 55° à frente da cabeça | ≤ 0,3 s seguidos | Olho alcança cerca de 35–40° de rotação; além disso a cabeça tem de seguir |
| Tempo sem piscar | ≤ 6 s | Piscar a cada 2–6 s; acima disso o rosto "congela" |
| Rosto em quadro (planos marcados) | 0 quadros fora | Expressão pedida pela narração tem de ser vista |
| Gesto "mostrado" (positivo, apontar, "pare") dentro da área segura | 0 quadros fora | Área segura x 6–94 %, y 6–86 % (acima das legendas) |
| Rosto de costas para a câmera (planos marcados): ângulo câmera × frente da cabeça > 100° | ≤ 25 % dos quadros do plano | Acrescentado na inspeção visual: "rosto em quadro" não garante rosto VISÍVEL (P01, P03, P04, P16 e P26 mostravam a nuca no momento da expressão) |
| Silhueta: gesto sobre o tronco | aviso | Leitura do gesto; não reprova |
| Pureza: 3 quadros por plano reavaliados após um quadro distante | diferença 0 | O motor renderiza fora de ordem e em paralelo |

## Controles negativos

Arquivo: `testes/v6/metricas/controles_negativos.mjs`. Resultado: **19/19 reprovaram**.

Cada defeito é introduzido de propósito e precisa ser reprovado pela métrica correspondente:
1. membro esticado 3 cm;
2. cotovelo dobrado além do limite;
3. alvo 50 cm fora do alcance;
4. pegada deslocada 2 cm;
5. mão girada 20° na manipulação;
6. braço atravessando o tronco;
7. mão dentro da cabeça;
8. corpo na parede;
9. pé deslizando;
10. pé fora do chão;
11. pelve fora da base;
12. salto de 30 cm num quadro;
13. troca brusca de expressão;
14. olhar para trás da cabeça;
15. sem piscar;
16. gesto fora da área segura;
17. rosto fora do quadro;
18. salto de 30 cm no corte;
19. estado herdado entre quadros (impureza).

Três métricas tinham defeitos meus, achados pelos próprios controles e corrigidos:
- a orientação era comparada com o *pedido* (não com o objeto);
- a distância ponto-segmento do equilíbrio dava NaN;
- o controle de pureza não simulava um estado herdado de verdade.

## Testes isolados (vistas frontal, lateral, três quartos e a câmera de produção)

| Teste | Sequência | Métricas |
|---|---|---|
| T01 | Postura neutra, respiração, piscar, olhar | PASSOU |
| T02 | Alcance e manipulação do registro (abre, P06) | PASSOU |
| T02b | Fechar o registro (P23) | PASSOU |
| T03 | Reação ao choque (P01) | PASSOU |
| T03b | Retomada (P25) + interrupção do uso (P26) | PASSOU |
| T04 | Olhar e curiosidade (P02–P04) | PASSOU |
| T05 | Ajuste da vazão (P16) | PASSOU |
| T06 | Movimentação do eletricista (P27–P28) | PASSOU |
| T07 | Interação entre personagens (P27–P28) | PASSOU |
| T08 | Banho feliz (P29–P31) | PASSOU |
| T09 | Chamada para curtir e seguir (P32) | PASSOU |
| T10 | Continuidade entre planos (produção: 6 cortes na mesma cena) | 0,00 cm em todos |

Para cada teste há um MP4 por vista (`clipes/`) e uma folha temporal (`folha_*.jpg`). As vistas de teste ocultam a parede do fundo quando ela ficaria entre a câmera e o personagem.

## O que os testes pegaram na construção (antes de qualquer render do episódio)

- **Pegada:** a pegada "palma para a parede" exigia 107° de punho. Foi trocada pela pegada com o antebraço alinhado ao eixo do giro.
- **Paredes:** cotovelos dentro da parede (P01, P16); com isso, a encenação foi refeita.
- **Mão no tronco:** esfregar o braço oposto afundava o antebraço no peito. Trocado por ensaboar o próprio peito.
- **Olhar:**
  - olhar de 126° para trás;
  - o olhar para a câmera "andava" com a câmera do teste.
- **Saltos de pose:**
  - salto da pelve no 2º passo (peso em degrau);
  - salto de cotovelo por escolha discreta de polo;
  - mão "empurrada" para o centro do corpo (defeito no vetor auxiliar do rig);
  - giro de 135° em 0,75 s (P26).
- **Pureza:** pose dependente do quadro anterior (rotação do pescoço herdada).
- **Encenação:** o eletricista girava para o lado oposto ao do morador.
- **Postura:** braço "solto" com as mãos na cintura (visto no T01: alvo alto e cotovelo para fora).
- **Câmera nos testes:** nas vistas de teste a câmera de produção ficava parada na última chave, porque o motor a avaliava no tempo do storyboard de teste. Corrigido: ela passa a ser avaliada no tempo da AÇÃO, no motor e no medidor. A produção não era afetada.
- **Inspeção visual das folhas (o que as métricas não viam):**
  - nuca para a câmera no toque do registro (P01), no giro (P03), na aproximação (P04), no ajuste (P16) e no início do P26;
  - mão de ensaboar à altura do queixo;
  - o "pare" lido como "mãos ao alto".
  Todos foram reencenados ou reenquadrados, e a métrica de rosto de costas foi criada.
