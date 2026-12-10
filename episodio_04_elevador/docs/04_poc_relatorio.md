# 4. Prova de conceito — mecanismo do elevador

**O que é:** o trecho real da narração 21,45–36,00 s (14,57 s, 437 quadros), em 5 planos. É prévia **540×960 a 30 fps** com legendas provisórias e só a voz. **Não é o render definitivo.**

Arquivos (em `poc/saida/`):
- `episodio_04_elevador_poc_previa_com_legendas.mp4`
- `episodio_04_elevador_poc_previa_master_sem_legendas.mp4`
- `legendas_previa.ass/.srt`
- `validacao_previa.json`
- `validacao_fenomeno_previa.json`
- `cintilacao_previa.png`

| Plano | Tempo no trecho | Âncora | Conteúdo |
|---|---|---|---|
| P1 | 0,00–2,20 | "Mas," | casa de máquinas: a polia motriz gira, os cabos correm, o olhar segue para "a outra extremidade" |
| P2 | 2,20–6,40 | "existe" | descida junto aos cabos do contrapeso; **revelação na palavra "contrapeso"** (luz de destaque em 0,4 s + rótulo) |
| P3 | 6,40–8,73 | "Quando" #1 | corte lateral: a cabine sobe, o contrapeso desce, os dois se cruzam |
| P4 | 8,73–10,57 | "Quando" #2 | outra viagem, descendo: vista 3/4, o contrapeso sobe atrás da cabine |
| P5 | 10,57–14,57 | "E" | afastamento até o prédio inteiro em corte (casa de máquinas visível) |

A posição da cabine **vem do perfil físico** (27 m, solavanco limitado). Tudo o mais deriva dela pela geometria testada. Não há keyframe de posição.

## Verificação automática — `validar.py` → **PASSOU 35/35**
**Camada 1 (arquivo e mix)**
- Resolução, fps e número de quadros conferem; os dois MP4 decodificam sem erro.
- Áudio termina no último quadro; voz sincronizada com o stem (0,00 ms).
- Legenda começa na palavra (0,0 ms); 40/40 palavras legendadas.
- Loudness −14,0 LUFS, pico −2,0 dBTP, mono 3,10 LU; 0 cliques.
- Master = quadros (PSNR ≥ 40 dB); final difere só na faixa da legenda.
- Cor de fundo = identidade (erro ≤ 2 níveis).

**Camada 2 (fenômeno), medida na geometria exportada do motor em 22 instantes, incluindo os dois cruzamentos**

| Medida | Erro máximo |
|---|---|
| Cabine × perfil | 0,000 mm |
| Contrapeso × `y₀ − x` | 0,001 mm |
| Pontas dos cabos nas alças (220 pernas) | 0,001 mm |
| Cabos no centro das polias | 0,001 mm |
| Variação do comprimento | 0,002 mm |
| Polia motriz e polia de desvio sem escorregar | 0,0002° |

- Interpenetração: **0** (peças móveis × estrutura, cabine × contrapeso, cabos × lajes).
- Cabine e contrapeso dentro do poço.

**Camada 3**
- Faces coplanares de mesma orientação: **0**.
- Emendas de bloco: 0.

### Os testes também reprovam (controle negativo, executado)
Injetei três defeitos numa cópia do modelo:
- contrapeso 4 mm fora;
- polia 1 % mais rápida;
- mandíbula da corrediça 3 mm dentro do trilho.

Resultado: **os três reprovaram** (4,001 mm; 33,7°; 176 pares). O arquivo original foi restaurado com hash idêntico.

## Defeitos reais encontrados e corrigidos nesta rodada
1. **780 pares de faces coplanares** (z-fighting potencial). Eram 12 tipos:

   | Tipo | Correção |
   |---|---|
   | vidro × caixilho | vidro recuado 3 mm |
   | pilar × vidro/caixilho/peitoril | pilares atrás da fachada-cortina, 2 mm |
   | marco × marco | os marcos verticais terminam sob o superior |
   | piso do hall × marco | o marco apoia sobre o piso |
   | verga/parede × soleira | soleira do lado do poço |
   | armações (cabine e contrapeso) | travessas entre os montantes |
   | eixo × mancal | eixo atravessa e sobra 10 mm |

   Além disso, no térreo o vão da porta abria para o fundo do poço: ganhou parede.

   Os **363 contatos face a face restantes** (orientações opostas) não produzem z-fighting: nenhum material renderiza os dois lados (`DoubleSide` ausente, conferido).
2. **Amostra de fundo** ficava dentro do fade final. Agora são amostras no enquadramento final do P5.
3. **P5 não cumpria o objetivo:** o prédio inteiro só aparecia durante o fade.
   - A câmera agora começa mais longe, num corte real.
   - O afastamento é logarítmico (~1,7 %/quadro).
   - O enquadramento final é mantido por 1 s.

## Conferido a olho (não automático)
- **Triagem de cintilação:** a folha marca blocos em P1, P2 e P5. Ampliei quadros consecutivos:
  - P5: as luminárias e as bordas das lajes **se deslocam suavemente**, sem alternância. É o falso positivo conhecido do algoritmo do EP02.
  - P2: não há cintilação, mas **um suporte de guia passa muito perto da câmera e salta ~25 px por quadro em 540** (~50 px em 1080). É **risco de estroboscópio** perceptível; ver pendências.

## Limitações conhecidas da PoC (não escondidas)
- Interiores dos andares vazios (lajes, pilares, nada dentro). A máquina ainda é geométrica/simples demais em close.
- Sem SFX e sem música: a camada 4 (voz × resto) dá números sem sentido (150 dB) porque o "resto" é silêncio.
- Sem pessoas, carga, vetores de força nem fluxo de energia: são camadas da produção.
- O fade para preto no fim é do motor e só existe porque o trecho termina ali.
- **A camada 5 (avaliação humana) está pendente:** os 5 itens estão em `poc/storyboard.json → revisao_usuario`. Uma validação automática aprovada **não** prova que o vídeo está bom.
