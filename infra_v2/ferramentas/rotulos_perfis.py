"""Rótulos na PRÉVIA × no DEFINITIVO: a prévia tem de prever o que o render final vai mostrar.

Por que existe (EP04, prévia v9): todas as conferências de texto rodavam só no perfil de prévia (540×960). No perfil
final (1080×1920) a fonte arredondada em pixels deixa o texto proporcionalmente mais largo; um rótulo que cabia à
direita com 2 px de folga na prévia trocava de lado no final e caía em cima de outro objeto (o "1.400 kg" do
contrapeso sobre a cabine no S31/S33 — a mesma classe do erro científico da v8). Nenhum teste via isso.

Regras, em quadros amostrados de todo plano com texto, renderizados nos DOIS perfis:
  1. cada rótulo fica do MESMO lado do ponto que aponta nos dois perfis;
  2. a posição do texto, em fração da tela, difere no máximo TOL_POS entre os perfis;
  3. no perfil FINAL: texto dentro da área segura, fora da faixa de legenda, sem sobreposição entre rótulos, e rótulo
     com folga vertical ≥ 1 % da altura em relação a um aviso que ele cruza na horizontal; texto que não cobre o
     próprio ponto que aponta;
  4. no perfil FINAL: rótulo com âncora num objeto registrado ('obj:<nome>') não cobre outro objeto registrado
     (> 15 % da área do texto) nem aponta para dentro dele. Quando o objeto registra 'partes' (caixa projetada de cada
     peça), a cobertura é medida sobre as partes: uma caixa única inclui o vazio entre peças finas (cabos) em close.

Uso (na pasta infra_v2):
  python3 ferramentas/rotulos_perfis.py <projeto> [--n 8] [--planos S31,S33] [--json saida.json]
  python3 ferramentas/rotulos_perfis.py --linhas previa.jsonl final.jsonl <projeto>   (reavaliar capturas já feitas)
Código de saída 1 se alguma regra falhar.
"""
import json, os, subprocess, sys, tempfile

INFRA = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOL_POS = 0.02          # fração da largura/altura da tela
COBRE_MAX = 0.15
FOLGA_AVISO = 0.01      # folga vertical mínima rótulo × aviso (fração da altura): as pílulas de fundo passam da caixa do texto
FOLGA_PONTO = 0.02      # texto que passa por cima do próprio ponto (na horizontal) fica a ≥ 2 % da altura dele


def capturar(proj_rel, perfil, qs):
    with tempfile.TemporaryDirectory() as td:
        out = subprocess.run(['node', 'ferramentas/captura.mjs', 'quadros', f'projeto=/{proj_rel}/&perfil={perfil}', td, ','.join(map(str, qs)), '-', 'png'],
                             cwd=INFRA, capture_output=True, text=True, timeout=7200).stdout
    return [json.loads(l) for l in out.splitlines() if l.startswith('{"q"')]


def dentro_obj(pt, o):
    """Ponto dentro do objeto: em alguma das partes registradas (ou na caixa geral, se o objeto não tiver partes)."""
    rs = o.get('partes') or [[o['x0'], o['x1'], o['y0'], o['y1']]]
    return any(r[0] <= pt[0] <= r[1] and r[2] <= pt[1] <= r[3] for r in rs)


def cobertura(c, o, nx=32, ny=8):
    """Fração da área do texto c que fica sobre o objeto o (amostragem em grade sobre as partes registradas)."""
    if not o.get('partes'):
        ix = max(0, min(c['x1'], o['x1']) - max(c['x0'], o['x0'])); iy = max(0, min(c['y1'], o['y1']) - max(c['y0'], o['y0']))
        return ix * iy / max(1e-6, (c['x1'] - c['x0']) * (c['y1'] - c['y0']))
    pts = [(c['x0'] + (i + 0.5) * (c['x1'] - c['x0']) / nx, c['y0'] + (j + 0.5) * (c['y1'] - c['y0']) / ny) for i in range(nx) for j in range(ny)]
    return sum(dentro_obj(p, o) for p in pts) / len(pts)


