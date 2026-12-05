# 5. Pendências que dependem de você

_Atualizado na prévia v9 (`09_previa_v9_relatorio.md`). Itens resolvidos ficam riscados, com o que foi feito._

## Prévia v9 (novo)
1. **Aprovar (ou corrigir) a prévia v9** (`producao/saida/episodio_04_elevador_producao_previa_com_legendas.mp4`).
   - O render definitivo não começa sem isso.
   - A v8 não foi aprovada (arte e ciência da regeneração); as duas foram refeitas.
2. **3 quadros rápidos** (S01 q15; S43 q3428 e q3506), contra 10 na v8: pernas e cabeça de pessoas na borda do quadro, perto da lente.
   - Aceitar como movimento natural, ou refazer as entradas/saídas (mais longe da lente ou por outro lado)?
3. **Adendo ao Manual** (`infra_v2/docs/10_adendo_manual_v9.md`): regras gerais G1–G5 propostas, **não aplicadas**. Aplica ao Manual?
4. **Processos no render definitivo:** 4 processos deram quadros idênticos aos de 1 (SHA-256, 275/275), com 2,67× menos tempo de parede.
   - Estimativa: ≈ 40 min, contra ≈ 1 h 45 min com 1 processo.
   - O padrão do Manual (1) **não** foi alterado. Decisão sua.
5. **Blocos maiores** (`--bloco 60`): proposta para cortar ≈ 10 min de inicializações por render. Não testada nem aplicada.
6. **`docs/poc_v2/comparacao_v1_v2_lado_a_lado.mp4`** está no repositório público e contém trecho da narração. Mantém até confirmar a licença?
7. **Checklist da camada 5 do `validar.py`** é herdado de outro episódio ("voz Kokoro", "som da porca", "vista explodida") e não corresponde ao EP04. Corrijo o texto do verificador?

## Prévia v8 (resolvidos na v9)
- ~~10 quadros rápidos~~ → 3 (ver acima).
- ~~SFX que faltavam~~ → passos, rodas e clique derivados da animação (12 efeitos, 58 passos), todos CC0 conferidos.
- ~~Barra da camisa (S36), braço (S41), vaso (S40), tranco no S07~~ → corrigidos e conferidos nos quadros.
- ~~Rótulos do S23 e do S34~~ → S23: "sem contrapeso" aponta para a cabine de cima, com folga do aviso; S34: "motor como gerador" acima do motor, sem cobrir o próprio ponto nem a alavanca (conferido no 1080).
- ~~Semáforos sem lâmpadas~~ → lâmpadas no mesmo ciclo do trânsito.

## Decisões
1. ~~**Aprovar (ou corrigir) a qualidade visual da PoC V2.**~~ Aprovada como padrão; a prévia completa foi feita a partir dela.
   - A V1 foi aprovada só como validação da infraestrutura.
   - Os 5 itens da camada 5 estão em `06_poc_v2_relatorio.md`.
   - O render definitivo não começa sem isso.
2. ~~**Experimento C1 (sem contrapeso).**~~ Feito na prévia como guincho de tambor simplificado, sinalizado (S16–S23), com 1.800 / 1.400 / 400 kg e 17.658 N → 3.924 N. Detalhes abaixo, mantidos como registro.
   - Na física real, sem contrapeso a polia de tração **escorrega** (T2 = 0).
   - Proposta: um guincho de tambor simplificado, sinalizado como "Experimento simplificado", com os valores 1.800 kg; 1.400 kg; 400 kg; 17.658 N → 3.924 N.
   - Sem afirmar redução proporcional de energia e sem generalizar para todos os tipos de elevador.
   - Outra opção é mostrar só vetores, sem mecanismo.
   - Não está no trecho da PoC; será construído no episódio completo.
3. **Legendas.**
   - Na V2: blocos curtos de frase, com destaque moderado em âmbar.
   - Se quiser comparar com a variante de 2 linhas por frase, preparo na prévia completa.
4. **Grafia "pra" × "para".** A voz diz algo entre os dois em 36,06 s e 47,94 s. As legendas usam "para", conforme o seu pedido.
5. **Música.**
   - Na V2: faixa CC0 do Freesound (664150, deadrobotmusic), mixada abaixo da voz.
   - Confirma essa faixa, ou prefere uma biblioteca com licença comercial assinada, ou sem música?
6. ~~**P2: estroboscópio do suporte de guia.**~~ Resolvido na V2 com um plano mais aberto e lento, com curva suave. Medido: 0 quadros rápidos (máx 2,2 %/quadro, contra 10,2 % na V1).
7. **Pêndulo (episódio anterior): achados pré-existentes das verificações novas.**
   - Rótulos 'haste roscada' × 'porca' sobrepostos (q543–548).
   - 2 quadros rápidos no P4.
   - **Não mexi** (a regra é não alterar episódios anteriores). Quer que eu corrija numa tarefa separada?

## Licenças (antes de publicar)
- **Narração ElevenLabs:** confirme que o seu plano dá direito de uso comercial da voz gerada.
- **Kit `kit-video-3d_WillianIA`:** não tem licença nem autoria. Não usei nada dele (nem código, nem recursos). Se quiser os personagens, preciso da licença.
- **SFX e música:** só gravações CC0 com licença conferida na página de cada som (autor, URL e SHA-256 em `som/registro_sfx.json`). Nada foi pago, sintetizado ou baixado irregularmente.

## Git
- Push autorizado e feito no ramo `ccr-131e05e2-fr7w0e`.
- **Merge não autorizado:** não foi feito.
- O repositório é público, por isso o zip do kit, os modelos do Whisper, a biblioteca de sons baixados (`som/biblioteca/`) e os quadros renderizados ficam **fora** do git.
- **Materiais do EP03:** continuo sem encontrá-los. Se existirem, onde estão?
