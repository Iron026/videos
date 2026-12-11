# EP05 v7 — trilha sonora: escolha e justificativa

## Faixa escolhida

**"Piano Ambience chord progression 82bpm (sharps keys not quantized, natural)"**, de CVLTIV8R, Freesound 810857, **CC0 1.0**.
- URL: https://freesound.org/people/CVLTIV8R/sounds/810857/
- SHA-256 do arquivo: `0859289d…`. O arquivo fica fora do git.
- Instrumental de piano ambiente: **sem vocais e sem bateria**, com uma progressão de acordes lenta.

## Por que esta faixa

| Pedido | Como a faixa atende |
|---|---|
| Curiosidade científica | Acordes em progressão, sem resolução imediata. O autor a marcou como "mystical", "adventure" e "melodic": tem suspense leve, sem tensão dramática |
| Progressão narrativa | A harmonia avança ao longo da faixa. Uma única emenda (no compasso) evita repetição audível |
| Resolução emocional | O **final original** da faixa fica no fim do episódio, sobre o banho tranquilo |
| Não competir com a narração | Piano em registro médio, sem percussão, dinâmica suave (−25,6 LUFS no original). Durante a fala, a música abaixa só na banda da voz (Manual A5) |
| Sem mudanças emocionais desconectadas | Uma faixa só, sem trocas de tema nem crescendos inseridos |

## Candidatas avaliadas e recusadas

Todas são CC0 e saíram da mesma busca.
- **826622**, "Memories of a sweet summer": laço de 20 s. Repetiria 7 vezes no episódio.
- **852235**, "Zambian Lo-fi Loop": laço de 27 s com batida lo-fi.
- **679738**, "Calming Piano Loop 60bpm": tem batida e a etiqueta "game". A percussão competiria com a narração.

## Preparação

Script `producao/som/preparar_musica.py`, com registro em `musica_810857_v7.json`.
- **Só cortes e uma emenda da gravação.** Nada sintetizado.
- **Entrada aos 2,9 s:** a trilha não entra no prólogo do susto. O choque fica sem música e aparece como incidente. Entra com rampa em cosseno de 1,8 s.
- **Uma emenda em cruz:** equal-power, de 2,0 s. Fica aos 63,3 s do episódio, no plano P13, em ponto da grade de compasso (82 bpm, 4/4). A distância espectral entre os dois lados é 0,0055; a do EP04 era 0,012.
- **Saída:** em 1,5 s, junto com o escurecimento final do vídeo, que vem da infraestrutura e foi mantido como você autorizou.

## Mixagem (variantes B e C)

| Parâmetro | Valor |
|---|---|
| Nível da trilha | −8 dB sobre o arquivo preparado (−6 na 1ª montagem; ver D72) |
| Abaixamento durante a fala | 14 dB, **só na banda da voz** (250 Hz–4 kHz); 6 dB na 1ª montagem mascarava 18 palavras (D72) |
| Automação local | 3 palavras (`som/automacao_musica.json`): ataque de acorde sob «e» (68,19 s) −10,1 dB; «que» (132,38 s) −3,8 dB; «é» (114,98 s) −0,7 dB; arquivo usado: `musica_810857_v7_auto.flac` (fora do git) |
| Tempo do abaixamento | ataque de 80 ms, retorno de 0,5 s; segura pausas de até 0,6 s entre frases |
| Calibração | depois do abaixamento, com o loudness final medido no AAC (Manual A5) |

A variante A não tem música.

**Eu não escuto.** A escolha foi feita pelos metadados e por medições: nível, espectro e ausência de percussão e de voz. A aprovação auditiva da trilha é sua.
