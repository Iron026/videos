# 8. Prévia completa do EP04 — relatório

**Situação:** prévia completa pronta para a sua avaliação.
- **Render definitivo NÃO iniciado:** a aprovação da PoC V2 autoriza a prévia, não o definitivo.
- Nada foi publicado e não houve merge.
- A narração está intacta: não foi regerada, cortada nem acelerada.

## Entregas

| Item | Onde |
|---|---|
| Prévia com legendas (540×960, 30 fps, 3544 quadros, 118,13 s, H.264 + AAC) | `producao/saida/episodio_04_elevador_producao_previa_com_legendas.mp4` |
| Master sem legendas | `producao/saida/episodio_04_elevador_producao_previa_master_sem_legendas.mp4` |
| Folhas de contato (43 planos + S05b, 3 quadros por plano) | `docs/folhas_previa/folha_01.jpg` … `folha_06.jpg` |
| Amostras 1080×1920 (perfil final) dos planos críticos | `docs/folhas_previa/amostras_1080_v8.jpg` (folha) |
| Amostras 1080×1920 em PNG (24 quadros) | `producao/saida/amostras_1080/v8/` (fora do git) |
| Validação completa | `producao/saida/validacao_previa.json` |
| Legendas | `producao/saida/legendas_previa.srt` / `.ass` |

Os MP4 **não** foram para o git. O repositório é público e:
- a narração ElevenLabs ainda não tem a licença comercial confirmada;
- "não publicar o vídeo" está entre as regras.

Os arquivos ficam no ambiente e foram enviados diretamente na conversa.

## O que mudou desde a última montagem (v4 → v8)

| # | Problema encontrado | Correção | Conferência |
|---|---|---|---|
| 1 | **S43:** o carrinho e o braço do homem atravessavam a frente da cabine na saída (9 pares na validação v4). | Trajetórias de saída retas e centradas na porta. | 0 pares em 122 instantes (106,0–118,1 s, a cada 0,1 s). Na validação v8: 0 pares. |
| 2 | **q3519 (117,3 s), quadro defeituoso:** durante 1 quadro, a parede de concreto aparecia sobre o revestimento e a botoeira do hall. Já estava no MP4 v4, e o detector do render daquela vez não barrou. | Alvo final da câmera do S43: y 0,94 → 0,95 (≈ 0,2°). A chave inicial ficou igual, para manter a continuidade com o S42. | O menor \|w\| nas peças grandes subiu de 5e-6 para 5,7e-5. 0 picos isolados no MP4 v8. |
| 3 | **q3529:** o re-render parou com correlação 0,924, abaixo do limite de 0,93. A causa era o fade-out final somado à perna do homem em primeiro plano. Era conteúdo, não defeito. | **O limiar não foi alterado.** O homem começa a sair 0,3 s antes (114,2 → 113,9 s) e já está fora do quadro quando o fade começa. | Render S42/S43 sem paradas. Colisões rechecadas: 0. |
| 4 | **CTA:** o nome do canal aparecia junto com o cartão (111,9 s), antes da fala. A âncora `nome` pegava o 2º "de" do episódio inteiro (6,38 s). | Âncora = primeiro "De" depois de "siga". | Agora: ícone em "Curta" (111,93 s), botão em "siga" (112,77 s), nome em "De Olho" (113,13 s). Conferido no MP4 final. |

**Causa do item 2**, medida na sonda:
- Em q3519, um canto da `parede_frontal` (y = 3 m) caía **exatamente** no plano da câmera (w ≈ 0, \|w\| < 5e-6).
- O SwiftShader recorta errado um triângulo grande com vértice em w ≈ 0, e a profundidade dele sai com lixo.

O que descartei, com testes:
- culling de frustum: o quadro sem culling sai bit a bit igual;
- plano near: com `perto` 0,3 o defeito é o mesmo;
- pessoas, entorno e CTA: removendo cada um, o defeito continua;
- transparência e ordenação: os materiais são opacos.

**Sensor novo, sem veredito** (só na revisão, não entra na validação):
- `picos.py` procura quadros que diferem dos dois vizinhos enquanto os vizinhos são parecidos entre si.
- No MP4 v4 achou só o q3519. No v8 achou 0, inclusive com sensibilidade 2,7× maior.

