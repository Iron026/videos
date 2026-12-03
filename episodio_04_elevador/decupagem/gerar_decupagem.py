# Decupagem PRELIMINAR do EP04, ancorada em palavras (voz/palavras.json). Os tempos NÃO são digitados: cada plano
# declara (frase, palavra[, ocorrência na frase]) e o script resolve o instante real da fala.
# Saída: decupagem_preliminar.json + decupagem_preliminar.md (gravação atômica). Aponta planos fora da janela de 2–4 s.
import json, os, re, unicodedata

AQUI = os.path.dirname(os.path.abspath(__file__))
PAL = json.load(open(os.path.join(AQUI, '../voz/palavras.json'), encoding='utf-8'))
FR = json.load(open(os.path.join(AQUI, '../voz/frases.json'), encoding='utf-8'))
DUR = PAL['fonte_audio']['duracao_s']
norm = lambda s: re.sub(r'[^a-z0-9-]', '', unicodedata.normalize('NFKD', s.lower()).encode('ascii', 'ignore').decode())

# (ato, frase, palavra, ocorrência, estado de vista do modelo, plano, nota de som natural)
P = [
 (1, 0, 'Imagine', 1, 'hall/cabine', 'Hall do térreo, plano médio: portas abertas; duas pessoas e um carrinho com caixas entram na cabine.', 'passos, rodízio do carrinho'),
 (1, 0, 'até', 1, 'cabine → poço (contra-plongée)', 'Portas fecham; a câmera inclina pelo poço até o último andar: escala da altura.', 'porta deslizando'),
 (1, 1, 'Agora', 1, 'prédio em corte', 'Prédio em corte, vista externa: viagens sucessivas em tempo acelerado, indicado discretamente (×20).', 'ambiente urbano baixo'),
 (1, 2, 'Parece', 1, 'máquina (silhueta)', 'Casa de máquinas no escuro: só o contorno do motor, luz rasante — a expectativa de algo enorme.', 'zumbido elétrico grave e natural'),
 (2, 3, 'Mas', 1, 'hall → corte', 'Volta ao hall; a parede ao lado da porta se abre em corte e revela o poço.', '—'),
 (2, 4, 'Quando', 1, 'cabine em corte', 'Cabine em corte lateral com os passageiros: "elevador de tração".', 'motor em regime'),
 (2, 4, 'suspensa', 1, 'cabos (topo da cabine)', 'Do teto da cabine, os terminais e molas; a câmera sobe pelos 5 cabos.', 'cabos sob tensão (rangido sutil)'),
 (2, 4, 'polia', 1, 'polia e cabos → motor', 'Os cabos abraçam a polia motriz; a câmera corre pelo eixo até o motor sem engrenagem (freio aberto).', 'rolamento + clique do freio'),
 (2, 5, 'Mas', 1, 'máquina → cabos [PoC P1]', 'PoC P1: o olhar segue os cabos para a outra extremidade.', 'motor'),
 (3, 5, 'existe', 1, 'contrapeso [PoC P2]', 'PoC P2: descida junto aos cabos; revelação NA palavra "contrapeso" (26,62 s).', 'ambiente do poço'),
 (3, 7, 'Quando', 1, 'corte lateral [PoC P3]', 'PoC P3: cabine sobe, contrapeso desce; cruzamento.', 'passagem do contrapeso (ar deslocado, natural)'),
 (3, 7, 'Quando', 2, '3/4 [PoC P4]', 'PoC P4: viagem de descida, o contrapeso sobe atrás da cabine.', 'idem'),
 (3, 8, 'E', 1, 'prédio inteiro [PoC P5]', 'PoC P5: afastamento até o prédio inteiro em corte.', 'ambiente'),
 (4, 9, 'Para', 1, 'cabine isolada', 'Cabine isolada sobre fundo da identidade, vazia: rótulo "1 000 kg".', '—'),
 (4, 9, 'transportar', 1, 'cabine isolada', 'Carga entra (caixas em palete): "+ 800 kg".', 'caixas apoiadas no piso'),
 (4, 10, 'Com', 1, 'forças', 'Cabine cheia: um único vetor peso, "1 800 kg".', '—'),
 (4, 11, 'Sem', 1, 'experimento C1 (guincho/tambor)', 'Experimento C1 SEM contrapeso: guincho de tambor (tração por atrito não funciona sem contrapeso). Força 17 658 N.', 'motor forçado'),
 (4, 11, 'vencer', 1, 'máquina (esforço)', 'Close do motor/tambor: indicador de força alto; subida lenta.', 'motor forçado'),
 (4, 12, 'Agora', 1, 'contrapeso', 'O contrapeso entra pelo outro lado da polia.', 'chapas metálicas (contato discreto)'),
 (4, 12, 'quatrocentos', 1, 'contrapeso', 'Rótulo "1 400 kg" no contrapeso; os cabos ficam tensos dos dois lados.', 'tensão nos cabos'),
 (4, 13, 'compensa', 1, 'forças', 'Dois vetores opostos: 1 800 kg × 1 400 kg.', '—'),
 (4, 14, 'diferença', 1, 'comparação', 'Lado a lado: 1 800 kg sem contrapeso × 400 kg com contrapeso.', '—'),
 (4, 14, 'agora', 1, 'comparação (força)', '17 658 N × 3 924 N (mesma escala).', '—'),
 (5, 15, 'Mas', 1, 'cabine vazia', 'Portas abrem: cabine vazia.', 'porta'),
 (5, 16, 'contrapeso', 1, 'forças (inversão)', 'Vetores invertem: o contrapeso é o lado mais pesado (−3 924 N).', '—'),
 (5, 17, 'gravidade', 1, 'corte lateral', 'A cabine vazia tende a subir: o sistema "quer" andar sozinho.', 'tensão nos cabos'),
 (5, 18, 'controlar', 1, 'máquina/freio', 'Motor segura (torque contrário) e o freio está pronto; velocidade limitada.', 'motor em frenagem'),
 (5, 19, 'Quando', 1, 'cabine isolada', 'Entram 400 kg de carga.', 'caixas'),
 (5, 19, 'dois', 1, 'balança', 'Os dois lados equilibrados (≈ 0 N de desbalanço).', '—'),
 (5, 20, 'O', 1, 'sistema em movimento', 'O sistema acelera: só inércia e perdas mecânicas (força pequena, não nula).', 'motor leve'),
 (5, 20, 'mas', 1, 'corte lateral', 'Os dois lados lado a lado, equilibrados.', '—'),
 (6, 21, 'Alguns', 1, 'casa de máquinas', 'Quadro de comando com inversor regenerativo (porta aberta).', 'ventilação do quadro'),
 (6, 22, 'Quando', 1, 'corte lateral', 'Cabine cheia descendo / vazia subindo: a gravidade favorece o movimento.', 'motor em frenagem'),
 (6, 22, 'gerador', 1, 'recuperação de energia', 'O motor passa a gerador: fluxo de energia discreto do motor ao quadro.', 'zumbido do inversor'),
 (6, 22, 'eletricidade', 1, 'recuperação de energia', 'A energia segue pela eletrocalha até a instalação do prédio (parte dela, não toda).', '—'),
 (7, 23, 'Tudo', 1, 'hall', 'Dedo aperta o botão da botoeira do pavimento.', 'clique do botão'),
 (7, 23, 'espera', 1, 'hall', 'Pessoa espera; indicador de andar muda.', 'gongo de chegada (natural, de elevador)'),
 (7, 24, 'segredo', 1, 'prédio inteiro', 'Prédio inteiro em corte, sistema completo funcionando.', 'ambiente'),
 (7, 24, 'não', 1, 'polia e cabos', 'A polia com os dois lados pendurados: gravidade dos dois lados, não vencida.', 'rolamento da polia'),
 (7, 25, 'utilizar', 1, 'hall (enquadramento de abertura)', 'Volta ao enquadramento da abertura.', '—'),
 (7, 26, 'Gostou', 1, 'hall', 'Portas abrem: conclusão.', 'porta'),
 (8, 27, 'Curta', 1, 'hall + CTA', 'CTA discreto: ícone em "Curta"; nome do canal em "siga" (evento interno).', '—'),
 (8, 27, 'descobrir', 1, 'hall (fechamento)', 'Pessoas saem da cabine; o CTA permanece discreto; o vídeo termina com a fala, sem vinheta separada.', 'passos'),
]

