# 6. Prova de conceito V2 — mecanismo do elevador

**Situação:** prévia pronta para a sua avaliação. **Render definitivo NÃO iniciado** (aguarda aprovação desta PoC).
Trecho: o mesmo da V1 (narração 21,45–36,00 s, 14,57 s, 437 quadros, 5 planos). A narração está intacta: nada foi regerado, cortado ou acelerado.

## Entregas

| Item | Arquivo |
|---|---|
| Vídeo V2 com legendas (prévia 540×960) | `poc_v2/saida/episodio_04_elevador_poc_v2_previa_com_legendas.mp4` |
| Master V2 sem legendas | `poc_v2/saida/episodio_04_elevador_poc_v2_previa_master_sem_legendas.mp4` |
| Folha de quadros (3 por plano) | `docs/poc_v2/folha_quadros_v2.jpg` |
| Comparação V1 × V2 (mesmo instante de cada plano) | `docs/poc_v2/comparacao_v1_v2.jpg` |
| Comparação V1 × V2 em vídeo, lado a lado (áudio da V2) | `docs/poc_v2/comparacao_v1_v2_lado_a_lado.mp4` |
| Detalhes ampliados: motor, polia e cabos, cabine, contrapeso (perfil final, 1:1) | `docs/poc_v2/detalhes_ampliados_1080.jpg` |
| Quadros críticos em 1080×1920 (perfil final) | `docs/poc_v2/quadros_1080x1920/` (q33 P1, q182 revelação, q212 rótulos, q231 cruzamento, q290 descida, q420 prédio) |
| Validação completa | `poc_v2/saida/validacao_previa.json` |

## O que mudou em relação à V1

**Modelagem** (`modelos/elevador_v2.js` + `modelos/v2/`, a V1 não foi tocada)
- Máquina de tração: motor com carcaça aletada e parafusos, freio com molas e alavanca de liberação, eixo motriz apoiado em mancal, polia com canais e cabos assentados nos canais, base em perfis com travessas e calços.
- Casa de máquinas: piso com faixas de segurança, rebordos nas passagens dos cabos, luminária e quadro.
- Cabos: textura trançada, com **borrão de movimento só nos cabos** (níveis por velocidade, como um obturador de 180°). Isso eliminou o serrilhado dos cabos correndo no P1.
- Cabine: interior com revestimento, iluminação de teto, corrimão, operador de portas e guarda-corpo no teto. Corrediças, freio de segurança e tirantes no lado que fica visível.
- Contrapeso: estrutura com montantes e travessas, pilha de pesos, tirantes passantes com porcas e arruelas, faixa zebrada de segurança. Fica cinza até a palavra "contrapeso" e então é **revelado em âmbar**, com luz e rótulo.
- Edifício: lajes, halls com portas numeradas, pilares, divisórias e apartamentos mobiliados (quarto, sala, escritório), com iluminação por andar. O corte continua legível.

**Clareza didática**
- Cor fixa por papel: cabine em branco/neutro, contrapeso em âmbar, com setas da mesma cor (P3–P5).
- Rótulos discretos com traço-guia, em janelas de tempo para não se sobreporem; saem da faixa de legenda e respeitam a área segura.
- Convenção de corte: nos planos em corte, as peças do lado +x da cabine (montante, sapatas, freio, tirantes) são retiradas para o interior ficar visível.

**Câmeras**
- P2 (a descida que estroboscopava na V1): plano mais aberto e mais lento, com curva suave (pico 1,5× a média, contra 3× do cubic do motor). Na V1, 80 quadros acusavam blocos rápidos com o detector antigo (16 com o atual); na V2, zero. Máximo de 2,2 % da largura por quadro, contra 10,2 % na V1.
- P4: câmera 12 % mais longe, para a descida da cabine ficar confortável.

**Áudio**: voz intacta e prioritária. A música (CC0) foi baixada para ficar sob a voz. Os efeitos são gravações reais CC0 do Freesound, com autor, URL e SHA-256 em `som/registro_sfx.json`; nada foi sintetizado nem pago.

