# F3 objetiva: ambiente da infra_v2 (10/12/2026)

Todos os testes essenciais passaram. A produção do EP05 foi liberada, sem flexibilizar nenhum critério.

| Verificação | Resultado |
|---|---|
| `bash infra_v2/instalar.sh` | OK em 23 s. Modelos Kokoro conferidos por SHA-256 e Whisper *small* baixado |
| Versões (npm) | three 0.170.0 · playwright 1.63.0 · @fontsource/montserrat 5.1.0 (iguais ao `package.json`) |
| Versões (pip) | Iguais ao `requirements.txt`: numpy 2.5.5, scipy 1.18.1, soundfile 0.14.0, pillow 13.0.0, kokoro-onnx 0.6.1, faster-whisper 1.2.1, ctranslate2 4.9.1, av 19.0.2, onnxruntime 1.32.0 |
| FFmpeg | 6.1.1, com libx264, libass e aac |
| Navegador | Chromium 158.0.8127.88 (headless, Playwright 1.63) |
| **Renderizador efetivo** | `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)`: **CPU, sem GPU**. WebGL 2.0, `MAX_SAMPLES` 4, textura máxima 8192 |
| Motor | `captura.mjs info`: carrega em 1,1 s, sem erros |
| PoC do pêndulo: render da prévia | 748 quadros em 38 s (4 processos, blocos de 30), sem parada |
| PoC: **regressão de imagem** | Vídeo do master decodificado quadro a quadro (`framemd5`) **idêntico** ao MP4 versionado no git (748/748) |
| PoC: áudio | Difere do MP4 versionado **por causa documentada**: a PoC foi montada com AAC de 192 kb/s; o Manual [v2.1] passou a 256 kb/s. Nulo dos stems −240 dBFS; −14,1 LUFS; −2,2 dBTP |
| PoC: `validar.py` | Os 28 itens registrados continuam passando. 3 FALHAS **antigas e documentadas** (`episodio_04_elevador/docs/05_pendencias_decisoes.md`, decisão 7): rótulos sobrepostos em q543–548; 2 quadros rápidos no P4; checklist da camada 5 ausente (a PoC é anterior à regra). Não são regressões; a PoC não foi alterada |
| Controles negativos | Coplanares 5/5 · PSNR/índice 3/3 · velocidade 13/13 |
| **Determinismo** | Prévia: 120/120 quadros idênticos (1 × 4 processos, pastas diferentes). 1080: 60/60 idênticos |
| faster-whisper | Instalado (1.2.1). Modelo *small* em `infra_v2/modelos/whisper`; o *medium* (usado no EP04) é baixado para o alinhamento |

## Benchmark curto (cena da PoC, esta máquina: 4 vCPU Xeon 2,3 GHz, 15 GiB)

| Perfil | Processos | Quadros | Tempo | Por quadro (parede) |
|---|---|---|---|---|
| Prévia 540 × 960 | 4 | 748 | 38 s | 0,05 s |
| Prévia 540 × 960 | 1 | 120 | 16,9 s | 0,14 s |
| Final 1080 × 1920 | 4 | 120 | 14,4 s | 0,12 s |
| Final 1080 × 1920 | 1 | 60 | 20,6 s | 0,34 s |

Os números incluem a carga do navegador por bloco. As cenas do EP05 são mais pesadas (personagem, banheiro, água), e o custo delas será medido no próprio render.

## Observações

- O `validar.py` importa `visuais.py` da própria pasta. Rodar com `python -I` quebra a importação. O `infra_v2/docs/09_recuperacao.md` sugere `-I`; rodar **sem** `-I` (é código do projeto). Fica registrado aqui; a doc da infra não foi alterada.
- Reexecutar `montar.py` ou `validar.py` na PoC sobrescreve arquivos versionados. Eles foram **restaurados com `git checkout`** depois do teste.
- Os dumps de validação em `/tmp/tmp*` foram apagados depois de cada `validar.py` (Manual A0).
