"""
Configuração do coletor da Previsão da Balsa (Vai de Balsa).

Para acrescentar uma rota nova, basta incluir um item em ROTAS.
As coordenadas são aproximadas: confira no Google Maps e ajuste se precisar.
"""
import os

FUSO = "America/Sao_Paulo"

# Terminais da travessia (aproximados)
TERMINAL_SAO_SEBASTIAO = (-23.8137, -45.4026)
TERMINAL_ILHABELA = (-23.8165, -45.3685)

# Trechos de estrada que indicam quantos carros estão CHEGANDO à balsa.
# A razão "tempo com trânsito / tempo sem trânsito" vira o índice de congestionamento.
ROTAS = [
    {
        "nome": "tamoios_caraguatatuba_para_balsa",
        "descricao": "Fim da Tamoios (Caraguatatuba) até o terminal de São Sebastião",
        "origem": (-23.6200, -45.4130),
        "destino": TERMINAL_SAO_SEBASTIAO,
    },
    {
        "nome": "rio_santos_sul_para_balsa",
        "descricao": "Rio-Santos vindo do sul (Boiçucanga) até o terminal de São Sebastião",
        "origem": (-23.7840, -45.6180),
        "destino": TERMINAL_SAO_SEBASTIAO,
    },
    {
        "nome": "ilhabela_vila_para_balsa",
        "descricao": "Vila de Ilhabela até o terminal de Ilhabela (fila de volta)",
        "origem": (-23.7780, -45.3580),
        "destino": TERMINAL_ILHABELA,
    },
]

# Google Routes: cada chamada com trânsito conta como SKU Pro (5.000 grátis/mês).
# 3 rotas, a cada 20 min, das 6h às 24h ≈ 4.860 chamadas/mês, dentro da cota grátis.
GOOGLE_API_KEY = os.environ.get("GOOGLE_MAPS_API_KEY", "")
GOOGLE_HORA_INICIO = 6   # hora local
GOOGLE_HORA_FIM = 24     # hora local (exclusivo)

# Banco de dados: se DATABASE_URL existir (Postgres no servidor), usa ele;
# senão grava num arquivo local SQLite.
DATABASE_URL = os.environ.get("DATABASE_URL", "")
SQLITE_ARQUIVO = os.environ.get("SQLITE_ARQUIVO", "dados_balsa.db")
