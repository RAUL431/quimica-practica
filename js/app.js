/* Interfaz del sitio de práctica. */
(function () {
'use strict';
var Q = window.QC, G = window.Games, app = document.getElementById('app');
var LVN = { 1: 'Reconocer', 2: 'Completar', 3: 'Resolver' };
var KEY = 'quimica_practica_v1';

// ---------- estado guardado ----------
function defState() { return { topics: {}, errors: [], settings: { breaks: true, every: 8, dur: 120, examTimer: false }, exams: [], answered: 0 }; }
var S = (function () { try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.topics) { var d = defState(); s.settings = Object.assign(d.settings, s.settings || {}); s.errors = s.errors || []; s.exams = s.exams || []; return s; } } catch (e) {} return defState(); })();
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
function tp(id) { if (!S.topics[id]) S.topics[id] = { lv: 1, hist: { 1: [], 2: [], 3: [] }, done: false, n: 0, ok: 0 }; return S.topics[id]; }

// ---------- utilidades ----------
function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function last5(arr) { return arr.slice(-5); }
function okCount(arr) { return last5(arr).filter(Boolean).length; }
function dots(arr) { var l = last5(arr), h = ''; for (var i = 0; i < 5; i++) h += '<span class="dot ' + (i < l.length ? (l[i] ? 'ok' : 'bad') : '') + '"></span>'; return '<span class="dots" aria-label="Últimas 5 respuestas">' + h + '</span>'; }
function badge(t) { return t.done ? '<span class="badge done">Dominado</span>' : '<span class="badge l' + t.lv + '">Nivel ' + t.lv + ' · ' + LVN[t.lv] + '</span>'; }
function topbar(title, right) { return '<div class="top"><button class="back" data-go="home" aria-label="Volver al inicio">←</button><div class="title">' + title + '</div>' + (right || '') + '</div>'; }
function fmtTime(sec) { var m = Math.floor(sec / 60), s = sec % 60; return m + ':' + (s < 10 ? '0' : '') + s; }
var stopGame = null, ticker = null;
function cleanup() { if (stopGame) { stopGame(); stopGame = null; } if (ticker) { clearInterval(ticker); ticker = null; } }
function render(html) { cleanup(); app.innerHTML = html; window.scrollTo(0, 0); }

// ---------- inicio ----------
function home() {
  sess = null;
  var started = Q.ORDER.filter(function (id) { return S.topics[id]; }).length;
  var html = '<h1>Química: práctica para tu examen</h1><p class="muted">Practica un tema a la vez. Cada tema tiene 3 niveles y subes solo cuando aciertas 4 de 5.</p>' +
    '<div class="menu">' +
    '<button class="btn" data-go="topics">Practicar por tema <span class="sub">' + (started ? started + ' de ' + Q.ORDER.length + ' iniciados' : 'empieza aquí') + '</span></button>' +
    '<button class="btn secondary" data-go="examSetup">Mini-examen <span class="sub">de todo un poco</span></button>' +
    '<button class="btn secondary" data-go="errors"' + (S.errors.length ? '' : ' disabled') + '>Repasar mis errores <span class="sub">' + S.errors.length + '</span></button>' +
    '<button class="btn ghost" data-go="consult">Hojas de consulta</button>' +
    '<button class="btn ghost" data-go="settings">Ajustes</button></div>';
  if (started) {
    html += '<h2>Tu avance</h2><div class="card">';
    Q.ORDER.forEach(function (id) { var t = S.topics[id]; if (!t) return; html += '<div class="levelbar" style="padding:6px 0;border-bottom:1px solid #eee"><span>' + Q.BY[id].name + '</span>' + badge(t) + '</div>'; });
    html += '<p class="muted small" style="margin-top:8px">' + S.answered + ' preguntas contestadas en total.</p></div>';
  }
  if (S.exams.length) { var e = S.exams[S.exams.length - 1]; html += '<p class="muted">Último mini-examen: ' + e.ok + ' de ' + e.n + ' en ' + fmtTime(e.time) + '.</p>'; }
  render(html);
}

// ---------- lista de temas ----------
function topics() {
  var html = topbar('Elige un tema') + '<p class="muted">Te recomiendo seguir el orden: cada tema usa lo del anterior.</p>';
  Q.ORDER.forEach(function (id, i) {
    var t = S.topics[id], top = Q.BY[id];
    html += '<button class="topic" data-topic="' + id + '"><span class="num">' + (i + 1) + '</span><span class="info"><span class="name">' + top.name + '</span><br><span class="meta">' + (top.hoja ? 'Consulta: ' + top.hoja : 'Teoría') + '</span></span>' + (t ? badge(t) : '<span class="badge">Nuevo</span>') + '</button>';
  });
  render(html);
}

