# EP05: terceira entrega — refinamento visual do chuveiro e produção sonora (v7)

**"Como o chuveiro elétrico aquece a água em segundos?"** · vertical 1080 × 1920, 30 qps · data: 11/12/2026.

> **Situação:** três prévias 540 × 960 v7 completas (A, B, C), aguardando a **revisão humana** (Manual A9).
>
> - **Nada foi publicado.** Também não houve push nem merge remoto: os commits estão só neste contêiner temporário e se perdem quando a sessão for recolhida.
> - O **render definitivo 1080 não foi feito.** Ele só começa depois da sua aprovação da v7.
> - **Eu meço, mas não escuto nem assisto como uma pessoa.** Nenhuma métrica abaixo declara aprovação artística. A escolha entre A, B e C é sua.
> - **Licenças:** todos os sons são gravações reais **CC0 1.0** do Freesound, conferidas e registradas antes do uso. Não há YouTube, sons sintéticos, compras ou créditos.
>   - Os MP3/FLAC ficam fora do git.
>   - Narração: o original continua intacto (SHA-256 `3e5b3542…cd27`) e fora do git. Os MP4 e os stems contêm a narração e também ficam fora do git.

## 1. Itens pedidos

| # | Item | Onde |
|---|---|---|
| 1 | Comparativo visual do chuveiro v6 × v7 | `docs/v7/folhas/componentes_v6_x_v7.jpg` (8 vistas, v6 em cima e v7 embaixo); `docs/v7/folhas/producao_v6_x_v7_1.jpg` e `_2.jpg` (quadros reais da produção) |
| 2 | Folha de contato dos componentes aprimorados | `docs/v7/folhas/componentes_v6_x_v7.jpg`: exterior frontal e em três quartos, espalhador, seletor, corte geral, diafragma e contatos, resistência, escoamento |
| 3 | Amostras 1080 × 1920 | `docs/v7/folhas/amostras_1080.jpg`, `det_1080_contatos.png`, `det_1080_seletor.png`; quadros em `testes/v7/t_chuveiro_1080/quadros_final/` |
| 4 | Testes científicos e visuais | seção 2 |
| 5 | Mapeamento dos efeitos (um evento por linha, campos pedidos) | `docs/v7/mapa_efeitos_A.md/.csv`, `_B`, `_C` (54 a 55 eventos) |
| 6 | Fontes e licenças | `docs/v7/fontes_e_licencas.md`; registro `producao/som/registro_sfx.json`; conferência `producao/som/conferencia_gravacoes.json`; recusadas com motivo em `producao/som/escolhas.json` |
| 7 | Justificativa da trilha | `docs/v7/trilha.md` |
| 8 | Stems (voz, música e efeitos por variante) | `producao/saida/versoes/v7_X/stem_*.flac` (fora do git; hashes na seção 4) |
| 9 | Relatório das 3 mixagens | `docs/v7/relatorio_mixagens.md` |
| 10 | Prévia completa **v7 A** (narração + efeitos, sem música) | `producao/saida/versoes/v7_A/episodio_05_chuveiro_producao_previa_com_legendas.mp4` |
| 11 | Prévia completa **v7 B** (efeitos discretos + música moderada; referência) | `producao/saida/versoes/v7_B/…_com_legendas.mp4` (B também é a montagem em `producao/saida/`) |
| 12 | Prévia completa **v7 C** (efeitos mais presentes + música moderada) | `producao/saida/versoes/v7_C/…_com_legendas.mp4` |
| 13 | Pendências e registro de decisões | seção 5; `docs/decisoes/registro_decisoes.md` (D62–D72) |
| 14 | Aprendizados | `docs/APRENDIZADOS_EP05.md` (itens 40–45) |

## 2. Testes

### Chuveiro e água (imagem)

