# 5. Benchmarks (medidos nesta máquina, 03/12/2026)

Máquina: 4 vCPU Xeon 2,1 GHz, 15,7 GB, **sem GPU** (WebGL2 via SwiftShader).
Dados brutos em `docs/medidas/*.json`. Ferramenta: `ferramentas/medir_desempenho.py`, que mede tempo por quadro, CPU de toda a árvore de processos, pico de memória e bytes.

## 5.1 Configurações de render (infra v2, cena da PoC)

- Amostra: 20 quadros (P1 q60–69 com os dois pêndulos; P5 q650–659 em close‑up), 1 processo.
- Tempos por quadro sem o 1º quadro. "Carga" é o tempo para abrir o motor.

| Configuração | Largura | Carga (ms) | 1º quadro (ms) | **ms/quadro (mediana)** | máx | Núcleos usados | Memória pico (MB) | KB/quadro |
|---|---|---|---|---|---|---|---|---|
| rascunho (¼, sem MSAA/sombra/bloom) | 270 | 1012 | 19 | **17** | 26 | 1,32 | 633 | 97 |
| prévia (½, MSAA 4, sombras 1024, bloom) | 540 | 1171 | 112 | **99** | 121 | 1,29 | 768 | 330 |
| prévia + AO (GTAO) | 540 | 1525 | 416 | **413** | 481 | 1,15 | 786 | 331 |
| final (1080, MSAA 4, sombras 2048, bloom) | 1080 | 1258 | 369 | **331** | 369 | 0,84 | 1091 | 1021 |
| final sem MSAA | 1080 | 1182 | 267 | 266 | 434 | 1,13 | 898 | 1017 |
| final sem sombras | 1080 | 1326 | 379 | 327 | 392 | 1,13 | 1038 | 1021 |
| final sem bloom | 1080 | 1117 | 266 | **187** | 229 | 1,15 | 1086 | 993 |
| final + AO (GTAO) | 1080 | 2671 | 1509 | **1615** | 1770 | 1,06 | 1138 | 1023 |
| final, captura JPEG | 1080 | 1326 | 483 | 345 | 387 | 1,09 | 1077 | 94 |
| final, captura por screenshot | 1080 | 1295 | 559 | 521 | 591 | 1,07 | 1088 | 427 |

Leitura:
- **AO multiplica o custo por cerca de 4–5×** (99 → 413 ms em 540; 331 → 1615 ms em 1080). É o maior custo. Por isso fica desligado por padrão e ligado só por plano, quando a revisão pedir.
- **Bloom custa cerca de 145 ms/quadro em 1080** (331 → 187). As sombras quase não custam nesta cena (331 → 327). O MSAA 4× custa cerca de 65 ms.
- A **captura PNG pelo canvas é a melhor opção**:
  - O JPEG não economiza tempo (345 ms), só disco (94 KB contra 1021 KB), e degrada o quadro antes do x264.
  - O screenshot custa +190 ms/quadro.
- **Um processo usa só cerca de 1,1 núcleo** de 4: o SwiftShader não satura a máquina. Daí o paralelismo (5.2).

## 5.2 Paralelismo (vários processos de captura)

N processos simultâneos, cada um com os mesmos 20 quadros em 1080 (perfil final). A parede inclui a carga do motor.

| Processos | Parede (s) | Quadros | Quadros/s | Vazão relativa |
|---|---|---|---|---|
| 1 | 8,09 | 20 | 2,47 | 1,00× |
| 2 | 8,38 | 40 | 4,78 | 1,94× |
| 3 | 9,18 | 60 | 6,54 | 2,65× |
| 4 | 9,97 | 80 | 8,03 | **3,25×** |

- **Todos os 200 quadros saíram idênticos bit a bit ao render em série** (SHA‑256).
- Implementado como `render_quadros.py --processos N`.
- No render completo em 1080 com 4 processos, as duas execuções do teste de interrupção (380 e 370 quadros) deram 7–8 quadros/s.

## 5.3 Pipeline completo da PoC (24,93 s, 748 quadros)

