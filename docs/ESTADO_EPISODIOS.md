# Estado dos episódios: registro oficial

**Atualizado em 10/12/2026** (integração F1/F2), com as confirmações do proprietário desta data.

Cada linha separa **o que foi confirmado** do que é **só evidência do git**. Nada aqui é presumido.

| Ep. | Tema | Estado confirmado | Publicação | Evidência no git |
|---|---|---|---|---|
| 01 | Como um navio de aço consegue flutuar? | Concluído (definitivo em 21/11/2026) | **Não registrada** no repositório nem confirmada nesta data | Seção 01 |
| 02 | Como a geladeira esfria sem produzir frio? | Concluído e aprovado: **v1.0.0 (R13.1)**, 26/11/2026, congelado | Último registro (26/11/2026): **não publicado**, com pendências de licença. Sem confirmação posterior | Seção 02 |
| 03 | Cartão sem bateria | **Não produzido** (confirmação do proprietário, 10/12/2026) | — | Nenhum arquivo em nenhum ramo. **O número 03 fica reservado; a numeração dos episódios é preservada.** |
| 04 | Como um elevador consegue levantar toneladas? | **Finalizado** (confirmação do proprietário, 10/12/2026) | **Publicado** (confirmação do proprietário, 10/12/2026) | Seção 04 |
| 05 | Como o chuveiro elétrico aquece a água em segundos? | **Piloto da infra_v2.** v8 aprovada; v9 (continuidade) e **definitivo 1080 × 1920 renderizado e validado (38/38)** em 11/12/2026; aguarda revisão final e publicação. Guardar o certificado da Pixabay (Content ID) | Não publicado | `episodio_05_chuveiro/docs/ENTREGA_FINAL.md` |

## 01: Navio

- Pastas:
  - `episodio_01_navio/` (primeira versão);
  - `episodio_01_navio_v2/` (versão concluída).
- Definitivo: `ep01_definitivo_1080x1920.mp4` (141,8 MB), SHA-256 `5640980a5627f9bec4bc8c9125645501aa94b53681e1fad5d628e3394e8e2491`.
  - No git em partes de 95 MB (`episodio_01_navio_v2/episodio/definitivo/`, instruções em `LEIA-ME.md`).
- Aprendizados: `episodio_01_navio_v2/APRENDIZADOS_EP01.md`.
- Último commit do episódio: `283adf8b63ff2bd27af70e500ca67dc0e49edcdf`, que é a ponta do ramo padrão `claude/episodio-01-navio-qv046w`.
- **Não modificar.**

## 02: Geladeira

- Pasta: `episodio_02_geladeira/`. Congelamento em `episodio_02_geladeira/VERSAO_1.0.0/`, com:
  - `APROVACAO.md`;
  - manifesto;
  - cenas e manifestos de render (`.tar.xz`);
  - `verificar_recuperacao.py`.
- Definitivo R13.1: SHA-256 `1c7cdd5bd4300b4c035c3328f996c7aff1be8c0572c985552c556ee95349b7f5`.
- Master sem legendas: SHA-256 `67eb850e73801555862146dfa86d08a4f4584804ea826ec5a77204fb63850cd3`.
  - Os dois estão em partes de 95 MB em `episodio_02_geladeira/episodio/definitivo_r13_1/`.
- Aprendizados: `episodio_02_geladeira/APRENDIZADOS_EP02.md`.
- Ramo de origem: `ccr-3e676310-v0rijq` @ `e7bd3d9aa29200a21f24cf15ae21aa9da2277030`.
  - Esse ramo é a origem do PR #1 (aberto, para o ramo padrão). O PR não foi alterado nesta integração.
- **Não modificar.**

## 03: Cartão sem bateria

- Tema registrado pelo proprietário. **Não produzido.**
- O próximo episódio produzido é o 05. O 03 não é renumerado nem reaproveitado sem decisão do proprietário.

## 04: Elevador

- **Confirmado pelo proprietário (10/12/2026):** finalizado e publicado.
- **O que o git registra** (ramo de origem `ccr-131e05e2-fr7w0e` @ `2fc66e3d7f20b10792223d8a2aab2ce96f6a350b`, de 06/12/2026):
  - definitivo **v11b** com legendas, SHA-256 `f7f72d2df41b94dd5aac870ae92da6f1a57cd5c50786e4f41aa8ba47472e83bb` (78,1 MB, 3.544 quadros);
    - fonte: `episodio_04_elevador/producao/saida/montagem_final.json` e `episodio_04_elevador/docs/13_definitivo_v11b_relatorio.md`;
  - master sem legendas, SHA-256 `7ed52d9271bc9893fd9c55240e6c41b5d07556f9c16d1883f68006afba822068`;
  - os MP4 **não estão no git** (narração; `episodio_04_elevador/docs/11_exposicao_narracao.md`);
  - narração original: `episodio_04_elevador/voz/original/EP04_Narracao_1.15x.mp3`, SHA-256 `5b80df07735a5ca8684c7b0337c3741689cd0893d95d58945e515d4c31cc9ec6`. Continua rastreada; ver `docs/LICENCAS_E_PROCEDENCIA.md`.
- **Não há prova de que a versão publicada seja a v11b do git.**
  - O último registro do git (`episodio_04_elevador/docs/05_pendencias_decisoes.md`) ainda põe a v11b como "aguardando revisão humana".
  - Não há `VERSAO_x.y.z/` (congelamento) no ramo.
  - Para vincular a publicação a um arquivo, é preciso o SHA-256 do MP4 enviado à plataforma, ou a confirmação do proprietário de qual arquivo foi publicado.
- A integração F1 **não** é aprovação artística nem congelamento do EP04.
  - Os documentos do episódio não foram editados. Os registros acima ficam aqui, fora da pasta do episódio.
- **Não modificar.**

## 05: Chuveiro elétrico

- Briefing aprovado em `docs/BRIEFING_EP05.md`.
- Pendências:
  - roteiro oficial (antes da F4);
  - confirmação da licença da narração;
  - autorização da F3.
- Pasta prevista: `episodio_05_chuveiro/`. Ainda **não criada**; será criada na F4.
- A narração e toda mídia derivada ficam fora do git (`.gitignore` da raiz).
