# 6. Prova de conceito — "Por que o relógio de pêndulo tem uma porca embaixo do peso?"

**Não é o Ep. 04.** É um fenômeno simples (isocronismo e regulagem do pêndulo), escolhido para exercitar todos os módulos.

## Entregas

| Pedido | Onde |
|---|---|
| Storyboard estruturado | `poc_pendulo/storyboard.json` → `storyboard_resolvido.json` (5 planos, 748 quadros, 24,93 s) |
| Prévia 540 completa | `poc_pendulo/saida/poc_pendulo_previa_com_legendas.mp4` e `…_master_sem_legendas.mp4` |
| 1080 | **Completa**, não só trechos, porque o paralelismo tornou isso barato: `poc_pendulo_final_com_legendas.mp4` e `…_master_sem_legendas.mp4` |
| Desempenho | `05_benchmarks.md` |
| Sincronia | Validador: voz no MP4 × stem **0,00 ms**; 27 legendas × palavras **0,0 ms**; 68/68 palavras legendadas |
| Interrupção/retomada e recuperação | Seção "Estabilidade" abaixo |
| Relatórios visual e sonoro | Seções abaixo, mais `saida/validacao_*.json` e `saida/montagem_*.json` |

## Elementos exercitados

| Elemento pedido | Como apareceu |
|---|---|
| Personagem, se necessário | **Ausente, com justificativa no storyboard**: nenhuma frase pede uma pessoa. Não houve porte do personagem (pendência). |
| Cenário | Fundo sólido da identidade, viga com chapas e pinos (`criarSuporte`) |
| Objeto reutilizável | `motor/src/objetos/pendulo.js`: haste, haste roscada com 24 filetes, peso lenticular, porca sextavada com marca, pino, olhal. Usado em 4 cenas com parâmetros diferentes. |
| Animação mecânica | A porca gira 1 volta e sobe 0,5 mm (passo) |
| Corte / vista explodida | P4: porca e haste roscada afastadas com eixo tracejado e depois remontadas |
| Fenômeno | Isocronismo (15° × 4°) e T ∝ √L (L × L/4) |
| Movimento de câmera | Aproximação lenta (P1, P2), deslocamento lateral (P3), órbita (P4), câmera fixa (P5) |
| Gráfico animado | P2: θ(t) das duas curvas simuladas, desenhado até o instante atual, com marcas de período |
| Legendas | Até 3 palavras / 1,4 s, Montserrat 800, faixa 0,70–0,79 da altura, queimadas por libass; `.srt` e `.ass` separados |
| Narração | Kokoro `pm_alex`, **provisória** (licença Apache‑2.0; não é a voz da série) |
| Música | Mixkit "Staring at the Night Sky" (catálogo do Ep. 02), −22 dB, abaixada 8 dB só na banda da voz |
| Efeitos sonoros seletivos | **Um**: gravação real de porca rosqueada (Freesound 843142, CC0), diegético, no giro da porca. Sem whoosh, impacto, bipe ou ambiência. |
| Avisos científicos | "deslocamento ampliado 20×", "modelo: pêndulo simples", "(valor ilustrativo)" no passo da rosca |

## Ciência

- Modelo: pêndulo simples não linear, RK4 com dt = 1/6000 s.
- Valores:
  - de referência: g = 9,81 m/s² e L = 0,994 m (pêndulo de segundos);
  - ilustrativos (marcados): amplitudes de 15°, 4° e 10°, e passo de rosca de 0,5 mm.
- **23 testes numéricos passaram** antes de exportar as curvas. A exportação é recusada se um teste falhar. Os testes cobrem:
  - período numérico × integral elíptica (< 1e‑5);
  - deriva de energia < 1e‑9;
  - isocronismo de 0,399 % contra 0,398 % pela aproximação;
  - T(L/4)/T(L) = 0,5;
  - rótulos "2,0 s" e "1,0 s" coerentes com 2,0039 e 1,0019 s;
  - 1 volta = +21,7 s/dia.
- Animação × física: ângulo do peso medido na **geometria exportada do motor** × curva simulada, erro máximo **0,0003°** em 16 medidas.
- P1: distância mínima entre os centros dos pesos de **30,8 cm** (limite 13 cm): sem interpenetração em nenhum quadro.

## Relatório visual