| Etapa | Prévia 540 | Final 1080 |
|---|---|---|
| Render | 113 s (1 processo, blocos de 30) | cerca de 100 s (4 processos; somando a execução interrompida e a retomada: 45 s + 56 s) |
| Montagem (vídeo, mix, legendas, loudness no AAC em até 4 passes, master, stems) | 16–18 s | 41 s |
| Validação completa (28 itens + triagem) | 23 s | 53 s |
| Tamanho MP4 com legendas / master | 1,58 MB / 1,51 MB | 3,24 MB / 3,09 MB |
| Quadros em disco | cerca de 0,33 MB/quadro | cerca de 1,0 MB/quadro (cerca de 0,75 GB) |

- Retomada sem trabalho a fazer: **0,33 s** (prévia) e **0,74 s** (1080), conferindo SHA‑256 de todos os quadros.
- Custo fixo por bloco: o navegador abre em cerca de 1,2 s por bloco. Com blocos de 30 quadros na prévia, isso é cerca de 25 % do tempo. Blocos maiores reduzem esse custo, à custa de perder até um bloco numa interrupção.

## 5.4 Comparação entre motores — com ressalvas

As cenas **não são equivalentes**: o Ep. 02 tem 47–73 mil triângulos e AO; a PoC tem 10–20 mil. Os números abaixo **não** permitem afirmar "o motor v2 é N× mais rápido". Eles mostram o custo de cada configuração.

| Motor e cena | Configuração | s/quadro, 540 | s/quadro, 1080 |
|---|---|---|---|
| Ep. 02 `render3.js`, A1 (72 736 triângulos) | MSAA 4, AO 16, bloom 0,18 | 1,55 | **4,64** |
| Ep. 02 `render3.js`, A1 | MSAA 4, **sem AO**, bloom 0,18 | — | **2,89** (10 quadros) |
| Ep. 02 `render3.js`, C3 (46 964 triângulos) | MSAA 4, AO 16, bloom 0,18 | 1,79 | 6,60 |
| Kit zach-d-films (outro estilo) | padrão do kit | — | cerca de 1,4 a 720×1280 |
| infra v2, PoC (9 748–19 532 triângulos) | final (sem AO) | 0,099 | **0,331** |
| infra v2, PoC | final + AO | 0,413 | 1,615 |

- O registro do Ep. 02 diz 17–26 s/quadro em 1080 (cerca de 26 h). Nesta máquina, sem concorrência, o mesmo motor mediu 4,6–6,6 s/quadro. **A diferença está no ambiente e na concorrência daquela execução, não no motor.** Isso já é um ganho disponível para o Ep. 04, independente da infra v2: medir antes de assumir.
- O que dá para afirmar com segurança:
  - **AO custa 1,6–1,75 s/quadro em 1080** no Ep. 02 (4,64 − 2,89) e na PoC (1,615 − 0,331);
  - **paralelismo de 3,25×** sem mudar nenhum pixel;
  - **retomada em menos de 1 s.**

## 5.5 Determinismo (estabilidade)

| Teste | Resultado |
|---|---|
| 22 quadros da prévia, processo novo, fora de ordem e em posições de bloco diferentes | 22/22 idênticos |
| 748 quadros da prévia depois de mudar o motor (semente do AO; AO desligado na prévia) | **748/748 idênticos** (prova de regressão) |
| 20 quadros em 1080, 1–4 processos em paralelo | 200/200 idênticos ao serial |
| 20 quadros da prévia do benchmark × render da PoC | 20/20 idênticos |
| **AO (GTAO) do three.js, dois processos** | **0/20 idênticos**: 0,11–0,24 % dos pixels, até 80 níveis |
| Causa encontrada | `GTAOPass` gera a textura de ruído com `SimplexNoise(Math.random)` |
| AO com semente fixa (correção no `nucleo.js`) | **5/5 idênticos** |
| Motor do Ep. 02 (cópia no scratchpad), AO 16, 2 execuções | Diferentes: 25 % dos pixels, média 0,49 nível |
| Mesmo motor, com semente no AO | Diferença cai para 0,06 % dos pixels, média 0,001 nível. O resíduo (captura por screenshot JPEG?) não foi investigado. |

