# 9. Prévia v9 do EP04 — relatório

**Situação:** prévia v9 pronta para a sua avaliação.
- **Render definitivo NÃO iniciado:** depende da aprovação desta prévia.
- Nada foi publicado e não houve merge. Push só no ramo `ccr-131e05e2-fr7w0e`.
- Narração intacta: não foi regerada, cortada nem acelerada. Estrutura, ritmo e duração preservados (118,13 s, 3544 quadros, medidos no MP4 final).

## Entregas

| Item | Onde |
|---|---|
| Prévia v9 com legendas (540×960, 30 fps, 3544 quadros) | `producao/saida/episodio_04_elevador_producao_previa_com_legendas.mp4` |
| Master v9 sem legendas | `producao/saida/episodio_04_elevador_producao_previa_master_sem_legendas.mp4` |
| Antes/depois da regeneração (v8 × v9, 88,1–97,0 s, lado a lado, com áudio) | `producao/saida/comparacao_regeneracao_v8_v9.mp4` |
| Folha antes/depois da regeneração (6 instantes) | `docs/folhas_previa/regeneracao_v8_v9.jpg` |
| Folha antes/depois da arte (12 quadros v8 × v9) | `docs/folhas_previa/antes_depois_arte_v9.jpg` |
| Folhas de contato v9 (3 quadros por plano) | `docs/folhas_previa/folha_01.jpg` … `folha_06.jpg` |
| Amostras 1080×1920 (perfil final, mesmos 24 quadros da v8) | `docs/folhas_previa/amostras_1080_v9.jpg` (folha) e `producao/saida/amostras_1080/v9/` (PNG, fora do git) |
| Validação completa | `producao/saida/validacao_previa.json` |
| Validação científica (com render) | `producao/saida/validacao_ciencia.json` |
| Adendo ao Manual (proposta, **não aplicado**) | `infra_v2/docs/10_adendo_manual_v9.md` |

Os MP4 **não** vão para o git (repositório público; licença comercial da narração ainda não confirmada). A prévia v8 está guardada em `producao/saida/versoes/v8/` para comparação.

## Resumo

| Pedido | Situação na v9 |
|---|---|
| **A. Direção de arte** (materiais, texturas, personagens) | Feito. Camada de estilo única só na produção: materiais limpos, sem textura suja ou esticada; personagens redesenhados. Folha antes/depois com 12 quadros. |
| **B. Ciência da regeneração (01:29–01:32)** | Corrigido. 1.000 + 800 = 1.800 kg × 1.400 kg, diferença 400 kg → 3.924 N, cabine cheia descendo, contrapeso subindo, motor como gerador, energia pelo inversor até o prédio. Massas, carga, setas, avisos e energia coerentes do S31 ao S35. |
| **C. Testes científicos** | Feito e permanente: física do acionamento (19 testes), dinâmica quadro a quadro, 13 controles negativos (inclui o S33 congelado da v8) e checagem na tela **nos dois perfis**. **197 de 197** verificações passaram, e os 13 controles negativos reprovam como devem. |
| **D. Legibilidade** | Rótulos e valores maiores, fundo escuro semitransparente, contenção na área segura, verificador prévia × 1080. Novas regras: rótulo × aviso com folga ≥ 1 % e texto nunca por cima do próprio ponto. |
| **E. Cenários e luz** | Halls, apartamentos, escritórios e entorno urbano com a mesma paleta limpa; semáforos com lâmpadas. |
| **F. Pendências anteriores** | Verificadas uma a uma nesta versão (tabela abaixo). **Restam 3 quadros rápidos.** |
| **G. Preservação** | Narração, estrutura, ritmo, duração (118,13 s), mecanismos, CTA e identidade do canal mantidos. |

## O que mudou desde a v8

