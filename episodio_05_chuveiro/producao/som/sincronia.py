#!/usr/bin/env python3
"""EP05 v8 — direção sonora sincronizada com a ANIMAÇÃO (Manual A5 v2/v2.2). Os instantes vêm de eventos.py e do storyboard
resolvido (partituras e estados), nunca digitados à mão: se a animação mudar, os sons mudam junto.

  python3 sincronia.py --gerar      grava mix_v8.json e mix.json (= v8) e prepara os sons curtos (som/curtos/*.flac)
  python3 sincronia.py --conferir   sai com código 1 se mix.json estiver dessincronizado da animação (camada 2)

v8 (pedido do proprietário): UMA mixagem consolidada.
- ÁGUA POR DECISÃO DE DIREÇÃO, não por vazão: a existência de vazão no modelo não põe água na mixagem. Entra só onde a imagem
  mostra o chuveiro despejando água, o banho ou jatos caindo em algo (tabela AGUA abaixo, plano a plano, com o motivo). Cortes
  técnicos, escala atômica, comparação sem recipientes e o quadro ficam com música e narração.
- Choque: alternativa C dos testes (choque_testes.py), sempre um DEFEITO (só P01 e a lembrança P25).
- Sons novos com função: a tampa deslizando nas revelações (P05, P30), os recipientes enchendo (P19–P20).
- Sons curtos (< 0,4 s: contatos, seletor): a loudness integrada (BS.1770, blocos de 400 ms) não mede um som mais curto que o
  bloco (o ebur128 devolve ≈ −70 LUFS) e o montar.py calculava um ganho dezenas de dB alto demais, corrigido só pelo teto de
  mascaramento. Correção LOCAL do EP05 (a infra não muda): cada som curto é recortado com os seus fades e completado com
  silêncio até 0,6 s (som/curtos/<id>.flac); a loudness passa a ser a do bloco de 400 ms que contém o evento (a loudness
  momentânea do acontecimento), e a regra de perspectiva volta a valer. O mascaramento continua como segundo teto.
Gravações: registro_sfx.json (Freesound CC0, licença conferida na página de cada som), conferencia_gravacoes.json, escolhas.json.
Histórico: historico/sincronia_v7.py (variantes A/B/C)."""
import json, os, subprocess, sys
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
EV = json.load(open(os.path.join(AQUI, 'eventos.json'), encoding='utf-8'))
B = 'som/biblioteca/'
SBR = json.load(open(os.path.join(os.path.dirname(AQUI), 'storyboard_resolvido.json'), encoding='utf-8'))
FIM_EP = SBR['duracao_s']
G = json.load(open(os.path.join(AQUI, 'escolhas.json'), encoding='utf-8'))
RECUSADAS = G.get('recusadas', {})
PL = {p['id']: p for p in SBR['planos']}

# margem de mascaramento própria (Manual A5, camada 4: nenhuma palavra < 10 dB acima do resto), só para os efeitos que a
# medição por palavra apontou; os demais em 12 dB
MARGEM = {'choque_P01': 0.0, 'agua_P16_cheia': 20.0, 'agua_P23': 21.0, 'agua_P30': 20.0, 'registro_P06': 18.0, 'passos_banhista': 27.0}

# ------------------------------------------------------------------------- água: decisão por plano (o que a imagem mostra)
# (incluir, nível: 'perto' | 'fundo' | 'lembranca', recorte: None | ('ate', t) | ('curto', dur), motivo)
AGUA = {
    'P01': (True, 'perto', None, 'banho mostrado; o choque acontece dentro do banho'),
    'P02': (True, 'perto', None, 'o jato é o assunto do plano («Água e eletricidade»)'),
    'P03': (True, 'fundo', None, 'mesma cena, chuveiro ligado atrás dele: continuidade da cena, mais baixo (perspectiva)'),
    'P04': (True, 'perto', None, 'a mão entra no jato'),
    'P05': (True, 'perto', ('ate', 17.4), 'a câmera vai ao chuveiro e o foco passa para o interior: a água sai em fade'),
    'P06': (True, 'fundo', ('curto', 1.3), 'consequência do registro aberto: só o começo da água (fora de quadro), encerrado no corte técnico'),
    'P16': (True, 'perto', None, 'o banho volta a ser mostrado; a vazão diminui na imagem'),
    'P23': (True, 'perto', None, 'a água para quando o registro fecha (o som some junto)'),
    'P25': (True, 'lembranca', None, 'lembrança do banho do início, mais distante'),
    'P29': (True, 'perto', None, 'banho tranquilo mostrado'),
    'P30': (True, 'perto', None, 'o chuveiro despejando água em quadro'),
    'P31': (True, 'fundo', None, 'ele continua no banho (água em quadro atrás dele)'),
    'P32': (True, 'fundo', None, 'banho feliz até o escurecimento'),
}
SEM_AGUA = 'cortes técnicos, escala atômica, comparação sem recipientes, quadro e o chuveiro desligado: música e narração bastam (pedido do proprietário, v8)'


