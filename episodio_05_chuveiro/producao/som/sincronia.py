#!/usr/bin/env python3
"""EP05 v7 — sonoplastia sincronizada com a ANIMAÇÃO (Manual A5 v2/v2.2). Os instantes vêm de eventos.py (derivados do
storyboard e das partituras), nunca digitados à mão: se a animação mudar, os sons mudam junto.

  python3 sincronia.py --gerar      grava mix_A.json, mix_B.json, mix_C.json (e mix.json = B, a referência recomendada)
  python3 sincronia.py --conferir   sai com código 1 se mix.json estiver dessincronizado da animação (camada 2)

Variantes (mesma imagem; só o som muda):
  A — narração + efeitos (sem música)
  B — narração + efeitos naturais discretos + música moderada   ← referência
  C — narração + efeitos mais presentes (tetos 4 LU mais altos) + música moderada; inteligibilidade mantida pela mesma
      margem de mascaramento (os efeitos que cobrem palavras são baixados pelo montar.py, efeito a efeito)
Gravações: registro_sfx.json (Freesound CC0, licença conferida na página de cada som) e conferencia_gravacoes.json
(saturação, fundo, tom). Recusadas com motivo em RECUSADAS."""
import json, os, subprocess, sys
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
EV = json.load(open(os.path.join(AQUI, 'eventos.json'), encoding='utf-8'))
B = 'som/biblioteca/'
FIM_EP = json.load(open(os.path.join(os.path.dirname(AQUI), 'storyboard_resolvido.json'), encoding='utf-8'))['duracao_s']          # relativo a producao/ (o projeto da infra_v2)

# ------------------------------------------------------------------------------------------------ gravações escolhidas
# (arquivo, trechos [início no arquivo, s], descrição). Escolha conferida por conferir_gravacoes.py e pela análise de ataques.
G = json.load(open(os.path.join(AQUI, 'escolhas.json'), encoding='utf-8'))
RECUSADAS = G.get('recusadas', {})

# margem de mascaramento própria (Manual A5, camada 4: nenhuma palavra < 10 dB acima do resto): só os efeitos que a
# medição por palavra apontou como causa de palavras mascaradas na v7 (inteligibilidade.py); os demais ficam em 12 dB
MARGEM = {'agua_P16_cheia': 18.0, 'agua_P22': 20.0, 'agua_P23': 21.0, 'agua_P30': 20.0, 'registro_P06': 18.0, 'passos_banhista': 25.0}

def ef(**k):
    base = dict(fade_ms=200, distancia_m=2.4, teto_abaixo_da_voz_lu=20, margem_mascara_db=12.0)
    base.update(k)
    if base.get('id') in MARGEM: base['margem_mascara_db'] = MARGEM[base['id']]
    return base

