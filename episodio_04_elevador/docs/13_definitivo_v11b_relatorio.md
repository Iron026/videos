# 13. EP04 — definitivo v11b (efeitos fluidos e fusões entre cenas) — relatório

**Pedido do usuário:**
> "deixe os efeitos sonoros mais naturais, no quesito fluidez, sinto ele muito duro e interrompe abrupto em algumas partes, conserte isso
> deixe a troca de cenas mais suavez e com uma transição mais fluida e renderize definitivamente"

**Situação:** definitivo 1080×1920, 30 fps, renderizado de novo, montado e validado. Resultado: **44/44** no definitivo e **44/44** na prévia (4ª rodada; as três anteriores e o que cada uma pegou estão no §3).
- **Sem publicação e sem merge.** Push só no ramo `ccr-131e05e2-fr7w0e`.
- **Os MP4 não estão no git**, porque contêm a narração (`11_exposicao_narracao.md`).
- **Mantido:**
  - a narração: mesmo arquivo, sem regerar, cortar ou acelerar;
  - personagens, texturas, estilo, direção de arte e roteiro;
  - os instantes das trocas de plano (mesmo ritmo e mesma sincronia com a fala);
  - o início de todo efeito sincronizado com a animação (`sincronia.py --conferir`: ok, 12 efeitos e 55 passos).
- **Mudou:** a forma como os sons entram e saem, a transição entre cenas e, como consequência medida, o movimento de câmera do S23: a mesma abertura da v11, com uma deriva diagonal de 0,2 m (§3).
- **Revisão humana:** continua obrigatória. Os 10 itens do checklist do EP04 estão em `validacao_final.json`, camada 5.

## Entregas

| Item | Onde | SHA-256 |
|---|---|---|
| **Definitivo com legendas** (1080×1920, 30 fps, 3544 quadros, H.264 CRF 17 + AAC 256 kb/s) | `producao/saida/episodio_04_elevador_producao_final_com_legendas.mp4` | `f7f72d2d…472e83bb` (78,1 MB) |
| **Master sem legendas** | `producao/saida/episodio_04_elevador_producao_final_master_sem_legendas.mp4` | `7ed52d92…afba822068` (76,9 MB) |
| Legendas (ASS queimada e SRT) | `producao/saida/legendas_final.ass`, `legendas_final.srt` | |
| Prévia v11b (540×960), mesma montagem | `producao/saida/episodio_04_elevador_producao_previa_*.mp4` | |
| Validações | `producao/saida/validacao_final.json`, `validacao_previa.json` | |
| Folhas das fusões (antes, 1/3, 2/3, depois de cada fusão, no 1080) | `docs/folhas_previa/fusoes_v11b_1.jpg`, `fusoes_v11b_2.jpg` | |
| Envoltória do stem de efeitos, v11 × v11b | `docs/folhas_previa/efeitos_envoltoria_v11_v11b.jpg` | |
| Folhas de contato do definitivo (1 quadro por plano, do MP4 com legendas) | `docs/folhas_previa/definitivo_v11b_folha_1.jpg`, `definitivo_v11b_folha_2.jpg` | |

A v11 (MP4, stems, legendas e relatórios) está guardada em `producao/saida/versoes/v11/`, fora do git. Antes estavam lá a v10, a v9 e a v8.

## 1. Efeitos sonoros: entradas, saídas e trocas de cena sem corte seco

**O que estava duro (medido no stem de efeitos da v11):**
- 6 quedas abruptas (> 20 dB em ≤ 90 ms), em 10,59, 40,69, 48,76, 50,80, 51,11 e 51,66 s;
- vales a cada troca de plano. Cada camada de ambiente começava e terminava exatamente no corte, com fade linear de 0,25–0,6 s, e o som caía no meio da troca. Na figura `efeitos_envoltoria_v11_v11b.jpg` são os vales cinza em 7,4, 10,6, 14,4, 21,4, 23,5, 97,0 e 101,8 s, entre outros;
- passos, rodas e botão com saída de 8–15 ms.

