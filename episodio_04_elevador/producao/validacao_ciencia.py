"""Validação científica das cenas NOVAS do EP04 completo (bancada didática, guincho, forças, energia, viagens).

Duas camadas:
  1. storyboard.json × ciencia/modelo.json: cada seta, rótulo de massa/força, carga e viagem é conferido contra o modelo
     (nada de número digitado à mão: tudo tem de bater com m·g dos valores do modelo).
  2. quadros renderizados: o motor registra o início e o fim de cada seta na tela (caixas 'seta:<N>N'); medimos o
     comprimento em pixels e conferimos que setas do MESMO plano têm comprimentos proporcionais às forças (mesma escala).

Uso (na pasta infra_v2):  python3 ../episodio_04_elevador/producao/validacao_ciencia.py [--sem-render]
Saída: producao/saida/validacao_ciencia.json + resumo no terminal. Código de saída 1 se algum item falhar.
"""
import json, os, re, subprocess, sys, tempfile

AQUI = os.path.dirname(os.path.abspath(__file__))
R = os.path.dirname(AQUI)
INFRA = os.path.normpath(os.path.join(R, '..', 'infra_v2'))
mod = json.load(open(f'{R}/ciencia/modelo.json', encoding='utf-8'))
sb = json.load(open(f'{AQUI}/storyboard.json', encoding='utf-8'))
sbr = json.load(open(f'{AQUI}/storyboard_resolvido.json', encoding='utf-8'))
V = {k: v['v'] for k, v in mod['valores'].items()}
G, M_CAB, M_CP = V['g'], V['m_cabine'], V['m_contrapeso']
PALETE = 400.0
ESCALA = 2.0 / 17658                      # m por N (bancada.js)
itens = []


def item(nome, ok, det=''):
    itens.append({'item': nome, 'ok': bool(ok), 'detalhe': det})


def kg_de(txt):
    m = re.fullmatch(r'\+?\s*([\d.]+) kg( a mais)?', txt.strip())
    return float(m.group(1).replace('.', '')) if m else None


def n_de(txt):
    m = re.fullmatch(r'([\d.]+) N', txt.strip())
    return float(m.group(1).replace('.', '')) if m else None


# ---------------- camada 1: storyboard × modelo ----------------
bjs = open(f'{AQUI}/bancada.js', encoding='utf-8').read()
m = re.search(r"ESCALA_N = 2\.0 / (\d+)", bjs)
item('escala única das setas = 2,0 m ↔ 17.658 N (bancada.js)', m and int(m.group(1)) == round((M_CAB + V['m_carga_nominal']) * G), m.group(0) if m else 'não encontrada')
cor_res = re.search(r"COR_RESULTANTE = '(#[0-9a-f]+)'", bjs).group(1)
cor_en = re.search(r"COR_ENERGIA = '(#[0-9a-f]+)'", open(f'{AQUI}/cenas_extra.js', encoding='utf-8').read()).group(1)
item('força resultante com cor própria (≠ ciano da energia elétrica)', cor_res.lower() != cor_en.lower(), f'resultante {cor_res} × energia {cor_en}')

