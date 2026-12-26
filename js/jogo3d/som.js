// Som sintetizado (sem arquivos): motor, mar, buzina
export function criaSom() {
  let a = null, mestre, mot, motG, filt, marG, ligado = true, o2;
  const S = {
    inicia() {
      if (a) { a.resume(); return; } try { a = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
      mestre = a.createGain(); mestre.gain.value = ligado ? .7 : 0; mestre.connect(a.destination);
      const n = a.createBuffer(1, a.sampleRate * 3, a.sampleRate), d = n.getChannelData(0); let u = 0; for (let i = 0; i < d.length; i++) { u = u * .97 + (Math.random() * 2 - 1) * .1; d[i] = u * 2.2; }
      const mar = a.createBufferSource(); mar.buffer = n; mar.loop = true; const f = a.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 900; marG = a.createGain(); marG.gain.value = .0; mar.connect(f).connect(marG).connect(mestre); mar.start();
      mot = a.createOscillator(); mot.type = "sawtooth"; mot.frequency.value = 38; o2 = a.createOscillator(); o2.type = "square"; o2.frequency.value = 19; filt = a.createBiquadFilter(); filt.type = "lowpass"; filt.frequency.value = 130; motG = a.createGain(); motG.gain.value = 0; mot.connect(filt); o2.connect(filt); filt.connect(motG).connect(mestre); mot.start(); o2.start();
    },
    motor(tipo, giro, vol, mar) { if (!a) return; const t = a.currentTime, b = tipo === "balsa" ? 30 + giro * 22 : 48 + giro * 92; mot.frequency.setTargetAtTime(b, t, .15); o2.frequency.setTargetAtTime(b / 2, t, .15); filt.frequency.setTargetAtTime(tipo === "balsa" ? 110 + giro * 120 : 170 + giro * 380, t, .15); motG.gain.setTargetAtTime(vol, t, .2); marG.gain.setTargetAtTime(mar, t, .4); },
    // sirene de viatura: dois tons que sobem e descem; vol 0 desliga
    sirene(vol) { if (!a) return; if (!S._s) { if (vol <= 0) return; const o = a.createOscillator(), l = a.createOscillator(), lg = a.createGain(), g = a.createGain(), f = a.createBiquadFilter(); o.type = "sawtooth"; o.frequency.value = 960; l.type = "triangle"; l.frequency.value = .42; lg.gain.value = 330; l.connect(lg).connect(o.frequency); f.type = "bandpass"; f.frequency.value = 1300; f.Q.value = .8; g.gain.value = 0; o.connect(f).connect(g).connect(mestre); o.start(); l.start(); S._s = g; } S._s.gain.setTargetAtTime(vol, a.currentTime, .25); },
    pancada() { if (!a) return; const t = a.currentTime, o = a.createOscillator(), g = a.createGain(); o.type = "sine"; o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(42, t + .22); g.gain.setValueAtTime(.5, t); g.gain.exponentialRampToValueAtTime(.0001, t + .3); o.connect(g).connect(mestre); o.start(t); o.stop(t + .32); },
    buzina(tipo, calmo) { S.inicia(); if (!a) return; const t = a.currentTime, d = tipo === "balsa" ? 1.5 : .35, v = calmo ? .05 : .16; for (const f of tipo === "balsa" ? [98, 123.5, 147] : [392, 494]) { const o = a.createOscillator(), g = a.createGain(), l = a.createBiquadFilter(); l.type = "lowpass"; l.frequency.value = tipo === "balsa" ? 620 : 1800; o.type = "sawtooth"; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .06); g.gain.setValueAtTime(v, t + d - .1); g.gain.linearRampToValueAtTime(.0001, t + d + .15); o.connect(l).connect(g).connect(mestre); o.start(t); o.stop(t + d + .2); } },
    toque(ok) { if (!a) return; const t = a.currentTime; (ok ? [660, 880] : [200, 150]).forEach((f, i) => { const o = a.createOscillator(), g = a.createGain(); o.type = "sine"; o.frequency.value = f; g.gain.setValueAtTime(.0001, t + i * .11); g.gain.linearRampToValueAtTime(.12, t + i * .11 + .02); g.gain.exponentialRampToValueAtTime(.0001, t + i * .11 + .25); o.connect(g).connect(mestre); o.start(t + i * .11); o.stop(t + i * .11 + .3); }); },
    liga(v) { ligado = v; if (mestre) mestre.gain.setTargetAtTime(v ? .7 : 0, a.currentTime, .1); }, get on() { return ligado; }, suspende() { a && a.suspend(); }, volta() { a && a.resume(); },
  };
  return S;
}