### A. Direção de arte
- **Camada de estilo** (`modelos/v2/estilo.js` + `texturas_estilo.js`), aplicada por cima dos materiais base **só na produção**. A PoC V2 aprovada continua bit a bit igual (7/7).
  - Sem mapas de ruído, manchas, poros, escovado em listras ou relevo: no celular isso virava sujeira e textura esticada.
  - Textura só onde conta o material e dá escala: concreto em painéis grandes de fôrma, ladrilhos, tábuas, revestimento em placas. Variação de tom de 1,5 a 4 %.
  - Metais acetinados claros (portas, cabine, trilhos); máquina no azul do canal; amarelo de segurança; âmbar reservado ao contrapeso (cor de papel científico, não usada em mais nada).
- **Revisados:** cabine (interior em painéis claros, chapa externa lisa), portas, corredores e halls, paredes, pisos, fachada, casa de máquinas, polia, contrapeso, motor, painéis, caixas, carrinho e paleteira.
- **Personagens** (`pessoas.js`):
  - cabeça um pouco maior, olhos com brilho, sobrancelhas, sorriso e bochechas, cabelo mais cheio;
  - membros com 18–20 segmentos e pontas arredondadas centradas nas juntas (cotovelo e joelho sem degrau);
  - barra da camisa fechada com vivo e folga sobre a calça (antes: borda aberta serrilhada no S36);
  - marcha sem agachamento: a pelve descia 11–13 cm e subia de uma vez (S42 q3407); agora 5–8 cm, contínua.
- **Folha:** `docs/folhas_previa/antes_depois_arte_v9.jpg` (12 quadros de 12 planos, v8 × v9).

### B. Ciência da regeneração (S31 → S33 → S34 → S35)

**O erro da v8:** no S33 o rótulo "1.400 kg" do contrapeso aparecia sozinho e, pela projeção, sobre a cabine cheia. A tela parecia dizer que a cabine tinha 1.400 kg (equilibrada), e nesse caso não há regeneração em velocidade constante.

**Agora**, com o mesmo enquadramento lateral nos três planos de massas (cabine à esquerda, contrapeso à direita):

| Plano | Carga visível | Massas na tela | Movimento | Estado do acionamento (modelo, v = 1 m/s) |
|---|---|---|---|---|
| S26 | vazia | 1.000 kg × 1.400 kg | cabine sobe, contrapeso desce | gravidade favorece |
| S31 | 1 palete | 1.000 + 400 kg = contrapeso; 1.400 kg × 1.400 kg | equilíbrio | motor só vence o atrito (+400 W): **não regenera** |
| S33 | 2 paletes | 1.000 + 800 kg; **1.800 kg × 1.400 kg**; diferença 400 kg → 3.924 N | **cabine cheia desce, contrapeso sobe** | F = 3.524 N, torque 881 N·m, P = −3.524 W: **gerador** |
| S34 | mesma viagem | "motor como gerador", "inversor" | mesma descida | ≈ 2.995 W devolvidos (η = 0,85) |
| S35 | mesma viagem | "parte da energia volta ao prédio", "quadro geral" | mesma descida | fluxo ciano: motor → inversor → quadro geral |

- O total da cabine fica na tela o plano inteiro, sempre junto do rótulo do contrapeso.
- S34 e S35 **recusam renderizar** se o bloco físico não for de gerador.
- **Folha antes/depois:** `docs/folhas_previa/regeneracao_v8_v9.jpg`; vídeo lado a lado com áudio: `producao/saida/comparacao_regeneracao_v8_v9.mp4`.

### D. Legibilidade
- Rótulos ×1,14, valores ×1,12, avisos ×1,16; fundo `rgba(14,18,34,0,52)`; linha-guia mais grossa.
- O texto nunca sai da área segura: desliza para dentro e a linha continua no objeto.
- **Novo nesta rodada:** a escolha do lado do rótulo mede o texto na escala do definitivo, e os rótulos de massa ficam presos ao seu lado (detalhe na seção seguinte).

