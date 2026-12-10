# Manual de Produção — histórico de versões e alterações

## Versões

| Versão | Data | Arquivo | Origem |
|---|---|---|---|
| 1.0 | 26/11/2026 | `historico/MANUAL_DE_PRODUCAO_v1.0_ep02.md` | `MANUAL_DE_PRODUCAO.md` do commit `e7bd3d9` (ramo `ccr-3e676310-v0rijq`, encerramento do Ep. 02). Cópia byte a byte: blob git `8e01dd2f`, SHA-256 `1277cd0a2b4c2e25c1de92eb1921420f85773e076de163a7acde089892121912`. |
| 2.0 | 05/12/2026 | `historico/MANUAL_DE_PRODUCAO_v2.0_ep04_v10.md` (cópia; SHA-256 `0bf0afb1…604046`, igual ao blob do commit `4f37778`) | Incorporação autorizada pelo usuário na rodada v10 do EP04: melhorias gerais do adendo v9 (`../10_adendo_manual_v9.md`), proposta da infra_v2 (`../08_proposta_atualizacao_manual.md`, cuja evolução de infraestrutura o usuário aprovou na v10) e os itens permanentes pedidos na v10. |
| 2.1 | 05/12/2026 | `historico/MANUAL_DE_PRODUCAO_v2.1_ep04_v11.md` (cópia; SHA-256 `8b81736b…`, igual ao arquivo do commit `bcf07c9`) | Definitivo do EP04 (v11): lições técnicas em A0, A3 e A5, sem remover nem afrouxar nada (ver abaixo). |
| 2.2 | 06/12/2026 | `MANUAL_DE_PRODUCAO.md` | Definitivo v11b do EP04: fusões entre cenas (A4) e fluidez dos efeitos (A5), sem remover nem afrouxar nada (ver abaixo). |

**Sobre o arquivo do ramo do Ep. 02.** Este ramo de trabalho só tem permissão de push para `ccr-131e05e2-fr7w0e`. Por isso, o `MANUAL_DE_PRODUCAO.md` do ramo do Ep. 02 **não foi tocado**. A v2.0 vive aqui; levá-la para a raiz do repositório, ou para o ramo principal, depende de um merge que só você autoriza.

## Regra da revisão 1.0 → 2.0

- Nenhum requisito da 1.0 foi removido ou afrouxado. Conferido por script: as 127 linhas não vazias da 1.0 estão na 2.0. As duas diferenças são editoriais:
  - a frase de abertura ganhou "e do EP04";
  - a lista de referências ganhou itens, por isso a pontuação do último item mudou.
- Onde a infra_v2 cumpre um item por outro caminho, o item original fica e ganha uma nota *Na infra_v2*.
- Particularidades de episódio ficaram fora. As do EP04 estão em `episodio_04_elevador/docs/10_previa_v10_relatorio.md`, seção "Particularidades do EP04", e no adendo v9, parte 2.

## Alterações, item a item

