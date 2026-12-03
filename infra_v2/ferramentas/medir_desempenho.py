#!/usr/bin/env python3
"""Mede o custo real de cada configuração de render NESTA máquina (nada de números de catálogo).
Para cada configuração: um processo de captura novo, os mesmos quadros, e registra
  · carga do motor (ms), tempo por quadro (mediana e máx., sem o 1º quadro), CPU (user+sys de toda a árvore de processos),
  · memória máxima (soma do RSS de node + chromium, amostrada a cada 0,2 s), bytes por quadro.
Uso: .venv/bin/python ferramentas/medir_desempenho.py <projeto> <quadros "10,11,..."> <saida.json> [nome=consulta_extra ...]
Ex.: ... poc_pendulo 60,61,62 bench.json "previa=perfil=previa" "final_sem_msaa=perfil=final&msaa=0"
     um sufixo "@jpeg" ou "@tela" no nome troca o formato de captura.
"""
import json, os, resource, statistics, subprocess, sys, tempfile, threading, time

INFRA = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def arvore(pid):
    """(RSS em kB somado, {pid: CPU acumulada em tiques}) do processo e de todos os descendentes."""
    filhos, cpu = {}, {}
    for d in os.listdir('/proc'):
        if not d.isdigit(): continue
        try:
            st = open(f'/proc/{d}/stat').read().rsplit(')', 1)[1].split()
            filhos.setdefault(int(st[1]), []).append(int(d)); cpu[int(d)] = int(st[11]) + int(st[12])
        except Exception: pass
    rss, pilha, c = 0, [pid], {}
    while pilha:
        p = pilha.pop(); pilha += filhos.get(p, [])
        if p in cpu: c[p] = cpu[p]
        try:
            for l in open(f'/proc/{p}/status'):
                if l.startswith('VmRSS:'): rss += int(l.split()[1])
        except Exception: pass
    return rss, c


def medir(projeto, quadros, nome, extra):
    fmt = 'png'
    if '@' in nome: nome, fmt = nome.split('@')
    consulta = f'projeto=/{projeto}/&' + extra
    out = tempfile.mkdtemp(prefix='bench_', dir=os.environ.get('BENCH_DIR'))
    ru0 = resource.getrusage(resource.RUSAGE_CHILDREN); t0 = time.time()
    pr = subprocess.Popen(['node', os.path.join(INFRA, 'ferramentas/captura.mjs'), 'quadros', consulta, out, quadros, '-', fmt],
                          stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, cwd=INFRA)
    pico = [0]; vivo = [True]; cpu_pid = {}
    def amostrar():          # CPU por /proc (a árvore do Chromium nem sempre é contabilizada por getrusage)
        while vivo[0]:
            r, c = arvore(pr.pid); pico[0] = max(pico[0], r)
            for k, v in c.items(): cpu_pid[k] = max(cpu_pid.get(k, 0), v)
            time.sleep(0.1)
    th = threading.Thread(target=amostrar, daemon=True); th.start()
    linhas = [json.loads(l) for l in pr.stdout]; pr.wait(); vivo[0] = False; th.join()
    parede = time.time() - t0; ru1 = resource.getrusage(resource.RUSAGE_CHILDREN)
    q = [l for l in linhas if 'q' in l]; ini = [l for l in linhas if l.get('inicio')]
    if pr.returncode != 0 or not q: return dict(nome=nome, erro=(linhas[-1:] if linhas else pr.stderr.read()[-300:]))
    t = [l['total_ms'] for l in q[1:]] or [q[0]['total_ms']]
    cpu_rusage = (ru1.ru_utime - ru0.ru_utime) + (ru1.ru_stime - ru0.ru_stime)
    cpu = max(cpu_rusage, sum(cpu_pid.values()) / os.sysconf('SC_CLK_TCK'))
    r = dict(nome=nome, formato=fmt, consulta=consulta, quadros=len(q), carga_ms=ini[0]['carga_ms'] if ini else None,
             primeiro_quadro_ms=q[0]['total_ms'], ms_por_quadro_mediana=round(statistics.median(t)), ms_por_quadro_max=max(t),
             render_ms_mediana=round(statistics.median(l['render_ms'] for l in q[1:] or q)),
             parede_s=round(parede, 1), cpu_s=round(cpu, 1), uso_cpu_medio_nucleos=round(cpu / parede, 2),
             memoria_pico_mb=round(pico[0] / 1024), bytes_por_quadro=round(statistics.mean(l['bytes'] for l in q)),
             resolucao=ini[0]['info'].get('W', None) if ini else None, pasta=out)
    print(json.dumps(r, ensure_ascii=False), flush=True)
    return r


def main():
    projeto, quadros, saida = sys.argv[1:4]
    res = []
    for arg in sys.argv[4:]:
        nome, extra = arg.split('=', 1); res.append(medir(projeto, quadros, nome, extra))
    maq = dict(cpu=open('/proc/cpuinfo').read().split('model name')[1].split('\n')[0].strip(': '), nucleos=os.cpu_count(),
               memoria_gb=round(os.sysconf('SC_PAGE_SIZE') * os.sysconf('SC_PHYS_PAGES') / 2 ** 30, 1), gpu='nenhuma (WebGL2 via SwiftShader)')
    anterior = json.load(open(saida)) if os.path.exists(saida) else dict(maquina=maq, medidas=[])
    anterior['maquina'] = maq; anterior['medidas'] += res
    json.dump(anterior, open(saida, 'w'), ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main()
