# De Olho no Invisível — manual de produção (padrões e checklists) — **versão 2.2**

> **Versão 2.0 (05/12/2026)**, aprovada para incorporação pelo usuário na rodada v10 do EP04 ("Autorizo a incorporação das melhorias gerais do adendo v9 ao Manual de Produção, sem remover requisitos anteriores nem reduzir critérios").
> - **Versão anterior preservada, byte a byte:** `historico/MANUAL_DE_PRODUCAO_v1.0_ep02.md`
>   - origem: `MANUAL_DE_PRODUCAO.md` do commit `e7bd3d9` (ramo do Ep. 02);
>   - SHA-256 `1277cd0a…121912`.
> - **Versão 2.1 (05/12/2026), definitivo do EP04:** lições técnicas acrescentadas em A0, A3 e A5, marcadas **[v2.1]** (limpeza dos dumps de validação; serrilhado e câmera quase parada; taxa do AAC e revalidação sem música). Nada removido nem afrouxado. Cópia da 2.0: `historico/MANUAL_DE_PRODUCAO_v2.0_ep04_v10.md`.
> - **Versão 2.2 (06/12/2026), definitivo v11b do EP04:** fusões entre cenas e fluidez dos efeitos, marcadas **[v2.2]** em A4 e A5. Nada removido nem afrouxado. Cópia da 2.1: `historico/MANUAL_DE_PRODUCAO_v2.1_ep04_v11.md`.
> - **Todas as alterações, item a item:** `HISTORICO_ALTERACOES.md`.
> - **Regra desta revisão:** nenhum item da v1.0 foi removido nem afrouxado. Itens novos estão marcados **[v2]**. Onde a `infra_v2` cumpre um item da v1.0 por outro caminho, isso está anotado em *Na infra_v2*, com o item original mantido.
> - **Particularidades de episódio não entram aqui.** As do EP04 (massas, regeneração, rótulos por plano, gravações) ficam em `episodio_04_elevador/docs/`.

Consolida a experiência dos episódios 01 (navio) e 02 (geladeira). **[v2]** Também consolida a do EP04 (elevador), prévias v8–v10. Detalhes, causas e números estão em:
- `episodio_01_navio_v2/APRENDIZADOS_EP01.md`;
- `episodio_02_geladeira/APRENDIZADOS_EP02.md`;
- **[v2]** `episodio_04_elevador/docs/09_previa_v9_relatorio.md` e `10_previa_v10_relatorio.md`;
- **[v2]** `infra_v2/docs/10_adendo_manual_v9.md`.

O objetivo é que cada episódio novo comece com estes padrões ligados e estas verificações rodando **desde a primeira versão**, e não descobertas na rodada 12.

As ferramentas genéricas de verificação estão em `ferramentas_producao/`:

| Ferramenta | O que faz | Quando rodar |
|---|---|---|
| `varrer_faces_coplanares.py <cena> [prefixos]` | Lista pares de faces coplanares entre peças diferentes, com prioridade para as peças cortadas | Antes de todo render |
| `verificar_g0_meio_quadro.py <pasta_cenas>` | Lista os planos cujo g0 cai a meio quadro | Antes da primeira montagem |
| `detectar_quadros_repetidos.py <video.mp4>` | Acha congelamentos e o padrão alternado "repete/avança" | Em toda montagem |

**[v2]** Na `infra_v2`, as ferramentas são um fluxo único, com um comando por etapa (`infra_v2/docs/04_arquitetura_e_fluxo.md`):

| Ferramenta (`infra_v2/ferramentas/`) | O que faz |
|---|---|
| `storyboard.py <proj>` | Resolve o storyboard; aplica o arredondamento único e avisa sobre g0 perto de meio quadro |
| `render_quadros.py <proj> --perfil P` | Render com manifesto por quadro, SHA-256 e retomada |
| `montar.py <proj> --perfil P` | Composição, legendas, mixagem e stems |
| `validar.py <proj> --perfil P` | Camadas 1–3 obrigatórias, 4 exploratória e 5 humana |
| `rotulos_perfis.py <proj>` | Rótulos no perfil de prévia **e** no definitivo |

---

## Parte A — Requisitos técnicos OBRIGATÓRIOS (todo episódio)