for p in sb['planos']:
    if p['cena'] != 'bancada':
        continue
    pid, B = p['id'], p['bancada']
    rigs = [dict(B, dy=0)] + B.get('empilhar', [])
    estado = []
    for r in rigs:
        n_pal = len(r.get('cargas', []))
        estado.append({'cab': M_CAB + PALETE * n_pal, 'cp': M_CP if r.get('contrapeso') else 0.0, 'guincho': bool(r.get('guincho'))})
    suf = lambda anc: (int(re.search(r'(\d)', anc.split('.')[0]).group(1)) - 1) if re.search(r'\d', anc.split('.')[0]) else 0
    # setas
    for i, s in enumerate(p.get('setas3d', [])):
        e = estado[suf(s['ancora'])]
        if s.get('dinamica') == 'aceleracao':
            mm = s['massa_movimento']; esp = e['cab'] + e['cp'] + V['inercia_eq']
            item(f'{pid} seta{i}: massa em movimento = cabine + carga + contrapeso + inércia_eq', abs(mm - esp) < 1e-6, f'{mm} kg × esperado {esp} kg')
            item(f'{pid} seta{i}: parcela constante = atrito do modelo', abs(s['forca'] - V['atrito']) < 1e-6, f"{s['forca']} N")
            item(f'{pid}: lados equilibrados durante o movimento (só inércia e perdas)', abs(e['cab'] - e['cp']) < 1e-6, f"cabine {e['cab']} × contrapeso {e['cp']}")
            mv = B['movimento']
            item(f'{pid}: aceleração e velocidade da bancada dentro dos limites do modelo', mv['a'] <= V['a_max'] and mv['v'] <= V['v_max'], f"a {mv['a']} ≤ {V['a_max']}, v {mv['v']} ≤ {V['v_max']}")
            continue
        alvo = s['ancora'].split('.')[0].rstrip('0123456789')
        if s['cor'] == 'resultante':
            esp_kg = abs(e['cab'] - e['cp'])
            lado_pesado = 'contrapeso' if e['cp'] > e['cab'] else 'cabine'
            item(f'{pid} seta{i} (resultante) = |cabine − contrapeso|', abs(s['massa_kg'] - esp_kg) < 1e-6, f"{s['massa_kg']} kg × {esp_kg} kg")
            item(f'{pid} seta{i} (resultante) aponta para baixo do lado mais pesado', s['dir'] == -1 and alvo == lado_pesado, f"{alvo}, dir {s['dir']}")
        elif alvo == 'cabine':
            item(f'{pid} seta{i}: peso da cabine = 1.000 kg + paletes a bordo', abs(s['massa_kg'] - e['cab']) < 1e-6 and s['dir'] == -1, f"{s['massa_kg']} × {e['cab']}")
        elif alvo == 'contrapeso':
            item(f'{pid} seta{i}: peso do contrapeso (presente na cena)', e['cp'] > 0 and abs(s['massa_kg'] - e['cp']) < 1e-6 and s['dir'] == -1, f"{s['massa_kg']} × {e['cp']}")
        item(f'{pid} seta{i}: força = massa × g', abs(s['forca'] - s['massa_kg'] * G) < 1e-6, f"{s['forca']} N")
    # rótulos de massa e força presos a setas ou à cabine
    setas = p.get('setas3d', [])
    for r in p.get('rotulos', []):
        kg, nn = kg_de(r['texto']), n_de(r['texto'])
        if kg is None and nn is None:
            continue
        anc = r['ancora']
        if anc.startswith('seta'):
            s = setas[int(re.match(r'seta(\d+)', anc).group(1))]
            ok = (kg is not None and abs(kg - s['massa_kg']) < 1e-6) or (nn is not None and abs(nn - round(s['forca'])) < 1e-6)
            item(f"{pid} rótulo '{r['texto']}' corresponde à seta {anc}", ok, f"seta {s['massa_kg']} kg / {s['forca']:.0f} N")
        elif r['texto'].strip().startswith('+'):
            n_pal = len(p.get('pessoas', [{}])[0].get('carrinho', {}).get('paletes', [])) if p.get('pessoas') else 0
            item(f"{pid} rótulo '{r['texto']}' = paletes entrando × 400 kg", abs(kg - PALETE * n_pal) < 1e-6, f'{n_pal} palete(s)')
        else:
            e = estado[0] if not anc.startswith('contrapeso') else None
            esp = e['cab'] if e else M_CP
            item(f"{pid} rótulo '{r['texto']}' = massa atual ({anc})", abs((kg if kg is not None else nn / G) - esp) < 1e-6, f'esperado {esp}')
    # guincho: visor = m·g em velocidade constante (sem contrapeso)
    for k, rg in enumerate(rigs):
        if rg.get('guincho'):
            mc = rg.get('massa_cabine', 1800)
            item(f'{pid} guincho[{k}]: massa no visor = cabine + paletes; sem contrapeso', abs(mc - estado[k]['cab']) < 1e-6 and not rg.get('contrapeso'), f'{mc} kg')
            if rg.get('movimento'):
                item(f'{pid} guincho[{k}]: subida em velocidade constante (visor = m·g = 17.658 N)', rg['movimento']['tipo'] == 'constante', rg['movimento']['tipo'])

# continuidade das cargas: a paleteira deixa as paletes exatamente onde o plano seguinte as mostra
P = {p['id']: p for p in sb['planos']}
for a, b in [('S15', 'S16'), ('S28', 'S29')]:
    pal = P[a]['pessoas'][0]['carrinho']['paletes']; fim = P[a]['pessoas'][0]['movs'][-1]['pontos'][-1]
    pos_fim = sorted(round(-z, 4) for z in pal)          # garfos apontam para −z: z local +0,31 → z mundo −0,31
    pos_b = sorted(round(c['pos'][1], 4) for c in P[b]['bancada'].get('cargas', []))
    item(f'continuidade {a}→{b}: paletes deixadas onde o plano seguinte as mostra', pos_fim == pos_b and abs(fim[0] - 0.8) < 1e-9 and abs(fim[1]) < 1e-9, f'{pos_fim} × {pos_b}')

