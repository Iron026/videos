# EP05: primeira entrega audiovisual (animatic + testes)

**"Como o chuveiro elétrico aquece a água em segundos?"** · vertical 1080 × 1920, 30 qps · data: 10/12/2026.

> **Situação:** prévia 540 × 960 completa, aguardando a **revisão humana** (Manual A9, camada 5).
>
> - O render definitivo em 1080 **não** foi feito; só começa depois da sua aprovação visual.
> - Nada foi publicado e nada foi enviado ao remoto (sem push).
> - O trabalho está só neste contêiner temporário.
> - Eu meço, mas não assisto nem escuto como uma pessoa. A aprovação visual e auditiva é sua.

## 1. O que entregar para revisão (os 10 itens pedidos)

| # | Item | Arquivo |
|---|---|---|
| 1 | Folhas de contato da prévia (32 planos) | `docs/folhas/previa_folha_1.jpg` … `previa_folha_4.jpg` |
| 2 | Referência do personagem (expressões, gestos, corpo inteiro, eletricista) | `testes/t01_personagem/folha_previa.png`; de costas e de lado: `testes/t08_bermuda/folha_previa.png` |
| 3 | Referência do banheiro | `testes/t06_banheiro/folha_previa.png` |
| 4 | Modelo preliminar do chuveiro (exterior e corte) | `testes/t03_chuveiro_ext/folha_previa.png`, `testes/t02_cenas/folha_previa.png` |
| 5 | Teste do diafragma | `testes/t04_mecanismo/folha_previa.png` |
| 6 | Teste dos contatos (medido na geometria do motor) | `testes/t04_mecanismo/medidas.json` |
| 7 | Teste de escoamento e aquecimento | `testes/t05_aquecimento/folha_previa.png` |
| 8 | Teste susto / curiosidade / feliz, tirado do animatic real | `testes/t07_expressoes/folha_previa.jpg` |
| 9 | Storyboard completo e decupagem (15 campos por plano) | `producao/storyboard.json`, `decupagem/decupagem.md`, `decupagem/resumo_planos.md` |
| 10 | **Animatic integral sincronizado com a narração** | `producao/saida/episodio_05_chuveiro_producao_previa_com_legendas.mp4` (fora do git) |

Material de apoio:
- master sem legendas: `producao/saida/episodio_05_chuveiro_producao_previa_master_sem_legendas.mp4`;
- comparativo antes × depois: `docs/folhas/comparativo_v2_v5.jpg`;
- amostras 1080 × 1920: `testes/amostras_1080/folha_amostras_1080.jpg`.

Hashes SHA-256:

| Arquivo | SHA-256 |
|---|---|
| Animatic (com legendas) | `21b67141…4f286e35` |
| Master | `46bd275a…47d44355` |
| Narração original (inalterada, fora do git) | `3e5b3542…cd27` |

## 2. Etapas executadas

1. **F3 objetiva (ambiente):** instalação, versões, PoC, controles negativos, determinismo e benchmark. Tudo passou; detalhes em `docs/f3_ambiente.md`.
2. **Narração preservada:**
   - cópia somente leitura;
   - SHA-256 registrado;
   - sem nova geração e sem mudança de velocidade.
3. **Alinhamento por palavra** (faster-whisper medium + small, frase a frase):
   - 364 palavras;
   - 27 de 27 frases alinhadas ao roteiro oficial.
4. **Ciência:** `ciencia/modelo_chuveiro.py`, com **42 testes e 8 controles negativos**, todos passando.
   - 4 L/min → 43,1 °C; 8 L/min → 33,6 °C.
   - P = 5.500 / 3.200 W; R = 8,8 / 15,13 Ω.
5. **Modelagem:** personagem (com rosto expressivo), banheiro e chuveiro, todos com código novo do EP05. A anatomia do chuveiro tem fontes em `referencias/anatomia_chuveiro.md`.
6. **Storyboard como dados:**
   - 32 planos ancorados em palavras;
   - bloco `fisica` em cada plano;
   - checklist `revisao_usuario` com 10 itens.
7. **Testes de cena** t01 a t09, todos com o motor oficial da infra_v2, sem cópia do motor.
8. **Rascunho → prévia 540.** Foram 5 ciclos de render, montagem e validação; as correções estão na seção 4.
9. **Validação** (`validar.py`, camadas 1–4) e **amostras 1080** de 7 planos.

## 3. Resultado da validação (prévia v5): **35/35 verificações automáticas**

| Camada | Resultado |
|---|---|
| 1 · integridade e áudio | **OK em todos os itens.** Detalhes abaixo |
| 2 · ciência | **OK em todos os itens.** Detalhes abaixo |
| 3 · visual | **OK em todos os itens.** Detalhes abaixo |
| 4 · exploratória | LRA 3,3 LU. "Voz − resto" alto porque o animatic ainda não tem efeitos nem música |
| 5 · humana | **Pendente (sua):** os 10 itens de `storyboard.revisao_usuario` |

**Camada 1 (integridade e áudio):**
- 4.408 quadros; áudio termina no último quadro; decodifica sem erro;
- 0 quadros pretos; **0 trechos de quadros repetidos alternados**;
- loudness −14,0 LUFS e pico −2,0 dBTP, medidos no AAC;
- mono 3,00 LU; 0 cliques; sincronia 0,00 ms;
- legenda começa na palavra (0,0 ms); 364/364 palavras legendadas;
- 0 textos fora da área segura; 0 sobreposições.

