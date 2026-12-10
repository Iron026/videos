# 12. EP04 — render definitivo (v11) — relatório

**Situação:** definitivo 1080×1920, 30 fps, renderizado, montado e validado: **44/44** verificações automáticas.
- Gerado depois das 2 correções pedidas (S04 mais clara e música removida) e dos refinamentos técnicos de ruído e serrilhado.
- **Nada foi publicado e não houve merge.** Push só no ramo `ccr-131e05e2-fr7w0e`.
- **Os MP4 não estão no git**, porque têm a narração e a licença dela ainda não foi confirmada (`11_exposicao_narracao.md`).
- **Mantidos:**
  - narração: mesmo arquivo, sem regerar, cortar ou acelerar. 118,13 s, 3544 quadros; stem de voz bit a bit igual ao da v10;
  - personagens, texturas, estilo, direção de arte, roteiro e ritmo dos cortes.
- **Mudou só o necessário:**
  - a iluminação do S04;
  - a música, removida;
  - o movimento de câmera de dois planos (S02 e S23), corrigido para passar no 1080;
  - a taxa do AAC.
- **Revisão humana:** continua obrigatória. Os 10 itens do checklist do EP04 estão no §7.

## Entregas

| Item | Onde | SHA-256 |
|---|---|---|
| **Definitivo com legendas** (1080×1920, 30 fps, 3544 quadros, H.264 CRF 17 + AAC 256 kb/s) | `producao/saida/episodio_04_elevador_producao_final_com_legendas.mp4` (69,5 MB) | `b74329f1…e1fce3b` |
| **Master sem legendas** | `producao/saida/episodio_04_elevador_producao_final_master_sem_legendas.mp4` (67,4 MB) | `bc8ac7fd…6ea7bf` |
| Legendas (queimadas no MP4 e em SRT para as plataformas) | `producao/saida/legendas_final.ass`, `legendas_final.srt` | |
| Prévia v11 (540×960), mesma montagem | `producao/saida/episodio_04_elevador_producao_previa_*.mp4` | |
| Validação completa do definitivo | `producao/saida/validacao_final.json` | |
| Folhas de contato do definitivo (1 quadro por plano, tirado do MP4 com legendas) | `docs/folhas_previa/definitivo_v11_folha_1.jpg`, `definitivo_v11_folha_2.jpg` | |
| S04 antes × depois (v10 × v11, 3 instantes) | `docs/folhas_previa/S04_v10_v11.jpg` | |
| Serrilhado: prévia 540 × definitivo 1080 (mesmos recortes) | `docs/folhas_previa/serrilhado_previa_vs_1080_v11.jpg` | |

A prévia v10 aprovada (MP4, stems e relatórios) está guardada em `producao/saida/versoes/v10/`, fora do git.

## Resumo

| Pedido | Resultado |
|---|---|
| 1. Cena escura em 00:07 (S04, casa de máquinas) | **Iluminada só no próprio plano.** Luma média dos quadros: 11–16 → 98–109 (0 a 255). A luz quente rasante e o contraluz foram mantidos (mesma direção e cor). Somam-se ambiente, exposição e um foco suave de teto sobre motor, polia e cabos. O vídeo inteiro não foi clareado. |
| 2. Remover a música | **Removida do episódio inteiro.** O stem de música está vazio. Voz e efeitos têm stems **bit a bit iguais** aos da v10, porque o nível de cada efeito é calculado em relação à voz. Loudness, inteligibilidade e mixagem foram revalidadas (§2). |
| Ruído e serrilhado | Medidos e corrigidos onde o problema existia (§3): AAC 192 → 256 kb/s; movimento do S02 e do S23. O serrilhado que aparece na prévia vem da resolução 540×960. No 1080, o MSAA 4× fica no nível de uma referência supersampled 2×. |
| Validações finais | Definitivo **44/44**, prévia **44/44**, ciência **197/197**, PoC V2 **7/7** idênticos. |
| Definitivo 1080×1920 30 fps, com legendas + master | Feitos (Entregas). Render com 4 processos e bloco 30, a configuração provada no benchmark da v10: **28 min 49 s**, sem erro e sem quadro descartado. |

