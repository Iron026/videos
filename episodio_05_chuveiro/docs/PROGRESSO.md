# EP05 — progresso (arquivo de retomada; atualizar a cada etapa)

Pedido do proprietário (10/12/2026): produção do EP05 até a **primeira entrega audiovisual** (animatic integral + testes).
PARAR antes do render definitivo 1080. Sem push, merge ou publicação.

## Estado
| Etapa | Situação | Evidência |
|---|---|---|
| F3 objetiva (ambiente) | **feita**: testes essenciais OK | `docs/f3_ambiente.md` |
| Estrutura do episódio | feita | esta pasta; link `infra_v2/episodio_05_chuveiro` |
| Narração preservada | feita | `voz/original/EP05_narracao_original.mp3` (fora do git), SHA-256 `3e5b3542…cd27` |
| Roteiro oficial | registrado | `roteiro/roteiro_oficial.txt` (SHA-256 `9d98fb76…073c`) |
| Alinhamento por palavra | **feito**: 364 palavras, 27/27 frases com o roteiro (Whisper medium frase a frase + small) | `voz/palavras.json`, `voz/frases.json`, `producao/voz/palavras.json` |
| Ciência + testes | **feita**: 42 testes + 8 controles negativos | `ciencia/modelo_chuveiro.py`, `ciencia/modelo.json`, `ciencia/testes/testes_modelo.json` |
| Pesquisa de anatomia do chuveiro | feita | `referencias/anatomia_chuveiro.md` |
| Decupagem / storyboard | 32 planos ancorados em palavras; 4.408 quadros | `producao/gerar_storyboard.py`, `producao/storyboard.json`, `decupagem/` |
| Modelos (personagem, banheiro, chuveiro) | testados visualmente (t01, t03, t06, t08, t09); bermuda, vapor, espelho e coplanares corrigidos | `modelos/*.js`, `testes/` |
| Testes de cena críticos | **feitos**: t04 mecanismo (medido), t05 aquecimento, t07 expressões, t08 bermuda, t09 véu do vapor; amostras 1080 | `testes/` |
| Animatic integral | v5 (35/35) **reprovada artisticamente** pelo proprietário; arquivada (tag local `ep05-previa-v5`, `producao/saida/historico_v5/`) | `docs/ENTREGA_1.md` |
| Animação v6 (rig, atuação, testes) | **prévia 540 v6 completa: 37/37 verificações automáticas** (animação 0 falhas, 19/19 controles negativos, estroboscopia 0); **aprovada pelo proprietário** | `docs/ENTREGA_2.md`, `docs/v6/`, `testes/v6/` |
| v7: chuveiro aprimorado + produção sonora | **3 prévias 540 (A sem música, B referência, C efeitos mais presentes): 38/38 cada; camada 4 (inteligibilidade) sem palavra < 10 dB**; geometria funcional = v6; aguarda revisão humana | `docs/ENTREGA_3.md`, `docs/v7/`, `testes/v7/`, `producao/som/` |
| v8: ritmo, direção sonora e retenção | **prévia 540 v8 consolidada: 38/38; 0 de 361 palavras < 10 dB**; trilha Curiosity Play (Pixabay, Content ID registrado); água só onde é vista; choque novo (C); 7 planos de detalhe + recipientes validados; aguarda revisão humana | `docs/ENTREGA_4.md`, `docs/v8/`, `testes/v8/` |
| v9 + DEFINITIVO 1080 | **definitivo 1080 × 1920 validado: 38/38**; câmera contínua nas sequências técnicas; piscada de 02:14 e demais defeitos corrigidos; choque E (escolha do proprietário); aguarda revisão final e publicação (Content ID: guardar certificado da Pixabay) | `docs/ENTREGA_FINAL.md`, `docs/final/`, `docs/v9/`, `producao/saida/definitivo/` |

## Decisões (resumo; detalhes em `docs/decisoes/`)
- D01 Narração: o arquivo com o nome informado ("ElevenLabs_2026-12-10T11_19_12_Will…mp3") não está entre os uploads; o
  único MP3 é `Ep._5.mp3` (146,991 s, igual à duração informada). Usado como narração oficial; **divergência de nome
  registrada como pendência** para o proprietário confirmar.
- D02 Personagem: módulo próprio do EP05 (`modelos/personagem.js`). O `pessoas.js` do EP04 fica intacto (episódio
  publicado; sem rosto expressivo). Técnicas reaproveitadas (cápsulas, IK, determinismo), código novo.
- D03 Divergência de fala: frase 6 — roteiro "movimenta **um** mecanismo"; Whisper medium SEM prompt ouviu "**o**"; com o roteiro
  como prompt escreveu "um". Legenda usa a grafia do roteiro (regra do EP04). **Pendência: escuta humana em 28,98–29,14 s.**
- D04 Números na legenda: por extenso na narração; nas legendas, algarismos ("5.500 W", "24 °C", "4 L/min"…) — a decidir no storyboard.
- D05 Teste de cenas: `testes/rodar_teste.py` usa o motor OFICIAL (captura.mjs) com um storyboard resolvido de teste; nada copiado do motor.

## Retomada rápida (comandos)
- Gerar storyboard: `cd producao && python3 -I gerar_storyboard.py && cd ../../infra_v2 && python3 ferramentas/storyboard.py episodio_05_chuveiro/producao`
- Render: `.venv/bin/python ferramentas/render_quadros.py episodio_05_chuveiro/producao --perfil previa --processos 4` (em infra_v2)
- Montar/validar: `.venv/bin/python ferramentas/montar.py episodio_05_chuveiro/producao --perfil previa` e `.venv/bin/python ferramentas/validar.py ...` (SEM `-I`)
- NUNCA alterar storyboard_resolvido.json, cenas.js ou modelos/ durante um render (o motor os relê a cada bloco).
- Bermuda corrigida (D24). Entrega: `docs/ENTREGA_1.md`.
