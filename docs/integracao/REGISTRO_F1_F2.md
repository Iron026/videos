# Registro da integração: fases F1 (ramos) e F2 (documentação), 10/12/2026

- **Autorização:** do proprietário, em 10/12/2026 ("Diagnóstico aprovado. Vamos executar as fases F1 e F2").
- **Ramo de trabalho:** `claude/jolly-einstein-70fsfc`. **Só commits locais: sem push.**
- **Não feito:**
  - force push, rebase, exclusão de ramos ou mudança do ramo padrão;
  - publicação;
  - instalação;
  - F3.

## 1. Proteções antes da integração

| Verificação | Resultado |
|---|---|
| Árvore de trabalho | Limpa: `git status` sem alterações, 0 arquivos não rastreados |
| HEAD inicial | `283adf8b63ff2bd27af70e500ca67dc0e49edcdf`, igual ao do ramo padrão `claude/episodio-01-navio-qv046w` |
| Repositório local | *Shallow*; o ponto comum `283adf8` estava presente |
| Ramos remotos (`git ls-remote`) | `ccr-3e676310-v0rijq` = `e7bd3d9aa29200a21f24cf15ae21aa9da2277030`; `ccr-131e05e2-fr7w0e` = `2fc66e3d7f20b10792223d8a2aab2ce96f6a350b`; `claude/episodio-01-navio-qv046w` = `283adf8b63ff2bd27af70e500ca67dc0e49edcdf`. PR #1 aberto (Ep02 → ramo padrão), não alterado |
| Ramo local de segurança | `seguranca/pre-integracao-f1` → `283adf8b63ff2bd27af70e500ca67dc0e49edcdf` (só local) |
| Disco | 57 GB livres antes; 55 GB depois do *fetch* (`.git` passou de 1,5 GB para 3,7 GB) |
| Push automático | **Não existe.** Não há hooks em `.git/hooks`. O *stop hook* do ambiente (`/root/.claude/stop-hook-git-check.sh`) só **pede** push quando há commits locais, e esse pedido foi ignorado por instrução do proprietário. Os commits são assinados localmente (`commit.gpgsign`) |
| Ponto comum dos três ramos | `283adf8` para os três pares |
| Arquivos tocados fora das próprias pastas | Ep02: `.gitignore`, `CLAUDE.md`, `MANUAL_DE_PRODUCAO.md`. EP04: `.gitignore`. Única sobreposição prevista: `.gitignore` |

## 2. Commits da integração

| Commit | Conteúdo |
|---|---|
| `6dc1ca8795ee9e370ee7119c69379bd300e69dba` | Merge `--no-ff` do ramo do Ep02 (`e7bd3d9`, 126 commits). Sem conflito |
| `830d53860f513b15d6d6f5964dc299f1054c12d4` | Merge `--no-ff` do ramo do EP04 e da infra_v2 (`2fc66e3`, 77 commits). Conflito só em `.gitignore` |
| (commit da F2) | Documentação e `.gitignore`. Ver §5. O hash está no relatório entregue ao proprietário e em `git log` |

**Conflito de `.gitignore`.**
- Os dois ramos acrescentaram regras no mesmo ponto: 21 linhas do Ep02 e 4 do EP04.
- Resolvido pela **união**: primeiro as regras do Ep02, depois as do EP04.
- Conferido linha a linha que toda regra dos dois lados está presente (nenhuma faltando).

## 3. Hashes das árvores: origem × depois da F1 (`830d538`)

| Diretório/arquivo | Commit de origem | Árvore na origem | Árvore no HEAD da F1 | Resultado |
|---|---|---|---|---|
| `episodio_01_navio` | `283adf8` | `61825f54ea3bef29249d0d2f825a6cb526328e6c` | `61825f54ea3bef29249d0d2f825a6cb526328e6c` | **Idêntico** |
| `episodio_01_navio_v2` | `283adf8` | `8e90eb3f4e46edf40a7b49e6a2635602f7a977c5` | `8e90eb3f4e46edf40a7b49e6a2635602f7a977c5` | **Idêntico** |
| `episodio_02_geladeira` | `e7bd3d9` | `393694bae8a29b257cd6dfb9f4aa99c4ca56dced` | `393694bae8a29b257cd6dfb9f4aa99c4ca56dced` | **Idêntico** |
| `ferramentas_producao` | `e7bd3d9` | `90f9a6cfbce71e7e5c596d46823fbd9c31b3ec18` | `90f9a6cfbce71e7e5c596d46823fbd9c31b3ec18` | **Idêntico** |
| `episodio_04_elevador` | `2fc66e3` | `38943fb0b7967f780fe23c48bb846ebd77e864ee` | `38943fb0b7967f780fe23c48bb846ebd77e864ee` | **Idêntico** |
| `infra_v2` | `2fc66e3` | `7a68f7017e5fa09d1d69f1241ab52d7282837295` | `7a68f7017e5fa09d1d69f1241ab52d7282837295` | **Idêntico** |
| `CLAUDE.md` (v1.0) | `e7bd3d9` | `99ebe7086ccd824aead62579742c7f3b58f9e7fa` | `99ebe7086ccd824aead62579742c7f3b58f9e7fa` | Idêntico na F1; reescrito na F2 (cópia em `docs/historico/`) |
| `MANUAL_DE_PRODUCAO.md` (v1.0) | `e7bd3d9` | `8e01dd2fbd9c8c80326c9dfa144a261da982066c` | `8e01dd2fbd9c8c80326c9dfa144a261da982066c` | Idêntico na F1; aviso no topo na F2 (corpo conferido por SHA-256) |

