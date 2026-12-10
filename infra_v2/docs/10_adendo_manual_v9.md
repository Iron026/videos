# 10. Adendo ao Manual de Produção — lições da prévia v9 do EP04 — **Parte 1 INCORPORADA no Manual 2.0 (05/12/2026)**

> Parte 1 incorporada com autorização do usuário (`manual/MANUAL_DE_PRODUCAO.md`, seções A1, A2, A4, A5, A10, A11; histórico em `manual/HISTORICO_ALTERACOES.md`). A parte 2 continua no projeto do EP04. O texto abaixo é o registro original.

O `MANUAL_DE_PRODUCAO.md` **continua valendo** como está; este adendo complementa a proposta de `08_proposta_atualizacao_manual.md` e só entra no Manual com a sua aprovação.

O adendo tem duas partes:
- **Parte 1:** regras gerais, que valem para qualquer episódio.
- **Parte 2:** particularidades do EP04, que ficam no projeto do episódio e **não** vão para o Manual.

---

## Parte 1 — Regras gerais (propostas para o Manual)

### G1. Ciência na tela é testada na tela, não só no storyboard
O erro da v8 (01:29–01:32) passou porque os testes conferiam os dados do storyboard (cabine > contrapeso, sentido de descida), mas nada ligava o que aparece na tela à dinâmica.

**Proposta**
- [ ] Todo plano que mostra massa, força, seta de movimento ou energia declara um bloco `fisica` (massas, carga, afirmação: `regeneracao`, `gravidade_favorece`, `equilibrio` ou `sem_afirmacao`). Plano sem o bloco reprova.
- [ ] **Coerência física**, testada por quadro:
  - as massas do bloco `fisica` batem com a carga desenhada;
  - o sentido das setas bate com o movimento real;
  - a afirmação é confirmada pelo modelo (P = F·v: regeneração sustentada ⇔ P(a = 0) < 0);
  - texto de energia aparece só onde a regeneração é afirmada.
- [ ] **Associação na tela**, testada nos quadros renderizados:
  - o ponto de ancoragem de um rótulo nunca cai dentro da projeção de outro objeto;
  - o texto cobre no máximo 15 % de outro objeto;
  - um valor que só faz sentido em comparação (ex.: massa do contrapeso) nunca fica sozinho na tela.
- [ ] **Controles negativos obrigatórios.** Cada regra científica tem pelo menos uma mutação que **deve** reprovar. Exemplos:
  - massas trocadas;
  - seta invertida;
  - rótulo que some antes do outro;
  - viagem equilibrada afirmando regeneração;
  - o caso real que falhou antes, congelado como arquivo.
  O controle conta só as falhas **novas** em relação à linha de base. Uma falha que já existia não faz o controle "passar".
- [ ] A física do acionamento tem testes próprios: massa, sentido, velocidade, aceleração, torque, potência, estado do motor e possibilidade de regeneração. O controle negativo principal: massas equilibradas em velocidade constante **não** regeneram.

### G2. Direção de arte: estilizado, limpo e consistente
- [ ] Sem mapas de ruído, manchas, poros, escovado em listras ou relevo por mapa de normais. No celular isso vira sujeira ou textura esticada.
- [ ] Textura só onde conta o material e dá escala (painéis, ladrilhos, tábuas): divisões grandes, variação de tom pequena, repetição sem emenda.
- [ ] Paleta única por episódio. Cores de **papel científico** (ex.: o âmbar do contrapeso) não se repetem em nenhum outro objeto.
- [ ] Metais acetinados (rugosidade média). Metal espelhado escurece sem ambiente rico.
- [ ] A camada de estilo é aplicada por cima dos materiais base, só na produção. Peças aprovadas antes continuam bit a bit iguais (regressão por SHA-256).
- [ ] Personagens:
  - cabeça levemente maior, rosto simples (olhos com brilho, sobrancelhas, sorriso), cores lisas e vivas;
  - membros com ≥ 18 segmentos radiais;
  - junta esférica onde dois membros de raios diferentes se encontram (cotovelo);
  - barra de roupa com vivo e folga sobre a calça (sem borda aberta serrilhada).
- [ ] **Mudou a arte, refaz a validação visual inteira.** Superfícies limpas revelam movimento que a textura suja escondia (juntas nítidas passando a > 3 %/quadro).

### G3. Legibilidade no celular
- [ ] Rótulos e valores maiores que o mínimo da área segura, com fundo semitransparente escuro (≈ 50 %) e contorno da linha mais grosso.
- [ ] Rótulo nunca sai da área segura: o texto desliza para dentro e a linha guia continua apontando para o objeto.
- [ ] Rótulo que encosta em seta ou peça é afastado **só naquele rótulo**, sem mudar o padrão.
- [ ] Todo quadro com texto é conferido: caixas fora da área segura, sobreposição entre rótulos e faixa de legenda.
- [ ] **A prévia tem de prever o definitivo.** Decisões de layout (lado do rótulo) são tomadas na escala do definitivo, nunca em pixels arredondados do perfil de prévia. Na v9 um rótulo que cabia com 2 px de folga na prévia trocava de lado no 1080 e caía sobre outro objeto.
- [ ] As conferências de texto rodam nos **dois** perfis (`ferramentas/rotulos_perfis.py`, camada 2): mesmo lado e posição; área segura, sobreposição, rótulo × outro objeto e rótulo × aviso no definitivo.
- [ ] Rótulo de massa ou de comparação é `fixo` (nunca troca de lado; sem espaço, desliza para dentro).
- [ ] Rótulo e aviso que se cruzam na horizontal têm folga vertical ≥ 1 % da altura: as pílulas passam da caixa do texto.
- [ ] Texto que desliza para dentro da área segura nunca passa por cima do **próprio ponto**: se cruzar o ponto na horizontal, fica a ≥ 2 % da altura dele. Na v9 o "motor como gerador" (S34) cobria o ponto e a alavanca vermelha.
- [ ] Objetos registram a caixa projetada **de cada peça**; a caixa única em close inclui o vazio entre peças finas e gera falso alarme. Mudança de medida nunca mexe no limite; o caso real que falhou continua reprovando (controle).

