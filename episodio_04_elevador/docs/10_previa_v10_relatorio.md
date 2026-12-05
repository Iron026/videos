# 10. Prévia v10 do EP04 — revisão final — relatório

**Situação:** versão de revisão final pronta para a sua avaliação visual.
- **Render definitivo NÃO iniciado:** aguarda a sua aprovação visual.
- Nada foi publicado e não houve merge. Push só no ramo `ccr-131e05e2-fr7w0e`.
- **Narração intacta:** não foi regerada, cortada nem acelerada. Duração 118,13 s, 3544 quadros.
- **Correções pontuais, sem reformulação:**
  - a marcha das pessoas;
  - o enquadramento e um rótulo do S22/S23;
  - o nível de 10 efeitos sonoros.

  Arte, ciência, roteiro, cortes e música são os mesmos da v9.

## Entregas

| Item | Onde |
|---|---|
| Prévia v10 com legendas (540×960, 30 fps, 3544 quadros) | `producao/saida/episodio_04_elevador_producao_previa_com_legendas.mp4` |
| Master v10 sem legendas | `producao/saida/episodio_04_elevador_producao_previa_master_sem_legendas.mp4` |
| Comparação v9 × v10, lado a lado, com áudio: S01 (0–2,3 s), S22–S23 (56,4–61,6 s), S42–S43 (111,8–118,1 s) | `producao/saida/comparacao_S01_v9_v10.mp4`, `comparacao_S22_S23_v9_v10.mp4`, `comparacao_S42_S43_v9_v10.mp4` |
| Folha dos quadros corrigidos (S01 q15, S22 q1700/q1760, S23 q1830, S43 q3428/q3506; v9 × v10) | `docs/folhas_previa/correcoes_v10_quadros.jpg` |
| Folhas v9 × v10 dos três trechos (6 instantes cada) | `docs/folhas_previa/S01_v9_v10.jpg`, `S22_S23_v9_v10.jpg`, `S42_S43_v9_v10.jpg` |
| Folha antes/depois da arte (12 instantes, v9 × v10) | `docs/folhas_previa/antes_depois_arte_v10.jpg` |
| Personagens revisados (6 quadros em 1080 + ciclo de passo v9 × v10) | `docs/folhas_previa/personagens_v10.jpg` |
| Amostras 1080×1920 (perfil final): os mesmos 26 quadros da v9 + 9 quadros das correções | `docs/folhas_previa/amostras_1080_v10.jpg`, `amostras_1080_v10_correcoes.jpg`; PNG em `producao/saida/amostras_1080/v10*/` (fora do git) |
| Folhas de contato v10 (3 quadros por plano) | `docs/folhas_previa/folha_01.jpg` … `folha_06.jpg` |
| Validação completa | `producao/saida/validacao_previa.json` |
| Validação científica | `producao/saida/validacao_ciencia.json` |
| Relatório de mixagem | §4 abaixo |
| Benchmarks no perfil final (1 × 4 processos, bloco 30 × 60, quedas e retomadas) | §6 abaixo e `infra_v2/docs/05_benchmarks.md` §5.7 |
| **Manual de Produção 2.0** (1.0 preservada, histórico de alterações) | `infra_v2/docs/manual/` |
| Exposição da narração no repositório | `docs/11_exposicao_narracao.md` |

A v9 está guardada em `producao/saida/versoes/v9/` (MP4, stems e relatórios), fora do git.

## Resumo