### A0. Infraestrutura **[v2]**
- [ ] Todo episódio novo é um diretório de projeto na `infra_v2` (storyboard, cenas, ciência, mix). Nada de cópia do motor ou das ferramentas.
- [ ] Objeto, personagem ou cenário que aparece em mais de um episódio vai para `motor/src/objetos/`, com âncoras.
- [ ] Ferramenta nova só se nenhuma existente fizer aquilo. Correção pontual = edição de dados, não script por rodada.
- [ ] Ordem: `validar.py` aprovado nas camadas 1–3 → só então a prévia vai ao usuário → camada 5 (revisão humana, A9).
- [ ] **[v2.1]** Depois de cada `validar.py`, apagar os dumps de geometria em `/tmp/tmpXXXXXXXX` (≈ 9 GB cada). No definitivo do EP04, dumps acumulados encheram o disco no meio da validação; a rodada foi invalidada e repetida inteira.

### A1. Ciência
- [ ] A física determina a animação. Nunca adaptar a física à cena.
- [ ] Testes numéricos do modelo **antes** da animação: balanço de energia, pressões e temperaturas, extremos dos shaders didáticos (0 e 1).
- [ ] Modelos que se encontram em cenas diferentes fecham entre si. Quando não fecham, procurar a física que falta.
- [ ] Rótulos e cartões de estado físico presos ao ponto do modelo; verificados pelos dados EXPORTADOS (rótulos 2D, manômetros, câmera por quadro).
- [ ] Toda curva sonorizada ou rotulada tem o significado físico documentado (curva de visualização ≠ estado físico).
- [ ] Números declarados como do modelo do episódio, não universais.
- [ ] **[v2] Ciência na tela testada na tela, não só no storyboard.** Validação que liga quatro coisas: modelo físico, animação, narração e informação na tela.
  - Todo plano que mostra massa, força, seta de movimento, estado de motor ou energia declara um bloco `fisica` com:
    - as grandezas;
    - a afirmação feita na narração (ex.: `regeneracao`, `gravidade_favorece`, `equilibrio`, `sem_afirmacao`).
    - Plano sem o bloco reprova.
  - **Coerência física, por quadro.** Cada item abaixo bate com o modelo:
    - massas e cargas desenhadas;
    - sentido das setas × movimento real;
    - estado do motor (motorizando, gerando, parado);
    - fluxo de energia.
  - Texto de energia aparece só onde o modelo confirma a afirmação.
  - **Associação na tela, medida nos quadros renderizados:**
    - o ponto de ancoragem de um rótulo nunca cai dentro da projeção de outro objeto;
    - o texto cobre no máximo 15 % de outro objeto;
    - um valor que só faz sentido em comparação nunca fica sozinho na tela.
  - Narração × tela: a palavra que nomeia o fenômeno cai no plano que o mostra (tempo ancorado em `palavras.json`).
- [ ] **[v2] Controles negativos obrigatórios.** Cada regra científica tem pelo menos uma mutação que **deve** reprovar. Exemplos:
  - grandezas trocadas;
  - seta invertida;
  - rótulo que some antes do par;
  - afirmação que o modelo não sustenta;
  - o caso real que já falhou, congelado como arquivo.

  Regras dos controles:
  - O controle conta só as falhas **novas** em relação à linha de base. Uma falha que já existia não faz o controle "passar".
  - Os testes e controles existentes nunca são removidos nem afrouxados para aprovar uma rodada.
- [ ] **[v2]** Mecanismos com acionamento (motor, freio, bomba, compressor…) têm testes próprios de massa, sentido, velocidade, aceleração, torque, potência e estado. O controle principal confere que o modelo **não** afirma o fenômeno no caso em que ele não ocorre.

### A2. Modelagem e cena
- [ ] Peças vizinhas **não** compartilham planos. Rodar `varrer_faces_coplanares.py` em toda cena com corte ilustrativo.
- [ ] Correção de contato escolhida pela semântica da tampa:

| Situação | Correção |
|---|---|
| A face de contato fica escondida pela peça maior | Retirar a face |
| A fresta cai numa borda que já existe | Folga de 0,02 mm |
| A folga ficaria no meio de uma tampa | Proibido: vira linha tracejada |

