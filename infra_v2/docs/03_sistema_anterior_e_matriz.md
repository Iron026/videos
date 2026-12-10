# 3. Auditoria do sistema anterior, comparação e matriz de decisão

## Fonte e situação dos episódios

- **Ep. 01 e Ep. 02:** auditados no ramo `origin/ccr-3e676310-v0rijq` (somente leitura: `git show`/`git archive`; nada foi alterado). O Ep. 01 também está em `origin/claude/episodio-01-navio-qv046w`.
- **Ep. 03 / APRENDIZADOS_EP03:** **não encontrados** em nenhum ramo acessível. As lições do EP03 citadas no pedido (som, determinismo, emendas em planos estáticos) foram tomadas do texto do pedido.

## O sistema anterior em números (Ep. 02)

| Item | Medida |
|---|---|
| Código do episódio | **112 arquivos, 9 762 linhas** (Python, JS, shell) em `episodio_02_geladeira/` |
| Scripts com rodada ou versão no nome (`_r9`, `_r13c`, `_v4`…) | **158 arquivos** |
| Commits do episódio | 120 neste ramo (mais de 180 contando os outros ramos, segundo o relatório) |
| Rodadas de correção | 13 |
| Render 1080 | 22–26 s/quadro registrados (cerca de 26 h). Nesta máquina, o mesmo motor mediu 4,6–6,6 s/quadro (ver `05_benchmarks.md`). |
| Montagem 1080 | cerca de 22 min |
| Infra compartilhada | `ferramentas_producao/` com 3 ferramentas (quadros repetidos, faces coplanares, meio quadro) |

Diagnóstico: o **conhecimento** do sistema anterior é excelente: o Manual, a parte A, as regras de som, de arredondamento e de checkpoints. O problema é a **forma**. Cada pedido virou um script novo (`comparar_v4_v5`, `render_r13c_e3`, `montar_r13_1.sh`…), e cada episódio reescreve motor, montagem e som do zero. É daí que vem o retrabalho.

## Classificação dos componentes do sistema anterior

| Componente | Classe | Destino na infra v2 |
|---|---|---|
| MANUAL_DE_PRODUCAO, parte A (requisitos) | **Essencial** | Mantido. Quase todos os itens viram verificação automática do `validar.py` ou regra embutida nas ferramentas. Proposta de atualização em `08_proposta_atualizacao_manual.md` (não aplicada). |
| Manual, parte B (preferências) | Essencial | Mantida como está |
| Manual, parte C (checklist por etapa) | Reutilizável | Encurtada: várias etapas viram um comando |
| APRENDIZADOS_EP01/02 | Essencial (conhecimento) | Incorporados às ferramentas e aos limites do validador |
| `ferramentas_producao/varrer_faces_coplanares.py` | **Reutilizável** | Copiada sem alteração para `ferramentas/herdadas/`, com procedência |
| `ferramentas_producao/detectar_quadros_repetidos.py` | **Reutilizável** | Copiada sem alteração |
| `ferramentas_producao/verificar_g0_meio_quadro.py` | Substituída | O resolvedor do storyboard aplica o arredondamento único e alerta sobre limites a meio quadro |
| `detectar_cintilacao.py` | Reutilizável (algoritmo) | Reimplementado em `validar.py` como **triagem**. Limitação medida: traços finos em movimento geram falso positivo. |
| `render_definitivo.py` (manifesto, SHA, blocos, verificação) | Essencial (mecanismo) / **complexo demais** (exceções por rodada) | Generalizado em `render_quadros.py` (169 linhas, sem exceções de rodada) |
| `config/producao.json` | Essencial (ideia) | Virou `config/perfis.json`, único para todos os episódios |
| `motor/render3.js` (810 linhas, Blender → three) | Específico do episódio / pesado | Substituído por `motor/src/nucleo.js` (228 linhas) mais objetos reutilizáveis |
| Pipeline Blender (`blender/*.py`, 2 800+ linhas) | Específico do episódio | Não migrado. Modelagem procedural direto no three.js; Blender só se um episódio exigir |
| `decupagem/planos.py` | Reutilizável (ideia) | Virou `storyboard.json` mais `ferramentas/storyboard.py` |
| `montar_ep02.py` (731 linhas) e `som_*.py` | Essencial (regras) / episódio-específico (código) | Regras levadas para `montar.py` (201 linhas): perspectiva, abaixamento só na banda da voz, loudness no AAC, master, stems, nulo |
| `voz/alinhar_por_pausas.py` | Substituível | `alinhar.py` (Whisper com a grafia do roteiro) |
| Scripts `comparar_*`, `analisar_*_r10`, `*_r13c` | **Redundantes** (cada um resolveu uma rodada) | Eliminados. Viram itens genéricos do validador (master × final, quadros × render, emendas, regressão por hash) |
| VERSAO_1.0.0 e `verificar_recuperacao.py` (55 itens) | Essencial | Mecanismo mantido para a versão final de cada episódio. Na v2, o render determinístico torna a recuperação "re-renderizar e conferir SHA". |
| Catálogo Mixkit (391 faixas, 28 medidas) | Reutilizável | Será a biblioteca de áudio compartilhada. A PoC usou a faixa 168 desse catálogo. |
| Buscador Freesound (CC0) | Reutilizável | Generalizado em `buscar_freesound.py` |
| MP4 em partes de 95 MB com SHA | Essencial | Mantido (preservação) |