| Pedido da v10 | Situação |
|---|---|
| 1. Direção de arte estilizada | **Preservada.** Nenhum material, textura, cenário ou iluminação mudou. Só `pessoas.js` mudou: a marcha, não a aparência. Folha antes/depois com 12 instantes. |
| 2a. 3 quadros rápidos (S01 q15, S43 q3428, q3506) | **Corrigidos no movimento: 0 quadros rápidos.** O detector e o limite não mudaram, e a velocidade das pessoas também não. |
| 2b. Aviso sobre a borda da polia de cima (S22/S23) | **Corrigido pelo enquadramento.** O aviso ocupa a faixa de 8–12,5 % da altura (contada do topo); a polia de cima agora começa abaixo da marca de 16 %. |
| 2c. 43/43 obrigatórias | **44/44.** Eram 43; a 44ª é nova: o checklist humano do episódio (pedido 5). |
| 3. Ciência | **197/197** verificações, com 13 controles negativos sobre o storyboard e 6 controles de acionamento. Massas, cargas, setas, estado do motor, energia, rótulos e narração: iguais aos da v9. |
| 4. Áudio | **Queda atribuída por efeito.** Só os 10 efeitos que cobriam palavras foram ajustados; agora 0 palavras ficam abaixo de 10 dB. A narração e a música têm stems idênticos aos da v9 (SHA-256). |
| 5. Manual | **Manual 2.0 incorporado.** A 1.0 está preservada byte a byte, com histórico item a item. O checklist da camada 5 agora é do episódio. |
| 6. Render em paralelo | Medido no perfil final 1080×1920 (§6). |
| 7. Licenças e preservação | **5 MP4 com narração retirados do rastreamento**, sem reescrever o histórico. Exposição documentada, com opções (§8). |

## 1. Direção de arte (preservada)
- O único arquivo de cena alterado desde a v9 é `modelos/v2/pessoas.js`, que trata da marcha. `estilo.js`, `texturas_estilo.js`, `cenas.js`, `bancada.js`, `entorno.js` e o motor não mudaram (conferido por `git diff`).
- **Folha antes/depois:** `docs/folhas_previa/antes_depois_arte_v10.jpg`, com 12 instantes v9 × v10. Mostra a mesma paleta, os mesmos materiais acetinados, as texturas limpas e a mesma luz.
- **Personagens:** `docs/folhas_previa/personagens_v10.jpg`.
  - Seis quadros em 1080×1920: S01, S42, S43.
  - Um ciclo de passo do S01, v9 × v10.
  - A aparência é a mesma: simples e reconhecível. Só o movimento mudou (§2).

## 2. Correções visuais

### 2.1 Quadros rápidos: corrigidos no movimento, sem desacelerar
**Causa medida.** O corpo não andava rápido demais. O detector disparava por dois motivos:
1. O pé no ar (balanço) era curto: no máximo 0,36 s e 72 % do passo. Perna e pé cruzavam a tela em poucos quadros quando a pessoa passava perto da lente.
2. A pelve dava pulos de 3,2–3,9 cm por quadro, porque a altura era recalculada a cada quadro pelo alcance das pernas. Cabeça e tronco "tremiam" em bloco.

**Correção em `pessoas.js`** (só a produção do EP04; a PoC V2 não usa este módulo):
- O balanço vai até **0,46 s e 78 % do passo**, mais perto da marcha humana real (≈ 40 % do ciclo em balanço). A cadência e a velocidade do corpo **não mudaram**: as pessoas chegam aos mesmos lugares, nos mesmos instantes.
- Uma oscilação lateral pequena da pelve acompanha o pé que está no ar (1,2 cm).
- **Pelve suavizada sem memória**:
  - a altura é o mínimo filtrado de 21 amostras em ±1/6 s;
  - nunca fica acima do alcance das pernas, então os pés continuam plantados;
  - pulo por quadro: de 3,2–3,9 cm para **0,4–1,1 cm**.

**Resultado na validação completa** (detector e limite sem mudança):

| Plano | v9 | **v10** |
|---|---|---|
| S01 | 1 quadro rápido (q15) | **0** (máx 5,5 %, p95 1,5 %) |
| S43 | 2 (q3428, q3506) | **0** (máx 7,7 %, p95 1,5 %) |
| S02, S36, S42 (também têm pessoas) | 0 | **0** |
| Episódio inteiro | 3 — FALHA | **0 — OK** |

