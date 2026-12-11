#!/usr/bin/env python3
"""EP05 — relação das fontes sonoras USADAS e RECUSADAS, com licença e procedência.
v8: gera docs/v8/fontes_e_licencas.md (trilha da Pixabay escolhida pelo proprietário + efeitos CC0 do Freesound).
(A versão v7 deste relatório está em docs/v7/fontes_e_licencas.md, gerada pela versão anterior deste script.)"""
import json, os
A = os.path.dirname(os.path.abspath(__file__)); EP = os.path.dirname(os.path.dirname(A))
reg = {x['id']: x for x in json.load(open(os.path.join(A, 'registro_sfx.json'), encoding='utf-8'))}
G = json.load(open(os.path.join(A, 'escolhas.json'), encoding='utf-8'))
MU = json.load(open(os.path.join(A, 'musica_643540_v8.json'), encoding='utf-8'))
mix = json.load(open(os.path.join(A, 'mix.json'), encoding='utf-8'))
usados = {e['arquivo'].split('/')[-1].split('.')[0] for e in mix['efeitos']}
L = ['# EP05 v8 — fontes sonoras e licenças', '',
     '## Trilha (escolha do proprietário)', '',
     '| campo | valor |', '|---|---|',
     f"| obra | {MU['obra']} |", f"| autor | {MU['autor']} |", f"| página | {MU['fonte']} |",
     f"| licença | {MU['licenca']} |", f"| Content ID | {MU['content_id']} |",
     f"| arquivo recebido | `{MU['arquivo_original']}` (SHA-256 `{MU['sha256_original'][:16]}…`), {MU['duracao_original_s']} s, fora do git |",
     f"| derivado | `{MU['saida']}` (SHA-256 `{MU['sha256_saida'][:16]}…`), editado por `preparar_musica_v8.py`, fora do git |",
     '| uso | só dentro do vídeo (obra maior); o arquivo de música nunca é distribuído isolado (a licença proíbe) |', '',
     '**Atenção (Content ID):** a página da faixa indica "Content ID Registered". O YouTube pode abrir uma reivindicação no vídeo publicado '
     '(não é strike). A contestação usa o **certificado de licença da Pixabay**, baixado na conta de quem fez o download da faixa '
     '(o proprietário). Esse certificado não está no repositório: guardá-lo antes de publicar.', '',
     '## Efeitos (Freesound, CC0 1.0)', '',
     'A licença de cada som foi conferida na página dele no momento do download (`infra_v2/ferramentas/buscar_freesound.py`: só entra som cuja página aponta para `creativecommons.org/publicdomain/zero/1.0`). '
     'Os arquivos são as prévias públicas em MP3; ficam **fora do git** (`producao/som/biblioteca/`), com SHA-256 no registro, e são rebaixados por `buscar_freesound.py --restaurar`. '
     'Nada foi sintetizado. Nenhum áudio do YouTube. Nenhum crédito pago.', '',
     '| Papel | Id | Título | Autor | Licença | URL | SHA-256 (MP3) |', '|---|---|---|---|---|---|---|']
def linha(papel, sid):
    r = reg.get(str(sid), {})
    return f"| {papel} | {sid} | {r.get('titulo','')} | {r.get('autor','')} | {r.get('licenca','')} | {r.get('url_pagina','')} | `{r.get('sha256','')[:16]}…` |"
for papel, g in G.items():
    if papel in ('_nota', 'recusadas', 'musica'): continue
    if papel == 'choque':
        for sid in g['fontes']: L.append(linha('choque (camada, alternativa C)', sid))
        continue
    L.append(linha(papel, g['arquivo'].split('/')[-1].split('.')[0]))
L += ['', '**Choque:** um único acontecimento sonoro montado de duas gravações reais (curto-circuito de aparelho doméstico 171378 + faíscas 396240), '
      'passa-alta 150 Hz (tira o zumbido de 100 Hz), por `som/choque_testes.py`; as três alternativas testadas estão em `som/choque_testes/medidas.json` e `caracteristicas.json`.', '',
      '## Recusadas (com o motivo)', '', '| Id | Título | Motivo |', '|---|---|---|']
for sid, mot in G['recusadas'].items():
    L.append(f"| {sid} | {reg.get(sid, {}).get('titulo', '')} | {mot} |")
L += ['', '**Trilha anterior (v7):** 810857 (CVLTIV8R, CC0) substituída por decisão do proprietário; nada dela é usado na v8.', '',
      f"Registro completo (todas as {len(reg)} gravações baixadas nas buscas, com etiquetas e URL): `producao/som/registro_sfx.json`.",
      'Conferência técnica: `producao/som/conferencia_gravacoes.json` (saturação, dinâmica, tom) e o detector de cliques do validador.', '',
      '**Narração:** o MP3 original continua fora do git, inalterado (SHA-256 `3e5b3542…cd27`); nenhuma voz nova gerada.']
os.makedirs(os.path.join(EP, 'docs', 'v8'), exist_ok=True)
open(os.path.join(EP, 'docs', 'v8', 'fontes_e_licencas.md'), 'w', encoding='utf-8').write('\n'.join(L) + '\n'); print('ok')
