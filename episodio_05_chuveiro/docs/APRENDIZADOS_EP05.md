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
