# EP05: quarta entrega — ritmo, direção sonora e retenção (v8)

**"Como o chuveiro elétrico aquece a água em segundos?"** · vertical 1080 × 1920, 30 qps · 11/12/2026.

> **Situação:** prévia 540 × 960 v8 consolidada (uma versão), aguardando a **revisão humana**.
>
> - **Nada foi publicado.** Também não houve push nem merge: os commits estão só neste contêiner temporário e se perdem quando a sessão for recolhida.
> - O **render definitivo 1080 não foi feito.** Ele só começa depois da sua aprovação da v8.
> - **Eu meço, mas não escuto nem assisto como uma pessoa.** Ritmo, trilha e choque foram escolhidos por medida; a avaliação artística é sua.
> - **Licenças:**
>   - trilha "Curiosity Play" (Sonican) da Pixabay, escolhida por você: Pixabay Content License, **Content ID registrado** (ver pendência 1);
>   - efeitos: só gravações reais **CC0** do Freesound, conferidas página a página;
>   - nada sintético, nada do YouTube, nenhum crédito pago.
>   - Áudios, MP4 e stems ficam **fora do git**.

## 1. Itens pedidos

| # | Item | Onde |
|---|---|---|
| 1 | **Nova prévia integral** | `producao/saida/versoes/v8/episodio_05_chuveiro_producao_previa_com_legendas.mp4` (também em `producao/saida/`) |
| 2 | **Três amostras curtas das alternativas de choque** (4 s do P01, mesma imagem) | `producao/saida/v8_testes_choque/choque_A.mp4`, `choque_B.mp4`, `choque_C.mp4`; análise em `docs/v8/choque.md` |
| 3 | Comparativo sonoro v7 × v8 | `docs/v8/comparativo_sonoro_v7_x_v8.md` (plano a plano) e `docs/v8/relatorio_mixagem.md` (seção 2) |
| 4 | Planos adicionados ou alterados | `docs/v8/planos_v8.md`; folhas `docs/v8/folhas/v7_x_v8_1.jpg` e `_2.jpg` (mesmo instante, v7 em cima, v8 embaixo) |
| 5 | Mapeamento atualizado dos efeitos | `docs/v8/mapa_efeitos_v8.md` e `.csv` |
| 6 | Registro da edição musical | `docs/v8/edicao_musical.md` |
| 7 | Relatório de licenças | `docs/v8/fontes_e_licencas.md`; `docs/LICENCAS_E_PROCEDENCIA.md` (raiz) |
| 8 | Auditoria científica, visual e sonora | seção 2; `docs/v8/auditoria_ritmo.md`; `testes/v8/t_recipientes/resultado.json`; `docs/v8/preservacao_v7_x_v8.json` |
| 9 | Stems separados | `producao/saida/versoes/v8/stem_voz.flac`, `stem_musica.flac`, `stem_efeitos.flac` (fora do git; hashes no relatório da mixagem) |
| 10 | Decisões e aprendizados | `docs/decisoes/registro_decisoes.md` (D73–D84); `docs/APRENDIZADOS_EP05.md` (itens 46–51) |

## 2. Resultados

### Automáticos (`validar.py`, AAC final)

**38/38 verificações.** Áudio:
- −14,2 LUFS e −2,0 dBTP;
- mono 3,10 LU;
- 0 cliques; silêncio no fim de −85,7 dBFS.

Inteligibilidade no celular simulado:
- p5 de 15,6 dB nas janelas com fala;
- 0 de 361 palavras abaixo de 10 dB (mínimo 10,6 dB).

### Ciência (inalterada; os planos novos herdam os estados)

- 42 testes e 8 controles negativos do modelo.
- Números na tela iguais ao modelo (17 ocorrências, 0 divergentes).
- Coerência física quadro a quadro: 0 violações.
- Sincronia física × narração: pressão, fecha, abrem, verão e inverno.
- Contato medido na geometria: ok.
- Controles negativos da verificação científica: 4/4 reprovaram, como deviam.

### Demonstração nova (recipientes)

Validada antes de entrar (`testes/v8/t_recipientes/`):
- vazões do modelo, 4 e 8 L/min;
- mesmo intervalo de 13,06 s, com 0,871 L e 1,741 L;
- razão das alturas de 0,5000 nas 392 amostras;
- os recipientes não transbordam;
- 3/3 controles negativos reprovaram.

