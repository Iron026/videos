# 8. Proposta de atualização do MANUAL_DE_PRODUCAO — **INCORPORADA no Manual 2.0 (05/12/2026)**

> Incorporada com autorização do usuário, sem remover itens da 1.0. Ver `manual/MANUAL_DE_PRODUCAO.md` e `manual/HISTORICO_ALTERACOES.md`. O texto abaixo é o registro original da proposta.

O Manual atual (`MANUAL_DE_PRODUCAO.md`, ramo do Ep. 02) **continua valendo** até sua aprovação. Abaixo, só as mudanças propostas, item a item. A parte B (preferências criativas) não muda.

## Mudanças na parte A

| Item atual | Proposta | Motivo (medido) |
|---|---|---|
| A3: "Configuração única… MSAA 4×, AO 16, bloom… em `config/producao.json`" | "Configuração única em `infra_v2/config/perfis.json` (rascunho/prévia/final). **AO desligado por padrão**; ligado por plano, se a revisão pedir, com semente fixa." | AO custa 4–5× por quadro (§5.1) |
| A3: "Variação natural medida antes de afirmar diferença (render por software não é determinístico)" | "O render é **determinístico** (inclusive AO com semente). Diferença entre versões = SHA‑256 dos quadros. Se aparecer variação entre execuções, é defeito: investigar." | 748/748 e 200/200 idênticos; causa da variação antiga encontrada (§5.5) |
| A3: "Um processo por vez" | "Um **orquestrador** por pasta; dentro dele, `--processos N` capturas em blocos diferentes. Emendas verificadas no fim." | 3,25× com 4 processos, bit a bit idêntico (§5.2) |
| A3: render com manifesto, SHA, blocos e verificação | Mantido, agora genérico: `render_quadros.py` (sem exceções por rodada) | — |
| A4: `verificar_g0_meio_quadro.py` antes da montagem | "`storyboard.py` aplica o arredondamento único e alerta sobre limites a meio quadro." | Mesma regra, sem ferramenta à parte |
| A4: "Camadas 2D… todos os quadros testados com registro das caixas" | Mantido. O motor v2 registra **toda** caixa de texto por quadro, e o validador confere área segura e faixa de legenda. | 0/1 465 caixas na PoC; pegou um rótulo 2 px fora |
| A4: "Depois de QUALQUER edição na montagem: SHA‑256 dos quadros compostos" | Mantido, mais "master = quadros renderizados (PSNR) e final ≠ master só na faixa de legenda" automáticos no validador | — |
| A5: "Nível de efeito relativo à fala ATIVA… com teto em loudness K" | Acrescentar: "**e** teto de mascaramento por janelas de 400 ms na banda 350 Hz–7 kHz (folga de 12 dB)" | O teto integrado deixou transientes 1,7 dB abaixo da voz (§6) |
| A5: metas no AAC | Mantidas, mais "**sincronia MP4 × stem de voz = 0** (correlação)" e "**`alimiter` com `latency=true`**" | Atraso de 3 ms encontrado (§6) |
| A5 (novo) | "Sons gerados em código, *whooshes*, *chimes*, bipes, cliques e graves sintéticos contínuos: **proibidos**. Objeto físico = gravação real (CC0 ou licença conferida), com registro por som." | Lição do EP03 citada no pedido |
| A6: "Validadores… calibrados com o caso real" | Mantido. Acrescentar: "triagem de cintilação por imagem tem falso positivo com traços finos em movimento; o z‑fighting é reprovado pela geometria." | §6 |
| A7: preservação | Mantida. Acrescentar: "quadros são reconstruíveis bit a bit pelo git (render determinístico); `instalar.sh` recria o ambiente." | — |
| A8: licenças | Mantida. Acrescentar: "Kokoro (Apache‑2.0) só para rascunho e teste, salvo decisão explícita sobre a voz da série." | — |

## Mudanças na parte C (checklist)

As etapas 4–11 viram o fluxo de `04_arquitetura_e_fluxo.md` (um comando por etapa). As etapas 1–3, 12 e 13 continuam como estão.

## Novo item na parte A — A0. Infraestrutura

- [ ] Todo episódio novo é um diretório de projeto na `infra_v2` (storyboard, cenas, ciência, mix). Nada de cópia do motor ou das ferramentas.
- [ ] Objeto, personagem ou cenário que aparece em mais de um episódio vai para `motor/src/objetos/`, com âncoras.
- [ ] Ferramenta nova só se nenhuma existente fizer aquilo. Correção pontual = edição de dados, não script por rodada.
- [ ] `validar.py` aprovado (camadas 1–3) antes de mostrar ao usuário; camada 5 é a revisão do usuário.

---
_Complemento: `10_adendo_manual_v9.md` (lições da prévia v9 do EP04: regras gerais × particularidades do episódio). Também não aplicado._
