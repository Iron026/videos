# 4. Arquitetura da infra v2 e novo fluxo de trabalho

## Princípios

1. **O storyboard estruturado é o mecanismo principal.** O episódio é composto por:
   - `storyboard.json`: planos ancorados em palavras;
   - `cenas.js`: fábricas de cena, uma por tipo de plano;
   - `ciencia/*.py`: modelo físico com testes;
   - `som/mix.json`: cada som com origem e função.

   O resto é infraestrutura compartilhada, que **não se reescreve por episódio**.
2. **Física → curvas → animação.** A simulação exporta curvas com hash. O motor só amostra. Valores ilustrativos ficam marcados como `ilustrativo` e aparecem na tela como tal.
3. **Motor = função pura de `t`.** Qualquer quadro em qualquer ordem e em qualquer processo dá a mesma imagem, bit a bit (provado). Por isso funcionam o checkpoint por quadro, a retomada e o paralelismo.
4. **Uma configuração para todos.** `config/perfis.json` define rascunho, prévia e final, mais os limites de verificação.
5. **Regras viram código ou verificação, não checklist.** Exemplos: arredondamento único, perspectiva sonora, abaixamento só na banda da voz, loudness medida no AAC, área segura, master idêntico fora da legenda.
6. **Nenhuma ferramenta duplicada.** Uma ferramenta por função (tabela abaixo).

## Módulos

```
infra_v2/
├── instalar.sh               dependências fixadas (npm, pip, modelos com SHA-256)
├── config/perfis.json        perfis de render + limites de verificação          [render]
├── motor/                    three.js 0.170 + playwright 1.63 (Chromium 1243)
│   ├── index.html
│   └── src/
│       ├── nucleo.js         render, câmeras, fusões, rótulos, caixas, identidade [render, câmeras, legibilidade]
│       ├── anim.js           kf, easing, câmera, amostrar(curva)                  [animações]
│       └── objetos/          objetos reutilizáveis parametrizados                 [objetos, assets]
│           └── pendulo.js      pêndulo com haste roscada, porca, vista explodida, suporte
├── ciencia/base.py           Valor(simulado|referencia|ilustrativo), Testes, exportar (recusa se falhar) [ciência]
├── ferramentas/
│   ├── storyboard.py         resolve âncoras → quadros (arredondamento único), valida cobertura [storyboard]
│   ├── narrar.py             TTS local Kokoro (rascunho/teste)                    [narração]
│   ├── alinhar.py            Whisper → tempos por palavra, com a grafia do roteiro [narração]
│   ├── captura.mjs           Chromium → quadros PNG / geometria exportada          [render]
│   ├── render_quadros.py     checkpoints, SHA-256, retomada, descarte seguro, verificação [checkpoints]
│   ├── montar.py             vídeo, mix, legendas, loudness no AAC, master, stems  [som, mixagem, legendas, montagem]
│   ├── validar.py            validação em camadas                                  [validação]
│   ├── medir_desempenho.py   benchmark por configuração (tempo, CPU, memória, bytes)
│   ├── buscar_freesound.py   gravações reais CC0, com licença conferida e SHA      [biblioteca de áudio]
│   └── herdadas/             ferramentas do Ep. 02 copiadas sem alteração
├── fontes/                   Montserrat 800 (OFL)
├── kit_original/             zip intacto do kit + procedência                      [preservação]
└── <projeto>/                um diretório por episódio ou PoC
    ├── roteiro.json  voz/  ciencia/  storyboard.json  cenas.js  som/
    ├── quadros/<perfil>/<plano>/   PNG + _manifesto.json (fora do git)
    └── saida/   MP4 com legendas, master, .srt/.ass, stems FLAC, montagem_*.json, validacao_*.json
```

Personagens e cenários entram como mais arquivos em `motor/src/objetos/`, com o mesmo contrato do pêndulo:
- construtor com parâmetros e materiais da identidade;
- `ancoras` (pontos do modelo para rótulos e câmera);
- métodos de estado (`setTheta`, `setExplodir`…) que recebem valores da física.

Um personagem só entra num plano com função narrativa: o storyboard declara `personagem: ausente` com justificativa quando não há.

## Contratos entre módulos (dados, não código)

| De → para | Arquivo | Conteúdo |
|---|---|---|
| Ciência → motor | `ciencia/curvas.json` | curvas por quadro, `hash_dados`, testes |
| Voz → storyboard | `voz/palavras.json` | `w, s, e, ouvida` por palavra |
| Storyboard → motor/montagem | `storyboard_resolvido.json` | `q0/q1` por plano, falas, câmera, transição, avisos, `hash_storyboard` |
| Motor → validação | `_manifesto.json` | SHA, tempos e **caixas de todo texto** desenhado em cada quadro |
| Montagem → validação | `montagem_<perfil>.json` | legendas, efeitos e níveis, histórico de loudness, nulo dos stems |

## Fluxo de trabalho proposto

| Etapa | Comando | Saída e conferência |
|---|---|---|
| 1. Roteiro | editar `roteiro.json` e `voz/script.json` | — |
| 2. Ciência | `python <projeto>/ciencia/<modelo>.py` | `curvas.json` só sai se todos os testes passarem |
| 3. Voz de rascunho | `ferramentas/narrar.py <projeto>` | `vo_ptbr.wav`; para a voz definitiva, substituir o WAV |
| 4. Palavras | `ferramentas/alinhar.py …` | `palavras.json` mais o relatório de interpoladas |
| 5. Storyboard | editar `storyboard.json` → `ferramentas/storyboard.py <projeto>` | erros de âncora e cobertura |
| 6. Rascunho | `render_quadros.py <projeto> --perfil rascunho` | cerca de 17 ms/quadro; revisa enquadramento |
| 7. Prévia 540 | `render_quadros.py <projeto> --perfil previa` → `montar.py` → `validar.py` | MP4 com e sem legenda, relatório |
| 8. Revisão do usuário | — | camada 5 do validador |
| 9. Trechos 1080 | `render_quadros.py … --perfil final --quadros a-b` | testes críticos |
| 10. Final 1080 | `render_quadros.py … --perfil final` → `montar.py --perfil final` → `validar.py --perfil final` | definitivo, master, relatório |
| 11. Congelar | VERSAO_x.y.z (mecanismo do Ep. 02) | — |

Correções:
- Um ajuste em `storyboard.json` ou `cenas.js` **só re-renderiza o que mudou**. O manifesto compara o registro e reaproveita o resto conferindo o SHA.
- Nenhum script por rodada.
- Limitação atual: o hash é do arquivo `cenas.js` inteiro, então mudar uma fábrica re-renderiza todos os planos. Melhoria simples prevista: hash por fábrica.

## Integração mínima feita

- Do kit, só o necessário: o padrão de motor, `anim.js` e Kokoro com o alinhamento reescrito.
- Do sistema anterior: regras e duas ferramentas sem alteração.
- Os episódios anteriores **não foram tocados**. Tudo está em `infra_v2/`, isolado, com dependências próprias.