**Revisão visual** (`comparacao_S01_v9_v10.mp4`, `comparacao_S42_S43_v9_v10.mp4`, folha `personagens_v10.jpg`):
- o passo fica um pouco mais longo e fluido;
- nas folhas e nos vídeos lado a lado não vi pé deslizando;
- as pessoas não ficaram mais lentas.

Avalie no celular: é o item 3 do checklist.

### 2.2 S22/S23: aviso sobre a borda da polia de cima
- **Causa.** O enquadramento era apertado demais. A viga do pórtico de cima e a polia de cima ficavam sob o aviso do topo ("força que o motor precisa vencer" / "mesma escala de força").
- **Câmera.** O enquadramento ficou cerca de 12 % mais aberto e 0,44 m mais alto, igual nos dois planos:
  - contada do topo, a viga começa abaixo da marca de 14,6 % da altura e a polia de cima, abaixo da de 16 %;
  - o aviso ocupa a faixa de 8–12,5 %;
  - o fim do S22 é igual ao início do S23. Antes, o corte também saltava 0,75 m na altura.
- **Rótulo "com contrapeso".** Com o quadro mais aberto, a ponta da seta de 17.658 N encostava nele no 1080, e ao lado da seta não cabia: no 1080 o texto ocupa cerca de 48 % da largura. Ele foi para o vão entre a polia de baixo e o topo da cabine de baixo, como o "sem contrapeso" no conjunto de cima.
- **Conferido:**
  - `rotulos_perfis.py` em S22/S23 nos dois perfis: OK;
  - amostras 1080: `amostras_1080_v10_correcoes.jpg`;
  - folha `correcoes_v10_quadros.jpg`.
- Os valores (1.800 kg, 400 kg, 17.658 N, 3.924 N), as setas e os avisos não mudaram.

## 3. Ciência (aprovada na v9; mantida)
`producao/saida/validacao_ciencia.json`, executado nesta versão:

| Grupo | Resultado |
|---|---|
| Física do acionamento (19, com 6 controles negativos: equilibrado não regenera, cheia subindo consome…) | 19 OK |
| Controles negativos sobre o storyboard (têm de reprovar; inclui o S33 congelado da v8) | **13 reprovados, como esperado** |
| Viagens S26/S31/S33/S34/S35 e continuidade | 49 OK |
| Setas e guincho medidos nos quadros × força do modelo (S16–S30), rótulos × setas | 75 OK |
| Demais planos (bloco físico, rótulos de massa, equilíbrio, escalas) | 33 OK |
| Tela nos dois perfis (rótulo × objeto escondido, ≤ 15 % de cobertura, contrapeso nunca sozinho) | 8 OK |
| **Total** | **197 / 197** |

O S22/S23 mudou só de câmera e de lado de rótulo. As setas e os rótulos desses planos continuam conferidos nos quadros pelo grupo "setas medidas nos quadros". Os modelos físicos (50 testes) e a geometria do poço continuam OK.

## 4. Relatório de mixagem — a queda de 13,0 para 11,4 dB

### Atribuição (medida, não estimada)
Ferramenta de atribuição: reproduz o laço de efeitos do `montar.py` (mesmo nivelamento por perspectiva, teto e mascaramento), guardando cada efeito separado. Na v9, ela reproduziu o stem de efeitos gravado com erro máximo de −33 dB relativo ao pico; na v10, com −57 dB. Métrica igual à da camada 4: banda de 350 Hz a 7 kHz, janelas de 400 ms com fala, p5.

| Mixagem v9 | p5 voz − resto |
|---|---|
| Tudo | **11,36 dB** |
| Sem os efeitos acrescentados na v9 (passos, rodas, botão: 12 efeitos) | **13,00 dB**, exatamente o valor da v8 |
| Só a música, sem nenhum efeito | 17,90 dB |
| Sem os passos (deixa um grupo de fora) | 12,25 dB (+0,89) |
| Sem as rodas | 11,40 dB (+0,04) |
| Sem o botão | 11,36 dB (+0,00) |