### Sons (pendência da v8)
- **Passos, rodas e clique** derivados **da própria animação** (`producao/som/sincronia.py`): 12 efeitos, 58 passos, cada passo no pouso de cada pé.
  - Passos: 613723 (sola de borracha), 415301 (interno), 459964 (concreto).
  - Rodas: 488128 (paleteira), 877389 (carrinho).
  - Botão: 331212.
  - Todos CC0, com autor, URL e SHA-256 em `som/registro_sfx.json`.
  - Recusados com motivo: 138071 e 138060 (saturados), 138088 (fundo alto).
- Nivelados em grupo (perspectiva, teto abaixo da voz, mascaramento), conferidos na camada 2: se a animação mudar e a mixagem não acompanhar, a validação reprova.

## Por que os testes não pegaram os erros

### 1. O erro científico da v8
Os testes conferiam **dados do storyboard** ("cabine > contrapeso" e "sentido de descida" no S33), e esses dados estavam certos. Nada ligava o que a **tela** afirma (rótulos de massa, setas, texto de gerador e energia) à dinâmica da viagem. O rótulo "1.400 kg", sozinho e projetado sobre a cabine, passou porque nenhum teste olhava a imagem.

**O que entrou na infraestrutura permanente:**
- `infra_v2/ciencia/acionamento.py` (física geral, qualquer episódio): massa × sentido × v × a → força, torque, potência mecânica e elétrica, modo (motor, gerador, neutro, parado) e regeneração sustentada × só na frenagem. **19 testes**, entre eles os controles negativos:
  - equilibrado (1.400 × 1.400) a velocidade constante, descendo ou subindo: **não** regenera;
  - equilibrado sem atrito: potência nula;
  - cheia subindo e vazia descendo: motor consome;
  - Δm = 40 kg (392 N) < atrito (400 N): **não** há regeneração sustentada;
  - equilibrado freando: gerador só na frenagem, não sustentado;
  - balanço de energia ∫P dt = ΔEp + atrito·d em quatro viagens.
- `producao/validacao_ciencia.py`:
  - todo plano com massa, seta ou energia na tela declara um bloco `fisica`;
  - dinâmica calculada **em cada quadro** do plano;
  - rótulos × massas × paletes desenhadas, setas × sentido real, texto de energia só onde há regeneração;
  - continuidade S31 → S33 → S34/S35 (mesma viagem, mesma carga).
- **13 controles negativos sobre o storyboard**, que **têm** de reprovar: massas trocadas, seta invertida, total da cabine sumindo antes do contrapeso, viagem equilibrada afirmando regeneração, S35 sem bloco físico, e o **S33 da v8 congelado** em `ciencia/controles/viagens_previa_v8.json`. O controle conta só falhas **novas** em relação à linha de base.

### 2. Um segundo ponto cego, achado nesta rodada (prévia × definitivo)
As amostras 1080×1920 do primeiro render da v9 mostraram o "1.400 kg" do contrapeso **de novo sobre a cabine** no S26, no S31 e no S33, **só no perfil final**.
- **Causa:** a fonte é arredondada em pixels (`Math.round(tamanho × escala)`). No 1080 o texto fica proporcionalmente mais largo que no 540. Na prévia, o rótulo cabia à direita do contrapeso com **2 px** de folga; no final não cabia e o motor o trocava de lado, para cima da cabine.
- **Por que os testes não viram:** toda conferência de texto (validação científica de tela e `validar.py`) rodava **só no perfil de prévia**.
- **Correções:**
  - motor: a escolha do lado mede o texto na escala do definitivo, então a prévia decide igual ao 1080. Só vale com `formato.rotulos`; PoC V2 7/7 idêntica;
  - storyboard: rótulos de massa do S26/S31/S33 e nomes do S22/S23 presos ao seu lado (`fixo`): sem espaço, deslizam para dentro em vez de trocar de lado;
  - S11 (1ª aparição): "contrapeso" aponta para a parte do contrapeso acima do teto da cabine, e o par sai 0,1 s antes.