// ---------- práctica ----------
var sess = null;
function startPractice(id) { tp(id); sess = { mode: 'practice', topic: id, retry: [], count: 0, sinceBreak: 0 }; nextQ(); }
function startErrors() { if (!S.errors.length) return home(); sess = { mode: 'errors', list: shuffle(S.errors.map(function (e) { return e.id; })), count: 0, sinceBreak: 0 }; nextQ(); }
function nextQ() {
  var q;
  if (sess.mode === 'errors') {
    while (sess.list.length && !findErr(sess.list[0])) sess.list.shift();
    if (!sess.list.length) return render(topbar('Repasar mis errores') + '<div class="celebrate"><div class="big">¡Listo!</div><p>Ya no te quedan errores pendientes en esta ronda.</p></div><button class="btn" data-go="home">Volver al inicio</button>');
    q = JSON.parse(JSON.stringify(findErr(sess.list.shift()).q)); q._err = true;
  } else {
    var t = tp(sess.topic);
    var due = sess.retry.filter(function (r) { return r.wait <= 0 && r.q.lv === t.lv; })[0];
    sess.retry.forEach(function (r) { r.wait--; });
    if (due) { sess.retry.splice(sess.retry.indexOf(due), 1); q = due.q; q._retry = true; }
    else { sess.recent = sess.recent || []; for (var k = 0; k < 8; k++) { q = Q.generate(sess.topic, t.lv); if (sess.recent.indexOf(q.q) < 0) break; } sess.recent.push(q.q); if (sess.recent.length > 4) sess.recent.shift(); }
  }
  sess.q = q; sess.sel = {}; sess.checked = false;
  showQ();
}
function findErr(id) { for (var i = 0; i < S.errors.length; i++) if (S.errors[i].id === id) return S.errors[i]; return null; }

