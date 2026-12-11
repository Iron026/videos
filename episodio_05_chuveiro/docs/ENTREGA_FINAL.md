# EP05: entrega final, vídeo definitivo 1080 × 1920 validado

**"Como o chuveiro elétrico aquece a água em segundos?"** · vertical 9:16, 1080 × 1920, 30 qps, 146,933 s · 11/12/2026.

> **Situação:** definitivo renderizado, montado e validado; pronto para a sua revisão final e publicação.
>
> - **Nada foi publicado.** Também não houve push: os commits estão só neste contêiner temporário e se perdem quando a sessão for recolhida.
> - **Eu meço, mas não assisto nem escuto como uma pessoa.** A revisão final é sua.
> - **Licenças:**
>   - trilha "Curiosity Play" (Sonican) da Pixabay: Pixabay Content License, com **Content ID registrado** (ver seção 6);
>   - efeitos: só gravações reais **CC0** do Freesound;
>   - narração original preservada.
>   - Os arquivos de mídia ficam **fora do git**.

## 1. Arquivos entregues (fora do git: contêm a narração)

Pasta `episodio_05_chuveiro/producao/saida/definitivo/`. SHA-256 completos em `docs/final/SHA256SUMS.txt`.

| arquivo | SHA-256 |
|---|---|
| **Vídeo definitivo com legendas** `episodio_05_chuveiro_producao_final_com_legendas.mp4` (119 MB) | `48ec2090…492c14` |
| **Master sem legendas** `episodio_05_chuveiro_producao_final_master_sem_legendas.mp4` (118 MB) | `3acaf413…0de1371` |
| Legendas SRT `legendas_final.srt` (e ASS) | `65d1d798…667bb3` |
| Stem de voz `stem_voz.flac` | `91a74762…47c8fa` |
| Stem de música `stem_musica.flac` | `02908137…3dd68f` |
| Stem de efeitos `stem_efeitos.flac` | `b20c3526…f3b2b` |
| Narração original (inalterada, fora do git) | `3e5b3542…cd27` |

**Documentação** (no git):

| item | onde |
|---|---|
| Folha de contato do definitivo, 1 quadro por segundo | `docs/final/folha_contato_definitivo_1.jpg`, `_2.jpg` |
| Comparativo dos problemas corrigidos, v8 × v9 no mesmo quadro | `docs/v9/correcoes_v8_x_v9_1.jpg`, `_2.jpg` |
| Amostras 1080 dos trechos críticos | `docs/v9_amostras_1080.jpg` |
| Auditoria quadro a quadro (cortes v8 × v9, suspeitos) | `docs/v9/auditoria_quadros_v8_x_v9.json` |
| Mapa de efeitos do definitivo | `docs/final/mapa_efeitos_definitivo.md`/`.csv` |
| Licenças e procedência | `docs/v8/fontes_e_licencas.md`; `docs/LICENCAS_E_PROCEDENCIA.md` |
| Edição musical | `docs/v8/edicao_musical.md` |
| Choque (alternativas e escolha) | `docs/v8/choque.md` |
| Decisões | `docs/decisoes/registro_decisoes.md` (D85–D97 nesta etapa) |
| Aprendizados | `docs/APRENDIZADOS_EP05.md` (1–60) e `docs/APRENDIZADOS_EP05_CONSOLIDADO.md` |

## 2. Relatório de validação do definitivo (`validar.py --perfil final`)

**38/38 verificações automáticas.**

| camada | verificação | resultado |
|---|---|---|
| 1 | resolução, fps e quadros (final e master) | 1080 × 1920 @ 30; 4408 = storyboard |
| 1 | decodificação inteira | sem erros |
| 1 | áudio termina no último quadro | 146,933 s |
| 1 | loudness / true peak no AAC | **−14,2 LUFS / −2,1 dBTP** (limite −14 ± 0,5 / ≤ −1,5) |
| 1 | perda em mono | 3,10 LU (≤ 3,5) |
| 1 | silêncio no fim / cliques | −85,7 dBFS / 0 |
| 1 | sincronia voz MP4 × stem | 0,00 ms |
| 1 | legendas | começam na palavra (0,0 ms); 364/364 palavras; blocos curtos |
| 1 | master = quadros renderizados | PSNR mínimo 42,0 dB |
| 1 | final × master | diferem só na faixa da legenda |
| 1 | textos na área segura / sem sobreposição | 0 / 0 |
| 1 | quadros pretos fora das fusões / padrão alternado de repetidos | 0 / 0 |
| 2 | modelo físico | 42 testes + 8 controles negativos |
| 2 | números na tela = modelo | 19 ocorrências, 0 divergentes |
| 2 | coerência física quadro a quadro | 0 violações |
| 2 | sincronia física × narração | pressão, fecha, abrem, verão, inverno: ok |
| 2 | controles negativos da ciência | 4/4 reprovaram |
| 2 | contato medido na geometria do motor | ok |
| 2 | sons sincronizados com a animação | 32 efeitos, 14 passos |
| 2 | animação dos personagens | 0 falhas; 19/19 controles negativos |
| 3 | nada perto demais da câmera | mínimo 0,32 m |
| 3 | faces coplanares | 0 |
| 3 | estroboscopia (≤ 3 % da largura por quadro) | **0 quadros** |
| 3 | emendas de render | 0 |
| 4 | inteligibilidade no celular simulado | p5 15,6 dB; **0 de 361 palavras < 10 dB** (mínimo 11,5) |

