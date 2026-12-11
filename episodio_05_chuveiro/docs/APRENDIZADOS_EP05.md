# EP05 — aprendizados (em andamento; primeira entrega: animatic)

Formato: problema → causa → solução → prevenção. Só o que vale para outros episódios.

1. **Fusão entre ambientes de brilho diferente quebra o verificador do render.**
   - Problema: a dissolução de 0,6 s entre o corte (estúdio escuro) e a escala atômica gerou 10 níveis de diferença por quadro, e o render parou (P11).
   - Causa: numa dissolução, a diferença por quadro é a diferença total dividida pelo número de quadros da fusão.
   - Solução: fusões de 1,0 s entre ambiente claro e escuro; 0,6 s no mesmo ambiente.
   - Prevenção: a regra fica no gerador do storyboard. O limite do verificador NÃO muda.
2. **Câmera durante a fusão soma movimento à dissolução.**
   - Solução: a câmera do plano que entra fica parada durante a fusão.
   - Prevenção: o gerador insere automaticamente a chave de espera.
3. **Medir a velocidade da câmera ANTES do render.**
   - Prevenção: o gerador amostra as chaves com a mesma interpolação do motor e acusa giro > 0,6°/quadro ou aproximação > 2 %/quadro. Achou o P02 (2,25°/quadro) sem gastar render.
4. **Chave `null` em pose é degrau.**
   - Problema: soltar o braço com `null` fez o braço cair num quadro (P30).
   - Prevenção: só interpolar até uma pose numérica.
5. **Objeto em primeiro plano perto da lente gera salto mesmo com movimento lento.**
   - Problema: braços erguidos sob a câmera (P30).
   - Solução: reenquadrar para que nada se mova junto à lente.
6. **Vibração "térmica" rápida vira tremor estroboscópico.**
   - Problema: até 22 rad/s a 30 qps, os íons trocavam de lugar a cada quadro.
   - Solução: 3,5–6 rad/s, com amplitude crescendo com a agitação.
7. **A ciência na tela tem de ser verificada quadro a quadro, nos dois sentidos.**
   - A verificação pegou corrente com o contato já aberto (P24, 0,1 s) e contato fechado sem corrente (P08, 2,2 s).
   - Solução: a energia é um degrau calculado no instante em que a deformação cruza o limiar (função `cruza`), e a regra vale nos dois sentidos.
8. **Vazão nunca maior que a abertura do registro.** As chaves de registro e de vazão ficam iguais ao abrir e ao fechar.
9. **Traço "limpo" no vapor precisa de contraste.**
   - Problema: revelar a parede branca atrás do vidro não aparece.
   - Solução: o traço do dedo é uma faixa escura translúcida.
10. **Gerador com edição por substituição de texto:** comentário inserido no meio da linha comentou o resto dela, e aconteceu duas vezes. Prevenção: depois de cada edição, rodar o gerador antes de seguir.
11. **`validar.py` não roda com `python -I`**, porque importa `visuais.py` da própria pasta.
12. **Reexecutar `montar.py` ou `validar.py` na PoC sobrescreve arquivos versionados.** Restaurar com `git checkout` depois do teste.
13. **Não alterar `storyboard_resolvido.json`, `cenas.js` ou os modelos durante um render.** O motor os relê a cada bloco, e o manifesto registraria um estado que não é o desenhado.
14. **Perfil de revolução (`LatheGeometry`) listado de cima para baixo vira as normais para dentro.**
    - Problema: de costas, a bermuda "abria dois furos" e mostrava o topo das coxas; de frente parecia normal.
    - Causa: com as normais para dentro, a parede mais próxima da câmera é descartada e só a do fundo aparece.
    - Prevenção: perfil sempre de baixo para cima; personagem testado também DE COSTAS e de lado (`testes/t08_bermuda`).
15. **Vapor translúcido na frente do rosto apaga a expressão.** Sprites de vapor rareiam na linha câmera → rosto (função pura de t).
16. **Suavização dupla concentra a velocidade.** A tampa usa smoothstep interno sobre a chave já suavizada: o pico chega a 2,25× a média. Medir a velocidade em tela, não só a duração.
17. **Corte na mesma cena exige pose contínua.** Chaves de pose compartilhadas entre os dois planos (P31 → P32); conferir raiz, mãos e olhar no quadro do corte.
18. **Chave em t = 0 num plano tardio** interpola desde o início do vídeo: na prática vale a última chave (P16 yaw, P27, P28). Conferido sem efeito visual; preferir chaves no tempo do próprio plano.
19. **Emenda com parada dupla** (fim de uma suavização + início de outra) gera quase congelamento e é acusada como padrão alternado de quadros repetidos. Em corte só de painéis, manter uma trajetória única.
20. **Diagnóstico de velocidade por bloco** (`visuais.velocidade_tela` por par de quadros): mostra QUAL objeto anda rápido (braço, mão, tampa) antes de mexer no movimento.
21. **Cortes na mesma cena com câmera em movimento: trajetória única e velocidade constante.** Suavização por trecho faz a câmera parar em cada emenda; o problema "pula" para a próxima emenda se só uma for corrigida (P19→P20, depois P18→P19).
22. **Auditar o quadro, não só o número.** Os testes passaram com o polegar cortado na borda e o rosto velado pelo vapor; só a folha visual mostrou.

