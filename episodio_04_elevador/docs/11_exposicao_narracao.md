# 11. Exposição da narração no repositório público — diagnóstico e solução segura (v10, 05/12/2026)

**Contexto**
- O repositório `iron026/videos` é **público** (conferido pela API do GitHub: `visibility: public`).
- A licença comercial da narração ElevenLabs do EP04 **ainda não foi confirmada**.
- Regras do usuário que valem aqui:
  - "Mantenha os MP4 fora do repositório público enquanto a licença não for confirmada";
  - "Não reescreva o histórico do Git sem autorização".

## 1. O que contém a narração e onde está

Todos os arquivos abaixo foram adicionados por esta sessão de trabalho. Eles existem **só** no ramo `ccr-131e05e2-fr7w0e`. Não estão no ramo padrão (`claude/episodio-01-navio-qv046w`) nem em `ccr-3e676310-v0rijq`.

| Arquivo | Tamanho | Commit que adicionou | SHA-256 | Situação após a v10 |
|---|---|---|---|---|
| `docs/poc_v2/comparacao_v1_v2_lado_a_lado.mp4` | 3,5 MB | `17c3678` | `e3ff1544…2853433` | **retirado do rastreamento** |
| `poc/saida/episodio_04_elevador_poc_previa_com_legendas.mp4` | 2,9 MB | `0df9c38` | `b051aa26…4de4ff0bb7` | **retirado do rastreamento** |
| `poc/saida/episodio_04_elevador_poc_previa_master_sem_legendas.mp4` | 2,9 MB | `0df9c38` | `e047661e…2aef09b` | **retirado do rastreamento** |
| `poc_v2/saida/episodio_04_elevador_poc_v2_previa_com_legendas.mp4` | 4,6 MB | `7d52bf5` | `fa147329…02e4ff05710` | **retirado do rastreamento** |
| `poc_v2/saida/episodio_04_elevador_poc_v2_previa_master_sem_legendas.mp4` | 4,6 MB | `7d52bf5` | `7ee03146…c06cda0fa1bef0f` | **retirado do rastreamento** |
| `voz/original/EP04_Narracao_1.15x.mp3` (narração completa) | 2,8 MB | `0df9c38` | `5b80df07…` (em `voz/palavras.json`) | **continua rastreado — decisão sua (§3)** |
| `poc/saida/stem_voz.flac` | 1,3 MB | `0df9c38` | `44f94760…` | **continua rastreado — decisão sua (§3)** |
| `poc_v2/saida/stem_voz.flac` | 1,3 MB | `7d52bf5` | `44f94760…` (igual ao da PoC V1) | **continua rastreado — decisão sua (§3)** |

**Os MP4 das prévias completas v8, v9 e v10 nunca entraram no git.** Ficam em `producao/saida/` e `producao/saida/versoes/`, que estão no `.gitignore`.

## 2. O que foi feito na v10 (sem reescrever histórico)

1. `git rm --cached` dos 5 MP4, num commit novo. As cópias locais continuam no disco, com os mesmos SHA-256 acima.
2. `.gitignore` do episódio:
   - ignora `poc/saida/*.mp4`, `poc_v2/saida/*.mp4` e `docs/poc_v2/*.mp4`;
   - o comentário antigo ("MP4 da prévia versionados na entrega com `git add -f`") foi substituído pela regra "nada de MP4 com narração enquanto a licença não estiver confirmada".
3. Manual 2.0, item A8: a regra passa a valer para todo episódio.

**Limite desta solução.** Ela tira os arquivos da ponta do ramo, mas os 5 MP4 continuam acessíveis no **histórico** do ramo `ccr-131e05e2-fr7w0e`, pelos commits `0df9c38`, `7d52bf5` e `17c3678`. Quem souber o hash do commit ainda consegue baixá-los.

## 3. Opções para remover de verdade (cada uma precisa da sua autorização)

| Opção | O que faz | Efeito colateral |
|---|---|---|
| **A. Tornar o repositório privado** (configuração do GitHub, feita por você) | Remove a exposição de tudo, inclusive do histórico e do EP01, sem mexer no git | Nenhum no conteúdo. Repositório deixa de ser público |
| **B. Reescrever o histórico deste ramo** (`git filter-repo` dos 8 arquivos + force push em `ccr-131e05e2-fr7w0e`) | Os arquivos somem do ramo | Muda os hashes de todos os commits a partir de `0df9c38`. Cópias, *forks* e o cache do GitHub podem reter os objetos antigos até a limpeza do GitHub (que pode exigir pedido ao suporte) |
| **C. Excluir o ramo remoto e recriá-lo limpo** | Equivale a B | Mesmos efeitos de B |
| **D. Manter como está** até a confirmação da licença | — | A exposição atual (histórico) continua |

**Recomendação.** A opção A, se o repositório não precisa ser público, é a única que resolve tudo de uma vez sem reescrever nada. Se ele precisa continuar público, a opção B, com sua autorização expressa, inclui o MP3 original e os dois `stem_voz.flac`.

**MP3 original e `stem_voz.flac`: por que continuam rastreados.** Eles são a narração em si. O pedido explícito da v10 citava os MP4. Tirar o MP3 do git também quebra a reconstrução do episódio a partir do repositório (Manual A7). Por isso a decisão é sua:
- tirar do rastreamento, como os MP4;
- ou manter até decidir entre A e B.

Se decidir tirar, o arquivo local fica e o hash já está registrado em `voz/palavras.json` e `producao/voz/narracao.json`.

## 4. Episódios anteriores (só registro: não alterados, conforme pedido)

O ramo padrão também tem narração rastreada do EP01. Por exemplo:
- `episodio_01_navio_v2/episodio/stems/ep01_narracao.flac`;
- `episodio_01_navio_v2/voz/...mp3`;
- vários MP4 de revisão e o `episodio_01_navio/entrega/episodio_01_navio_final.mp4`.

A licença dessa narração não foi conferida nesta rodada. Os arquivos foram deixados como estão porque a regra é "não alterar os episódios anteriores". A opção A cobriria também esses arquivos.

A PoC do pêndulo (`infra_v2/poc_pendulo`) usa voz Kokoro (Apache-2.0), que não tem essa restrição.