**Integridade:**
- manifestos de render com SHA-256 por quadro, todos coerentes com o código final (simulação: 0 quadros a renderizar);
- nulo da soma dos stems: −221,6 dBFS;
- H.264 High yuv420p + AAC LC 48 kHz estéreo, compatível com celulares.

**Testes científicos repetidos:**
- `ciencia/modelo_chuveiro.py`: 42 testes + 8 controles negativos; `modelo.json` idêntico bit a bit;
- T04, flecha do diafragma e folga dos contatos: **6/6, idêntico à v8**;
- recipientes: volume = vazão × tempo, razão das alturas 0,5000 em 392 amostras, 3/3 controles negativos.

**Auditoria pós-render** (análise temporal dos 4408 quadros em 1080, mais folhas densas):
- os suspeitos restantes são movimentos naturais: piscada de olho, gestos de mão e a vibração da escala atômica;
- os cortes que ficaram são intencionais (seção 4).

## 3. O que foi corrigido nesta etapa (v8 → v9 → definitivo)

| quando | problema (medido) | causa | correção |
|---|---|---|---|
| **01:53–01:57** | corte P24→P24b, razão 61× o movimento vizinho | dois enquadramentos distintos | uma trajetória contínua: diafragma → contatos («abrem») → resistência («0 W») → recua; razão 1,0 |
| **02:14** | a tampa sumia por 7 quadros (q4036–q4042) | a revelação ia a 1,0 e voltava sem pausa; o modelo esconde a tampa em ≥ 0,98 | abre até 0,62, segura 0,45 s e fecha; a tampa fica sempre em quadro |
| 00:24, 00:28, 00:32, 00:35 | cortes P07→P07b→P08→P08b→P09 (razão 31–123) | trocas de lado e de escala | trajetória contínua da entrada da água até o plano geral |
| 00:44, 00:47, 00:50 | cortes na escala atômica (5–11) | idem | órbita contínua |
| 00:56, 01:01, 01:04, 01:07 | cortes P13…P15 (39–90) | idem | trajetória contínua |
| 01:21, 01:32 | cortes da comparação (73, 86) | idem | contínuas; 01:26 (entrada dos recipientes) é corte intencional |
| 01:43 | corte P21→P22 (155) | idem | contínua |
| 01:29 | a água de um recipiente sumia num quadro | z-fighting com o piso de sombra | piso sem gravar profundidade, recipientes 5 mm acima |
| 01:25,9 | a água piscava no início do enchimento (achado no 1080) | superfície coincidente com o fundo | começa 2 mm acima e ganha opacidade |
| 00:30, 01:53 | o realce dos contatos acendia/apagava num quadro | estado em degrau aplicado direto ao brilho | rampa causal de 0,25 s a partir do instante exato |
| 01:55 | a água da câmara sumia em 0,1 s | nível booleano | escoa em 1,2 s |
| 01:43–01:49 | o seletor mudava com o chuveiro ligado | — | seletor só com o chuveiro **desligado** + aviso «mude o seletor com o chuveiro desligado» |
| 00:05 | 1 quadro rápido no 1080 (braço subindo para apontar) | detector mais sensível em 1080 | gesto em 1,8 s e braço menos estendido |
| textos | sumiam no meio do movimento | corte invisível | saem em fade ou continuam no plano seguinte |
| choque | — | escolha sua | **alternativa E** (seus arquivos: estalo 189630 + zumbido 740198, CC0) |

## 4. Cortes mantidos de propósito

| tempo | corte | motivo |
|---|---|---|
| 00:07 | P02→P03 | personagem, câmeras da v6 |
| 00:16 | P04→P05 | olhar do personagem → chuveiro |
| 01:26 | P18→P19 | montagem nova do experimento: os recipientes entram |
| 02:01 | P25→P26 | lembrança → presente |
| 02:06 | P27→P28 | eletricista, câmeras da v6 |
| 02:12 | P29→P30 | o banho → o chuveiro |

As trocas de cena usam fusões de 0,6 a 1,0 s. Nenhum corte foi transformado em fusão nesta etapa.

## 5. Preservado

- personagens, rig e atuação (exceto o gesto de apontar do P02, mais lento: correção de estroboscopia no 1080);
- modelagem do chuveiro (o modelo só ganhou o nível de água numérico opcional);
- identidade visual, roteiro, narração (SHA-256 inalterado) e legendas;
- trilha Curiosity Play e direção sonora;
- ciência: mesmos estados, tempos e números;
- EP01, EP02, EP04 e `infra_v2/` sem alteração.

## 6. Pendências antes de publicar

1. **Certificado de licença da Pixabay (Content ID):** a faixa "Curiosity Play" tem Content ID registrado. Baixe e **guarde o certificado de licença** na sua conta da Pixabay **antes de publicar**: ele é usado para contestar uma eventual reivindicação no YouTube, que não é strike.
2. Plano da ElevenLabs na data da geração da narração: evidência pendente (`docs/LICENCAS_E_PROCEDENCIA.md`).
3. D01 (nome do arquivo da narração) e D03 («um/o mecanismo», escuta em 28,98–29,14 s): pendências antigas, para a sua escuta.
4. Sua revisão final do definitivo. Push e publicação só com pedido explícito.
