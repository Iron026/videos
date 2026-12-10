#!/usr/bin/env python3
"""Busca gravações REAIS no Freesound, só CC0 (domínio público: uso comercial, sem atribuição), confere a licença na
página de cada som e baixa a prévia pública (MP3 128 kb/s). Generalizado de episodio_02_geladeira/som/buscar_freesound.py
(Ep. 02, validado): mesmas regras (User-Agent, consultas espaçadas, registro só acrescenta), agora com parâmetros.

Uso: python buscar_freesound.py <registro.json> <pasta_arquivos> <papel> "<termo 1>;<termo 2>" [por_consulta=5]
     python buscar_freesound.py <registro.json> <pasta_arquivos> --restaurar   (rebaixa tudo do registro e confere o SHA-256)
O registro (título, autor, URL, licença, etiquetas, SHA-256 do arquivo) vai para o git; os MP3 ficam fora (pasta_arquivos),
e este script os baixa de novo.
"""
import hashlib, html, json, os, re, subprocess, sys, time, urllib.parse

UA = 'Mozilla/5.0'


def get(url, tent=4):
    for k in range(tent):
        r = subprocess.run(['curl', '-s', '-A', UA, '-w', '\n%{http_code}', url], capture_output=True, text=True)
        corpo, _, cod = r.stdout.rpartition('\n')
        if cod == '200': return corpo
        time.sleep(10 * (k + 1))
    return None


def restaurar(REG, BIB):
    os.makedirs(BIB, exist_ok=True); ruins = 0
    for x in json.load(open(REG)):
        dst = os.path.join(BIB, f"{x['id']}.mp3")
        if not (os.path.exists(dst) and hashlib.sha256(open(dst, 'rb').read()).hexdigest() == x['sha256']):
            subprocess.run(['curl', '-s', '-A', UA, '-o', dst, x['url_arquivo']]); time.sleep(1)
        ok = hashlib.sha256(open(dst, 'rb').read()).hexdigest() == x['sha256']; ruins += not ok
        print(x['id'], 'OK' if ok else 'SHA-256 NÃO CONFERE', x['titulo'][:60])
    sys.exit(1 if ruins else 0)


def main():
    if '--restaurar' in sys.argv: return restaurar(sys.argv[1], sys.argv[2])
    REG, BIB, papel, termos = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4].split(';')
    N = int(sys.argv[5]) if len(sys.argv) > 5 else 5
    os.makedirs(BIB, exist_ok=True)
    reg = {x['id']: x for x in json.load(open(REG))} if os.path.exists(REG) else {}
    for q in termos:
        h = get('https://freesound.org/search/?' + urllib.parse.urlencode({'q': q, 'f': 'license:"Creative Commons 0"'})); time.sleep(3)
        if not h: print('falhou', q); continue
        achados = []
        for m in re.finditer(r'href="/people/([^"/]+)/sounds/(\d+)/"', h):
            if m.group(2) not in [a[1] for a in achados]: achados.append((m.group(1), m.group(2)))
        for user, sid in achados[:N]:
            if sid in reg: reg[sid]['papeis'] = sorted(set(reg[sid]['papeis'] + [papel])); continue
            pg = f'https://freesound.org/people/{user}/sounds/{sid}/'; p = get(pg); time.sleep(3)
            if not p: continue
            lic = 'CC0 1.0' if 'creativecommons.org/publicdomain/zero/1.0' in p else None
            hq = re.search(r'previews/\d+/[0-9_]+-hq\.mp3', p)
            tit = re.search(r'<meta property="og:audio:title" content="([^"]*)"', p)
            desc = re.search(r'<meta property="og:description" content="([^"]*)"', p) or re.search(r'<meta name="description" content="([^"]*)"', p)
            tags = re.findall(r'"/browse/tags/([^"/]+)/"', p)
            if not (lic and hq): print('pulado (licença/arquivo)', sid); continue
            dst = os.path.join(BIB, f'{sid}.mp3')
            if not os.path.exists(dst):
                subprocess.run(['curl', '-s', '-A', UA, '-o', dst, 'https://cdn.freesound.org/' + hq.group(0)]); time.sleep(2)
            reg[sid] = dict(id=sid, titulo=html.unescape(tit.group(1)) if tit else '', autor=user, url_pagina=pg,
                            url_arquivo='https://cdn.freesound.org/' + hq.group(0), licenca=lic, atribuicao_exigida=False,
                            sha256=hashlib.sha256(open(dst, 'rb').read()).hexdigest(), papeis=[papel], consulta=q,
                            descricao=html.unescape(desc.group(1))[:300] if desc else '', etiquetas=sorted(set(tags))[:20],
                            licenca_conferida_em=time.strftime('%Y-%m-%d'), obs='prévia pública MP3 128 kb/s (o original exige login)')
            print(papel, sid, reg[sid]['titulo'], '|', reg[sid]['descricao'][:90], flush=True)
            json.dump(list(reg.values()), open(REG, 'w'), ensure_ascii=False, indent=1)
    json.dump(list(reg.values()), open(REG, 'w'), ensure_ascii=False, indent=1)
    print('fim', len(reg))


if __name__ == '__main__':
    main()
