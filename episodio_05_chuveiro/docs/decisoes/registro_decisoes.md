# EP05 — registro de decisões técnicas e criativas (primeira entrega)

| # | Decisão | Motivo / evidência |
|---|---|---|
| D01 | Narração = upload `Ep._5.mp3` (SHA-256 `3e5b3542…cd27`, 146,991 s) | O nome informado ("ElevenLabs_2026-12-10T11_19_12_Will…mp3") não está entre os uploads. A duração é igual à informada. **Pendente: confirmação do proprietário** |
| D02 | Personagem próprio do EP05 (`modelos/personagem.js`) | O `pessoas.js` do EP04 é do episódio publicado (não alterar) e não tem rosto expressivo. Técnicas reaproveitadas (cápsulas, IK, determinismo), código novo. Nenhuma abstração compartilhada nova |
| D03 | Legenda usa a grafia do roteiro em "movimenta **um** mecanismo" | Whisper medium sem prompt ouviu "o"; com o roteiro como prompt, "um". **Pendente: escuta humana em 28,98–29,14 s** |
| D04 | Números nas legendas em algarismos (5.500; 24; 43; 34; 4 litros; 8) | Mesma regra do EP04 (substituições declaradas no storyboard) |
| D05 | Testes de cena com o motor oficial (`testes/rodar_teste.py`) | Nada copiado do motor; o teste usa as mesmas fábricas da produção |
| D06 | Diafragma (não pistão) | Roteiro oficial. Fica registrado que parte da linha usa pistão (`referencias/anatomia_chuveiro.md`) |
| D07 | Contatos com sobrecurso de mola: **fechados ⇔ deformação ≥ 0,85** | Reconstrução didática (não é dado do fabricante), declarada em `ciencia/modelo.json`, com teste e controle negativo. Permite seguir a narração ("o diafragma retorna" e depois "os contatos se abrem") com física coerente |
| D08 | Corrente (realce dos condutores) começa e termina **no instante** do contato | A verificação científica acusou, na v1, 2,2 s de contato fechado sem corrente (P08) e 0,1 s de corrente com contato aberto (P24) |
| D09 | O corte do chuveiro abre como tampa removida (desliza e sai pelo alto), sem transparência | No teste t02, a transição por transparência virou uma névoa branca |
| D10 | Fusões: 0,6 s no mesmo ambiente; 1,0 s entre ambientes de brilho diferente (banheiro ↔ estúdio); câmera parada durante a fusão | O verificador do render acusou salto em P02 (corr 0,910) e P11 (dif 10). **Os limites do verificador não mudaram** (Manual A6) |
| D11 | Verificação de velocidade da câmera no gerador do storyboard (≤ 0,6°/quadro de giro; ≤ 2 %/quadro de aproximação) | Evita descobrir os movimentos rápidos só no render (P02 tinha 2,25°/quadro) |
| D12 | Rede atômica: vibração de 3,5 a 6 rad/s (antes até 22) | Tremor estroboscópico quadro a quadro (render parou em P11 q1220) |
| D13 | Animatic só com a narração; som planejado por plano | Não sincronizar efeitos em cima de animação ainda não aprovada (Manual A5: efeitos derivados da animação) |
| D14 | Avisos de dramatização ("Corte ilustrativo", "Escala ilustrativa") **não** foram colocados | Preferência registrada no Ep. 02. **Pendente: confirmar para o EP05** (Manual Parte B) |
| D15 | Marca Lorenzetti não aparece; modelo genérico | Briefing ("não utilize logotipos sem necessidade") |
| D16 | Validação: proximidade mínima da câmera 0,15 m (padrão 0,5 m) | Closes reais de objetos pequenos (registro, mão). O near do motor é 5 mm; o limite só evita geometria cortada pela lente |
| D17 | Comparação 4 × 8 L/min: dois chuveiros IGUAIS, mesma potência; cor da água pela temperatura calculada (k = (T − 24)/(43,1 − 24)) | Experimento controlado (Manual Parte B) |
| D18 | Cena final: polegar em "Curta" e olho desenhado no vidro embaçado em "siga" | Chamada integrada à cena, sem vinheta (briefing). O traço é uma faixa escura translúcida: a "limpeza" do vapor sobre a parede branca não tinha contraste |
| D19 | Vapor rareia na linha de visão câmera → rosto (canal livre de 0,3 m + tamanho do sprite) | Prévia v2: no P16 o vapor velava o rosto justo nas expressões "curioso/entendeu" pedidas pela narração. Teste `testes/t09_veu` (vapor 0 × 0,6 × corrigido) |
| D20 | P05: a tampa sobe só até meio curso (`raioX` 0 → 0,5) em 2,56 s | Com o curso inteiro em 1,9 s a tampa andava 6,4 % da largura por quadro (verificação de velocidade em tela). Com meio curso, o interior já fica todo visível |
| D21 | P06: a mão já segura a manopla desde a fusão; só gira em "abre" | A mão entrando pela lateral, a 0,5 m da câmera, andava 11 %/quadro |
| D22 | P31 → P32 com pose contínua (chaves compartilhadas): polegar sobe 140,3–141,15 s, giro até yaw 1,3 em 1,15 s, desenho 142,7–145,95 s | No corte, a raiz saltava 23 cm e a mão direita surgia erguida; o polegar subia em 0,36 s (8,2 %/quadro) |
| D23 | P19 → P20 (corte só de painéis): câmera e aquecimento numa trajetória única, sem parar na emenda | A parada dupla de suavização em 92,26 s gerou quase congelamento e "padrão alternado de quadros repetidos" (camada 1) |
| D24 | Bermuda: perfil de revolução de baixo para cima (normais para fora); perfil do box 2 mm mais curto | De costas, a parede de trás da bermuda sumia e mostrava o topo das coxas (`testes/t08_bermuda`); o perfil vertical e o horizontal tinham 10 × 15 mm de faces coplanares |
| D25 | P16: a mão volta do registro por um caminho mais curto e mais lento; P15: recuo 10 % menor | 5,1 %/quadro no P16; 2,06 %/quadro de aproximação no P15 (critério interno 2 %) |
| D26 | P17–P20 (mesma cena, cortes só de painéis): UMA trajetória de câmera com interpolação LINEAR (`camera.curva = 'linear'`, só no `cenas.js` do EP05), espera de fusão compartilhada | Com suavização por trecho, a câmera parava em cada emenda: quase congelamento e padrão alternado de quadros repetidos em 92,3 s (v2) e depois em 86,1 s (v3). Infraestrutura compartilhada não foi alterada |
| D27 | Haste do atuador: topo 0,5 mm sob o diafragma (base igual) | Faces coplanares diafragma × atuador (5 × 5 mm). Folga e flecha do contato conferidas de novo (`testes/t04_mecanismo/medidas.json`: iguais ao esperado) |
| D28 | P32: polegar junto do rosto; volta da mão do vidro mais lenta | Na v3 o polegar saía cortado na borda esquerda (critério de aceitação "polegar em Curta"); 3,8 %/quadro na volta da mão |
| D29 | Quadro de distribuição: porta 4 mm menor em cima e embaixo | Faces coplanares caixa × porta junto da dobradiça (P27/P28, 154 × 100 mm) |
| D30 | Espelho estilizado (azul-acinzentado com dois reflexos desenhados, sem metal) | Saía preto (Manual A10: metal espelhado escurece sem ambiente rico). Não aparece nos planos do animatic; corrige a referência do banheiro |