**Conclusão:** toda a queda vem dos efeitos acrescentados na v9, sobretudo dos passos.

**A métrica por janelas sozinha engana**, porque mistura palavras com pausas. Por isso medi também **palavra a palavra**: voz − resto na duração inteira de cada palavra. Essa medida agora está na camada 4 do `validar.py`.

Na v9, 9 de 355 palavras ficavam abaixo de 10 dB:

| Instante | Palavra | v9 | Quem mascarava |
|---|---|---|---|
| 3,70 s | «prédio» | 9,2 dB | porta fechando (S02) 37 %, ambiente do hall 31 % |
| 22,98 s | «desses» | 9,9 dB | casa de máquinas 77 % |
| 64,01 s | «cabine» | 6,7 dB | porta abrindo (S24) 97 % |
| 80,91 s | «as» | 6,4 dB | motor da bancada 95 % |
| 110,33 s | «de» ("Gostou **de** descobrir") | 5,9 dB | sinal de chegada + porta 66 % |
| 112,39 s | «vídeo» | 9,2 dB | passos do homem (S43) 60 % |
| 113,03 s | «o» | 5,6 dB | passos da mulher (S43) 81 % |
| 115,19 s | «escondidos» | 9,8 dB | rodas do carrinho (S42) 30 % |
| 117,71 s | «dias» | 8,4 dB | passos da mulher 56 %, do homem 22 % |

Cinco dessas palavras eram mascaradas por efeitos **antigos** (portas, casa de máquinas, motor, sinal). A métrica por janelas não mostrava isso.

### O que foi ajustado (só os efeitos responsáveis)
Cada efeito ganhou uma margem de mascaramento própria (`margem_mascara_db`; o padrão é 12 dB). A margem é a menor que tira as palavras dele de baixo de 10 dB. Nenhum outro efeito mudou de regra, a música não mudou e **a narração não foi tocada**.

| Efeito | Margem | Nível final v9 → v10 |
|---|---|---|
| sinal de chegada + porta (S41) | 19,0 dB | −37,2 → −44,2 LUFS (−7,0) |
| passos da mulher (S43) | 17,5 dB | −39,7 → −44,9 (−5,2) |
| passos do homem (S43) | 16,0 dB | −37,7 → −43,4 (−5,7) |
| motor da bancada | 16,0 dB | −41,2 → −45,2 (−4,0) |
| porta abrindo (S24) | 15,5 dB | −38,3 → −41,8 (−3,5) |
| rodas do carrinho (S42) | 15,5 dB | −46,4 → −49,9 (−3,5) |
| ambiente do hall, fim | 15,5 dB | −43,4 → −45,4 (−2,1) |
| porta fechando (S02) | 15,0 dB | −37,7 → −39,7 (−2,0) |
| casa de máquinas | 13,5 dB | −39,8 → −40,1 (−0,3) |
| ambiente do hall | 13,5 dB | −43,9 → −45,4 (−1,5) |

**Dois efeitos subiram sem que eu mexesse neles:** os passos do S01 (homem +4,4 dB, mulher +1,5 dB). Com a marcha nova, os pousos caem em outros instantes, menos sobre palavras. A regra padrão (12 dB) então corta menos. Nenhuma palavra do S01 fica abaixo de 10 dB.

### Resultado (mixagem v10: inteligibilidade nos stems da montagem final; loudness e pico no AAC)

| Medida | v8 | v9 | **v10** |
|---|---|---|---|
| Palavras com voz − resto < 10 dB | — | 9 de 355 | **0 de 355** |
| Por palavra: mínimo / p5 / mediana | — | 5,6 / 12,0 / 20,7 dB | **10,0 / 12,2 / 20,9 dB** |
| Por janelas: p5 / mediana (Manual: p5 ≥ 10) | 13,0 / — | 11,4 / 20,3 dB | **11,8 / 20,7 dB** |
| Loudness / pico verdadeiro | −14,2 LUFS / −2,1 dBTP | −14,2 / −2,1 | **−14,2 LUFS / −2,1 dBTP** |