- [ ] Mecanismos animados com juntas verificadas por quadro a partir do `cena.json`: comprimento da biela, eixo e espaço morto.
- [ ] Câmera nunca dentro de geometria cortada; folha de contato (3 quadros por plano, 270 × 480) antes do animatic.
- [ ] Toda cena exportada com hash; cena aprovada congelada (exportação não determinística): nunca reexportar depois de aprovada.
- [ ] Mais de um transparente sobreposto: varrer trocas de ordem de desenho (`varrer_ordem_transparentes.py`) e congelar a ordem onde muda a imagem.
- [ ] **[v2] Cenários contextualizados.** O espectador reconhece onde a ação acontece, sem narração.
  - Exteriores: rua, fachada, entorno.
  - Interiores: o cômodo ou ambiente onde o objeto vive (hall, casa de máquinas, cozinha…), com mobiliário e escala humana.
  - Mesma paleta e mesma luz entre planos do mesmo lugar.
  - Elementos com estado (semáforos, luzes, portas) seguem a mesma simulação que move o resto da cena.
- [ ] **[v2] Velocidade em tela se corrige no movimento, nunca no limiar.** Trajetória mais longe da lente, passo mais natural, giro ou câmera mais lentos.
  - Proibido desacelerar personagens além do natural só para passar no detector.
  - Na v10 do EP04, a causa real dos quadros rápidos era o balanço dos membros e o pulo da pelve, não a velocidade do corpo. A marcha foi corrigida sem mudar a velocidade.
- [ ] **[v2]** Pessoas que cruzam o quadro perto da câmera: trecho visível na rampa de desaceleração e caminho longe da lente.
- [ ] **[v2]** Objeto cortado na borda durante o plano inteiro: entra inteiro no quadro ou sai dele.

### A3. Imagem e render
- [ ] Configuração única para testes e definitivo (MSAA 4×, AO 16, bloom e grade aprovados), registrada em `config/producao.json`.
  - *Na infra_v2:* `infra_v2/config/perfis.json` (rascunho, prévia, final). O AO é decidido por plano, com semente fixa (custa 4–5× por quadro; `05_benchmarks.md` §5.1).
- [ ] AO coerente com os cortes (normais e profundidade com os mesmos planos; tampas fora do AO com máscara suavizada).
- [ ] Interiores em corte sem sol direto; dois modos de luz por plano (cena × técnico), escolhidos por diagnóstico.
- [ ] Antes do render 1080: testes curtos em 1080 nos planos em corte, macros e aproximações rápidas (z-fighting, cintilação, estroboscopia com `medir_estrobo.py`, legibilidade).
- [ ] Render com manifesto por quadro (configuração, hash da cena e do motor, SHA-256, gravação atômica), blocos e verificação de cada quadro (escala grossa ≥ 0,93, diferença média ≤ 6). **Um processo por vez.**
  - *Na infra_v2 [v2]:* um **orquestrador** por pasta; dentro dele, `--processos N` capturas em blocos diferentes, com emendas verificadas no fim.
  - Mais de um processo só no perfil e na configuração **provados** em `05_benchmarks.md`. A prova exige:
    - SHA-256 quadro a quadro igual ao de 1 processo;
    - manifestos íntegros;
    - estabilidade e memória medidas;
    - retomada depois de interrupção;
    - todos os validadores aprovados.
  - 1 processo continua sendo o modo de segurança.
  - Duas otimizações (ex.: processos e tamanho de bloco) só se combinam depois de provadas separadamente **e** juntas.
- [ ] Salto entre quadros só é aceito com prova; senão, PARA.
- [ ] Variação natural medida antes de afirmar diferença (render por software não é determinístico).
  - *Na infra_v2 [v2]:* o render é **determinístico**, inclusive o AO com semente. Diferença entre versões = SHA-256 dos quadros. Variação entre duas execuções iguais é defeito e deve ser investigada.
- [ ] Opção nova no motor: provar equivalência e registrar `motor_equivalente`.
- [ ] **[v2.1] Serrilhado se julga no 1080, não na prévia.** A prévia (540×960) exagera cabos, janelas e bordas finas.
  - Para medir, comparar com uma referência supersampled 2× (`escala=2` na captura, reduzida por média de caixa), parada e em movimento.
  - MSAA acima de 4× não tem efeito neste motor (8× e 16× saíram idênticos ao 4×).
