# 5. Pendências que dependem de você

_Atualizado na PoC V2 (`06_poc_v2_relatorio.md`). Itens resolvidos ficam riscados, com o que foi feito._

## Decisões
1. **Aprovar (ou corrigir) a qualidade visual da PoC V2.**
   - A V1 foi aprovada só como validação da infraestrutura.
   - Os 5 itens da camada 5 estão em `06_poc_v2_relatorio.md`.
   - O render definitivo não começa sem isso.
2. **Experimento C1 (sem contrapeso).**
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
