"""Base comum dos validadores científicos (infra v2).

Cada fenômeno tem um modelo em Python que:
  1. calcula as curvas que DIRIGEM a animação (a física determina a animação, nunca o contrário);
  2. roda testes numéricos ANTES da animação (balanços, comparações com solução analítica, extremos);
  3. exporta `curvas.json` com metadados: unidades, origem de cada valor e se é SIMULADO, MEDIDO/REFERÊNCIA
     ou ILUSTRATIVO (valor escolhido para a cena, não uma propriedade da natureza).

Este módulo dá o esqueleto comum: registro de testes com tolerância, valores rotulados e exportação.
"""
import hashlib, json, math, os, time

SIMULADO, REFERENCIA, ILUSTRATIVO = 'simulado', 'referencia', 'ilustrativo'


class Valor(dict):
    """Número com unidade, origem e natureza (simulado / referência / ilustrativo)."""
    def __init__(self, v, unidade, natureza, origem):
        assert natureza in (SIMULADO, REFERENCIA, ILUSTRATIVO), natureza
        super().__init__(v=v, unidade=unidade, natureza=natureza, origem=origem)

    @property
    def v(self):
        return self['v']


class Testes:
    def __init__(self, fenomeno):
        self.fenomeno, self.itens = fenomeno, []

    def perto(self, nome, obtido, esperado, tol_rel=None, tol_abs=None, nota=''):
        err = abs(obtido - esperado)
        lim = max(tol_abs or 0.0, (tol_rel or 0.0) * abs(esperado))
        ok = err <= lim and not math.isnan(obtido)
        self.itens.append(dict(nome=nome, obtido=obtido, esperado=esperado, erro=err, limite=lim, ok=ok, nota=nota))
        return ok

    def verdade(self, nome, cond, nota=''):
        self.itens.append(dict(nome=nome, ok=bool(cond), nota=nota))
        return bool(cond)

    @property
    def ok(self):
        return all(i['ok'] for i in self.itens)

    def resumo(self):
        return dict(fenomeno=self.fenomeno, passou=self.ok, total=len(self.itens),
                    falhas=[i['nome'] for i in self.itens if not i['ok']], itens=self.itens)


def exportar(pasta, nome, dados, testes, valores):
    """Grava curvas + testes + valores rotulados. Recusa exportar se algum teste falhou."""
    os.makedirs(pasta, exist_ok=True)
    res = testes.resumo()
    json.dump(res, open(os.path.join(pasta, 'testes_' + nome + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    if not testes.ok:
        raise SystemExit(f'TESTES FALHARAM ({res["falhas"]}) — curvas NÃO exportadas: a animação não pode usar um modelo reprovado')
    corpo = dict(fenomeno=testes.fenomeno, gerado=time.strftime('%Y-%m-%dT%H:%M:%S'), valores=valores, **dados)
    txt = json.dumps(corpo, ensure_ascii=False, separators=(',', ':'))
    corpo_hash = hashlib.sha256(json.dumps(dict(valores=valores, **dados), sort_keys=True).encode()).hexdigest()[:16]
    p = os.path.join(pasta, nome + '.json')
    open(p + '.tmp', 'w', encoding='utf-8').write(txt.replace('"gerado"', f'"hash_dados":"{corpo_hash}","gerado"', 1))
    os.replace(p + '.tmp', p)
    return p, corpo_hash
