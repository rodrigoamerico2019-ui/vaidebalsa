# Previsão da Balsa — v0.2 (Vai de Balsa / Instituto Américo)

> Visão completa, decisões e roteiro: veja **PROJETO.md**.

Objetivo desta fase: **juntar histórico durante a temporada** (dez → Carnaval).
O modelo de previsão vem depois. Sem histórico não existe modelo.

## O que ele coleta a cada 20 minutos
| Fonte | O que grava | Precisa de quê |
|---|---|---|
| Google Routes | Índice de congestionamento em 3 trechos de acesso à balsa | Chave da API (passo 2) |
| Clima (Open-Meteo) | Vento, rajadas, direção, chuva no canal | Nada |
| Maré (Open-Meteo Marine) | Nível do mar | Nada (opcional) |
| Você, à mão | **A fila real**, com `registrar_fila.py` | Disciplina: 3 a 5 anotações por dia |

> A fila real é o dado mais importante: é o que o modelo vai aprender a prever.
> Até a parceria com a Semil sair, anote à mão o que aparece no site oficial.

## Passo 1 — Rodar no seu computador (hoje mesmo)
```bash
pip install requests
python coletor.py
python registrar_fila.py 90 sao_sebastiao "sábado, sol, 5 balsas"
```
Os dados ficam no arquivo `dados_balsa.db`, na mesma pasta.

## Passo 1b — Ver a página da previsão no seu computador
```bash
pip install -r requirements.txt
python app.py
```
Abra http://localhost:5000 (previsão) e http://localhost:5000/registrar (anotar fila).
Para liberar o formulário, defina antes a variável `ADMIN_PIN` com um PIN escolhido por você.

## Passo 2 — Chave do Google (você faz, 10 minutos)
1. Acesse console.cloud.google.com e crie um projeto "previsao-balsa".
2. Ative a **Routes API**.
3. Crie uma chave de API e **restrinja ela à Routes API**.
4. Em Faturamento, crie um **alerta de orçamento** (ex.: R$ 50) e uma cota diária.
5. Guarde a chave numa variável de ambiente, nunca dentro do código:
   - Mac/Linux: `export GOOGLE_MAPS_API_KEY="sua-chave"`
   - Windows: `setx GOOGLE_MAPS_API_KEY "sua-chave"`

A configuração padrão (3 rotas, a cada 20 min, das 6h às 24h) dá ~4.860 chamadas/mês,
dentro das 5.000 grátis do SKU Pro. **Se acrescentar rotas, refaça essa conta.**

## Passo 3 — Rodar sozinho no servidor (24h por dia)
- Subir o código para um repositório no GitHub (é ele que guarda as versões).
- Criar no Render um **Cron Job** com o comando `python coletor.py` e o agendamento `*/20 * * * *`.
- Criar um **Postgres** e colocar a `DATABASE_URL` e a `GOOGLE_MAPS_API_KEY` nas variáveis de ambiente.
- Criar um **Web Service** com `pip install -r requirements.txt` e `gunicorn app:app`, e cadastrar `DATABASE_URL` e `ADMIN_PIN`.

## Como evoluir sem quebrar nada
Todo dado vai para a mesma tabela `leituras` (momento, fonte, chave, valor, extra).
Fonte nova = uma função nova no `coletor.py`. Rota nova = um item em `config.py`.

## Próximas versões (roteiro)
- v0.2 — ✅ Previsão com faixa, confiança e autoteste + página + formulário + feriados
- v0.3 — Reporte dos usuários ("entrei na fila / embarquei") ligado ao Capitão da Balsa
- v0.4 — Primeira previsão: média histórica por dia/hora + ajustes por vento e trânsito
- v1.0 — Modelo de aprendizado de máquina + site/WhatsApp/painéis

## Cuidados
- **Termos do Google:** eles limitam o armazenamento de resultados. Antes de treinar
  um modelo com esse histórico, leia os termos ou use o Google só para o "agora".
- **Open-Meteo:** grátis para uso não comercial. Com anunciantes, vira comercial
  e exige plano pago. Confira antes de lançar.
- **Coordenadas** em `config.py` são aproximadas. Confira no mapa.