## v6 — animação dos personagens

23. **Medir a animação antes de olhar.** Um medidor em Node com o mesmo código das cenas avalia todos os quadros em segundos. Ele achou cotovelos na parede, penetrações, saltos de pelve e polos que pulavam, antes de qualquer render.
24. **Personagem tem de ser rig hierárquico.** Cápsulas soltas no mundo deixam a torção indefinida, não acompanham o tronco e não têm limites.
25. **Alvos de mão no referencial certo:** do corpo para gestos, do objeto para contato. Nunca pontos fixos do mundo para um corpo que se move.
26. **Escolha discreta vira salto.** Toda decisão do rig (polo, apoio, alvo) tem de ser contínua no tempo.
27. **Pureza testada:** a mesma pose em qualquer ordem de avaliação. Achou estado herdado (pescoço) que só aparecia fora de ordem.
28. **Controles negativos testam o próprio teste.** Três métricas minhas estavam erradas (comparação com o pedido, NaN, controle fraco).
29. **Vistas de teste não podem mudar a ação.** "Olhar para a câmera" usava a câmera do teste. O alvo tem de ser da produção (ponto fixo).
30. **Retomada de um evento:** reapresentar o trecho em tempo de origem com tratamento visual, e não repetir o evento no presente.
31. **Comentário `//` no meio da linha** voltou a comentar o resto dela (controles_negativos.mjs). Prevenção: em edições automáticas, usar `/* */`.
32. **A verificação de salto do render é um bom detector de animação ruim em close.** As três paradas do P01 eram defeitos reais (clarão oscilando, reação toda no mesmo quadro, pelve aos trancos), não falsos positivos. Medir a trilha na tela (NDC por quadro) antes de mexer.
33. **Passo realista tem restrições físicas que a IK não impõe sozinha:** nunca os dois pés no ar; transferência de peso em volta da pisada; a pelve baixa quando a base alarga. Sem isso, a perna estica além do alcance e arrasta o pé plantado.
34. **Escalonar a reação** (contração → rosto → mãos) é sobreposição de ação e também tira o "salto de imagem" de um quadro.
35. **Formato vertical + 30 qps + plano próximo = gesto humano normal estrobosca.** No P01, 3 % da largura são ~2 cm por quadro. Planejar a encenação para o enquadramento: plano mais aberto, gestos escalonados, deslocamentos em dois tempos.
36. **Medir antes de mexer na câmera.** Ajustes finos de panorâmica só trocavam quais bordas passavam do limite; a solução veio da ação (recuo em dois tempos, lado da mão, ordem braço→giro).
37. **Descontinuidade de velocidade entre chaves** (uma curva que termina parada seguida de outra que começa rápida) é tranco real. Trechos encadeados de uma mesma ação: `suave` → `suave`.
38. **Viradas grandes do olhar em duas etapas** conciliam giro suave e coerência dos olhos.
39. **Comentário no fim de linha em Python** também engoliu código (`; P.dedos(...)` depois de `#`). Prevenção: comentário só depois do último comando da linha.
40. **Conferir a gravação com o MESMO detector de cliques do validador antes de escolher.** A água 237393 passou na conferência de saturação e tom, mas tinha milhares de transientes tipo clique; o validador só acusou na montagem.
41. **Busca no Freesound: poucas consultas, poucas por consulta.** Com limite de requisições, ~10 min por papel; 1–2 consultas × 3 sons resolvem.
42. **Etiquetas dizem a origem:** 'synth', 'DSGN', 'designed', 'game', 'sci-fi' = sintético ou de jogo — recusar já na lista.
43. **Detalhe novo muda a validação da imagem:** bicos escuros em movimento e filetes com verniz passaram a estroboscopar; movimento interno lento demais caiu no padrão de quadro repetido. Rodar o detector nos planos afetados antes do episódio inteiro.
44. **Nome de peça é contrato com os testes:** a validação mede `ponte_contato`, `contato_fixo` e `diafragma` pela geometria exportada; o acabamento entra em peças com outros nomes, e as cotas medidas não mudam.

