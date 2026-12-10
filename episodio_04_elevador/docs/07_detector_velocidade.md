# 7. Detector de velocidade em tela: modo atual × modo anterior

**O que mede:** quanto as regiões de alto contraste andam na tela por quadro (fração da largura). Acima de **3 %** da largura por quadro, bordas nítidas "pulam" a 30 fps (estroboscopia).
- **Critério de reprovação:** ≥ 3 blocos rápidos persistentes em quadros vizinhos.
- **Limite:** não mudou.

## Os dois modos (ambos em `infra_v2/ferramentas/visuais.py`)

| Modo | Como mede | Uso |
|---|---|---|
| `normal` (atual) | Correlação de fase por bloco. Em bloco dominado por **uma** borda reta (tensor de estrutura: λmin < 0,15 λmax), conta só o componente **perpendicular** à borda. | Veredito do `validar.py` |
| `anterior` (preservado) | Correlação de fase pura (`razao_1d = 0`: a projeção nunca é aplicada; reproduz exatamente o detector antigo). | Só comparação: aparece na nota do item, sem veredito |

Linha de comando: `python ferramentas/visuais.py velocidade <pasta_do_plano> --comparar`.

### Por que a mudança
- Numa borda reta, o deslocamento **ao longo** da borda não é observável (problema da abertura), e também não é percebido como pulo.
- A correlação de fase devolvia um valor arbitrário para esse componente. No P4 da V2 (q283→284), ela mediu (−8, −2) px, contra (0, 2) px pela busca exaustiva.
- A borda real andava 0,65 % por quadro, e o modo anterior acusava 3,05 %.

## Diferenças de comportamento (medidas por `ferramentas/testes/velocidade_controle.py`)
- Veredito exigido: o do modo normal.
- **Garantia contra esconder movimento real:**
  - em todo caso que deve reprovar, o modo normal reprova;
  - nos casos sintéticos, a velocidade medida não pode ficar abaixo de 80 % da velocidade normal verdadeira.

```
     grupo            caso                                               esperado  | NORMAL (atual)                 | ANTERIOR                      
OK   bordas retas     horizontal lenta (3 px/q)                          passar    | passou   máx  2.96 %   0 q     | passou   máx  3.78 %   0 q    
OK   bordas retas     horizontal rápida na normal (24 px/q)              reprovar  | reprovou máx  4.44 %   5 q     | reprovou máx  4.68 %   5 q    
OK   bordas retas     vertical deslizando ao longo de si (24 px/q)       passar    | passou   máx  2.59 %   0 q     | passou   máx  2.99 %   0 q    
OK   bordas retas     oblíqua 30° rápida na normal (24 px/q)             reprovar  | reprovou máx  4.74 %   7 q     | reprovou máx  5.60 %   7 q    
OK   bordas retas     oblíqua 30° deslizando ao longo de si (24 px/q)    passar    | passou   máx  0.11 %   0 q     | passou   máx  1.34 %   0 q    
OK   bordas uniformes degraus largos lentos (6 px/q)                     passar    | passou   máx  1.48 %   0 q     | passou   máx  2.48 %   0 q    
OK   bordas uniformes degraus largos rápidos (22 px/q)                   reprovar  | reprovou máx  4.07 %   6 q     | reprovou máx  4.34 %   6 q    
OK   diagonal         textura em diagonal (12,12) = 17 px/q              reprovar  | reprovou máx  3.14 %   7 q     | reprovou máx  3.14 %   7 q    
OK   diagonal         textura em diagonal (5,5) = 7 px/q                 passar    | passou   máx  1.57 %   0 q     | passou   máx  1.57 %   0 q    
OK   textura          textura 2D rápida (24 px/q)                        reprovar  | reprovou máx  4.44 %   7 q     | reprovou máx  4.44 %   7 q    
OK   textura          objetos texturizados sobre fundo liso (24 px/q)    reprovar  | reprovou máx  4.44 %   7 q     | reprovou máx  4.44 %   7 q    
INFO limitação        objetos de BAIXO contraste (24 px/q)               —         | passou   máx  4.44 %   0 q     | passou   máx  4.44 %   0 q    
INFO limitação        UM objeto texturizado pequeno (24 px/q)            —         | reprovou máx  4.44 %   3 q     | reprovou máx  4.44 %   3 q    
OK   textura          objetos texturizados sobre fundo liso (6 px/q)     passar    | passou   máx  1.11 %   0 q     | passou   máx  1.11 %   0 q    
OK   textura          objetos listrados, padrão de 20 px (24 px/q)       reprovar  | reprovou máx  7.45 %   7 q     | reprovou máx  9.15 %   7 q    
OK   real             EP04 v1 P2 (controle positivo)                     reprovar  | reprovou máx 10.24 %  16 q     | reprovou máx 10.24 %  80 q    
OK   real             EP04 v2 P4                                         passar    | passou   máx  1.89 %   0 q     | reprovou máx  4.22 %   3 q       ← modos divergem
15/15 casos corretos (veredito exigido do modo normal); INFO = limitação documentada, sem veredito
```

**Leitura:**
- **Movimentos perpendiculares às bordas:** os dois modos dão o mesmo veredito. O máximo medido pelo modo normal é igual ou só um pouco menor e continua acima do limite: oblíqua 4,74 % × 5,60 %; degraus 4,07 % × 4,34 %.
- **Diagonal e textura 2D:** os dois modos são idênticos. Nesses blocos há estrutura nas duas direções, então não há projeção.
- **Deslizamento ao longo da borda** (oblíqua 30°): o modo normal mede 0,11 %, perto do verdadeiro (0). O anterior mede 1,34 %.
- **Padrão repetido** (listras de 20 px a 24 px/quadro): os dois modos reprovam. O anterior chega a 9,15 % por erro de periodicidade; o normal mede 7,45 %.
- **V1 P2** (controle positivo, a estroboscopia que você viu): reprovado nos dois modos.
  - Contagem: 16 quadros no modo normal, 80 no anterior.
  - A diferença são blocos de trilhos verticais deslizando ao longo de si mesmos.
- **V2 P4:** passa no normal; o anterior acusa 3 quadros (o falso positivo medido acima).
- **Pêndulo P4** (episódio anterior, não alterado): 2 quadros rápidos no modo normal, 4 no anterior. É um achado pré-existente.

## Limitações (documentadas, não escondidas)
- **Só blocos de alto contraste são medidos** (desvio-padrão ≥ 14 níveis na meia resolução). Um objeto rápido de baixo contraste não é avaliado (caso INFO acima), por desenho: estroboscopia de baixo contraste é pouco visível, mas pode existir. Esse caso fica para a revisão visual.
- **Pelo menos 3 blocos rápidos por quadro.** Um objeto texturizado de ~110 px já ocupa 3 blocos e é detectado (caso INFO). Um detalhe menor que isso, andando rápido, não é.
- A medição tem precisão de 1 px na meia resolução (≈ 0,37 % da largura).
- Os testes automáticos não substituem a revisão visual.