**O que mudou** (`producao/som/mix.json`, `producao/som/sincronia.py`, `infra_v2/ferramentas/montar.py`):

| Mudança | Como |
|---|---|
| Curva dos fades | cosseno, de potência constante (`"curva_fade": "cosseno"`), no lugar da reta. A saída não "despenca" no fim. |
| Entrada e saída separadas | `fade_in_ms` / `fade_out_ms` por efeito. Sem eles, vale `fade_ms` dos dois lados, como antes. |
| Camadas de ambiente cruzando na troca | entram até 0,3 s antes da troca (800 ms de entrada) e saem até 0,6 s depois (1,2 s de saída; 1,8 s no poço da cabine cheia). A camada que sai e a que entra se sobrepõem durante a fusão de imagem. O hall do início do episódio e o motor do guincho (que liga com a ação) não são antecipados. |
| Efeitos pontuais com cauda natural | portas (+0,6 s e saída de 700–800 ms), cabos do contrapeso (+0,15 s, 900 ms), sinal de chegada e porta (900 ms), esforço do guincho (500 ms). O início sincronizado não muda. |
| Passos, rodas e botão | passos: entrada 5 ms e saída 160 ms; rodas: 300/500 ms; botão: 3/80 ms. Instantes e durações intactos (`--conferir` ok). |
| Transientes da gravação | as extensões foram conferidas contra os picos de cada arquivo: o poço afastando para antes da batida em 26,5 s da gravação 498688. |
| Nível preservado | antecipação e cauda que caíam sobre a fala baixavam o efeito inteiro pela regra de mascaramento (casa de máquinas do S04: −4,6 dB; quadro do inversor: −3,9 dB). Nesses cinco efeitos a antecipação ou a cauda foi encurtada até a folga mínima voltar à da v11 (±0,5 dB). A margem não mudou. |

**Tabela por efeito** (trechos em segundos do episódio; fades entrada/saída em ms; Δ = nível final v11b − v11):