- [ ] **[v2.1] Câmera quase parada é defeito de movimento.** Deriva que parte do repouso logo após um corte (< ~0,3 px por quadro no 1080) faz bordas de alto contraste avançarem em degraus. Usar deriva em velocidade constante.
  - Panorâmica perto de 3 % da largura por quadro: conferir no 1080 antes do definitivo, porque a medida muda com a resolução.

### A4. Montagem e tempo
- [ ] Toda conversão tempo → índice usa **um só arredondamento: meio para cima** (`floor(x + 0,5 + 1e−6)`). Nunca `round()` do Python.
  - [ ] `verificar_g0_meio_quadro.py` antes da primeira montagem. *Na infra_v2:* `storyboard.py` aplica a regra e avisa.
  - [ ] `detectar_quadros_repetidos.py` em toda montagem. *Na infra_v2:* camada 1 do `validar.py`.
- [ ] Continuidade nos cortes: ângulo e velocidade dos dois lados; quadros-ponte continuam a câmera aprovada; procurar "dois saltos seguidos" (troca de câmera com menos de 1 quadro).
- [ ] Desfoque de movimento com janela CENTRADA; obturador de 180° com o sub-quadro central igual ao quadro aprovado.
- [ ] Camadas 2D posicionadas por regras (candidatos, validade, programação dinâmica no plano inteiro); todos os quadros testados com registro das caixas.
- [ ] Depois de QUALQUER edição na montagem: SHA-256 dos quadros compostos contra a versão anterior (`compor_janela`). Uma opção nova desligada tem de dar 100 % de quadros idênticos.
- [ ] **[v2.2] Troca de cena por fusão; continuação do mesmo plano por corte.**
  - Troca de cena (lugar, ângulo ou assunto novo): fusão curta (0,4 s no EP04) no primeiro quadro do plano novo, sem mudar o instante da troca nem a sincronia com a narração.
  - Continuação do MESMO plano de câmera (primeira chave de câmera = última do plano anterior): **corte**, que ali é invisível. Numa fusão, o plano que sai continua a própria animação e o que entra começa a dele, e o que se move aparece duplicado (pernas, carrinho, setas).
  - Textos do plano que sai somem na primeira metade da fusão; texto presente nos dois planos fica fixo, sem piscar (`formato.fusao_textos_saem`). As caixas registradas valem o alfa realmente visível (1 − k no plano que sai, k no que entra).
  - Se a fusão gerar quadro rápido no detector de velocidade (troca de contraste entre duas posições da mesma pessoa), alongar a fusão daquele plano (0,6 s no S15 do EP04). Detector e limite não mudam.
  - Conferir na folha de contato de todas as fusões (quadros antes, 1/3, 2/3 e depois), no 1080.
- [ ] Trilha de áudio termina no último QUADRO (n/30), com fade de 50 ms.
- [ ] Master sem legendas gerado junto com o definitivo; montagens em paralelo, porque são determinísticas.
- [ ] **[v2] Sobreposição entre textos, legendas e componentes, conferida em todo quadro com texto:**
  - caixa fora da área segura;
  - rótulo × rótulo;
  - rótulo × aviso: folga vertical ≥ 1 % da altura quando se cruzam na horizontal;
  - texto × faixa de legenda;
  - rótulo × peça que não é a sua: no máximo 15 %;
  - texto que desliza para dentro da área segura × **o próprio ponto**: ≥ 2 % da altura quando cruza o ponto na horizontal;
  - rótulo × objeto vizinho que ele não descreve (aro de polia, seta, alavanca).

  Como corrigir:
  - Afasta-se **só** o rótulo que encosta, sem mudar o padrão.
  - Objetos registram a caixa projetada **de cada peça**. A caixa única em close inclui o vazio entre peças finas e gera falso alarme.
  - Mudança de medida nunca mexe no limite. O caso real que falhou continua reprovando (controle).

