"""
Motor de previsão da fila da balsa, com margem de erro honesta.

Como funciona (v0.2, simples de propósito):
1. HISTÓRICO: pega as filas reais registradas em momentos parecidos
   (mesmo terminal, mesmo tipo de dia, horário próximo).
2. FAIXA: a previsão é a mediana desses casos, e a margem é a faixa onde
   caíram 8 de cada 10 casos (percentil 10 a 90).
3. AGORA: se há uma fila registrada recentemente, ela pesa mais nas
   próximas horas e vai perdendo peso até sumir em 3 horas.
4. ERRO MEDIDO: o sistema se testa sozinho, prevendo cada fila do passado
   só com o que sabia 1 hora antes, e mostra o erro real que cometeu.

Sem dados suficientes, ele NÃO inventa número: diz que ainda está aprendendo.
"""
import statistics
from datetime import date, datetime, timedelta

import banco

MINIMO_CASOS = 5          # abaixo disso, não prevê
JANELA_HORAS = 1          # horário parecido = até 1h de diferença
JANELA_AMPLIADA = 2       # se faltar caso, amplia para 2h
HORIZONTE_AGORA_H = 3     # em quantas horas a fila atual deixa de pesar
ANTECEDENCIA_TESTE_H = 1  # o autoteste prevê com 1h de antecedência

# Feriados nacionais + SP + Carnaval (atualize todo ano)
FERIADOS = {
    date(2026, 12, 25), date(2027, 1, 1),
    date(2027, 2, 8), date(2027, 2, 9),          # Carnaval
    date(2027, 3, 26),                            # Sexta-feira Santa
    date(2027, 4, 21), date(2027, 5, 1),
    date(2027, 5, 27),                            # Corpus Christi
    date(2027, 7, 9),                             # Revolução Constitucionalista (SP)
    date(2027, 9, 7), date(2027, 10, 12), date(2027, 11, 2),
    date(2027, 11, 15), date(2027, 11, 20), date(2027, 12, 25),
}


def tipo_dia(d: date) -> str:
    """'pico' = fim de semana, feriado, véspera de feriado ou semana de festas."""
    if d.weekday() >= 5 or d in FERIADOS or (d + timedelta(days=1)) in FERIADOS:
        return "pico"
    if d.month == 12 and d.day >= 24:
        return "pico"
    return "normal"


def carregar_filas(terminal):
    conn, ph = banco.conectar()
    cur = conn.cursor()
    cur.execute(
        f"SELECT momento, valor FROM leituras WHERE fonte IN ('fila_manual', 'fila_oficial') "
        f"AND chave = {ph} AND valor IS NOT NULL ORDER BY momento",
        (terminal,),
    )
    linhas = [(datetime.fromisoformat(m), float(v)) for m, v in cur.fetchall()]
    conn.close()
    return linhas


def _diferenca_horas(a: datetime, b: datetime) -> float:
    da = a.hour + a.minute / 60
    db = b.hour + b.minute / 60
    d = abs(da - db)
    return min(d, 24 - d)


def _faixa(valores):
    if len(valores) == 1:
        return valores[0], valores[0], valores[0]
    q = statistics.quantiles(valores, n=10, method="inclusive")
    return statistics.median(valores), q[0], q[-1]


def prever(alvo: datetime, historico, agora: datetime = None):
    """
    alvo: momento que se quer prever.
    historico: lista (momento, minutos) conhecida até 'agora'.
    Retorna dict com mediana, minimo, maximo, casos, confianca — ou None.
    """
    agora = agora or alvo
    conhecido = [(m, v) for m, v in historico if m <= agora]
    tipo = tipo_dia(alvo.date())

    casos = []
    for janela in (JANELA_HORAS, JANELA_AMPLIADA):
        casos = [v for m, v in conhecido
                 if tipo_dia(m.date()) == tipo and _diferenca_horas(m, alvo) <= janela]
        if len(casos) >= MINIMO_CASOS:
            break
    if len(casos) < MINIMO_CASOS:
        return None

    mediana, minimo, maximo = _faixa(casos)

    # Peso da fila observada mais recente
    base = "histórico"
    if conhecido:
        ultimo_m, ultimo_v = conhecido[-1]
        horas = (alvo - ultimo_m).total_seconds() / 3600
        if 0 <= horas < HORIZONTE_AGORA_H:
            peso = 1 - horas / HORIZONTE_AGORA_H
            ajuste = peso * (ultimo_v - mediana)
            mediana += ajuste
            minimo += ajuste
            maximo += ajuste
            base = "histórico + fila atual"

    n = len(casos)
    confianca = "baixa" if n < 20 else ("média" if n < 50 else "alta")
    return {
        "mediana": max(0, round(mediana)),
        "minimo": max(0, round(minimo)),
        "maximo": max(0, round(maximo)),
        "casos": n,
        "confianca": confianca,
        "tipo_dia": tipo,
        "base": base,
    }


def autoteste(historico):
    """
    Para cada fila real do passado, prevê usando só o que se sabia
    1 hora antes. Mede o erro de verdade.
    """
    erros, dentro = [], 0
    for momento, real in historico:
        p = prever(momento, historico, agora=momento - timedelta(hours=ANTECEDENCIA_TESTE_H))
        if p is None:
            continue
        erros.append(abs(p["mediana"] - real))
        if p["minimo"] <= real <= p["maximo"]:
            dentro += 1
    if not erros:
        return {"testes": 0}
    return {
        "testes": len(erros),
        "erro_medio_min": round(statistics.mean(erros)),
        "acerto_faixa_pct": round(100 * dentro / len(erros)),
    }
