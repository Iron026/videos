# EP05 v8 — auditoria de ritmo (dados do storyboard)

Gerado por `producao/auditoria_ritmo.py`. "Mudança visual" = corte/fusão, texto que aparece, mudança de estado físico, mudança de enquadramento (giro acumulado ≥ 4° ou deslocamento ≥ 12 % desde a última) ou atuação do personagem (marcada a cada 2 s). Mede o maior intervalo sem nenhuma delas. **Medir ritmo não substitui assistir**: a avaliação final é sua.

| medida | v7 | v8 |
|---|---|---|
| planos | 32 | 39 |
| cortes e fusões | 32 | 39 |
| duração média do plano (s) | 4.59 | 3.77 |
| maior intervalo sem mudança visual (s) | 3.16 | 2.67 |
| trechos > 4 s sem mudança | 0 | 0 |
| **critério estrito** (só corte/fusão ou mudança de enquadramento): maior intervalo (s) | 7.08 | 6.36 |
| **critério estrito**: trechos > 4 s | 11 | 6 |
| **critério estrito**: trechos > 5 s | 7 | 3 |

## Por plano (v8)

| plano | cena | duração (s) | mudanças | maior intervalo sem mudança (s) | tipos |
|---|---|---|---|---|---|
| P01 | banheiro | 3.27 | 4 | 1.43 | atuação, corte, enquadramento muda |
| P02 | banheiro | 3.92 | 7 | 1.91 | atuação, corte, fusão, rótulo |
| P03 | banheiro | 2.12 | 3 | 2.0 | atuação, corte |
| P04 | banheiro | 6.37 | 10 | 2.0 | atuação, corte, estado, fusão, texto |
| P05 | banheiro | 2.67 | 9 | 0.68 | atuação, corte, enquadramento muda, estado |
| P06 | banheiro | 2.66 | 6 | 1.54 | atuação, estado, fusão |
| P07 | corte | 2.61 | 7 | 1.14 | enquadramento muda, estado, fusão |
| P07b | corte | 3.96 | 4 | 2.56 | corte, enquadramento muda, rótulo |
| P08 | corte | 4.21 | 6 | 1.84 | corte, enquadramento muda, estado, rótulo |
| P08b | corte | 2.69 | 3 | 1.79 | corte, enquadramento muda, rótulo |
| P09 | corte | 2.73 | 9 | 0.53 | corte, enquadramento muda, estado |
| P10 | corte | 2.32 | 5 | 1.62 | enquadramento muda, estado, fusão |
| P11 | joule | 4.41 | 6 | 1.52 | enquadramento muda, estado, fusão, rótulo |
| P11b | joule | 3.29 | 5 | 1.96 | corte, enquadramento muda, estado, texto |
| P12 | joule | 3.18 | 4 | 1.45 | corte, enquadramento muda, texto |
| P12b | joule | 3.27 | 5 | 1.17 | corte, enquadramento muda, texto |
| P13 | corte | 2.69 | 5 | 1.95 | corte, enquadramento muda, fusão, texto |
| P13b | corte | 4.78 | 3 | 2.12 | corte, enquadramento muda, texto |
| P14 | corte | 2.56 | 1 | 2.56 | corte |
| P14b | corte | 3.0 | 3 | 1.86 | corte, enquadramento muda, rótulo |
| P15 | corte | 2.72 | 13 | 0.46 | atuação, corte, enquadramento muda, fusão, texto |
| P16 | banheiro | 5.68 | 7 | 2.0 | atuação, estado, fusão |
| P17 | comparacao | 5.81 | 6 | 2.67 | corte, enquadramento muda, fusão, texto |
| P18 | comparacao | 4.94 | 6 | 1.91 | corte, enquadramento muda, estado, texto |
| P19 | comparacao | 6.43 | 14 | 1.86 | corte, enquadramento muda, estado, recipientes enchendo, texto |
| P20 | comparacao | 7.07 | 8 | 1.49 | corte, enquadramento muda, recipientes enchendo, texto |
| P21 | corte | 3.63 | 5 | 1.64 | enquadramento muda, fusão, rótulo |
| P22 | corte | 5.9 | 13 | 1.33 | corte, enquadramento muda, estado, texto |
| P23 | banheiro | 2.02 | 6 | 1.04 | atuação, estado, fusão |
| P24 | corte | 3.6 | 9 | 1.29 | enquadramento muda, estado, fusão, rótulo |
| P24b | corte | 2.67 | 4 | 1.17 | corte, enquadramento muda, estado, texto |
| P25 | banheiro | 4.22 | 8 | 1.65 | atuação, corte, fusão, texto |
| P26 | banheiro | 2.37 | 6 | 1.52 | atuação, corte, fusão, texto |
| P27 | quadro | 2.51 | 4 | 1.16 | atuação, fusão, texto |
| P28 | quadro | 2.49 | 5 | 2.0 | atuação, corte, fusão |
| P29 | banheiro | 3.01 | 3 | 2.0 | atuação, fusão |
| P30 | banheiro | 4.49 | 7 | 1.46 | atuação, corte, enquadramento muda, estado |
| P31 | banheiro | 4.95 | 4 | 2.0 | atuação, fusão |
| P32 | banheiro | 5.69 | 4 | 2.0 | atuação, corte |

## Critério estrito: trechos > 4 s sem corte nem mudança de enquadramento

| versão | duração (s) | de | até |
|---|---|---|---|
| v7 | 7.08 | 92.26 | 99.34 |
| v7 | 6.42 | 85.84 | 92.26 |
| v7 | 6.36 | 9.3 | 15.66 |
| v7 | 5.91 | 102.97 | 108.88 |
| v7 | 5.8 | 75.09 | 80.89 |
| v7 | 5.69 | 141.24 | 146.93 |
| v7 | 5.67 | 69.42 | 75.09 |
| v7 | 4.96 | 136.28 | 141.24 |
| v7 | 4.95 | 80.89 | 85.84 |
| v7 | 4.21 | 117.18 | 121.39 |
| v7 | 4.08 | 39.52 | 43.6 |
| v8 | 6.36 | 9.3 | 15.66 |
| v8 | 5.69 | 141.24 | 146.93 |
| v8 | 5.67 | 69.42 | 75.09 |
| v8 | 4.96 | 136.28 | 141.24 |
| v8 | 4.81 | 92.26 | 97.07 |
| v8 | 4.21 | 117.18 | 121.39 |

## Trechos com mais de 4 s sem mudança

| versão | duração (s) | de | até |
|---|---|---|---|
| v7 | nenhum | — | — |
| v8 | nenhum | — | — |
