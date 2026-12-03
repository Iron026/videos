# 2. Modelo científico (validado)

O código fica em `ciencia/modelo_elevador.py` e `ciencia/geometria.py`. As dimensões vêm de `config/geometria.json`. As saídas são `ciencia/modelo.json` (hash `b6740381ee76528b`) e `ciencia/testes_modelo.json`, com **50 testes, todos passando**.

Todos os valores são **ilustrativos** (marcados no JSON com natureza e origem). Não são especificação de nenhum elevador real.

## Hipóteses
- Suspensão 1:1, cabo inextensível, g = 9,81 m/s².
- Massas: cabine 1 000 kg, carga nominal 800 kg, contrapeso 1 400 kg (= cabine + 50 % da carga).
- Prédio de 10 andares de 3,0 m: viagem de 27 m.
- Movimento:
  - perfil em S com solavanco limitado: v ≤ 1,0 m/s, a ≤ 0,8 m/s², j ≤ 1,0 m/s³;
  - a viagem completa leva 29,05 s.
- Força do motor: `F = (m_lado − m_cp)·g + (m_lado + m_cp + J_eq)·a + F_atr·sinal(v)`, com J_eq = 60 kg, atrito 400 N e rendimento 0,85.

## Cenários pedidos
| Cenário | Desbalanço | Força gravitacional resultante |
|---|---|---|
| C1 cabine cheia, **sem** contrapeso | 1 800 kg | **17 658 N** |
| C2 cheia, **com** contrapeso | 400 kg | **3 924 N** (−77,8 %) |
| C3 vazia, com contrapeso | −400 kg | −3 924 N: a gravidade favorece a cabine **subir**, e o motor segura |
| C4 400 kg de carga | 0 | 0 N: equilíbrio. O motor ainda acelera a massa e vence perdas (F_max 2 688 N) |
| Regeneração (C2 descendo, C3 subindo) | — | O motor vira gerador: devolve 80,9 kJ de 105,9 kJ de energia potencial liberada |

## O que o vídeo pode e não pode afirmar
- **Pode:** o contrapeso reduz a **força/peso** que o motor precisa vencer, de 1 800 para 400 kg-equivalentes. É exatamente o que a narração diz.
- **Não pode:** "o elevador gasta 78 % menos energia".
  - No ciclo misto do modelo, a redução de energia sai 77,5 % (sem regeneração) e 67,6 % (com regeneração).
  - Isso é **coincidência das hipóteses**, registrada como dado e não como lei.
  - A literatura dá economias muito variáveis para regeneração (de ~10 % a >50 %). Não há número geral.
- **O contrapeso não é fonte de energia.** Teste: numa ida e volta, o trabalho do motor = só o atrito. O consumo elétrico líquido é > 0 mesmo com regeneração.
- **C1 sem contrapeso não funciona por tração.**
  - Com T2 = 0, o cabo escorrega na polia (Euler–Eytelwein).
  - Na tela, o C1 precisa ser um **experimento simplificado** (guincho de tambor), dito visualmente como tal. Ver pendências.
- **Tração com folga pequena** (geometria resolvida: abraçamento de 159°, f = 0,2):
  - T1/T2 = 1,51 com a cabine cheia subindo;
  - T1/T2 = 1,65 com a cabine vazia descendo;
  - limite e^(fα) = 1,74: não escorrega.

## Geometria testada (mesmos números usados pelo modelo 3D)
- Layout clássico com casa de máquinas: contrapeso atrás da cabine, cabos num plano vertical, polia motriz (r 0,25 m) e polia de desvio (r 0,20 m).
- **D/d ≥ 40** nas duas polias (EN 81-20).
- Cabo de 31,73 m, constante em todo o curso.
- Contrapeso com 26 chapas de 48,4 kg + armação de 142 kg = 1 400 kg.
- Testes de folgas em planta e na vertical: cabine × contrapeso, contrapeso × parede, arcada × laje do topo, fundos do poço.

## Fontes consultadas (pesquisa web)
- **Contrapeso = cabine + 40–50 % da carga nominal:**
  - tkelevator.com/us-en/tools/classroom-on-demand/counterweights.html
  - en.wikipedia.org/wiki/Counterweight
  - patentes US 4754850 e US 5984052
- **Acionamento regenerativo (economia muito variável):**
  - UBC SEEDS, *Elevator Drive Systems Energy Consumption Study*
  - mdpi.com/2076-3417/12/14/7184
  - engfac.cooper.edu/rdell/311
  - folha técnica TK TAC32T
  - controleng.com, *Regenerative power units save energy*
  - facilitiesnet.com (id 15510)
  - li01.tci-thaijo.org (artigo 271649)
- **Freios:** parar e segurar 125 % da carga nominal (WAC 296-96-24154, Washington).
- **D/d ≥ 40:** EN 81-20 (sumário DIN) e patente US 6739433.
- **Tração:** Euler–Eytelwein T1/T2 ≤ e^(μα) (conhecimento geral de mecânica).
- **Conforto (solavanco 0,7–1,4 m/s³ em elevadores rápidos):**
  - TK, *MOMENTUM noise & ride comfort factsheet*
  - Elevator World, *Lift performance time*
  - ISO 18738

URLs completas em `pesquisa/fontes.md`.