**Por que o p5 por janelas não voltou a 13,0 dB.** As janelas que ainda ficam abaixo de 10 dB caem em **pausas entre frases**: «elétrico.», «quilos.», «lados.», «gravidade. É». Nessas pausas o resto é principalmente a **música** (aprovada, sem mudança desde a v8) ou um efeito de poço. Nenhuma palavra fica abaixo de 10 dB. Voltar a 13,0 exigiria baixar efeitos que não mascaram fala ou mexer na música. Seria a redução indiscriminada que você pediu para evitar. Por isso, não fiz.

## 5. Validação obrigatória completa (`validar.py`, executada nesta versão)
**Resultado: 44 de 44 verificações obrigatórias aprovadas.** Duração da execução: 24 min 38 s. Detalhes em `producao/saida/validacao_previa.json`.

| Verificação | v9 | **v10** |
|---|---|---|
| Obrigatórias aprovadas | 42 de 43 | **44 de 44** (1 nova: checklist humano do episódio) |
| Velocidade em tela (limite 0) | 3 — FALHA | **0 — OK** |
| Ciência (storyboard × modelo, setas medidas, tela) | 197/197 | **197/197** |
| Modelo físico e geometria | 50 OK | **50 OK** |
| Rótulos prévia × definitivo | OK | **OK**: 261 quadros, 238 rótulos, 565 caixas no 1080 |
| Sons sincronizados com a animação | 12 efeitos, 58 passos | **12 efeitos, 55 passos**; a marcha nova dá menos passos no mesmo trajeto |
| Textos na área segura e fora da legenda / pares sobrepostos | 0 de 5.936 / 0 | **0 de 5.936 / 0** |
| Duração, quadros, resolução | 118,13 s, 3544, 540×960 @ 30 | **igual** |
| Loudness / pico verdadeiro / perda em mono (AAC) | −14,2 LUFS / −2,1 dBTP / 3,00 LU | **−14,2 / −2,1 / 3,00** |
| Sincronia voz MP4 × stem; legendas na palavra | 0,00 ms; 356/356 | **0,00 ms; 356/356** |
| Master = quadros renderizados | PSNR Y mín 42,1 dB | **42,1 dB, índice 5/5** |
| Cabine no perfil físico, cabos, polias | 0,001 mm / 0,0003° | **0,001 mm / 0,0003°** |
| Interpenetração / coplanares / proximidade da câmera | 0 / 0 / 0,55 m | **0 / 0 / 0,55 m** |
| Emendas entre blocos de render | 0 | **0** |
| Voz − resto por janelas, p5 (INFO; Manual ≥ 10) | 11,4 dB | **11,8 dB** |
| Voz − resto por palavra (INFO, nova) | — | **mín 10,0 dB; 0 de 355 palavras < 10 dB** |

**Itens INFO** (não obrigatórios):
- a triagem de cintilação, a confirmar nas folhas (revisei as 6, sem cintilação visível);
- a cor de fundo sem amostras declaradas.

**Camada 5:** agora são os **10 itens do EP04** declarados no storyboard, todos pendentes da sua avaliação humana:
1. Narração intacta: legendas, cortes e ações batem com a fala em todo o episódio?
2. Direção de arte: texturas limpas, acetinado, paleta coerente, iluminação agradável?
3. Personagens simples e reconhecíveis; caminhada natural, pés sem deslizar, sem pulos de quadril (S01, S02, S36, S42, S43)?
4. Ambientes contextualizados: rua e fachada, halls, cabine, casa de máquinas?
5. S22/S23: a comparação "sem contrapeso" × "com contrapeso" é entendida no celular?
6. S26, S31, S33–S35: massas, setas, estado do motor e energia batem com a narração?
7. Rótulos, valores e avisos legíveis no celular (1080×1920)?
8. Passos, rodas, botão e portas no instante da ação, discretos, sem mascarar palavras?
9. Música presente sem custar inteligibilidade; nenhum som que o canal detesta?
10. Ritmo dos cortes e fusões; encerramento sem vinheta após a narração?