## v6 — revisão estrutural da animação dos personagens (prévia v5 reprovada artisticamente)

| # | Decisão | Motivo / evidência |
|---|---|---|
| D31 | Rig reconstruído: esqueleto hierárquico (`modelos/rig.js`), malhas filhas dos ossos, IK de 2 ossos com polo e limites, pés plantados | Diagnóstico medido da v5 (`docs/v6/01_diagnostico.md`): cotovelo a 5–10°, antebraço dentro do tronco em até 147 de 171 quadros, pé deslizando 29 mm/quadro, braço travado fora do alcance |
| D32 | Atuação por partitura (`modelos/atuacao.js` + `producao/acoes.py` + `producao/sequencias.py`), função pura de t; o mesmo código nas cenas, nos testes isolados e nas métricas | O que se testa isolado é o que entra no episódio |
| D33 | Registro de 1/4 de volta (90°; antes 135°) e mão presa ao referencial da manopla | Um punho não acompanha 135° numa pegada só; com 90° a torção fica dentro do limite |
| D34 | Pegada com dedos para a parede e antebraço alinhado ao eixo do giro (girar = pronação/supinação) | A pegada "palma para a parede" pedia 107° de punho |
| D35 | P25 = **retomada** do incidente (tratamento de lembrança: sem cor, tom quente, moldura; ritmo 0,75; câmera fixa) | Pedido do proprietário: não representar um segundo choque no presente |
| D36 | P26: ele já saiu do box (toalha, chuveiro desligado), não toca no registro; gesto de "pare" em "interrompa" | Mostrar que interrompeu o uso sem voltar ao aparelho defeituoso |
| D37 | Final: banho tranquilo até o último quadro; positivo breve em "Curta" e aceno em "siga"; **sem desenho no vidro** nem símbolo | Pedido do proprietário |
| D38 | Câmeras dos planos com personagem reenquadradas (fonte única: `sequencias.CAMERAS`); "olhar para o espectador" mira a câmera do plano (ponto fixo) | Nova encenação; o alvo dinâmico saltava no corte |
| D39 | Marcas de frente no personagem (cós, cordão, umbigo) e toalha opcional | Frente e costas eram indistinguíveis nas vistas laterais (T02) |
| D40 | Testes métricos de animação + 19 controles negativos no plugin de validação (camada 2) | Pedido 6 do proprietário; tolerâncias em `docs/v6/03_testes_animacao.md` |
| D41 | Reflexo e contato com o próprio corpo são **declarados** na partitura (`reflexo`, `contatoCorpo`) e têm tolerâncias próprias | Diferenciar contato intencional de colisão indevida (pedido 6) |
| D42 | Transferência de peso contínua; braço solto acompanha a pelve; polo do cotovelo interpolado; correção de polo contínua | Saltos achados pelas métricas (pelve 15 cm, cotovelo 18–22 cm) |
| D43 | Prevenção de interpenetração com tronco ELÍPTICO (0,19 × 0,12 m) no rig e nas métricas | O cilindro de 15 cm acusava e empurrava errado |
| D44 | P16 reencenado: vira-se para a parede e usa a ação de registro validada (mão direita) | Fechar de lado com a mão esquerda punha o cotovelo na parede e no tronco (T05) |
| D45 | P27–P28: o profissional vira-se para o morador em "qualificado" (positivo em "Pronto!"); câmera do P28 mostra os dois | O giro anterior era para o lado oposto ao do morador (erro de ângulo achado pelo olhar incoerente) |
| D46 | Abertura: depois do choque ele RECUA (dois passos curtos para trás); o chuveiro fica à esquerda e a câmera à direita, sem girar o corpo. Câmera do P01 à frente-esquerda dele, dentro do box | Na encenação anterior via-se a nuca no toque e no fim do P01 (o rosto ficava do lado oposto à câmera) |
| D47 | P03 sem giro (câmera à frente dele); P04 com dois passos curtos e câmera fixa no ponto de vista do chuveiro (o rosto olhando para cima) | Nuca na câmera de P03/P04; a panorâmica do P04 ficava rápida com a espera da fusão |
| D48 | P16: câmera ao lado do box (perfil no registro, rosto de frente na água). P26: começa de frente para o espectador | Rosto de costas em 38 % e 49 % dos quadros (métrica nova) |
| D49 | Nos testes isolados a câmera de produção é avaliada no tempo da ação (`camera_tempo_acao`, só em teste) | Defeito do harness: a câmera ficava parada na última chave nas vistas que não eram a primeira |
| D50 | Início do choque suavizado **pelo movimento** (limite do render intacto): envelope sobe em 0,16 s (smoothstep); reação escalonada contração → rosto (+0,02 s) → mãos (+0,05/+0,1 s) com curva `sai`; clarão da pele leve (0,3) e contínuo, sem oscilar quadro a quadro | O render da prévia PAROU em P01 q14 (corr 0,842, dif 16,3): em close, a pele inteira mudava de tom num quadro e tudo começava no mesmo quadro |
| D51 | Marcha: a pelve segue um centro **contínuo** (cada pé conta da saída até 0,18 s após o pouso); no `mover`, o 2º pé só sai depois de o 1º pousar e o peso passa em volta da pisada; oscilação em passo = 60 % da de apoio | Medido (trilha da cabeça na tela): a pelve andava aos trancos (33 mm/quadro, parava, outro tranco) e os dois pés ficavam no ar 0,1 s; o render parou em P01 q23/q32/q33 |
| D52 | Alcance das pernas: a pelve baixa o necessário para os dois pés ficarem ao alcance (função contínua das posições) | Com a base larga no meio do passo lateral, a IK arrastava e levantava o pé plantado (5,2 mm/quadro; 10,5 mm), achado pela métrica de pés |
| D53 | Recuo do P01 em 1,0 s (antes 0,8 s); a panorâmica do P01 acompanha o recuo (0,95–1,65 s), com as mesmas posições inicial e final (o corte para o P02 não muda) | Em close, o recuo de 30 cm atravessava o quadro; janela escolhida medindo a trilha da cabeça na tela e o salto no render |
| D54 | P04 reenquadrado: câmera do alto, do lado do chuveiro, mais afastada e aberta (fov 58; cabeça, tronco e jato); olhar em "fria" desce só até 1,5 m (os olhos fazem mais que a cabeça); mão no queixo a 1,44 m; etiquetas "fria"/"quente" à direita (mesmo texto, tempo e âncora) | O render parou em P04 q374/q411; na inspeção, o close cortava a cabeça na borda, mostrava só o cabelo quando ele olhava para baixo, as etiquetas ficavam sobre a cabeça e a linha-guia cruzava o rosto. As métricas passavam: enquadramento ruim não é pego por "rosto em quadro" |
| D55 | P06 e P23 (registro): plano mais aberto e mais baixo (fov 54) e começo **com a ação em andamento** (a mão já a caminho do registro, visível; o plano abre em fusão); aproximação mais lenta. P16: giro de 1,0 s antes do alcance (antes 0,8 s junto com ele) | O render parou em P06 q570 (corr 0,833): no close, a mão de 55 cm surgia da borda em 0,45 s (18 % da tela por quadro). P16 q2128: giro de 72° e alcance ao mesmo tempo. Todos os planos com personagem foram renderizados isoladamente e passam |
