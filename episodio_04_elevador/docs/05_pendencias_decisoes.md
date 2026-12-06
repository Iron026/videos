# 5. Pendências que dependem de você

_Atualizado no definitivo v11b (`13_definitivo_v11b_relatorio.md`). Itens resolvidos ficam riscados, com o que foi feito._

## Definitivo v11b (novo)
1. **Revisão humana do definitivo v11b** (`producao/saida/episodio_04_elevador_producao_final_com_legendas.mp4`, SHA-256 `f7f72d2d…`): checklist de 10 itens. Ouvir em especial:
   - as trocas de ambiente com os sons cruzando;
   - o fim das portas e dos cabos;
   - as fusões dos planos com pessoas.
2. **Licença comercial da narração ElevenLabs:** continua pendente; confirmar antes de qualquer publicação.
3. **Exposição da narração** no histórico do repositório público: continua pendente (opções A–D em `11_exposicao_narracao.md`).
4. **Publicação e merge:** não feitos; dependem de autorização sua.

## Definitivo v11 (resolvidos na v11b)
- ~~Efeitos "duros", interrompendo de forma abrupta~~:
  - fades em cosseno;
  - camadas de ambiente cruzando na troca de plano;
  - caudas naturais, com o nível de cada efeito preservado;
  - 0 palavras abaixo de 10 dB (`13_definitivo_v11b_relatorio.md` §1).
- ~~Troca de cenas seca~~:
  - 39 fusões curtas;
  - continuações do mesmo plano de câmera mantidas em corte, que ali é invisível (§2).
- Os itens 1–4 abaixo continuam valendo para o v11b.

## Definitivo v11 — registro
1. **Revisão humana do definitivo** (`producao/saida/episodio_04_elevador_producao_final_com_legendas.mp4`): checklist de 10 itens em `12_definitivo_relatorio.md` §7.
2. **Licença comercial da narração ElevenLabs:** precisa ser confirmada antes de qualquer publicação.
3. **Exposição da narração** no histórico do repositório público: opções A–D em `11_exposicao_narracao.md`.
4. **Publicação e merge:** não feitos; dependem de autorização sua.

## Prévia v10 (resolvidos na v11)
- ~~Aprovação visual da prévia v10~~: aprovada com 2 ajustes:
  - S04 mais clara → iluminada só no próprio plano;
  - música removida → stem vazio, voz e efeitos iguais aos da v10, revalidado.
- ~~Configuração do render definitivo~~: 4 processos, bloco 30 (28 min 49 s, sem erro).
- ~~Ruído e serrilhado~~: AAC 256 kb/s; S02 e S23 corrigidos no movimento; no 1080 o MSAA 4× fica no nível de um supersampling 2× (`12_definitivo_relatorio.md` §3).
- Itens 3–5 da v10 (exposição, licença, Manual fora do ramo) continuam abertos.

## Prévia v10 — registro
1. **Aprovação visual da prévia v10** (`producao/saida/episodio_04_elevador_producao_previa_com_legendas.mp4`).
   - Checklist do EP04 (10 itens): em `10_previa_v10_relatorio.md` §5.
   - O render definitivo só começa depois disso.
2. **Configuração do render definitivo** (processos e tamanho de bloco): resultado do benchmark e recomendação em `10_previa_v10_relatorio.md` §6.
3. **Exposição da narração** (`11_exposicao_narracao.md`):
   - escolher entre A (repositório privado), B (reescrever o histórico do ramo), C (recriar o ramo) e D (manter);
   - decidir se o MP3 original e os dois `stem_voz.flac` das PoCs também saem do rastreamento.
4. **Licença comercial da narração ElevenLabs:** precisa ser confirmada antes de qualquer publicação.
5. **Manual 2.0 fora deste ramo:** levar a versão para a raiz ou para o ramo principal depende de um merge autorizado por você.

## Prévia v9 (resolvidos na v10)
- ~~Aprovar a prévia v9~~: você aprovou ciência, validadores e infraestrutura e pediu as correções pontuais da v10.
- ~~3 quadros rápidos~~ → **0**, corrigidos no movimento: balanço do pé mais natural e pelve sem pulos. O limite não mudou.
- ~~Adendo ao Manual~~ → **incorporado no Manual 2.0**, com a 1.0 preservada.
- ~~4 processos~~ / ~~bloco 60~~ → medidos no perfil final (ver item 2 acima).
- ~~Comparativo com narração no repositório~~ → retirado do rastreamento, com os outros 4 MP4. O histórico continua (item 3 acima).
- ~~Checklist da camada 5 herdado~~ → agora é declarado pelo episódio; checklist ausente reprova.
- ~~Aviso sobre a polia de cima (S22/S23)~~ → enquadramento corrigido.



## Prévia v9 (registro)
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
