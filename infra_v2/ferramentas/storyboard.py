#!/usr/bin/env python3
"""Resolve e valida o storyboard estruturado: âncoras de palavra → tempos → quadros.

Regras do Manual de Produção aplicadas aqui (Parte A4):
  - UM só arredondamento tempo → índice: meio para cima, floor(x·fps + 0,5 + 1e−6). Nunca round() do Python.
  - Planos contíguos; cada palavra pertence a um plano; plano curto demais é erro.
  - Aviso quando a fronteira do plano cai a menos de 0,05 quadro de um meio quadro (a origem dos quadros repetidos do Ep. 02).
Uso: python storyboard.py <pasta_projeto>   →  grava <pasta>/storyboard_resolvido.json e imprime a tabela.
"""
import hashlib, json, math, os, sys

idx = lambda t, fps: math.floor(t * fps + 0.5 + 1e-6)


def resolver(pasta):
    sb = json.load(open(os.path.join(pasta, 'storyboard.json'), encoding='utf-8'))
    fps = sb['formato']['fps']
    pal = json.load(open(os.path.join(pasta, sb['voz']['palavras']), encoding='utf-8'))
    atraso = sb['voz'].get('atraso_s', 0.0)
    erros, avisos = [], []
    nrm = lambda w: ''.join(c for c in w.lower() if c.isalnum())
    planos = []
    for p in sb['planos']:
        a = p['inicio']
        occ = [i for i, w in enumerate(pal) if nrm(w['w']) == nrm(a['palavra'])]
        if len(occ) < a.get('ocorrencia', 1):
            erros.append(f"{p['id']}: âncora '{a['palavra']}' #{a.get('ocorrencia', 1)} não existe na narração"); continue
        i = occ[a.get('ocorrencia', 1) - 1]
        t = max(0.0, pal[i]['s'] + atraso - a.get('antes_s', 0.0)) if planos else 0.0
        planos.append(dict(p, palavra_idx=i, t0=t))
    fim = pal[-1]['e'] + atraso + sb['fim']['apos_ultima_palavra_s']
    n_total = idx(fim, fps)
    for p in planos:
        p['q0'] = idx(p['t0'], fps)
    for k, p in enumerate(planos):
        p['q1'] = planos[k + 1]['q0'] if k + 1 < len(planos) else n_total
        p['t1'] = p['q1'] / fps
        p['quadros'] = p['q1'] - p['q0']
        if p['quadros'] < 30:
            erros.append(f"{p['id']}: só {p['quadros']} quadros (< 1 s)")
        frac = (p['t0'] * fps) % 1
        if abs(frac - 0.5) < 0.05:
            avisos.append(f"{p['id']}: início a {frac:.3f} quadro — perto de meio quadro (conferido pela regra única de arredondamento)")
        ws = [w for w in pal if p['t0'] <= w['s'] + atraso < p['t1']]
        p['falas'] = ' '.join(w['w'] for w in ws)
    cobertas = sum(1 for w in pal if any(p['t0'] <= w['s'] + atraso < p['t1'] for p in planos))
    if cobertas != len(pal):
        erros.append(f'{len(pal) - cobertas} palavras fora de todos os planos')
    if any(planos[k]['q0'] >= planos[k + 1]['q0'] for k in range(len(planos) - 1)):
        erros.append('planos fora de ordem')
    h = hashlib.sha256(open(os.path.join(pasta, 'storyboard.json'), 'rb').read()).hexdigest()[:16]
    out = dict(projeto=sb['projeto'], fps=fps, quadros=n_total, duracao_s=n_total / fps, hash_storyboard=h,
               arredondamento='floor(t*fps+0.5+1e-6)', planos=planos, avisos=avisos, erros=erros,
               formato=sb['formato'], identidade=sb['identidade'], voz=sb['voz'], ciencia=sb['ciencia'],
               modulos=sb.get('modulos', []), validacao=sb.get('validacao', {}), revisao_usuario=sb.get('revisao_usuario'),
               **({'legendas': sb['legendas']} if 'legendas' in sb else {}))
    p = os.path.join(pasta, 'storyboard_resolvido.json')
    json.dump(out, open(p + '.tmp', 'w', encoding='utf-8'), ensure_ascii=False, indent=1); os.replace(p + '.tmp', p)
    return out


if __name__ == '__main__':
    r = resolver(sys.argv[1])
    for p in r['planos']:
        print(f"{p['id']}  {p['t0']:6.2f}–{p['t1']:6.2f} s  q{p['q0']:4d}–{p['q1'] - 1:4d} ({p['quadros']:3d})  {p['cena']:20s} | {p['falas']}")
    print(f"total {r['quadros']} quadros = {r['duracao_s']:.2f} s · hash {r['hash_storyboard']}")
    for a in r['avisos']: print('AVISO', a)
    for e in r['erros']: print('ERRO', e)
    sys.exit(1 if r['erros'] else 0)
