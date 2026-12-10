# Anatomia do chuveiro elétrico — referências e decisões de reconstrução (EP05)

Pesquisa feita em 10/12/2026 antes da modelagem. **A reconstrução interna é FUNCIONAL e DIDÁTICA** (briefing): não apresenta
dimensões nem configurações industriais da Lorenzetti Maxi Ducha Ultra como oficiais. Sem logotipos.

## O que as fontes confirmam (princípio de funcionamento)
- A água que entra no corpo do chuveiro cria pressão e move um **diafragma** (em modelos mais novos, um **pistão**); um contato
  preso ao diafragma toca o contato fixo e fecha o circuito. Fechar o registro reduz a pressão, o diafragma volta e a corrente é
  interrompida. [GREF/USP — eletro07](https://fep.if.usp.br/~profis/arquivo/gref/eletro07-2.pdf);
  [Canaltech](https://canaltech.com.br/produtos/quem-inventou-o-chuveiro-eletrico-217919/);
  [Olhar Digital](https://olhardigital.com.br/2024/04/17/reviews/quem-inventou-o-chuveiro-eletrico/)
- A corrente atravessa uma **resistência metálica**, que aquece e transfere calor à água (efeito Joule).
  [Engenharia 360](https://engenharia360.com/como-funciona-a-resistencia-de-chuveiro/)
- Nos modelos de duas temperaturas (verão/inverno), a resistência é dividida em trechos e o **seletor** muda os pontos de contato
  ligados. [CPS — dual resistor](https://ric.cps.sp.gov.br/bitstream/123456789/28372/1/eletromecanica_2024_2%c2%basemestre_mariosergio_dualresistor.pdf)
- Trocar o seletor com o chuveiro ligado provoca faíscas nos contatos e desgasta a peça (por isso a animação troca o seletor com
  a água correndo SEM faísca e sem sugerir que isso é recomendado). [Gazeta SP](https://www.gazetasp.com.br/estilo-de-vida/habito-que-muitos-brasileiros-possuem-pode-queimar-resistencia-do/)
- Ao abrir a tampa ficam expostos a câmara, a resistência e o diafragma (manuais de manutenção). [Buscapé](https://www.buscape.com.br/chuveiro-ducha/conteudo/como-limpar-chuveiro-entupido)

## Dados do produto de referência (vitrine/fichas — referência, não usados como "oficiais" na tela)
- Maxi Ducha Ultra 220 V / 5.500 W; fio 4 mm²; disjuntor 30 A; IP24; pressão de funcionamento 10–400 kPa (1–40 m.c.a.), dado da
  linha. [Telhanorte](https://www.telhanorte.com.br/chuveiro-eletrico-multitemperatura-maxi-ducha-branco-5500w-220v-branco-lorenzetti-773174/p);
  [AECweb](https://www.aecweb.com.br/produto/maxi-ducha-220-v-5500-w/54404)
- Vazão mínima numérica: **não encontrada** → não aparece no vídeo.

## Decisões de reconstrução (ver docs/decisoes)
1. **Diafragma** (roteiro oficial). Fica registrado que parte da linha usa pistão; o vídeo mostra uma membrana flexível, conforme
   a narração, sem afirmar que é a peça exata do modelo de referência.
2. **Resistência plana**: fita metálica em espiral plana sobre suporte isolante, imersa na câmara (forma genérica didática).
3. Caminho da água: entrada pelo braço (cano) → câmara do diafragma → câmara de aquecimento (passa pela resistência) →
   **espalhador** (placa furada) → saída. Ordem física, sem medidas.
4. Contatos: par fixo ligado aos fios da instalação + ponte móvel no atuador; separados (aberto) ou encostados (fechado).
5. Seletor: alavanca externa verão/inverno; **não** se mostra a topologia interna (não documentada para este modelo): só a
   potência resultante (3.200 W / 5.500 W, modelo do episódio).
6. Nada de faísca, brilho incandescente ou água fervendo em operação normal. Choque só no prólogo, como DEFEITO.
