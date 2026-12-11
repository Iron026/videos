# EP05 v6 — alterações estruturais: rig, atuação e encenação

O diagnóstico está em `01_diagnostico.md`. Todo o código é novo e do EP05: nenhum componente de terceiros, nenhuma alteração em `infra_v2/` nem nos episódios anteriores. A v5 está preservada em:
- `modelos/historico/personagem_v5.js`;
- `modelos/historico/expressoes_v5.js`;
- tag git `ep05-previa-v5`;
- `producao/saida/historico_v5/` (MP4 e quadros, fora do git).

## 1. Rig hierárquico — `modelos/rig.js`

- **Ossos em hierarquia.**
  - Cadeia do tronco e braços: raiz → pelve → lombar → peito → clavícula → braço → antebraço → mão.
  - Pernas: pelve → coxa → canela → pé.
  - Cabeça: peito → pescoço → cabeça.
  - As malhas são filhas dos ossos, então girar o tronco leva braços e cabeça.
- **Eixos anatômicos fixos por osso.** O osso corre em −y, +z é a face anterior e x é o eixo da dobradiça. A torção dos membros é sempre definida.
- **IK de dois ossos com vetor de polo** para braços e pernas.
  - O cotovelo e o joelho vão para o lado do polo.
  - O antebraço e a canela giram só na dobradiça (1 grau de liberdade).
- **Limites anatômicos.**

  | Articulação | Limite |
  |---|---|
  | Cotovelo | 0–145° |
  | Joelho | 0–150° |
  | Torção do antebraço | ±100° |
  | Desvio do punho | 75° |
  | Elevação do braço | 150° |
  | Cabeça | ±69° yaw, ±40° pitch, ±20° roll |

  - O alcance máximo é 98,5% do membro: o braço nunca trava esticado.
- **Orientação da mão.**
  - A orientação pedida (mundo) é decomposta em torção do antebraço (limitada) e desvio do punho (limitado).
  - A mão pode segurar um objeto com a palma e os dedos na direção certa.
- **Prevenção de interpenetração.**
  - O tronco é modelado como cilindro **elíptico** de 0,19 × 0,12 m: a largura e a profundidade reais do torno.
  - O alvo da mão é empurrado para fora do tronco.
  - Se o cotovelo ou o antebraço entram no tronco, o polo gira para fora de forma **contínua**, proporcional à penetração. Uma escolha discreta entre polos fazia o cotovelo saltar 22 cm (achado no T05).
- **Pés plantados no mundo.**
  - A perna é resolvida por IK até o tornozelo fixo; o pé fica plano, com o yaw do pé.
  - Postura relaxada com joelhos levemente flexionados: a perna sempre alcança o chão quando o peso se transfere.
- **Pureza.**
  - A pose é função só do estado pedido.
  - Defeito achado e corrigido: o olhar media a cabeça com a rotação do pescoço do quadro anterior.
  - Verificado por teste: mesma pose bit a bit em qualquer ordem de avaliação.

## 2. Personagem — `modelos/personagem.js` (v6)

- Mantidos o estilo, as proporções, as cores, o rosto (olhos, pálpebras, boca, sobrancelhas) e o cabelo em mechas da v5.
- **Tronco em duas partes** (abdômen na lombar, tórax no peito) para curvar sem quebrar. O topo do abdômen fica dentro do tórax, sem faixa de superfícies coincidentes.
- **Mãos.**
  - Palma, quatro dedos com **duas falanges** e polegar orientável.
  - Gestos: relaxada, aberta, segura, punho, polegar, apontar, esfrega.
  - Os gestos são **interpolados**; não há troca em degrau.
- **Marcas de frente para a leitura da silhueta:** cós mais escuro, cordão com laço e umbigo. No T02 frente e costas eram indistinguíveis.
- **Acessório opcional:** toalha nos ombros (P26–P28).
- **Cabeça e olhos com alvos independentes** (`olharCabeca` e `olhar`). A pupila satura suavemente (`tanh`).

