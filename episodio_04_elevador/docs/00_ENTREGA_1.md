# EP04 — "Como um elevador consegue levantar toneladas?" · Entrega 1 (auditoria + pré-produção + PoC)

**Estado:** PoC renderizada e validada automaticamente (35/35). **Aguarda a sua revisão.** Nenhum render definitivo foi iniciado. Nada foi publicado. Não houve push nem gasto de créditos.

| # | Item pedido | Onde | Resumo |
|---|---|---|---|
| 1 | Diagnóstico do kit | `01_diagnostico_kit.md` | low-poly, sem elevador, prévia a 24 fps, JPEG, sem checkpoints, **sem licença** → não entra no vídeo |
| 2 | Recursos e limitações comprovadas | `01` e `03` | kit 2,29 s/quadro (1080, 1 processo, medição limpa); EP04 na infra_v2 ~1,1 s/quadro por processo |
| 3 | Dependências e testes executados | `01`, `03`, `04` | nenhuma instalação nova; `npm run check` do kit OK; regressão do pêndulo 27/27 |
| 4 | Plano de integração | `03_plano_integracao.md` | infra_v2 + modelo próprio `modelos/elevador.js`; 6 extensões genéricas da infra |
| 5 | Modelo científico validado | `02_ciencia.md` | 50 testes; 17 658 N → 3 924 N; o contrapeso não é fonte de energia; C1 precisa ser guincho |
| 6 | Estrutura de arquivos | `03_plano_integracao.md` | pasta independente `episodio_04_elevador/` |
| 7 | Decupagem preliminar sincronizada | `../decupagem/decupagem_preliminar.md` | 43 planos ancorados em palavras, média 2,75 s, nenhum > 4 s sem evento |
| 8 | PoC visual | `../poc/saida/*.mp4` + `04_poc_relatorio.md` | 14,57 s da narração real, 5 planos, física medida na geometria |
| 9 | Resultados da verificação | `04_poc_relatorio.md` | 35/35 automáticas + controle negativo (3/3 defeitos injetados reprovados) + conferência a olho |
| 10 | Pendências para você | `05_pendencias_decisoes.md` | aprovar a PoC, C1, legendas, "pra/para", música, licenças, push |

## Narração (autoridade)
- Original preservado sem alteração: `voz/original/EP04_Narracao_1.15x.mp3`.
  - SHA-256 `5b80df07…c9ec6`; 118,152 s; somente leitura.
  - Não foi regenerado, acelerado, cortado nem substituído.
- Alinhamento:
  - **356/356 palavras do roteiro**, 28/28 frases alinhadas com o roteiro;
  - método: Whisper *medium* frase a frase (o roteiro como prompt) + conferência *small* (mediana 0,105 s);
  - refino por energia nos limites e recorte em silêncios.
- 11 divergências registradas:
  - 8 de grafia (números e "pra");
  - "a" extra em 54,08 s (p 0,57): fica fora da legenda;
  - "realmente" em 82,64 s, que só o *small* ouviu (p 0,03) e o *medium* não: fica fora da legenda.