### Imagem

- Faces coplanares: 0.
- Estroboscopia: 0 quadros rápidos.
- Animação dos personagens: 0 falhas; 19/19 controles negativos reprovaram.
- Emendas de render: 0.
- Render completo sem nenhuma PARADA.

### Preservação (v7 × v8, quadro a quadro)

- Planos com personagem (P01–P06 e P26–P32): **idênticos**, ou com diferença máxima de 0,5, que é ruído do codificador.
- P21 e P25: mudam só os quadros da fusão de entrada, que vem de um plano alterado.
- Legendas idênticas às da v6/v7.
- Narração inalterada: mesma forma de onda; muda só o ganho de entrega, em −0,6 dB.
- EP01, EP02, EP04 e `infra_v2/` sem alteração.

### Ritmo (`docs/v8/auditoria_ritmo.md`)

| medida | v7 | v8 |
|---|---|---|
| planos | 32 | 39 |
| duração média do plano | 4,59 s | 3,77 s |
| trechos > 5 s sem corte nem mudança de enquadramento | 7 | 3 |

Os 3 trechos restantes são planos com personagem (P04, P16, P32), com câmeras aprovadas na v6.

## 3. O que mudou

- **Trilha:** "Curiosity Play".
  - Estendida só com emendas em frases equivalentes, sem mudar a velocidade.
  - Começa logo depois do choque e termina com o final original.
  - Fica ≈ 11 LU mais presente que a da v7, abaixando só na banda da voz.
- **Água só onde a imagem mostra água caindo** (tabela por plano em `producao/som/sincronia.py`): de 140,8 s passou para 60,5 s.
  - 00:23 (P07), 00:55 (P13), 01:15 (P17) e todos os cortes técnicos: sem água.
  - 01:09 (P16): a água volta.
  - Os cortes técnicos ficam só com música e narração.
- **Choque novo (C):** curto-circuito real de aparelho doméstico + faíscas reais.
  - O ataque cai no início da contração.
  - Fica no intervalo entre «Opa!» e «Esse», sem cobrir a primeira frase.
- **Sons novos com função:**
  - a tampa deslizando nas revelações;
  - os recipientes enchendo.
- **Sons curtos corrigidos:** contatos e seletor caem exatamente no nível pretendido. A correção ficou isolada no EP05.
- **Imagem:**
  - 7 planos de detalhe: diafragma, resistência energizada, dois ângulos da escala atômica, resistência em contra-plongée, água sobre a resistência e resistência esfriando;
  - comparação com câmeras motivadas e recipientes transparentes;
  - órbita no seletor.
- **Sem mudança:** personagens, chuveiro aprovado, roteiro, narração, legendas e ciência.

## 4. Pendências e pontos para a sua revisão

1. **Content ID da trilha:** a página da Pixabay indica "Content ID Registered". O vídeo publicado pode receber uma reivindicação no YouTube; não é strike. Antes de publicar, guarde o **certificado de licença da Pixabay**, baixado na sua conta, para contestar se a reivindicação vier.
2. **Escuta da trilha:**
   - Nível: −12,5 LU da voz durante a fala. Testei −9,5 LU e recuei por prudência.
   - Emendas: a emenda 2, aos 86,7 s, é a menos parecida.
   - Repetição: uma região da faixa toca três vezes, uma a cada ≈ 45 s.
3. **Escolha do choque:** C, por medida. Compare com A e B; trocar é uma linha em `escolhas.json`.
4. **Ritmo dos planos com personagem:** P04 (6,4 s), P16 (5,7 s) e P32 (5,7 s) ficam com câmera fixa, como aprovado na v6. Diga se quer mexer neles.
5. **Sons sem gravação:** não achei gravação CC0 adequada para "ferramenta" (testador do eletricista), e a porta do quadro não se move na animação. Ficaram sem som (D80).
6. Pendências antigas que continuam:
   - D01: nome do arquivo da narração;
   - D03: «um/o mecanismo», com escuta em 28,98–29,14 s;
   - plano da ElevenLabs na data da geração.
7. **Render definitivo 1080:** só depois da sua aprovação. **Push:** só com autorização explícita.