| Efeito | v11 | v11b | Fades v11 | Fades v11b | Δ dB |
|---|---|---|---|---|---|
| hall_tom | 0,00–4,20 | 0,00–4,80 | 400/400 | 400/1200 | −0,6 |
| rodizio_s01 | 0,00–2,00 | 0,00–2,00 | 250/250 | 300/500 | −0,1 |
| porta_fecha_s02 | 2,49–4,29 | 2,49–4,89 | 300/300 | 300/700 | −0,6 |
| exterior | 4,22–7,42 | 3,92–8,02 | 400/400 | 800/1200 | +0,2 |
| poco_distante_s03 | 4,22–7,42 | 3,92–8,02 | 400/400 | 800/1200 | +0,2 |
| casa_maquinas_s04 | 7,43–10,63 | 7,28–11,23 | 400/400 | 800/1200 | +0,1 |
| hall_tom_s05 | 10,67–14,37 | 10,37–14,72 | 400/400 | 800/1200 | +0,0 |
| poco_subida_s06 | 14,41–21,41 | 14,11–22,01 | 500/500 | 800/1200 | +0,0 |
| motor_maquina | 21,45–24,05 | 21,15–24,65 | 250/250 | 800/1200 | +0,1 |
| casa_de_maquinas | 21,45–24,05 | 21,45–24,65 | 300/300 | 800/1200 | −0,9 |
| poco_viagem | 23,55–32,05 | 23,25–32,65 | 500/500 | 800/1200 | +0,1 |
| poco_afastando | 31,85–34,45 | 31,55–34,70 | 900/900 | 800/1200 | +0,0 |
| rodizio_s14 | 35,93–40,75 | 35,93–40,75 | 250/250 | 300/500 | +0,0 |
| porta_fecha_s16 | 40,90–42,70 | 40,90–43,30 | 300/300 | 300/700 | +0,2 |
| guincho_esforco | 44,60–46,00 | 44,60–46,00 | 150/150 | 150/500 | −0,0 |
| guincho_motor | 44,71–48,81 | 44,71–49,41 | 300/300 | 300/1200 | +0,0 |
| contrapeso_cabos | 49,60–51,80 | 49,60–51,95 | 200/200 | 200/900 | −0,4 |
| porta_abre_s24 | 63,26–65,66 | 63,26–65,86 | 300/300 | 300/800 | −1,1 |
| poco_vazia_sobe | 68,49–74,29 | 68,19–74,89 | 500/500 | 800/1200 | −0,1 |
| rodizio_s28 | 74,27–76,20 | 74,27–76,20 | 250/250 | 300/500 | +0,0 |
| porta_fecha_s29 | 76,70–78,30 | 76,70–78,90 | 300/300 | 300/700 | +0,3 |
| bancada_motor_leve | 78,65–81,95 | 78,35–82,55 | 400/400 | 800/1200 | −0,2 |
| poco_equilibrada | 81,94–85,24 | 81,64–85,69 | 400/400 | 800/1200 | −0,6 |
| quadro_inversor | 85,20–88,10 | 85,05–88,70 | 400/400 | 800/1200 | −0,4 |
| poco_cheia_desce | 88,07–96,97 | 87,77–97,47 | 500/500 | 800/1800 | +0,0 |
| hall_tom_s36 | 97,00–101,80 | 96,70–102,05 | 400/400 | 800/1200 | −0,1 |
| exterior_s38 | 101,83–103,63 | 101,53–104,23 | 300/300 | 800/1200 | +0,2 |
| poco_distante_s38 | 101,83–103,63 | 101,53–104,23 | 300/300 | 800/1200 | +0,2 |
| polia_motor | 103,57–106,07 | 103,27–106,67 | 300/300 | 800/1200 | +0,0 |
| hall_tom_fim1 | 106,02–112,22 | 105,72–112,82 | 600/600 | 800/1200 | −0,1 |
| poco_chegando | 106,02–109,02 | 105,72–109,62 | 600/600 | 800/1200 | +0,2 |
| chegada_sinal_e_porta | 108,97–111,87 | 108,97–111,87 | 150/150 | 150/900 | −0,4 |
| hall_tom_fim2 | 112,00–118,13 | 111,70–118,13 | 600/600 | 800/600 | +0,0 |

**Medido depois** (mesmo script, mesmo stem):

| Medida | v11 | v11b |
|---|---|---|
| Quedas > 20 dB em ≤ 90 ms | 6 | 5 |
| Silêncios ≥ 0,25 s no stem de efeitos | 6 (18,9 s) | 4 (16,4 s) |
| Voz − resto por palavra (celular simulado), mínimo | 10,3 dB | 10,4 dB |
| Palavras < 10 dB | 0 de 355 | 0 de 355 |
| Voz − resto por janelas, p5 | 13,2 dB | 13,0 dB |
| Loudness / pico no AAC | −14,2 LUFS / −2,2 dBTP | −14,2 LUFS / −2,1 dBTP |

**As 5 "quedas" que sobram não são cortes.** Conferidas na envoltória de 20 em 20 ms:
- **40,69 s, 50,80 s e 51,11 s:** decaimento natural de impactos da própria gravação (roda batendo na soleira; estalos do cabo). O som sobe de −45 para −25 dBFS e decai em seguida.
- **49,36 s e 51,66 s:** final das saídas de 1,2 s e 0,9 s, já a −48 dBFS, mais de 35 dB abaixo da voz naquele instante.

**Os silêncios que sobram** ficam nas cenas de bancada (S14, S16, S18–S24), onde não há fonte sonora visível. O Manual (A5) só admite camada de fundo com fonte mostrada, e chiado constante é rejeitado pelo canal. A diferença é que agora esses silêncios começam e terminam em cauda, não em corte. O vão de 0,36 s em 78,29 s desapareceu.

