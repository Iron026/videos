# 1. Diagnóstico do kit `kit-video-3d_WillianIA.zip`

Zip original preservado sem alteração (SHA-256 `80f7514d495afc60a593d8381aa2c85799cebd98b9abe6e754305af2145555cc`, 81 arquivos, 7,9 MB extraído). Todo teste rodou numa cópia de trabalho, fora do repositório.

## O que o kit é
`kit-video-3d-simples` v1.0.0: um pacote para um agente de IA gerar vídeos 3D explicativos **low-poly**. Ele traz:
- 11 personagens com o mesmo esqueleto, 20 animações e 57 itens de cenário;
- motor three.js **0.187** num player HTML;
- render por Puppeteer → JPEG → FFmpeg;
- voz Kokoro (grátis) ou ElevenLabs (paga);
- legenda de uma palavra por vez;
- validador de storyboard;
- dois exemplos completos (`exemplo-casa` e `exemplo-asfalto`, este de 120 s, apresentado como "padrão de qualidade").

## Testes executados (resultado real, nesta máquina: 4 vCPU, sem GPU)
| Teste | Resultado |
|---|---|
| `npm run check` | passa ("Tudo certo") em ~1 s. Os pés deslizam 0,16 m/s numa caminhada de 0,94 m/s, aceito pelo limite tolerante do próprio check |
| `npm run validar -- projects/exemplo-asfalto` | 30 cenas, 120,9 s, 0 erros, 1 aviso (elementos/efeitos demais) |
| `render --quadros --cpu` (exemplo-asfalto) | 60 imagens 1080 em 160 s (~2,7 s/imagem) |
| `render --de 20 --ate 24 --cpu`, **medição limpa** (máquina ociosa) | 120 quadros 1080×1920 @ 30 fps em **274,6 s → 2,29 s/quadro**, 1 processo, qualidade "alta" |
| A mesma medição anterior | descartada: rodou em paralelo com o Whisper |

Para comparar, a cena do EP04 na `infra_v2`, perfil final 1080 (MSAA 4×, sombras 2048, sem AO), mediu **~1,0–1,2 s/quadro por processo** (15 quadros em 19,2 s, incluindo a carga e a montagem de 3 cenas). Com 4 processos, o rendimento é ~3,25× maior (medido no PoC do pêndulo). As cenas são diferentes, então a comparação é só de ordem de grandeza.

## Funciona × só documentado × incompatível com o EP04
**Funciona**
- Render determinístico por tempo (`t → quadro`).
- Validador de storyboard.
- Catálogo de assets.
- Personagens com esqueleto.

**Limitações comprovadas**
- **Não existe elevador.** O README diz: "Não há ainda estádio, metrô, **elevador** nem interior de casa." O modelo do EP04 foi desenvolvido do zero (`modelos/elevador.js`).
- **Prévia a 24 fps.** `render.mjs` força `min(fps, 24)` na prévia, o que viola a regra de usar o mesmo fps da final.
- **Dupla compressão.** Os quadros saem como JPEG (q 80/95) → mjpeg → H.264.
- **Sem checkpoints nem retomada.** Uma queda no meio do render perde tudo.
- **Sem validação do vídeo pronto.** Não mede loudness, sincronia, quadros repetidos, z-fighting nem colisões.
- **Legenda de uma palavra por vez como regra.** O pedido do EP04 manda comparar abordagens.
- **SFX sintéticos.** Whoosh, "pop" e ding contrariam a regra de som natural.
- **O validador recusa fundo de cor sólida.** Isso conflita com a identidade (#202B57) quando ela é usada como fundo de plano técnico.
- **Estética low-poly/cartoon.** O pedido do EP04 a proíbe para os elementos principais.

**Licença (bloqueia o uso em produção)**
- O zip **não tem nenhum arquivo de licença**.
- Não há autoria declarada: nenhum arquivo menciona "WillianIA".
- `package.json` diz `"private": true`.
- Sem licença, não posso afirmar o direito de redistribuir nem de usar comercialmente os assets (personagens, cenário).

## Veredito
O kit **não entra** no EP04 como motor nem como fonte de assets até a licença ser esclarecida. A produção usa a `infra_v2`, que já valida:
- checkpoints e retomada com SHA-256;
- PNG sem perdas;
- prévia no mesmo fps;
- camadas de validação 1–5.

Do kit ficam só **ideias**, sem copiar código:
- o storyboard como dado;
- a âncora por palavra;
- o catálogo para o agente consultar.

Se a licença for confirmada, os personagens são o único candidato real de reaproveitamento, para pessoas no hall e na cabine. Mesmo assim:
- **eles exigem three 0.187**, enquanto a `infra_v2` usa 0.170;
- a API dos personagens é básica e foi conferida como compatível;
- seria preciso testar a renderização deles no nosso motor.