### G4. Sons sincronizados com a animação
- [ ] Passos, cliques e rodas são derivados **da própria animação** (pouso de cada pé, toque do dedo, intervalo de movimento), nunca digitados à mão.
- [ ] Um conferidor na camada 2 reprova se a animação mudar e a mixagem não acompanhar.
- [ ] Efeito pontual repetido (passos de uma pessoa) é nivelado **em grupo**, com as mesmas regras de perspectiva, teto e mascaramento de um efeito comum: os passos não variam de nível entre si.
- [ ] A gravação é conferida antes do uso:
  - saturação: 0 % das amostras acima de 0,98;
  - fundo ≥ 45 dB abaixo do evento;
  - sem tom contínuo (bipe).
  Gravação reprovada fica registrada como recusada, com o motivo.

### G5. Velocidade em tela e enquadramento
- [ ] Quadro rápido se corrige no movimento (trajetória mais longe da lente, passo mais calmo, giro mais lento, câmera mais lenta). **Nunca no limiar.**
- [ ] Pessoas que cruzam o quadro perto da câmera: trecho visível na rampa de desaceleração e caminho longe da lente.
- [ ] Objeto cortado na borda durante o plano inteiro (vaso, móvel): entra inteiro no quadro ou sai dele.
- [ ] Elementos urbanos com estado (semáforos) seguem a mesma simulação que move os carros.

---

## Parte 2 — Particularidades do EP04 (ficam no projeto, não no Manual)

### Ciência
- **Massas:** cabine vazia 1.000 kg; carga nominal 800 kg (2 paletes de 400 kg); contrapeso 1.400 kg.
- **Regeneração (S33–S35):**
  - cabine cheia de 1.800 kg descendo com o contrapeso de 1.400 kg subindo;
  - diferença de 400 kg → 3.924 N (ideal);
  - a 1 m/s: F = 3.524 N com atrito; P = −3.524 W; torque 881 N·m; elétrica ≈ −2.995 W.
- **Equilíbrio (S31):** 1.000 + 400 kg = 1.400 kg; não regenera em velocidade constante.
- **Câmera comum dos planos de massas** (`CAM_MASSAS`): lateral. A soma vai nos avisos; cada rótulo de total fica dentro da sua peça.
- **Controles congelados:** `ciencia/controles/viagens_previa_v8.json` (planos S26, S31, S33–S35 da v8).

### Arte
- `modelos/v2/estilo.js` (paleta e materiais) e `texturas_estilo.js`: aplicados só em `cenas.js` e `bancada.js`. A PoC V2 usa `base.js` sem a camada.

### Rótulos
- Formato do episódio: rótulos ×1,14, valores ×1,12, avisos ×1,16, fundo `rgba(14,18,34,0,52)`, contenção ligada.
- S25: "1.400 kg" com `afastar 0,4`.
- S26/S31/S33: rótulos de massa `fixo` (cabine à esquerda, contrapeso à direita). S33: total da cabine entra em 0,45 s.
- S22/S23: "sem contrapeso" aponta para o centro da cabine de cima e sobe acima do topo dela (`subir` 2,2); "com contrapeso" à direita da polia de baixo.
- S34: "motor como gerador" acima do motor (`subir` 5), longe do ponto e da alavanca.
- S11 (1ª aparição): "contrapeso" aponta para a parte acima do teto da cabine; o par sai em 0,62 s.
- Controle do ponto cego prévia × 1080: o estado do 1º render v9 reprova no perfil final (S26/S31 até 100 % do texto sobre a cabine) e passa na prévia.

### Ambiente
- Semáforos: ciclo de 26 s (`transito.js`); verde 0–11 s (rua 0) e 13–24 s (rua 1); amarelo nos 2 s finais de cada verde.
- Vaso do térreo no fundo do hall (x −3,7).

### Som
- `producao/som/sincronia.py --gerar | --conferir`.
- **Gravações usadas:**
  - passos: 613723 (sola de borracha), 415301 (interno) e 459964 (concreto);
  - rodas: 488128 (paleteira) e 877389 (carrinho);
  - botão: 331212.
- **Recusadas:** 138071 e 138060 (saturadas) e 138088 (fundo alto).

### Pessoas
- **S36:** o homem anda de 93,4 a 98,85 s; toca o botão em 99,38 s.
- **S43:** o homem sai por z ≈ 2,05; a mulher anda até 119,4 s.
- **S02:** giro de 1,0 s.
- **S14/S15:** a paleteira parte em 35,6 s.