## 3. Atuação — `modelos/atuacao.js` (função pura de t)

- **Partitura por personagem**, gerada em Python (`producao/acoes.py`, `producao/sequencias.py`). Ela contém:
  - postura, passos e corpo;
  - cabeça, olhar e mãos;
  - dedos e expressões;
  - choque, respiração, piscadas e contatos declarados.
- **Transições encadeadas.** Cada chave parte do valor corrente, o que dá sobreposição sem degraus. Curvas disponíveis:
  - `suave` (smootherstep): aceleração e desaceleração;
  - `sai`: chega devagar, para contato e pouso;
  - `rapido`: reflexo;
  - `antecipa` e `mola`.
- **Arcos.** A mão anda numa curva de Bézier afastada do eixo do corpo.
  - Em contatos e no recuo do choque, a trajetória é reta, para não arrastar na parede.
- **Contato com objetos.** O alvo da mão pode ser o referencial de um objeto (`modelos/objetos.js`, a manopla do registro). Enquanto houver contato, a mão acompanha o objeto.
  - A manopla gira 1/4 de volta (registro de 1/4 de volta; antes 135°, que um punho não acompanha numa pegada só).
- **Ação de registro** (`manipular_registro`, em 7 fases):
  1. olhar;
  2. aproximação em arco;
  3. contato desacelerado;
  4. dedos fecham;
  5. giro preso à manopla;
  6. soltura;
  7. saída reta e retorno.

  O estado do registro e da vazão sai **da mesma ação**: mão e manopla no mesmo instante.
- **Pés e peso.**
  - Os passos são explícitos (dois passos por deslocamento), com arco do pé.
  - A transferência de peso é **contínua**: a pelve vai sobre o pé de apoio. Antes, ao começar o segundo passo, o peso trocava de pé em degrau e a pelve saltava 15 cm.
  - O braço solto pende do corpo e acompanha a pelve.
  - **[revisão da prévia]** O centro do corpo é **contínuo**: cada pé conta para a pelve da saída até 0,18 s depois do pouso. Antes, a pelve seguia o ponto médio dos pés e andava aos trancos (33 mm/quadro, parava, outro tranco).
  - Nunca os dois pés no ar: o 2º pé sai depois de o 1º pousar; o peso passa ao pé que pousa em volta da pisada (35–60 % da duração). O 1º passo começa a levar o peso 0,25 s antes.
  - Em passo, a oscilação de peso é 60 % da de apoio (transferência dinâmica).
  - **Alcance das pernas:** a pelve baixa o necessário para os dois pés plantados ficarem ao alcance (base larga no meio do passo lateral). Sem isso, a IK arrastava o pé (5,2 mm/quadro).
- **Choque [revisão da prévia].** O envelope sobe em 0,16 s (smoothstep); a reação é escalonada: contração → rosto (+0,02 s) → mãos (+0,05 e +0,1 s), com curva `sai`. O clarão da pele é leve e contínuo, sem oscilar quadro a quadro. O render da prévia parava em P01 (corr 0,842): em close, a pele inteira mudava de tom e tudo começava no mesmo quadro.
- **Olhar.** Os olhos lideram e a cabeça segue com atraso.
  - Em mudanças grandes (> 45°), os olhos acompanham a cabeça, como numa pessoa (lideram só parte do caminho).
  - Há micro-sacadas pequenas.
  - "Olhar para o espectador" mira a **posição da câmera do plano**, um ponto fixo: o alvo não salta no corte.
- **Piscadas** determinísticas, a cada 2,4–4,6 s, também nas grandes mudanças de olhar e nunca durante o choque.
- **Respiração** (tórax e clavículas) e um balanço sutil do peso (ação secundária).
- **Choque.**
  - É uma **contração breve**: ombros sobem, o tronco recua, a cabeça encolhe, e há uma vibração pequena de 7 Hz.
  - Mais o reflexo de recolher a mão.
  - Não há tremor de corpo inteiro.