function partHtml(p, i) {
  var lab = p.label ? '<span class="plabel">' + p.label + '</span>' : '';
  switch (p.k) {
    case 'mc': return '<div class="part">' + lab + p.opts.map(function (o, j) { return '<button class="opt" data-mc="' + i + '" data-v="' + j + '">' + o + '</button>'; }).join('') + '</div>';
    case 'text': return '<div class="part"><label for="p' + i + '">' + (p.label || 'Respuesta') + '</label><input class="in" id="p' + i + '" data-p="' + i + '" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="' + esc(p.ph || 'Escribe aquí') + '"></div>';
    case 'formula': return '<div class="part"><label for="p' + i + '">' + (p.label || 'Fórmula') + '</label><input class="in" id="p' + i + '" data-p="' + i + '" data-formula="1" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Ej.: Fe2O3 (números normales)"><div class="preview" id="pv' + i + '"></div></div>';
    case 'num': return '<div class="part"><label for="p' + i + '">' + (p.label || 'Resultado') + '</label><input class="in" id="p' + i + '" data-p="' + i + '" inputmode="decimal" autocomplete="off" placeholder="Número"></div>';
    case 'charge': return '<div class="part"><label for="p' + i + '">' + (p.label || 'Carga') + '</label><div class="row"><button class="pm" data-pm="' + i + '" aria-label="Cambiar signo">±</button><input class="in" id="p' + i + '" data-p="' + i + '" inputmode="numeric" autocomplete="off" placeholder="Ej.: +2 o −1"></div></div>';
    case 'sci': return '<div class="part"><span class="plabel">' + (p.label || 'Resultado') + '</span><div class="sci"><input class="in m" data-sm="' + i + '" inputmode="decimal" placeholder="3.98" aria-label="Número"><span class="x">× 10^</span><button class="pm" data-pme="' + i + '" style="min-height:52px;width:44px;border-radius:12px;border:2px solid #d1d5db;background:#fff;font-weight:700" aria-label="Cambiar signo del exponente">±</button><input class="in e" data-se="' + i + '" inputmode="numeric" placeholder="−19" aria-label="Exponente"></div><div class="hint">Ejemplo: 3.98 × 10<sup>−19</sup> se escribe 3.98 y −19.</div></div>';
    case 'coef': {
      var idx = 0, h = '<div class="part"><span class="plabel">Coeficientes</span><div class="coefeq">';
      function side(arr) { return arr.map(function (f) { var j = idx++; var c = p.given[j]; var box = c !== null ? '<span class="given">' + (c === 1 ? '1' : c) + '</span>' : '<input data-co="' + i + '" data-j="' + j + '" inputmode="numeric" aria-label="Coeficiente ' + (j + 1) + '">'; return box + '<span>' + Q.F(f) + '</span>'; }).join('<span>+</span>'); }
      h += side(p.eq[0]) + '<span>→</span>' + side(p.eq[1]) + '</div></div>';
      return h;
    }
  }
  return '';
}
function headFor() {
  if (sess.mode === 'errors') return topbar('Repasar mis errores', '<span class="badge">' + (sess.list.length + 1) + ' pendientes</span>');
  if (sess.mode === 'exam') return topbar('Mini-examen', S.settings.examTimer ? '<span class="timer" id="tmr">0:00</span>' : '') + '<div class="muted">Pregunta ' + (sess.i + 1) + ' de ' + sess.qs.length + '</div><div class="progress"><div style="width:' + (100 * sess.i / sess.qs.length) + '%"></div></div>';
  var t = tp(sess.topic);
  return topbar(Q.BY[sess.topic].name) + '<div class="levelbar">' + badge(t) + dots(t.hist[t.lv]) + '</div><p class="muted small">' + (t.done ? 'Ya dominaste este tema. Sigue practicando o elige otro.' : t.lv < 3 ? 'Acierta 4 de las últimas 5 para subir de nivel.' : 'Acierta 4 de las últimas 5 para dominar el tema.') + '</p>';
}
function showQ() {
  var q = sess.q;
  var html = headFor() + '<div class="card">' + (q._retry ? '<p class="muted small">Otra vez esta, ahora con lo que viste:</p>' : '') + (q._err ? '<p class="muted small">' + Q.BY[q.t].name + ' · Nivel ' + q.lv + '</p>' : '') + '<div class="q">' + q.q + '</div>' + q.parts.map(partHtml).join('') + '</div>' +
    '<div id="after"></div><button class="btn" id="go">' + (sess.mode === 'exam' ? (sess.i + 1 < sess.qs.length ? 'Siguiente' : 'Terminar') : 'Revisar') + '</button>';
  render(html);
  if (sess.mode === 'exam' && S.settings.examTimer) { var tm = document.getElementById('tmr'); ticker = setInterval(function () { tm.textContent = fmtTime(Math.round((Date.now() - sess.start) / 1000)); }, 1000); }
}
function collect() {
  return sess.q.parts.map(function (p, i) {
    if (p.k === 'mc') return sess.sel[i] === undefined ? -1 : sess.sel[i];
    if (p.k === 'sci') return { m: app.querySelector('[data-sm="' + i + '"]').value, e: app.querySelector('[data-se="' + i + '"]').value };
    if (p.k === 'coef') { var out = p.given.map(function () { return null; }); app.querySelectorAll('[data-co="' + i + '"]').forEach(function (el) { out[+el.dataset.j] = el.value; }); return out; }
    var el = app.querySelector('[data-p="' + i + '"]'); return el ? el.value : '';
  });
}
function filled(vals) {
  return sess.q.parts.every(function (p, i) { var v = vals[i];
    if (p.k === 'mc') return v >= 0; if (p.k === 'sci') return String(v.m).trim() && String(v.e).trim();
    if (p.k === 'coef') return v.every(function (x, j) { return p.given[j] !== null || String(x || '').trim(); });
    return String(v).trim() !== ''; });
}
function check() {
  var vals = collect();
  if (!filled(vals)) { var a = document.getElementById('after'); a.innerHTML = '<p class="muted center">Contesta todo antes de revisar.</p>'; return; }
  var q = sess.q, res = q.parts.map(function (p, i) { return Q.checkPart(p, vals[i]); }), ok = res.every(function (r) { return r.ok; });
  sess.checked = true; S.answered++;
  // marcar entradas
  q.parts.forEach(function (p, i) {
    var r = res[i];
    if (p.k === 'mc') app.querySelectorAll('[data-mc="' + i + '"]').forEach(function (b) { var v = +b.dataset.v; b.disabled = true; if (v === p.ans) b.classList.add('right'); else if (v === vals[i]) b.classList.add('wrong'); });
    else if (p.k === 'coef') app.querySelectorAll('[data-co="' + i + '"]').forEach(function (el) { el.disabled = true; el.classList.add(r.ok ? 'ok' : 'bad'); });
    else app.querySelectorAll('[data-p="' + i + '"],[data-sm="' + i + '"],[data-se="' + i + '"]').forEach(function (el) { el.disabled = true; el.classList.add(r.ok ? 'ok' : 'bad'); });
  });
  var lines = q.parts.map(function (p, i) { var r = res[i]; if (r.ok && !r.hint) return ''; return '<div class="right-ans">' + (p.label ? '<b>' + p.label + ':</b> ' : '') + (r.ok ? '' : 'la respuesta es <b>' + r.show + '</b>. ') + (r.hint ? r.hint : '') + '</div>'; }).join('');
  var levelMsg = '';
  if (sess.mode === 'practice') {
    var t = tp(sess.topic); t.n++; if (ok) t.ok++;
    if (q.lv === t.lv) { t.hist[t.lv].push(ok); if (t.hist[t.lv].length > 20) t.hist[t.lv] = t.hist[t.lv].slice(-20); }
    if (t.hist[t.lv].length >= 5 && okCount(t.hist[t.lv]) >= 4) {
      if (t.lv < 3) { t.lv++; sess.levelUp = t.lv; sess.retry = []; } else if (!t.done) { t.done = true; sess.levelUp = 'done'; }
    }
    if (!ok) { sess.retry.push({ q: stripQ(q), wait: 2 }); addErr(q); }
  } else if (sess.mode === 'errors') {
    if (ok) S.errors = S.errors.filter(function (e) { return e.id !== q._errId && e.id !== q.id; });
  }
  save();
  var fb = '<div class="fb ' + (ok ? 'ok' : 'bad') + '"><div class="head">' + (ok ? pickPraise() : 'Todavía no') + '</div>' + lines + '</div>' +
    (q.sol ? '<div class="sol"><div class="lab">' + (q.t === 'teoria' ? 'Para recordar' : ok ? 'Así se resuelve' : 'Así se resuelve, paso a paso') + '</div>' + q.sol + '</div>' : '');
  document.getElementById('after').innerHTML = fb + levelMsg;
  var go = document.getElementById('go'); go.textContent = 'Siguiente';
  go.scrollIntoView({ behavior: 'smooth', block: 'end' });
}
function pickPraise() { var p = ['¡Correcto!', '¡Muy bien!', '¡Eso es!', '¡Bien hecho!']; return p[Math.floor(Math.random() * p.length)]; }
function stripQ(q) { var c = JSON.parse(JSON.stringify(q)); delete c._retry; delete c._err; return c; }
function addErr(q) {
  var c = stripQ(q); if (S.errors.some(function (e) { return e.q.q === c.q && JSON.stringify(e.q.parts) === JSON.stringify(c.parts); })) return;
  var id = Date.now() + '-' + Math.floor(Math.random() * 1e6); c.id = id; S.errors.push({ id: id, q: c }); if (S.errors.length > 60) S.errors = S.errors.slice(-60);
}
function afterAnswer() {
  sess.count++; sess.sinceBreak++;
  if (sess.levelUp) { var lu = sess.levelUp; sess.levelUp = null; return levelUp(lu); }
  if (S.settings.breaks && sess.sinceBreak >= S.settings.every) { sess.sinceBreak = 0; return breakScreen(); }
  nextQ();
}
function levelUp(lv) {
  var msg = lv === 'done' ? '<div class="big">¡Tema dominado!</div><p>Acertaste 4 de 5 en el nivel 3 de <b>' + Q.BY[sess.topic].name + '</b>. Ya puedes pasar al siguiente tema.</p>'
    : '<div class="big">¡Subiste al nivel ' + lv + '!</div><p><b>' + LVN[lv] + '</b>: ' + (lv === 2 ? 'ahora tú completas una parte del procedimiento.' : 'ahora resuelves el ejercicio completo, como en el examen.') + '</p>';
  var idx = Q.ORDER.indexOf(sess.topic), nxt = Q.ORDER[idx + 1];
  render('<div class="card celebrate">' + msg + '</div><button class="btn" id="cont">Seguir con este tema</button>' + (lv === 'done' && nxt ? '<button class="btn secondary" data-topic="' + nxt + '">Ir a: ' + Q.BY[nxt].name + '</button>' : '') + '<button class="btn ghost" data-go="home">Volver al inicio</button>');
  document.getElementById('cont').onclick = nextQ;
}

