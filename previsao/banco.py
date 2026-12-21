"""
Armazenamento no formato "uma linha por medição".
Assim, toda fonte nova (Waze, maré, pousadas, usuários) entra na mesma tabela
sem mudar a estrutura do banco.
"""
import json
import sqlite3
from datetime import datetime

import config

ESQUEMA = """
CREATE TABLE IF NOT EXISTS leituras (
    id            {pk},
    momento       TEXT NOT NULL,      -- data/hora local ISO
    fonte         TEXT NOT NULL,      -- google_routes, clima, fila_manual...
    chave         TEXT NOT NULL,      -- nome da rota, variável, terminal...
    valor         REAL,               -- número principal
    extra         TEXT                -- JSON com detalhes
)
"""


def conectar():
    if config.DATABASE_URL:
        import psycopg  # instalado só no servidor

        conn = psycopg.connect(config.DATABASE_URL)
        with conn.cursor() as cur:
            cur.execute(ESQUEMA.format(pk="BIGSERIAL PRIMARY KEY"))
        conn.commit()
        return conn, "%s"
    conn = sqlite3.connect(config.SQLITE_ARQUIVO)
    conn.execute(ESQUEMA.format(pk="INTEGER PRIMARY KEY AUTOINCREMENT"))
    conn.commit()
    return conn, "?"


def gravar(linhas):
    """linhas: lista de dicts com momento, fonte, chave, valor, extra."""
    if not linhas:
        return 0
    conn, ph = conectar()
    sql = f"INSERT INTO leituras (momento, fonte, chave, valor, extra) VALUES ({ph}, {ph}, {ph}, {ph}, {ph})"
    dados = [
        (
            l["momento"],
            l["fonte"],
            l["chave"],
            l.get("valor"),
            json.dumps(l.get("extra") or {}, ensure_ascii=False),
        )
        for l in linhas
    ]
    cur = conn.cursor()
    cur.executemany(sql, dados)
    conn.commit()
    conn.close()
    return len(dados)


def agora_local():
    from zoneinfo import ZoneInfo

    return datetime.now(ZoneInfo(config.FUSO))