- **Novo verificador permanente** `infra_v2/ferramentas/rotulos_perfis.py`, também na camada 2 do `validar.py`. Renderiza todos os planos com texto nos dois perfis e confere:
  - mesmo lado e mesma posição;
  - área segura, faixa de legenda e sobreposição no 1080;
  - rótulo × outro objeto no 1080.
- A checagem científica de tela agora roda nos **dois** perfis.
- As caixas da cabine e do contrapeso passaram a registrar a caixa projetada **de cada peça**. A caixa única incluía o vazio entre cabos e tirantes e, em close, ocupava ~70 % da tela. O limite de cobertura (15 %) **não mudou**.
- **Controle:** recriei o estado exato do primeiro render v9 (motor e storyboard antigos) e rodei o verificador novo.
  - O perfil final **reprova**: S26 100 %, S26 84 %, S31 48 %, S31 100 % do texto sobre a cabine.
  - A prévia passa, exatamente como antes.
- **Mais duas regras no mesmo verificador**, após revisar os quadros 1080 um a um:
  - **rótulo × aviso:** folga mínima de 1 % da altura. O "sem contrapeso" do S22/S23 encostava no aviso de cima (0 px) e cobria a polia; o "1.800 kg" do S33 ficava a 5 px do aviso enquanto surgia;
  - **texto sobre o próprio ponto:** quando o texto desliza para dentro da área segura e passa na horizontal por cima do ponto que indica, ele tem de ficar a ≥ 2 % da altura do ponto. O "motor como gerador" do S34 deslizava sobre o próprio ponto e a alavanca vermelha; o "sem contrapeso" do S22/S23 passava a 7 px do seu.
  - Controle: as capturas salvas **antes** das correções reprovam nas duas regras (S22, S23, S33, S34); depois, passam.
- **Correções de storyboard desta etapa:**
  - S22/S23: "sem contrapeso" aponta para o centro da cabine de cima e sobe acima do topo dela (`subir` 2,2);
  - S33: o total da cabine "1.800 kg" entra em 0,45 s (antes 0,4 s), já afastado do aviso;
  - S34: "motor como gerador" fica acima do motor (`subir` 5), longe da alavanca.
- **Resultado atual:** na validação completa desta versão, **261 quadros, 238 rótulos e 565 caixas no 1080: tudo OK** (mesmo lado e posição nos dois perfis; área segura, sobreposição, objetos, avisos e próprio ponto no 1080).

## Resultados dos testes científicos
Executados nesta versão (`producao/saida/validacao_ciencia.json`, com render dos quadros nos dois perfis):

| Grupo | Verificações | Resultado |
|---|---|---|
| Física do acionamento (`acionamento.py`): massa, sentido, velocidade, aceleração, força, torque, potência mecânica e elétrica, modo do motor, regeneração sustentada × só na frenagem, balanço de energia | 19 | 19 OK |
| Controles negativos sobre o storyboard (têm de reprovar; inclui o S33 congelado da v8) | 13 | 13 reprovados, como esperado |
| Viagens S26, S31, S33, S34, S35 (carga, massas, sentido, estado do acionamento, quadro a quadro) e continuidade S31 → S33 → S34/S35 | 49 | 49 OK |
| Setas e guincho medidos nos quadros × força do modelo (S16–S30) e rótulos × setas | 75 | 75 OK |
| Demais planos: bloco físico e dinâmica (S09–S13, S38, S39), rótulos de massa e de paletes, equilíbrio do S30, continuidade das paletes, escala e cores das setas | 33 | 33 OK |
| Tela, prévia e 1080: rótulo de massa não aponta para objeto escondido, texto não cobre o outro objeto (≤ 15 %), contrapeso nunca sozinho | 8 | 8 OK |
| **Total** | **197** | **197 OK** |