### A5. Som
- [ ] Todo som tem origem e função. A camada de fundo só existe quando a fonte é mostrada ou citada; medir o % do tempo presente de cada stem.
- [ ] Stems em ponto flutuante; provar soma = mixagem (nulo ≤ −130 dBFS). Decompor por fonte antes de mexer em camadas.
- [ ] Nível de efeito relativo à fala ATIVA (±0,8 s), com teto em loudness K. Perspectiva igual para todo objeto: voz − 18 dB no celular e − 18 LU em K, menos 20·log10(d / 2,4 m).
  - **[v2]** E teto de mascaramento por janelas de 400 ms na banda 350 Hz–7 kHz (folga padrão de 12 dB).
- [ ] Sincronia pelo ataque PERCEBIDO, medido no som isolado e processado; eventos vizinhos na mesma camada confundem a medida.
- [ ] Música: abaixamento dinâmico só na banda da voz, com retorno de 0,5 s; nível calibrado DEPOIS do abaixamento; música − voz medida durante a fala; emendas por frase musical inteira, vindas de trecho distante, validadas contra a variação natural da faixa.
- [ ] Metas medidas **no AAC final de cada variante**:
  - −14 LUFS;
  - ≤ −1,5 dBTP;
  - voz − resto p5 ≥ 10 dB no celular simulado (mono, 350 Hz–7 kHz), também só nas janelas com fala;
  - mono sem perda;
  - silêncio no fim.
- [ ] Por evento: voz − resto ≥ 6 dB sobre a fala; AAC × WAV com correlação ≥ 0,98 e atraso 0.
- [ ] Variantes com sufixo próprio: nunca sobrescrever stems nem registros aprovados; validadores com `SUF_VALIDACAO`.
- [ ] **[v2]** Sincronia MP4 × stem de voz = 0 (correlação); `alimiter` com `latency=true`.
- [ ] **[v2.1]** AAC a **256 kb/s** com o codificador `aac` do ffmpeg. A 192 kb/s, o ruído de codificação era audível em transientes: SNR 19,8 dB no clique do botão do EP04, contra 42,4 dB a 256 kb/s. Conferir também o resíduo L−R quando voz e efeitos são centrais.
- [ ] **[v2.1]** Ao remover ou trocar a música, refazer todas as metas no AAC: loudness, pico, inteligibilidade por janela e por palavra, cliques e chiado nas pausas. Sem música, o fundo das gravações fica exposto.
- [ ] **[v2.2] Efeitos fluidos: nada entra nem sai seco.**
  - Fades em curva cosseno, de potência constante (`mix.json` → `"curva_fade": "cosseno"`); entrada e saída separadas por efeito (`fade_in_ms`, `fade_out_ms`).
  - Camadas de ambiente cruzam na troca de plano: entram ~0,3 s antes da troca (800 ms de entrada) e saem ~0,6 s depois (1,2 s de saída), em vez de começar e terminar no corte. A camada que começa com uma ação (motor que liga) não é antecipada.
  - Efeitos pontuais (porta, cabos, sinal de chegada) com a cauda natural da gravação; passos, rodas e botão com saída longa. O instante de início, sincronizado com a animação, não muda (`sincronia.py --conferir`).
  - Ao prolongar um trecho, conferir a gravação: a extensão não pode alcançar um transiente (batida, estalo) que não pertence à cena.
  - Antecipação e cauda podem cair sobre fala e baixar o efeito inteiro pela regra de mascaramento. Comparar o nível final de cada efeito com a versão anterior; se cair mais de ~0,5 dB, encurtar a antecipação ou a cauda daquele efeito, sem mexer na margem.
  - Medir no stem de efeitos as quedas abruptas (> 20 dB em ≤ 90 ms) e os silêncios. Queda que sobra precisa ser o decaimento natural de um impacto da gravação, não um corte.
- [ ] **[v2]** Sons gerados em código, *whooshes*, *chimes*, bipes, cliques e graves sintéticos contínuos: **proibidos**. Objeto físico = gravação real (CC0 ou licença conferida), com registro por som.
- [ ] **[v2] Efeitos sincronizados a eventos reais da animação.**
  - Passos, cliques, rodas e portas são derivados **da própria animação** (pouso de cada pé, toque do dedo, intervalo de movimento), nunca digitados à mão.
  - Um conferidor na camada 2 reprova quando a animação muda e a mixagem não acompanha.