Consequência: a regra do Manual A3 ("render por software não é determinístico; medir a variação natural") vinha, **em grande parte, do ruído aleatório do AO**. Na infra v2 o render é determinístico, inclusive com AO. Isso permite:
- **provar regressão por SHA**, sem medir variação natural;
- **retomar e paralelizar** sem emendas visíveis;
- reconstruir quadros perdidos com o container.

## 5.6 Esforço — números, sem percentuais inventados

| Medida | Ep. 02 | PoC na infra v2 |
|---|---|---|
| Código específico do episódio | 9 762 linhas em 112 arquivos (90 s, personagem, cenas complexas) | **374 linhas** (`cenas.js` 176, `pendulo.py` 112, `storyboard.json` 50, `mix.json` 36), mais 100 do objeto reutilizável `pendulo.js` |
| Infraestrutura compartilhada reutilizável | 3 ferramentas (65 linhas) | 1 408 linhas (motor, ferramentas, validador, instalador, perfis) |
| Scripts por rodada | 158 | 0 |

**Ressalva:** os escopos são muito diferentes (25 s × 90 s; sem personagem × com personagem). A redução real de esforço só será conhecida no Ep. 04. Ver "como verificar" em `07_plano_migracao_e_pendencias.md`.

## 5.7 EP04 no perfil final (1080×1920): processos e tamanho de bloco (05/12/2026, rodada v10)

**Condições do teste**
- Planos S01, S22, S34 e S43 da produção do EP04: 357 quadros, com pessoas, bancada com rótulos e casa de máquinas.
- Perfil `final`, com o `render_quadros.py` real e saída em pasta temporária. **Não** é o render definitivo.
- Máquina de 4 CPUs e 15,7 GiB, sem outra carga.
- Memória: soma da PSS da árvore de processos (orquestrador, Node, Chromium), amostrada a cada 1 s.
- Interrupção: `SIGKILL` no **grupo inteiro** de processos (simula queda do contêiner), seguido do mesmo comando para retomar.
- Cada configuração rodou **uma vez**. A variação entre execuções iguais não foi medida nesta rodada.

| Execução | Parede total | Quadros/s | Pico de memória | SHA-256 × 1 processo | Manifestos |
|---|---|---|---|---|---|
| 1 processo, bloco 30 (referência) | 598,4 s | 0,60 | 1,19 GiB | — | 357 OK |
| **4 processos, bloco 30** | **201,2 s (2,97×)** | 1,77 | **4,05 GiB** | **357/357 idênticos** | 357 OK |
| 4 processos, bloco 30, morto aos 50 s + retomada | 50,0 + 156,3 = 206,3 s | — | 4,05 GiB | **357/357** | 357 OK |
| 1 processo, **bloco 60** | 549,2 s (−8,2 %) | 0,65 | 1,17 GiB | **357/357** | 357 OK |
| 1 processo, bloco 30, morto aos 200 s + retomada | 200,8 + 401,3 = 602,1 s | — | 1,17 GiB | **357/357** | 357 OK |
| 1 processo, bloco 60, morto aos 200 s + retomada | 200,2 + 380,3 = 580,5 s | — | 1,17 GiB | **357/357** | 357 OK |

**Retomada depois da queda**
- **4 processos:** 102 quadros válidos ficaram no manifesto. Os 4 restos de captura (`_tmp_*`), um por processo, foram removidos na retomada, que renderizou só os 255 que faltavam. Custo da queda: +5,1 s.
- **1 processo, bloco 30:** 151 quadros válidos e 1 resto de captura. Custo: +3,7 s.
- **1 processo, bloco 60:** 155 quadros válidos e 2 restos de captura. Custo: +31,3 s em relação ao bloco 60 sem queda.
  - Um quadro (S22 q1777) já tinha sido gravado, mas a queda veio antes do registro no manifesto. Na retomada ele foi tratado como **órfão**: movido para `_descartados/` (nunca apagado) e renderizado de novo, com o mesmo SHA-256 final.
  - Sem repetição, não dá para separar quanto desses 31 s é custo do bloco maior e quanto é variação entre execuções.