## 2. Trocas de cena: fusões

- **Antes:** 42 trocas de plano. 41 eram cortes secos e o S05b tinha fusão de 0,5 s.
- **Agora:**
  - **38 fusões de 0,4 s** (12 quadros) nas trocas de cena;
  - 1 fusão de 0,6 s (S14→S15);
  - a fusão de 0,5 s do S05b, mantida;
  - **4 cortes**, nas continuações do mesmo plano de câmera (S22→S23, S40→S41→S42→S43), onde o corte é invisível;
  - o S01 abre o episódio como antes.
- A fusão começa no primeiro quadro do plano novo, sem mudar o instante da troca. O plano que sai continua a própria animação por baixo, sem congelar.
- **Textos:**
  - os do plano que sai somem na primeira metade da fusão (0,2 s);
  - os do plano que entra acompanham a imagem;
  - texto presente nos dois planos fica fixo, sem piscar. Exemplo: os avisos da bancada.
- **Motor** (`infra_v2/motor/src/nucleo.js`): opção `formato.fusao_textos_saem`, só deste projeto. As caixas registradas para os validadores valem o alfa realmente visível na fusão.
- **Outros projetos não mudam:**
  - PoC V2: 7/7 quadros bit a bit idênticos;
  - PoC do pêndulo (usa fusões, mas sem a opção): quadros de fusão q188, q192, q466 e q470 idênticos.

**Revisão visual:** as 39 fusões estão nas folhas `fusoes_v11b_1.jpg` e `fusoes_v11b_2.jpg`, com 4 quadros cada, tirados dos quadros 1080. As dissoluções são contínuas, sem quadro preto e sem salto. Os textos que saem desaparecem antes de os novos firmarem.

## 3. Validações: quatro rodadas, com o que cada uma pegou

| Rodada | Final | Prévia | O que falhou e a correção (no conteúdo; nenhum detector ou limite mudou) |
|---|---|---|---|
| 1 (todas as trocas em fusão de 0,4 s) | 42/44 | 42/44 | **Sobreposição de setas** no S22→S23 (15 pares de "seta:17658N"): as duas setas, do plano que sai e do que entra, se sobrepunham. Além disso, o motor registrava as caixas do overlay com alfa 1 durante a fusão. **Quadros rápidos** em S15 (q1182) e S43 (q3425). No S43, a folha mostrou o motivo: na continuação S42→S43 a mulher e o carrinho apareciam duplicados por alguns quadros. **Correções:** continuações do mesmo plano de câmera voltam a corte; S14→S15 passa a 0,6 s (testado na prévia: 0,4 s dá 1 quadro, 0,6 s e 0,8 s dão 0); caixas com alfa visível. |
| 2 | 43/44 | **44/44** | **Padrão alternado** em q1802–1810 (S23). A abertura de 0,4 m em 2,2 s dava diferenças entre quadros de 0,07–0,25, em cima do limiar 0,15. A v11 tinha passado por 0,003 (0,147 contra 0,150), e o re-render reprovou só pela codificação. **Tentativa:** abrir 1,3 m na mesma velocidade constante. Diferença mínima sem codificação: 0,146; no MP4, 0 trechos alternados. |
| 3 | 42/44 | 42/44 | Com a câmera abrindo mais, os rótulos "com contrapeso" e "400 kg" se encostavam no fim do S23 (q1830–1850, 24 pares). Duas verificações reprovaram: sobreposição e rótulos prévia × definitivo. **Correção:** o S23 volta à abertura aprovada da v11 (0,4 m) e ganha uma deriva diagonal de 0,2 m em x e y, em velocidade constante. A imagem desloca sem mudar de escala, e os rótulos ficam no arranjo aprovado. Diferença mínima entre quadros 0,233; 0 quadros rápidos (máx 1,4 %). |
| **4 (final)** | **44/44** | **44/44** | Nenhuma falha. |