## Comparação direta

| Necessidade | Kit | Sistema anterior | Infra v2 (integrada) |
|---|---|---|---|
| Identidade visual da série | Não (outros estilos) | Sim | Sim (fundo #202B57 medido, Montserrat, papel e destaque) |
| Física dirige a animação | Não | Sim | Sim (curvas simuladas → animação; erro medido de 0,0003°) |
| Reuso de objetos e cenas | Fraco (template por estilo) | Fraco (por episódio) | Objetos parametrizados (`objetos/pendulo.js`) e fábricas de cena por nome |
| Storyboard como dados | Sim (por cena) | Sim (`planos.py`) | Sim, ancorado em palavras, com validação |
| Checkpoints e retomada | Não | Sim, mas com exceções | Sim, genérico e testado com falhas injetadas |
| Determinismo | Não avaliado | "Não determinístico" (Manual A3) | **Bit a bit**, provado em 22/22 quadros, processos novos, fora de ordem |
| Som com regras da série | Não (whoosh, loudnorm antes do AAC) | Sim | Sim (regras do Ep. 02 e do pedido do EP03) |
| Validação automatizada | Folha de contato | Muitos scripts por rodada | 1 validador em camadas, 28 itens automáticos, 23 s |
| Tempo 1080 por quadro (nesta máquina) | 1,4 s (720p, outro estilo) | 4,6–6,6 s | 0,33 s (cena da PoC; ver ressalvas no benchmark) |

## Matriz de decisão

Legenda: 1 Adotar do kit · 2 Adaptar do kit · 3 Reutilizar do anterior · 4 Desenvolver só quando necessário · 5 Eliminar

| Módulo | Decisão | Justificativa |
|---|---|---|
| Motor de render (three.js, função de `t`) | **2** | Padrão do kit: qualquer quadro em qualquer ordem, o que viabiliza checkpoints e paralelismo. Reescrito com a identidade da série, perfis e caixas de texto registradas. |
| `anim.js` (kf, easing, câmera) | **2** | Pequeno, MIT, útil. Acrescentado `amostrar()` para as curvas físicas. |
| Estilos e templates do kit (12 skills) | **5** | Não são a identidade da série |
| GSAP | **5** | Licença não MIT, CDN bloqueado, desnecessário |
| Stick-figure e `elenco.py` | **5** para o estilo / **4** para a ideia | O personagem da série deve ser portado quando um episódio pedir. A ideia de "elenco definido uma vez" fica. |
| TTS Kokoro pt‑BR | **1** (para rascunho e teste) | Local, Apache‑2.0, rápido. **Não substitui a voz da série automaticamente.** |
| Alinhamento com Whisper | **2** | `words_whisper.py` quebrado. Reescrito como `alinhar.py`, com a grafia do roteiro e um relatório das palavras interpoladas. |
| `produzir.py` (montagem do kit) | **5** | Loudness antes do AAC, abaixamento na banda inteira, transições decorativas |
| `sfx.py` (sons sintéticos) | **5** | Contraria a regra do EP03 |
| Folha de contato com área segura | **2** | Virou verificação automática por caixas registradas pelo motor |
| Checkpoints e manifesto (Ep. 02) | **3** | Generalizado sem as exceções |
| Regras de som (Ep. 02 e EP03) | **3** | Embutidas no `montar.py` |
| Ferramentas compartilhadas (coplanares, repetidos) | **3** | Copiadas sem alteração |
| Detector de cintilação | **3** | Mesmo algoritmo, agora como triagem |
| Scripts por rodada (`*_rNN`, `comparar_*`) | **5** | O validador genérico cobre esses casos |
| Pipeline Blender | **4** | Só se um episódio precisar de modelagem que o three.js procedural não faça bem |
| Personagem da série no motor v2 | **4** | Ainda não portado (pendência) |
| Biblioteca de áudio compartilhada | **3** | Registro com licença e SHA; arquivos fora do git |
| Preservação (VERSAO_x, partes de 95 MB) | **3** | Mantida para o final de cada episódio |