# eventos dentro de um plano (mudança visual sem corte), também ancorados em palavra
EVENTOS_DEF = {'existe': [(6, 'contrapeso', 'revelação: luz de destaque + rótulo "contrapeso"')], 'Curta': [(27, 'siga', 'nome do canal')]}

def achar(fi, palavra, oc):
    ws = [w for w in PAL['palavras'] if w['frase'] == fi and norm(w['texto']) == norm(palavra)]
    if len(ws) < oc: raise SystemExit(f'âncora não encontrada: frase {fi} "{palavra}" #{oc}')
    return ws[oc - 1]

planos = []
for k, (ato, fi, pal, oc, est, desc, som) in enumerate(P):
    w = achar(fi, pal, oc)
    planos.append(dict(id=f'S{k + 1:02d}', ato=ato, ancora=dict(frase=fi, palavra=pal, ocorrencia=oc), ini=round(w['ini'], 3),
                       estado_vista=est, descricao=desc, som_natural=som, frase_texto=FR['frases'][fi]['texto']))
EVENTOS = {}
for p in planos:
    for fi, pal, txt in EVENTOS_DEF.get(p['ancora']['palavra'], []):
        EVENTOS[p['id']] = EVENTOS.get(p['id'], []) + [dict(t=round(achar(fi, pal, 1)['ini'], 3), ancora=pal, evento=txt)]