45. **"38/38" não basta para o som: ler a camada 4.** O validador só informa a inteligibilidade (voz − resto no celular), mas o Manual A5 exige p5 ≥ 10 dB e nenhuma palavra < 10 dB. Atribuir cada palavra mascarada a uma camada (música × efeitos) antes de mexer; ajustar só quem mascara. A música a ~20 LU abaixo da voz na média ainda mascara palavras curtas nos picos do piano: o abaixamento na banda da voz resolve melhor que baixar a música toda.
46. **Vazão no modelo ≠ água na mixagem.** Derivar o som do estado físico garante sincronia, mas a PRESENÇA de um som é decisão de direção (o que a imagem mostra, o foco da frase). Separar as duas coisas: o estado diz QUANDO; uma tabela por plano diz SE e POR QUÊ.
47. **Loudness integrada não mede sons curtos.** BS.1770 usa blocos de 400 ms: abaixo disso o ebur128 devolve ≈ −70 LUFS e qualquer regra de ganho baseada nela explode. Completar o som curto com silêncio até ≥ 0,6 s faz a medida virar a loudness do bloco do evento.
48. **Nivelar um susto por palavra, não por janela.** O pior caso em janelas de 100 ms deixava o choque inaudível (as caudas de palavra mandavam); o critério do Manual é por palavra — o choque pode aparecer no intervalo entre «Opa!» e «Esse».
49. **Estender música por frases equivalentes.** Similaridade espectral + croma por batida acha saltos de 2 em 2 compassos; alinhar por correlação do envelope e conferir o pulso através da emenda. Registrar quantas vezes cada região toca: "no máximo duas vezes" estava errado na primeira redação (uma região toca três).
50. **Auditoria de ritmo precisa de critério estrito.** Contar qualquer deriva de câmera como "mudança" dá zero trechos parados até na versão criticada; só corte ou mudança real de enquadramento (≥ 4° ou ≥ 12 %) revelou os 7 trechos > 5 s.
51. **Demonstração física coerente também no tempo.** Recipientes presentes desde o início com jatos caindo e nível parado seriam um erro físico; entrar no corte, já com as vazões estabelecidas, resolve sem tocar na narração.

## v9 — auditoria final e continuidade

52. **"Corte" dentro da mesma cena técnica é quase sempre um salto.** Dividir um plano para variar a imagem cria cortes com troca de lado e de escala (razão 30–155× o movimento vizinho). A solução que preserva a variedade é uma trajetória contínua compartilhada pelos planos (Hermite/Catmull-Rom com velocidade contínua) — os planos continuam para textos e tempos, mas o corte some.
53. **A interpolação de câmera tem de ser UMA só fórmula em todo lugar:** motor (cenas.js), verificador de velocidade, cálculo de distâncias do som e auditoria. Implementar a curva nova nos quatro de uma vez.
54. **Limite de visibilidade no modelo vira piscada quando a animação o toca de passagem.** `visible = corte < 0,98` + chave que vai a 1,0 e volta sem pausa = 7 quadros sem a tampa. A animação nunca deve tocar um limite discreto do modelo; ou o modelo deve usar opacidade contínua.
55. **Defeito determinístico de um quadro só: re-renderizar isolado antes de teorizar.** O sumiço da água no recipiente se repetiu bit a bit; a primeira hipótese (compilação do véu) caiu com um experimento de 10 s.
56. **Transparência sobre um piso de sombra que grava profundidade + superfície coplanar = z-fighting dependente do ângulo.** Afastar 5 mm e desligar `depthWrite` do piso sob objetos transparentes.
57. **Estados físicos em degrau podem ter representação visual em rampa curta**, causal e começando no instante exato: a física continua validada pelo estado, e a imagem não pisca.
58. **Com o corte invisível, textos precisam de saída própria**: fade antes do limite ou continuidade no plano seguinte; senão somem no meio do movimento.
59. **Disco:** o render guarda os quadros obsoletos em `_descartados` (24 GB acumulados em 8 versões). Medir antes do definitivo.
60. **O detector de velocidade é mais sensível em 1080 que na prévia 540.** Um gesto que passava na prévia (0 quadros) acusou no definitivo. Antes do definitivo, rodar o detector em amostras 1080 dos planos com gestos amplos — e corrigir pelo movimento (duração e amplitude), nunca pelo limite.
