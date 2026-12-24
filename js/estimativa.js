/* VAIDEBALSA — estimativa de referência da espera quando NÃO há relatos/medições.
   Faixas aproximadas por dia da semana, horário e sentido (ida de SS na sexta, volta de Ilhabela no domingo),
   com ajuste de feriados e alta temporada. São uma referência inicial: o site troca automaticamente
   pelo histórico real (esperas medidas) quando houver dados suficientes. Ajuste aqui se necessário. */
(function () {
  // Feriados nacionais (AAAA-MM-DD)
  var FERIADOS = [
    "2026-11-20", "2026-12-25",
    "2027-01-01", "2027-02-08", "2027-02-09", "2027-03-26", "2027-04-21", "2027-05-01",
    "2027-05-27", "2027-07-09", "2027-09-07", "2027-10-12", "2027-11-02", "2027-11-15", "2027-11-20", "2027-12-25"
  ];
  // Alta temporada: festas de fim de ano, janeiro e semana do Carnaval
  function altaTemporada(d) {
    var m = d.getMonth() + 1, dia = d.getDate(), iso = fmt(d);
    return (m === 12 && dia >= 20) || m === 1 || (iso >= "2027-02-05" && iso <= "2027-02-10");
  }
  function fmt(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function folga(d) { var w = d.getDay(); return w === 0 || w === 6 || FERIADOS.indexOf(fmt(d)) > -1; }
  function somaDias(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }

  // tipo do dia: "util", "ida" (véspera de folga: movimento de ida p/ Ilhabela),
  // "sabado", "volta" (último dia de folga: retorno de Ilhabela), "folga-meio"
  function tipoDia(d) {
    var hoje = folga(d), amanha = folga(somaDias(d, 1)), ontem = folga(somaDias(d, -1));
    if (!hoje && amanha) return "ida";
    if (hoje && !amanha) return "volta";
    if (hoje && !ontem) return "sabado";       // primeiro dia de folga
    if (hoje) return "folga-meio";
    return "util";
  }
  function periodo(h) {
    if (h < 6) return "madrugada";
    if (h < 10) return "manha";
    if (h < 14) return "dia";
    if (h < 18) return "tarde";
    if (h < 22) return "noite";
    return "tarde-noite";
  }
  // [mín, máx] em minutos — calibrado em 23/11/2026 com a espera oficial publicada pela AcquaVias
  // (dia útil: São Sebastião ~30 min, Ilhabela ~60 min). O lado de Ilhabela costuma esperar mais.
  var UTIL_SS = { madrugada: [20, 50], manha: [20, 40], dia: [25, 40], tarde: [25, 45], noite: [20, 40], "tarde-noite": [15, 30] };
  var UTIL_IB = { madrugada: [20, 50], manha: [45, 70], dia: [45, 75], tarde: [45, 75], noite: [30, 60], "tarde-noite": [20, 40] };
  var TABELA = {
    util: { "sao-sebastiao": UTIL_SS, ilhabela: UTIL_IB },
    ida: {
      "sao-sebastiao": { madrugada: [20, 50], manha: [25, 45], dia: [40, 70], tarde: [60, 100], noite: [70, 120], "tarde-noite": [40, 70] },
      ilhabela: UTIL_IB
    },
    sabado: {
      "sao-sebastiao": { madrugada: [20, 50], manha: [60, 100], dia: [45, 75], tarde: [30, 50], noite: [25, 45], "tarde-noite": [15, 30] },
      ilhabela: { madrugada: [20, 50], manha: [30, 50], dia: [40, 60], tarde: [45, 75], noite: [40, 60], "tarde-noite": [20, 40] }
    },
    "folga-meio": {
      "sao-sebastiao": { madrugada: [20, 50], manha: [40, 70], dia: [40, 60], tarde: [30, 50], noite: [25, 45], "tarde-noite": [15, 30] },
      ilhabela: { madrugada: [20, 50], manha: [30, 50], dia: [45, 75], tarde: [50, 80], noite: [45, 75], "tarde-noite": [25, 45] }
    },
    volta: {
      "sao-sebastiao": { madrugada: [20, 50], manha: [30, 50], dia: [25, 45], tarde: [25, 40], noite: [20, 35], "tarde-noite": [15, 30] },
      ilhabela: { madrugada: [20, 50], manha: [45, 75], dia: [60, 100], tarde: [90, 150], noite: [60, 100], "tarde-noite": [30, 60] }
    }
  };
  var NOMES_TIPO = { util: "dia útil", ida: "véspera de folga", sabado: "início de folga", "folga-meio": "dia de folga", volta: "último dia de folga" };

  function arred(v) { return Math.round(v / 5) * 5; }
  function texto(m) {
    if (m < 60) return m + " min";
    var h = Math.floor(m / 60), r = m % 60;
    return h + "h" + (r ? String(r).padStart(2, "0") : "");
  }

  function faixaEm(lado, d, h) {
    var x = new Date(d); x.setHours(h, 30, 0, 0);
    var f = TABELA[tipoDia(x)][lado][periodo(h)].slice();
    if (altaTemporada(x)) f = [arred(f[0] * 1.5), arred(f[1] * 1.5)];
    return f;
  }
  // valor único (o mesmo em todo o site): ponto médio da faixa, suavizado com as horas vizinhas
  // para não dar "degraus" na troca de período (a madrugada não se mistura com o resto do dia)
  function valorEm(lado, d, h) {
    var lo = h < 6 ? 0 : 6, hi = h < 6 ? 5 : 23;
    function m(hh) { var f = faixaEm(lado, d, hh); return (f[0] + f[1]) / 2; }
    return Math.max(5, arred((m(Math.max(lo, h - 1)) + 2 * m(h) + m(Math.min(hi, h + 1))) / 4));
  }

  window.VDB_ESTIMATIVA = function (lado, quando) {
    var d = quando ? new Date(quando) : new Date(new Date().toLocaleString("en-US", { timeZone: "America/Sao_Paulo" }));
    var h = d.getHours(), tipo = tipoDia(d), per = periodo(h);
    var faixa = faixaEm(lado, d, h), valor = valorEm(lado, d, h);
    var alta = altaTemporada(d);
    return {
      min: faixa[0], max: faixa[1], valor: valor,
      texto: texto(valor),
      faixa: faixa[1] < 60 ? "entre " + faixa[0] + " e " + faixa[1] + " min" : "entre " + texto(faixa[0]) + " e " + texto(faixa[1]),
      madrugada: per === "madrugada",
      contexto: NOMES_TIPO[tipo] + (alta ? ", alta temporada" : ""),
      nivel: valor < 20 ? "verde" : valor > 60 ? "vermelho" : "amarelo"
    };
  };

  // Número oficial "parado": 1h ou mais de espera repetida sem mudar por 3 horas ou mais.
  // Visto em 22/12/2026: a AcquaVias publicou 120 min em Ilhabela das 15h às 21h, com a pista vazia nas câmeras.
  // O número parado não aparece no site. No lugar vai o tempo aproximado pelas câmeras (VDB_FAIXA_CAMERA);
  // sem leitura confirmada das câmeras, só "Veja a câmera", sem número. O Google não entra aqui: em 23/12/2026
  // ele marcou +2 e +5 min com fila longa nos dois lados.
  // horas = retorno de espera_oficial_12h (média por hora); cameras = retorno de fila_cameras (SQL 016)
  // devolve null ou { desde: "15h", horas: 5, nivel: 0 a 3 ou null, faixa: [min, max] ou null }
  function horaSP(t) { return +new Intl.DateTimeFormat("pt-BR", { hour: "numeric", hour12: false, timeZone: "America/Sao_Paulo" }).format(new Date(t)) % 24; }
  // TESTE de um dia (pedido em 23/12/2026): até essa data, inclusive, a nossa estimativa pelas câmeras é o número principal,
  // mesmo sem o oficial travar. Desliga sozinho à meia-noite; para repetir, trocar a data.
  var TESTE_ATE = "2026-12-23";
  function emTeste() { return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date()) <= TESTE_ATE; }
  window.VDB_PARADO = function (horas, oficial, lado, cameras) {
    var pr = travado(horas, oficial, lado, cameras);
    if (pr || !oficial || !emTeste()) return pr;
    var nivel = nivelCamera(lado, cameras), v = oficial[lado === "ilhabela" ? "ib" : "ss"];
    if (nivel == null || v == null) return null;
    var f = window.VDB_FAIXA_CAMERA(nivel, oficial.balsas);
    if (nivel === 3 && v > f[1]) return null;   // fila longa pode seguir além da imagem: vale o oficial, que é maior
    return { teste: true, nivel: nivel, faixa: f };
  };
  function nivelCamera(lado, cameras) {
    var cam = (Array.isArray(cameras) ? cameras : []).filter(function (x) { return x.lado === lado && Date.now() - new Date(x.lido_em).getTime() < 30 * 60000; })[0];
    return cam && cam.nivel != null ? cam.nivel : null;
  }
  function travado(horas, oficial, lado, cameras) {
    var c = lado === "ilhabela" ? "ib" : "ss", v = oficial ? oficial[c] : null;
    if (v == null || v < 60 || !Array.isArray(horas)) return null;
    if (v === 60 && oficial.balsas != null && oficial.balsas <= 2) return null;   // madrugada: 1 ou 2 balsas, 60 min fixo é normal
    var l = horas.map(function (d) { return { t: new Date(d.hora).getTime(), v: d[c] }; }).sort(function (a, b) { return b.t - a.t; });
    var ini = null;
    for (var i = 0; i < l.length; i++) {
      if (l[i].v !== v || (ini != null && ini - l[i].t > 3600000)) break;
      ini = l[i].t;
    }
    var n = ini == null ? 0 : (new Date(oficial.lido_em).getTime() - ini) / 3600000;
    if (n < 3) return null;
    var nivel = nivelCamera(lado, cameras);
    return { nivel: nivel, faixa: nivel == null ? null : window.VDB_FAIXA_CAMERA(nivel, oficial.balsas), horas: Math.floor(n), desde: horaSP(ini) + "h" };
  }
  // Tempo aproximado [mín, máx] pelo nível da fila nas câmeras e pelas balsas em operação.
  // Base de 23/12/2026: 38 min medidos em São Sebastião às 7h42, com 10 balsas (fila longa vista às 8h03). Com 1 ou 2
  // balsas, a espera oficial típica é 60 min. São faixas iniciais: ajustar com mais medições (aba do motor no painel).
  window.VDB_FAIXA_CAMERA = function (nivel, balsas) {
    var t = balsas != null && balsas <= 2 ? [[30, 60], [45, 60], [60, 90], [90, 120]]
      : balsas != null && balsas <= 4 ? [[20, 30], [30, 45], [45, 60], [60, 90]]
      : [[20, 30], [20, 40], [30, 45], [40, 60]];
    return t[Math.max(0, Math.min(3, nivel))];
  };
  // Aviso "as câmeras mostram fila longa" ao lado do número oficial, quando ele está abaixo de 40 min e as câmeras confirmam
  // fila longa. O oficial continua sendo o número principal. Visto em 23/12/2026: em Ilhabela as câmeras confirmaram a fila
  // às 9h15 e o oficial só saiu de 30 min às 11h30. Só das 6h às 19h: à noite a leitura ainda não foi conferida.
  window.VDB_AVISO_FILA = function (horas, oficial, lado, cameras, avisos) {
    var v = oficial ? oficial[lado === "ilhabela" ? "ib" : "ss"] : null, h = horaSP(Date.now());
    if (v == null || v >= 40 || h < 6 || h >= 19) return false;
    if (window.VDB_TRAVESSIA_PARADA(oficial, avisos) || window.VDB_PARADO(horas, oficial, lado, cameras)) return false;
    return nivelCamera(lado, cameras) === 3;
  };
  // Travessia parada: 0 balsas no dado oficial ou aviso do painel dizendo que parou. Nesse caso o site não mostra tempo.
  window.VDB_TRAVESSIA_PARADA = function (oficial, avisos) {
    if (oficial && oficial.balsas === 0) return true;
    return (Array.isArray(avisos) ? avisos : []).some(function (a) {
      var t = String(a.texto || "").toLowerCase();
      return /(balsas?|travessia)[^.!]{0,40}(parad|paralisad|suspens|interrompid)|(parad|paralisa|suspens|interrup)[^.!]{0,25}(balsa|travessia)/.test(t) &&
        !/(não|nao|sem |voltou|voltaram|normaliz|retom|exemplo)/.test(t);
    });
  };
  // Horas travadas no histórico: 3 ou mais horas seguidas com a mesma espera de 1h ou mais. Devolve { ms da hora: true }.
  window.VDB_TRAVADAS = function (horas, lado) {
    var c = lado === "ilhabela" ? "ib" : "ss", fora = {}, seq = [];
    var l = (Array.isArray(horas) ? horas : []).map(function (d) { return { t: new Date(d.hora).getTime(), v: d[c] }; }).sort(function (a, b) { return a.t - b.t; });
    function fecha() { if (seq.length >= 3 && seq[0].v >= 60) seq.forEach(function (x) { if (x.v !== 60 || horaSP(x.t) >= 6) fora[x.t] = true; }); seq = []; }   // 60 fixo de madrugada é normal
    l.forEach(function (x) {
      var u = seq[seq.length - 1];
      if (u && (u.v !== x.v || x.t - u.t > 3600000)) fecha();
      if (x.v != null) seq.push(x);
    });
    fecha();
    return fora;
  };
})();
