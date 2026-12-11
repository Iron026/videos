# EP05 v7 — fontes sonoras e licenças

Todas as gravações são do **Freesound**, licença **CC0 1.0** (domínio público: uso comercial, modificação, sem atribuição).
A licença de cada som foi conferida na página dele no momento do download (`infra_v2/ferramentas/buscar_freesound.py`: só entra som cuja página aponta para `creativecommons.org/publicdomain/zero/1.0`).
Os arquivos são as prévias públicas em MP3 de alta qualidade (o original exige login); ficam **fora do git** (`producao/som/biblioteca/`), com SHA-256 no registro, e são rebaixados por `buscar_freesound.py --restaurar`.
Nada foi sintetizado. Nenhum áudio do YouTube. Nenhum crédito pago. Mixkit e Pixabay não foram usados nesta versão.

## Usadas

| Papel | Id | Título | Autor | Licença | URL | SHA-256 (MP3) |
|---|---|---|---|---|---|---|
| agua | 744446 | Showering | callmethefoo | CC0 1.0 | https://freesound.org/people/callmethefoo/sounds/744446/ | `f73cd4fb59b4e53c…` |
| registro | 870874 | Shower Valves Squeak | CHallSmith | CC0 1.0 | https://freesound.org/people/CHallSmith/sounds/870874/ | `350580cebb78b89b…` |
| contatos | 807384 | Contactor/motor overload relay noises | tt_runscript | CC0 1.0 | https://freesound.org/people/tt_runscript/sounds/807384/ | `3cef4579d30352ad…` |
| seletor | 879759 | Power Strip Rocker Switch - Heavy Expressive Clicks | lihachoff | CC0 1.0 | https://freesound.org/people/lihachoff/sounds/879759/ | `5729e1f4e7b5e893…` |
| passos_sapato | 415301 | Indoor Footsteps.mp3 | Yin_Yang_Jake007 | CC0 1.0 | https://freesound.org/people/Yin_Yang_Jake007/sounds/415301/ | `c39e72f6d62ae228…` |
| gotas | 515361 | gotejamento - dripping water on shower drain | hchiurciu | CC0 1.0 | https://freesound.org/people/hchiurciu/sounds/515361/ | `3b1d479033d16e9c…` |
| musica | 810857 | Piano Ambience chord progression 82bpm (sharps keys not quantized, natural) | CVLTIV8R | CC0 1.0 | https://freesound.org/people/CVLTIV8R/sounds/810857/ | `0859289d16188c7c…` |
| passos_descalco | 197404 | 01-14 Footsteps, Tile, Male Barefoot, Scuffs.wav | SpliceSound | CC0 1.0 | https://freesound.org/people/SpliceSound/sounds/197404/ | `4aaf57fe99004a79…` |
| choque | 643861 | spark2.ogg | Kneeling | CC0 1.0 | https://freesound.org/people/Kneeling/sounds/643861/ | `960093c7562cac48…` |
| toalha | 435296 | Cloth Rustle 8.wav | zazz.sound.design | CC0 1.0 | https://freesound.org/people/zazz.sound.design/sounds/435296/ | `9595050ad949eac7…` |

## Recusadas (com o motivo)

| Id | Título | Motivo |
|---|---|---|
| 440993 | electric power shower / chuveiro elétrico | chuveiro elétrico brasileiro real, mas com tom contínuo 30 dB acima do espectro (855 Hz) |
| 881277 | Short Circuit | etiquetas 'synthesized', 'sci-fi', 'game' — som sintético (proibido, Manual A5) |
| 776446 | ELECArc_Electric arc hum and buzz. A longer movement of electricity, a power station switching arc when decoupled. designed with synth_Anton Bushinskiy_AB FX | 'designed with synth' — sintético |
| 729252 | DSGNSynth_Electric Arc 03_KVV AUDIO_FREE | 'DSGNSynth' — sintético |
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

Registro completo (todas as 65 gravações baixadas na busca, com etiquetas e URL): `producao/som/registro_sfx.json`.
Conferência técnica: `producao/som/conferencia_gravacoes.json` (saturação, dinâmica, tom), `fundo_evento.py` (evento × fundo ≥ 45 dB) e o detector de cliques.

**Narração:** o MP3 original continua fora do git, inalterado (SHA-256 `3e5b3542…cd27`); nenhuma voz nova gerada.