| Seção | Alteração | Origem |
|---|---|---|
| Cabeçalho | Versão, data, referência à 1.0 preservada e a este histórico; mapa das ferramentas da infra_v2 | v10 |
| **A0 (novo)** | Infraestrutura: projeto por episódio na infra_v2, objetos compartilhados no motor, ferramenta nova só sem alternativa, `validar.py` antes da entrega | 08 (A0) |
| A1 | **Ciência na tela testada na tela**: bloco `fisica`; coerência física por quadro (massas, setas, estado do motor, energia); associação na tela (âncora, 15 %, valor sozinho); narração × tela | adendo G1 + v10 (ligação modelo–animação–narração–tela) |
| A1 | **Controles negativos obrigatórios**; contam só falhas novas; testes e controles existentes nunca afrouxados | adendo G1 + v10 |
| A1 | Testes próprios de mecanismos com acionamento, com controle de "não afirmar o fenômeno onde ele não ocorre" | adendo G1 (generalizado) |
| A2 | **Cenários contextualizados** (exteriores e interiores; paleta e luz por lugar; elementos com estado simulados) | v10 + adendo G5 |
| A2 | **Velocidade em tela se corrige no movimento**; proibido desacelerar além do natural para passar no detector; lição da marcha da v10 | adendo G5 + v10 |
| A2 | Pessoas perto da câmera; objeto cortado na borda | adendo G5 |
| A3 | Nota *Na infra_v2* para `perfis.json` e AO por plano | 08 |
| A3 | "Um processo por vez" **mantido**. Mais de um processo só na configuração provada em `05_benchmarks.md` (SHA-256, manifestos, estabilidade, memória, retomada, validadores). 1 processo continua sendo o modo de segurança. Otimizações não se combinam sem prova conjunta | 08 + v10 (item 6) |
| A3 | Nota de determinismo da infra_v2 (o item "variação natural" da 1.0 fica) | 08 |
| A4 | Notas *Na infra_v2* para g0 e quadros repetidos | 08 |
| A4 | **Sobreposição entre textos, legendas e componentes**: lista completa das conferências, caixa por peça, limite intocado | adendo G3 + v10 |
| A5 | Teto de mascaramento por janelas de 400 ms (folga 12 dB) | 08 |
| A5 | Sincronia MP4 × stem; `alimiter` com latência | 08 |
| A5 | Proibição de sons gerados em código e efeitos que o canal detesta; gravação real com registro | 08 |
| A5 | **Efeitos sincronizados a eventos reais da animação**, com conferidor na camada 2 | adendo G4 + v10 |
| A5 | Nivelamento em grupo; conferência da gravação (saturação, fundo, tom) | adendo G4 |
| A5 | **Inteligibilidade palavra a palavra** (nenhuma palavra < 10 dB; atribuição por efeito; ajuste só dos efeitos responsáveis; narração intocada). Nova linha INFO na camada 4 do `validar.py` | v10 (item 4) |
| A6 | Falso positivo de cintilação × z-fighting por geometria | 08 |
| A6 | Limiares não mudam para aprovar; peça aprovada antes continua bit a bit igual | adendo G2/G3 + v10 |
| A7 | Quadros reconstruíveis pelo git; kit original intacto; versões anteriores guardadas | 08 + pedidos v9/v10 |
| A8 | Kokoro só para rascunho | 08 |
| A8 | **Narração fora do repositório público enquanto a licença não for confirmada**; exposição registrada; histórico só reescrito com autorização | v10 (item 7) |
| **A9 (novo)** | **Revisão humana obrigatória**; checklist da camada 5 **específico de cada episódio** (`storyboard.revisao_usuario`), sem lista herdada; `validar.py` reprova checklist ausente ou vazio; pacote de entrega; definitivo só depois da aprovação visual | v10 (itens 5 e 8) |
| **A10 (novo)** | **Direção de arte**: estilizada e consistente; texturas controladas; acetinado; paleta; luz; personagens simples e coerentes; caminhada natural; validação visual refeita quando a arte muda | adendo G2 + v10 (item 1) |
| **A11 (novo)** | **Legibilidade no celular**; validação de rótulos na prévia **e** no definitivo; rótulos `fixo`; amostras 1080 | adendo G3 + v10 |
| Parte B | Direção estilizada definida no EP04; sem vinheta após a narração | v10 |
| Parte C | Etapas 3, 4, 5, 6, 7, 8, 9, 10 e 11 ganham sub-itens [v2]; nenhuma etapa removida | v10 |

## Mudanças de ferramenta que acompanham a 2.0

- `infra_v2/ferramentas/validar.py`:
  - **Camada 2, nova verificação obrigatória:** "checklist de revisão humana específico do episódio". Antes, uma lista vazia herdava os itens da PoC.
    - O total de verificações obrigatórias do EP04 passa de 43 para 44.
    - Os limites das verificações existentes não mudaram.
  - **Camada 4, nova linha INFO:** voz − resto por palavra.
- PoC V2: o checklist dela já estava declarado no storyboard próprio, por isso não muda. A regressão bit a bit dos quadros está em `10_previa_v10_relatorio.md`.

## Estado dos documentos de proposta

- `../08_proposta_atualizacao_manual.md`: **incorporada na 2.0**.
- `../10_adendo_manual_v9.md`, parte 1: **incorporada na 2.0**.
- `../10_adendo_manual_v9.md`, parte 2 (EP04): continua no projeto do episódio.

## 2.0 → 2.1 (definitivo do EP04, v11)

