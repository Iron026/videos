#!/usr/bin/env python3
"""Render com checkpoints por quadro, retomada segura e verificação (infra v2).

Generaliza o mecanismo do Ep. 02 (episodio_02_geladeira/episodio/render_definitivo.py), sem as exceções de cada rodada:
  · manifesto por PLANO (<saida>/<plano>/_manifesto.json) com o registro do que gera a imagem: perfil resolvido,
    hash do motor (motor/src + index.html + versão do three), hash da entrada do plano no storyboard resolvido
    (e do plano anterior quando há fusão), hash de cenas.js e da física (curvas.json);
  · um quadro só é reaproveitado se o registro bater E o SHA-256 do arquivo conferir; arquivo corrompido, órfão
    (sem entrada no manifesto) ou obsoleto vai para _descartados/<data>/ — nunca é apagado;
  · gravação atômica (captura em _tmp → verificação → os.replace) e manifesto regravado a CADA quadro: matar o
    processo em qualquer instante perde no máximo o quadro em andamento;
  · um navegador novo por BLOCO (padrão 30 quadros): nada depende de um processo contínuo;
  · verificação de cada quadro: decodifica, tamanho mínimo, não-preto (fora das fusões de abertura/fim declaradas),
    semelhança com o quadro anterior do mesmo plano (escala grossa 32×56: correlação ≥ 0,93 OU diferença ≤ 6);
    reprovado → PARA, para investigação (nunca segue renderizando);
  · UM orquestrador por pasta (trava em <saida>/_render.lock); dentro dele, --processos N capturas em paralelo, cada uma
    num bloco diferente (o motor é função pura de t: medido bit a bit igual em série e em paralelo). O manifesto continua
    regravado a cada quadro (sob trava), e as EMENDAS entre blocos são verificadas no fim, com o mesmo critério.
Uso: python render_quadros.py <projeto> [--perfil previa|final] [--saida DIR] [--planos P1,P3] [--quadros a-b]
                              [--bloco 30] [--processos 1] [--simular]
"""
import fcntl, hashlib, io, json, os, shutil, subprocess, sys, threading, time
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image

INFRA = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sha = lambda b: hashlib.sha256(b).hexdigest()
shaf = lambda p: sha(open(p, 'rb').read())


def args():
    a = sys.argv[1:]; o = dict(projeto=a[0], perfil='previa', saida=None, planos=None, quadros=None, bloco=None, processos='1', simular=False)
    i = 1
    while i < len(a):
        k = a[i]
        if k == '--simular': o['simular'] = True; i += 1; continue
        o[k[2:]] = a[i + 1]; i += 2
    return o


def gravar_json(p, obj):
    open(p + '.tmp', 'w', encoding='utf-8').write(json.dumps(obj, ensure_ascii=False, indent=1)); os.replace(p + '.tmp', p)


def hash_motor():
    h = hashlib.sha256()
    for raiz in ('motor/src', 'motor/index.html', 'ferramentas/captura.mjs'):
        p = os.path.join(INFRA, raiz)
        fs = [p] if os.path.isfile(p) else sorted(os.path.join(d, f) for d, _, ff in os.walk(p) for f in ff)
        for f in fs: h.update(os.path.relpath(f, INFRA).encode()); h.update(open(f, 'rb').read())
    h.update(json.load(open(os.path.join(INFRA, 'motor/node_modules/three/package.json')))['version'].encode())
    return h.hexdigest()[:16]


def miniatura(caminho_ou_bytes):
    im = Image.open(io.BytesIO(caminho_ou_bytes) if isinstance(caminho_ou_bytes, bytes) else caminho_ou_bytes); im.load()
    return np.asarray(im.convert('L').resize((32, 56)), np.float32)