| Verificação | Resultado |
|---|---|
| Geometria funcional (T04: flecha do diafragma e folga dos contatos medidas na geometria exportada) | **idêntica à v6, 6/6 medidas** |
| Contato medido no motor (ponte encosta ⇔ energia) | ok: folga 0,00 mm com energia; 5,27 mm sem |
| Faces coplanares entre peças | **0 pares** (achado e corrigido: braço × canopla) |
| Velocidade em tela, sem estroboscopia (≤ 3 % da largura por quadro) | **0 quadros** (achados e corrigidos: bicos saindo no corte do P30; verniz das gotas no P01) |
| Padrão alternado de quadros repetidos | **0** (achado e corrigido: escoamento lento demais no P13) |
| Cintilação | triagem na folha `producao/saida/cintilacao_previa.png` (a confirmar na revisão) |
| Escoamento interno (amostras isoladas, v6 × v7) | `testes/v7/t_chuveiro/clipes/escoamento_v6_x_v7.mp4`; detector: 0 quadros rápidos |
| Resistência e água | véu térmico **informativo**, translúcido e sem emissão; o metal só escurece levemente. Não há incandescência nem fervura |
| Vazões e ΔT na tela = modelo físico (4 e 8 L/min; 43 e 34 °C; 5.500 W) | 17 ocorrências, **0 divergentes**; 42 testes e 8 controles negativos do modelo passam |

### Preservação (v6 aprovada × v7), medida quadro a quadro

`docs/v7/preservacao_v6_x_v7.json`:
- Só mudaram os planos com o chuveiro e as fusões de 1 s que saem deles.
- Os planos sem o chuveiro ficaram no nível de ruído do codificador: P03, P12, P26, P27, P28 e P01 (este com 1 quadro no limite de 0,6).
- Personagens, rig e animação: o código não foi tocado. Os testes métricos da animação continuam com **0 falhas** e **19/19** controles negativos.
- Narração: o stem de voz da v7 é **idêntico bit a bit** ao da v6 (`cmp`).
- Legendas: `.srt` e `.ass` da v7 idênticos aos da v6.
- Roteiro, decupagem, storyboard e ciência não foram alterados.
- EP01, EP02, EP04 e `infra_v2/` estão sem nenhuma alteração (`git status`).

### Som (as três variantes; detalhes em `docs/v7/relatorio_mixagens.md`)

| medição | limite | A | B | C |
|---|---|---|---|---|
| `validar.py` | todas | **38/38** | **38/38** | **38/38** |
| loudness no AAC | −14 ± 0,5 LUFS | −14,0 | −14,0 | −14,0 |
| pico verdadeiro no AAC | ≤ −1,5 dBTP | −2,1 | −2,1 | −2,1 |
| perda em mono | ≤ 3,5 LU | 3,00 | 3,00 | 3,00 |
| celular simulado, p5 das janelas com fala | ≥ 10 dB | 15,1 | 14,0 | 13,4 |
| palavras < 10 dB (mínimo) | 0 | 0 (10,8) | 0 (10,7) | 0 (10,1) |
| cliques / silêncio no fim | 0 / < −50 dBFS | 0 / −85,4 | 0 / −85,3 | 0 / −85,3 |
| fim do áudio = último quadro; sincronia da voz | 146,933 s; ≤ 2 ms | ok; 0,00 | ok; 0,00 | ok; 0,00 |
| nulo da soma dos stems | ≈ −∞ | −240 | −222 | −222 |
| sons sincronizados com a animação (42 efeitos, 14 passos) | conferido | ok | ok | ok |
| música − voz durante a fala | — | — | −23,3 LU | −23,3 LU |
| efeitos − voz durante a fala / nas pausas | — | −20,0 / −23,6 | −20,0 / −23,6 | −19,3 / −21,2 |

**A 1ª montagem passou 38/38, mas reprovava na camada 4 do Manual A5.** O validador só *informa* essa camada; o Manual a exige.
- Antes: p5 de 7,7 dB e 22 palavras mascaradas em B (23 em C; 4 em A).
- Atribuição palavra por palavra: a música causava 18 das 22 palavras de B.
- Correção feita **por fonte**, sem afrouxar nenhum limite (D72):
  - música −8 dB, com abaixamento de 14 dB só na banda da voz;
  - automação local da trilha em 3 palavras, entre elas um ataque de acorde sob «e», aos 68,19 s;
  - margem de mascaramento própria em 6 efeitos.

