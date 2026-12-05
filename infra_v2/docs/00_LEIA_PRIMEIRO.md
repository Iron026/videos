# Infra v2 — De Olho no Invisível: resumo e índice

**Recomendação:** adotar a infra v2 (o kit **adaptado** com as regras do sistema anterior). O Ep. 04 começa depois de três coisas:
1. sua revisão da PoC;
2. o porte do personagem;
3. a autorização de push.

Detalhes em `07_plano_migracao_e_pendencias.md` §7.4.

## Números principais (medidos, 4 vCPU sem GPU)

| | |
|---|---|
| 1080 por quadro (cena da PoC, sem AO) | 0,33 s (Ep. 02 nesta máquina: 4,6–6,6 s com AO 16 em cena 3–4× mais pesada; **não equivalente**) |
| Custo do AO | 4–5× por quadro: desligado por padrão |
| Paralelismo | 3,25× com 4 processos, saída idêntica bit a bit |
| PoC 1080 completa (748 quadros) | render cerca de 100 s, montagem 41 s, validação 53 s |
| Determinismo | 748/748 e 200/200 quadros idênticos. A variação do AO entre execuções tinha origem em `Math.random` no GTAO e foi corrigida com semente. |
| Interrupção | `kill -9` em paralelo, mais 4 falhas injetadas: tudo recuperado, nada apagado; retomada sem trabalho em menos de 1 s |
| Validação | 28/28 itens automáticos (540 e 1080) |
| Código específico da PoC | 374 linhas (Ep. 02: 9 762; escopos diferentes) |

## As 16 entregas pedidas

| # | Entrega | Documento |
|---|---|---|
| 1 | Diagnóstico do kit | `02_diagnostico_kit.md` |
| 2 | Diagnóstico do ambiente | `01_diagnostico_ambiente.md` |
| 3 | Comparação | `03_sistema_anterior_e_matriz.md` |
| 4 | Matriz de decisão | `03_sistema_anterior_e_matriz.md` |
| 5 | Arquitetura | `04_arquitetura_e_fluxo.md` |
| 6 | Integração mínima | `04_arquitetura_e_fluxo.md` (fim) e a pasta `infra_v2/` |
| 7 | Benchmarks | `05_benchmarks.md`, `medidas/*.json` |
| 8 | PoC | `06_poc_relatorio.md`; vídeos em `poc_pendulo/saida/` |
| 9 | Testes de estabilidade | `05_benchmarks.md` §5.5 e `06_poc_relatorio.md` |
| 10 | Testes de interrupção e retomada | `06_poc_relatorio.md` |
| 11 | Teste de recuperação | `06_poc_relatorio.md` e `09_recuperacao.md` |
| 12 | Estimativa fundamentada de redução de esforço | `07_plano_migracao_e_pendencias.md` §7.1 |
| 13 | Plano de migração | §7.2 |
| 14 | Proposta de fluxo de trabalho | `04_arquitetura_e_fluxo.md` |
| 15 | Pendências reais | §7.3 |
| 16 | Recomendação sobre a adoção | §7.4 |
| — | Proposta de atualização do Manual (incorporada na 2.0 em 05/12/2026) | `08_proposta_atualizacao_manual.md` |
| — | **Manual de Produção 2.0** (versão vigente), 1.0 preservada e histórico de alterações | `manual/MANUAL_DE_PRODUCAO.md`, `manual/historico/`, `manual/HISTORICO_ALTERACOES.md` |
| — | Instruções de recuperação | `09_recuperacao.md` |
| — | Componentes reutilizados e descartados | `03_sistema_anterior_e_matriz.md`, `ferramentas/herdadas/PROCEDENCIA.md`, `kit_original/PROCEDENCIA.md` |

## O que **não** foi feito, conforme pedido

- O Ep. 04 não foi iniciado.
- Os episódios anteriores não foram alterados.
- O Manual não foi substituído. *(Atualização de 05/12/2026: o Manual 2.0 foi incorporado com autorização do usuário; a 1.0 está preservada em `manual/historico/`.)*
- Não houve push, merge nem publicação.
- Nenhum crédito foi consumido e nenhum serviço foi contratado (a ElevenLabs não foi chamada).