Mudanças anteriores desta rodada, já descritas nos commits:
- trânsito com semáforo, sem carros atravessando uns aos outros;
- passe de faces coplanares: 247 → 0 pares;
- reenquadramento do S07, visto do lado do contrapeso: 0 quadros rápidos, proximidade 0,55 m;
- passos mais calmos nos planos com pessoas;
- correção de **limites de índice** em `validar.py`. Foi um crash na verificação de emendas; **nenhum limiar foi alterado**.

## Validação automática (`validar.py`, executada nesta versão: 18 min 14 s)

**Resultado: 40 de 41 verificações automáticas passaram.**

| Verificação | v3 | v4 | **v8 (atual)** |
|---|---|---|---|
| Interpenetração (caixas envolventes, > 1 mm) | 126 pares | 9 pares | **0** |
| Faces coplanares (área real por triângulo) | 247 pares | 0 | **0** |
| Velocidade em tela (quadros rápidos; limite 0) | 71 | 9 | **10 — FALHA** (abaixo) |
| Proximidade da câmera (≥ 0,5 m) | 0,84 m | 0,55 m | **0,55 m** (S07) |
| Ciência: storyboard × modelo e setas medidas | OK | OK | **77 verificações OK** |
| Modelo físico e geometria | OK | OK | **50 testes OK** |
| Cabine segue o perfil físico, cabo 1:1, polias sem escorregar | OK | OK | erro máx 0,001 mm / 0,0003° |
| Loudness / pico verdadeiro | −14,2 LUFS / −2,1 dBTP | igual | **−14,2 LUFS** |
| Textos na área segura e fora da faixa de legenda | 0 | 0 | **0 de 5702 caixas** |
| Master = quadros renderizados | OK | 41,3 dB | **PSNR Y mín 41,3 dB, índice 5/5** |
| Emendas entre blocos de render | 0 | 0 | **0** |
| Voz − resto no celular simulado (Manual: p5 ≥ 10 dB) | — | 13,0 dB | **p5 13,0 dB, mediana 20,8 dB** |

**A falha restante: 10 quadros rápidos**
- Onde: S02 1, S15 1, S36 3, S43 5.
- Todos são passadas de pessoas (pernas e braços) perto da câmera, acima de 3 % da largura por quadro.
- O detector não foi afrouxado.
- Para zerar seria preciso afastar a câmera ou deixar o passo mais lento ainda nesses planos.
  - No S43 a câmera não pode recuar: a parede do fundo do hall fica a z ≈ 3,1 m.
  - Proponho decidir isso junto com a sua revisão visual.

**Triagem de cintilação** (INFO, algoritmo do Ep. 02):
- Sinaliza blocos em vários planos com pessoas e entorno.
- Na revisão das folhas e do MP4 não vi cintilação.
- A triagem não substitui olhar o vídeo.

**Camada 5 (avaliação humana):** pendente, depende de você.
- Os itens que o `validar.py` lista nessa camada vêm do checklist herdado de episódios anteriores ("som da porca", "vista explodida", "voz provisória Kokoro") e **não correspondem ao EP04**.
- A lista correta para esta prévia está em "O que precisa da sua revisão", abaixo.

## Revisão visual (folhas de contato + amostras 1080 + MP4)

Revisei as 6 folhas, as 24 amostras 1080 e a sequência do CTA.

Boa legibilidade:
- 1.800 kg × 1.400 kg × 400 kg e 17.658 N → 3.924 N nos S22 e S23;
- freio e motor no S27;
- "motor como gerador" e "inversor" no S34;
- prédio com uso misto no S38;
- CTA no S42/S43, com a cena rodando por baixo.

Pontos menores que ficaram:
- **S23:** o rótulo "sem contrapeso" encosta na polia superior.
- **S34:** "motor como gerador" fica rente à seta vermelha.
- **S36:** no fim, o personagem chega muito perto da câmera. A barra da camisa aparece grande no quadro, mas a distância medida é ≥ 0,5 m.
- **S07:** pequeno tranco perto da borda superior (cabos saindo do quadro).

## Desempenho

Medido nesta sessão: CPU de 4 núcleos, SwiftShader, 15 GB de RAM.

**Render completo da prévia v4** (1 processo, 3544 quadros):
- 51 min 02 s; a v3 levou 47 min 33 s.
- 142 blocos, soma 3058 s, ≈ 69,5 quadros/min.
- Ajuste linear nos 142 blocos: **≈ 8,5 s de inicialização por bloco + 0,52 s por quadro**.
  - A inicialização é ≈ 1211 s, cerca de 40 % do render.
