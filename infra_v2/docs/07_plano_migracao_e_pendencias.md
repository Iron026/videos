# 7. Estimativa de redução de esforço, plano de migração, pendências e recomendação

## 7.1 Redução de esforço — o que foi medido e o que é potencial

| Benefício | Situação | Evidência / como verificar |
|---|---|---|
| Render 1080 paralelo, **3,25× a vazão** com 4 processos | **Medido** | `05_benchmarks.md` §5.2; saída bit a bit idêntica |
| AO desligado por padrão: **4–5× menos tempo por quadro** que com AO | **Medido** (custo do AO) | §5.1. A qualidade sem AO é decisão artística: comparar em trechos 1080 no Ep. 04. |
| Retomada em menos de 1 s; nada recomeça do zero | **Medido** | §6, estabilidade |
| Render determinístico, inclusive com AO (semente) | **Medido** | §5.5 |
| Regressão por SHA, sem medir "variação natural" | **Medido** (748/748) | Elimina a classe de scripts `comparar_*` |
| Pipeline da PoC 1080 completo em cerca de 3,3 min de máquina (render, montagem, validação) | **Medido** | §5.3 (cena simples, 25 s) |
| Validação: 1 comando, 28 itens, 23–53 s | **Medido** | `validar.py` |
| Menos código por episódio (PoC: 374 linhas específicas; Ep. 02: 9 762) | **Potencial**: escopos diferentes | Contar as linhas específicas do Ep. 04 (`cenas.js`, objetos novos, ciência) contra o Ep. 02 |
| Menos rodadas de correção | **Potencial** | Problemas que geraram rodadas no Ep. 02 agora são pegos antes, por regra ou validador: área segura, faixa de legenda, arredondamento, master, loudness no AAC, atraso do limitador, mascaramento. Verificar: contar rodadas e o motivo de cada uma no Ep. 04. |
| Menos tokens | **Potencial** | Cada correção edita dados (storyboard/mix) em vez de criar scripts. Verificar: comparar o tamanho das sessões do Ep. 04 com as do Ep. 02. |
| Reuso de personagens e cenários | **Potencial, ainda não demonstrado** | O contrato existe (objetos com âncoras), mas o personagem não foi portado. Verificar no 1º episódio que usar personagem. |

Não há percentual global de redução: ele não pode ser medido honestamente antes do Ep. 04.

## 7.2 Plano de migração

| Fase | Conteúdo | Estado | Critério para avançar |
|---|---|---|---|
| 1 Auditoria | Kit, sistema anterior, ambiente | **Feita** | — |
| 2 Integração mínima | `infra_v2/` isolada; motor, ferramentas e validador | **Feita** | — |
| 3 PoC | Pêndulo, 540 e 1080, testes de interrupção e recuperação | **Feita** (aguarda revisão artística) | Aprovação do usuário (camada 5) |
| 4 Consolidação | (a) portar o personagem da série como objeto; (b) hash por fábrica de cena; (c) verificação de *objetos* na faixa de legenda; (d) biblioteca de áudio compartilhada com registro único; (e) congelamento VERSAO_x na v2; (f) aplicar a proposta do Manual, se aprovada | Pendente | Cada item com teste. O personagem passa a folha de conferência e a revisão do usuário. |
| 5 Ep. 04 | Só depois da aprovação da fase 4 | **Não iniciado** (respeitando o pedido) | — |

Os episódios anteriores **não migram**: continuam reproduzíveis pelos seus próprios ramos e mecanismos (nenhum arquivo deles foi alterado).

## 7.3 Pendências reais

1. **EP03 não encontrado** em nenhum ramo acessível (nem `APRENDIZADOS_EP03`). As lições do EP03 vieram do texto do pedido. Se existir, preciso do ramo ou dos arquivos.
2. **Nada foi enviado ao GitHub.** Os commits são locais e **se perdem quando o contêiner for recolhido**. Push só com sua autorização.
3. **Voz:** a PoC usa Kokoro (provisória). Ep. 01/02 usaram ElevenLabs grátis (não comercial, com atribuição).
   - Kokoro × ElevenLabs: o Kokoro é local, Apache‑2.0, sem custo, 23 s de fala em 8 s de CPU, alinhamento automático (64/68 palavras ouvidas exatas). A naturalidade em pt‑BR depende do seu ouvido.
   - A ElevenLabs não foi testada, para **não gastar créditos**.
   - O alinhamento por palavra funciona com qualquer WAV (`alinhar.py`).
   - **A troca da voz da série é decisão sua.**
4. **Personagem da série** ainda não portado para o motor v2.
5. **Música Mixkit e Content ID:** licença conferida (uso comercial permitido), mas faixas de biblioteca às vezes geram reivindicação automática no YouTube. Verificar no primeiro upload.
6. **Camada pt‑BR do kit ("WillianIA")** com procedência não verificada. O zip está no repositório público com a licença MIT do kit base. Se a camada tiver outros termos, remover antes do push.
7. **Validador:** ainda não confere objetos 3D na faixa de legenda (só texto). A triagem de cintilação tem falso positivo com traços finos (documentado).
8. **Hash de `cenas.js` por arquivo:** mudar uma cena re-renderiza todas (custo: cerca de 2 min na prévia da PoC).
9. **Disco:** `_descartados/` acumula as versões antigas de quadros (nunca apaga sozinho). Hoje são cerca de 0,7 GB na PoC. Limpar manualmente quando a versão for aprovada.

## 7.4 Recomendação

**Adotar a infra v2** como base do Ep. 04, **adaptando** o kit, não adotando‑o inteiro:
- do kit, só o padrão de motor, `anim.js` e o Kokoro para rascunho;
- do sistema anterior, as regras (Manual) e as ferramentas compartilhadas;
- eliminar os scripts por rodada.

Antes do Ep. 04:
1. sua revisão da PoC (vídeo 1080 e prévia);
2. a fase 4 (o personagem é o item mais importante);
3. autorização para enviar ao GitHub.