def gerar(variante):
    sobe = {'A': 0, 'B': 0, 'C': 4}[variante]          # C: efeitos mais presentes (tetos 4 LU mais altos)
    E = []
    # ---------- água do chuveiro (banheiro: fonte mostrada; corte/comparação: jatos mostrados, distante) ----------
    ag = G['agua']; arq = B + ag['arquivo']; ofs = ag['trechos']; k = 0
    for a in EV['agua']:
        vz = a['vazao']; t_on = [t for t, v in vz if v > 0.01]
        if not t_on: continue
        ini, fim = max(a['t0'], t_on[0]), min(a['t1'], t_on[-1] + 0.1)
        # cruza com a camada vizinha na troca de plano (Manual v2.2): entra 0,3 s antes (800 ms) e sai 0,6 s depois (1,2 s)
        abre = any(v < 0.01 for t, v in vz[:2]); fecha = vz[-1][1] < 0.01
        ini_c = ini if abre else max(0.0, ini - 0.3); fim_c = fim if fecha else fim + 0.6   # o vídeo começa em 0
        ultimo = a['t1'] >= FIM_EP - 0.05
        if ultimo: fim_c = FIM_EP - 0.12                                 # termina junto com o escurecimento final (silêncio no fim)
        dur = fim_c - ini_c
        d = a['dist_m'] * (1.6 if a['retomada'] else 1.0)                 # lembrança: mais distante (mais baixa)
        vmax = max(v for t, v in vz)
        # vazão parcial (P16 depois de "diminui"): menos água → mais longe na regra de perspectiva (−3,5 dB a 45 %)
        teto = {'banheiro': 22, 'corte': 26, 'comparacao': 26}[a['cena']] - sobe
        o = ofs[k % len(ofs)]; k += 1
        mud = [(t, v) for t, v in vz if 0.01 < v < 0.99 * vmax] if a['plano'] == 'P16' else []
        if mud:
            tm = mud[0][0]; tm2 = mud[-1][0]
            E.append(ef(id=f"agua_{a['plano']}_cheia", arquivo=arq, ini_s=o, dur_s=round(tm2 - ini_c, 3), instante_s=round(ini_c, 3), fade_in_ms=800, fade_out_ms=int((tm2 - tm) * 1000),
                        distancia_m=d, teto_abaixo_da_voz_lu=teto, plano=a['plano'], fonte_fisica='água do chuveiro (vazão cheia)', acao='banho; ele vai diminuir a vazão',
                        sincronia='estado.vazao do plano (queda entre o início e o fim do giro do registro)', justificativa='a fonte está na imagem'))
            o2 = ofs[k % len(ofs)]; k += 1
            E.append(ef(id=f"agua_{a['plano']}_reduzida", arquivo=arq, ini_s=o2, dur_s=round(fim_c - tm, 3), instante_s=round(tm, 3), fade_in_ms=int((tm2 - tm) * 1000), fade_out_ms=1200,
                        distancia_m=round(d / 0.67, 2), teto_abaixo_da_voz_lu=teto + 3.5, plano=a['plano'], fonte_fisica='água do chuveiro (vazão 45 %)', acao='vazão diminuída',
                        sincronia='estado.vazao (0,45) a partir do giro do registro', justificativa='menos água, som mais baixo (−3,5 dB)'))
            continue
        E.append(ef(id=f"agua_{a['plano']}", arquivo=arq, ini_s=o, dur_s=round(dur, 3), instante_s=round(ini_c, 3),
                    fade_in_ms=int(1000 * (min(0.76, ini - a['t0'] + 0.76) if abre else 0.8)), fade_out_ms=(int(1000 * min(1.2, max(0.4, fim - ini_c - 1))) if fecha else (1500 if ultimo else 1200)),
                    distancia_m=d, teto_abaixo_da_voz_lu=teto, plano=a['plano'], fonte_fisica='água do chuveiro' + (' (jatos do modelo em corte)' if a['cena'] != 'banheiro' else ''),
                    acao='chuveiro ligado' + (' (abre com o registro)' if abre else '') + (' (fecha com o registro)' if fecha else ''),
                    sincronia='estado.vazao/jatos do plano > 0 (início/fim seguem a abertura e o fechamento do registro)',
                    justificativa='a fonte está na imagem' + ('; distante e discreta no corte didático' if a['cena'] != 'banheiro' else '') + ('; lembrança mais baixa' if a['retomada'] else '')))
    # ---------- registro: giro da manopla (abrir, diminuir, fechar), no intervalo exato do giro ----------
    rg = G['registro']
    for j, r in enumerate(EV['registro']):
        dur = r['fim'] - r['ini']; o = rg['trechos'][j % len(rg['trechos'])]
        E.append(ef(id=f"registro_{r['plano']}", arquivo=B + rg['arquivo'], ini_s=o, dur_s=round(dur + 0.25, 3), instante_s=r['ini'], fade_in_ms=40, fade_out_ms=250,
                    distancia_m=r['dist_m'], teto_abaixo_da_voz_lu=18 - sobe, plano=r['plano'], fonte_fisica='manopla do registro (metal/plástico)',
                    acao={1: 'abre o registro', 0: 'fecha o registro'}.get(r['para'], 'diminui a vazão'), sincronia='estado.registro: início do giro da manopla (a mão já em contato)',
                    justificativa='ação mostrada em close; som curto e próximo'))
    # ---------- choque (dramatização breve do DEFEITO, só no prólogo e na sua retomada) ----------
    ch = G['choque']
    for c in EV['choque']:
        E.append(ef(id=f"choque_{c['plano']}", arquivo=B + ch['arquivo'], ini_s=ch['trechos'][0], dur_s=round(min(0.35, c['dur'] + 0.05), 3), instante_s=c['t'], fade_in_ms=5, fade_out_ms=160,
                    distancia_m=c['dist_m'] * (1.8 if c['retomada'] else 1.0), teto_abaixo_da_voz_lu=(16 if not c['retomada'] else 20) - sobe, plano=c['plano'],
                    fonte_fisica='faísca/estalo elétrico (gravação real)', acao='choque ao tocar o registro (DEFEITO)' + (' — lembrança' if c['retomada'] else ''),
                    sincronia='partitura.choque: instante da contração (retomada convertida para o tempo real a 0,75)',
                    justificativa='dramatização breve do incidente; nunca aparece no funcionamento normal'))
    # ---------- passos: pouso de cada pé (grupo por pessoa: mesmo nível para todos, Manual A5 v2) ----------
    for quem, chave in (('banhista', 'passos_descalco'), ('eletricista', 'passos_sapato')):
        ps = [p for p in EV['passos'] if p['quem'] == quem]
        if not ps or chave not in G: continue
        gp = G[chave]; d = sum(p['dist_m'] for p in ps) / len(ps)
        E.append(ef(id=f'passos_{quem}', arquivo=B + gp['arquivo'], amostras=gp['trechos'], dur_s=gp.get('dur_s', 0.35), instantes=[round(p['t'] - gp.get('antes', 0.04), 3) for p in ps],
                    fade_in_ms=5, fade_out_ms=180, fade_ms=15, distancia_m=round(d, 2), teto_abaixo_da_voz_lu=21 - sobe, plano=', '.join(sorted({p['plano'] for p in ps})),
                    fonte_fisica='pé ' + ('descalço no piso molhado' if quem == 'banhista' else 'calçado no piso'), acao='passos da animação',
                    sincronia='pouso de cada pé (fim de cada passo da partitura); o pico do passo cai no quadro do pouso', justificativa='movimento mostrado; discreto'))
    # ---------- contatos elétricos (clique discreto quando a ponte encosta / se afasta) ----------
    if 'contatos' in G:
        ct = G['contatos']
        for c in EV['contatos']:
            E.append(ef(id=f"contatos_{c['plano']}", arquivo=B + ct['arquivo'], ini_s=ct['trechos'][0 if c['fecham'] else -1], dur_s=ct.get('dur_s', 0.3), instante_s=round(c['t'] - ct.get('antes', 0.02), 3),
                        fade_in_ms=5, fade_out_ms=150, distancia_m=3.0, teto_abaixo_da_voz_lu=20 - sobe, plano=c['plano'], fonte_fisica='ponte de contato encostando/afastando dos contatos fixos',
                        acao='contatos ' + ('fecham' if c['fecham'] else 'abrem'), sincronia='def cruza o limiar de contato (0,85) — mesma regra da física',
                        justificativa='o clique real de um contato mecânico; discreto (sem faísca: funcionamento normal)'))
    # ---------- seletor (clique na chegada da alavanca a cada posição) ----------
    if 'seletor' in G:
        sl = G['seletor']
        for s in EV['seletor']:
            E.append(ef(id=f"seletor_{s['para']}", arquivo=B + sl['arquivo'], ini_s=sl['trechos'][0], dur_s=sl.get('dur_s', 0.25), instante_s=round(s['t'] - sl.get('antes', 0.02), 3),
                        fade_in_ms=5, fade_out_ms=120, distancia_m=3.0, teto_abaixo_da_voz_lu=20 - sobe, plano=s['plano'], fonte_fisica='alavanca do seletor (plástico) encaixando na posição',
                        acao=f"seletor vai para {s['para']}", sincronia='estado.seletor: fim do movimento (encaixe)', justificativa='a mudança de posição é o assunto do plano'))
    # ---------- toalha (gesto com a toalha nos ombros) ----------
    if 'toalha' in G:
        tw = G['toalha']
        tws = []
        for w in EV['toalha']:                                   # gestos das duas mãos a < 0,3 s = um só som de tecido
            if tws and w['plano'] == tws[-1]['plano'] and w['t'] - tws[-1]['t'] < 0.3: tws[-1] = dict(tws[-1], dur=max(tws[-1]['dur'], w['t'] - tws[-1]['t'] + w['dur'])); continue
            tws.append(w)
        for j, w in enumerate(tws):
            E.append(ef(id=f"toalha_{w['plano']}_{j}", arquivo=B + tw['arquivo'], ini_s=tw['trechos'][j % len(tw['trechos'])], dur_s=round(w['dur'] + 0.2, 3), instante_s=w['t'],
                        fade_in_ms=60, fade_out_ms=250, distancia_m=2.6, teto_abaixo_da_voz_lu=23 - sobe, plano=w['plano'], fonte_fisica='toalha nos ombros', acao='gesto com a toalha',
                        sincronia='chave de mão da partitura (início do gesto)', justificativa='movimento mostrado; muito discreto'))
    # ---------- gotas depois que o registro FECHA (o chuveiro ainda goteja) ----------
    if 'gotas' in G:
        gt = G['gotas']
        for r in EV['registro']:
            if r['para'] == 0:
                E.append(ef(id=f"gotas_{r['plano']}", arquivo=B + gt['arquivo'], ini_s=gt['trechos'][0], dur_s=gt['dur_s'], instante_s=round(r['fim'] - 0.1, 3), fade_in_ms=300, fade_out_ms=1400,
                            distancia_m=2.4, teto_abaixo_da_voz_lu=24 - sobe, plano=r['plano'] + '–P24', fonte_fisica='gotas do espalhador no piso', acao='o chuveiro goteja depois de fechado',
                            sincronia='fim do giro do registro (estado.registro chega a 0)', justificativa='consequência física do fechamento; discreta e curta'))
    for e in E: e['gerado'] = True
    mus = G.get('musica') if variante != 'A' else None
    musica = dict(arquivo=None, funcao='variante A: sem música') if not mus else dict(
        arquivo=mus['arquivo'], inicio_s=mus['inicio_s'], db=mus['db'], abaixa_banda_voz_db=mus['abaixa_banda_voz_db'], fade_in_ms=mus['fade_in_ms'], fade_out_ms=mus['fade_out_ms'],
        segura_pausa_s=mus.get('segura_pausa_s', 0.3), funcao=mus['funcao'])
    return dict(_nota=f'EP05 v7 — variante {variante}. Gerado por som/sincronia.py a partir de som/eventos.json (animação) e som/escolhas.json (gravações CC0 conferidas). NÃO editar à mão.',
                variante=variante, voz=dict(db=0.0, funcao='narração original (ElevenLabs, voz Will), sem alteração'), musica=musica, efeitos=E, curva_fade='cosseno',
                fora_de_proposito='sem whoosh, riser, impacto, pop/ding, grave sintético, ruído de fundo permanente; nada sintetizado; sem som para fenômenos microscópicos (Joule, elétrons) nem para a deformação do diafragma (inaudível)',
                recusadas=RECUSADAS)