def main():
    o = args()
    proj = os.path.join(INFRA, o['projeto'])
    cfg = json.load(open(os.path.join(INFRA, 'config/perfis.json')))
    PERFIL = cfg['perfis'][o['perfil']]; VER = cfg['verificacao']
    BLOCO = int(o['bloco'] or VER['bloco'])
    sb = json.load(open(os.path.join(proj, 'storyboard_resolvido.json'), encoding='utf-8'))
    if sb['erros']: sys.exit(f"storyboard com erros: {sb['erros']}")
    fps = sb['fps']
    saida = o['saida'] or os.path.join(proj, 'quadros', o['perfil'])
    os.makedirs(saida, exist_ok=True)
    trava = open(os.path.join(saida, '_render.lock'), 'w')
    try: fcntl.flock(trava, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except BlockingIOError: sys.exit('outro render está rodando nesta pasta (um processo por vez)')
    LOG = os.path.join(saida, '_render.log')
    def log(m):
        l = time.strftime('%H:%M:%S ') + m; print(l, flush=True)
        if not o['simular']: open(LOG, 'a').write(l + '\n')

    consulta = f"projeto=/{o['projeto'].strip('/')}/&perfil={o['perfil']}"
    MOT = hash_motor()
    # cenas.js + módulos que ela importa de fora do motor (storyboard → "modulos"): mudar um modelo invalida os quadros
    hc = hashlib.sha256(open(os.path.join(proj, 'cenas.js'), 'rb').read())
    for m in sb.get('modulos', []):
        hc.update(m.encode()); hc.update(open(os.path.normpath(os.path.join(proj, m)), 'rb').read())
    h_cenas = hc.hexdigest()[:16]
    h_fisica = shaf(os.path.join(proj, sb['ciencia']))[:16]
    planos = sb['planos']
    sel = set(o['planos'].split(',')) if o['planos'] else None
    faixa = tuple(map(int, o['quadros'].split('-'))) if o['quadros'] else None
    q_abertura = {q for p in planos if p.get('transicao_entrada') == 'abertura' for q in range(p['q0'], p['q0'] + int(0.5 * fps) + 1)}
    q_fim = set(range(sb['quadros'] - int(0.6 * fps) - 1, sb['quadros']))
    plano_trabalho, total_novos, trabalho, emendas = [], 0, [], []
    for k, p in enumerate(planos):
        if sel and p['id'] not in sel: continue
        ant = planos[k - 1] if k and str(p.get('transicao_entrada', '')).startswith('fusao') else None
        chave = lambda x: {c: x[c] for c in x if c not in ('falas',)}
        reg = dict(perfil=o['perfil'], config=PERFIL, consulta=consulta, motor=MOT, cenas=h_cenas, fisica=h_fisica,
                   plano=sha(json.dumps(chave(p), sort_keys=True).encode())[:16],
                   anterior=sha(json.dumps(chave(ant), sort_keys=True).encode())[:16] if ant else None)
        d = os.path.join(saida, p['id']); os.makedirs(d, exist_ok=True); mf = os.path.join(d, '_manifesto.json')
        man = json.load(open(mf)) if os.path.exists(mf) else dict(reg=reg, quadros={}, historico=[])
        dsc = os.path.join(d, '_descartados', time.strftime('%Y%m%d_%H%M%S'))
        def descartar(f, motivo):
            if o['simular']: return
            os.makedirs(dsc, exist_ok=True); shutil.move(f, os.path.join(dsc, os.path.basename(f)))
            man['historico'].append(dict(quando=time.strftime('%Y-%m-%dT%H:%M:%S'), arquivo=os.path.basename(f), motivo=motivo))
        if man['reg'] != reg:
            mud = [c for c in reg if man['reg'].get(c) != reg[c]]
            for f in sorted(os.listdir(d)):
                if f.endswith('.png'): descartar(os.path.join(d, f), f'registro mudou: {mud}')
            log(f"{p['id']}: registro mudou ({', '.join(mud)}) — quadros antigos em _descartados")
            man = dict(reg=reg, quadros={}, historico=man.get('historico', []))
        if not o['simular']:                               # restos de captura interrompida (a trava garante que ninguém mais escreve aqui)
            for f in os.listdir(d):
                if f.startswith('_tmp'): shutil.rmtree(os.path.join(d, f), ignore_errors=True); log(f"{p['id']}: resto de captura interrompida removido ({f})")
        # conferência: SHA-256 de cada quadro do manifesto; órfãos e corrompidos saem
        validos = set()
        for f in sorted(os.listdir(d)):
            if not f.endswith('.png'): continue
            n = int(f[1:6]); e = man['quadros'].get(str(n)); fp = os.path.join(d, f)
            if e and e.get('ok') and shaf(fp) == e['sha256']: validos.add(n); continue
            motivo = 'SHA-256 não confere (corrompido)' if e else 'órfão (sem entrada no manifesto)'
            log(f"{p['id']} q{n}: {motivo} — vai para _descartados"); descartar(fp, motivo); man['quadros'].pop(str(n), None)
        for n in list(map(int, man['quadros'])):
            if n not in validos: man['quadros'].pop(str(n)); log(f"{p['id']} q{n}: no manifesto mas sem arquivo — será refeito")
        alvo = [n for n in range(p['q0'], p['q1']) if not faixa or faixa[0] <= n <= faixa[1]]
        faltam = [n for n in alvo if n not in validos]
        plano_trabalho.append(dict(plano=p['id'], quadros=len(alvo), reaproveitados=len(alvo) - len(faltam), a_renderizar=len(faltam)))
        total_novos += len(faltam)
        if o['simular'] or not faltam:
            if not faltam and not o['simular']: log(f"{p['id']}: completo ({len(alvo)} quadros conferidos por SHA-256)")
            if not o['simular']: gravar_json(mf, man)
            continue
        gravar_json(mf, man)
        for n in faltam:
            if trabalho and trabalho[-1]['d'] == d and n == trabalho[-1]['q'][-1] + 1 and len(trabalho[-1]['q']) < BLOCO: trabalho[-1]['q'].append(n)
            else: trabalho.append(dict(d=d, plano=p['id'], q=[n], man=man, mf=mf, validos=validos))
        emendas.append(dict(d=d, plano=p['id'], q=alvo, validos=validos))

    # ---------- blocos (em paralelo quando --processos > 1) ----------
    trava_man = threading.Lock(); parar = threading.Event(); procs = set()
    def miniatura_de(d, n):
        f = os.path.join(d, f'q{n:05d}.png'); return miniatura(f) if os.path.exists(f) else None
    def julgar(n, dados, anterior):
        try: g = miniatura(dados)
        except Exception as e: return f'não decodifica ({e})', None
        if len(dados) < VER['bytes_min']: return 'arquivo pequeno demais', g
        if g.mean() < VER['luma_min'] and n not in q_abertura and n not in q_fim: return f'quase preto (média {g.mean():.1f})', g
        if anterior is not None:
            c = float(np.corrcoef(g.ravel(), anterior.ravel())[0, 1]) if g.std() > 1e-3 and anterior.std() > 1e-3 else 1.0
            dm = float(np.abs(g - anterior).mean())
            if c < VER['corr_min'] and dm > VER['dif_max']: return f'salto em relação ao quadro anterior (corr {c:.3f}, dif {dm:.1f})', g
        return None, g
    def rodar(b):
        if parar.is_set(): return None
        d, man, mf, q = b['d'], b['man'], b['mf'], b['q']
        t = time.time(); tmp = os.path.join(d, f'_tmp_{q[0]:05d}'); shutil.rmtree(tmp, ignore_errors=True); os.makedirs(tmp)
        pr = subprocess.Popen(['node', os.path.join(INFRA, 'ferramentas/captura.mjs'), 'quadros', consulta, tmp, str(q[0]), str(q[-1])],
                              stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, cwd=INFRA)
        with trava_man: procs.add(pr)
        anterior = None                                  # emenda com o bloco anterior: conferida no fim
        for linha in pr.stdout:
            if parar.is_set(): pr.kill(); return None
            r = json.loads(linha)
            if 'erro' in r: pr.kill(); return f"{b['plano']}: {r['erro']} {r.get('detalhes')}"
            if 'q' not in r: continue
            n = r['q']; ft = os.path.join(tmp, f'q{n:05d}.png'); dados = open(ft, 'rb').read()
            motivo, g = julgar(n, dados, anterior)
            if motivo: pr.kill(); return f"{b['plano']} q{n}: {motivo} — investigar (arquivo em {tmp})"
            os.replace(ft, os.path.join(d, f'q{n:05d}.png')); anterior = g
            with trava_man:
                b['validos'].add(n)
                man['quadros'][str(n)] = dict(ok=True, sha256=sha(dados), bytes=len(dados), render_ms=r['render_ms'], total_ms=r['total_ms'],
                                              quando=time.strftime('%Y-%m-%dT%H:%M:%S'), caixas=r['caixas'])
                gravar_json(mf, man)                       # checkpoint por quadro
        pr.wait()
        with trava_man: procs.discard(pr)
        if pr.returncode != 0: return f"{b['plano']}: capturador saiu com {pr.returncode}: {pr.stderr.read()[-400:]}"
        shutil.rmtree(tmp, ignore_errors=True)
        log(f"{b['plano']}: bloco {q[0]}–{q[-1]} ({len(q)} quadros) em {time.time() - t:.1f} s")
        return None
    if not o['simular'] and trabalho:
        NP = max(1, int(o['processos'])); t0 = time.time()
        log(f"{sum(len(b['q']) for b in trabalho)} quadros em {len(trabalho)} blocos, {NP} processo(s)")
        with ThreadPoolExecutor(NP) as ex:
            for fut in [ex.submit(rodar, b) for b in trabalho]:
                erro = fut.result()
                if erro and not parar.is_set():
                    parar.set(); log('PARADA ' + erro)
                    with trava_man:
                        for pr in list(procs): pr.kill()
        if parar.is_set(): sys.exit(4)
        log(f"blocos concluídos em {time.time() - t0:.1f} s")
    # ---------- emendas: cada quadro × anterior do mesmo plano, onde um bloco começou ----------
    if not o['simular']:
        inicios = {(b['d'], b['q'][0]) for b in trabalho}
        for e in emendas:
            for n in e['q']:
                if (e['d'], n) in inicios and (n - 1) in e['validos']:
                    motivo, _ = julgar(n, open(os.path.join(e['d'], f'q{n:05d}.png'), 'rb').read(), miniatura_de(e['d'], n - 1))
                    if motivo: log(f"PARADA emenda {e['plano']} q{n - 1}→q{n}: {motivo}"); sys.exit(4)
    if o['simular']:
        print(json.dumps(dict(perfil=o['perfil'], a_renderizar=total_novos, planos=plano_trabalho), ensure_ascii=False, indent=1))
    else:
        log('FIM: planos pedidos completos')


if __name__ == '__main__':
    main()
