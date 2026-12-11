# EP05 v8 — relatório técnico da mixagem consolidada

Medido no AAC final e nos stems da v8 (`producao/saida/versoes/v8/`, fora do git: contêm a narração).

> **Eu meço, não escuto.** Nenhum número abaixo diz que a mixagem soa bem. A escuta é sua.

## 1. Metas do Manual v2.2 (validar.py, AAC final)

| medição | limite | v7 (B) | **v8** |
|---|---|---|---|
| validar.py (camadas 1–5 automáticas) | todas | 38/38 | **38/38** |
| loudness integrada | −14 ± 0,5 LUFS | −14,0 | **−14,2** |
| pico verdadeiro | ≤ −1,5 dBTP | −2,1 | **−2,0** |
| perda em mono L+R | ≤ 3,5 LU | 3,00 | **3,10** |
| celular simulado, voz − resto, p5 das janelas com fala | ≥ 10 dB | 14,0 | **15,6** |
| voz − resto por palavra: mínimo | ≥ 10 dB | 10,7 | **10,6** |
| palavras < 10 dB (de 361) | 0 | 0 | **0** |
| cliques | 0 | 0 | **0** |
| silêncio nos últimos 50 ms | < −50 dBFS | −85,3 | **−85,7** |
| áudio termina no último quadro | 146,933 s | ok | **ok** |
| sincronia voz no MP4 × stem | ≤ 2 ms | 0,00 | **0,00** |
| nulo da soma dos stems × mix | ≈ −∞ | −221,6 dBFS | **−221,6 dBFS** |
| sons sincronizados com a animação (camada 2) | ok | 42 efeitos | **32 efeitos, 14 passos** |
| LRA | informativo | 3,2 LU | 3,3 LU |

## 2. Equilíbrio entre camadas (loudness do stem − voz ativa)

| | v7 (B) | v8 |
|---|---|---|
| música − voz durante a fala | −23,3 LU | **−12,5 LU** |
| música − voz nas pausas | −26,8 LU | **−13,3 LU** |
| efeitos − voz durante a fala | −20,0 LU | −23,3 LU |
| efeitos − voz nas pausas | −23,6 LU | −23,6 LU |
| segundos com água do chuveiro | 140,8 s | **60,5 s** |
| tipos de fonte | 9 | **11** (+ tampa, + recipientes enchendo) |

A trilha ficou ≈ 11 LU mais presente que na v7. Primeiro testei −12 dB, que deixava a música a −9,5 LU da voz. Recuei para −15 dB porque **não posso ouvir** para confirmar que um nível tão alto não compete com a narração (D83). Os efeitos totalizam menos porque a água saiu de 80 s em que ela não aparece na imagem (D74).

## 3. Mixagem por acontecimento (não um ganho global)

Cada evento tem regra de perspectiva própria (distância e teto em relação à voz) e margem de mascaramento própria quando a medição por palavra pediu. Planilha completa com o nível medido de cada evento: `docs/v8/mapa_efeitos_v8.md`/`.csv`.

| acontecimento | nível final (LU da voz) | corte de mascaramento |
|---|---|---|
| choque P01 (defeito) | −13,6 (pico −16,6 dB do pico da voz) | 4,6 dB |
| choque P25 (lembrança) | −19,0 | 0 |
| contatos (P08, P24) | −20,0 | 0 |
| seletor (verão, inverno) | −20,0 | 0 |
| tampa deslizando (P05, P30) | −24,0 | 0 |
| recipientes enchendo (P19–P20) | −25,9 | 1,9 dB |

## 4. Sons curtos (< 400 ms): o problema da v7 e a correção

- **Causa (medida):** a loudness integrada (BS.1770) usa blocos de 400 ms. Um clipe mais curto mede ≈ −70 LUFS no ebur128, e o `montar.py` aplicava um ganho de perspectiva dezenas de dB alto demais. Só o teto de mascaramento trazia o som de volta: na v7, cortes de 24,6 dB (contatos) a 53,4 dB (seletor). Numa pausa sem fala o teto não age, e o som sairia alto demais.
- **Correção, só no EP05 (a infra não mudou):** cada som curto é recortado com os seus fades e completado com silêncio até 0,6 s (`som/curtos/`, gerado por `sincronia.py`). A loudness passa a ser a do bloco que contém o evento.
- **Prova:** na v8 os quatro sons curtos caem **exatamente** no alvo da regra de perspectiva (−20,0 LU), com corte de mascaramento **0**.

## 5. Inteligibilidade: como chegou a 0 palavras < 10 dB

1. 1ª montagem (música −3 dB, abaixa 10): 114 palavras < 10 dB, quase todas por causa da música. A faixa nova é ≈ 12 dB mais alta na origem que a da v7.
2. Música a −12 dB com 20 dB de abaixamento só na banda da voz, mais margens próprias nos passos e na água do P16: restou 1 palavra.
3. −6 dB locais na trilha sob «que,» (70,86 s), uma palavra fraca que coincide com um passo: 0 palavras.
4. Nível final −15 dB (seção 2): mínimo 10,6 dB, p5 16,7 dB.

## 6. Stems e arquivos (fora do git)

| arquivo | SHA-256 |
|---|---|
| prévia v8 com legendas | `a8fe39a5…23bd03` |
| master v8 sem legendas | `78b90620…f7c000` |
| stem de voz | `91a74762…47c8fa` |
| stem de música | `02908137…3dd68f` |
| stem de efeitos | `511fbec2…b47283` |
| testes de choque A / B / C (4 s) | `329a3bd5…adbb34` / `91c8ac30…494e1d` / `1fa95757…5302dd` |

**Voz:** a mesma narração. O stem v8 = stem v7 × −0,6 dB, diferença do laço de loudness de entrega (+4,3 dB contra +4,9 dB), sem deslocamento no tempo; o resíduo depois do ganho fica em −46,7 dB, efeito do limitador de pico. O MP3 original continua inalterado (`3e5b3542…cd27`).

## 7. O que estes números não dizem

- Se a trilha a −12,5 LU agrada ou cansa. **É o primeiro ponto da sua escuta.** Subir ou baixar a música é um número em `producao/som/escolhas.json`.
- Se as emendas musicais são imperceptíveis. A emenda 2, aos 86,7 s, é a menos parecida das três.
- Se o choque C convence: compare com A e B em `producao/saida/v8_testes_choque/`.
- O celular simulado é uma aproximação, não um celular de verdade.
