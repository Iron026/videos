# Licenças e procedência: auditoria da integração (10/12/2026)

**Escopo**
- Condições de licença da narração.
- Auditoria das regras de exclusão (`.gitignore`).
- Inventário de arquivos sensíveis ou sem licença confirmada que **já estão no git**.

**O que não foi feito nesta etapa**, por decisão do proprietário:
- nenhum arquivo foi excluído;
- o histórico não foi reescrito;
- a visibilidade do repositório não mudou. O repositório continua **público**.

---

## 1. Narração ElevenLabs: condições de uso comercial

**Fontes oficiais consultadas em 10/12/2026.** Os termos podem mudar; conferir de novo antes de publicar.
- [Can I publish the content I generate on the platform?](https://elevenlabs.io/docs/help-center/legal/can-i-publish-the-content-i-generate-on-the-platform)
- [What happens to my content after my subscription ends?](https://help.elevenlabs.io/hc/en-us/articles/15993008593297-What-happens-to-my-content-after-my-subscription-ends)
- [ElevenLabs Terms of Service](https://elevenlabs.io/terms-of-use)
- [Voice Library Addendum](https://elevenlabs.io/vla)
- [Voice Library (documentação)](https://elevenlabs.io/docs/eleven-creative/voices/voice-library)

| Condição | O que a ElevenLabs informa |
|---|---|
| Plano gratuito | Sem licença comercial. O uso não comercial exige atribuição ("elevenlabs.io" ou "11.ai" no título) |
| Planos pagos | Incluem licença comercial, exceto para serviços em Beta, sujeita aos termos específicos de cada serviço |
| Áudio gerado **fora** de uma assinatura paga (antes ou depois) | Não pode ser usado comercialmente. **Assinar depois não torna comercial o que foi gerado no plano gratuito** (leitura da página de publicação; não há política explícita de "upgrade retroativo") |
| Fim da assinatura | O que foi gerado **durante** a assinatura paga continua com licença comercial. A página que diz isso é antiga e pode estar desatualizada |
| Voz da Voice Library (clone profissional compartilhado) | O dono pode deixar de compartilhar, com aviso prévio mínimo de 30 dias, ou na hora, se não definiu aviso. Os termos proíbem comercializar a voz isoladamente e vender a saída como áudio isolado |

**Aplicação aos episódios** (não presumir; confirmar com evidência):

| Ep. | Situação registrada | O que falta |
|---|---|---|
| 01 | Plano **gratuito**: sem uso comercial, com atribuição (`episodio_01_navio_v2/voz/LICENCA_NARRACAO.md`). Voz "Will - Deep", id `CstacWqMhJQlnfLPxRG4`, clone profissional da Voice Library | Assinar agora **não** regulariza: seria preciso gerar a narração de novo dentro de um plano pago, ou manter o uso não comercial |
| 02 | Plano **gratuito** (`episodio_02_geladeira/VERSAO_1.0.0/APROVACAO.md`) | Igual ao Ep. 01 |
| 04 | Licença comercial **não confirmada** nos registros do git. Publicado (confirmação de 10/12/2026) | Confirmar o plano ativo na data da geração do `EP04_Narracao_1.15x.mp3` |
| 05 | Voz "Will - Deep, Smooth and Affectionate". **Plano pendente de confirmação** | Evidência de que a geração ocorreu **durante** uma assinatura paga: histórico de gerações ou fatura da conta, com data. Conferir também se a voz ainda está compartilhada na Voice Library |

Independentemente da licença, **o MP3 original do Ep. 05 e toda mídia com narração ficam fora do git** (decisão do proprietário; regras no `.gitignore` da raiz).

**Ep. 05 — música e efeitos (v8, 11/12/2026):**
- Trilha "Curiosity Play – Sneaky Whimsical Music", Sonican, Pixabay 643540, escolhida pelo proprietário. Pixabay Content License: uso comercial permitido, sem atribuição obrigatória, modificação permitida; proibido distribuir o arquivo isolado. A faixa tem **Content ID registrado**: o YouTube pode abrir reivindicação (não é strike); contestar com o **certificado de licença da Pixabay** baixado na conta do proprietário. **Pendência:** guardar esse certificado antes de publicar. Arquivo e derivado fora do git (SHA-256 em `episodio_05_chuveiro/producao/som/musica_643540_v8.json`).
- Efeitos: só Freesound CC0 1.0, licença conferida na página de cada som (`episodio_05_chuveiro/docs/v8/fontes_e_licencas.md`).

## 2. Auditoria das regras de exclusão (`.gitignore`)

| Categoria | Antes da F2 | Depois da F2 (só acréscimos na raiz) |
|---|---|---|
| `.env` e credenciais | **Não havia regra na raiz** (só no kit externo) | `.env`, `.env.*` (com exceção de `.env.example`), `*.pem`, `*.key`, `*.p12`, `*.pfx`, `credentials*.json`, `**/segredos/`, `**/secrets/`, `.voz/`, `.claude/settings.local.json` |
| Narrações | Regras por episódio, por caminho (Ep01/02/04) | Ep. 05 em diante: todo `mp3`, `wav`, `flac`, `m4a`, `aac`, `ogg`, `mp4` e `mov`, e `voz/original/` |
| Externos sem licença | `episodio_04_elevador/kit/*` e `.claude/skills/motion-director/` | Mais `kit-video-3d*/`, `*WillianIA*` e `**/externos_sem_licenca/` (quarentena) |
| Dependências | `node_modules/` (raiz); `.venv/`, `motor/node_modules/`, `modelos/` (`infra_v2/.gitignore`) | Mais `.venv/`, `venv/`, `.cache/`, `*.pyc` e `.pytest_cache/` na raiz |
| Renders intermediários | Por episódio e `*/quadros/` na `infra_v2` | Ep. 05+: `quadros/`, `render/` e `_descartados/` |
| Temporários | `*.tmp` e `_tmp*` (infra e EP04) | Mais `*.tmp`, `*.part`, `*.swp`, `.DS_Store` e `Thumbs.db` na raiz |
| Caches | `__pycache__/` | Mais `.cache/` e `.pytest_cache/` |
| Dumps de validação | Gravados em `/tmp/tmpXXXXXXXX`, **fora do repositório** (Manual A0 [v2.1]: apagar depois de cada validação) | Mais `**/dumps_validacao/`, caso algum dia fiquem dentro do repositório |

**Verificações feitas (10/12/2026):**
- Nenhum arquivo já rastreado passou a casar com as regras novas (`git ls-files -ci --exclude-standard`: listas iguais antes e depois).
- `git check-ignore` em casos de teste:
  - `.env`, `.env.local`, MP3 em `voz/original/`, MP4, stem FLAC e quadro PNG do Ep. 05, pasta do kit WillianIA, `node_modules` e `.venv`: **ignorados**;
  - `storyboard.json` e `docs/*.md` do Ep. 05 e `.env.example`: **não ignorados**, como deve ser.
- Dois arquivos rastreados **já** casavam com regras anteriores. São logs versionados de propósito (`git add -f`):
  - `episodio_01_navio_v2/episodio/progresso_render_final.log`;
  - `episodio_02_geladeira/episodio/quadros_final/_definitivo.log`.

## 3. Arquivos sensíveis ou sem licença confirmada já presentes no git

**Nada foi removido.** As opções para tratar estes arquivos estão em `episodio_04_elevador/docs/11_exposicao_narracao.md`. Por decisão do proprietário, o repositório permanece público.

### 3.1 Narração (ElevenLabs gratuito, ou licença não confirmada): 19 arquivos de voz

- **Ep. 01:**
  - `episodio_01_navio/narracao/narracao.wav`;
  - `episodio_01_navio_v2/voz/ElevenLabs_2026-11-17T14_52_42_Will_-_Deep_pvc_s50_sim75_v4.mp3`;
  - `episodio_01_navio_v2/voz/amostra_assinatura/*.wav` (2);
  - `episodio_01_navio_v2/voz/narracao_ep01/pontos_escuta/*.mp3` (8);
  - `episodio_01_navio_v2/episodio/stems/ep01_narracao.flac`.
- **Ep. 02:**
  - `episodio_02_geladeira/voz/ElevenLabs_2026-11-21T21_13_42_Will_-_Deep_pvc_s60_sim75_v4.mp3`;
  - `episodio_02_geladeira/som/stems/ep02_voz.flac`;
  - `episodio_02_geladeira/som/preservado_r11/ep02_voz_r9ref_f32.flac`.
- **Ep. 04:**
  - `episodio_04_elevador/voz/original/EP04_Narracao_1.15x.mp3`;
  - `episodio_04_elevador/poc/saida/stem_voz.flac`;
  - `episodio_04_elevador/poc_v2/saida/stem_voz.flac`.
- **Sem restrição de narração:** `infra_v2/poc_pendulo/voz/audio/*.wav` e `infra_v2/poc_pendulo/saida/stem_voz.flac`. É voz **Kokoro** (Apache-2.0).

### 3.2 Vídeos e mixagens com narração

| Ep. | Arquivos no git |
|---|---|
| 01 | 52 MP4 (1 de entrega em `episodio_01_navio/entrega/` e 51 de revisão, comparativos e testes em `episodio_01_navio_v2/`), mais 4 partes de definitivo/master (`.parte00/.parte01`) e 4 FLAC |
| 02 | 97 MP4 de revisão, A/B e testes, 16 partes de definitivos e masters (versões base, R12, R13 e R13.1) e 21 FLAC de mixagens e stems |
| 04 | Nenhum MP4 na ponta do ramo (retirados na v10). **Continuam no histórico**, commits `0df9c38`, `7d52bf5` e `17c3678` |

### 3.3 Música e efeitos: precisam de conferência

Pelos registros, a licença Mixkit/Pixabay **proíbe redistribuir o arquivo isolado** (`episodio_02_geladeira/relatorios/licencas_r10.md`, `licencas_r13.md`). Estes arquivos rastreados **podem** conter só música. **Conferência pendente**, sem remoção nesta etapa:
- `episodio_01_navio_v2/episodio/stems/ep01_musica.flac`: stem de música do Ep. 01. Origem e licença não localizadas nos registros lidos;
- `episodio_02_geladeira/episodio/previas_r10/ab_so_trilha.mp4`;
- `episodio_02_geladeira/episodio/ep02_v10_revisao_trilha.mp4`;
- `episodio_02_geladeira/episodio/previas_r12/ab_musica_aprovada_x_3db_x_5db.mp4`;
- `episodio_02_geladeira/episodio/previas_r13/03_ab_musica.mp4`;
- `episodio_02_geladeira/som/preservado_r12/audio_ep02_r12_musica_m5.flac`.

**Não há** arquivo de áudio com "mixkit" no nome rastreado no git.

### 3.4 Código e pacotes de terceiros

| Item | Licença | Situação |
|---|---|---|
| `infra_v2/kit_original/claude-animation-skills-ptbr.zip` | MIT, © 2026 Artem Novitckii (arquivo `LICENSE` no zip) | Redistribuição permitida com o aviso. A camada pt-BR do fork não tem autoria nem licença próprias (`infra_v2/kit_original/PROCEDENCIA.md`) |
| Kit `kit-video-3d_WillianIA.zip` | **Sem licença** | **Não está no git.** Descartado. SHA-256 `80f7514d495afc60a593d8381aa2c85799cebd98b9abe6e754305af2145555cc` |
| Skill `fluxo-de-edicao` | MIT, © 2026 Lucas Leite | Não está no git. Só referência (`docs/RECURSOS_EXTERNOS.md`) |
| Fontes Montserrat | OFL | `infra_v2/fontes/`, `episodio_02_geladeira/fontes/` |

### 3.5 Credenciais

- Busca com `git grep` por padrões de chave: `sk_…`, `xi-api-key`, `ELEVENLABS_API_KEY=`, `api_key=…` e chaves privadas PEM. **Nenhum resultado.**
- Arquivos com "secret" no nome são da faixa musical "Secret Garden" (Ep. 02), não credenciais.
- Nenhum `.env`, `.pem` ou `.key` rastreado.

## 4. Procedência de ferramentas

- Ferramentas herdadas: `infra_v2/ferramentas/herdadas/PROCEDENCIA.md`, corrigida em 10/12/2026 com SHA-256 completos e histórico de alterações.
- Kit original: `infra_v2/kit_original/PROCEDENCIA.md`.
- Fontes: `infra_v2/fontes/PROCEDENCIA.md`.