**Legendas**: pt-BR, blocos curtos (máx. 27 caracteres, nenhum bloco de 1 palavra), sincronizadas palavra a palavra, com destaque moderado (âmbar em "contrapeso").

## Testes — `validar.py` → **PASSOU 39/39** (executado nesta versão)

Camadas 1–4 automáticas; camada 5 é avaliação humana (pendente, abaixo). Números principais:

| Verificação | Resultado |
|---|---|
| Resolução/fps/quadros/duração (final e master) | 540×960 @ 30, 437 quadros, áudio termina no último quadro |
| Loudness / pico verdadeiro | −14,2 LUFS / −2,1 dBTP |
| Sincronia voz × stem / legenda × palavra | 0,00 ms / máx 0,0 ms |
| Master = quadros renderizados | PSNR em luma mín 39,5 dB e prova de índice 5/5 |
| Textos na área segura e fora da legenda | 0 de 399 caixas fora |
| Textos × setas sobrepostos (novo) | 0 pares |
| Física (50 testes numéricos, cabine segue o perfil, cabo 1:1, polias sem escorregar) | todos ≤ 0,002 mm / 0,0002° |
| Interpenetração / peças fora do poço | 0 / 0 |
| **Proximidade da câmera (novo)** | mín 1,69 m (limite ≥ 0,5 m) |
| **Faces coplanares, por área real de triângulo (novo modo)** | 0 pares (o critério antigo, por caixa envolvente, dava 1415 candidatos) |
| **Velocidade em tela / estroboscopia (novo)** | 0 quadros rápidos; p95 ≤ 1,9 % por plano |
| Emendas entre blocos de render | 0 |
| Voz − resto no celular simulado | p5 10,6 dB (Manual: ≥ 10 dB; perto do limite, INFO) |
| Cintilação (triagem, só informativa) | pior bloco: P1 43, P2 11, P3 83, P4 82, P5 56 |

### Os testes também reprovam (controles executados)
- `ferramentas/testes/velocidade_controle.py` → **6/6**.
  - Reprova: textura rápida, borda rápida no sentido normal e o **V1 P2 real**.
  - Passa: borda lenta, borda deslizando ao longo de si mesma e o V2 P4.
- `ferramentas/testes/coplanares_controle.py` → **5/5**. Este controle pegou um erro de sinal meu no modo por triângulo, que dava 0 em tudo.
- `ferramentas/testes/psnr_indice_controle.py` → **3/3**. Reprova um deslocamento de 1 quadro e uma compressão CRF 45.

### Correção do detector de velocidade (registro honesto)
- **Sintoma:** no fim desta rodada, o P4 tinha 3 quadros reprovados por velocidade.
- **Primeira hipótese (errada):** a cabine estaria rápida demais. Cheguei a fazer a câmera acompanhar a descida, e ainda restaram 2 quadros.
- **Medição direta:** a borda inferior da cabine anda **~3,5 px por quadro (0,65 % da largura)**. O detector acusava 3,05 %.
- **Causa:** problema da abertura. Num bloco dominado por uma única borda reta, só o movimento perpendicular a ela é observável; o componente ao longo da borda saía arbitrário da correlação de fase (−8 px na horizontal, quando a busca exaustiva mostrava 0).
- **Correção:** com o tensor de estrutura, blocos com estrutura 1D medem só a componente normal. O limite (3 %) e a persistência não mudaram.
- A câmera do P4 voltou ao enquadramento anterior.
- **Efeito colateral declarado:** a contagem no V1 P2 caiu de 80 para 16 quadros, porque deixa de contar trilhos verticais deslizando ao longo de si mesmos. O V1 P2 continua reprovado, que é o resultado correto.