**Regressão.** PoC V2: 7 de 7 quadros idênticos bit a bit (SHA-256) depois das mudanças em `validar.py`.

## 6. Render em paralelo e bloco 60 — benchmark no perfil final (1080×1920)
Detalhes e método em `infra_v2/docs/05_benchmarks.md` §5.7.
- **Amostra:** 357 quadros reais do EP04 (S01, S22, S34 e S43), no perfil final e com a ferramenta real. Não é o render definitivo.
- **Interrupção simulada:** `SIGKILL` no grupo inteiro de processos, seguido de retomada.
- Cada configuração rodou uma vez.

| Execução | Parede | Pico de memória | Quadros × 1 processo |
|---|---|---|---|
| 1 processo, bloco 30 (referência) | 598 s | 1,19 GiB | — |
| **4 processos, bloco 30** | **201 s (2,97× mais rápido)** | **4,05 GiB** de 15,7 | **357/357 idênticos (SHA-256)** |
| 4 processos, queda aos 50 s + retomada | 206 s (+5 s) | 4,05 GiB | 357/357 |
| 1 processo, **bloco 60** (sozinho) | 549 s (−8 %) | 1,17 GiB | 357/357 |
| 1 processo, bloco 30, queda + retomada | 602 s (+4 s) | 1,17 GiB | 357/357 |
| 1 processo, bloco 60, queda + retomada | 581 s (+31 s em relação ao bloco 60) | 1,17 GiB | 357/357 |

**Resultados comuns às 6 execuções:**
- manifestos íntegros, com 0 inconsistências;
- emendas conferidas;
- os restos de captura interrompida foram removidos;
- um quadro gravado sem registro no manifesto foi para `_descartados/` (não foi apagado) e renderizado de novo, com o mesmo SHA-256.

As amostras 1080 desta entrega são idênticas bit a bit aos quadros do render no perfil final.

**Recomendação para o definitivo (depende da sua aprovação visual)**
- **4 processos, bloco 30:** estimativa de ≈ 33 min, contra ≈ 1 h 39 min com 1 processo. A estimativa vem do subconjunto medido.
- **1 processo** fica como modo de segurança, com resultado bit a bit igual.
- **`--bloco 60` não adotado.** Ganha 8 % só com 1 processo e não foi testado junto com 4 processos. Combinar as duas coisas exigiria um teste próprio, e você pediu para não combinar otimizações não validadas.

## 7. Manual de Produção 2.0
- **Vigente:** `infra_v2/docs/manual/MANUAL_DE_PRODUCAO.md`.
- **Versão anterior, byte a byte:** `infra_v2/docs/manual/historico/MANUAL_DE_PRODUCAO_v1.0_ep02.md`, do commit `e7bd3d9`, SHA-256 `1277cd0a…121912`.
- **Todas as alterações, item a item:** `infra_v2/docs/manual/HISTORICO_ALTERACOES.md`.
- **Nenhum requisito da 1.0 foi removido ou afrouxado.** Conferido por script: as 127 linhas não vazias da 1.0 estão na 2.0; as duas diferenças são editoriais.
- **Incorporado de forma permanente:**

| Requisito | Seção |
|---|---|
| Ciência ligando modelo, animação, narração e tela | A1 |
| Controles negativos | A1 |
| Rótulos validados na prévia e no definitivo | A11 |
| Efeitos sincronizados a eventos reais da animação | A5 |
| Sobreposição entre textos, legendas e componentes | A4 |
| Direção de arte consistente; texturas estilizadas e controladas; personagens simples e coerentes | A10 |
| Cenários interiores e exteriores contextualizados | A2 |
| Revisão humana obrigatória | A9 |
| Inteligibilidade palavra a palavra, com ajuste só dos efeitos responsáveis | A5 |
| Velocidade em tela corrigida no movimento, sem desacelerar além do natural | A2 |
| Narração fora do repositório público até a licença ser confirmada | A8 |
| Paralelismo só na configuração provada | A3 |

