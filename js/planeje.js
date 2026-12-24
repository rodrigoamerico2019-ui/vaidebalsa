/* VAIDEBALSA — "Planeje a travessia": próximas horas, 7 dias hora a hora (registrado x previsão),
   vento por hora e melhor janela.
   Previsão (PROJETO.md): mediana de casos parecidos do histórico da espera oficial, com faixa de 8 em 10 casos
   (p10–p90), confiança e autoteste — calculada no banco (SQL 012, previsao_semana / previsao_qualidade_atual).
   Com menos de 5 casos parecidos não mostra número ("ainda aprendendo").
   Enquanto o SQL 012 não roda, usa a estimativa de referência (js/estimativa.js). */
(function () {
  var cfg = window.VAIDEBALSA || {};
  var raiz = document.getElementById("planeje");
  if (!raiz || !window.VDB_ESTIMATIVA) return;
  var NOMES = { "sao-sebastiao": "São Sebastião", ilhabela: "Ilhabela" };
  var SEMANA = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  var ALERTA_VENTO = 40;               // km/h — rajadas a partir daqui merecem atenção
  var lado = "sao-sebastiao", diaSel = 0;
  var oficialAgora = false, vento = {}, clima = {}, registrado = {}, aoVivo = {}, GW = 720, GL = 30, GR = 6;
  var longa = {}, parado = {}, medidoAgora = {}, modelo = {}, temModelo = false, qualidade = {}, transito = [], semBalsa = false;
  try { lado = localStorage.getItem("vdb-planeje-lado") || lado; } catch (e) {}
  if (!NOMES[lado]) lado = "sao-sebastiao";

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function agoraSP() { return new Date(new Date().toLocaleString("en-US", { timeZone: "America/Sao_Paulo" })); }
  function iso(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }
  function dia(n) { var d = agoraSP(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return d; }
  function hhmm(m) { if (m < 60) return m + " min"; var h = Math.floor(m / 60), r = m % 60; return h + "h" + (r ? String(r).padStart(2, "0") : ""); }
  function arred(v) { return Math.max(5, Math.round(v / 5) * 5); }
  function confianca(n) { return n == null ? null : n >= 50 ? "alta" : n >= 20 ? "média" : "baixa"; }
  function faixa(p) { return p.lo != null && p.hi != null && p.hi > p.lo ? "entre " + p.lo + " e " + p.hi + " min" : null; }
  function altaTemporada(d) { var m = d.getMonth() + 1, x = iso(d); return (m === 12 && d.getDate() >= 20) || m === 1 || (x >= "2027-02-05" && x <= "2027-02-10"); }

  // previsão da hora: modelo do banco (com faixa) ou, sem o SQL 012, a estimativa de referência
  function previsto(l, d, h) {
    if (temModelo) {
      var x = modelo[l + "|" + iso(d) + "|" + h];
      // Alta temporada: o histórico (desde 23/11/2026) só tem semanas calmas. Vale a estimativa de temporada quando ela for maior.
      // Rever em fev/2027, quando o histórico já tiver Natal, Réveillon e janeiro.
      if (altaTemporada(d)) {
        var td = new Date(d); td.setHours(h, 30, 0, 0);
        var es = window.VDB_ESTIMATIVA(l, td);
        if (!x || x.m == null || es.valor > x.m) return { v: es.valor, lo: x && x.lo != null ? Math.min(x.lo, es.min) : es.min, hi: x && x.hi != null ? Math.max(x.hi, es.max) : es.max, n: x ? x.n : 0, temporada: true };
      }
      if (x && x.m != null) return { v: x.m, lo: x.lo, hi: x.hi, n: x.n };
      return { v: null, aprendendo: true, n: x ? x.n : 0 };
    }
    var t = new Date(d); t.setHours(h, 30, 0, 0);
    var e = window.VDB_ESTIMATIVA(l, t);
    return { v: e.valor, lo: e.min, hi: e.max, n: null, ref: true };
  }
  // Fila fora do normal agora: quanto do excesso (espera de agora − mediana da hora) ainda resta k horas depois.
  // Medido em 22/12/2026 no histórico oficial: 68 horas com 30+ min de excesso, em 9 dias. [mediana, p10, p90]
  // Sem isso, com 2h de fila a previsão dizia 30 min para a hora seguinte. Refazer a conta quando houver mais histórico.
  var RESTA = [null, [1, .3, 1.5], [1, 0, 2], [.33, 0, 2], [0, 0, 1.88], [0, 0, 1.56], [0, 0, 1.03], [0, 0, .23]];
  function excessoAgora() {
    if (!temModelo || aoVivo[lado] == null || parado[lado]) return 0;   // número parado não empurra a previsão
    var base = previsto(lado, dia(0), agoraSP().getHours());
    return base.v == null ? 0 : aoVivo[lado] - base.v;
  }
  function comFilaDeAgora(p, k, exc) {
    var f = RESTA[k];
    if (!f || exc < 30 || p.v == null) return p;
    return { v: arred(p.v + f[0] * exc), lo: arred(Math.min(p.lo, p.v) + f[1] * exc), hi: arred(Math.max(p.hi, p.v) + f[2] * exc), n: p.n, temporada: p.temporada, ajustada: true };
  }
  // série de 24 horas do dia n: registrado (hoje, horas que já passaram) ou previsão
  function serie(n) {
    var d = dia(n), hAgora = agoraSP().getHours(), exc = excessoAgora(), out = [];
    for (var h = 0; h < 24; h++) {
      var reg = n === 0 && h <= hAgora ? registrado[lado + "|" + h] : null;
      if (n === 0 && h === hAgora && aoVivo[lado] != null) reg = aoVivo[lado];
      if (semBalsa && n === 0 && h >= hAgora && h <= hAgora + 4) { out.push({ v: null, h: h }); continue; }   // travessia parada: sem tempo
      if (n === 0 && h === hAgora && parado[lado]) {   // número oficial travado: tempo aproximado pelas câmeras ou nenhum número
        var fx = parado[lado].faixa;
        out.push(fx ? { v: arred((fx[0] + fx[1]) / 2), lo: fx[0], hi: fx[1], est: true, h: h } : { v: null, est: true, h: h }); continue;
      }
      var p = reg != null ? { v: reg, reg: true } : comFilaDeAgora(previsto(lado, d, h), n * 24 + h - hAgora, exc);
      p.h = h; p.passado = n === 0 && h < hAgora;
      out.push(p);
    }
    return out;
  }
  // melhor janela de 3 horas entre 6h e 23h (hoje: só daqui para frente), só com horas previstas
  function melhorJanela(s, n) {
    var ini = n === 0 ? Math.max(6, agoraSP().getHours() + 1) : 6, melhor = null;
    for (var h = ini; h + 3 <= 24; h++) {
      if (s[h].v == null || s[h + 1].v == null || s[h + 2].v == null) continue;
      var soma = s[h].v + s[h + 1].v + s[h + 2].v;
      if (!melhor || soma < melhor.soma) melhor = { h: h, soma: soma };
    }
    return melhor;
  }
  function pico(s) { return s.slice(6).reduce(function (m, p) { return p.v != null && (!m || p.v > m.v) ? p : m; }, null); }
  function emoji(c) {
    if (c == null) return "";
    if (c === 0) return "☀️"; if (c <= 2) return "🌤️"; if (c === 3) return "☁️"; if (c <= 48) return "🌫️";
    if (c <= 67 || (c >= 80 && c <= 82)) return "🌧️"; if (c <= 77) return "🌨️"; return "⛈️";
  }
  function ventoEm(n, h) { return vento[iso(dia(n)) + "|" + h]; }

  // ---------- desenho ----------
  function desenhar() {
    var agora = agoraSP(), hAgora = agora.getHours(), hoje = serie(0);

    // 1) próximas horas
    var prox = [{ rot: "Agora", p: hoje[hAgora] }];
    for (var i = 1; i <= 4; i++) {
      var hh = hAgora + i, n = hh > 23 ? 1 : 0, s = n ? serie(1) : hoje;
      prox.push({ rot: (hh % 24) + "h", p: s[hh % 24] });
    }
    var vals = prox.map(function (x) { return x.p.v; }).filter(function (v) { return v != null; });
    var maxP = Math.max.apply(null, prox.map(function (x) { return x.p.hi || x.p.v || 0; }).concat([30]));
    var futuros = prox.slice(1).filter(function (x) { return x.p.v != null; });
    var menor = futuros.reduce(function (m, x) { return !m || x.p.v < m.p.v ? x : m; }, null);
    var a0 = prox[0].p.v, ultimo = futuros[futuros.length - 1];
    var frase = semBalsa ? "Travessia parada agora: confira com a AcquaVias antes de sair" : parado[lado] ? (parado[lado].faixa ? "Cerca de " + parado[lado].faixa.join(" a ") + " min agora, pelas câmeras" : "Sem número confiável agora: veja a câmera")
      : longa[lado] ? "As câmeras mostram fila longa agora: olhe antes de sair"
      : futuros.length && futuros[0].p.ajustada ? "⚠️ Fila bem acima do normal: deve continuar alta nas próximas 2 horas"
      : !futuros.length ? "Ainda aprendendo o movimento destas horas"
      : a0 != null && a0 <= 20 && menor.p.v <= 25 ? "Fila tranquila nas próximas horas"
      : a0 != null && menor.p.v < a0 - 10 ? "Fila menor a partir das " + menor.rot
      : a0 != null && ultimo.p.v > a0 + 10 ? "A fila tende a aumentar: melhor ir agora" : "Espera parecida nas próximas horas";
    var htmlProx = '<div class="pl-card"><div class="pl-cab"><h3>Próximas horas</h3><small>saindo de ' + NOMES[lado] + "</small></div>" +
      '<p class="pl-frase' + (frase.indexOf("⚠️") === 0 ? " alerta" : "") + '">' + esc(frase) + "</p>" +
      '<div class="pl-barras">' + prox.map(function (x, k) {
        var p = x.p;
        if (p.v == null) return '<div class="pl-col aprendendo' + (k === 0 ? " agora" : "") + '"><b>–</b><div class="pl-trilho"><span style="height:8%"></span></div><small>' + x.rot + "</small></div>";
        var f = !p.reg && p.lo != null ? '<i class="pl-fx">' + p.lo + "–" + p.hi + "</i>" : "";
        return '<div class="pl-col ' + (incerta(p) ? "incerto" : corDe(p.v)) + (k === 0 ? " agora" : "") + '"><b>' + p.v + "</b>" + f + '<div class="pl-trilho"><span style="height:' + Math.max(8, p.v / maxP * 100) + '%"></span></div><small>' + x.rot + "</small></div>";
      }).join("") + "</div>" +
      '<p class="pl-nota">' + (semBalsa ? "Sem previsão enquanto a travessia estiver parada." : parado[lado] && parado[lado].teste ? "Agora: estimativa Vai de Balsa, pelo tamanho da fila nas câmeras." : parado[lado] ? "Agora: " + (parado[lado].faixa ? "tempo aproximado pelas câmeras, porque" : "sem número, porque") + " o dado oficial está travado. A câmera é a referência." : prox[0].p.reg ? (oficialAgora && !medidoAgora[lado] ? "Agora: espera oficial da AcquaVias." : "Agora: média de quem mediu a espera na última hora.") : "Agora: previsão (ainda sem dado nesta hora).") +
      (semBalsa ? "" : futuros.length && futuros[0].p.ajustada ? " Próximas horas: ajustadas pela fila de agora. Em fila alta a faixa fica larga, porque ela pode sumir ou crescer." : temModelo ? " Próximas horas: o número mais provável e, embaixo, a faixa onde caíram 8 de cada 10 casos parecidos." : " Próximas horas: estimativa de referência, em minutos.") + "</p></div>";

    desenharSaio(prox);

    // 2) 7 dias
    var dias = [];
    for (var n2 = 0; n2 < 7; n2++) {
      var sd = serie(n2), d = dia(n2), pk = pico(n2 === 0 ? sd.map(function (p, h) { return h < hAgora ? { h: h, v: null } : p; }) : sd);
      dias.push({ n: n2, d: d, pico: pk ? pk.v : null, clima: clima[iso(d)] });
    }
    var sSel = serie(diaSel), jan = melhorJanela(sSel, diaSel);
    var pkSel = pico(sSel.map(function (p, h) { return diaSel === 0 && h < hAgora ? { h: h, v: null } : p; }));
    var htmlDias = '<div class="pl-dias" role="tablist" aria-label="Escolha o dia">' + dias.map(function (x) {
      var nivel = x.pico == null ? "cinza" : x.pico <= 30 ? "verde" : x.pico >= 60 ? "vermelho" : "amarelo";
      return '<button role="tab" data-dia="' + x.n + '" aria-selected="' + (x.n === diaSel) + '" class="pl-dia ' + nivel + '">' +
        "<small>" + (x.n === 0 ? "Hoje" : SEMANA[x.d.getDay()]) + "</small><b>" + x.d.getDate() + "</b><i>" + emoji(x.clima) + "</i><em>" + (x.pico == null ? "aprend." : hhmm(x.pico)) + "</em></button>";
    }).join("") + "</div>";

    // gráfico de barras por hora (SVG), com a faixa provável de cada hora
    var W = Math.max(300, Math.min(900, (raiz.clientWidth || 720) - 44)), estreito = W < 520;
    var H = estreito ? 190 : 210, M = { t: 18, r: 6, b: 44, l: 30 };
    GW = W; GL = M.l; GR = M.r;
    var maxV = Math.max(60, Math.ceil(Math.max.apply(null, sSel.map(function (p) { return Math.max(p.v || 0, p.ref ? 0 : p.hi || 0); })) / 30) * 30);
    var bw = (W - M.l - M.r) / 24;
    var y = function (v) { return H - M.b - v / maxV * (H - M.t - M.b); };
    var svg = '<svg viewBox="0 0 ' + W + " " + H + '" class="pl-svg" role="img" aria-label="Espera prevista por hora em ' + (diaSel === 0 ? "hoje" : SEMANA[dia(diaSel).getDay()]) + ', saindo de ' + NOMES[lado] + '">';
    for (var v = 0; v <= maxV; v += maxV > 120 ? 60 : 30) {
      svg += '<line x1="' + M.l + '" x2="' + (W - M.r) + '" y1="' + y(v) + '" y2="' + y(v) + '" class="g-grade' + (v === 0 ? " base" : "") + '"/>' +
        '<text x="' + (M.l - 6) + '" y="' + (y(v) + 4) + '" class="g-eixo" text-anchor="end">' + v + "′</text>";
    }
    if (jan) svg += '<rect x="' + (M.l + jan.h * bw) + '" y="' + M.t + '" width="' + (3 * bw) + '" height="' + (H - M.t - M.b) + '" class="pl-janela" rx="6"/>';
    sSel.forEach(function (p) {
      var x0 = M.l + p.h * bw;
      if (p.v == null) {   // ainda aprendendo: marca neutra, sem número
        svg += '<rect data-h="' + p.h + '" x="' + (x0 + 2) + '" y="' + (H - M.b - 6) + '" width="' + (bw - 4) + '" height="6" rx="2" class="pl-b aprendendo"/>';
        return;
      }
      var cls = p.reg ? "reg" : p.passado ? "passou" : "prev";
      if (diaSel === 0 && p.h === hAgora) cls += " atual";
      if (!p.passado || p.reg) cls += !p.reg && incerta(p) && diaSel === 0 ? "" : " " + corDe(p.v);
      svg += '<rect data-h="' + p.h + '" x="' + (x0 + 2) + '" y="' + y(p.v) + '" width="' + (bw - 4) + '" height="' + Math.max(2, H - M.b - y(p.v)) + '" rx="3" class="pl-b ' + cls + '"/>';
      if (!p.reg && !p.ref && p.lo != null && p.hi > p.lo) {
        var cxm = x0 + bw / 2;
        svg += '<line x1="' + cxm + '" x2="' + cxm + '" y1="' + y(p.hi) + '" y2="' + y(p.lo) + '" class="pl-fx-l"/>' +
          '<line x1="' + (cxm - bw * .22) + '" x2="' + (cxm + bw * .22) + '" y1="' + y(p.hi) + '" y2="' + y(p.hi) + '" class="pl-fx-l"/>' +
          '<line x1="' + (cxm - bw * .22) + '" x2="' + (cxm + bw * .22) + '" y1="' + y(p.lo) + '" y2="' + y(p.lo) + '" class="pl-fx-l"/>';
      }
    });
    for (var h2 = 0; h2 < 24; h2 += estreito ? 6 : 3) {
      svg += '<text x="' + (M.l + h2 * bw + bw / 2) + '" y="' + (H - M.b + 15) + '" class="g-eixo" text-anchor="middle">' + String(h2).padStart(2, "0") + "h</text>";
    }
    // linha do vento (rajadas) embaixo
    svg += '<text x="' + (M.l - 6) + '" y="' + (H - 8) + '" class="g-eixo" text-anchor="end">💨</text>';
    for (var h3 = 0; h3 < 24; h3 += estreito ? 3 : 2) {
      var r = ventoEm(diaSel, h3);
      if (r != null) svg += '<text x="' + (M.l + h3 * bw + bw / 2) + '" y="' + (H - 8) + '" class="g-eixo pl-vento' + (r >= ALERTA_VENTO ? " forte" : "") + '" text-anchor="middle">' + r + "</text>";
    }
    svg += '<rect class="g-alvo" x="' + M.l + '" y="' + M.t + '" width="' + (W - M.l - M.r) + '" height="' + (H - M.t) + '" fill="transparent"/></svg>';

    var temReg = sSel.some(function (p) { return p.reg; }), temAprend = sSel.some(function (p) { return p.v == null; });
    var q = qualidade[lado], htmlQual = "", htmlAlta = "";
    if (temModelo) {
      htmlQual = q && q.testes
        ? '<p class="pl-qual">📏 <b>Como a previsão vem acertando</b> (saindo de ' + NOMES[lado] + ", últimos 14 dias): erro médio de <b>" + Math.round(q.erro_medio) + " min</b>; a faixa acertou <b>" + Math.round(q.acerto_faixa) + "%</b> das vezes (" + q.testes + " horas testadas).</p>"
        : '<p class="pl-qual">📏 A previsão ainda está se testando: em poucos dias aparece aqui quanto ela erra.</p>';
      if (altaTemporada(dia(diaSel))) htmlAlta = '<p class="pl-qual alerta">⚠️ Alta temporada: a previsão ainda não tem um fim de ano no histórico. Nestes dias mostramos uma estimativa de temporada, mais incerta. Confira a espera oficial antes de sair.</p>';
    }
    var htmlSete = '<div class="pl-card pl-largo"><div class="pl-cab"><h3>Planeje a travessia</h3><small>7 dias · saindo de ' + NOMES[lado] + "</small></div>" + htmlDias + htmlAlta +
      (pkSel ? '<p class="pl-pico"><b>' + hhmm(pkSel.v) + "</b> no pico · " + (pkSel.reg ? "registrado" : "previsto") + " às " + pkSel.h + "h" + (diaSel === 0 ? " · hoje" : "") +
        (!pkSel.reg && !pkSel.ref && faixa(pkSel) ? " · " + faixa(pkSel) : "") + "</p>"
        : '<p class="pl-pico">Ainda aprendendo este tipo de dia: falta histórico para prever com faixa honesta.</p>') +
      '<div class="pl-area">' + svg + "</div>" +
      '<p class="pl-dica" aria-live="polite">Toque numa hora para ver a espera e o vento</p>' +
      '<div class="pl-leg">' + (temReg ? '<span><i class="reg"></i>cor forte: registrado</span>' : "") + '<span><i class="prev"></i>cor clara: previsão</span><span><i class="n1"></i>até 30 min</span><span><i class="n2"></i>até 1h</span><span><i class="n3"></i>mais de 1h</span>' +
      (temModelo ? '<span><i class="fx"></i>faixa provável</span>' : "") + (temAprend ? '<span><i class="apr"></i>aprendendo</span>' : "") +
      '<span><i class="jan"></i>melhor janela</span><span>💨 rajadas km/h</span></div>' +
      htmlQual +
      (jan ? '<div class="pl-melhor"><img src="img/mascote.webp" alt="" width="44" height="44" loading="lazy"><div><small>Melhor janela ' + (diaSel === 0 ? "hoje" : "no dia") + "</small><b>" + jan.h + "h – " + ((jan.h + 3) % 24) + "h</b></div><span>👍 " + (htmlAlta || sSel[jan.h].ajustada ? "espera a partir de ~" : "espera de ~") + hhmm(arred(jan.soma / 3)) + "</span></div>" : "") +
      "</div>";

    // 3) vento — próximas horas
    var vs = [];
    for (var k2 = 0; k2 <= 4; k2++) { var hv = hAgora + k2; vs.push({ rot: k2 ? (hv % 24) + "h" : "Agora", v: ventoEm(hv > 23 ? 1 : 0, hv % 24) }); }
    var htmlVento = "";
    if (vs.some(function (x) { return x.v != null; })) {
      var maxW = Math.max(ALERTA_VENTO + 10, Math.max.apply(null, vs.map(function (x) { return x.v || 0; })));
      var forte = vs.some(function (x) { return x.v >= ALERTA_VENTO; });
      htmlVento = '<div class="pl-card"><div class="pl-cab"><h3>Vento na travessia</h3><small>rajadas · km/h</small></div>' +
        '<p class="pl-frase' + (forte ? " alerta" : "") + '">' + (forte ? "⚠️ Rajadas fortes: a balsa pode atrasar ou parar" : "Vento abaixo do nível de atenção") + "</p>" +
        '<div class="pl-barras vento" style="--limite:' + Math.round(ALERTA_VENTO / maxW * 100) + 'px"><i class="pl-limite"><em>' + ALERTA_VENTO + " km/h</em></i>" + vs.map(function (x, k) {
          return '<div class="pl-col' + (k === 0 ? " agora" : "") + (x.v >= ALERTA_VENTO ? " forte" : "") + '"><b>' + (x.v == null ? "–" : x.v) + '</b><div class="pl-trilho"><span style="height:' + Math.max(6, (x.v || 0) / maxW * 100) + '%"></span></div><small>' + x.rot + "</small></div>";
        }).join("") + "</div>" +
        '<p class="pl-nota">Previsão do Open-Meteo para o canal. A decisão de parar a travessia é sempre da operadora e da Marinha.</p></div>';
    }

    raiz.innerHTML = '<div class="pl-grade">' + htmlProx + htmlTransito() + htmlVento + "</div>" + htmlSete;
    ligar(sSel);
  }

  // trânsito agora nas estradas de acesso (Google Routes, SQL 013) — só o "agora", sem histórico
  function htmlTransito() {
    var ida = transito.filter(function (t) { return t.sentido === "ida"; }), volta = transito.filter(function (t) { return t.sentido === "volta"; });
    var mostrar = lado === "ilhabela" ? volta.concat(ida) : ida.concat(volta);
    if (!mostrar.length) return "";
    var nivel = function (a) { return a >= 30 ? "vermelho" : a >= 10 ? "amarelo" : "verde"; };
    // a Tamoios é medida a partir de São José dos Campos; o atraso de São Paulo inclui o trânsito da capital
    var atrasoDe = function (id) { return ida.reduce(function (m, t) { return t.rota === id ? (t.atraso || 0) : m; }, 0); };
    var serra = atrasoDe("sjc"), capital = atrasoDe("sp"), rio = atrasoDe("bertioga");
    var saida = volta.reduce(function (m, t) { return Math.max(m, t.atraso || 0); }, 0);
    var frase = lado === "ilhabela"
      ? (saida >= 15 ? "⚠️ Trânsito pesado para chegar à balsa em Ilhabela" : "Acesso à balsa em Ilhabela sem lentidão forte")
      : (serra >= 30 ? "⚠️ Muito movimento na Tamoios: a fila em São Sebastião tende a aumentar nas próximas 2 a 3 horas"
        : serra >= 10 ? "Movimento moderado na Tamoios"
        : capital >= 30 ? "Trânsito pesado saindo de São Paulo; Tamoios livre por enquanto"
        : rio >= 20 ? "Tamoios livre; lentidão na Rio-Santos" : "Tamoios sem lentidão forte agora");
    var mais = mostrar.reduce(function (m, t) { return !m || new Date(t.lido_em) > new Date(m) ? t.lido_em : m; }, null);
    var min = mais ? Math.max(0, Math.round((Date.now() - new Date(mais).getTime()) / 60000)) : null;
    return '<div class="pl-card"><div class="pl-cab"><h3>Estradas agora</h3><small>trânsito até a balsa</small></div>' +
      '<p class="pl-frase' + (frase.indexOf("⚠️") === 0 ? " alerta" : "") + '">' + esc(frase) + "</p>" +
      '<ul class="pl-rotas">' + mostrar.map(function (t) {
        var a = t.atraso || 0;
        return '<li><span>' + esc(t.nome) + "</span><b class=\"" + nivel(a) + '">' + (a ? "+" + a + " min" : "normal") + "</b><small>" + hhmm(t.minutos) + " agora</small></li>";
      }).join("") + "</ul>" +
      '<p class="pl-nota">Tempo com trânsito, comparado ao tempo sem trânsito. Fonte: Google' + (min != null ? ", atualizado há " + min + " min" : "") + ".</p></div>";
  }

  // ---------- topo do site: "Saio agora ou espero?" ----------
  function corDe(v) { return v <= 30 ? "verde" : v < 60 ? "amarelo" : "vermelho"; }
  function incerta(p) { return !p.reg && p.lo != null && p.hi - p.lo >= 60; }   // faixa larga demais para cravar uma cor
  function desenharSaio(prox) {
    var el = document.getElementById("saio");
    if (!el) return;
    var agoraV = prox[0].p.v, fut = prox.slice(1).filter(function (x) { return x.p.v != null; });
    if (semBalsa || !temModelo || !fut.length || (!parado[lado] && (agoraV == null || !prox[0].p.reg))) { el.hidden = true; el.parentNode.classList.remove("com-saio"); return; }
    var melhor = fut.reduce(function (m, x) { return !m || x.p.v < m.p.v ? x : m; }, null);
    var pior = fut.reduce(function (m, x) { return !m || x.p.v > m.p.v ? x : m; }, null);
    var t, sub, cor;
    var par = parado[lado];
    if (par) {
      if (par.faixa) {
        cor = par.nivel <= 1 ? "verde" : par.nivel === 2 ? "amarelo" : "vermelho";
        t = ["Sem fila agora", "Fila pequena agora", "Fila média agora", "Fila longa agora"][par.nivel];
        sub = "Cerca de " + par.faixa.join(" a ") + " min de espera. Estimativa Vai de Balsa, pelas câmeras.";
      }
      else { cor = "cinza"; t = "Olhe a câmera antes de sair"; sub = "Não há um número confiável da fila agora. A câmera mostra como está."; }
    }
    else if (longa[lado]) { cor = "amarelo"; t = "Câmeras: fila longa"; sub = "A AcquaVias informa " + hhmm(agoraV) + ", mas pode demorar mais. Olhe a câmera antes de sair."; }
    else if (fut[0].p.ajustada) { cor = "vermelho"; t = "Se puder, espere"; sub = "Fila bem acima do normal. Costuma seguir alta por umas 2 horas; depois pode cair, mas ainda é incerto."; }
    else if (melhor.p.v <= agoraV - 15) { cor = "amarelo"; t = "Vale esperar até as " + melhor.rot; sub = "A fila costuma cair para cerca de " + hhmm(melhor.p.v) + " nesse horário."; }
    else if (pior.p.v >= agoraV + 15) { cor = "verde"; t = "Melhor ir agora"; sub = "A fila costuma aumentar por volta das " + pior.rot + "."; }
    else if (agoraV <= 30) { cor = "verde"; t = "Boa hora para ir"; sub = "Fila curta agora, e costuma continuar assim nas próximas horas."; }
    else { cor = "amarelo"; t = "Tanto faz ir agora ou depois"; sub = "A espera costuma ficar parecida nas próximas horas."; }
    if (!par && !longa[lado] && !fut[0].p.ajustada && altaTemporada(agoraSP())) sub += " Na alta temporada isso pode mudar rápido: confira de novo antes de sair.";
    el.hidden = false; el.parentNode.classList.add("com-saio");   // o mascote passa a falar aqui dentro
    el.innerHTML = '<div class="saio-cab"><b>Saio agora ou espero?</b>' + (iso(agoraSP()) < "2027-02-15" ? "<i>NOVO</i>" : "") +
        '<span class="saio-lados" role="group" aria-label="Lado do embarque">' + Object.keys(NOMES).map(function (l) {
          return '<button type="button" data-saio-lado="' + l + '" aria-pressed="' + (l === lado) + '">' + (l === "ilhabela" ? "Ilhabela" : "S. Sebastião") + "</button>";
        }).join("") + "</span></div>" +
      '<div class="saio-resp ' + cor + '"><img src="img/mascote.webp" alt="" width="52" height="52"><p><strong>' + esc(t) + "</strong><span>" + esc(sub) + "</span>" + (par || longa[lado] ? '<a class="saio-cam" href="#cameras">Ver as câmeras ao vivo →</a>' : "") + "</p></div>" +
      '<ol class="saio-linha">' + prox.map(function (x, k) {
        var p = x.p;
        if (k === 0 && par) return par.faixa ? '<li class="' + (par.nivel <= 1 ? "verde" : par.nivel === 2 ? "amarelo" : "vermelho") + '"><small>' + x.rot + "</small><b class='fx'>" + par.faixa.join("–") + "′</b></li>" : '<li class="incerto"><small>' + x.rot + "</small><b>🎥</b></li>";
        if (p.v == null) return '<li class="apr"><small>' + x.rot + "</small><b>–</b></li>";
        return '<li class="' + (incerta(p) ? "incerto" : k === 0 && longa[lado] ? "amarelo" : corDe(p.v)) + '"><small>' + x.rot + "</small><b>" + (incerta(p) ? "~" : "") + hhmm(p.v).replace(" min", "′") + "</b></li>";
      }).join("") + "</ol>" +
      '<div class="saio-pe"><span>' + (prox.some(function (x) { return incerta(x.p); }) ? '<i class="inc"></i> listrado = ainda incerto' : "Previsão pelo histórico da espera oficial") + '</span><a href="#planeje-travessia">Ver os 7 dias →</a></div>';
    el.querySelectorAll("[data-saio-lado]").forEach(function (b) {
      b.addEventListener("click", function () { var x = document.querySelector('[data-pl-lado="' + b.dataset.saioLado + '"]'); if (x) x.click(); });
    });
  }

  function ligar(sSel) {
    raiz.querySelectorAll(".pl-dia").forEach(function (b) {
      b.addEventListener("click", function () { diaSel = +b.dataset.dia; desenhar(); });
    });
    var svg = raiz.querySelector(".pl-svg"), dica = raiz.querySelector(".pl-dica");
    if (!svg) return;
    function mostrar(ev) {
      var r = svg.getBoundingClientRect(), cx = ((ev.touches ? ev.touches[0].clientX : ev.clientX) - r.left) / r.width * GW;
      var h = Math.min(23, Math.max(0, Math.floor((cx - GL) / ((GW - GL - GR) / 24))));
      var p = sSel[h], w = ventoEm(diaSel, h);
      raiz.querySelectorAll(".pl-b.sel").forEach(function (e) { e.classList.remove("sel"); });
      var bar = svg.querySelector('[data-h="' + h + '"]'); if (bar) bar.classList.add("sel");
      var txt;
      if (p.v == null) txt = "ainda aprendendo (" + (p.n || 0) + " casos parecidos; precisa de 5)";
      else if (p.reg) txt = "espera registrada de <b>~" + hhmm(p.v) + "</b>";
      else if (p.ref) txt = "espera estimada de <b>~" + hhmm(p.v) + "</b>";
      else txt = "mais provável <b>~" + hhmm(p.v) + "</b>" + (faixa(p) ? ", " + faixa(p) : "") + (p.ajustada ? " · ajustada pela fila de agora · confiança baixa" : p.temporada ? " · estimativa de temporada · confiança baixa" : " · confiança " + confianca(p.n) + " (" + p.n + " casos)");
      dica.innerHTML = "<b>" + h + "h às " + (h + 1) + "h</b> · " + txt + (w != null ? " · rajadas de " + w + " km/h" + (w >= ALERTA_VENTO ? " ⚠️" : "") : "");
    }
    var alvo = svg.querySelector(".g-alvo");
    alvo.addEventListener("mousemove", mostrar);
    alvo.addEventListener("click", mostrar);
    alvo.addEventListener("touchstart", mostrar, { passive: true });
    alvo.addEventListener("touchmove", mostrar, { passive: true });
  }

  // ---------- dados ----------
  function api(rpc) {
    return fetch(cfg.supabaseUrl + "/rest/v1/rpc/" + rpc, { method: "POST", headers: { apikey: cfg.supabaseAnonKey, "Content-Type": "application/json" }, body: "{}" })
      .then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; });
  }
  function horaSP(ms) { return +new Intl.DateTimeFormat("pt-BR", { hour: "numeric", hour12: false, timeZone: "America/Sao_Paulo" }).format(new Date(ms)); }
  function diaSP(ms) { return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date(ms)); }
  function avisosAtivos() {
    return fetch(cfg.supabaseUrl + "/rest/v1/avisos?select=texto&limit=6", { headers: { apikey: cfg.supabaseAnonKey } })
      .then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; });
  }
  function carregarProprios() {
    if (!cfg.supabaseUrl) return Promise.resolve();
    return Promise.all([api("espera_12h"), api("semaforo_atual"), api("espera_oficial_12h"), api("espera_oficial_atual"),
                        api("previsao_semana"), api("previsao_qualidade_atual"), api("transito_atual"), api("fila_cameras"), avisosAtivos()]).then(function (r) {
      registrado = {}; aoVivo = {}; parado = {}; longa = {}; medidoAgora = {}; oficialAgora = false;
      var hoje = iso(agoraSP());
      (Array.isArray(r[0]) ? r[0] : []).forEach(function (d) {
        var t = new Date(d.hora).getTime();
        if (diaSP(t) === hoje && d.minutos != null) registrado[d.lado + "|" + horaSP(t)] = d.minutos;
      });
      (Array.isArray(r[1]) ? r[1] : []).forEach(function (d) { if (d.espera_mediana != null) aoVivo[d.lado] = d.espera_mediana; });
      // espera oficial (AcquaVias) tem prioridade: horas de hoje e "agora"
      var trav = function (l) { return window.VDB_TRAVADAS ? window.VDB_TRAVADAS(r[2], l) : {}; }, tSS = trav("sao-sebastiao"), tIB = trav("ilhabela");
      (Array.isArray(r[2]) ? r[2] : []).forEach(function (d) {
        var tt = new Date(d.hora).getTime(); if (diaSP(tt) !== hoje) return;
        if (d.ss != null && !tSS[tt]) registrado["sao-sebastiao|" + horaSP(tt)] = d.ss;
        if (d.ib != null && !tIB[tt]) registrado["ilhabela|" + horaSP(tt)] = d.ib;
      });
      var o = Array.isArray(r[3]) && r[3][0] ? r[3][0] : null;
      semBalsa = !!window.VDB_TRAVESSIA_PARADA && window.VDB_TRAVESSIA_PARADA(o, r[8]);
      // oficial parado há horas: vale quem mediu na fila; sem medição, o número travado não aparece
      var medido = { "sao-sebastiao": aoVivo["sao-sebastiao"], ilhabela: aoVivo.ilhabela };
      if (o) { if (o.ss != null) aoVivo["sao-sebastiao"] = o.ss; if (o.ib != null) aoVivo.ilhabela = o.ib; oficialAgora = true; }
      Object.keys(NOMES).forEach(function (l) {
        var pr = o && window.VDB_PARADO ? window.VDB_PARADO(r[2], o, l, r[7]) : null;
        longa[l] = medido[l] == null && !!window.VDB_AVISO_FILA && window.VDB_AVISO_FILA(r[2], o, l, r[7], r[8]);
        if (!pr) return;
        if (medido[l] != null) { aoVivo[l] = medido[l]; medidoAgora[l] = true; } else { parado[l] = pr; delete aoVivo[l]; }
      });
      // previsão do banco (SQL 012)
      var pv = Array.isArray(r[4]) ? r[4] : [];
      modelo = {}; temModelo = pv.length > 0;
      pv.forEach(function (x) { modelo[x.lado + "|" + x.dia + "|" + x.hora] = { m: x.mediana, lo: x.p10, hi: x.p90, n: x.casos }; });
      qualidade = {};
      (Array.isArray(r[5]) ? r[5] : []).forEach(function (x) { qualidade[x.lado] = x; });
      transito = Array.isArray(r[6]) ? r[6] : [];
    });
  }
  function carregarVento() {
    return fetch("https://api.open-meteo.com/v1/forecast?latitude=-23.81&longitude=-45.40&hourly=wind_gusts_10m&daily=weather_code&timezone=America%2FSao_Paulo&forecast_days=7")
      .then(function (r) { return r.json(); })
      .then(function (j) {
        vento = {}; clima = {};
        (j.hourly && j.hourly.time || []).forEach(function (t, i) {
          var g = j.hourly.wind_gusts_10m[i]; if (g != null) vento[t.slice(0, 10) + "|" + +t.slice(11, 13)] = Math.round(g);
        });
        (j.daily && j.daily.time || []).forEach(function (t, i) { clima[t] = j.daily.weather_code[i]; });
      }).catch(function () {});
  }

  // seletor de lado (fora da área redesenhada)
  document.querySelectorAll("[data-pl-lado]").forEach(function (b) {
    b.setAttribute("aria-pressed", String(b.dataset.plLado === lado));
    b.addEventListener("click", function () {
      lado = b.dataset.plLado;
      try { localStorage.setItem("vdb-planeje-lado", lado); } catch (e) {}
      document.querySelectorAll("[data-pl-lado]").forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); });
      desenhar();
    });
  });

  var larg = 0, tR;
  window.addEventListener("resize", function () { var w = raiz.clientWidth; if (Math.abs(w - larg) < 20) return; larg = w; clearTimeout(tR); tR = setTimeout(desenhar, 200); });
  desenhar();
  var pProprios = carregarProprios(), pVento = carregarVento();
  pProprios.then(desenhar);                              // a espera aparece sem aguardar o clima
  Promise.all([pProprios, pVento]).then(desenhar);
  setInterval(function () { if (!document.hidden) carregarProprios().then(desenhar); }, 300000);
  // para testar no navegador sem o SQL 012: VDB_PLANEJE.simular([...linhas], {lado: {...}})
  window.VDB_PLANEJE = { agora: function (v) { aoVivo[lado] = v; desenhar(); }, transito: function (t) { transito = t; desenhar(); }, simular: function (linhas, q) { modelo = {}; temModelo = linhas.length > 0; linhas.forEach(function (x) { modelo[x.lado + "|" + x.dia + "|" + x.hora] = { m: x.mediana, lo: x.p10, hi: x.p90, n: x.casos }; }); qualidade = q || {}; desenhar(); } };
})();