# viagens no prédio: regeneração só quando a gravidade favorece; carga coerente
for pid in ['S33', 'S34', 'S35']:
    p = P[pid]; n = len(p.get('cargas_cabine') or []); v = p['cabine']['viagem']
    cab = M_CAB + PALETE * n
    item(f'{pid}: cabine cheia ({cab:.0f} kg > contrapeso) descendo → motor como gerador', cab > M_CP and v['sentido'] == -1, f'{n} paletes, sentido {v["sentido"]}')
for pid in ['S26', 'S39']:
    p = P[pid]; n = len(p.get('cargas_cabine') or []); v = p['cabine']['viagem']
    item(f'{pid}: cabine vazia ({M_CAB + PALETE * n:.0f} kg < contrapeso) subindo → gravidade favorece', M_CAB + PALETE * n < M_CP and v['sentido'] == 1, f'sentido {v["sentido"]}')
p = P['S31']; n = len(p.get('cargas_cabine') or [])
item('S31: cabine + 400 kg = contrapeso (equilíbrio)', abs(M_CAB + PALETE * n - M_CP) < 1e-6, f'{n} palete(s)')
txt_reg = ' '.join(' '.join(P[i].get('avisos') or []) + ' ' + ' '.join(r['texto'] for r in P[i].get('rotulos') or []) for i in ['S32', 'S34'])
item('regeneração mostrada como motor-gerador + inversor regenerativo', 'gerador' in txt_reg and 'inversor regenerativo' in txt_reg, txt_reg)

# ---------------- camada 2: comprimento das setas medido nos quadros ----------------
if '--sem-render' not in sys.argv:
    Q = {p['id']: p for p in sbr['planos']}
    alvo = [('S16', 0.95), ('S21', 0.95), ('S23', 0.95), ('S25', 0.95), ('S29', 0.95)]
    qs = [Q[i]['q0'] + int(f * Q[i]['quadros']) for i, f in alvo]
    with tempfile.TemporaryDirectory() as td:
        out = subprocess.run(['node', 'ferramentas/captura.mjs', 'quadros', 'projeto=/episodio_04_elevador/producao/&perfil=previa', td, ','.join(map(str, qs)), '-', 'png'],
                             cwd=INFRA, capture_output=True, text=True, timeout=900).stdout
    linhas = [json.loads(l) for l in out.splitlines() if l.startswith('{"q"')]
    for ln in linhas:
        st = [c for c in ln.get('caixas', []) if str(c.get('texto', '')).startswith('seta:')]
        med = [(float(c['texto'][5:-1]), c['y1'] - c['y0']) for c in st]
        if len(med) < 2:
            item(f"{ln['plano']} q{ln['q']}: setas medidas no quadro", len(med) >= 1, f'{len(med)} seta(s)')
            continue
        k_ref = max(range(len(med)), key=lambda k: med[k][0]); ref_f, ref_px = med[k_ref]
        for k, (f, px) in enumerate(med):
            if k == k_ref: continue
            esp = ref_px * f / ref_f; err = abs(px - esp) / esp
            item(f"{ln['plano']} q{ln['q']}: seta {f:.0f} N na mesma escala da de {ref_f:.0f} N (±4 %)", err <= 0.04, f'{px:.1f} px × esperado {esp:.1f} px (erro {err*100:.1f} %)')

ok = all(i['ok'] for i in itens)
os.makedirs(f'{AQUI}/saida', exist_ok=True)
json.dump({'ok': ok, 'total': len(itens), 'falhas': [i for i in itens if not i['ok']], 'itens': itens}, open(f'{AQUI}/saida/validacao_ciencia.json', 'w'), ensure_ascii=False, indent=1)
for i in itens:
    print(('OK   ' if i['ok'] else 'FALHA') + ' ' + i['item'] + ('' if i['ok'] and 'px' not in i['detalhe'] else '  → ' + i['detalhe']))
print(f"\n{sum(i['ok'] for i in itens)}/{len(itens)} itens aprovados")
sys.exit(0 if ok else 1)