## 1. S04 — iluminação da casa de máquinas

- **Onde:** `producao/gerar_storyboard.py`, constante `LUZ_S04`. Só o S04 usa essa luz; os outros planos da casa de máquinas (S08, S09, S27, S39) não mudaram.

| Parâmetro | v10 | v11 |
|---|---|---|
| Ambiente (`env`) | 0,04 | 0,5 |
| Exposição | 0,62 | 0,95 |
| Luz principal (quente, rasante, mesma direção) | 1,6 | 2,2 |
| Contraluz (mesma cor e direção) | igual | igual |
| Foco de teto sobre motor/polia | — | 4 (cone suave, sem sombra própria) |

- **Medido nos quadros:**
  - prévia: q232 16 → 109, q271 13 → 104, q310 11 → 98;
  - 1080: média 14,2 → 105,1 (o S08, outro plano da casa de máquinas, tem 157,8). O S04 continua mais contido que o S08, o que preserva a "expectativa de algo enorme".
- **Visível agora:**
  - o motor azul, a polia com os 5 cabos e as ranhuras;
  - os dois quadros de comando, a alavanca do freio, a base e as marcações amarelas do piso.
- **Quadros rápidos no S04:** 0. Máximo 3,7 % da largura por quadro.
- **Cintilação no S04:** 0 blocos.

## 2. Música removida — revalidação do som

**Como foi feito:** `producao/som/mix.json`, `musica.arquivo = null`. A configuração antiga (faixa, nível, abaixamento, licença) ficou guardada em `musica.removida_v11`.

O `montar.py` já tratava "sem música" (stem vazio, registrado). Nenhuma regra de efeito mudou: cada efeito continua com nível relativo à voz (perspectiva, teto e margem de mascaramento). A mixagem dos efeitos é, portanto, a mesma.

| Medida (AAC final) | v10 (com música) | v11 definitivo (sem música) | Limite |
|---|---|---|---|
| Loudness integrada | −14,2 LUFS | −14,2 LUFS | −14 ± 0,5 |
| Pico verdadeiro | −2,1 dBTP | −2,2 dBTP | ≤ −1,5 |
| Mono (perda L+R) | 3,00 LU | 3,00 LU | ≤ 3,5 |
| Voz − resto, janelas com fala (p5) | 11,8 dB | **13,2 dB** | ≥ 10 |
| Voz − resto por palavra: pior palavra | 10,0 dB | **10,3 dB** | nenhuma < 10 |
| Palavras abaixo de 10 dB | 0 de 355 | 0 de 355 | 0 |
| Cliques | 0 | 0 | 0 |
| Sincronia voz MP4 × stem | 0,00 ms | 0,00 ms | ≤ 2 ms |
| LRA | — | 2,0 LU | (informativo) |

- **Ganho final do episódio:** +4,3 dB para chegar a −14 LUFS sem a música. É o mesmo ganho para voz e efeitos, então a relação voz × efeito não muda.
- **Chiado exposto sem a música** (medido na prévia v11): nas 42 janelas de 100 ms sem voz, a energia acima de 6 kHz tem mediana −70 dBFS. Os maiores valores são o impacto real da porta (S29, 78 s). Não há chiado constante.
- **Piso da gravação da narração nas pausas:** −65 dBFS. A narração não foi processada (regra: não mexer na voz).

## 3. Ruído e serrilhado — diagnóstico e correção

### 3.1 Serrilhado na imagem