// ---------- pausa con juego ----------
function breakScreen() {
  var left = S.settings.dur;
  render('<h1>Pausa</h1><p class="muted">Llevas ' + sess.count + ' preguntas. Despéjate un momento; la práctica sigue sola cuando acabe el tiempo.</p>' +
    '<div class="countdown" id="cd">' + fmtTime(left) + '</div><div class="seg" style="margin:10px 0"><button data-game="snake" class="on">Culebra</button><button data-game="bubbles">Burbujas</button><button data-game="jumper">Saltar</button></div><div id="gbox"></div>' +
    '<button class="btn secondary" id="back">Volver a practicar ya</button>');
  function play(name) { if (stopGame) stopGame(); stopGame = G[name](document.getElementById('gbox')); app.querySelectorAll('[data-game]').forEach(function (b) { b.classList.toggle('on', b.dataset.game === name); }); }
  app.querySelectorAll('[data-game]').forEach(function (b) { b.onclick = function () { play(b.dataset.game); }; });
  play('snake');
  ticker = setInterval(function () { left--; var cd = document.getElementById('cd'); if (cd) cd.textContent = fmtTime(Math.max(0, left)); if (left <= 0) { cleanup(); nextQ(); } }, 1000);
  document.getElementById('back').onclick = function () { cleanup(); nextQ(); };
}