- **Expressões novas:** sereno (banho), alívio, confiante, atento. As transições são interpoladas, sem degrau.

## 4. Encenação por sequência (motivação de cada gesto)

| Planos | Ação v6 | Motivação |
|---|---|---|
| P01 (0–3,27) | Banho natural (ensaboa o peito, rosto na água, olhos semicerrados); a mão esquerda já vai ao registro para ajustar a água, encosta → **choque** (contração breve + reflexo da mão); ele **recua** dois passos curtos, saindo da água, olha a mão, sacode o formigamento, olha o chuveiro (à esquerda) desconfiado e balança a cabeça em "não começou muito bem". Câmera à frente-esquerda dele: o rosto fica visível no toque e na reação | Banho antes do incidente; surpresa, contração, afastamento, preocupação (pedido 5) |
| P02–P05 (3,28–18,34) | Olha o jato em "Água" e sobe o olhar aos fios em "eletricidade"; aponta o chuveiro com a mão do lado dele em "aparelho?"; em "Parece…" fala com o espectador (câmera à frente dele, sem giro) e dá de ombros em "não é?"; em "Mas como…" dá dois passos curtos em direção ao chuveiro (fora da água) e observa: mão no queixo, outra na cintura, cabeça inclinada — câmera no ponto de vista do chuveiro, o rosto olhando para cima; acompanha a água descendo em "fria" e volta em "quente"; olha o espectador em "segundos?" | Curiosidade convincente; olhar no objeto real; cabeça e olhos coerentes |
| P06 (18,34–21,09) | Diante do registro: antecipação, alcance, pegada, giro de 1/4 de volta em "abre", soltura e retorno. Olha a água que começa a cair | Interação completa mão-registro (pedido 5) |
| P16 (69,42–75,1) | No banho, vira-se para a parede e fecha parte do registro com a **mesma ação validada** em "diminui"; volta-se, sente a água na palma, curioso; entende em "quente?". Câmera ao lado do box: perfil no registro, rosto de frente na água | Ajuste real da vazão, ligado ao objeto e à narração |
| P23 (108,88–110,9) | A mesma ação, fechando em "fecha" | Sistema de contato reutilizado |
| P25 (117,18–121,4) | **Retomada** do incidente do início, com tratamento de lembrança: sem cor, tom quente, vinheta e moldura, câmera fixa, ritmo 0,75 | Não é um segundo choque no presente |
| P26 (121,4–123,77) | Ele **já saiu** do box (toalha, chuveiro desligado; não volta a tocar no registro), de frente para o espectador, preocupado; em "interrompa" estende a palma ("pare") e balança a cabeça | Mostrar que interrompeu o uso |
| P27–P28 (123,76–128,77) | O profissional confere com o testador, sem tocar em fios nem ensinar procedimento. Em "qualificado" vira-se para o morador e acena; em "Pronto!" faz o positivo. O morador acompanha preocupado e então sente alívio: ombros caem, solta o ar, sorri e solta a toalha | Postura e interação entre os dois, com contato visual |
| P29–P32 (128,76–146,93) | Banho tranquilo: ombros relaxados, olhos semicerrados, sorriso, respiração lenta; ensaboa peito e barriga. Em P31 olha a luz, a torneira e o espelho e sorri. Em P32, positivo breve em "Curta" e aceno em "siga", e volta ao banho até o **último quadro** | Alívio e conforto; sem braços erguidos; sem desenho no vidro nem símbolo do canal |

**Câmeras** dos planos com personagem: fonte única em `producao/sequencias.py:CAMERAS`. Reenquadradas para a nova encenação, com o rosto voltado para a câmera nos momentos de expressão (métrica nova): P01, P03, P04, P06, P16, P23, P25, P26, P28 e P29–P32. Os rótulos e painéis não mudaram.