## 3. O que mudou

- **Chuveiro (D62):**
  - corpo e espalhador como duas peças, com junta;
  - espalhador convexo com 233 bicos;
  - seletor na superfície real, com marcas de verão e inverno;
  - braço com luva, porca serrilhada e canopla;
  - fios com rota nova e abraçadeiras, além de bornes de parafuso;
  - pastilhas de prata nos contatos e molas helicoidais;
  - suporte da resistência e faces de corte com hachura;
  - materiais físicos: plástico com verniz, latão, cobre e silicone.

  Não há componente interno fictício, logotipo nem cota industrial apresentada como oficial. A referência foi só de aparência: duchas de corpo arredondado (fotos do Commons, CC BY-SA, consultadas fora do repositório). As páginas da Lorenzetti e das lojas estavam fora da rede da sessão.
- **Água (D63–D65):**
  - jatos com volume, um por bico, afinando e rompendo em gotas;
  - escoamento interno em faixas translúcidas, sem esferas;
  - água do banheiro idêntica à v6.
- **Som (D66–D72):**
  - a sonoplastia é derivada da animação (`som/eventos.py` → `som/sincronia.py`), conferida automaticamente na camada 2;
  - gravações reais CC0;
  - sem som para Joule, elétrons ou diafragma;
  - choque breve, só como dramatização do defeito.
- **Final (D71):** o fade para preto da infra foi mantido. A água e a música saem com ele, e o banho feliz segue até o escurecimento. Sem vinheta e sem assinatura.

## 4. Hashes (arquivos fora do git)

| arquivo | SHA-256 |
|---|---|
| prévia v7 A (com legendas) | `a779e605…72b8df8` |
| prévia v7 B (com legendas) | `01c6a9ce…f2b9355` |
| prévia v7 C (com legendas) | `ac64981d…7cd77d` |
| stem de voz (A = B = C = v6) | `1de98b72…446537` |
| stem de efeitos A = B / C | `04b9e488…eaead1` / `4510c0b2…d77d` |
| stem de música B = C | `98fcc01e…db9356` |
| trilha preparada com automação (`som/musica_810857_v7_auto.flac`) | `2d55e548…879b5` |
| narração original (inalterada) | `3e5b3542…cd27` |

## 5. Pendências e pontos para a sua revisão

1. **Escuta humana das três variantes** (A9): qual delas segue para o definitivo, se a música combina com o tom do episódio, se a água e os passos soam naturais e se o choque soa breve e dramatizado.
2. **Revisão visual do chuveiro v7:**
   - acabamento, seletor e bicos;
   - legibilidade do diafragma, dos contatos e da resistência com os jatos novos;
   - cintilação na folha.
3. **Sons curtos sob a fala** (contatos, seletor, choque):
   - o nível final é ditado pelo teto de mascaramento: picos de −14 a 0 dB em relação aos picos da voz e ≈ 12 dB abaixo em RMS;
   - confirmar na escuta se o seletor (pico −14 dB) e os contatos estão audíveis o suficiente.
4. **Achado na infra, NÃO corrigido** (exige o protocolo de regressão do Manual A6 e a sua decisão):
   - o `montar.py` mede a loudness de cada efeito com ebur128, que não mede trechos < 0,4 s (≈ −70 LUFS);
   - em sons curtos, o ganho de perspectiva sai dezenas de dB alto demais e só o mascaramento o corrige;
   - **um som curto numa pausa sem fala ficaria alto demais**;
   - nesta mixagem todos os sons curtos caem sob a fala, por isso não há efeito audível. Mesmo assim, registro o achado.
5. **Passos do banhista mais baixos** (−31,7 LU da voz): um pouso de pé coincide com a palavra fraca «que,» (70,86 s). Como o instante do passo é sincronizado com o pé e não pode mudar, o grupo inteiro baixou.
6. Pendências anteriores que continuam:
   - D01: nome do arquivo da narração;
   - D03: «um/o mecanismo», com escuta em 28,98–29,14 s.
7. **Render definitivo 1080:** só depois da sua aprovação. **Push:** só com autorização explícita.
