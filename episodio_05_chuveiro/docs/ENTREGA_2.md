# EP05: segunda entrega — revisão estrutural da animação dos personagens (v6)

**"Como o chuveiro elétrico aquece a água em segundos?"** · vertical 1080 × 1920, 30 qps · data: 11/12/2026.

> **Situação:** prévia 540 × 960 v6 completa, aguardando a **revisão humana** (Manual A9, camada 5).
>
> - O render definitivo em 1080 **não** foi feito. Só começa depois da sua aprovação visual.
> - Nada foi publicado e nada foi enviado ao remoto (sem push). Os commits estão só neste contêiner temporário.
> - Eu meço, mas não assisto como uma pessoa. As métricas **não** declaram naturalidade: isso é da sua revisão.
> - A v5 (reprovada) continua como referência histórica: tag local `ep05-previa-v5`, arquivos em `producao/saida/historico_v5/` (fora do git).

## 1. Itens pedidos

| # | Item | Onde |
|---|---|---|
| 1 | Diagnóstico (causas medidas na v5) | `docs/v6/01_diagnostico.md` (+ `docs/v6/diag/diag_v5.mjs`, `diag_v5.json`) |
| 2 | Alterações no rig e na atuação | `docs/v6/02_rig_e_atuacao.md`; código: `modelos/rig.js`, `modelos/personagem.js`, `modelos/atuacao.js`, `producao/acoes.py`, `producao/sequencias.py` |
| 3 | Testes individuais T01–T09 (vistas frontal, lateral, três quartos e câmera de produção) | `testes/v6/T*/` (storyboard, métricas, `clipes/*.mp4`, `folha_*.jpg`) |
| 4 | Comparativos v5 × v6 por sequência | `docs/v6/folhas/comparativo_*.jpg` (8 folhas) |
| 5 | Folhas de contato da prévia v6 | `docs/folhas/previa_folha_1.jpg` … `previa_folha_4.jpg` |
| 6 | Clipes de todas as sequências | `testes/v6/T*/clipes/` |
| 7 | Resultados dos testes novos | `docs/v6/03_testes_animacao.md`; `producao/saida/animacao_previa.json`; `testes/v6/metricas/controles_negativos.json` |
| 8 | **Novo animatic integral** | `producao/saida/episodio_05_chuveiro_producao_previa_com_legendas.mp4` (fora do git: contém a narração) |
| 9 | Problemas remanescentes | seção 5 |
| 10 | Registro de decisões | `docs/decisoes/registro_decisoes.md` (D31–D61) |
| 11 | Aprendizados | `docs/APRENDIZADOS_EP05.md` (itens 23–39) |
| T10 | Continuidade entre planos | `docs/v6/folhas/T10_continuidade_cortes.jpg` |

## 2. Resultado das verificações (prévia v6)

PREENCHER_VALIDACAO

## 3. O que mudou (resumo)

- **Rig hierárquico** com IK de 2 ossos, polo do cotovelo e do joelho, limites articulares, pés plantados no mundo, transferência de peso contínua e tronco elíptico contra interpenetração. A v5 não tinha esqueleto: cada membro era um cilindro solto.
- **Atuação por partitura** (função pura do tempo): o mesmo código nas cenas, nos testes isolados e nas métricas.
- **Contato com o registro:** aproximação → contato → dedos fecham → giro preso ao referencial da manopla → solta → volta. Chegada e saída sem tranco (curvas suaves).
- **Abertura:** banho natural; choque como contração escalonada (corpo → rosto → mãos); recuo em dois tempos, saindo do jato; olha a mão, olha o chuveiro, desaprova.
- **Aviso:** a retomada (P25) é uma lembrança (sem cor, moldura, ritmo 0,75, mesma câmera do P01). No P26 ele já saiu do box e faz "pare" — não há segundo choque.
- **Banho feliz:** alívio sem erguer os braços; positivo e aceno; **sem desenho no vidro**, sem símbolo, sem vinheta.
- **Marcha e equilíbrio:** pelve contínua, nunca os dois pés no ar, peso em volta da pisada, pelve baixa quando a base alarga.
- **Encenação revista na integração** (o render e a validação acusaram, e cada caso foi corrigido no movimento, sem afrouxar limite): ver decisões D50–D61.

## 4. O que NÃO mudou (medido)

PREENCHER_NAO_MUDOU

## 5. Problemas remanescentes e o que as métricas não verificam

1. **Fim do vídeo escurece.** O motor compartilhado (`infra_v2/motor/src/nucleo.js:267`) escurece os últimos 0,6 s de **todo** episódio; o último quadro sai preto. O pedido é que o último quadro mostre o banho feliz. Mudar exige alterar a `infra_v2` (opção por projeto, desligada por padrão, com regressão por SHA-256 do EP04 e da PoC — Manual A6). **Decisão sua**; não alterei.
2. **O choque acontece na borda do quadro.** No P01 (e na retomada P25) o registro fica fora do quadro; a mão que leva o choque aparece na borda direita, com os traços de cartum. Lê-se pela reação do corpo e do rosto; se quiser o registro visível, é outra câmera para o P01.
3. **Toalha em blocos** (P26–P28): placas retas sobre os ombros, sem caimento.
4. **Mão no queixo (P04)** e **"pare" (P26)**: legíveis nas folhas, mas são as poses que mais dependem do ângulo; confira no vídeo.
5. **Rosto de costas em parte do P16** (giro para o registro): o rosto volta em "água… mais quente?".
6. **O que as métricas não verificam:** naturalidade, carisma, intenção, ritmo de comédia, legibilidade emocional, se o gesto "faz sentido" com a fala. Elas medem geometria, contato, limites, continuidade e velocidade em tela.
7. **Serrilhado e estroboscopia se julgam no 1080** (Manual A3 v2.1): a prévia passa, mas os testes 1080 dos planos próximos (P01, P04, P16) devem vir antes do definitivo.

## 6. Licenças e procedência

- Nenhum recurso externo novo. Rig, atuação e métricas são código próprio, escrito nesta sessão.
- Kit WillianIA: não usado.
- Narração: o MP3 original continua fora do git, inalterado (SHA-256 `3e5b3542…cd27`). Nenhuma voz nova gerada. MP4 e stems com narração ficam fora do git.

**Nada publicado. Nada enviado ao remoto. Render definitivo não iniciado: aguarda a sua aprovação.**