def chave(c):
    return (c.get('ancora') or '', c['texto'])


def avaliar(sbr, lin_p, lin_f, qs):
    F = sbr['formato']; AS, ZL = F['area_segura'], F['zona_legenda']
    Wp, Hp = F['previa'] if 'previa' in F else (F['largura'] / 2, F['altura'] / 2)
    Wf, Hf = F['largura'], F['altura']
    falhas = {k: [] for k in ('lado', 'posicao', 'area', 'sobre', 'aviso', 'ponto', 'objeto', 'captura')}
    if len(lin_p) != len(qs) or len(lin_f) != len(qs):
        falhas['captura'].append(f'prévia {len(lin_p)}, final {len(lin_f)} de {len(qs)} quadros')
    P = {l['q']: l for l in lin_p}; n_rot = n_cx = 0
    for lf in lin_f:
        lp = P.get(lf['q'])
        cf = [c for c in lf.get('caixas', []) if not c.get('objeto')]
        obj = {c['texto'][4:]: c for c in lf.get('caixas', []) if c.get('objeto')}
        tag = f"{lf['plano']} q{lf['q']}"
        # 3. área segura, faixa de legenda e sobreposição no FINAL (mesmas regras do validar.py, que roda na prévia)
        for c in cf:
            if c['alfa'] < 0.99: continue
            n_cx += 1
            if (c['x0'] < AS['x'][0] * Wf - 2 or c['x1'] > AS['x'][1] * Wf + 2 or c['y0'] < AS['y'][0] * Hf - 2 or c['y1'] > AS['y'][1] * Hf + 2
                    or (c['y1'] > ZL[0] * Hf and c['y0'] < ZL[1] * Hf)):
                falhas['area'].append(f"{tag} '{c['texto']}'")
        cs = [c for c in cf if c['alfa'] >= 0.3 and not c.get('aviso')]
        for a in range(len(cs)):
            for b in range(a + 1, len(cs)):
                A_, B_ = cs[a], cs[b]
                if min(A_['x1'], B_['x1']) - max(A_['x0'], B_['x0']) > 0 and min(A_['y1'], B_['y1']) - max(A_['y0'], B_['y0']) > 0:
                    falhas['sobre'].append(f"{tag} '{A_['texto']}' × '{B_['texto']}'")
        # 3b. rótulo × aviso no FINAL: a caixa registrada do aviso cobre só o texto, e a regra de sobreposição do validar.py
        #     deixa os avisos de fora — no S22/S23 a pílula do rótulo encostava na do aviso com folga 0 px
        avs = [c for c in cf if c.get('aviso') and c['alfa'] >= 0.3]
        for c in (c for c in cf if c.get('ancora') and c['alfa'] >= 0.3):
            for a_ in avs:
                if min(c['x1'], a_['x1']) - max(c['x0'], a_['x0']) <= 0: continue
                folga = max(a_['y0'] - c['y1'], c['y0'] - a_['y1'])
                if folga < FOLGA_AVISO * Hf:
                    falhas['aviso'].append(f"{tag} '{c['texto']}' × aviso '{a_['texto']}': folga {folga:.0f} px")
        # 3c. o texto não cobre o próprio ponto que aponta (sem espaço dos dois lados, o texto deslizava por cima dele: S34)
        for c in (c for c in cf if c.get('ancora') and c.get('ponto') and c['alfa'] >= 0.3):
            if c['x0'] <= c['ponto'][0] <= c['x1']:
                dist = max(c['y0'] - c['ponto'][1], c['ponto'][1] - c['y1'], 0)
                if dist < FOLGA_PONTO * Hf:
                    falhas['ponto'].append(f"{tag} '{c['texto']}' sobre o próprio ponto (distância {dist:.0f} px)")
        # 4. rótulo × outro objeto registrado, no FINAL
        for c in cf:
            if not c.get('ancora') or c['alfa'] < 0.5: continue
            meu = c['ancora'].split('.')[0]
            dentro = lambda b: dentro_obj(c['ponto'], b)
            for nome, o in obj.items():
                if nome == meu: continue
                # ponto dentro do OUTRO objeto: só é aceito quando também cai no próprio objeto e este é a cabine
                # (que fica na frente do contrapeso nos enquadramentos do poço) — mesma regra da validação científica
                if dentro(o) and not (meu == 'cabine' and meu in obj and dentro(obj[meu])):
                    falhas['objeto'].append(f"{tag} '{c['texto']}' aponta para dentro de '{nome}'")
                cob = cobertura(c, o)
                if cob > COBRE_MAX:
                    falhas['objeto'].append(f"{tag} '{c['texto']}' cobre {100 * cob:.0f} % de '{nome}'")
        # 1–2. mesmo lado e mesma posição relativa nos dois perfis
        if not lp: continue
        rp = {}
        for c in lp.get('caixas', []):
            if c.get('ancora') and not c.get('objeto'): rp.setdefault(chave(c), []).append(c)
        for c in cf:
            if not c.get('ancora') or c['alfa'] < 0.3: continue
            par = rp.get(chave(c))
            if not par: continue
            n_rot += 1; d = par.pop(0)
            lado_f = 1 if (c['x0'] + c['x1']) / 2 >= c['ponto'][0] else -1
            lado_p = 1 if (d['x0'] + d['x1']) / 2 >= d['ponto'][0] else -1
            if lado_f != lado_p:
                falhas['lado'].append(f"{tag} '{c['texto']}': prévia {'direita' if lado_p > 0 else 'esquerda'}, final {'direita' if lado_f > 0 else 'esquerda'}")
                continue
            dx = abs((c['x0'] + c['x1']) / 2 / Wf - (d['x0'] + d['x1']) / 2 / Wp); dy = abs((c['y0'] + c['y1']) / 2 / Hf - (d['y0'] + d['y1']) / 2 / Hp)
            if max(dx, dy) > TOL_POS:
                falhas['posicao'].append(f"{tag} '{c['texto']}': deslocado {100 * max(dx, dy):.1f} % da tela")
    return falhas, n_rot, n_cx