- [ ] **[v2]** Efeito pontual repetido (os passos de uma pessoa) é nivelado **em grupo**, com as mesmas regras de perspectiva, teto e mascaramento: os passos não variam de nível entre si.
- [ ] **[v2]** Gravação conferida antes do uso:
  - saturação: 0 % das amostras acima de 0,98;
  - fundo ≥ 45 dB abaixo do evento;
  - sem tom contínuo.
  - Gravação reprovada fica registrada como recusada, com o motivo.
- [ ] **[v2] Inteligibilidade palavra a palavra.** Medida: voz − resto na duração inteira de cada palavra, no celular simulado. Meta: **nenhuma palavra < 10 dB**.
  - Relatada na camada 4 do `validar.py`, junto com a métrica por janelas, que continua valendo (p5 ≥ 10 dB).
  - Quando a métrica cai, atribuir a queda **por efeito** (tirar um de cada vez) antes de mexer.
  - Ajustar **só** os efeitos que mascaram palavras, com margem de mascaramento própria por efeito (`margem_mascara_db`).
  - Nunca baixar todos os sons por igual. Nunca mexer na narração.

### A6. Regressão e prova
- [ ] Cada pedido muda só o pedido, provado com:
  - hash dos quadros compostos;
  - nulo por stem (regiões > −120 dBFS);
  - vídeo × vídeo com a lista de quadros esperados, onde o resto é só ruído do codificador.
- [ ] Correção nova fica atrás de uma opção desligada até a decisão do usuário; a correção aprovada vira opção registrada no script de montagem da versão.
- [ ] Validadores conferem o arquivo de entrada e são calibrados com o caso real antes de declarar falha.
  - **[v2]** Triagem de cintilação por imagem tem falso positivo com traços finos em movimento; o z-fighting é reprovado pela geometria.
- [ ] **[v2]** Limiares de validação não mudam para aprovar uma rodada. Mudança de **medida** (ex.: caixa por peça) só entra com o caso real que falhou continuando a reprovar.
- [ ] **[v2]** Uma peça aprovada antes (ex.: PoC) continua bit a bit igual depois de mudanças em módulos compartilhados (regressão por SHA-256).

### A7. Preservação
- [ ] MP4 em partes de 95 MB com SHA-256 e LEIA-ME; FLAC 24 bits das mixagens; stems licenciados fora do git, com hash.
- [ ] Na aprovação final: diretório `VERSAO_x.y.z/` com manifesto, cenas congeladas (`.tar.xz`), manifestos de render e `verificar_recuperacao.py`, rodado na cópia de trabalho **e** com `--git-ref origin/<ramo>`.
- [ ] Nunca commitar arquivo ainda sendo gravado. Avisar que os quadros renderizados se perdem quando o contêiner termina.
- [ ] **[v2]** Quadros são reconstruíveis bit a bit pelo git (render determinístico); `instalar.sh` recria o ambiente.
- [ ] **[v2]** O kit original fica intacto, numa cópia preservada; versões anteriores de prévia são guardadas fora do git (`saida/versoes/vN/`) antes de serem substituídas.

### A8. Licenças e publicação
- [ ] **Licença da voz definida ANTES de gravar.** A narração gratuita da ElevenLabs não permite uso comercial.
- [ ] Música com licença conferida na escolha; se a página recusa acesso automático, pedir a conferência ao usuário.
- [ ] Efeitos: CC0 ou Mixkit (sem arquivo isolado no git); nunca CC BY-NC nem YouTube; procedência registrada por som.
- [ ] Nada publicado, contratado ou gerado com créditos sem pedido explícito.
- [ ] **[v2]** Kokoro (Apache-2.0) só para rascunho e teste, salvo decisão explícita sobre a voz da série.
- [ ] **[v2] Repositório público: nenhum arquivo com a narração enquanto a licença comercial não estiver confirmada.** Isso vale para MP4, stems de voz, comparativos e o áudio original.
  - Esses arquivos ficam fora do git (`.gitignore`), com hash registrado.
  - Arquivo que já entrou no histórico: tirar do rastreamento num commit novo e registrar a exposição.
  - Reescrever o histórico só com autorização explícita.