- Planos mais lentos: S41, S27, S42 (≈ 1,1 s/quadro). Mais rápidos: S16, S17 (≈ 0,6 s/quadro).

**Inicialização medida diretamente**, por processo de bloco:

| Etapa | Tempo |
|---|---|
| Carga: navegador + página + 1ª cena + render t=0 | 5,1–5,3 s (prévia), 5,7–6,0 s (final) |
| 1º quadro de um plano (montagem da cena + compilação de shaders) | 2,2–3,4 s, contra 0,25–0,86 s de um quadro normal |

Não separei montagem da cena e compilação de shaders: o motor não expõe esses dois tempos separadamente.

**Montagem** (`montar.py`): 2 min 14 s nesta versão (2 min 24 s na v4).

**Benchmark de processos**
- Subconjunto: S01, S07, S20, S38 (275 quadros).
- Saída no scratchpad, fora da prévia.

| Processos | Tempo de parede | Quadros/min | Soma do tempo dos blocos | Memória usada (pico − base) | Quadros iguais ao de 1 processo (SHA-256) |
|---|---|---|---|---|---|
| 1 | 219,1 s | 75,3 | 218,6 s | +0,8 GB | — |
| 2 | 118,8 s | 138,9 | 226,2 s | +1,5 GB | **275/275** |
| 4 | 82,2 s | 200,7 | 291,7 s | +2,7 GB | **275/275** |

Além disso:
- Os quadros de 1 processo também são idênticos aos da prévia renderizada (275/275).
- Os registros (`reg`) dos manifestos são iguais.
- **Evidência:** 4 processos dão a mesma imagem, bit a bit, com ganho de 2,67× no tempo de parede. Com 2 processos o ganho é de 1,84×.
- Com 4 processos cada bloco fica ≈ 33 % mais lento, porque os 4 núcleos ficam saturados.
- **Não mudei o padrão do Manual (1 processo).** A evidência está aqui para você decidir.

**Estimativa do render definitivo (1080×1920)** — é extrapolação, não medição do render inteiro:
- Medido em 3 planos: um quadro do perfil final custa ≈ 2,2–3,0× o da prévia (0,88–1,93 s/quadro).
- Com 1 processo: ≈ 3544 × 1,4 s + 142 × ≈ 9 s ≈ **1 h 45 min**.
- Com 4 processos, se mantiver o ganho medido de 2,67×: **≈ 40 min**.
  - A memória sobe com a resolução; o pico de 4 GB da prévia deve crescer, e há 15 GB.
- **Sem custo adicional**: roda neste ambiente, sem serviço pago.

**Possível ganho sem mexer em qualidade (não aplicado):**
- Blocos maiores (`--bloco 60`) reduziriam pela metade as ≈ 142 inicializações de ≈ 8,5 s.
- A economia estimada é ≈ 10 min por render da prévia.
- Não testei, para não alterar o padrão sem medir. Fica como proposta.

## Problemas restantes

1. **10 quadros rápidos** de passadas perto da câmera (S02, S15, S36, S43): única reprovação automática.
2. **SFX que faltam:** passos, carrinho de paletes e clique do botão. Só vou usar gravações CC0 com licença conferida.
3. **Ajustes visuais menores:**
   - barra da camisa do personagem do S36;
   - braço no S41;
   - vaso de planta no S40;
   - rótulos do S23 e do S34;
   - tranco no S07 perto da borda.
4. **Semáforos:** as caixas não têm as lâmpadas acesas visíveis.
5. **Licença comercial da narração ElevenLabs:** ainda não confirmada. Precisa estar resolvida antes de publicar.
6. **Checklist da camada 5 do `validar.py`:** é herdado e não corresponde ao EP04. O ajuste do texto fica para depois, porque é código do verificador.
7. **Arquivo do repositório público:** `docs/poc_v2/comparacao_v1_v2_lado_a_lado.mp4` (de uma entrega anterior) contém trecho da narração. Vale decidir se ele deve continuar no repositório antes da confirmação da licença.

## O que precisa da sua revisão (camada 5)

- O vídeo inteiro no celular: ritmo, clareza do mecanismo **sem a narração**, legendas e CTA.
- Os 10 quadros rápidos: aceitáveis como movimento natural, ou prefere planos mais abertos?
- Música CC0 a −2 dB sob a voz.
- Os pontos menores listados acima.
- Aprovar (ou não) a prévia, condição para o render definitivo.
- Usar 4 processos no definitivo, com base no benchmark acima.