| Seção | Alteração | Origem |
|---|---|---|
| Cabeçalho | Versão 2.1 e cópia da 2.0 | v11 |
| A0 | Apagar os dumps de geometria do `validar.py` depois de cada rodada (o disco encheu no definitivo) | v11 |
| A3 | Serrilhado julgado no 1080, com referência supersampled 2×; MSAA > 4× sem efeito neste motor | v11 (pedido "conserte ruídos e antisserilhamentos") |
| A3 | Câmera que parte do repouso após o corte avança em degraus: deriva em velocidade constante; panorâmica perto de 3 %/quadro conferida no 1080 | v11 (S02 e S23 do EP04) |
| A5 | AAC a 256 kb/s (SNR de codificação 32,6 → 44,1 dB no EP04) | v11 |
| A5 | Remover ou trocar a música obriga a refazer todas as metas no AAC | v11 (música removida no EP04) |

**Mudança de ferramenta que acompanha a 2.1:** `infra_v2/ferramentas/montar.py`, AAC 192 → 256 kb/s. Os limites do `validar.py` não mudaram. A PoC V2 continua 7/7 bit a bit idêntica (a mudança não afeta quadros).

## 2.1 → 2.2 (definitivo v11b do EP04)

| Seção | Alteração | Origem |
|---|---|---|
| Cabeçalho | Versão 2.2 e cópia da 2.1 (`historico/MANUAL_DE_PRODUCAO_v2.1_ep04_v11.md`, SHA-256 `8b81736b…`, igual ao arquivo do commit `bcf07c9`) | v11b |
| A4 | Troca de cena por fusão; continuação do mesmo plano de câmera por corte; textos que saem na primeira metade da fusão; caixas com o alfa visível; fusão mais longa contra quadro rápido, sem mexer no detector; folha de todas as fusões | v11b (pedido "troca de cenas mais suave, com transição mais fluida") |
| A5 | Efeitos fluidos: curva cosseno; entrada e saída separadas; camadas cruzando na troca de plano; caudas naturais; transientes da gravação; nível preservado sob a regra de mascaramento; medida de quedas abruptas e silêncios no stem | v11b (pedido "efeitos sonoros mais naturais … interrompe abrupto em algumas partes") |

**Mudanças de ferramenta que acompanham a 2.2** (as duas são opcionais por projeto; sem a opção, o resultado é o de antes):
- `infra_v2/motor/src/nucleo.js`: `formato.fusao_textos_saem`. A PoC V2 continua 7/7 bit a bit idêntica, e os quadros de fusão da PoC do pêndulo (q188, q192, q466, q470), que não usa a opção, continuam idênticos.
- `infra_v2/ferramentas/montar.py`: `fade_in_ms` / `fade_out_ms` por efeito e `curva_fade` (`linear` por padrão).
- Os limites do `validar.py` não mudaram.

## Integração dos ramos (10/12/2026, fases F1/F2), sem mudança normativa

- **O Manual v2.2 não foi alterado.** `MANUAL_DE_PRODUCAO.md` continua com SHA-256 `7517af88a9d21b681256ec1ec4fde9e4dd6912442555d464f4c48e47d5c61115`.
- **Ramos integrados:** o do Ep. 02 (`ccr-3e676310-v0rijq`, `e7bd3d9`) e o do EP04 e da infra_v2 (`ccr-131e05e2-fr7w0e`, `2fc66e3`) foram integrados no ramo de trabalho. A v2.2 passa a conviver com a v1.0 na raiz do repositório.
- **Manual da raiz:**
  - o `MANUAL_DE_PRODUCAO.md` da raiz (v1.0) recebeu **só um aviso no topo**, dizendo que foi sucedido pela v2.2;
  - abaixo do aviso, o texto continua byte a byte igual a `historico/MANUAL_DE_PRODUCAO_v1.0_ep02.md` (SHA-256 `1277cd0a…121912`, conferido).
- **`CLAUDE.md` da raiz:**
  - reescrito (v2) para apontar para esta v2.2 como documento normativo vigente;
  - a v1.0 dele ficou preservada em `docs/historico/CLAUDE_v1.0_ep02.md`.
- **Registro completo:** `docs/integracao/REGISTRO_F1_F2.md`.