def ef(**k):
    base = dict(fade_ms=200, distancia_m=2.4, teto_abaixo_da_voz_lu=20, margem_mascara_db=12.0)
    base.update(k)
    if base.get('id') in MARGEM: base['margem_mascara_db'] = MARGEM[base['id']]
    return base


def curto(nome, arquivo, ini, dur, fi=0.005, fo=0.12, total=0.6):
    """som curto recortado (com fades) e completado com silêncio até `total` s: som/curtos/<nome>.flac (fora do git; refeito por --gerar)."""
    return dict(arquivo=f'som/curtos/{nome}.flac', dur_s=total, fonte=dict(arquivo=arquivo, ini=ini, dur=dur, fi=fi, fo=fo, total=total))


def preparar_curtos(curtos):
    os.makedirs(os.path.join(AQUI, 'curtos'), exist_ok=True)
    for c in curtos:
        f = c['fonte']; src = os.path.join(os.path.dirname(AQUI), f['arquivo']); dst = os.path.join(os.path.dirname(AQUI), c['arquivo'])
        af = f"afade=t=in:d={f['fi']},afade=t=out:st={f['dur'] - f['fo']:.3f}:d={f['fo']},apad=whole_dur={f['total']}"
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(f['ini']), '-t', str(f['dur']), '-i', src, '-af', af, '-ac', '1', '-ar', '48000', dst], check=True)


def chaves(p, k):
    return (p.get('estado') or {}).get(k) or []