for a, b in zip(planos, planos[1:]): a['fim'] = b['ini']
planos[-1]['fim'] = round(DUR, 3)
for p in planos:
    p['dur'] = round(p['fim'] - p['ini'], 3)
    p['eventos_internos'] = EVENTOS.get(p['id'], [])
    p['janela_2_4s'] = 'ok' if 1.5 <= p['dur'] <= 4.0 else ('CURTO' if p['dur'] < 1.5 else ('LONGO (com evento interno)' if p['eventos_internos'] else 'LONGO'))
assert planos[0]['ini'] == 0.0 or planos[0]['ini'] < 0.3
fora = [p['id'] for p in planos if p['janela_2_4s'] not in ('ok', 'LONGO (com evento interno)')]
saida = dict(versao='preliminar-1', fonte=dict(palavras='../voz/palavras.json', sha256_audio=PAL['fonte_audio']['sha256']),
             duracao_s=DUR, n_planos=len(planos), fora_da_janela=fora,
             nota='Instantes = início real da palavra-âncora. Critério: nenhum trecho > 4 s sem mudança visual (corte OU evento interno ancorado); planos < 1,5 s marcados para revisão de ritmo.',
             planos=planos)
def gravar(f, txt):
    with open(f + '.tmp', 'w', encoding='utf-8') as h: h.write(txt)
    os.replace(f + '.tmp', f)
gravar(os.path.join(AQUI, 'decupagem_preliminar.json'), json.dumps(saida, ensure_ascii=False, indent=1))
L = ['# Decupagem preliminar — EP04 (gerada por `gerar_decupagem.py`; não editar à mão)', '',
     f'{len(planos)} planos em {DUR:.2f} s · média {DUR / len(planos):.2f} s · fora do critério (> 4 s sem evento, < 1,5 s): {", ".join(fora) or "nenhum"}', '',
     '| Plano | Ato | Início | Dur. | Âncora | Estado de vista | Plano | Som natural |', '|---|---|---|---|---|---|---|---|']
for p in planos:
    flag = '' if p['janela_2_4s'] == 'ok' else f" **{p['janela_2_4s']}**"
    ev = ''.join(f" · em {e['t']:.2f} s (“{e['ancora']}”): {e['evento']}" for e in p['eventos_internos'])
    L.append(f"| {p['id']} | {p['ato']} | {p['ini']:.2f} | {p['dur']:.2f}{flag} | “{p['ancora']['palavra']}” (frase {p['ancora']['frase'] + 1}) | {p['estado_vista']} | {p['descricao']}{ev} | {p['som_natural']} |")
gravar(os.path.join(AQUI, 'decupagem_preliminar.md'), '\n'.join(L) + '\n')
print(f'{len(planos)} planos; fora da janela: {fora}')
for p in planos: print(p['id'], p['ato'], f"{p['ini']:6.2f}", f"{p['dur']:5.2f}", p['janela_2_4s'], p['ancora']['palavra'])