- **Checklist da camada 5 específico de cada episódio** (A9):
  - o `validar.py` não tem mais lista herdada;
  - checklist ausente ou vazio reprova na camada 2;
  - o EP04 declara os seus 10 itens em `gerar_storyboard.py`.
- **A ciência específica do elevador continua nos documentos do EP04:**
  - `docs/02_ciencia.md`;
  - adendo v9, parte 2;
  - este relatório.

  Massas, regeneração, rótulos por plano e gravações não entraram no Manual.
- **Limitação.** O `MANUAL_DE_PRODUCAO.md` original está no ramo do Ep. 02 (`ccr-3e676310-v0rijq`), onde não tenho permissão de push, e por isso não foi tocado. A 2.0 vive na `infra_v2` deste ramo. Levá-la para a raiz ou para o ramo principal depende de merge, que só você autoriza.

## 8. Licenças e preservação — exposição da narração
Detalhes em `docs/11_exposicao_narracao.md`.
- **Repositório público** (conferido pela API do GitHub). Os arquivos com a narração do EP04 estão **só** no ramo `ccr-131e05e2-fr7w0e`, não no ramo padrão.
- **Feito, sem reescrever histórico:**
  - os 5 MP4 com narração (PoC V1, PoC V2 e o comparativo V1 × V2) saíram do rastreamento num commit novo;
  - as cópias locais ficaram, com o SHA-256 registrado;
  - o `.gitignore` impede que voltem;
  - os MP4 das prévias v8, v9 e v10 nunca entraram no git.
- **Limite:** os 5 MP4 continuam acessíveis no **histórico** do ramo (commits `0df9c38`, `7d52bf5`, `17c3678`).
- **Também continuam rastreados:** o MP3 original da narração e dois `stem_voz.flac` das PoCs. São a narração em si, e tirar o MP3 quebra a reconstrução do episódio pelo git. A decisão é sua.
- **Opções que dependem da sua autorização:**
  - A: tornar o repositório privado;
  - B: reescrever o histórico do ramo;
  - C: excluir e recriar o ramo;
  - D: manter.

  Recomendo A, se o repositório não precisar ser público.
- **Episódios anteriores:** o EP01 também tem narração rastreada no ramo padrão. Só registrei; não alterei.

## 9. Pendências
1. **Sua revisão visual da prévia v10:** os 10 itens da camada 5 (§5). O render definitivo só começa depois dela.
2. **Licença comercial da narração ElevenLabs:** precisa ser confirmada antes de publicar.
3. **Exposição no histórico do git** (§8): escolher A, B, C ou D, e decidir sobre o MP3 e os stems de voz.
4. **Manual 2.0 fora deste ramo** (§7): depende de merge autorizado.
5. **Limitações conhecidas, sem ação proposta:**
   - O p5 por janelas (11,8 dB) não voltou ao 13,0 da v8. As janelas abaixo de 10 dB caem em pausas, sob a música aprovada. Nenhuma palavra fica abaixo de 10 dB.
   - A recuperação com bloco 60 custou mais numa única medida (+31 s contra +4 s), e não repeti para separar da variação natural. O bloco 60 não foi adotado.
   - A triagem de cintilação continua INFO. Nas 6 folhas de contato não vi cintilação.

## 10. O que precisa da sua decisão
1. **Aprovar (ou pedir correções na) prévia v10.** Itens a observar no celular:
   - a caminhada no S01, S36 e S43;
   - o S22/S23 com o novo enquadramento;
   - os finais de frase em 110–118 s, com o sinal, a porta e os passos mais baixos.
2. **Configuração do definitivo:** 4 processos com bloco 30 (recomendado) ou 1 processo.
3. **Exposição da narração no histórico:** opção A, B, C ou D.
