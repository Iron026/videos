#!/usr/bin/env python3
"""EP05 v6 — gera os testes ISOLADOS de animação (T01–T10) a partir das MESMAS sequências da produção
(producao/sequencias.py). Cada teste é uma pasta testes/v6/<Tnn_nome>/ com cenas.js (re-exporta as fábricas de produção) e
teste.json (planos = vistas: frontal, lateral, três quartos e a câmera do plano). Os planos usam `t_desloc`: o motor avalia a
partitura no tempo GLOBAL de produção (o que se testa é o que entra no episódio).
Uso: python3 gerar_testes.py [T02 ...]   (sem argumentos: todos)."""
import json, math, os, sys
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', '..', 'producao'))
import sequencias as S

def cam(pos, alvo, fov=36):
    return dict(fov=fov, chaves=[[0, dict(pos=pos, alvo=alvo)]])

def vistas(centro, yaw, alt=1.25, dist=2.0, extra=None):
    """frontal, lateral (lado direito do personagem) e três quartos, ao redor do personagem (centro x,z; yaw)."""
    fw = (math.sin(yaw), math.cos(yaw)); lt = (math.cos(yaw), -math.sin(yaw))
    cx, cz = centro
    def em(f, l, h):
        return [round(cx + fw[0] * f + lt[0] * l, 3), round(h, 3), round(cz + fw[1] * f + lt[1] * l, 3)]
    alvo = [cx, 1.05, cz]
    v = [('frontal', cam(em(dist, 0, alt), alvo, 40)), ('lateral', cam(em(0, -dist, alt), alvo, 40)), ('tres_quartos', cam(em(dist * 0.72, dist * 0.72, alt + 0.15), alvo, 40))]
    if extra: v += extra
    return v

def escrever(nome, cena, t0, t1, partitura, estado, vistas_, papel='personagem', extra_plano=None, janelas=None, camera_olhar=None, sem_rosto=()):
    pasta = os.path.join(AQUI, nome); os.makedirs(pasta, exist_ok=True)
    open(os.path.join(pasta, 'cenas.js'), 'w').write("export * from '/episodio_05_chuveiro/producao/cenas.js';\n")
    planos = []
    for vid, c in vistas_:
        p = dict(id=vid, cena=cena, dur_s=round(t1 - t0, 3), camera={k: v for k, v in c.items() if k != 'camera_tempo_acao'}, inicio_acao=t0, estado=estado, exposicao=0.9)
        if c.get('camera_tempo_acao'): p['camera_tempo_acao'] = True
        p[papel] = partitura
        if extra_plano: p.update(extra_plano)
        # enquadramento (rosto/gesto na área segura) só é cobrado nas câmeras de produção; as vistas de teste são livres
        p['verificar_enquadramento'] = vid.startswith('camera')
        if not vid.startswith('camera'): p.pop('rosto_em_quadro', None)
        if janelas and vid in janelas: p['janela_enquadramento'] = janelas[vid]
        if camera_olhar: p['camera_olhar'] = camera_olhar
        if vid in sem_rosto: p.pop('rosto_em_quadro', None)
        planos.append(p)
    json.dump(dict(perfil='previa', colunas=8, escala_folha=0.34, quadros='todos', ciencia='../../../ciencia/modelo.json',
                   planos=planos, _sequencia=dict(t0=t0, t1=t1)), open(os.path.join(pasta, 'teste.json'), 'w'), ensure_ascii=False, indent=1)
    print('teste', nome, len(planos), 'vistas', round(t1 - t0, 2), 's')

TESTES = {}
def teste(f): TESTES[f.__name__.split('_')[0]] = f; return f


@teste
def T02_registro():
    part, est = S.abrir_registro()
    v = vistas([0.17, -0.2], 2.85, alt=1.3, dist=1.25)
    v.append(('camera_p06', cam_t(S.CAMERAS['P06'], 18.34)))
    escrever('T02_registro', 'banheiro', 18.34, 21.6, part, est, v, extra_plano=dict(ocultar=['parede_fundo', 'faixa']))




def cam_t(c, t0):
    """câmera de PRODUÇÃO: chaves em tempo global da narração, avaliadas no tempo da AÇÃO do teste (camera_tempo_acao)"""
    return dict(c, camera_tempo_acao=True)

@teste
def T03_choque():
    part, est = S.abertura()
    v = vistas([0.15, -0.15], 0.3, alt=1.35, dist=2.2)
    v.append(('camera_p01', cam_t(S.CAMERAS['P01'], 0.0)))
    escrever('T03_choque', 'banheiro', 0.0, 3.3, part, est, v, extra_plano=dict(tracos_choque='mao1', rosto_em_quadro=True))

@teste
def T04_curiosidade():
    part, est = S.abertura()
    v = [x for x in vistas([0.0, -0.02], 0.2, alt=1.45, dist=1.9) if x[0] != 'lateral']
    v += [('camera_p02', cam_t(S.CAMERAS['P02'], 3.28)), ('camera_p03', cam_t(S.CAMERAS['P03'], 3.28)), ('camera_p04', cam_t(S.CAMERAS['P04'], 3.28))]
    escrever('T04_curiosidade', 'banheiro', 3.28, 15.66, part, est, v, extra_plano=dict(rosto_em_quadro=True),
             janelas=dict(camera_p02=[3.28, 7.18], camera_p03=[7.18, 9.3], camera_p04=[9.3, 15.66]), sem_rosto=('camera_p02',))

