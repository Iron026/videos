# EP05 v8 — fontes sonoras e licenças

## Trilha (escolha do proprietário)

| campo | valor |
|---|---|
| obra | Curiosity Play – Sneaky Whimsical Music |
| autor | Sonican |
| página | https://pixabay.com/music/mystery-curiosity-play-sneaky-whimsical-music-643540/ |
| licença | Pixabay Content License (https://pixabay.com/service/license-summary/): uso comercial permitido, sem atribuição obrigatória, modificação permitida; proibido distribuir o arquivo isolado |
| Content ID | a página da faixa indica "Content ID Registered": o YouTube pode abrir reivindicação (não é strike); contestação com o certificado de licença da Pixabay baixado na conta do proprietário |
| arquivo recebido | `musica_643540_original.mp3` (SHA-256 `8020fa67ccded783…`), 88.503 s, fora do git |
| derivado | `musica_643540_v8.flac` (SHA-256 `960a462acb80bcc5…`), editado por `preparar_musica_v8.py`, fora do git |
| uso | só dentro do vídeo (obra maior); o arquivo de música nunca é distribuído isolado (a licença proíbe) |

**Atenção (Content ID):** a página da faixa indica "Content ID Registered". O YouTube pode abrir uma reivindicação no vídeo publicado (não é strike). A contestação usa o **certificado de licença da Pixabay**, baixado na conta de quem fez o download da faixa (o proprietário). Esse certificado não está no repositório: guardá-lo antes de publicar.

## Efeitos (Freesound, CC0 1.0)

A licença de cada som foi conferida na página dele no momento do download (`infra_v2/ferramentas/buscar_freesound.py`: só entra som cuja página aponta para `creativecommons.org/publicdomain/zero/1.0`). Os arquivos são as prévias públicas em MP3; ficam **fora do git** (`producao/som/biblioteca/`), com SHA-256 no registro, e são rebaixados por `buscar_freesound.py --restaurar`. Nada foi sintetizado. Nenhum áudio do YouTube. Nenhum crédito pago.

| Papel | Id | Título | Autor | Licença | URL | SHA-256 (MP3) |
|---|---|---|---|---|---|---|
| agua | 744446 | Showering | callmethefoo | CC0 1.0 | https://freesound.org/people/callmethefoo/sounds/744446/ | `f73cd4fb59b4e53c…` |
| registro | 870874 | Shower Valves Squeak | CHallSmith | CC0 1.0 | https://freesound.org/people/CHallSmith/sounds/870874/ | `350580cebb78b89b…` |
| contatos | 807384 | Contactor/motor overload relay noises | tt_runscript | CC0 1.0 | https://freesound.org/people/tt_runscript/sounds/807384/ | `3cef4579d30352ad…` |
| seletor | 879759 | Power Strip Rocker Switch - Heavy Expressive Clicks | lihachoff | CC0 1.0 | https://freesound.org/people/lihachoff/sounds/879759/ | `5729e1f4e7b5e893…` |
| passos_sapato | 415301 | Indoor Footsteps.mp3 | Yin_Yang_Jake007 | CC0 1.0 | https://freesound.org/people/Yin_Yang_Jake007/sounds/415301/ | `c39e72f6d62ae228…` |
| gotas | 515361 | gotejamento - dripping water on shower drain | hchiurciu | CC0 1.0 | https://freesound.org/people/hchiurciu/sounds/515361/ | `3b1d479033d16e9c…` |
| passos_descalco | 197404 | 01-14 Footsteps, Tile, Male Barefoot, Scuffs.wav | SpliceSound | CC0 1.0 | https://freesound.org/people/SpliceSound/sounds/197404/ | `4aaf57fe99004a79…` |
| choque (camada, alternativa C) | 171378 | Microwave Powers Up and Short-Circuits | JakIsDead | CC0 1.0 | https://freesound.org/people/JakIsDead/sounds/171378/ | `e66eb8ccd8878432…` |
| choque (camada, alternativa C) | 396240 | Welding_Electric Sparks.wav | weaveofkev | CC0 1.0 | https://freesound.org/people/weaveofkev/sounds/396240/ | `ffd8e3cc4eebf2ea…` |
| toalha | 435296 | Cloth Rustle 8.wav | zazz.sound.design | CC0 1.0 | https://freesound.org/people/zazz.sound.design/sounds/435296/ | `9595050ad949eac7…` |
| enchimento | 384181 | Filling bucket with water | XiiiSamples | CC0 1.0 | https://freesound.org/people/XiiiSamples/sounds/384181/ | `63937593d09cc832…` |
| tampa | 634160 | Remove Knife with Plastic Cover from Drawer | Erbsland-Music | CC0 1.0 | https://freesound.org/people/Erbsland-Music/sounds/634160/ | `f5b509d4522d2045…` |

**Choque:** um único acontecimento sonoro montado de duas gravações reais (curto-circuito de aparelho doméstico 171378 + faíscas 396240), passa-alta 150 Hz (tira o zumbido de 100 Hz), por `som/choque_testes.py`; as três alternativas testadas estão em `som/choque_testes/medidas.json` e `caracteristicas.json`.

## Recusadas (com o motivo)

| Id | Título | Motivo |
|---|---|---|
| 440993 | electric power shower / chuveiro elétrico | chuveiro elétrico brasileiro real, mas com tom contínuo 30 dB acima do espectro (855 Hz) |
| 881277 | Short Circuit | v8 choque: etiquetas futuristic/game |
| 776446 | ELECArc_Electric arc hum and buzz. A longer movement of electricity, a power station switching arc when decoupled. designed with synth_Anton Bushinskiy_AB FX | v8 choque: alternativa A dos testes: zumbido contínuo de arco (irregularidade 1,3 dB; 6 dB abaixo de 350 Hz) |
| 729252 | DSGNSynth_Electric Arc 03_KVV AUDIO_FREE | v8 choque: DSGNSynth (sintético) |
| 470625 | towel rustle | toalha: nível −53 dBFS e zumbido de rede (58,6 Hz, 33 dB) |
| 870603 | Weird Sheet Rustle | lençol: zumbido 57,5 dB a 70 Hz |
| 369869 | Shower handle turn on and off quickly, water shutoff with drips.wav | registro: nível muito baixo (−25 dBFS máx., eventos a −45 dB) |
| 876593 | relay1.wav | relé: evento só 26 dB acima do fundo (mínimo 45) |
| 740252 | Relay 2 | relé: 0,033 % de amostras saturadas (máximo 0 %) |
| 872341 | Click_9 | etiqueta 'game' |
| 679738 | Calming Piano Loop 60bpm | música com batida lo-fi e etiqueta 'game' (competiria com a narração) |
| 338106 | Footsteps, barefoot on wet tile.wav | pé descalço em azulejo molhado (o mais parecido), mas o evento fica só 43,8 dB acima do fundo (mínimo 45) |
| 210878 | highvoltagearc.wav | arco de alta tensão: 0,004 % de amostras saturadas e fundo a 15 dB do evento |
| 868255 | Styrofoam Slow Scraping Rumbling Static Electricity Riser | 'Riser' de isopor (fricção) — não é faísca; riser é proibido |
| 871766 | ELECArc_Sparking Electricity Bed | etiqueta 'game'; cama de arco contínuo (zumbido) |
| 554864 | trimmer.wav | aparador elétrico ('glitch', 'lo-fi') — não é faísca |
| 341617 | Electricity Ambience 2 | ambiência elétrica ('design', 'glitches') |
| 435294 | Cloth Rustle 5.wav | tecido: evento só 31,9 dB acima do fundo |
| 481081 | Foley - Jeans - Rustling - Fabric movement sound.wav | jeans: 28,3 dB acima do fundo e tom em 41 Hz |
| 369642 | 01-31 Footsteps, Wood, Barefoot, Jumps & Scuffs.wav | passos em madeira (piso diferente) com tom de 76 Hz |
| 237393 | Shower Running 02.wav | 'Shower Running 02': milhares de transientes tipo clique na gravação (2ª diferença até 1,0 num sinal de −36 dBFS) — o validador acusou 22 cliques na variante A |
| 802544 | Shower Running (no reverb) | 757 cliques/min na gravação |
| 881463 | Shower - water flowing 1 | cliques (2ª diferença 1,77) |
| 456838 | Shower in bathroom | 76 cliques/min |
| 237392 | Shower Running 01.wav | 132 cliques/min |
| 643861 | spark2.ogg | v8: choque reprovado pelo proprietário (pouco convincente) |
| 536793 | Spark Electric SFX 200927_0054.wav | v8 choque: Cartoon/Cinematic (designed) |
| 413405 | Short Circuit | v8 choque: digital/glitch (sintético) |
| 884358 | Circuit short | v8 choque: etiqueta Synthetic |
| 867585 | Electric Arcs, Relays and Transformer Hum — by GLORB | v8 choque: generative/procedural (sintético) |
| 189630 | Spark | v8 choque: alternativa B dos testes (com 870307): curta demais (0,17 s úteis), estalo seco |
| 814061 | ELECMisc-INT_NOISES-Electrical Hums And Crackles Of A Light Fixture With A Loose Light Bulb_YMLT_NONE_08982261 | v8 choque: zumbido de 41 Hz a 37 dB do fundo |
| 875011 | Electrical Static - crackles and pops | v8 choque: ruído de conector de fone (eletrônico, não falha de instalação) |

**Trilha anterior (v7):** 810857 (CVLTIV8R, CC0) substituída por decisão do proprietário; nada dela é usado na v8.

Registro completo (todas as 93 gravações baixadas nas buscas, com etiquetas e URL): `producao/som/registro_sfx.json`.
Conferência técnica: `producao/som/conferencia_gravacoes.json` (saturação, dinâmica, tom) e o detector de cliques do validador.

**Narração:** o MP3 original continua fora do git, inalterado (SHA-256 `3e5b3542…cd27`); nenhuma voz nova gerada.