def main(argv):
    n, planos, saida, linhas = 8, None, None, None
    args = list(argv)
    if '--n' in args: i = args.index('--n'); n = int(args[i + 1]); del args[i:i + 2]
    if '--planos' in args: i = args.index('--planos'); planos = args[i + 1].split(','); del args[i:i + 2]
    if '--json' in args: i = args.index('--json'); saida = args[i + 1]; del args[i:i + 2]
    if '--linhas' in args: i = args.index('--linhas'); linhas = args[i + 1:i + 3]; del args[i:i + 3]
    proj = os.path.abspath(args[0])
    proj_rel = os.path.relpath(proj, os.path.dirname(INFRA))
    sbr = json.load(open(os.path.join(proj, 'storyboard_resolvido.json'), encoding='utf-8'))
    qs = sorted({p['q0'] + int(k / n * (p['quadros'] - 1)) for p in sbr['planos']
                 if (p.get('rotulos') or p.get('avisos')) and (not planos or p['id'] in planos) for k in range(n + 1)})
    if linhas:
        lin_p = [json.loads(l) for l in open(linhas[0])]; lin_f = [json.loads(l) for l in open(linhas[1])]
    else:
        lin_p = capturar(proj_rel, 'previa', qs); lin_f = capturar(proj_rel, 'final', qs)
    falhas, n_rot, n_cx = avaliar(sbr, lin_p, lin_f, qs)
    ok = not any(falhas.values())
    res = {'ok': ok, 'quadros': len(qs), 'rotulos_comparados': n_rot, 'caixas_final': n_cx,
           'falhas': {k: v for k, v in falhas.items() if v}}
    if saida:
        json.dump(dict(res, linhas_previa=lin_p, linhas_final=lin_f) if '--guardar' in argv else res, open(saida, 'w'), ensure_ascii=False, indent=1)
    print(json.dumps({k: (v if k != 'falhas' else {kk: [len(vv)] + vv[:6] for kk, vv in v.items()}) for k, v in res.items()}, ensure_ascii=False, indent=1))
    return 0 if ok else 1


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
