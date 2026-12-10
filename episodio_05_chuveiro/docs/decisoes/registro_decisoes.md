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