### A9. Revisão humana e checklist do episódio **[v2]**
- [ ] A revisão humana é **obrigatória**. Testes automáticos não a substituem, e storyboard aprovado não prova que o vídeo renderizado está certo.
- [ ] O checklist da camada 5 é **do episódio**: declarado em `storyboard.revisao_usuario` e escrito para aquele episódio (os planos, as afirmações científicas, os ambientes, os sons dele).
  - Nada de lista padrão herdada. Até a v9 do EP04, uma lista vazia caía nos itens da PoC (voz Kokoro, porca, vista explodida).
  - O `validar.py` reprova (camada 2) quando o checklist está ausente ou vazio.
- [ ] Toda entrega para revisão traz:
  - comparação visual das correções (antes × depois);
  - amostras em 1080×1920 dos planos alterados;
  - resultado completo das camadas 1–4;
  - lista de pendências.
- [ ] Render definitivo só depois da aprovação visual da prévia.

### A10. Direção de arte **[v2]**
- [ ] **Estilizada, limpa e consistente.** Nem textura suja ou áspera, nem ultrarrealismo.
- [ ] **Texturas controladas.**
  - Proibido: mapas de ruído, manchas, poros, escovado em listras, relevo por mapa de normais. No celular isso vira sujeira ou textura esticada.
  - Textura só onde conta o material e dá escala (painéis, ladrilhos, tábuas): divisões grandes, variação de tom pequena, repetição sem emenda.
- [ ] **Materiais acetinados** (rugosidade média). Metal espelhado escurece sem ambiente rico.
- [ ] **Paleta única por episódio.** Cores com **papel científico** (ex.: o âmbar do contrapeso) não se repetem em nenhum outro objeto.
- [ ] Iluminação agradável e coerente entre planos do mesmo lugar; clareza didática acima de efeito.
- [ ] A camada de estilo é aplicada por cima dos materiais base, só na produção. Peças aprovadas antes continuam bit a bit iguais.
- [ ] **Personagens simples, reconhecíveis e coerentes entre planos:**
  - cabeça levemente maior;
  - rosto simples (olhos com brilho, sobrancelhas, sorriso);
  - cores lisas e vivas;
  - membros com ≥ 18 segmentos radiais;
  - junta esférica onde dois membros de raios diferentes se encontram;
  - barra de roupa com vivo e folga sobre a calça.

  Caminhada natural:
  - pés plantados (sem deslizar);
  - balanço do pé proporcional ao passo;
  - pelve sem pulos entre quadros.
- [ ] **Mudou a arte, refaz a validação visual inteira.** Superfícies limpas revelam movimento que a textura suja escondia.

### A11. Legibilidade no celular **[v2]**
- [ ] Rótulos e valores maiores que o mínimo da área segura, com fundo escuro semitransparente (≈ 50 %) e linha-guia mais grossa.
- [ ] Rótulo nunca sai da área segura: o texto desliza para dentro e a linha-guia continua apontando para o objeto.
- [ ] **A prévia tem de prever o definitivo.**
  - Decisões de layout (lado do rótulo) são tomadas na escala do definitivo, nunca em pixels arredondados do perfil de prévia.
  - As conferências de texto rodam nos **dois** perfis (`rotulos_perfis.py`, camada 2): mesmo lado e posição; área segura e sobreposições no definitivo.
- [ ] Rótulo de massa ou de comparação é `fixo`: nunca troca de lado; sem espaço, desliza para dentro.
- [ ] Amostras em 1080×1920 dos planos com texto são vistas pelo revisor antes do definitivo.

---

## Parte B — Preferências criativas (confirmar com o usuário a cada episódio)

- Visual rico e cinematográfico, sem efeitos exagerados; mecanismo visível em vez de rótulos ou fórmulas decorativas.
  - **[v2]** No EP04, o usuário definiu a direção **estilizada**: texturas simples e limpas, materiais acetinados, personagens simples e reconhecíveis, ambientes contextualizados, paleta consistente, luz agradável, clareza didática. Os requisitos gerais disso estão em A10.
- Estrutura narrativa: contradição → investigação → mecanismo → experimento → aplicação → consequência → conclusão que retoma a abertura.
- Uma mudança visual relevante a cada 2–4 s (ação física, não câmera girando em objeto parado).
- Som natural, poucos acentos. **Detesta:**
  - whoosh em corte ou em movimento de câmera comum;
  - impacto cinematográfico;
  - ruído de fundo constante;
  - excesso de água;
  - graves sintéticos;
  - "cara de videogame".