**Medição.** 12 quadros de 10 planos foram renderizados no perfil final (1080, MSAA 4×) e numa **referência supersampled 2×**: a cena a 2160×3840, reduzida para 1080 por média de caixa.
- **Quadro parado:** diferença média de 0,9 a 2,3 níveis (de 0 a 255). As maiores diferenças de alta frequência ficaram no desenho do texto dos rótulos, não na geometria.
- **Tremido em movimento** (segunda diferença entre quadros, 4 trechos com câmera andando: S03, S08, S10, S13): 1x ÷ 2x = 1,13 / 1,00 / 1,02 / 0,99.
- **Conclusão:**
  - no 1080, o MSAA 4× já entrega quase o mesmo resultado do supersampling 2×;
  - o serrilhado visível na prévia vem da resolução 540×960 (folha `serrilhado_previa_vs_1080_v11.jpg`: cabos da polia, janelas do prédio, contrapeso);
  - supersampling no episódio inteiro custaria ≈ 2,4× o tempo de render, para um ganho medido de até 13 % em um trecho. Não foi adotado.
- **MSAA 8× e 16×:** testados (S23, 13 quadros), saíram idênticos ao 4×. O motor/navegador limita a 4 amostras. Não há ganho por esse caminho.

**O que a validação do 1080 encontrou (primeira rodada: 42/44)** e foi corrigido **no movimento**, sem mudar detector nem limite:

| Plano | Achado no 1080 | Causa | Correção |
|---|---|---|---|
| S02 | 1 quadro rápido (estroboscopia) | Panorâmica vertical em velocidade constante, no limite de 3 % da largura por quadro. No 1080, um terceiro bloco mediu 3,05 % (na prévia, 2,7 %) | Inclinação final 6,5 → 6,28 (−5 %). Mesma duração e mesmo começo. Agora 0 quadros rápidos, máximo isolado 7,7 % |
| S23 | "Padrão alternado de quadros repetidos" (q1797–1805) | Nenhum quadro repetido: todos diferem do anterior. A câmera partia **do repouso** logo após o corte (≈ 0,2 px por quadro). A borda clara da viga sobre o fundo azul avançava em degraus a cada 2 quadros. O supersampling 2× não resolveu, porque a causa é a velocidade quase nula, não a amostragem | Deriva em velocidade constante (curva linear, como já é no S02), com os mesmos enquadramentos inicial e final. Agora 0 trechos alternados |

### 3.2 Ruído na imagem (codificação)
- **H.264 CRF 17** (mantido), medido no 1080 contra os PNG renderizados, 4 trechos de 60 quadros:
  - PSNR de luminância mínima 44,9 dB, mediana 45,7–47,3 dB;
  - a validação completa mediu PSNR mínima de 43,7 dB nas amostras.
- **CRF 15 com preset slow:** +1 dB, com arquivo 25 % maior. A diferença não é visível, então não foi adotado.

### 3.3 Ruído no áudio (codificação AAC) — corrigido
- **Achado:** a diferença L−R do AAC chegava a −9,2 dBFS no clique do botão (99,7 s), mas os stems são idênticos nos dois canais. Era ruído do codificador.
- **Medição contra o WAV limitado** (codificador `aac` do ffmpeg):

| Taxa | SNR do episódio | Pior janela de 1 s | No clique do botão |
|---|---|---|---|
| 192 kb/s (antes) | 32,6 dB | — | 19,8 dB |
| 224 kb/s | 36,1 dB | 26,6 dB | — |
| **256 kb/s (adotado)** | **44,1 dB** | **38,1 dB** | **42,4 dB** |
| 288 kb/s | 43,8 dB | 37,5 dB | — |

- **Mudança:** `infra_v2/ferramentas/montar.py`, AAC 192 → 256 kb/s, com comentário. O resíduo L−R caiu de −9,2 para −38,6 dBFS. O `validar.py` não mudou.

## 4. Validação obrigatória completa (`validar.py`, executada nesta versão)

| Rodada | Resultado |
|---|---|
| Prévia v11 (antes do definitivo) | 44/44 |
| Definitivo, 1ª rodada | **42/44**: 1 quadro rápido (S02) e 1 padrão alternado (S23). Registro no histórico do git, commit `818aef6` |
| Definitivo, 2ª rodada | Inválida: o disco encheu durante a validação, porque os dumps temporários das validações anteriores não tinham sido apagados. Os dumps foram apagados e a validação foi repetida inteira |
| **Definitivo, 3ª rodada (final)** | **44/44** |
| **Prévia, mesma montagem** | **44/44** |