- Em todos os casos:
  - 0 inconsistências entre manifesto e arquivo;
  - 0 quadros a mais ou a menos;
  - as emendas entre blocos foram conferidas ao fim de cada execução (rc 0).

**Equivalência com o que foi mostrado ao usuário.** As 12 amostras 1080 da v10 que caem nesses planos (capturadas por `captura.mjs`) são **idênticas bit a bit** aos quadros do `render_quadros.py` no perfil final.

**Validadores.** Os quadros são idênticos byte a byte, então qualquer validador que leia os quadros dá o mesmo resultado com 1 ou 4 processos. Manifestos e emendas foram conferidos por execução (tabela acima). A validação completa do vídeo definitivo continua obrigatória depois do render.

**Decisão (v10)**
- **Recomendado para o definitivo: 4 processos, bloco 30.**
  - Provado nesta máquina no perfil final: equivalência, manifestos, duas execuções completas, queda e retomada.
  - Pico de 4,05 GiB de 15,7 GiB.
- **Bloco 60 provado sozinho, mas não adotado.** Ganha 8 % com 1 processo, mas não foi testado junto com 4 processos. Com menos blocos, o fim do render fica pior distribuído entre os processos. A regra do usuário é "não combinar otimizações ainda não validadas".
- **Modo de segurança: 1 processo, bloco 30.** Bit a bit igual ao de 4 processos.
- **Estimativa para o definitivo**, a partir deste subconjunto (os planos não são uma média exata do episódio):
  - 3544 × 0,563 s ≈ **33 min** com 4 processos;
  - 3544 × 1,676 s ≈ **1 h 39 min** com 1 processo.

### 5.8 Render definitivo do EP04 (v11) — confirmação em produção
- **Configuração:** perfil final 1080×1920, `--processos 4 --bloco 30`, a recomendada em §5.7.
- **Resultado:** 3544 quadros em **28 min 49 s**, 0 erros, 0 descartes. A estimativa de §5.7 era ≈ 33 min.
- **Validação:** `validar.py` 44/44, com 0 emendas suspeitas entre blocos.
- **Re-render parcial (S02 e S23):** 123 quadros em ≈ 1 min no final.
- **Serrilhado** (medido na v11; detalhes em `episodio_04_elevador/docs/12_definitivo_relatorio.md` §3):
  - supersampling 2× (`escala=2`) custou 2,4× o tempo por quadro, para diferença média de 0,9–2,3 níveis contra o MSAA 4×;
  - MSAA 8×/16× saiu idêntico ao 4×.

### 5.9 Definitivo v11b do EP04 (fusões e efeitos) — re-render completo
- **Re-render completo** do perfil final, com a mesma configuração (`--processos 4 --bloco 30`): **28 min 29 s**, 0 erros. Foi completo porque o hash do motor mudou (`fusao_textos_saem`) e todos os planos foram descartados pelo registro. A prévia levou 13 min 33 s.
- **Fusões não custam tempo de render perceptível.** Nos 12 quadros de cada fusão, o motor compõe dois planos (render 3D duplo), mas o total ficou igual ao da v11 (28 min 49 s): a diferença está no ruído entre rodadas.
- **Montagem:** final 5 min 23 s; prévia 2 min 5 s.
- **Validação:** final ≈ 36 min; prévia ≈ 25 min.
- **Re-render parcial (S23 + S24, S24 por fusão com o S23):** ≈ 1 min 15 s no final.
- **Geração só dos stems** (sem quadros), para medir o áudio antes da montagem: ≈ 9 min com o render rodando ao lado. Sem `stdin` fechado (`< /dev/null`), o processo em segundo plano parou à espera do ffmpeg.

