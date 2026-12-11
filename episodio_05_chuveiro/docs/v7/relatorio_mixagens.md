# EP05 v7 — relatório técnico das três mixagens (A, B, C)

Gerado por `producao/som/relatorio_mixagens.py` a partir dos logs do `validar.py`, dos `montagem_previa.json` e dos stems de cada variante (`saida/versoes/v7_X/`, fora do git: contêm a narração). **Mesma imagem nas três** (mesmo `_video_previa.mp4`).

> Métricas não substituem a escuta. Eu meço; não escuto como uma pessoa. A escolha artística entre A, B e C é do proprietário.

## 1. Medições por variante

| medição | limite (Manual v2.2) | A | B | C |
|---|---|---|---|---|
| validar.py (camadas 1–3) | todas OK | PASSOU: 38/38 | PASSOU: 38/38 | PASSOU: 38/38 |
| loudness integrada no AAC (LUFS) | −14 ± 0,5 | −14.0 | −14.0 | −14.0 |
| pico verdadeiro no AAC (dBTP) | ≤ −1,5 | −2.1 | −2.1 | −2.1 |
| perda em mono L+R (LU) | ≤ 3,5 (idêntico ≈ 3,0) | 3.00 | 3.00 | 3.00 |
| LRA (LU) | informativo | 3.2 | 3.2 | 3.2 |
| celular simulado: voz − resto, p5 das janelas com fala (dB) | ≥ 10 | 15.1 | 14.0 | 13.4 |
| celular simulado: mediana (dB) | informativo | 27.2 | 25.2 | 24.7 |
| voz − resto por palavra: mínimo (dB) | ≥ 10 | 10.8 | 10.7 | 10.1 |
| palavras < 10 dB (de 361) | 0 | 0 | 0 | 0 |
| cliques no áudio final | 0 | 0 | 0 | 0 |
| silêncio nos últimos 50 ms (dBFS) | < −50 | −85.4 | −85.3 | −85.3 |
| áudio termina no último quadro (s) | 146,933 ± 1 quadro | 146.933 | 146.933 | 146.933 |
| sincronia voz MP4 × stem (ms) | ≤ 2 | 0.00 | 0.00 | 0.00 |
| nulo da soma dos stems × mix (dBFS) | ≈ −∞ (soma exata) | −240.0 | −221.6 | −221.6 |
| ganho do laço de loudness (dB) | informativo | 4.9 | 4.9 | 4.9 |

### Níveis dos stems (loudness integrada; antes do ganho final do laço)

| stem | A | B | C |
|---|---|---|---|
| voz, só nos trechos com fala (LUFS) | −13.4 | −13.4 | −13.4 |
| música, nos trechos com fala | — | −36.7 | −36.7 |
| música, nas pausas ≥ 0,4 s e cauda final | — | −40.2 | −40.2 |
| música, inteira | — | −36.7 | −36.7 |
| efeitos, nos trechos com fala | −33.4 | −33.4 | −32.7 |
| efeitos, nas pausas ≥ 0,4 s e cauda final | −37.0 | −37.0 | −34.6 |
| efeitos, inteiros | −33.7 | −33.7 | −32.9 |
| **música − voz durante a fala (LU)** | — | −23.3 | −23.3 |
| **efeitos − voz durante a fala (LU)** | −20.0 | −20.0 | −19.3 |

## 2. Configuração de cada variante

- **A** — 42 efeitos; música: nenhuma.
  - efeitos baixados pelo mascaramento (≥ 3 dB): `agua_P16_cheia` −3.8 dB, `agua_P30` −5.4 dB, `registro_P06` −8.0 dB, `choque_P01` −17.9 dB, `choque_P25` −7.1 dB, `passos_banhista` −10.7 dB, `contatos_P08` −24.6 dB, `contatos_P24` −25.9 dB, `seletor_verão` −53.4 dB, `seletor_inverno` −47.4 dB
  - sincronia dos sons com a animação: sincronia.py: 42 efeitos, 14 passos
- **B** — 42 efeitos; música: `som/musica_810857_v7_auto.flac` a -8.0 dB, abaixamento na banda da voz (250 Hz–4 kHz) 14.0 dB, segura nas pausas 0.6 s, saída 1500 ms.
  - efeitos baixados pelo mascaramento (≥ 3 dB): `agua_P16_cheia` −3.8 dB, `agua_P30` −5.4 dB, `registro_P06` −8.0 dB, `choque_P01` −17.9 dB, `choque_P25` −7.1 dB, `passos_banhista` −10.7 dB, `contatos_P08` −24.6 dB, `contatos_P24` −25.9 dB, `seletor_verão` −53.4 dB, `seletor_inverno` −47.4 dB
  - sincronia dos sons com a animação: sincronia.py: 42 efeitos, 14 passos
- **C** — 42 efeitos; música: `som/musica_810857_v7_auto.flac` a -8.0 dB, abaixamento na banda da voz (250 Hz–4 kHz) 14.0 dB, segura nas pausas 0.6 s, saída 1500 ms.
  - efeitos baixados pelo mascaramento (≥ 3 dB): `agua_P01` −5.9 dB, `agua_P02` −4.5 dB, `agua_P16_cheia` −7.8 dB, `agua_P23` −6.6 dB, `agua_P25` −4.4 dB, `agua_P30` −9.4 dB, `registro_P06` −12.0 dB, `choque_P01` −21.9 dB, `choque_P25` −11.1 dB, `passos_banhista` −14.7 dB, `contatos_P08` −24.7 dB, `contatos_P24` −25.9 dB, `seletor_verão` −53.5 dB, `seletor_inverno` −47.5 dB
  - sincronia dos sons com a animação: sincronia.py: 42 efeitos, 14 passos

## 3. O que estes números não dizem

- **B × C:** a diferença dos efeitos aparece sobretudo nas pausas (C +2,4 LU); durante a fala o mascaramento iguala as duas (a inteligibilidade manda).
- Se a música agrada, se o piano combina com o tom do episódio e se os efeitos soam naturais: **avaliação humana**.
- O celular simulado é uma aproximação (mono, banda 350 Hz–7 kHz); não substitui ouvir num celular de verdade.
- Efeitos curtos sob a fala (contatos, seletor, choque) são baixados pela regra de mascaramento: ficam discretos sob a fala. Isso é a regra do Manual funcionando (a voz tem prioridade), não um defeito de sincronia. O `corte` listado acima para esses sons é enorme (até −53 dB) porque a loudness integrada do `montar.py` não mede trechos < 0,4 s (ebur128 exige blocos de 400 ms e devolve ≈ −70 LUFS): o ganho de perspectiva sai dezenas de dB alto demais e o teto de mascaramento o traz de volta. **O nível final desses sons é ditado só pelo mascaramento** (≈ 12 dB abaixo da voz em RMS na banda, com picos de −14 a 0 dB em relação aos picos da voz — medidos nos stems, ver mapa de efeitos). Pendência registrada para a infra (não alterada nesta rodada): um som curto **numa pausa sem fala** ficaria alto demais.