def gerar():
    E, CUR = [], []
    # ---------- água do chuveiro (decisão por plano) ----------
    ag = G['agua']; arq = B + ag['arquivo']; ofs = ag['trechos']; k = 0
    for a in EV['agua']:
        dec = AGUA.get(a['plano'])
        if not dec or not dec[0]: continue
        _, niv, rec, motivo = dec
        vz = a['vazao']; t_on = [t for t, v in vz if v > 0.01]
        if not t_on: continue
        ini, fim = max(a['t0'], t_on[0]), min(a['t1'], t_on[-1] + 0.1)
        abre = any(v < 0.01 for t, v in vz[:2]); fecha = vz[-1][1] < 0.01
        ini_c = ini if abre else max(0.0, ini - 0.3); fim_c = fim if fecha else fim + 0.6
        ultimo = a['t1'] >= FIM_EP - 0.05
        if ultimo: fim_c = FIM_EP - 0.12
        fo = (int(1000 * min(1.2, max(0.4, fim - ini_c - 1))) if fecha else (1500 if ultimo else 1200))
        if rec and rec[0] == 'ate': fim_c = rec[1]; fo = 1500
        if rec and rec[0] == 'curto': fim_c = ini_c + rec[1]; fo = 700
        d = a['dist_m'] * {'perto': 1.0, 'fundo': 1.5, 'lembranca': 1.8}[niv]
        teto = 22 + {'perto': 0, 'fundo': 3, 'lembranca': 3}[niv]
        o = ofs[k % len(ofs)]; k += 1
        mud = [(t, v) for t, v in vz if 0.01 < v < 0.99 * max(v for _, v in vz)] if a['plano'] == 'P16' else []
        base = dict(plano=a['plano'], decisao=motivo)
        if mud:
            tm, tm2 = mud[0][0], mud[-1][0]
            E.append(ef(id=f"agua_{a['plano']}_cheia", arquivo=arq, ini_s=o, dur_s=round(tm2 - ini_c, 3), instante_s=round(ini_c, 3), fade_in_ms=800, fade_out_ms=int((tm2 - tm) * 1000),
                        distancia_m=d, teto_abaixo_da_voz_lu=teto, fonte_fisica='água do chuveiro (vazão cheia)', acao='banho; ele vai diminuir a vazão',
                        sincronia='estado.vazao do plano (queda entre o início e o fim do giro do registro)', justificativa=motivo, **base))
            o2 = ofs[k % len(ofs)]; k += 1
            E.append(ef(id=f"agua_{a['plano']}_reduzida", arquivo=arq, ini_s=o2, dur_s=round(fim_c - tm, 3), instante_s=round(tm, 3), fade_in_ms=int((tm2 - tm) * 1000), fade_out_ms=1200,
                        distancia_m=round(d / 0.67, 2), teto_abaixo_da_voz_lu=teto + 3.5, fonte_fisica='água do chuveiro (vazão 45 %)', acao='vazão diminuída',
                        sincronia='estado.vazao (0,45) a partir do giro do registro', justificativa='menos água, som mais baixo (−3,5 dB)', **base))
            continue
        E.append(ef(id=f"agua_{a['plano']}", arquivo=arq, ini_s=o, dur_s=round(fim_c - ini_c, 3), instante_s=round(ini_c, 3),
                    fade_in_ms=int(1000 * (min(0.76, ini - a['t0'] + 0.76) if abre else 0.8)), fade_out_ms=fo,
                    distancia_m=round(d, 2), teto_abaixo_da_voz_lu=teto, fonte_fisica='água do chuveiro', acao='chuveiro ligado em quadro' + (' (abre com o registro)' if abre else '') + (' (fecha com o registro)' if fecha else ''),
                    sincronia='estado.vazao do plano > 0, recortado pela decisão de direção', justificativa=motivo, **base))
    # ---------- recipientes enchendo (P19–P20): jatos caindo dentro de algo, na imagem ----------
    R = PL.get('P19', {}).get('recipientes')
    if R and 'enchimento' in G:
        en = G['enchimento']; dur = round(R['t_fim'] - R['t_ini'] - 1.2, 3)
        E.append(ef(id='enchimento_P19', arquivo=B + en['arquivo'], ini_s=en['trechos'][0], dur_s=dur, instante_s=R['t_ini'], fade_in_ms=250, fade_out_ms=1500,
                    distancia_m=3.2, teto_abaixo_da_voz_lu=24, plano='P19–P20', fonte_fisica='jatos caindo em dois recipientes',
                    acao='os recipientes enchem (mesmo tempo, vazões 4 e 8 L/min)', sincronia='recipientes.t_ini (corte para P19) até a câmera deixar os recipientes no P20',
                    justificativa='a água caindo nos recipientes é a demonstração mostrada', decisao='jatos atingindo uma superfície mostrada'))
    # ---------- tampa: a metade da frente desliza nas revelações (estado raioX sobe ou desce) ----------
    if 'tampa' in G:
        tp = G['tampa']; n = 0
        for pid in ('P05', 'P30'):
            ch = chaves(PL[pid], 'raioX')
            for (t0, a), (t1, b) in zip(ch, ch[1:]):
                if abs(b - a) < 0.2: continue
                E.append(ef(id=f"tampa_{pid}_{n}", arquivo=B + tp['arquivo'], ini_s=tp['trechos'][0], dur_s=min(tp['dur_s'], round(t1 - t0, 3)), instante_s=round(t0, 3),
                            fade_in_ms=40, fade_out_ms=400, distancia_m=2.0, teto_abaixo_da_voz_lu=24, plano=pid, fonte_fisica='carcaça plástica deslizando',
                            acao='a metade da frente ' + ('sai (revela o interior)' if b > a else 'volta (fecha)'), sincronia='estado.raioX: início do deslizamento',
                            justificativa='revelação mostrada; discreta', decisao='movimento de peça mostrado')); n += 1
    # ---------- registro: giro da manopla (abrir, diminuir, fechar) ----------
    rg = G['registro']
    for j, r in enumerate(EV['registro']):
        dur = r['fim'] - r['ini']; o = rg['trechos'][j % len(rg['trechos'])]
        E.append(ef(id=f"registro_{r['plano']}", arquivo=B + rg['arquivo'], ini_s=o, dur_s=round(dur + 0.25, 3), instante_s=r['ini'], fade_in_ms=40, fade_out_ms=250,
                    distancia_m=r['dist_m'], teto_abaixo_da_voz_lu=18, plano=r['plano'], fonte_fisica='manopla do registro (metal/plástico)',
                    acao={1: 'abre o registro', 0: 'fecha o registro'}.get(r['para'], 'diminui a vazão'), sincronia='estado.registro: início do giro da manopla (a mão já em contato)',
                    justificativa='ação mostrada em close; som curto e próximo', decisao='ação mostrada'))
    # ---------- choque (DEFEITO; P01 e a lembrança P25): alternativa C ----------
    ch = G['choque']
    for c in EV['choque']:
        E.append(ef(id=f"choque_{c['plano']}", arquivo='som/' + ch['arquivo'], ini_s=0.0, dur_s=ch['dur_s'], instante_s=c['t'], fade_in_ms=2, fade_out_ms=60,
                    distancia_m=round(c['dist_m'] * (1.8 if c['retomada'] else 1.0), 2), teto_abaixo_da_voz_lu=(9 if not c['retomada'] else 19), plano=c['plano'],
                    fonte_fisica='curto-circuito real (aparelho doméstico) + faíscas reais', acao='choque ao tocar o registro (DEFEITO)' + (' — lembrança' if c['retomada'] else ''),
                    sincronia='partitura.choque: o ataque cai no início da contração do corpo', justificativa='dramatização breve de uma falha elétrica; nunca no funcionamento normal',
                    decisao='susto do gancho'))
    # ---------- passos ----------
    for quem, chv in (('banhista', 'passos_descalco'), ('eletricista', 'passos_sapato')):
        ps = [p for p in EV['passos'] if p['quem'] == quem]
        if not ps or chv not in G: continue
        gp = G[chv]; d = sum(p['dist_m'] for p in ps) / len(ps)
        E.append(ef(id=f'passos_{quem}', arquivo=B + gp['arquivo'], amostras=gp['trechos'], dur_s=gp.get('dur_s', 0.35), instantes=[round(p['t'] - gp.get('antes', 0.04), 3) for p in ps],
                    fade_in_ms=5, fade_out_ms=180, fade_ms=15, distancia_m=round(d, 2), teto_abaixo_da_voz_lu=21, plano=', '.join(sorted({p['plano'] for p in ps})),
                    fonte_fisica='pé ' + ('descalço no piso molhado' if quem == 'banhista' else 'calçado no piso'), acao='passos da animação',
                    sincronia='pouso de cada pé (fim de cada passo da partitura)', justificativa='movimento mostrado; discreto', decisao='ação mostrada'))
    # ---------- contatos elétricos (som curto: nivelado pelo bloco de 400 ms) ----------
    ct = G['contatos']
    for c in EV['contatos']:
        cu = curto(f"contatos_{c['plano']}", B + ct['arquivo'], ct['trechos'][0 if c['fecham'] else -1], ct.get('dur_s', 0.22), fo=0.12); CUR.append(cu)
        E.append(ef(id=f"contatos_{c['plano']}", arquivo=cu['arquivo'], ini_s=0.0, dur_s=cu['dur_s'], instante_s=round(c['t'] - ct.get('antes', 0.02), 3),
                    fade_in_ms=2, fade_out_ms=20, distancia_m=3.0, teto_abaixo_da_voz_lu=20, plano=c['plano'], fonte_fisica='ponte de contato encostando/afastando dos contatos fixos',
                    acao='contatos ' + ('fecham' if c['fecham'] else 'abrem'), sincronia='def cruza o limiar de contato (0,85) — mesma regra da física',
                    justificativa='o clique real de um contato mecânico; sem faísca (funcionamento normal)', decisao='peça em close', som_curto=cu['fonte']))
    # ---------- seletor (som curto) ----------
    sl = G['seletor']
    for s in EV['seletor']:
        cu = curto(f"seletor_{s['para']}", B + sl['arquivo'], sl['trechos'][0], sl.get('dur_s', 0.2), fo=0.1); CUR.append(cu)
        E.append(ef(id=f"seletor_{s['para']}", arquivo=cu['arquivo'], ini_s=0.0, dur_s=cu['dur_s'], instante_s=round(s['t'] - sl.get('antes', 0.02), 3),
                    fade_in_ms=2, fade_out_ms=20, distancia_m=3.0, teto_abaixo_da_voz_lu=20, plano=s['plano'], fonte_fisica='alavanca do seletor (plástico) encaixando na posição',
                    acao=f"seletor vai para {s['para']}", sincronia='estado.seletor: fim do movimento (encaixe)', justificativa='a mudança de posição é o assunto do plano', decisao='peça em close', som_curto=cu['fonte']))
    # ---------- toalha ----------
    tw = G['toalha']; tws = []
    for w in EV['toalha']:
        if tws and w['plano'] == tws[-1]['plano'] and w['t'] - tws[-1]['t'] < 0.3: tws[-1] = dict(tws[-1], dur=max(tws[-1]['dur'], w['t'] - tws[-1]['t'] + w['dur'])); continue
        tws.append(w)
    for j, w in enumerate(tws):
        E.append(ef(id=f"toalha_{w['plano']}_{j}", arquivo=B + tw['arquivo'], ini_s=tw['trechos'][j % len(tw['trechos'])], dur_s=round(w['dur'] + 0.2, 3), instante_s=w['t'],
                    fade_in_ms=60, fade_out_ms=250, distancia_m=2.6, teto_abaixo_da_voz_lu=23, plano=w['plano'], fonte_fisica='toalha nos ombros', acao='gesto com a toalha',
                    sincronia='chave de mão da partitura (início do gesto)', justificativa='movimento mostrado; muito discreto', decisao='ação mostrada'))
    # ---------- gotas depois que o registro FECHA (só enquanto o banheiro está em quadro) ----------
    gt = G['gotas']
    for r in EV['registro']:
        if r['para'] == 0:
            fimp = PL[r['plano']]['t1']; dur = round(min(gt['dur_s'], fimp + 0.5 - (r['fim'] - 0.1)), 3)
            E.append(ef(id=f"gotas_{r['plano']}", arquivo=B + gt['arquivo'], ini_s=gt['trechos'][0], dur_s=dur, instante_s=round(r['fim'] - 0.1, 3), fade_in_ms=200, fade_out_ms=500,
                        distancia_m=2.4, teto_abaixo_da_voz_lu=24, plano=r['plano'], fonte_fisica='gotas do espalhador no piso', acao='o chuveiro goteja depois de fechado',
                        sincronia='fim do giro do registro; termina no corte para o interior', justificativa='consequência física do fechamento; curta', decisao='consequência mostrada'))
    for e in E: e['gerado'] = True
    mus = G['musica']
    musica = dict(arquivo=mus['arquivo'], inicio_s=mus['inicio_s'], db=mus['db'], abaixa_banda_voz_db=mus['abaixa_banda_voz_db'], fade_in_ms=mus['fade_in_ms'], fade_out_ms=mus['fade_out_ms'],
                  segura_pausa_s=mus.get('segura_pausa_s', 0.3), funcao=mus['funcao'])
    return dict(_nota='EP05 v8 — mixagem consolidada. Gerado por som/sincronia.py a partir de som/eventos.json, do storyboard resolvido e de som/escolhas.json. NÃO editar à mão.',
                variante='v8', voz=dict(db=0.0, funcao='narração original (ElevenLabs, voz Will), sem alteração'), musica=musica, efeitos=E, curva_fade='cosseno',
                direcao_agua=dict(com_agua={p: d[3] for p, d in AGUA.items()}, sem_agua=SEM_AGUA),
                fora_de_proposito='sem whoosh, riser, impacto, pop/ding, grave sintético, ruído de fundo permanente; nada sintetizado; sem som para fenômenos microscópicos (Joule, elétrons) nem para a deformação do diafragma (inaudível)',
                recusadas=RECUSADAS), CUR


