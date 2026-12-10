# 3. Plano de integração e estrutura

## Decisão técnica
O EP04 é produzido na **`infra_v2`**, a mesma já validada no PoC do pêndulo:
- render determinístico `renderAt(t)`;
- PNG sem perdas;
- checkpoints com SHA-256 e retomada;
- 4 processos paralelos;
- mixagem com loudness medida no AAC;
- validação em 5 camadas.

Do kit não entra código nem asset: ver `01_diagnostico_kit.md`. Nenhuma ferramenta nova foi instalada para o EP04. O Whisper (faster-whisper) já estava no ambiente da `infra_v2`; o modelo *medium* foi baixado para `infra_v2/modelos/whisper`, fora do git.

## Extensões feitas na `infra_v2` (genéricas, com regressão)
| Arquivo | Mudança | Por quê |
|---|---|---|
| `ferramentas/render_quadros.py` | o hash das cenas inclui os `modulos` do storyboard | mudar o modelo do elevador invalida os quadros (antes ficariam velhos sem aviso) |
| `ferramentas/storyboard.py` | repassa `modulos`, `validacao`, `revisao_usuario` | configuração por projeto |
| `ferramentas/montar.py` | música opcional; nomes com "/" sanitizados | PoC só com voz; projeto em subpasta |
| `ferramentas/validar.py` | camada 2 plugável (`<projeto>/validacao.py`); camada 5 lida do storyboard; amostra de fundo sem dados vira N/A | os testes do pêndulo eram fixos no código |
| `ferramentas/herdadas/varrer_faces_coplanares.py` | agrupamento por plano (rápido) + `--mesma-orientacao` | o prédio tem milhares de faces. Faces opostas encostadas não fazem z-fighting com materiais de um lado só |
| `motor/src/nucleo.js` | a exportação de geometria grava normais em mundo e uma malha por instância de `InstancedMesh` | a varredura por orientação precisa das normais; as chapas do contrapeso eram exportadas como uma só |

**Regressão:** PoC do pêndulo `validar --rapido` → **PASSOU 27/27** com o código alterado. O relatório gerado pela regressão foi revertido para a versão do commit, para não misturar resultados.

## Modelo do elevador (`modelos/elevador.js`, reutilizável)
`criarElevador(THREE, geometria, opções)` monta:
- prédio em corte;
- poço;
- guias T89/T70 com suportes;
- cabine (arcada, corrediças, portas, interior com espelho, corrimão e botoeira);
- contrapeso (armação + 26 chapas);
- máquina sem engrenagem com freio de tambor e quadro de comando;
- polias com canais;
- 5 cabos;
- casa de máquinas;
- portas de pavimento.

A API é `definir({x, portas, freio})`. Ela posiciona tudo **a partir de x, a posição da cabine lida do perfil físico**:

| Peça | Regra |
|---|---|
| Contrapeso | `y_alça₀ − x` |
| Polias | giram −x/r |
| Cabos | o comprimento das pernas acompanha a posição; a textura anda com o cabo |
| Portas de pavimento | só abre a do andar nivelado |

Âncoras nomeadas servem a câmeras e rótulos. Os estados de vista exigidos (prédio, corte, poço, cabine isolada, máquina, polia/cabos, contrapeso, forças, comparação, energia) são **planos de câmera e camadas sobre o mesmo modelo**. Prédio, poço, máquina, polia, cabos e contrapeso já existem e foram renderizados na PoC. Estas camadas ainda **faltam**:
- forças (vetores);
- comparação lado a lado;
- fluxo de energia;
- pessoas e carga.

## Estrutura de pastas
```
episodio_04_elevador/
  config/geometria.json        fonte única das dimensões
  ciencia/                     modelo físico + geometria + testes (50)
  voz/original/                narração ORIGINAL (somente leitura, SHA-256 registrado)
  voz/palavras.json, frases.json   alinhamento (356 palavras, 28/28 frases)
  voz/alinhamento/             saídas brutas do Whisper (medium, small, frase a frase) e logs
  pesquisa/fontes.md
  decupagem/                   decupagem preliminar gerada a partir das palavras
  modelos/elevador.js          modelo 3D modular
  poc/                         prova de conceito (storyboard, cenas, validação, saídas)
  docs/                        esta documentação
  storyboard/ cenas/ render/ montagem/ audio/ validacao/ exportacoes/ versoes/   produção (vazias até aprovar a PoC)
  kit/                         vazio: o kit não entra sem licença
infra_v2/episodio_04_elevador → ../episodio_04_elevador   (link: o motor serve projetos a partir da raiz da infra_v2)
```
Versões são incrementais (`versoes/`): nada aprovado é sobrescrito. Toda gravação de JSON e áudio é atômica (`.tmp` + rename).

## Próximas etapas (depois da aprovação da PoC)
1. Camadas que faltam: vetores de força (escala única), comparação lado a lado, fluxo de energia discreto, pessoas/carga (personagens do kit **só** com licença; senão, modelagem própria discreta), interiores dos andares.
2. Storyboard completo a partir de `decupagem/decupagem_preliminar.json` (43 planos).
3. Som:
   - SFX naturais de fonte licenciada (CC0 ou com licença documentada);
   - música discreta licenciada;
   - stems separados.
4. Prévia completa 540×960 a 30 fps com narração, legendas provisórias (2 estilos para comparar) e som → **revisão do usuário**.
5. Só depois da aprovação, a final 1080: estimativa **~20 min** de render com 4 processos (3 545 quadros × ~1,1 s ÷ 3,25), mais montagem e validação.