- Folhas de conferência em 540 e 1080 revisadas plano a plano. Problemas encontrados e corrigidos durante a PoC:
  - rótulos fora da tela;
  - pesos se tocando no P1;
  - peso dentro da faixa de legenda;
  - gráfico sobre as hastes;
  - close‑ups grandes demais;
  - texto sobre o peso;
  - fundo #041B51 em vez de #202B57 (compensação exata do *tone mapping*);
  - rótulo "+0,50 mm" 2 px fora da área segura, **pego pelo validador**;
  - porca dentro da faixa de legenda no P5 (pego na revisão visual: o validador ainda não confere *objetos* na faixa; pendência).
- Validação automática (1080): **0 de 1 465 caixas de texto** fora da área segura ou na faixa de legenda; fundo #202B57 com erro de 2 níveis; 0 quadros pretos, 0 repetidos, 0 emendas suspeitas; 0 faces coplanares.
- Cintilação: a triagem pelo algoritmo do Ep. 02 marca blocos. A folha `saida/cintilacao_*.png` mostra que todos estão sobre traços finos em movimento: a haste de 5 mm, as linhas‑guia dos rótulos e os dígitos que mudam. Não estão em superfícies. **Limitação do algoritmo documentada.** O z‑fighting é reprovado pela verificação geométrica.

## Relatório sonoro (medido no AAC dentro do MP4 final 1080)

| Medida | Valor | Meta |
|---|---|---|
| Loudness integrada | −14,1 LUFS | −14 ± 0,5 |
| Pico verdadeiro | −2,1 dBTP | ≤ −1,5 |
| Mono (perda L+R) | 3,00 LU = sem perda (estéreo idêntico daria 3,0) | sem perda |
| Silêncio no fim | −60,2 dBFS | < −50 |
| Cliques de edição | 0 | 0 |
| Voz − resto no celular simulado (p5 / mediana) | 10,2 / 23,9 dB | p5 ≥ 10 |
| Soma dos stems − mix (nulo) | −240 dBFS | ≤ −130 |
| Sincronia voz MP4 × stem | 0,00 ms | — |
| LRA | 1,3 LU | — |

Problemas encontrados e corrigidos:
- **Atraso de 3 ms na mix inteira** causado pelo `alimiter` do FFmpeg (o *lookahead* = attack 3 ms não era compensado). Corrigido com `latency=true`. Pego pelo validador (correlação MP4 × stem).
- **Efeito mascarando a voz:** a gravação da porca respeitava o teto de loudness integrada, mas seus transientes ficavam só 1,7 dB abaixo da voz na banda do celular. Criado um **segundo teto, por janelas de 400 ms na banda 350 Hz–7 kHz**, com folga de 12 dB. O efeito foi rebaixado 10,3 dB e agora está a −38,5 LUFS. Decisão artística pendente: o som ainda é perceptível? Talvez seja melhor deslocá‑lo para uma pausa da fala.
- p5 de voz − resto ficou em 9,5 dB por causa da música no fim das frases. A música desceu 1 dB e o p5 foi para 10,2 dB.

## Estabilidade, interrupção, retomada e recuperação

| Teste | Resultado |
|---|---|
| Prévia, 1 processo: `kill -9` aos 40 s, mais 4 falhas injetadas (quadro corrompido, órfão, quadro apagado, `.tmp` parcial) | Retomada em 88,8 s, código 0. Corrompido e órfão foram para `_descartados/` (nada apagado); o apagado foi refeito; o temporário foi limpo; os 234 quadros válidos foram reaproveitados sem mudança. |
| 1080, **4 processos**: `kill -9` aos 45 s (380 quadros prontos, manifestos consistentes), mais 4 falhas injetadas | Retomada em 56 s, código 0. Todas as falhas tratadas; restos de 4 capturas interrompidas removidos; 380/380 quadros anteriores conferidos. Os quadros refeitos saíram **idênticos bit a bit** aos originais. |
| Segunda retomada sem trabalho | 0,33 s (prévia) / 0,74 s (1080) |
| Recuperação a partir do git (contêiner novo) | `instalar.sh` (46 s) mais render. Determinismo provado: os quadros recriados são idênticos (748/748 depois de mudar o motor; 200/200 em paralelo). |
| Emendas de bloco | Verificadas no fim de cada render (mesmo critério de semelhança) e de novo no validador: 0 suspeitas |
| Lição do EP03 ("variação do renderizador entre execuções não é dependência do tempo") | Na v2 não há variação entre execuções. A origem principal no motor anterior foi encontrada: o ruído aleatório do AO. |

## Revisão do usuário (camada 5, não automatizável)

- Timbre da voz provisória.
- Caráter da música.
- Se o som da porca combina e se ainda é audível.
- Ritmo dos cortes e fusões.
- Legibilidade das legendas no celular.
- Se a vista explodida comunica a montagem.