// ---------- mini-examen ----------
var examCfg = { n: 10, topics: null };
function examSetup() {
  if (!examCfg.topics) examCfg.topics = Q.ORDER.slice();
  var html = topbar('Mini-examen') + '<p class="muted">Preguntas de nivel 3 mezcladas. No verás si acertaste hasta el final. ' + (S.settings.examTimer ? 'Verás un cronómetro.' : 'Sin cronómetro: el tiempo se mide y te lo muestro al final.') + '</p>' +
    '<h2>¿Cuántas preguntas?</h2><div class="seg">' + [10, 15, 20].map(function (n) { return '<button data-n="' + n + '" class="' + (examCfg.n === n ? 'on' : '') + '">' + n + '</button>'; }).join('') + '</div>' +
    '<h2>Temas</h2><div class="card" style="padding:4px 12px"><label class="check"><input type="checkbox" id="all" ' + (examCfg.topics.length === Q.ORDER.length ? 'checked' : '') + '> <b>Todos</b></label>' +
    Q.ORDER.map(function (id) { return '<label class="check"><input type="checkbox" data-et="' + id + '" ' + (examCfg.topics.indexOf(id) >= 0 ? 'checked' : '') + '> ' + Q.BY[id].name + '</label>'; }).join('') + '</div>' +
    '<button class="btn" id="startExam">Empezar</button>';
  render(html);
  app.querySelectorAll('[data-n]').forEach(function (b) { b.onclick = function () { examCfg.n = +b.dataset.n; examSetup(); }; });
  document.getElementById('all').onchange = function (e) { examCfg.topics = e.target.checked ? Q.ORDER.slice() : []; examSetup(); };
  app.querySelectorAll('[data-et]').forEach(function (c) { c.onchange = function () { var id = c.dataset.et; if (c.checked) { if (examCfg.topics.indexOf(id) < 0) examCfg.topics.push(id); } else examCfg.topics = examCfg.topics.filter(function (x) { return x !== id; }); document.getElementById('all').checked = examCfg.topics.length === Q.ORDER.length; document.getElementById('startExam').disabled = !examCfg.topics.length; }; });
  document.getElementById('startExam').disabled = !examCfg.topics.length;
  document.getElementById('startExam').onclick = startExam;
}
function startExam() {
  var ts = Q.ORDER.filter(function (id) { return examCfg.topics.indexOf(id) >= 0; }), qs = [], pool = [];
  while (qs.length < examCfg.n) { if (!pool.length) pool = shuffle(ts); qs.push(Q.generate(pool.shift(), 3)); }
  sess = { mode: 'exam', qs: shuffle(qs), i: 0, ans: [], start: Date.now() }; sess.q = sess.qs[0]; sess.sel = {}; showQ();
}
function examNext() {
  sess.ans[sess.i] = collect(); sess.i++;
  if (sess.i < sess.qs.length) { sess.q = sess.qs[sess.i]; sess.sel = {}; return showQ(); }
  examResults();
}
function examResults() {
  var time = Math.round((Date.now() - sess.start) / 1000), ok = 0, by = {}, rev = '';
  sess.qs.forEach(function (q, i) {
    var res = q.parts.map(function (p, j) { return Q.checkPart(p, sess.ans[i][j]); }), good = res.every(function (r) { return r.ok; });
    if (good) ok++; else addErr(q);
    by[q.t] = by[q.t] || [0, 0]; by[q.t][1]++; if (good) by[q.t][0]++;
    if (!good) rev += '<div class="review"><div class="muted small">' + (i + 1) + '. ' + Q.BY[q.t].name + '</div><div>' + q.q + '</div>' + q.parts.map(function (p, j) { return res[j].ok ? '' : '<div class="right-ans">' + (p.label ? '<b>' + p.label + ':</b> ' : '') + 'la respuesta es <b>' + res[j].show + '</b></div>'; }).join('') + '<details><summary class="small">Ver cómo se resuelve</summary><div class="sol">' + q.sol + '</div></details></div>';
  });
  S.exams.push({ date: new Date().toISOString(), n: sess.qs.length, ok: ok, time: time, by: by }); S.answered += sess.qs.length; save();
  var html = topbar('Resultado') + '<div class="card center"><div class="score">' + ok + ' / ' + sess.qs.length + '</div><div class="muted">Tiempo: ' + fmtTime(time) + '</div></div>' +
    '<h2>Por tema</h2><div class="card">' + Object.keys(by).map(function (id) { return '<div class="levelbar" style="padding:6px 0;border-bottom:1px solid #eee"><span>' + Q.BY[id].name + '</span><b>' + by[id][0] + ' / ' + by[id][1] + '</b></div>'; }).join('') + '</div>' +
    (rev ? '<h2>Lo que fallaste</h2><p class="muted small">Estas preguntas quedaron en “Repasar mis errores”.</p><div class="card">' + rev + '</div>' : '<p class="center"><b>¡Sin errores!</b></p>') +
    '<button class="btn" data-go="examSetup">Otro mini-examen</button><button class="btn ghost" data-go="home">Volver al inicio</button>';
  sess = null; render(html);
}

