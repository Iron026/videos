# EP05 v8 — choque: três alternativas e a escolha

O efeito da v7 (643861) foi reprovado. Busca nova no Freesound (só CC0, conferida página a página): estalo elétrico, curto-circuito, arco, crepitação. Descartadas antes do teste por serem sintéticas, de jogo ou "designed" (etiquetas): 881277, 729252, 536793, 413405, 884358, 867585. Todas as camadas abaixo são gravações reais.

Cada alternativa é **um** acontecimento sonoro (camadas somadas num arquivo), com o ataque no início da contração do corpo (P01, t = 0.42 s, `som/eventos.json`), nivelado pela regra de inteligibilidade do Manual A5: em cada palavra que o choque toca, a voz fica ≥ 12 dB acima dele na banda 350 Hz–7 kHz; teto de 6 dB abaixo da voz ativa. Amostras de 4 s (imagem do P01 + voz + trilha v8 + água): `producao/saida/v8_testes_choque/choque_A|B|C.mp4` (fora do git).

| | A — arco elétrico curto | B — estalo + crepitação | C — curto-circuito doméstico |
|---|---|---|---|
| camadas reais (Freesound) | 776446 (0.33–0.88 s) | 189630 (0.0–0.17 s) + 870307 (13.86–14.36 s) | 171378 (3.61–4.21 s) + 396240 (2.29–2.74 s) |
| processamento | arco real (ELECArc 776446): ataque seco + crepitação irregular; 0,55 s; filtro passa-alta 120 Hz (tira o ronco) | estalo real (189630) como ataque + crepitação real (870307) como cauda, −5 dB; 0,5 s | curto real de um aparelho doméstico (171378, passa-alta 150 Hz: tira o zumbido de 100 Hz) + faíscas reais (396240) −6 dB; 0,6 s |
| duração útil (> −20 dB do pico) | 0.449 s | 0.169 s | 0.557 s |
| subida do ataque (10 %→pico) | 12.1 ms | 18.2 ms | 11.8 ms |
| irregularidade do envelope (crepitação) | 1.3 dB | 7.1 dB | 3.5 dB |
| centroide espectral | 6457 Hz | 10810 Hz | 6166 Hz |
| energia abaixo de 350 Hz / 2–8 kHz | -6.0 / -6.5 dB | -25.6 / -6.0 dB | -9.9 / -4.0 dB |
| fator de crista | 12.5 dB | 27.8 dB | 15.7 dB |
| pico do choque − pico da voz (no teste) | -7.9 dB | -0.9 dB | -4.4 dB |
| folga mínima nas palavras | 12.0 dB | 27.8 dB | 13.9 dB |

## Escolha: C

- **Duração compatível com a reação**: 0,56 s úteis, a mesma janela da contração do boneco (A: 0,45 s de zumbido contínuo; B: 0,17 s, curta demais — soa como um estalo isolado).
- **Textura de falha elétrica**: crepitação irregular (3,5 dB; A tem 1,3 dB — um zumbido estável, mais "máquina" que "falha"), energia concentrada em 2–8 kHz (faíscas) e grave reduzido (A tem 6 dB abaixo de 350 Hz: ronco de arco grande).
- **Ataque perceptível**: 12 ms de subida; o pico fica 4,4 dB abaixo do pico da voz (não encobre o «Opa!»: folga de 13,9 dB nas palavras que toca).
- **Procedência plausível**: um curto de aparelho doméstico (171378), não arco industrial; reforça que é DEFEITO na instalação.
- Evita o caricato: sem laser, campainha ou explosão; nada sintetizado.

Na lembrança (P25) o mesmo som entra mais distante (perspectiva ×1,8 e teto 19 LU abaixo da voz).

**Não posso afirmar** que C convence quem ouve: a escolha é por medidas. As três amostras estão prontas para a sua comparação; trocar por A ou B é uma linha em `producao/som/escolhas.json`.

## Nível na mixagem final (medido)

- 1ª montagem: o teto de mascaramento do `montar.py` (margem de 12 dB em janelas de 400 ms) cortou 11,6 dB: pico do choque 26,7 dB abaixo do pico da voz — não transmitiria susto.
- O choque cai quase todo no **intervalo** entre «Opa!» (0,00–0,60 s) e «Esse» (0,98 s). O critério do Manual é **por palavra** (nenhuma < 10 dB acima do resto) e continua conferido pelo validador. Ajuste só deste evento: margem de janela 0 e teto de perspectiva 9 LU abaixo da voz (era 14).
- Resultado: −13,6 LU da voz ativa; pico 16,8 dB abaixo do pico da voz; «Opa!» 25,4 dB e «Esse» 14,0 dB acima de choque + água; 0 de 361 palavras < 10 dB no episódio.

## v9: escolha final do proprietário — E

Na etapa final o proprietário enviou três arquivos do Freesound, todos **CC0 1.0**, com licença conferida na página de cada um:
- 189630 "Spark", elliott.klein;
- 499690 "High Voltage Sparks 3x", Kinoton;
- 740198 "Zapping – High Voltage Electricity Buzz Isolated", el_boss.

Com eles foram montadas duas alternativas novas, com os mesmos critérios de nível e sincronia (`som/choque_testes.py`):

| | duração útil | ataque | irregularidade | centroide | < 350 Hz | 2–8 kHz |
|---|---|---|---|---|---|---|
| C (v8) | 0,56 s | 11,8 ms | 3,5 dB | 6166 Hz | −9,9 dB | −4,0 dB |
| D (189630 + rajada de arco 499690) | 0,44 s | 10,0 ms | 2,2 dB | 7912 Hz | −18,1 dB | −3,3 dB |
| **E (189630 + zumbido 740198)** | 0,37 s | 9,9 ms | 2,2 dB | 5943 Hz | −8,6 dB | −3,9 dB |

**O proprietário escolheu E**, ouvindo as amostras de 4 s (`producao/saida/v8_testes_choque/choque_C|D|E.mp4`). E substitui C nos dois eventos: P01 e a lembrança P25. Os demais critérios continuam:
- o ataque cai no início da contração;
- o choque fica no intervalo entre «Opa!» e «Esse»;
- inteligibilidade conferida no definitivo.
