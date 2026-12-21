"""
Página da Previsão da Balsa (Vai de Balsa).

/            previsão para agora e próximas 3 horas, com faixa e erro medido
/registrar   formulário para anotar a fila real (protegido por PIN)
/api/previsao  os mesmos dados em JSON (para site, WhatsApp, painéis)
/healthz     verificação do servidor
"""
import hmac
import os
from datetime import timedelta

from flask import Flask, jsonify, render_template_string, request

import banco
import previsao

app = Flask(__name__)

TERMINAIS = {
    "sao_sebastiao": "São Sebastião → Ilhabela",
    "ilhabela": "Ilhabela → São Sebastião",
}


def montar_dados():
    agora = banco.agora_local().replace(second=0, microsecond=0)
    saida = {"gerado_em": agora.isoformat(), "terminais": {}}
    for chave, nome in TERMINAIS.items():
        hist = previsao.carregar_filas(chave)
        ultimo = None
        if hist:
            m, v = hist[-1]
            ultimo = {"minutos": round(v), "ha_minutos": int((agora - m).total_seconds() // 60)}
        horizontes = []
        for h in range(0, 4):
            alvo = agora + timedelta(hours=h)
            p = previsao.prever(alvo, hist, agora=agora)
            horizontes.append({"horario": alvo.strftime("%H:%M"), "rotulo": "Agora" if h == 0 else f"+{h}h", "previsao": p})
        saida["terminais"][chave] = {
            "nome": nome,
            "ultimo_registro": ultimo,
            "horizontes": horizontes,
            "autoteste": previsao.autoteste(hist),
            "registros": len(hist),
        }
    return saida


PAGINA = """
<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Previsão da Balsa · Vai de Balsa</title>
<style>
 :root{--azul:#1739b8;--amarelo:#ffc928;--tinta:#0f1a3d;--cinza:#5b6683;--fundo:#f4f6fb}
 *{box-sizing:border-box}body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:var(--fundo);color:var(--tinta)}
 header{background:var(--azul);color:#fff;padding:22px 18px}header h1{margin:0;font-size:22px}
 header p{margin:6px 0 0;opacity:.85;font-size:14px}
 main{max-width:720px;margin:0 auto;padding:16px}
 .card{background:#fff;border-radius:16px;padding:18px;margin-bottom:16px;box-shadow:0 2px 10px rgba(15,26,61,.06)}
 h2{margin:0 0 4px;font-size:18px}.sub{color:var(--cinza);font-size:13px;margin:0 0 14px}
 .grade{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
 .bloco{border:1px solid #e3e7f2;border-radius:12px;padding:10px;text-align:center}
 .bloco .r{font-size:12px;color:var(--cinza)}.bloco .v{font-size:22px;font-weight:700;margin:4px 0}
 .bloco .f{font-size:12px;color:var(--cinza)}.agora{border:2px solid var(--amarelo)}
 .sem{font-size:12px;color:var(--cinza);padding:8px 0}
 .erro{margin-top:14px;background:#fff8e1;border-radius:10px;padding:10px 12px;font-size:13px}
 .aviso{font-size:12px;color:var(--cinza);line-height:1.5}
 a{color:var(--azul)}
</style></head><body>
<header><h1>Previsão da Balsa</h1><p>Ilhabela ↔ São Sebastião · atualizado {{ hora }}</p></header>
<main>
{% for chave, t in dados.terminais.items() %}
<section class="card">
 <h2>{{ t.nome }}</h2>
 <p class="sub">
 {% if t.ultimo_registro %}Última fila registrada: <b>{{ t.ultimo_registro.minutos }} min</b>, há {{ t.ultimo_registro.ha_minutos }} min
 {% else %}Nenhuma fila registrada ainda{% endif %}
 </p>
 <div class="grade">
 {% for h in t.horizontes %}
  <div class="bloco {% if loop.first %}agora{% endif %}">
   <div class="r">{{ h.rotulo }} · {{ h.horario }}</div>
   {% if h.previsao %}
    <div class="v">{{ h.previsao.mediana }} min</div>
    <div class="f">entre {{ h.previsao.minimo }} e {{ h.previsao.maximo }}</div>
    <div class="f">confiança {{ h.previsao.confianca }}</div>
   {% else %}<div class="sem">Ainda aprendendo</div>{% endif %}
  </div>
 {% endfor %}
 </div>
 <div class="erro">
 {% if t.autoteste.testes >= 10 %}
  <b>Margem de erro medida:</b> em {{ t.autoteste.testes }} testes com o passado, a previsão errou em média
  <b>{{ t.autoteste.erro_medio_min }} min</b>, e a fila real caiu dentro da faixa em
  <b>{{ t.autoteste.acerto_faixa_pct }}%</b> das vezes.
 {% else %}
  <b>Margem de erro:</b> ainda sem testes suficientes para medir ({{ t.autoteste.testes }} de 10).
  Com {{ t.registros }} registros até agora, trate qualquer número como estimativa inicial.
 {% endif %}
 </div>
</section>
{% endfor %}
<p class="aviso">
 <b>Como ler:</b> o número grande é a previsão mais provável. A faixa "entre X e Y" é onde a fila caiu
 em 8 de cada 10 situações parecidas. A margem de erro é medida pelo próprio sistema, comparando o que
 ele teria previsto com a fila que aconteceu. Ventos fortes e paralisações podem mudar tudo em minutos.
 Confira sempre o tempo oficial no site da Semil antes de sair.
</p>
</main></body></html>
"""

FORM = """
<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Registrar fila</title>
<style>body{font-family:system-ui,sans-serif;max-width:420px;margin:0 auto;padding:20px;background:#f4f6fb;color:#0f1a3d}
label{display:block;margin:12px 0 4px;font-weight:600}input,select,button{width:100%;padding:12px;font-size:16px;border-radius:10px;border:1px solid #cdd3e3}
button{background:#1739b8;color:#fff;border:0;margin-top:18px;font-weight:700}.msg{padding:10px;border-radius:10px;background:#fff8e1;margin-top:14px}</style>
</head><body><h2>Registrar fila real</h2>
{% if not ativo %}<p class="msg">Registro desativado: defina a variável ADMIN_PIN no Render para ativar.</p>{% else %}
<form method="post">
<label>Terminal</label><select name="terminal">
<option value="sao_sebastiao">São Sebastião → Ilhabela</option><option value="ilhabela">Ilhabela → São Sebastião</option></select>
<label>Tempo de fila (minutos)</label><input name="minutos" type="number" min="0" max="600" required>
<label>Observação (opcional)</label><input name="obs" placeholder="vento forte, 4 balsas...">
<label>PIN</label><input name="pin" type="password" required>
<button>Registrar</button></form>{% endif %}
{% if msg %}<p class="msg">{{ msg }}</p>{% endif %}
<p><a href="/">← Ver previsão</a></p></body></html>
"""


@app.get("/")
def inicio():
    dados = montar_dados()
    return render_template_string(PAGINA, dados=dados, hora=dados["gerado_em"][11:16])


@app.get("/api/previsao")
def api():
    return jsonify(montar_dados())


@app.route("/registrar", methods=["GET", "POST"])
def registrar():
    pin_correto = os.environ.get("ADMIN_PIN", "")
    msg = None
    if request.method == "POST" and pin_correto:
        if not hmac.compare_digest(request.form.get("pin", ""), pin_correto):
            msg = "PIN incorreto."
        else:
            terminal = request.form.get("terminal")
            try:
                minutos = float(request.form.get("minutos", ""))
            except ValueError:
                minutos = -1
            if terminal not in TERMINAIS or not (0 <= minutos <= 600):
                msg = "Dados inválidos."
            else:
                momento = banco.agora_local().replace(second=0, microsecond=0)
                obs = request.form.get("obs", "").strip()[:200]
                banco.gravar([{
                    "momento": momento.isoformat(), "fonte": "fila_manual", "chave": terminal,
                    "valor": minutos, "extra": {"observacao": obs} if obs else {},
                }])
                msg = f"Registrado: {TERMINAIS[terminal]} = {minutos:.0f} min às {momento:%H:%M}."
    return render_template_string(FORM, ativo=bool(pin_correto), msg=msg)


@app.get("/healthz")
def healthz():
    return "ok"


if __name__ == "__main__":
    app.run(debug=True, port=5000)