**Camada 2 (ciência):**
- números na tela = modelo (17/17);
- **0 violações** de coerência física quadro a quadro;
- sincronia com a narração: fecha 30,3 s · cede 23,23 s · abre 113,87 s · verão 103,67 s · inverno 107,2 s;
- 4 de 4 mutações reprovadas;
- folga do contato medida: 0,00 mm com energia e 5,27 mm sem.

**Camada 3 (visual):**
- proximidade mínima 0,38 m;
- **0 faces coplanares**;
- **0 quadros rápidos** de velocidade em tela;
- 0 emendas suspeitas.

**Triagem de cintilação (informativa):** a folha `producao/saida/cintilacao_previa.png` marca água corrente, mãos em gesto e o tremor do choque. É movimento intencional. Peço confirmação na sua revisão.

## 4. Problemas encontrados e corrigidos nesta rodada (v2 → v5)

As correções foram sempre **pelo movimento ou pela geometria; nenhum limite foi alterado** (Manual A6). Os detalhes estão em `docs/decisoes/registro_decisoes.md` (D19–D30).

| Problema | Como foi achado | Correção |
|---|---|---|
| De costas, a bermuda mostrava dois "furos" com o topo das coxas | Auditoria visual (os testes não pegavam) | Perfil de revolução com normais para fora (D24); teste `t08` |
| O rosto ficava velado pelo vapor no P16 ("curioso / entendeu") | Auditoria visual; teste `t09` isolou o vapor | O vapor rareia na linha câmera → rosto (D19) |
| O polegar de "Curta" saía cortado na borda (P32) | Auditoria visual | Polegar junto do rosto (D28) |
| Velocidade em tela: 620 → 21 → 2 → **0** quadros rápidos | Camada 3 + diagnóstico por bloco | P05 tampa a meio curso em 2,56 s; P06 mão já no registro; P16 e P32 com gestos mais lentos; P31 → P32 com pose contínua (antes a raiz saltava 23 cm no corte) |
| Quadros repetidos alternados em 92,3 s, depois em 86,1 s | Camada 1 | P17–P20 numa única trajetória linear de câmera, sem parar nas emendas (D23, D26) |
| Faces coplanares: vidro × rodapé, perfil do box, diafragma × atuador, quadro × porta | Camada 3 | Folgas de 0,5 a 4 mm; folga e flecha do contato medidas de novo e iguais ao esperado |
| Espelho preto (metal sem ambiente; Manual A10) | Folha do banheiro | Espelho estilizado (D30) |

## 5. O que NÃO mudou (medido)

- Os **episódios 01, 02 e 04** têm 0 arquivos alterados.
- `infra_v2/motor`, `infra_v2/ferramentas` e `infra_v2/config` têm 0 alterações. A curva linear de câmera está só no `cenas.js` do EP05.
- A **narração original** está byte a byte igual (SHA-256 acima) e fora do git.
- Fora do EP05, só mudou o `.gitignore` (+5 linhas): os quadros PNG dos testes ficam fora do git.

## 6. Pendências e decisões que dependem de você

1. **Revisão humana do animatic** (camada 5): os 10 itens do checklist. Depois dela vem a aprovação para o render 1080.
2. **D01:** o arquivo da narração recebido chama-se `Ep._5.mp3`, não o nome ElevenLabs informado. A duração (146,991 s) confere. Confirmar.
3. **D03:** escuta em 28,98–29,14 s ("movimenta **um** mecanismo" × "o"). A legenda segue o roteiro.
4. **D14:** avisos de dramatização ("Corte ilustrativo", "Escala ilustrativa"). Hoje não aparecem. Quer?
5. **Licença da voz:** falta a evidência do plano pago da ElevenLabs na data da geração (`docs/LICENCAS_E_PROCEDENCIA.md`).
6. **Desenho de som:** proposto por plano na decupagem. Entra só depois da aprovação, com gravações reais CC0 ou de licença conferida. Nada sintético, nada de whoosh, riser ou ding.
7. **Pontos menores:**
   - toalhas simples (placas);
   - a tampa do P05 fica no alto do quadro como "vista explodida";
   - no P06 a mão segura, mas não acompanha o giro da manopla.
8. **Git:**
   - 3 commits locais da F1/F2 e o commit local desta entrega;
   - **nenhum push** foi feito; push só com sua autorização;
   - o contêiner é temporário: sem push, commits e quadros se perdem quando a sessão for recolhida.

## 7. Aviso de licença

- **Voz:** ElevenLabs, plano pago (informado), voz "Will". Falta a evidência. MP3 e derivados com narração (MP4, WAV, stems) ficam fora do git.
- **Fontes:** Montserrat (OFL, via `@fontsource`, infra_v2).
- **Motor:** three.js (MIT).
- **Modelos e código:** próprios do EP05.
- **Kit WillianIA:** não usado.
- **Logotipos comerciais:** nenhum.
- **Efeitos e música:** nenhum por enquanto.

**Nada publicado.**

## 8. Como retomar

Os comandos estão em `docs/PROGRESSO.md`. O ciclo completo leva cerca de 8 min de render da prévia e cerca de 12 min de validação, com 4 processos.