// ---------- consulta ----------
function consult() {
  var F = Q.F, ion = Q.ion;
  var html = topbar('Hojas de consulta') +
  ref('Cargas por grupo', '<table class="t"><tr><th>Grupo</th><th>1</th><th>2</th><th>13</th><th>14</th><th>15</th><th>16</th><th>17</th><th>18</th></tr><tr><td>Carga</td><td>+1</td><td>+2</td><td>+3</td><td>±4</td><td>−3</td><td>−2</td><td>−1</td><td>0</td></tr></table><p class="small">Metal → carga positiva. No metal al final de la fórmula → carga negativa.<br><b>Carga fija:</b> Ag +1 · Zn +2 · Cd +2 · Al +3</p>') +
  ref('Metales de carga variable', '<table class="t"><tr><th>Metal</th><th>Cargas</th><th>-oso (menor)</th><th>-ico (mayor)</th></tr>' + [['Fe hierro', '+2, +3', 'ferroso', 'férrico'], ['Cu cobre', '+1, +2', 'cuproso', 'cúprico'], ['Co cobalto', '+2, +3', 'cobaltoso', 'cobáltico'], ['Ni níquel', '+2, +3', 'niqueloso', 'niquélico'], ['Sn estaño', '+2, +4', 'estannoso', 'estánnico'], ['Pb plomo', '+2, +4', 'plumboso', 'plúmbico'], ['Au oro', '+1, +3', 'auroso', 'áurico']].map(function (r) { return '<tr><td>' + r.join('</td><td>') + '</td></tr>'; }).join('') + '</table>') +
  ref('Números de oxidación: 5 reglas', '<ol class="small"><li>Elemento solo: 0.</li><li>Grupo 1: +1 · grupo 2: +2 · Al: +3.</li><li>H: +1 (−1 solo con metal: NaH).</li><li>O: −2 (−1 en H<sub>2</sub>O<sub>2</sub>).</li><li>La suma en un compuesto da 0 (en un ion, su carga).</li></ol><div class="eq">S en H<sub>2</sub>SO<sub>4</sub>: 2(+1) + x + 4(−2) = 0 → x = +6</div>') +
  ref('¿Qué compuesto es?', '<table class="t"><tr><th>Se ve así</th><th>Es…</th><th>Ejemplo</th></tr>' + [['H + no metal', 'Hidrácido', 'HCl ácido clorhídrico'], ['H + no metal + O', 'Oxiácido', 'HNO<sub>3</sub> ácido nítrico'], ['metal + no metal', 'Sal binaria', 'NaCl cloruro de sodio'], ['metal + O', 'Óxido básico', 'CaO óxido de calcio'], ['metal + OH', 'Hidróxido', 'NaOH hidróxido de sodio'], ['metal + H', 'Hidruro', 'NaH hidruro de sodio'], ['metal + ion con O', 'Oxisal', 'CaCO<sub>3</sub> carbonato de calcio'], ['no metal + O', 'Anhídrido', 'CO<sub>2</sub> dióxido de carbono'], ['no metal + no metal', 'Molecular', 'CCl<sub>4</sub> tetracloruro de carbono']].map(function (r) { return '<tr><td>' + r.join('</td><td>') + '</td></tr>'; }).join('') + '</table>') +
  ref('Nombrar compuestos con metal', '<p><b>primera parte</b> + de + <b>nombre del metal</b></p><p class="small">Los -uro: F fluoruro · Cl cloruro · Br bromuro · I yoduro · S sulfuro · N nitruro · P fosfuro.<br>Carga variable → Stock: número romano (hierro (III)). Tradicional: menor -oso, mayor -ico (férrico).</p><div class="eq">Fe<sub>2</sub>(SO<sub>4</sub>)<sub>3</sub>: 3 × (−2) = −6 → cada Fe es +3 → sulfato de hierro (III) = sulfato férrico</div><p class="small"><b>Al revés:</b> cruza las cargas. Al<sup>3+</sup> + O<sup>2−</sup> → Al<sub>2</sub>O<sub>3</sub>. El ion poliatómico va entre paréntesis si lleva subíndice: Fe(OH)<sub>3</sub>.</p>') +
  ref('Iones, ácidos y anhídridos', '<p class="small">Ion -ato → ácido -ico · Ion -ito → ácido -oso. “El OSO toca el pITO, el perICO toca el silbATO”. El ácido lleva tantos H como la carga del ion.</p><table class="t"><tr><th>Ion</th><th>Ácido</th><th>Anhídrido</th></tr>' + [['ClO<sub>4</sub><sup>−</sup> perclorato', 'HClO<sub>4</sub> perclórico', 'Cl<sub>2</sub>O<sub>7</sub>'], ['ClO<sub>3</sub><sup>−</sup> clorato', 'HClO<sub>3</sub> clórico', 'Cl<sub>2</sub>O<sub>5</sub>'], ['ClO<sub>2</sub><sup>−</sup> clorito', 'HClO<sub>2</sub> cloroso', 'Cl<sub>2</sub>O<sub>3</sub>'], ['ClO<sup>−</sup> hipoclorito', 'HClO hipocloroso', 'Cl<sub>2</sub>O'], ['NO<sub>3</sub><sup>−</sup> nitrato', 'HNO<sub>3</sub> nítrico', 'N<sub>2</sub>O<sub>5</sub>'], ['NO<sub>2</sub><sup>−</sup> nitrito', 'HNO<sub>2</sub> nitroso', 'N<sub>2</sub>O<sub>3</sub>'], ['SO<sub>4</sub><sup>2−</sup> sulfato', 'H<sub>2</sub>SO<sub>4</sub> sulfúrico', 'SO<sub>3</sub>'], ['SO<sub>3</sub><sup>2−</sup> sulfito', 'H<sub>2</sub>SO<sub>3</sub> sulfuroso', 'SO<sub>2</sub>'], ['CO<sub>3</sub><sup>2−</sup> carbonato', 'H<sub>2</sub>CO<sub>3</sub> carbónico', 'CO<sub>2</sub>'], ['PO<sub>4</sub><sup>3−</sup> fosfato', 'H<sub>3</sub>PO<sub>4</sub> fosfórico', 'P<sub>2</sub>O<sub>5</sub>']].map(function (r) { return '<tr><td>' + r.join('</td><td>') + '</td></tr>'; }).join('') + '</table><p class="small">Otros: OH<sup>−</sup> hidróxido · HCO<sub>3</sub><sup>−</sup> bicarbonato · NH<sub>4</sub><sup>+</sup> amonio. Hidrácidos: HCl ácido clorhídrico, H<sub>2</sub>S ácido sulfhídrico. Prefijos: mono 1, di 2, tri 3, tetra 4, penta 5, hexa 6, hepta 7.</p>') +
  ref('Fórmulas: átomo, Lewis, polaridad y luz', '<p class="small"><b>Partículas:</b> p = Z · n = A − Z · e = p − carga.<br><b>Lewis (N–D–C):</b> N = 8 por átomo (2 por cada H) · D = electrones de valencia (+ carga negativa, − carga positiva) · C = N − D · enlaces = C ÷ 2.<br><b>Carga formal:</b> valencia − (electrones solos + enlaces). En ClO<sub>2</sub><sup>−</sup>: cada O −1, Cl +1.<br><b>Polaridad:</b> el átomo más cercano al flúor es el más fuerte: gana los electrones y queda (−); el otro queda (+). La flecha apunta hacia el que gana.<br><b>Planck:</b> E = h · ν · c = λ · ν · h = 6.626 × 10<sup>−34</sup> J·s · c = 3.0 × 10<sup>8</sup> m/s · 1 nm = 10<sup>−9</sup> m.</p>') +
  ref('Fórmulas: masas y reacciones', '<p class="small"><b>Masa molar:</b> suma de (masa atómica × cuántos hay). Ca(NO<sub>3</sub>)<sub>2</sub> = 40 + 2(14) + 6(16) = 164 g/mol.<br><b>Masa promedio:</b> Σ masa × (% ÷ 100).<br><b>Moles y partículas:</b> n = gramos ÷ masa molar · partículas = n × 6.022 × 10<sup>23</sup> · átomos = moléculas × subíndice.<br><b>Tanteo:</b> metales → no metales → H → O. Solo cambias los números de adelante.<br><b>Redox:</b> sube el n. ox. = se oxida (agente reductor). Baja = se reduce (agente oxidante).</p>');
  render(html);
}
function ref(t, inner) { return '<details class="ref"><summary>' + t + '</summary><div class="in2">' + inner + '</div></details>'; }