Números do S33 conferidos pelo modelo (descida a 1 m/s, η = 0,85):
- 1.000 + 800 = 1.800 kg × 1.400 kg; diferença 400 kg → 3.924 N;
- com atrito de 400 N: F = 3.524 N, torque 881 N·m, potência mecânica −3.524 W, elétrica −2.995 W: **gerador, regeneração sustentada**.

Controle negativo principal: S31 equilibrado (1.400 × 1.400) a velocidade constante dá +400 W (motor), **sem** regeneração; o S26 (cabine vazia subindo) dá gerador, porque o contrapeso mais pesado desce.

## Pendências anteriores, verificadas nesta versão
| Pendência da v8 | Situação na v9 | Como foi conferido |
|---|---|---|
| Quadros rápidos (10) | **3** (S01 q15; S43 q3428 e q3506) | detector de velocidade, sem mudar o limite |
| SFX: passos, paleteira, botão | Feitos: 12 efeitos, 58 passos, todos CC0 | `sincronia.py --conferir` na camada 2 |
| Colisões | 0 interpenetrações; carrinho × mulher com folga ≥ 0,68 m | geometria exportada + caixas |
| Rótulos sobrepostos | 0 de 5.936 caixas fora da área, 0 pares sobrepostos; prévia × 1080 conferido | `validar.py` + `rotulos_perfis.py` |
| Tranco do S07 | 0 quadros rápidos, proximidade mínima 0,55 m | detector + quadros |
| Barra da camisa (S36) | Fechada com vivo e folga; cotovelo sem degrau | quadros 1080 |
| Braço (S41) | Correto | quadros |
| Vaso de planta (S40) | Reposicionado, sem atravessar nada | quadros + geometria |
| Lâmpadas dos semáforos | Acesas no ciclo do trânsito | quadros |
| Rótulos do S23 e do S34 | Corrigidos (ver acima), conferidos no 1080 | `rotulos_perfis.py` + amostras |

## Validação automática (`validar.py`, executada nesta versão)
Executada nesta versão final (depois do último re-render do S22, S23 e S34). **Resultado: 42 de 43 verificações obrigatórias passaram.** Detalhe em `producao/saida/validacao_previa.json`.

| Verificação | v8 | **v9 (atual)** |
|---|---|---|
| Verificações obrigatórias aprovadas | 40 de 41 | **42 de 43** (2 novas: rótulos prévia × definitivo e sincronia dos sons) |
| Duração, quadros, resolução (com e sem legendas) | 118,13 s, 3544 | **118,13 s, 3544, 540×960 @ 30** |
| Velocidade em tela (quadros rápidos; limite 0) | 10 — FALHA | **3 — FALHA** (S01 1, S43 2) |
| Ciência: storyboard × modelo, setas medidas, tela | 77 verificações | **197 de 197**, com tela nos dois perfis |
| Modelo físico e geometria | 50 testes | **50 testes OK** |
| Rótulos prévia × definitivo | — | **OK:** 261 quadros, 238 rótulos, 565 caixas no 1080 |
| Sons sincronizados com a animação | — | **OK:** 12 efeitos, 58 passos |
| Cabine no perfil físico, cabo 1:1, polias sem escorregar | 0,001 mm / 0,0003° | **0,001 mm / 0,0002–0,0003°** |
| Interpenetração / faces coplanares / peças fora do poço | 0 / 0 / 0 | **0 / 0 / 0** |
| Proximidade da câmera (≥ 0,5 m) | 0,55 m (S07) | **0,55 m** (S07) |
| Loudness / pico verdadeiro / perda em mono | −14,2 LUFS / −2,1 dBTP | **−14,2 LUFS / −2,1 dBTP / 3,00 LU** |
| Legendas: palavras cobertas, início na palavra | 356/356 | **356/356, 0,0 ms** |
| Textos na área segura e fora da faixa de legenda | 0 de 5702 caixas | **0 de 5936 caixas**; 0 pares sobrepostos |
| Master = quadros renderizados | PSNR Y mín 41,3 dB | **PSNR Y mín 42,1 dB, índice 5/5** |
| Emendas entre blocos de render | 0 | **0** |
| Voz − resto no celular simulado (Manual: p5 ≥ 10 dB) | p5 13,0 dB | **p5 11,4 dB, mediana 20,3 dB** |