def chave(e): return (e['id'], e.get('instante_s'), tuple(e.get('instantes', [])))


if __name__ == '__main__':
    if '--gerar' in sys.argv:
        m, cur = gerar(); preparar_curtos(cur)
        for f in ('mix_v8.json', 'mix.json'): json.dump(m, open(os.path.join(AQUI, f), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        print('mix_v8.json e mix.json gravados;', len(m['efeitos']), 'efeitos;', len(cur), 'sons curtos preparados')
    elif '--conferir' in sys.argv:
        subprocess.run([sys.executable, os.path.join(AQUI, 'eventos.py')], capture_output=True)
        EV.update(json.load(open(os.path.join(AQUI, 'eventos.json'), encoding='utf-8')))
        atual = json.load(open(os.path.join(AQUI, 'mix.json'), encoding='utf-8'))
        esperado = {chave(e) for e in gerar()[0]['efeitos']}; tem = {chave(e) for e in atual['efeitos'] if e.get('gerado')}
        falta, sobra = esperado - tem, tem - esperado
        n_passos = sum(len(e.get('instantes', [])) for e in atual['efeitos'])
        print(json.dumps(dict(ok=not falta and not sobra, efeitos=len(atual['efeitos']), passos=n_passos, faltam=[f[0] for f in falta], sobram=[s[0] for s in sobra]), ensure_ascii=False))
        sys.exit(0 if not falta and not sobra else 1)