@teste
def T01_neutro():
    part = S.neutro_respira(0.0, 5.0)
    v = vistas([0.0, 0.0], 0.0, alt=1.3, dist=2.6)
    escrever('T01_neutro', 'banheiro', 0.0, 5.0, part, dict(registro=[[0, 0]], vazao=[[0, 0]]), v, extra_plano=dict(ocultar=['parede_fundo', 'faixa']))

@teste
def T05_vazao():
    part, est = S.ajuste_vazao()
    v = vistas([0.0, -0.16], 1.6, alt=1.35, dist=1.8)
    v.append(('camera_p16', cam_t(S.CAMERAS['P16'], 69.42)))
    escrever('T05_vazao', 'banheiro', 69.42, 75.1, part, est, v, extra_plano=dict(rosto_em_quadro=True, rosto_janelas=[[69.42, 70.5], [73.0, 75.2]]))

@teste
def T02b_fechar():
    part, est = S.fechar_registro()
    v = vistas([0.17, -0.2], 2.85, alt=1.3, dist=1.25)
    v.append(('camera_p23', cam_t(S.CAMERAS['P23'], 108.88)))
    escrever('T02b_fechar', 'banheiro', 108.88, 111.3, part, est, v, extra_plano=dict(ocultar=['parede_fundo', 'faixa']))

@teste
def T06_eletricista():
    e = S.eletricista()
    v = vistas([0.18, 0.12], 2.6, alt=1.45, dist=2.0)
    escrever('T06_eletricista', 'quadro', 123.76, 128.77, e, {}, v, papel='eletricista', extra_plano=dict(testador_mao=0))

@teste
def T07_interacao():
    e, m = S.eletricista(), S.morador()
    v = [('tres_quartos', cam([-1.4, 1.6, 2.2], [-0.1, 1.3, 0.2], 42)), ('camera_p27', cam_t(S.CAMERAS['P27'], 123.76)), ('camera_p28', cam_t(S.CAMERAS['P28'], 123.76))]
    escrever('T07_interacao', 'quadro', 123.76, 128.77, e, {}, v, papel='eletricista', extra_plano=dict(banhista=m, testador_mao=0, rosto_em_quadro=True, rosto_janelas=[[125.4, 128.77]]),
             janelas=dict(camera_p27=[123.76, 126.28], camera_p28=[126.28, 128.77]))

@teste
def T08_banho_feliz():
    part, est = S.banho_feliz()
    v = vistas([0.02, -0.2], 0.9, alt=1.45, dist=1.8)
    v += [('camera_p29', cam_t(S.CAMERAS['P29'], 128.76)), ('camera_p31', cam_t(S.CAMERAS['P31'], 128.76))]
    escrever('T08_banho_feliz', 'banheiro', 128.76, 141.24, part, est, v, extra_plano=dict(rosto_em_quadro=True),
             janelas=dict(camera_p29=[128.76, 131.78], camera_p31=[136.28, 141.24]))

@teste
def T09_chamada():
    part, est = S.banho_feliz()
    v = vistas([0.02, -0.2], 0.9, alt=1.45, dist=1.8)
    v.append(('camera_p32', cam_t(S.CAMERAS['P32'], 141.24)))
    escrever('T09_chamada', 'banheiro', 141.24, 146.93, part, est, v, extra_plano=dict(rosto_em_quadro=True))

@teste
def T03b_aviso():
    """P25 (retomada do incidente, câmera fixa) + P26 (interrompeu o uso, gesto de "pare")"""
    part, est = S.abertura(); pin, ein = S.interrompe()
    pasta = 'T03b_aviso'
    v1 = [('camera_p25', cam_t(S.CAMERAS['P25'], 0.0))]
    escrever(pasta, 'banheiro', 0.0, 3.15, part, dict(registro=[[0, 1]], vazao=[[0, 1]]), v1, extra_plano=dict(tracos_choque='mao1', rosto_em_quadro=True, retomada=dict(de=0.0, ritmo=0.75)))
    import json, os
    cfg = json.load(open(os.path.join(AQUI, pasta, 'teste.json'))); cfg['planos'][0]['dur_s'] = 4.2
    for vid, c in [('camera_p26', cam_t(S.CAMERAS['P26'], 121.39))] + vistas([0.3, 0.85], -1.4, alt=1.45, dist=2.0):
        p = dict(id=vid, cena='banheiro', dur_s=2.38, camera={k: v for k, v in c.items() if k != 'camera_tempo_acao'}, inicio_acao=121.39, estado=ein, exposicao=0.9, personagem=pin, verificar_enquadramento=vid.startswith('camera'), camera_tempo_acao=bool(c.get('camera_tempo_acao')))
        if vid.startswith('camera'): p['rosto_em_quadro'] = True
        cfg['planos'].append(p)
    json.dump(cfg, open(os.path.join(AQUI, pasta, 'teste.json'), 'w'), ensure_ascii=False, indent=1); print('teste', pasta, len(cfg['planos']), 'vistas')

if __name__ == '__main__':
    pedidos = sys.argv[1:] or list(TESTES)
    for k in pedidos: TESTES[k]()