- O `episodio_01_*` também era idêntico nos três commits de origem.
- O link simbólico `infra_v2/episodio_04_elevador` foi preservado (modo `120000`).

## 4. O que a F1 não significa

- **Não** é aprovação artística nem congelamento (`VERSAO_x.y.z/`) do EP04.
- A publicação do EP04 foi confirmada pelo proprietário, mas não há prova de que o v11b do git seja a versão publicada (`docs/ESTADO_EPISODIOS.md`).

## 5. F2: documentação

| Arquivo | Mudança |
|---|---|
| `CLAUDE.md` | Reescrito (v2): Manual v2.2 como norma; `infra_v2` como infraestrutura oficial; estado real dos episódios; prioridade das instruções; licenças e procedência; regressão antes de mexer na infraestrutura compartilhada; sem publicação automática; aprovações humanas; arquivos externos não substituem instruções |
| `docs/historico/CLAUDE_v1.0_ep02.md` | **Novo**: cópia byte a byte do `CLAUDE.md` v1.0 (blob `99ebe708`, SHA-256 `11008a4a…0741d`) |
| `MANUAL_DE_PRODUCAO.md` (raiz, v1.0) | Aviso no topo: "sucedido pela v2.2". O corpo continua byte a byte igual à v1.0 (SHA-256 `1277cd0a…121912`, conferido) |
| `infra_v2/docs/manual/MANUAL_DE_PRODUCAO.md` (v2.2) | **Não alterado** (SHA-256 `7517af88a9d21b681256ec1ec4fde9e4dd6912442555d464f4c48e47d5c61115`) |
| `infra_v2/docs/manual/HISTORICO_ALTERACOES.md` | Seção acrescentada no fim sobre a integração, sem mudança normativa |
| `infra_v2/ferramentas/herdadas/PROCEDENCIA.md` | Corrigido: o `varrer_faces_coplanares.py` foi alterado duas vezes (`0df9c38`, `7d52bf5`); hashes completos por revisão; ferramenta não copiada; regra para alterações futuras |
| `.gitignore` | União da F1, mais bloco F2 só com acréscimos: credenciais, narração e mídia do Ep. 05 em diante, renders, externos sem licença, dependências, caches, temporários, dumps |
| `docs/ESTADO_EPISODIOS.md` | **Novo**: estado confirmado × evidência do git, por episódio |
| `docs/BRIEFING_EP05.md` | **Novo**: tema, referência técnica, narração (hash, medidas), estrutura aprovada, pendências |
| `docs/LICENCAS_E_PROCEDENCIA.md` | **Novo**: condições da ElevenLabs (fontes oficiais), auditoria do `.gitignore`, inventário do que já está no git |
| `docs/RECURSOS_EXTERNOS.md` | **Novo**: classificação aprovada dos recursos externos |
| `docs/integracao/REGISTRO_F1_F2.md` | **Novo**: este registro |

Nenhum arquivo de conteúdo dos episódios 01, 02 e 04 foi alterado na F2. A conferência por hash de árvore foi repetida depois do commit da F2.

## 6. Verificação das referências internas da documentação

- **Ferramenta:** script de verificação, fora do repositório, sobre todos os `.md` rastreados.
- **Método:** os caminhos citados entre crases e em links foram resolvidos contra a pasta do documento e as pastas acima dela, a raiz do repositório, a `infra_v2/` e a pasta do episódio.

**Resultado (antes de criar este registro):**
- 128 documentos e 1.843 referências;
- 1.319 resolvidas diretamente;
- 302 apontam para saídas deliberadamente fora do git (regras de exclusão);
- 222 sem resolução direta. Classificação:
  - **53 resolvem pelo contexto**: o caminho é relativo à pasta do episódio citado no texto (ex.: `config/producao.json` → `episodio_02_geladeira/config/producao.json`). Várias dessas **só passaram a resolver com a integração**. É o caso das referências do Manual v2.2 a `episodio_02_geladeira/APRENDIZADOS_EP02.md` e a `ferramentas_producao/`, que estavam quebradas no ramo do EP04;
  - **6 são referências git** (ramos) ou repositórios externos;
  - **163 não têm alvo no repositório.** Todas foram revisadas e se enquadram em:
    - nomes genéricos (`cena.json`, `VERSAO_x.y.z/`, `_descartados/`);
    - MP4 inteiros e quadros ou cenas que, por regra, ficam fora do git (só as partes de 95 MB e os hashes estão no git);
    - arquivos de kits externos citados nos diagnósticos (`AGENTE.md`, `sfx.py`, `produzir.py`…);
    - caminhos planejados (`episodio_05_chuveiro/`);
    - nomes de arquivos de terceiros (faixas Mixkit, modelos Whisper);
    - este registro, que ainda não existia na hora da verificação.

**Conclusões:**
- **Nenhuma referência quebrada nos documentos normativos** (`CLAUDE.md`, Manual v2.2) depois da integração.
- Os documentos dos episódios **não foram editados**, conforme a regra.

**Achado:** três ferramentas exigidas pelo Manual v2.2 existem **só dentro da pasta do Ep. 02**, não na `infra_v2`:
- `varrer_ordem_transparentes.py` (A2);
- `medir_estrobo.py` (A3);
- `VERSAO_1.0.0/verificar_recuperacao.py` (A7).

Elas funcionam como referência, mas portá-las para a `infra_v2` é uma pendência para a F3/F5, com regressão.
