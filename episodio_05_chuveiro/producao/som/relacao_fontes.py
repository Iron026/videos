#!/usr/bin/env python3
"""EP05 v7 — relação das fontes sonoras USADAS e RECUSADAS, com licença e procedência (gera docs/v7/fontes_e_licencas.md)."""
import json, os
A = os.path.dirname(os.path.abspath(__file__)); EP = os.path.dirname(os.path.dirname(A))
reg = {x['id']: x for x in json.load(open(os.path.join(A, 'registro_sfx.json'), encoding='utf-8'))}
G = json.load(open(os.path.join(A, 'escolhas.json'), encoding='utf-8'))
L = ['# EP05 v7 — fontes sonoras e licenças', '',
     'Todas as gravações são do **Freesound**, licença **CC0 1.0** (domínio público: uso comercial, modificação, sem atribuição).',
     'A licença de cada som foi conferida na página dele no momento do download (`infra_v2/ferramentas/buscar_freesound.py`: só entra som cuja página aponta para `creativecommons.org/publicdomain/zero/1.0`).',
     'Os arquivos são as prévias públicas em MP3 de alta qualidade (o original exige login); ficam **fora do git** (`producao/som/biblioteca/`), com SHA-256 no registro, e são rebaixados por `buscar_freesound.py --restaurar`.',
     'Nada foi sintetizado. Nenhum áudio do YouTube. Nenhum crédito pago. Mixkit e Pixabay não foram usados nesta versão.', '',
     '## Usadas', '', '| Papel | Id | Título | Autor | Licença | URL | SHA-256 (MP3) |', '|---|---|---|---|---|---|---|']
for papel, g in G.items():
    if papel in ('_nota', 'recusadas'): continue
    sid = (g['arquivo'].split('/')[-1].split('.')[0]).replace('musica_810857_v7_auto', '810857').replace('musica_810857_v7', '810857')
    r = reg.get(sid, {})
    L.append(f"| {papel} | {sid} | {r.get('titulo','')} | {r.get('autor','')} | {r.get('licenca','')} | {r.get('url_pagina','')} | `{r.get('sha256','')[:16]}…` |")
L += ['', '## Recusadas (com o motivo)', '', '| Id | Título | Motivo |', '|---|---|---|']
for sid, mot in G['recusadas'].items():
    L.append(f"| {sid} | {reg.get(sid, {}).get('titulo', '')} | {mot} |")
L += ['', f"Registro completo (todas as {len(reg)} gravações baixadas na busca, com etiquetas e URL): `producao/som/registro_sfx.json`.",
      'Conferência técnica: `producao/som/conferencia_gravacoes.json` (saturação, dinâmica, tom), `fundo_evento.py` (evento × fundo ≥ 45 dB) e o detector de cliques.',
      '', '**Narração:** o MP3 original continua fora do git, inalterado (SHA-256 `3e5b3542…cd27`); nenhuma voz nova gerada.']
open(os.path.join(EP, 'docs', 'v7', 'fontes_e_licencas.md'), 'w', encoding='utf-8').write('\n'.join(L) + '\n'); print('ok')
