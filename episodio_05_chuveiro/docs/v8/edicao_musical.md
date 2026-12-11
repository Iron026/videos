# EP05 v8 — registro da edição musical

**Faixa:** Curiosity Play – Sneaky Whimsical Music — Sonican ([Pixabay](https://pixabay.com/music/mystery-curiosity-play-sneaky-whimsical-music-643540/)). Escolha do proprietário; nenhuma outra trilha foi buscada.
**Licença:** Pixabay Content License (https://pixabay.com/service/license-summary/): uso comercial permitido, sem atribuição obrigatória, modificação permitida; proibido distribuir o arquivo isolado.
**Content ID:** a página da faixa indica "Content ID Registered": o YouTube pode abrir reivindicação (não é strike); contestação com o certificado de licença da Pixabay baixado na conta do proprietário.

## Regras seguidas

- Velocidade e altura **inalteradas**: nenhum estiramento, nenhuma reamostragem de tempo.
- Grade medida na própria faixa: 135.99 bpm (batida 0.4412 s, compasso de 4 = 1.765 s).
- A faixa só é estendida com **saltos entre frases instrumentais equivalentes**: para cada par de batidas, similaridade de espectro (48 bandas) + croma em ±4 batidas; só pares em múltiplos de 2 compassos.
- Cada emenda é uma cruz de 30 ms (potência constante), alinhada por correlação do envelope (±12 ms).
- A faixa começa do **início original** (sem corte de entrada) e termina com o **final original** (os três toques finais).
- Repetições (medidas): a região 9,0–29,3 s da faixa toca duas vezes; a região 29,3–40,8 s toca **três vezes** (uma em cada um dos três primeiros trechos, a cada ≈ 45 s); a região 72,1–75,7 s, duas vezes seguidas (2 compassos). Os trechos contínuos sem emenda duram 40,8, 45,0, 46,3 e 16,4 s.

## Linha do tempo

| no episódio (s) | trecho da faixa original (s) | emenda |
|---|---|---|
| 0.948 – 41.748 | 0.0 – 40.8 | salta de 40.815 s para 9.049 s (repete 72 batidas = 31.766 s; similaridade da frase 0.9435; ajuste 4.8 ms; correlação do envelope 0.919) |
| 41.748 – 86.745 | 9.039 – 54.036 | salta de 54.051 s para 29.344 s (repete 56 batidas = 24.707 s; similaridade da frase 0.8909; ajuste -0.8 ms; correlação do envelope 0.813) |
| 86.745 – 133.072 | 29.328 – 75.655 | salta de 75.67 s para 72.141 s (repete 8 batidas = 3.53 s; similaridade da frase 0.9226; ajuste -3.5 ms; correlação do envelope 0.823) |
| 133.072 – 149.452 | 72.123 – 88.503 | final original (último toque aos 84,95 s da faixa = 145.9 s do episódio) |

## Conferência das emendas (medida)

- Detector de cliques do validador (2ª diferença > 12× RMS local e > 0,25): **0** em toda a trilha editada.
- Pulso através de cada emenda (intervalo entre ataques): 0,435–0,445 s antes e depois das três emendas (batida = 0,441 s); nenhuma batida perdida ou dobrada.
- Entrada aos 0.948 s (logo depois do choque do P01; rampa de 120 ms sobre o ataque original); o último toque cai aos 145.9 s e decai antes do escurecimento; rampa final de 0,45 s até o último quadro.

## O que não posso afirmar

Que as emendas são **inaudíveis**: eu meço similaridade, pulso e cliques; não escuto. A emenda 2 (similaridade 0,891) é a menos parecida das três e é a primeira a conferir na escuta (≈ 86,7 s do episódio).

Arquivos (fora do git): `producao/som/musica_643540_original.mp3` (recebido), `producao/som/musica_643540_v8.flac` (editado). Registro: `producao/som/musica_643540_v8.json`. Script: `producao/som/preparar_musica_v8.py`.