// ---------- ajustes ----------
function settings() {
  var st = S.settings;
  var html = topbar('Ajustes') + '<div class="card">' +
    '<div class="switch"><span><b>Pausas con juego</b><br><span class="muted small">Un descanso corto cada cierto número de preguntas</span></span><button id="sBreaks" class="' + (st.breaks ? 'on' : '') + '">' + (st.breaks ? 'Sí' : 'No') + '</button></div>' +
    '<div style="padding:12px 0;border-bottom:1px solid #eee"><b>Pausa cada…</b><div class="seg" style="margin-top:8px">' + [6, 8, 10].map(function (n) { return '<button data-every="' + n + '" class="' + (st.every === n ? 'on' : '') + '">' + n + ' preguntas</button>'; }).join('') + '</div></div>' +
    '<div style="padding:12px 0;border-bottom:1px solid #eee"><b>Duración de la pausa</b><div class="seg" style="margin-top:8px">' + [60, 120, 180].map(function (n) { return '<button data-dur="' + n + '" class="' + (st.dur === n ? 'on' : '') + '">' + n / 60 + ' min</button>'; }).join('') + '</div></div>' +
    '<div class="switch"><span><b>Cronómetro visible en el mini-examen</b><br><span class="muted small">Apagado: el tiempo solo se muestra al final</span></span><button id="sTimer" class="' + (st.examTimer ? 'on' : '') + '">' + (st.examTimer ? 'Sí' : 'No') + '</button></div>' +
    '</div><h2>Avance</h2><p class="muted small">Tu avance se guarda solo en este celular.</p><button class="btn ghost" id="reset">Borrar todo mi avance</button>';
  render(html);
  document.getElementById('sBreaks').onclick = function () { st.breaks = !st.breaks; save(); settings(); };
  document.getElementById('sTimer').onclick = function () { st.examTimer = !st.examTimer; save(); settings(); };
  app.querySelectorAll('[data-every]').forEach(function (b) { b.onclick = function () { st.every = +b.dataset.every; save(); settings(); }; });
  app.querySelectorAll('[data-dur]').forEach(function (b) { b.onclick = function () { st.dur = +b.dataset.dur; save(); settings(); }; });
  document.getElementById('reset').onclick = function () { if (confirm('¿Borrar todo tu avance, errores y exámenes? No se puede deshacer.')) { var keep = S.settings; S = defState(); S.settings = keep; save(); home(); } };
}