def chave(e): return (e['id'], e.get('instante_s'), tuple(e.get('instantes', [])))

if __name__ == '__main__':
    if '--gerar' in sys.argv:
        for v in 'ABC':
            json.dump(gerar(v), open(os.path.join(AQUI, f'mix_{v}.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        json.dump(gerar('B'), open(os.path.join(AQUI, 'mix.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        print('mix_A/B/C.json e mix.json (= B) gravados;', len(gerar('B')['efeitos']), 'efeitos')
    elif '--conferir' in sys.argv:
        subprocess.run([sys.executable, os.path.join(AQUI, 'eventos.py')], capture_output=True)
        EV.update(json.load(open(os.path.join(AQUI, 'eventos.json'), encoding='utf-8')))
        atual = json.load(open(os.path.join(AQUI, 'mix.json'), encoding='utf-8')); var = atual.get('variante', 'B')
        esperado = {chave(e) for e in gerar(var)['efeitos']}; tem = {chave(e) for e in atual['efeitos'] if e.get('gerado')}
        falta, sobra = esperado - tem, tem - esperado
        n_passos = sum(len(e.get('instantes', [])) for e in atual['efeitos'])
        print(json.dumps(dict(ok=not falta and not sobra, efeitos=len(atual['efeitos']), passos=n_passos, faltam=[f[0] for f in falta], sobram=[s[0] for s in sobra]), ensure_ascii=False))
        sys.exit(0 if not falta and not sobra else 1)
