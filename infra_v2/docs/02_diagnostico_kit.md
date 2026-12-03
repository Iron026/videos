# 2. Diagnóstico do kit `claude-animation-skills-ptbr`

- Cópia intacta: `infra_v2/kit_original/claude-animation-skills-ptbr.zip`, SHA‑256 `1961a85f…c48e`, com `PROCEDENCIA.md`.
- Todos os testes rodaram numa cópia separada. Nada foi aceito pelo que o kit anuncia.

## O que o kit é

- Um *fork* do repositório `artemnovitckii/claude-animation-skills` (MIT, © 2026 Artem Novitckii) com uma camada de produção em português.
- Tem 12 skills de estilo (graph, kurzgesagt, map-route, breakdown, low-poly, minecraft, minimalistic-graphics, stick-figure, zach-d-films, zach-3d-films, dan-koe, producao-shorts).
- Tem um orquestrador `producao/produzir.py` (roteiro em cenas → clipes → voz → legendas → efeitos → música → transições → MP4).
- Inclui TTS local (Kokoro/Piper), alinhamento com Whisper, efeitos sintéticos (`sfx.py`) e o elenco do stick-figure (`elenco.py`).
- **Não existem `AGENTE.md` nem `CLAUDE.md`** no pacote. As instruções ficam nos `SKILL.md` e no `LEIAME-PTBR.md`.
- **"WillianIA" não aparece em nenhum arquivo.** O autor da camada pt‑BR é desconhecido.

## Testes executados (resultado real)

| Componente | Teste | Resultado |
|---|---|---|
| `producao/verificar.sh` | Execução completa, 53 s | Funcional, com 1 **alarme falso**: "ffmpeg sem libass". `grep -q` com `pipefail` gera SIGPIPE e o teste falha. O libass está presente. |
| graph (2D) | Vídeo de 4 s | OK em 19 s. **Formatação numérica em inglês** ("2,231"), errada para pt‑BR. |
| minecraft (3D) | 1 quadro | OK, 4 s |
| stick-figure | Still | OK |
| zach-d-films (3D) | 60 quadros a 720×1280 | OK: cerca de 1,4 s/quadro estável, 3,7 s no 1º quadro, 88 s no total |
| Playwright do kit | — | **Quebrado aqui.** Fixa `playwright@1.49.1`, cujo navegador não está instalado. Contornado com links simbólicos para o Chromium 1243. |
| GSAP | — | **Quebrado aqui.** Vem do cdnjs (bloqueado, 403). Obtido pelo npm (`gsap@3.12.5`). A licença é "Standard no-charge", **não MIT**. |
| `kit/tts_ptbr.py` (Kokoro) | 23,46 s de fala | OK em 7,8 s (voz `pm_alex`) |
| `kit/words_whisper.py` | Alinhamento | **Quebrado** com PyAV 19: `open() got an unexpected keyword argument 'metadata_errors'`. As dependências Python do kit **não têm versão fixada**. |
| Alinhamento (minha adaptação, que passa um array numpy) | 68 palavras | 64 ouvidas exatamente, 4 interpoladas, 8 s |
| `producao/produzir.py`, áudio | Leitura do código | `loudnorm` é aplicado **antes** da codificação (não mede o AAC). O abaixamento da música é `sidechaincompress` na **banda inteira**. Não há stems nem relatório. |
| Checkpoints/retomada | Busca no código | **Não existe.** Render contínuo, sem manifesto, sem SHA, sem retomada. |
| `serie.json` de exemplo | Leitura | `sfx_transicao: "whoosh"` e transições `slideleft`: **contrariam** as regras de som e de imagem da série (sem whoosh, sem sons de jogo). |
| `kit/sfx.py` | Leitura | 9 sons sintéticos (whoosh, pop, ding, impacto, clique, subida, boing, digitar, sucesso): exatamente o que o EP03 mandou evitar. |

## Funcional × incompleto

| Funcional e útil | Funcional, mas não serve para a série | Quebrado ou incompleto aqui |
|---|---|---|
| Padrão de motor three.js controlado por tempo `t` (determinístico) | 12 estilos visuais prontos: nenhum é a identidade do De Olho no Invisível | Playwright 1.49.1 sem navegador |
| Funções de animação (`anim.js`: kf, easing, câmera) | Stick-figure e elenco: outro estilo de personagem | GSAP pelo cdnjs |
| TTS Kokoro pt‑BR local | `sfx.py`: sons sintéticos | `words_whisper.py` com PyAV 19 |
| Ideia de alinhar a fala com o Whisper | Transições `xfade` decorativas | Dependências sem versão |
| Folha de contato com área segura | `loudnorm` antes do AAC | Formatação numérica em inglês |
| Roteiro em JSON por cena | — | Sem checkpoints, sem validação de MP4, sem stems |

## Licenças

| Item | Licença | Situação |
|---|---|---|
| Kit base (artemnovitckii) | MIT | **Confirmada** (arquivo LICENSE) |
| Camada pt‑BR ("WillianIA") | — | **Não verificada**: sem autor nem licença próprios |
| Kokoro‑82M (modelo e vozes) | Apache‑2.0 | Confirmada no cartão do modelo; uso comercial permitido |
| Whisper / faster‑whisper | MIT | Confirmada |
| three.js | MIT | Confirmada |
| GSAP 3.12.5 | "Standard no‑charge license" | Confirmada no pacote npm; não é MIT. **A infra v2 não usa GSAP.** |
| Fontes do kit (Inter, Poppins…) | OFL | Confirmada. A infra v2 usa a Montserrat do Ep. 02 (OFL). |
| HyperFrames (motor alternativo do kit) | — | **Não verificada**; não foi usado |
| Voz Piper `pt_BR-faber-medium` | — | **Dataset não verificado**; não foi usado |

## Arquitetura do kit — avaliação

- **Reuso:** bom para trocar de estilo, fraco para reaproveitar *objetos* (cada skill tem seu template monolítico).
- **Extensibilidade:** para criar um estilo novo é preciso copiar um template inteiro.
- **Manutenção:** dependências soltas; dois motores de render (HyperFrames e Playwright).
- **Estabilidade/recuperação:** nenhuma. Um render interrompido recomeça do zero.

## Veredito

O kit **não serve como base da série**. Os estilos são outros, o som contraria as regras do EP03, não há checkpoints nem validação, e as dependências quebram aqui.

Servem **peças pequenas**, que foram adaptadas:
- o padrão "motor = função pura de `t`", que permite renderizar qualquer quadro em qualquer ordem;
- `anim.js`;
- o TTS Kokoro pt‑BR;
- a ideia do alinhamento com Whisper;
- o roteiro e storyboard como dados.

Detalhes na matriz de decisão (`03_sistema_anterior_e_matriz.md`).