// ---------- eventos ----------
app.addEventListener('click', function (e) {
  var t = e.target.closest('button, [data-go]'); if (!t) return;
  if (t.dataset.go) { if (sess && sess.mode === 'exam' && t.classList.contains('back') && !confirm('¿Salir del mini-examen? Se pierde lo que llevas.')) return; var g = t.dataset.go; return ({ home: home, topics: topics, examSetup: examSetup, errors: startErrors, consult: consult, settings: settings })[g](); }
  if (t.dataset.topic) return startPractice(t.dataset.topic);
  if (t.dataset.mc !== undefined && sess && !sess.checked) { var i = +t.dataset.mc; sess.sel[i] = +t.dataset.v; app.querySelectorAll('[data-mc="' + i + '"]').forEach(function (b) { b.classList.toggle('sel', b === t); }); return; }
  if (t.dataset.pm !== undefined) { var inp = app.querySelector('[data-p="' + t.dataset.pm + '"]'); flip(inp); return; }
  if (t.dataset.pme !== undefined) { flip(app.querySelector('[data-se="' + t.dataset.pme + '"]')); return; }
  if (t.id === 'go' && sess) { if (sess.mode === 'exam') return examNext(); if (!sess.checked) return check(); return afterAnswer(); }
});
function flip(inp) { if (!inp || inp.disabled) return; var v = inp.value.trim().replace(/^[+−-]/, ''); var neg = /^[−-]/.test(inp.value.trim()); inp.value = (neg ? '+' : '−') + v; inp.focus(); }
app.addEventListener('input', function (e) { var el = e.target; if (el.dataset && el.dataset.formula) { var pv = document.getElementById('pv' + el.dataset.p); if (pv) pv.innerHTML = el.value ? 'Se ve así: ' + Q.F(esc(el.value)) : ''; } });
app.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); var go = document.getElementById('go'); if (go) go.click(); } });

// gancho solo para pruebas automáticas (?test)
if (/[?&]test/.test(location.search)) window.__fill = function (good) {
  if (!sess || !sess.q) return; sess.q.parts.forEach(function (p, i) {
    if (p.k === 'mc') { var b = app.querySelector('[data-mc="' + i + '"][data-v="' + (good ? p.ans : (p.ans + 1) % p.opts.length) + '"]'); if (b) b.click(); }
    else if (p.k === 'sci') { var e = Math.floor(Math.log10(Math.abs(p.ans))); app.querySelector('[data-sm="' + i + '"]').value = good ? (p.ans / Math.pow(10, e)).toFixed(3) : '1'; app.querySelector('[data-se="' + i + '"]').value = String(e); }
    else if (p.k === 'coef') app.querySelectorAll('[data-co="' + i + '"]').forEach(function (el) { el.value = good ? p.ans[+el.dataset.j] : 9; });
    else { var el = app.querySelector('[data-p="' + i + '"]'); el.value = !good ? 'x' : p.k === 'text' ? p.ans[0] : p.k === 'charge' ? (p.ans > 0 ? '+' : '') + p.ans : String(p.ans); }
  });
};
home();
})();