**Destaques da rodada final:**
- **Formato:** 1080×1920 a 30/1; 3544 quadros nos dois MP4; áudio termina no último quadro; os dois decodificam sem erro.
- **Áudio:** master e com legendas têm áudio idêntico. Os vídeos diferem só na faixa da legenda: fora dela 0,14, dentro 7,06.
- **Quadros:** master = quadros renderizados (PSNR mín 43,4 dB em Y). 0 quadros pretos fora das fusões; 0 padrões alternados; 0 emendas suspeitas.
- **Ciência:** 197/197, com setas medidas nos quadros, inclusive nos quadros de fusão. Cabos, polias, cabine e contrapeso com erro ≤ 0,002 mm / 0,0003°.
- **Textos:** 0 de 6115 caixas fora da área segura; 0 sobreposições. Rótulos prévia × definitivo com mesmo lado e posição em 261 quadros (267 rótulos, 614 caixas no 1080).
- **Velocidade em tela:** 0 quadros rápidos nos 44 planos.
- **Som:**
  - −14,2 LUFS e −2,1 dBTP; 0 cliques; sincronia voz × stem 0,00 ms;
  - 12 efeitos e 55 passos sincronizados com a animação;
  - voz − resto: p5 13,0 dB por janelas; por palavra, mínimo 10,4 dB, com 0 de 355 palavras abaixo de 10 dB.
- **PoC V2:** 7/7 quadros bit a bit idênticos. **PoC do pêndulo:** quadros de fusão idênticos.

**Tempos** (4 processos, bloco 30, configuração provada em `infra_v2/docs/05_benchmarks.md`):
- re-render completo (o motor mudou): final 28 min 29 s, prévia 13 min 33 s. Nas rodadas 3 e 4, só o S23 e o S24 (~1–2 min cada perfil);
- montagem: final 5 min 23 s, prévia 2 min 5 s;
- validação: final ≈ 36 min, prévia ≈ 25 min.

Depois de cada `validar.py`, os dumps de geometria em `/tmp` foram apagados (Manual A0 [v2.1]).

## 4. Arquivos alterados

- `infra_v2/motor/src/nucleo.js`: opção `fusao_textos_saem`, compor com alfa de texto separado e caixas com alfa visível.
- `infra_v2/ferramentas/montar.py`: `fade_in_ms`, `fade_out_ms` e `curva_fade`.
- `episodio_04_elevador/producao/gerar_storyboard.py`:
  - fusões nas trocas de cena;
  - continuações em corte;
  - S15 com fusão de 0,6 s;
  - S23 com a abertura da v11 e uma deriva diagonal de 0,2 m.
- `episodio_04_elevador/producao/storyboard.json` e `storyboard_resolvido.json`, regenerados.
- `episodio_04_elevador/producao/som/mix.json` e `som/sincronia.py`: fades e caudas.
- `infra_v2/docs/manual/MANUAL_DE_PRODUCAO.md`:
  - versão **2.2**: [v2.2] em A4 (fusões) e A5 (efeitos fluidos);
  - cópia da 2.1 em `historico/`;
  - histórico em `HISTORICO_ALTERACOES.md`.

## 5. Pendências (sem mudança)

- **Revisão humana** do definitivo, com os 10 itens do checklist. Nesta rodada, vale ouvir em especial:
  - as trocas de ambiente: rua → poço → casa de máquinas → hall;
  - o fim das portas e dos cabos;
  - as fusões dos planos com pessoas (S01→S02, S14→S15, S28→S29, S35→S36, S36→S37).
- **Licença comercial da narração (ElevenLabs)**: confirmar antes de publicar. Os efeitos são CC0 e estão registrados em `producao/som/`.
- **Publicação e merge**: não autorizados; nada foi publicado.