**Destaques do definitivo:**
- **Formato:** 1080×1920 a 30/1; 3544 quadros nos dois MP4; áudio termina no último quadro; os dois decodificam sem erro.
- **Áudio:** master e com legendas têm áudio idêntico. Os vídeos diferem só na faixa da legenda: fora dela 0,13, dentro 7,09.
- **Quadros:** master = quadros renderizados; 0 quadros pretos; 0 padrões alternados; 0 emendas suspeitas entre blocos.
- **Ciência:** 197/197, com setas medidas nos quadros. Cabine, contrapeso, cabos e polias com erro ≤ 0,002 mm / 0,0003°. 0 interpenetrações; 0 faces coplanares reais.
- **Rótulos:** prévia × definitivo com mesmo lado e posição em 261 quadros (238 rótulos, 565 caixas no 1080); área segura e sobreposições OK.
- **Velocidade em tela:** 0 quadros rápidos em todos os 44 planos.
- **Sons:** sincronizados com a animação (12 efeitos, 55 passos).
- **Checklist humano do EP04:** declarado, com 10 itens.

**Regressão da PoC V2:** 7/7 quadros bit a bit idênticos. A mudança do AAC não afeta quadros.

## 5. Render definitivo
- **Comando:** `render_quadros.py --perfil final --processos 4 --bloco 30`.
- **Tempo:** 28 min 49 s para 3544 quadros, 0 erros, 0 descartes. A estimativa do benchmark era ≈ 33 min.
- **Depois da correção do S02/S23:** só esses dois planos foram re-renderizados (o registro por plano refaz só o que mudou), no definitivo e na prévia.
- **Quadros:** 6,4 GB em `producao/quadros/final/`, fora do git, reconstruíveis pelo repositório.

## 6. O que mudou em arquivos versionados
- `episodio_04_elevador/producao/gerar_storyboard.py`:
  - `LUZ_S04` e objetivo do S04;
  - S02: inclinação final;
  - S23: curva linear;
  - item do checklist sobre música → "sem música, sem ruído".
- `storyboard.json` e `storyboard_resolvido.json`: regenerados.
- `episodio_04_elevador/producao/som/mix.json`: música removida, com a configuração anterior guardada.
- `infra_v2/ferramentas/montar.py`: AAC 256 kb/s.
- Registros (`montagem_*.json`, `validacao_*.json`, legendas) e folhas.
- **Não mudaram:**
  - personagens (`pessoas.js`), estilo e texturas (`estilo.js`, `texturas_estilo.js`), cenas;
  - `render_quadros.py`, detectores e limites;
  - episódios anteriores, V1 e PoC.

## 7. Revisão humana (obrigatória — não substituída pelos testes)

Checklist do EP04, no definitivo com legendas:
1. Narração intacta: legendas, cortes e ações batem com a fala em todo o episódio?
2. Direção de arte: texturas limpas, materiais acetinados, paleta coerente, iluminação agradável?
3. Personagens simples e reconhecíveis; caminhada natural (S01, S02, S36, S42, S43)?
4. Ambientes reconhecíveis sem narração: rua e fachada, halls, cabine, **casa de máquinas (S04 agora iluminada)**?
5. S22/S23: "sem contrapeso" × "com contrapeso" entendido no celular? (O S23 agora recua em velocidade constante.)
6. S26, S31, S33–S35: massas, setas, motor e energia batem com a narração?
7. Rótulos e valores legíveis no celular, dentro da área segura?
8. Passos, rodas, botão e portas no instante da ação, discretos?
9. **Sem música:** voz e efeitos limpos, sem chiado, clique ou ruído de codificação?
10. Ritmo dos cortes; encerramento na conclusão, sem vinheta após a narração?

## 8. Antes de publicar (decisões suas)
- **Licença comercial da narração ElevenLabs:** precisa ser confirmada.
- **Exposição da narração no histórico do repositório público:** opções A–D em `11_exposicao_narracao.md`.
- **Publicação e merge:** não feitos; dependem de autorização sua.