### Regressão (episódios anteriores intactos)
- Os quadros da V1 e do pêndulo continuam **idênticos bit a bit** aos masters versionados depois das mudanças no motor (`nucleo.js`).
- V1: 37/38. Só a nova verificação de velocidade falha, no P2: é o caso de calibração, a estroboscopia que você viu.
- Pêndulo: 29/31. As verificações novas acharam dois problemas **pré-existentes**:
  - rótulos 'haste roscada' × 'porca' sobrepostos (q543–548);
  - 2 quadros rápidos no P4, que eram 6 com o detector antigo.
- Nada foi alterado nos episódios anteriores.

## Avaliação humana pendente (camada 5 — o automático não aprova arte)
1. Máquina, freio, polia e cabos convincentes (P1)?
2. Revelação do contrapeso exatamente na palavra, sem cintilação na descida (P2)?
3. Cabine × contrapeso distinguíveis sem narração; movimentos opostos claros (P3–P4)?
4. Cabine reconhecível como elevador moderno?
5. Andares e iluminação com qualidade suficiente (P5)?

Ponto que eu mesmo marquei: em q212 (P3), o texto "contrapeso" cai sobre o guarda-corpo amarelo do teto da cabine. O traço-guia aponta certo, mas a área fica carregada. Posso deslocar o rótulo se você também achar.

## Desempenho de render (medido nesta máquina: 4 núcleos, CPU, SwiftShader)
| Medida | Valor |
|---|---|
| Prévia 540×960, PoC inteira (437 q, 4 processos) | 96–97 s (V1: 58 s; a V2 tem muito mais geometria e luzes) |
| Prévia, regime | 0,35–0,5 s/quadro por processo; ~2 s de compilação de shader por configuração de luz |
| Final 1080×1920, 1 processo, regime | ~1,1–1,2 s/quadro (+ ~4,8 s de carga do motor) |
| Final, 4 processos simultâneos (medido: 4 × 10 quadros) | 28,3 s; regime ~1,35 s/quadro por processo ≈ **0,34 s/quadro efetivo** |
| **Estimativa do episódio completo** (118,1 s ≈ 3.543 quadros, blocos de 30) | **~24 min**, faixa 24–42 min (o pior caso é dominado pela carga com blocos curtos) |

A estimativa supõe cenas de custo parecido com as da PoC. Planos com mais andares iluminados ou sombras maiores podem custar mais. Montagem e codificação são à parte e não foram medidas no perfil final.

## Limitações conhecidas (não escondidas)
- O borrão de movimento existe só nos cabos. Cabine e contrapeso a ~1 m/s não precisam dele nos enquadramentos atuais (velocidade medida ≤ 1,9 % por quadro).
- A convenção de corte retira as peças +x da cabine nos planos em corte: é escolha didática, não um elevador real.
- A cintilação é só triagem (algoritmo do Ep. 02). A confirmação é a olho, na folha e no vídeo.
- Voz − resto no celular: p5 10,6 dB, perto do mínimo de 10 dB do Manual. Se quiser mais folga, baixo a música mais 1–2 dB.
- O **experimento sem contrapeso** (guincho simplificado, "Experimento simplificado", 1.800 kg; 1.400 kg; 400 kg; 17.658 N → 3.924 N) **não está neste trecho** da narração e ainda não foi construído. A física já está validada em `ciencia/`, e as regras (não afirmar redução proporcional de energia, não generalizar para todos os tipos de elevador) estão registradas.

## Pendências que dependem de você
- **Aprovar (ou não) a qualidade visual desta V2.** Só depois disso começa o render definitivo.
- **Licença da narração ElevenLabs:** confirmar que o seu plano permite uso comercial.
- **Música:** a faixa atual é CC0 (Freesound 664150, deadrobotmusic), com licença conferida na página. No Freesound, a licença CC0 é declarada por quem publica; se quiser garantia contratual, a alternativa é uma biblioteca com licença comercial assinada.
- **Experimento sem contrapeso:** confirmar a abordagem do guincho simplificado (ou só vetores) para construir no episódio completo.
