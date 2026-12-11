# EP05: aprendizados consolidados (para os próximos episódios)

Síntese dos 59 itens de `docs/APRENDIZADOS_EP05.md`, que traz cada um com causa e evidência, agrupados pelo que muda na prática. O EP05 foi o piloto da `infra_v2`, de v1 a v9.

## 1. Imagem e continuidade

- **Medir antes de renderizar.** Velocidade de câmera (≤ 0,6°/quadro, ≤ 2 %/quadro), animação dos personagens e geometria da ciência são medidas com o mesmo código do motor, em segundos; o render serve para confirmar (itens 3, 20, 23).
- **Uma só fórmula de interpolação em todo lugar:** motor, verificadores, som e auditoria (53).
- **Na mesma cena, trajetória contínua, não corte.** Dividir planos para dar variedade cria saltos; uma trajetória contínua compartilhada preserva a variedade sem o salto (19, 21, 52).
  - Cortes de verdade só quando mudam a informação: troca de cena, olhar, montagem nova, lembrança.
- **Fusões:** 1,0 s entre ambientes de brilho diferente; câmera parada durante a fusão (1, 2).
- **Limites discretos do modelo** (visibilidade, estados booleanos) viram piscadas quando a animação passa por eles. Use opacidade e nível contínuos, ou mantenha a animação longe do limite (54, 57).
- **Transparências:** z-fighting com piso de sombra e faces coplanares dependem do ângulo. Afaste as superfícies e desligue `depthWrite` onde há transparência (14, 56).
- **Estroboscopia:** em vertical a 30 qps, 3 % da largura por quadro é pouco. Planeje a encenação para o enquadramento e resolva pelo movimento, nunca afrouxando o limite (6, 35, 43).
- **Auditar o quadro, não só o número:**
  - análise temporal de todos os quadros (saltos isolados, quadros repetidos);
  - folhas densas;
  - re-renderização isolada do quadro suspeito (22, 55).

## 2. Personagens

- **Rig hierárquico com IK** e alvos no referencial certo: corpo para gestos, objeto para contato (24, 25).
- **Toda decisão do rig contínua no tempo;** pureza testada em qualquer ordem de avaliação (26, 27).
- **Marcha com restrições físicas:** nunca os dois pés no ar; peso em volta da pisada (33).
- **Controles negativos testam o próprio teste** (28).

## 3. Ciência

- **Estado físico em degrau, conferido nos dois sentidos** (corrente ⇔ contato); a representação visual pode ter rampa curta e causal (7, 57).
- **Demonstrações validadas matematicamente antes de entrar,** com controles negativos (recipientes: volume = vazão × tempo, razão das alturas constante) e coerentes no tempo (51).
- **Revisar o que a imagem SUGERE, além do que afirma:** o seletor mudando com água correndo sugeriria um uso errado (D91).

## 4. Som

- **Presença é decisão de direção; o tempo vem do estado.** Vazão no modelo não é água na mixagem (46).
- **Inteligibilidade por palavra (Manual A5),** com atribuição por camada antes de mexer. Ajustar só quem mascara; automação local para eventos pontuais (45).
- **Loudness integrada não mede sons < 400 ms:** complete com silêncio até ≥ 0,6 s (47).
- **Susto nivelado por palavra,** no intervalo entre falas (48).
- **Música estendida só com frases equivalentes,** sem mudar a velocidade. Registrar quantas vezes cada região toca (49).
- **Gravações:**
  - conferir com o MESMO detector de cliques do validador;
  - as etiquetas dizem a origem ('synth', 'DSGN', 'game' = recusar) (40, 42).

## 5. Processo

- **Nada de mudar storyboard, cenas ou modelos durante um render** (13): interromper, mudar e retomar pelo manifesto.
- **Disco:** quadros obsoletos se acumulam em `_descartados` (59).
- **Edições automáticas:** comentário no meio da linha engole código. Use comentário só depois do último comando (10, 31, 39).
- **Licenças:** a trilha da Pixabay tem **Content ID registrado**. Guarde o **certificado de licença** antes de publicar.