- Passos e objetos discretos, coerentes com a distância da câmera.
- Música presente sem custar inteligibilidade: no Ep. 02, a mixagem B, sem EQ dinâmica.
- **Avisos de dramatização na tela:** no Ep. 01, sim ("Câmera lenta", "Meses depois"…). No Ep. 02, o usuário pediu SEM ("Visão térmica", "Corte ilustrativo", "Tempo acelerado", "Fluxo desacelerado", "Câmera lenta"), mantendo "Canal ampliado (esquema)" e o aviso da lupa. **Perguntar no início do Ep. 03.**
- Fusões curtas como linguagem padrão; corte seco nas revelações ancoradas na palavra.
- Personagem original, fora da linguagem de cores didática, presente só onde age.
- Encerramento na conclusão científica, sem mascote nem vinheta.
  - **[v2]** Nenhuma vinheta depois da narração.

---

## Parte C — Checklist por etapa (ordem de execução)

1. **Pauta:** fenômeno com potencial visual e contradição central; pesquisa (princípios, limites, erros comuns).
2. **Roteiro:** cada frase com evidência visual; final retoma a abertura. **Licença da voz definida.**
3. **Voz aprovada:** Whisper local para identidade, mais ataque acústico para tempo (`palavras.json`); retranscrever trechos com palavras de duração zero.
   - **[v2]** A narração aprovada não muda depois: sem nova geração, sem mudança de velocidade, sem troca de voz, sem cortes, salvo autorização.
4. **Decupagem como dados** (`planos.py`): tempos ancorados em palavras; transição por plano decidida (fusão ou corte seco); avisos decididos com o usuário.
   - **[v2]** Na infra_v2: `gerar_storyboard.py` → `storyboard.py`. Declarar no storyboard:
     - o bloco `fisica` de cada plano científico (A1);
     - o checklist `revisao_usuario` do episódio (A9).
5. **Modelos:**
   - testes numéricos da física;
   - `varrer_faces_coplanares.py` em toda cena com corte;
   - juntas de mecanismos;
   - transparentes sobrepostos.
   - **[v2]** Controles negativos de cada regra científica (A1).
6. **Folha de contato** e câmeras contra paredes → **animatic** → prévia 540 completa, com os mesmos fps e movimentos.
   - **[v2]** Direção de arte (A10) e cenários (A2) conferidos já na folha de contato.
7. **Montagem desde a 1ª versão:**
   - `verificar_g0_meio_quadro.py`;
   - `detectar_quadros_repetidos.py`;
   - continuidade nos cortes;
   - hashes de quadros compostos a cada edição.
   - **[v2]** Sobreposições de texto (A4) nos dois perfis (A11).
8. **Som desde a 1ª versão:**
   - camadas justificadas;
   - perspectiva;
   - sincronia no som isolado;
   - metas no AAC;
   - simulação de celular.
   - **[v2]** Efeitos derivados da animação (`sincronia.py --conferir`); inteligibilidade por palavra (A5).
9. **Revisões A/B** com instantes precisos; correções atrás de opções desligadas; prova de "o resto não mudou".
   - **[v2]** `validar.py` camadas 1–3 aprovadas antes de entregar; entrega com o pacote de A9; revisão humana (camada 5).
10. **Testes curtos em 1080** nos pontos críticos; detector absoluto de cintilação no episódio todo; listras na junção dos planos em corte.
    - **[v2]** Amostras 1080×1920 dos planos com texto e dos planos alterados.
11. **Render definitivo** com checkpoints → montagem definitivo + master em paralelo → validação vídeo × versão anterior (quadros esperados), continuidade, quadros repetidos, áudio no AAC.
    - **[v2]** Só com a aprovação visual da prévia. Número de processos conforme A3 (configuração provada; 1 processo como segurança).
12. **Congelamento** `VERSAO_1.0.0/`: manifesto, cenas, manifestos de render, prova de recuperação pelo remoto; relatório de encerramento; pendências de licença.
13. **Publicação** só com pedido explícito, depois de resolver as pendências de licença.
