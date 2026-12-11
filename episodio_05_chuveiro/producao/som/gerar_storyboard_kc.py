"""Interpolação de câmera 'continua' (Hermite cúbica com tangentes de Catmull-Rom não uniformes), igual a cenas.js KC e ao
verificador de gerar_storyboard.py. Módulo pequeno para eventos.py e auditoria_ritmo.py (sem importar o gerador inteiro)."""
def kc(ch, t):
    n = len(ch)
    if t <= ch[0][0]: return ch[0][1]
    if t >= ch[-1][0]: return ch[-1][1]
    def tang(k, c, j):
        if k == 0 or k == n - 1 or ch[k][1] == ch[k - 1][1] or ch[k][1] == ch[k + 1][1]: return 0.0
        return (ch[k + 1][1][c][j] - ch[k - 1][1][c][j]) / (ch[k + 1][0] - ch[k - 1][0])
    i = 0
    while i + 1 < n and t > ch[i + 1][0]: i += 1
    (t0, a), (t1, b) = ch[i], ch[i + 1]; h = max(1e-6, t1 - t0); s = (t - t0) / h
    h00, h10, h01, h11 = 2 * s ** 3 - 3 * s ** 2 + 1, s ** 3 - 2 * s ** 2 + s, -2 * s ** 3 + 3 * s ** 2, s ** 3 - s ** 2
    return {c: [h00 * a[c][j] + h10 * h * tang(i, c, j) + h01 * b[c][j] + h11 * h * tang(i + 1, c, j) for j in range(3)] for c in ('pos', 'alvo')}
