# 1. Diagnóstico do ambiente de execução

Tudo medido neste contêiner remoto em 03/12/2026. Nenhum recurso pago foi usado ou contratado.

## Máquina

| Recurso | Medido | Consequência |
|---|---|---|
| CPU | 4 vCPU Intel Xeon 2,1 GHz (AVX‑512) | Render por software. Um processo de captura usa só **1,1–1,3 núcleo** em média (medido), então sobra CPU para processos em paralelo (ver `05_benchmarks.md`). |
| Memória | 15 GiB | Um processo de captura em 1080 chega a cerca de 1,1 GB de pico. Cabem vários em paralelo. |
| Disco | Cota da sessão: cerca de 57 GB graváveis; `df` engana (mostra o volume inteiro) | Os PNG da prévia ocupam cerca de 0,45 MB/quadro (540) e cerca de 1 MB/quadro (1080). Um episódio de 90 s em 1080 dá cerca de 2,7 GB de quadros: cabe. |
| GPU | **Nenhuma** | — |
| WebGL | WebGL2 só via **SwiftShader** (ANGLE/Vulkan em CPU) | Custo de cada efeito medido; AO (GTAO) é o mais caro. |
| Navegador | Chromium 1243 e headless shell pré‑instalados em `/opt/pw-browsers` | A infra v2 fixa `playwright@1.63.0`, que corresponde a esse Chromium. Não precisa baixar navegador. |
| FFmpeg | 6.1.1 com libx264, libx265, libass, freetype | Legendas queimadas com libass. O alerta "ffmpeg sem libass" do `verificar.sh` do kit é falso (ver diagnóstico do kit). |
| Node / Python | 22.23 / 3.13 | — |

## Aceleração

Não há GPU. Foram testados:
- Os sinalizadores do Chromium para SwiftShader (`--use-angle=swiftshader --enable-unsafe-swiftshader`): obrigatórios.
- A redução de resolução, MSAA, AO e bloom, por perfil: medidos.
- O paralelismo por processo: medido.

**Conclusão:** otimizar para CPU com:
1. perfis de qualidade em uma configuração única;
2. vários processos de captura em paralelo, em blocos ou planos diferentes;
3. AO desligado por padrão, porque é o maior custo medido.

## Rede (política do ambiente)

| Liberado | Bloqueado |
|---|---|
| GitHub e releases, PyPI, npm, Hugging Face (com `HF_HUB_DISABLE_XET=1`), freesound.org e cdn.freesound.org, mixkit.co e assets.mixkit.co, Wikimedia | cdnjs (403: o GSAP do kit vem de lá), pixabay (403), archive.org, `cas-server.xethub.hf.co` |

## Persistência — o ponto mais importante

- O contêiner é **efêmero**. Quadros, modelos baixados, `.venv` e `node_modules` **somem** quando a sessão é recolhida.
- **Só o que foi enviado ao GitHub (push) sobrevive.** Commits locais também se perdem com o contêiner.
- Push só com autorização do usuário.
- Reconstrução a partir do git: `infra_v2/instalar.sh` (46 s, com o cache do pip presente nesta máquina), depois renderizar de novo. O render é determinístico, então os quadros saem bit a bit iguais (provado: ver `06_poc_relatorio.md`).

## Tempo de reconstrução medido

| Etapa | Tempo |
|---|---|
| `instalar.sh` (npm, venv, pip, modelos com SHA-256) | 46 s (com cache do pip) |
| Render da prévia 540 completa (748 quadros) | cerca de 2,5 min |
| Montagem (vídeo, mix, legendas, loudness no AAC, master) | 16–18 s |
| Validação completa | 23 s |
