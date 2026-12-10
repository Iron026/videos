# Ferramentas herdadas: procedência e histórico de alterações

> **Correção de 10/12/2026 (F2 da integração).** A versão anterior deste arquivo dizia que as duas ferramentas
> tinham sido "copiadas SEM alteração". Isso era verdade só para a cópia inicial (commit `3bda653`). O
> `varrer_faces_coplanares.py` recebeu depois dois acréscimos no EP04 (`0df9c38` e `7d52bf5`), descritos em
> `episodio_04_elevador/docs/03_plano_integracao.md`. Os hashes abaixo foram recalculados a partir do git, com
> SHA-256 completo. O conteúdo das ferramentas não foi alterado nesta correção.

## Origem

- Ramo `ccr-3e676310-v0rijq`, commit `e7bd3d9aa29200a21f24cf15ae21aa9da2277030` (Ep. 02 encerrado).
- Pasta de origem: `ferramentas_producao/`, que continua intocada no repositório integrado.

## `detectar_quadros_repetidos.py`: idêntico à origem

| Revisão | Commit | SHA-256 |
|---|---|---|
| Origem (`ferramentas_producao/`) | `e7bd3d9` | `5f854dd4e145c66cca9966e552edd8d6c26e22e63cb24171629ab0bfb402db30` |
| Cópia na `infra_v2` (única) | `3bda653` | `5f854dd4e145c66cca9966e552edd8d6c26e22e63cb24171629ab0bfb402db30` |

## `varrer_faces_coplanares.py`: **modificado** na `infra_v2` (o original continua em `ferramentas_producao/`)

| Revisão | Commit (data) | SHA-256 | O que mudou |
|---|---|---|---|
| Origem (`ferramentas_producao/`) | `e7bd3d9` | `37201ddf0b3b60e0bc024e4e7e6bb4d35f0c26d71aa9e363117bc9b71e536598` | — |
| 1. Cópia sem alteração | `3bda653` (03/12/2026) | `37201ddf0b3b60e0bc024e4e7e6bb4d35f0c26d71aa9e363117bc9b71e536598` | Idêntica à origem |
| 2. EP04: agrupamento por plano e `--mesma-orientacao` | `0df9c38` (03/12/2026) | `9311b48a82e865ba812978d5123613337a6cfa7a20c390c17b1078e2fe5570af` | Comparação só dentro do mesmo plano (mesmo resultado, viável com milhares de faces); opção que só reporta faces voltadas para o mesmo lado |
| 3. EP04: `--triangulos` (**vigente**) | `7d52bf5` (04/12/2026) | `8774c2f7b9d66808c8df636e73a13a1c902aaa80b612458e4b50d285b6e01f0c` | Confirma cada par pela sobreposição real entre triângulos, e não pela caixa envolvente |

- Segundo a docstring da ferramenta e o `03_plano_integracao.md`, o resultado **padrão** (sem opções) continua sendo o critério conservador do Ep. 02.
- Na integração, essa afirmação não foi reexecutada contra cenas do Ep. 02. É uma verificação prevista para a fase F3.
- Controle negativo registrado no EP04: coplanares 5/5 (`infra_v2/ferramentas/testes/coplanares_controle.py`, commit `7d52bf5`).

## Ferramenta da origem que não foi copiada

- `ferramentas_producao/verificar_g0_meio_quadro.py`: SHA-256 `cd22e78a9fbb53f8236fe777979bca211ef64f9b56740f1ec68e082e1faa3842`.
- Na `infra_v2`, `infra_v2/ferramentas/storyboard.py` cumpre a mesma função: aplica o arredondamento único e avisa sobre g0 perto de meio quadro.

## Reimplementação

- O detector de cintilação do Ep. 02 (`episodio_02_geladeira/episodio/detectar_cintilacao.py`) foi reimplementado com o mesmo algoritmo dentro de `infra_v2/ferramentas/validar.py`. A diferença é que lê PNG em vez de JPEG.

## Regra daqui em diante

- Toda alteração numa ferramenta desta pasta acrescenta uma linha na tabela, com o commit, o SHA-256 novo e o motivo.
- A alteração exige regressão antes do commit: os controles negativos de `infra_v2/ferramentas/testes/` e a reprodução de um resultado registrado.