- O p5 voz − resto caiu de 13,0 para 11,4 dB. A mixagem ganhou passos, rodas e clique, mas não medi a contribuição de cada um. Continua acima do mínimo do Manual (10 dB).
- **A falha restante: 3 quadros rápidos.** São pernas e cabeça de pessoas entrando ou saindo pela borda do quadro, perto da lente: S01 q15, S43 q3428 e q3506. O detector e o limite **não** foram alterados.
- Itens INFO (não obrigatórios): a triagem de cintilação, a confirmar na folha; e o checklist da camada 5, herdado de outro episódio e pendente da sua avaliação humana.

## Revisão visual
Revisei as 6 folhas de contato (3 quadros por plano), as 26 amostras 1080 e os 6 instantes da regeneração em 1080.
- **Arte:** a mesma paleta limpa em todos os cenários; sem textura esticada ou suja. Personagens com rosto, mãos e articulações sem degrau.
- **Regeneração:** do S31 ao S35 a carga, os rótulos, as setas e o fluxo de energia contam a mesma viagem.
- **Rótulos no 1080:** S22/S23 com "sem contrapeso" acima da cabine de cima; S34 com "motor como gerador" acima do motor, longe da alavanca; massas do S26/S31/S33 do lado certo.
- **Observação:** no S22/S23, o aviso "força que o motor precisa vencer" passa por cima da borda da polia de cima durante o fade. É geometria da câmera; o texto continua legível.
- Os testes automáticos **não** substituem a sua revisão: assista à prévia no celular.

## Desempenho
- Render completo da prévia (1 processo, padrão do Manual): 32 min 36 s no primeiro; 36 min 14 s no segundo (CPU compartilhada).
- Re-render dos planos alterados: S22, S23 e S34 em 1 min 48 s.
- Montagem: ≈ 1 min 50 s. Validação completa: 20 min 15 s.
- O teste de 4 processos (quadros idênticos, 2,67× mais rápido) **não** foi adotado: aguarda sua decisão.

## Problemas restantes
1. **3 quadros rápidos** (S01 q15; S43 q3428 e q3506): pernas e cabeça perto da lente, na borda do quadro. O detector não foi afrouxado.
2. **S22/S23:** o aviso de cima passa sobre a borda da polia superior (geometria da câmera).
3. **Licença comercial da narração ElevenLabs:** não confirmada. Por isso os MP4 ficam fora do git.
4. **`docs/poc_v2/comparacao_v1_v2_lado_a_lado.mp4`** continua no repositório público, com trecho da narração.
5. **Checklist da camada 5 do `validar.py`** é herdado de outro episódio (Kokoro, porca, vista explodida). É só texto do verificador; o EP04 não é afetado.

## O que precisa da sua revisão
1. **Aprovar ou pedir correções na prévia v9.** O render definitivo só começa com a sua aprovação.
2. **Os 3 quadros rápidos:** aceitar como movimento natural, ou refazer as entradas/saídas mais longe da lente?
3. **Adendo ao Manual** (`infra_v2/docs/10_adendo_manual_v9.md`): aplicar as regras gerais ao Manual?
4. **4 processos no render definitivo** (≈ 40 min em vez de ≈ 1 h 45 min, quadros idênticos)?
5. **Blocos de 60 quadros** (`--bloco 60`): testar?

Lista completa em `docs/05_pendencias_decisoes.md`.
