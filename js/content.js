/* Banco de preguntas y generadores. Sin acceso al DOM: se puede probar con node. */
(function (root) {
'use strict';

// ---------- utilidades ----------
var rnd = function (n) { return Math.floor(Math.random() * n); };
var pick = function (a) { return a[rnd(a.length)]; };
var shuffle = function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
var gcd = function (a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = b; b = a % b; a = t; } return a; };
var lcm = function (a, b) { return a * b / gcd(a, b); };
var ROM = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
var MINUS = '−';
var SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '+': '⁺', '-': '⁻' };

// "Fe2(SO4)3" -> HTML con subíndices
function F(f) { return String(f).replace(/([A-Za-z\)])(\d+)/g, '$1<sub>$2</sub>'); }
// carga de ion como superíndice: 2 -> "²⁺", -1 -> "⁻"
function chg(c) { var s = Math.abs(c) === 1 ? '' : String(Math.abs(c)); s += c > 0 ? '+' : '-'; return s.split('').map(function (ch) { return SUP[ch]; }).join(''); }
function ion(f, c) { return F(f) + '<sup>' + chg(c).replace(/⁻/g, '−').replace(/⁺/g, '+').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, function (d) { return '0123456789'['⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(d)]; }) + '</sup>'; }
// número de oxidación con signo: +3, −2, 0
function nox(n) { return n > 0 ? '+' + n : n < 0 ? MINUS + (-n) : '0'; }
function sci(x, d) { if (x === 0) return '0'; var e = Math.floor(Math.log10(Math.abs(x))); var m = x / Math.pow(10, e); if (Math.abs(m) >= 9.995) { m /= 10; e += 1; } return m.toFixed(d === undefined ? 2 : d) + ' × 10<sup>' + (e < 0 ? MINUS + (-e) : e) + '</sup>'; }
function r1(x) { return Math.round(x * 10) / 10; }

// ---------- datos ----------
var CAT = {
  Li: { n: 'litio', c: [1], adj: ['litico'] }, Na: { n: 'sodio', c: [1], adj: ['sodico'] }, K: { n: 'potasio', c: [1], adj: ['potasico'] },
  Mg: { n: 'magnesio', c: [2], adj: ['magnesico'] }, Ca: { n: 'calcio', c: [2], adj: ['calcico'] }, Ba: { n: 'bario', c: [2], adj: ['barico'] },
  Al: { n: 'aluminio', c: [3], adj: ['aluminico'] }, Zn: { n: 'zinc', c: [2], adj: [] }, Ag: { n: 'plata', c: [1], adj: [] },
  Fe: { n: 'hierro', c: [2, 3], t: ['ferroso', 'férrico'] }, Cu: { n: 'cobre', c: [1, 2], t: ['cuproso', 'cúprico'] },
  Co: { n: 'cobalto', c: [2, 3], t: ['cobaltoso', 'cobáltico'] }, Ni: { n: 'níquel', c: [2, 3], t: ['niqueloso', 'niquélico'] },
  Sn: { n: 'estaño', c: [2, 4], t: ['estannoso', 'estánnico'] }, Pb: { n: 'plomo', c: [2, 4], t: ['plumboso', 'plúmbico'] },
  Au: { n: 'oro', c: [1, 3], t: ['auroso', 'áurico'] }
};
var FIXED = ['Li', 'Na', 'K', 'Mg', 'Ca', 'Ba', 'Al', 'Zn', 'Ag'];
var VAR = ['Fe', 'Cu', 'Co', 'Ni', 'Sn', 'Pb', 'Au'];
var AN = {
  F: { f: 'F', c: -1, n: 'fluoruro', k: 'bin' }, Cl: { f: 'Cl', c: -1, n: 'cloruro', k: 'bin' }, Br: { f: 'Br', c: -1, n: 'bromuro', k: 'bin' },
  I: { f: 'I', c: -1, n: 'yoduro', k: 'bin' }, S: { f: 'S', c: -2, n: 'sulfuro', k: 'bin' }, N: { f: 'N', c: -3, n: 'nitruro', k: 'bin' },
  P: { f: 'P', c: -3, n: 'fosfuro', k: 'bin' }, O: { f: 'O', c: -2, n: 'óxido', k: 'ox' }, OH: { f: 'OH', c: -1, n: 'hidróxido', k: 'hidrox', poly: 1 },
  H: { f: 'H', c: -1, n: 'hidruro', k: 'hidruro' },
  NO3: { f: 'NO3', c: -1, n: 'nitrato', k: 'oxisal', poly: 1, acid: 'nítrico' }, NO2: { f: 'NO2', c: -1, n: 'nitrito', k: 'oxisal', poly: 1, acid: 'nitroso' },
  SO4: { f: 'SO4', c: -2, n: 'sulfato', k: 'oxisal', poly: 1, acid: 'sulfúrico' }, SO3: { f: 'SO3', c: -2, n: 'sulfito', k: 'oxisal', poly: 1, acid: 'sulfuroso' },
  CO3: { f: 'CO3', c: -2, n: 'carbonato', k: 'oxisal', poly: 1, acid: 'carbónico' }, PO4: { f: 'PO4', c: -3, n: 'fosfato', k: 'oxisal', poly: 1, acid: 'fosfórico' },
  ClO: { f: 'ClO', c: -1, n: 'hipoclorito', k: 'oxisal', poly: 1, acid: 'hipocloroso' }, ClO2: { f: 'ClO2', c: -1, n: 'clorito', k: 'oxisal', poly: 1, acid: 'cloroso' },
  ClO3: { f: 'ClO3', c: -1, n: 'clorato', k: 'oxisal', poly: 1, acid: 'clórico' }, ClO4: { f: 'ClO4', c: -1, n: 'perclorato', k: 'oxisal', poly: 1, acid: 'perclórico' }
};
var BIN = ['F', 'Cl', 'Br', 'I', 'S'];
var OXI = ['NO3', 'NO2', 'SO4', 'SO3', 'CO3', 'PO4', 'ClO', 'ClO2', 'ClO3', 'ClO4'];
var TYPE = { bin: 'Sal binaria', ox: 'Óxido básico', hidrox: 'Hidróxido', hidruro: 'Hidruro', oxisal: 'Oxisal', hidracido: 'Hidrácido', oxiacido: 'Oxiácido', anh: 'Óxido ácido (anhídrido)', mol: 'Compuesto molecular' };
var HACID = [{ f: 'HF', n: 'ácido fluorhídrico' }, { f: 'HCl', n: 'ácido clorhídrico' }, { f: 'HBr', n: 'ácido bromhídrico' }, { f: 'HI', n: 'ácido yodhídrico' }, { f: 'H2S', n: 'ácido sulfhídrico' }];
var ANH = [
  { f: 'CO2', iu: ['dióxido de carbono'], tr: 'anhídrido carbónico', el: 'C', no: 4, ion: 'carbonato' },
  { f: 'SO2', iu: ['dióxido de azufre'], tr: 'anhídrido sulfuroso', el: 'S', no: 4, ion: 'sulfito' },
  { f: 'SO3', iu: ['trióxido de azufre'], tr: 'anhídrido sulfúrico', el: 'S', no: 6, ion: 'sulfato' },
  { f: 'N2O3', iu: ['trióxido de dinitrógeno'], tr: 'anhídrido nitroso', el: 'N', no: 3, ion: 'nitrito' },
  { f: 'N2O5', iu: ['pentóxido de dinitrógeno', 'pentaóxido de dinitrógeno'], tr: 'anhídrido nítrico', el: 'N', no: 5, ion: 'nitrato' },
  { f: 'Cl2O', iu: ['monóxido de dicloro', 'óxido de dicloro'], tr: 'anhídrido hipocloroso', el: 'Cl', no: 1, ion: 'hipoclorito' },
  { f: 'Cl2O3', iu: ['trióxido de dicloro'], tr: 'anhídrido cloroso', el: 'Cl', no: 3, ion: 'clorito' },
  { f: 'Cl2O5', iu: ['pentóxido de dicloro', 'pentaóxido de dicloro'], tr: 'anhídrido clórico', el: 'Cl', no: 5, ion: 'clorato' },
  { f: 'Cl2O7', iu: ['heptóxido de dicloro', 'heptaóxido de dicloro'], tr: 'anhídrido perclórico', el: 'Cl', no: 7, ion: 'perclorato' },
  { f: 'P2O5', iu: ['pentóxido de difósforo', 'pentaóxido de difósforo'], tr: 'anhídrido fosfórico', el: 'P', no: 5, ion: 'fosfato' }
];
// Solo no metal + no metal SIN oxígeno: los que llevan O se clasifican como óxido ácido (hoja 3).
var MOLEC = [{ f: 'CCl4', n: ['tetracloruro de carbono'] }, { f: 'PCl3', n: ['tricloruro de fósforo'] }, { f: 'PCl5', n: ['pentacloruro de fósforo'] },
  { f: 'CS2', n: ['disulfuro de carbono'] }, { f: 'SF6', n: ['hexafluoruro de azufre'] }, { f: 'NCl3', n: ['tricloruro de nitrógeno'] },
  { f: 'CBr4', n: ['tetrabromuro de carbono'] }, { f: 'SCl2', n: ['dicloruro de azufre'] }];

// elementos representativos para cargas y partículas
var EL = {
  H: { n: 'hidrógeno', Z: 1, A: 1, g: 1 }, Li: { n: 'litio', Z: 3, A: 7, g: 1, ch: 1, m: 1 }, Na: { n: 'sodio', Z: 11, A: 23, g: 1, ch: 1, m: 1 }, K: { n: 'potasio', Z: 19, A: 39, g: 1, ch: 1, m: 1 },
  Mg: { n: 'magnesio', Z: 12, A: 24, g: 2, ch: 2, m: 1 }, Ca: { n: 'calcio', Z: 20, A: 40, g: 2, ch: 2, m: 1 }, Ba: { n: 'bario', Z: 56, A: 137, g: 2, ch: 2, m: 1 }, Be: { n: 'berilio', Z: 4, A: 9, g: 2, ch: 2, m: 1 },
  Al: { n: 'aluminio', Z: 13, A: 27, g: 13, ch: 3, m: 1 }, C: { n: 'carbono', Z: 6, A: 12, g: 14 }, Si: { n: 'silicio', Z: 14, A: 28, g: 14 },
  N: { n: 'nitrógeno', Z: 7, A: 14, g: 15, ch: -3 }, P: { n: 'fósforo', Z: 15, A: 31, g: 15, ch: -3 }, O: { n: 'oxígeno', Z: 8, A: 16, g: 16, ch: -2 }, S: { n: 'azufre', Z: 16, A: 32, g: 16, ch: -2 },
  F: { n: 'flúor', Z: 9, A: 19, g: 17, ch: -1 }, Cl: { n: 'cloro', Z: 17, A: 35, g: 17, ch: -1 }, Br: { n: 'bromo', Z: 35, A: 80, g: 17, ch: -1 }, I: { n: 'yodo', Z: 53, A: 127, g: 17, ch: -1 },
  Ne: { n: 'neón', Z: 10, A: 20, g: 18 }, Ar: { n: 'argón', Z: 18, A: 40, g: 18 },
  Fe: { n: 'hierro', Z: 26, A: 56 }, Cu: { n: 'cobre', Z: 29, A: 64 }, Zn: { n: 'zinc', Z: 30, A: 65 }, Ag: { n: 'plata', Z: 47, A: 108 }
};
var CHARGE_EL = ['Li', 'Na', 'K', 'Mg', 'Ca', 'Ba', 'Al', 'N', 'P', 'O', 'S', 'F', 'Cl', 'Br', 'I'];
var MASS = { H: 1, C: 12, N: 14, O: 16, Na: 23, Mg: 24, Al: 27, P: 31, S: 32, Cl: 35.5, K: 39, Ca: 40, Fe: 56, Cu: 63.5, Zn: 65, Ba: 137 };
var EN = { H: 2.1, Li: 1.0, C: 2.5, N: 3.0, O: 3.5, F: 4.0, Na: 0.9, Mg: 1.2, Al: 1.5, P: 2.1, S: 2.5, Cl: 3.0, K: 0.8, Ca: 1.0, Br: 2.8, I: 2.5 };

// ---------- construir compuestos con metal ----------
function build(M, ch, ak) {
  var a = AN[ak], l = lcm(ch, -a.c), ci = l / ch, ai = l / -a.c;
  var f = M + (ci > 1 ? ci : '') + (a.poly && ai > 1 ? '(' + a.f + ')' + ai : a.f + (ai > 1 ? ai : ''));
  var cat = CAT[M], isVar = !!cat.t, stock, trad, alts = [];
  if (isVar) {
    stock = a.n + ' de ' + cat.n + ' (' + ROM[ch] + ')';
    trad = a.n + ' ' + cat.t[cat.c.indexOf(ch)];
  } else {
    stock = a.n + ' de ' + cat.n; trad = stock;
    (cat.adj || []).forEach(function (j) { alts.push(a.n + ' ' + j); });
  }
  return { f: f, M: M, ch: ch, ak: ak, ci: ci, ai: ai, stock: stock, trad: trad, alts: alts, isVar: isVar, type: a.k };
}
function randCompound(opts) {
  opts = opts || {};
  var M = opts.M || pick(opts.metals || (opts.var === true ? VAR : opts.var === false ? FIXED : FIXED.concat(VAR)));
  var cat = CAT[M], ch = opts.ch || pick(cat.c);
  var kinds = opts.kinds || ['bin', 'ox', 'hidrox', 'oxisal'];
  if (FIXED.indexOf(M) >= 0 && ['Ag', 'Zn'].indexOf(M) < 0 && !opts.kinds) kinds = kinds.concat(['hidruro']);
  if (['Au', 'Ni', 'Co'].indexOf(M) >= 0 && !opts.kinds) kinds = ['bin', 'ox'];
  var k = pick(kinds), ak;
  if (k === 'bin') ak = pick(FIXED.indexOf(M) >= 0 ? BIN.concat(['N', 'P']) : BIN);
  else if (k === 'ox') ak = 'O'; else if (k === 'hidrox') ak = 'OH'; else if (k === 'hidruro') ak = 'H'; else ak = pick(OXI);
  return build(M, ch, ak);
}

// ---------- normalización de respuestas ----------
function deaccent(s) { return s.normalize('NFD').replace(/[̀-ͯ]/g, ''); }
function normText(s) {
  s = deaccent(String(s).toLowerCase()).replace(/fierro/g, 'hierro');
  s = s.replace(/\(\s*([1-7])\s*\)/g, function (m, d) { return ' ' + ROM[+d].toLowerCase() + ' '; });
  s = s.replace(/(^|\s)([1-7])(\s|$)/g, function (m, a, d, b) { return a + ROM[+d].toLowerCase() + b; });
  return s.replace(/[^a-z0-9]/g, '');
}
var SUBD = '₀₁₂₃₄₅₆₇₈₉', SUPD = '⁰¹²³⁴⁵⁶⁷⁸⁹';
function normFormula(s) {
  s = String(s).replace(/[₀-₉]/g, function (c) { return SUBD.indexOf(c); }).replace(/[⁰-⁹]/g, function (c) { return SUPD.indexOf(c); });
  return s.replace(/[\s⁺⁻+\-−]/g, '');
}
function parseNum(s) {
  s = String(s).trim().replace(/,/g, '.').replace(/[−–]/g, '-').replace(/\s/g, '');
  if (s === '') return NaN;
  return Number(s);
}
function parseCharge(s) {
  s = String(s).trim().replace(/[−–]/g, '-').replace(/\s/g, '');
  var m = s.match(/^([+-]?)(\d+)([+-]?)$/);
  if (!m) return NaN;
  var sign = m[1] || m[3] || '+';
  return (sign === '-' ? -1 : 1) * Number(m[2]);
}

// ---------- fórmulas: conteo de átomos ----------
function countAtoms(f) {
  var out = {};
  function add(el, n) { out[el] = (out[el] || 0) + n; }
  var re = /\(([^)]+)\)(\d*)|([A-Z][a-z]?)(\d*)/g, m;
  while ((m = re.exec(f))) {
    if (m[1]) { var inner = countAtoms(m[1]), k = m[2] ? +m[2] : 1; for (var e in inner) add(e, inner[e] * k); }
    else add(m[3], m[4] ? +m[4] : 1);
  }
  return out;
}
function molarMass(f) { var c = countAtoms(f), t = 0; for (var e in c) { if (MASS[e] === undefined) return NaN; t += c[e] * MASS[e]; } return Math.round(t * 10) / 10; }

// ---------- helpers de construcción de preguntas ----------
function mc(q, correct, wrongs, sol, extra) {
  var opts = shuffle([correct].concat(wrongs.filter(function (w, i, a) { return w !== correct && a.indexOf(w) === i; }).slice(0, 3)));
  return Object.assign({ q: q, parts: [{ k: 'mc', opts: opts, ans: opts.indexOf(correct) }], sol: sol || '' }, extra || {});
}
function mcN(q, correct, wrongs, sol, n) {
  var ws = shuffle(wrongs.filter(function (w) { return w !== correct; })).slice(0, n - 1);
  var opts = shuffle([correct].concat(ws));
  return { q: q, parts: [{ k: 'mc', opts: opts, ans: opts.indexOf(correct) }], sol: sol || '' };
}
function tf(q, val, sol) { return { q: q, parts: [{ k: 'mc', opts: ['Verdadero', 'Falso'], ans: val ? 0 : 1 }], sol: sol || '' }; }

// =====================================================================
// TEMAS
// =====================================================================
var T = [];

// 1 ----- Cargas con la tabla -----
T.push({ id: 'cargas', name: 'Cargas con la tabla', hoja: 'Hoja 1', gen: function (lv) {
  var s = pick(CHARGE_EL), e = EL[s], c = e.ch;
  var why = 'El ' + e.n + ' (' + s + ') está en el grupo ' + e.g + '. ' + (e.m ? 'Es metal → carga positiva: ' : 'Es no metal → carga negativa: ') + '<b>' + ion(s, c) + '</b>.';
  if (lv === 1) {
    return pick([
      function () { return mc('¿El <b>' + e.n + '</b> (' + s + ') es metal o no metal?', e.m ? 'Metal' : 'No metal', [e.m ? 'No metal' : 'Metal'], 'Fíjate en el color de su casilla en la hoja 1. ' + (e.m ? 'Los metales están a la izquierda de la escalera.' : 'Los no metales están a la derecha de la escalera.')); },
      function () { var g = pick([1, 2, 13, 15, 16, 17]), cc = { 1: 1, 2: 2, 13: 3, 15: -3, 16: -2, 17: -1 }[g];
        return mc('Los elementos del <b>grupo ' + g + '</b> forman iones con carga…', nox(cc), shuffle(['+1', '+2', '+3', MINUS + '1', MINUS + '2', MINUS + '3']), 'Grupo ' + g + ' → carga <b>' + nox(cc) + '</b>. Es el número amarillo arriba del grupo en tu tabla.'); },
      function () { return mc('Un metal, al formar un ion…', 'pierde electrones y queda con carga positiva', ['gana electrones y queda con carga positiva', 'gana electrones y queda con carga negativa', 'no cambia su carga'], 'Los metales <b>pierden</b> electrones → quedan positivos (cationes). Los no metales <b>ganan</b> electrones → quedan negativos (aniones).'); },
      function () { var x = pick(['F', 'Cl', 'Br', 'I']); return mc('El ' + EL[x].n + ' (' + x + ') <b>gana 1 electrón</b>. ¿Qué carga le queda?', MINUS + '1', ['+1', MINUS + '2', '0'], 'El electrón es negativo: ganar 1 deja carga <b>−1</b> → ' + ion(x, -1) + '.'); },
      function () { var m = pick(['Mg', 'Ca', 'Ba']); return mc('El ' + EL[m].n + ' (' + m + ') <b>pierde 2 electrones</b>. ¿Qué carga le queda?', '+2', [MINUS + '2', '+1', '0'], 'Perder 2 electrones (negativos) deja <b>+2</b> → ' + ion(m, 2) + '.'); },
      function () { var x = pick(CHARGE_EL), ex = EL[x], pos = ex.ch > 0; return mc('El ion ' + ion(x, ex.ch) + ' es un…', pos ? 'catión (ion positivo)' : 'anión (ion negativo)', [pos ? 'anión (ion negativo)' : 'catión (ion positivo)', 'átomo neutro'], pos ? 'Carga positiva → <b>catión</b>. Los metales forman cationes.' : 'Carga negativa → <b>anión</b>. Los no metales forman aniones.'); }
    ])();
  }
  if (lv === 2) return { q: 'El <b>' + e.n + '</b> (' + s + ') está en el <b>grupo ' + e.g + '</b>. Escribe la carga de su ion (con signo, por ejemplo +2 o −1).', parts: [{ k: 'charge', ans: c, label: 'Carga' }], sol: why };
  var M = pick(['Li', 'Na', 'K', 'Mg', 'Ca', 'Ba', 'Al']), A = pick(['F', 'Cl', 'Br', 'I', 'O', 'S', 'N', 'P']), b = build(M, CAT[M].c[0], A);
  return { q: 'Escribe la fórmula del compuesto que forman el <b>' + EL[M].n + '</b> y el <b>' + EL[A].n + '</b>. Primero saca la carga de cada uno con tu tabla.', parts: [{ k: 'formula', ans: b.f, label: 'Fórmula' }],
    sol: M + ' (grupo ' + EL[M].g + ') → ' + ion(M, b.ch) + ' · ' + A + ' (grupo ' + EL[A].g + ') → ' + ion(A, AN[A].c) + '. Cruzas las cargas: <b>' + F(b.f) + '</b>.' };
} });

// 2 ----- Números de oxidación -----
var NOX = [
  ['H2SO4', 'S', [['H', 2, 1], ['O', 4, -2]], 1, 6], ['H2SO3', 'S', [['H', 2, 1], ['O', 3, -2]], 1, 4], ['HNO3', 'N', [['H', 1, 1], ['O', 3, -2]], 1, 5],
  ['HNO2', 'N', [['H', 1, 1], ['O', 2, -2]], 1, 3], ['H3PO4', 'P', [['H', 3, 1], ['O', 4, -2]], 1, 5], ['H2CO3', 'C', [['H', 2, 1], ['O', 3, -2]], 1, 4],
  ['HClO', 'Cl', [['H', 1, 1], ['O', 1, -2]], 1, 1], ['HClO2', 'Cl', [['H', 1, 1], ['O', 2, -2]], 1, 3], ['HClO3', 'Cl', [['H', 1, 1], ['O', 3, -2]], 1, 5],
  ['HClO4', 'Cl', [['H', 1, 1], ['O', 4, -2]], 1, 7], ['SO2', 'S', [['O', 2, -2]], 1, 4], ['SO3', 'S', [['O', 3, -2]], 1, 6], ['CO2', 'C', [['O', 2, -2]], 1, 4],
  ['CO', 'C', [['O', 1, -2]], 1, 2], ['N2O5', 'N', [['O', 5, -2]], 2, 5], ['Cl2O7', 'Cl', [['O', 7, -2]], 2, 7], ['Na2SO4', 'S', [['Na', 2, 1], ['O', 4, -2]], 1, 6],
  ['K2CO3', 'C', [['K', 2, 1], ['O', 3, -2]], 1, 4], ['KNO3', 'N', [['K', 1, 1], ['O', 3, -2]], 1, 5], ['CaSO4', 'S', [['Ca', 1, 2], ['O', 4, -2]], 1, 6],
  ['NaClO', 'Cl', [['Na', 1, 1], ['O', 1, -2]], 1, 1], ['Fe2O3', 'Fe', [['O', 3, -2]], 2, 3], ['FeO', 'Fe', [['O', 1, -2]], 1, 2], ['FeCl3', 'Fe', [['Cl', 3, -1]], 1, 3],
  ['CuO', 'Cu', [['O', 1, -2]], 1, 2], ['Cu2O', 'Cu', [['O', 1, -2]], 2, 1], ['PbO2', 'Pb', [['O', 2, -2]], 1, 4], ['SnCl4', 'Sn', [['Cl', 4, -1]], 1, 4],
  ['NH3', 'N', [['H', 3, 1]], 1, -3],
  ['H2S', 'S', [['H', 2, 1]], 1, -2], ['Al2(SO4)3', 'S', [['Al', 2, 3], ['O', 12, -2]], 3, 6], ['Na3PO4', 'P', [['Na', 3, 1], ['O', 4, -2]], 1, 5]
];
function noxEq(it, showX) {
  var terms = [], known = 0;
  it[2].forEach(function (t) { terms.push({ el: t[0], txt: (t[1] > 1 ? t[1] : '') + '(' + nox(t[2]) + ')' }); known += t[1] * t[2]; });
  var xt = (it[3] > 1 ? it[3] : '') + 'x';
  var ordered = [], placed = false, order = countAtoms(it[0]);
  Object.keys(order).forEach(function (el) {
    if (el === it[1]) { ordered.push(xt); placed = true; } else { var tt = terms.filter(function (t) { return t.el === el; })[0]; if (tt) ordered.push(tt.txt); }
  });
  if (!placed) ordered.push(xt);
  return { eq: ordered.join(' + ').replace(/\+ \(−/g, '+ (−') + ' = 0', known: known };
}
T.push({ id: 'nox', name: 'Números de oxidación', hoja: 'Hoja 2', gen: function (lv) {
  if (lv === 1) {
    return pick([
      function () { return mc('¿Qué número de oxidación tiene el <b>oxígeno</b> en casi todos sus compuestos?', MINUS + '2', ['+2', MINUS + '1', '0'], 'Regla 4: el O vale <b>−2</b> (excepto en el agua oxigenada, H<sub>2</sub>O<sub>2</sub>, donde vale −1).'); },
      function () { return mc('¿Qué número de oxidación tiene el <b>hidrógeno</b> en el HCl o el H<sub>2</sub>O?', '+1', [MINUS + '1', '0', '+2'], 'Regla 3: el H vale <b>+1</b>. Solo es −1 cuando va con un metal (NaH).'); },
      function () { var s = pick(['Fe', 'O<sub>2</sub>', 'Cl<sub>2</sub>', 'Na', 'Cu', 'N<sub>2</sub>']); return mc('¿Qué número de oxidación tiene <b>' + s + '</b> (un elemento solo, sin combinar)?', '0', ['+1', MINUS + '2', '+2'], 'Regla 1: un elemento solo vale <b>0</b>.'); },
      function () { return mc('En un compuesto neutro, la suma de todos los números de oxidación es…', '0', ['+1', 'la carga del metal', 'igual al número de átomos'], 'Regla 5: en un compuesto la suma da <b>0</b>; en un ion da su carga.'); },
      function () { var m = pick([['Na', '+1', 1], ['K', '+1', 1], ['Ca', '+2', 2], ['Mg', '+2', 2], ['Al', '+3', 3]]); return mc('¿Qué número de oxidación tiene el <b>' + m[0] + '</b> en sus compuestos?', m[1], ['+1', '+2', '+3', MINUS + '1'], 'Regla 2: grupo 1 → +1, grupo 2 → +2, Al → +3. El ' + m[0] + ' es <b>' + m[1] + '</b>.'); }
    ])();
  }
  var it = pick(NOX), e = noxEq(it), ans = it[4];
  var sol = 'Planteas la suma: ' + e.eq + '<br>' + (it[3] > 1 ? it[3] + 'x = ' + nox(-e.known) + ' → x = ' + nox(-e.known) + ' ÷ ' + it[3] + ' → ' : 'Despejas: ') + '<b>x = ' + nox(ans) + '</b>';
  if (lv === 2) return { q: 'Calcula el número de oxidación del <b>' + it[1] + '</b> en <b>' + F(it[0]) + '</b>. Ya tienes el planteamiento; despeja x.<div class="eq">' + e.eq + '</div>', parts: [{ k: 'charge', ans: ans, label: 'x =' }], sol: sol };
  return { q: '¿Cuál es el número de oxidación del <b>' + it[1] + '</b> en <b>' + F(it[0]) + '</b>?', parts: [{ k: 'charge', ans: ans, label: 'N. ox.' }], sol: sol };
} });

// 3 ----- ¿Qué compuesto es? -----
function randAny() {
  var r = rnd(10);
  if (r < 5) { var b = randCompound(); return { f: b.f, type: b.type, why: b }; }
  if (r === 5) { var h = pick(HACID); return { f: h.f, type: 'hidracido' }; }
  if (r < 8) { var a = AN[pick(OXI)]; return { f: 'H' + (a.c < -1 ? -a.c : '') + a.f, type: 'oxiacido' }; }
  if (r === 8) return { f: pick(ANH).f, type: 'anh' };
  return { f: pick(MOLEC).f, type: 'mol' };
}
var TYPE_WHY = { bin: 'metal + no metal → <b>sal binaria</b>', ox: 'metal + O → <b>óxido básico</b>', hidrox: 'metal + OH → <b>hidróxido</b>', hidruro: 'metal + H → <b>hidruro</b>', oxisal: 'metal + ion con oxígeno → <b>oxisal</b>', hidracido: 'empieza con H y sigue un no metal (sin O) → <b>hidrácido</b>', oxiacido: 'empieza con H y lleva O → <b>oxiácido</b>', anh: 'no metal + O → <b>óxido ácido (anhídrido)</b>', mol: 'dos no metales (sin O) → <b>compuesto molecular</b>' };
var FIRST = { bin: 'Un metal', ox: 'Un metal', hidrox: 'Un metal', hidruro: 'Un metal', oxisal: 'Un metal', hidracido: 'Hidrógeno (H)', oxiacido: 'Hidrógeno (H)', anh: 'Un no metal', mol: 'Un no metal' };
var ENDS = { bin: 'Un no metal (sin oxígeno)', ox: 'Solo oxígeno (O)', hidrox: 'OH', hidruro: 'Hidrógeno (H)', oxisal: 'Un ion con oxígeno' };
var FAM = { 'Un metal': ['bin', 'ox', 'hidrox', 'hidruro', 'oxisal'], 'Hidrógeno (H)': ['hidracido', 'oxiacido'], 'Un no metal': ['anh', 'mol'] };
T.push({ id: 'clasif', name: '¿Qué compuesto es?', hoja: 'Hoja 3', gen: function (lv) {
  var c = randAny(), name = TYPE[c.type], all = Object.keys(TYPE).map(function (k) { return TYPE[k]; }), first = FIRST[c.type];
  var sol = F(c.f) + ': ' + TYPE_WHY[c.type] + '.';
  if (lv === 1) {
    if (first === 'Un metal') return mc('<b>' + F(c.f) + '</b> empieza con un metal. ¿Con qué termina?', ENDS[c.type], Object.keys(ENDS).map(function (k) { return ENDS[k]; }), 'Después del metal viene ' + ENDS[c.type].toLowerCase() + ' → ' + TYPE_WHY[c.type] + '.');
    return mc('¿Con qué empieza la fórmula <b>' + F(c.f) + '</b>?', first, ['Un metal', 'Hidrógeno (H)', 'Un no metal'], 'Lee la fórmula de izquierda a derecha. ' + sol);
  }
  if (lv === 2) {
    var fam = FAM[first].map(function (k) { return TYPE[k]; }), extra = all.filter(function (x) { return fam.indexOf(x) < 0; });
    var opts = fam.length >= 4 ? fam : fam.concat(shuffle(extra).slice(0, 4 - fam.length));
    return mcN('<b>' + F(c.f) + '</b> empieza con ' + first.toLowerCase().replace('un metal', 'un metal').replace('hidrógeno (h)', 'hidrógeno (H)') + '. Fíjate con qué termina: ¿qué tipo de compuesto es?', name, opts, sol, 5);
  }
  return mcN('¿Qué tipo de compuesto es <b>' + F(c.f) + '</b>?', name, all, sol, 5);
} });

// 4 ----- Nomenclatura con metal -----
function nameAns(b, which) { var a = [which === 'trad' ? b.trad : b.stock]; if (!b.isVar) a = a.concat(b.alts); return a; }
function metalSol(b) {
  var a = AN[b.ak], s = '';
  s += 'Primera parte: ' + ion(a.f, a.c) + ' = <b>' + a.n + '</b>. ';
  if (b.isVar) {
    s += 'Carga del ' + b.M + ': hay ' + b.ai + ' ' + (a.poly ? a.f : a.f) + ' de carga ' + nox(a.c) + ' = ' + nox(a.c * b.ai) + (b.ci > 1 ? '; los ' + b.ci + ' ' + b.M + ' suman ' + nox(-a.c * b.ai) + ' → cada uno ' : ' → el ' + b.M + ' es ') + '<b>' + nox(b.ch) + '</b>.<br>';
    s += 'Stock: <b>' + b.stock + '</b> · Tradicional: <b>' + b.trad + '</b> (' + (b.ch === Math.max.apply(null, CAT[b.M].c) ? 'carga mayor → -ico' : 'carga menor → -oso') + ').';
  } else s += 'El ' + CAT[b.M].n + ' tiene carga fija, va tal cual: <b>' + b.stock + '</b>.';
  return s;
}
T.push({ id: 'nommetal', name: 'Nombrar compuestos con metal', hoja: 'Hoja 4', gen: function (lv) {
  if (lv === 1) {
    var b = randCompound({ var: false }), a = AN[b.ak];
    var wrong = [];
    Object.keys(AN).forEach(function (k) { if (k !== b.ak && AN[k].k === a.k) wrong.push(AN[k].n + ' de ' + CAT[b.M].n); });
    wrong.push(a.n + ' de ' + CAT[pick(FIXED.filter(function (m) { return m !== b.M; }))].n);
    var SW = { nitrato: 'nitrito', nitrito: 'nitrato', sulfato: 'sulfito', sulfito: 'sulfato', carbonato: 'carburo', fosfato: 'fosfito', hipoclorito: 'clorito', clorito: 'clorato', clorato: 'perclorato', perclorato: 'clorato', 'óxido': 'hidróxido', 'hidróxido': 'óxido', hidruro: 'hidróxido', sulfuro: 'sulfato', cloruro: 'clorato', nitruro: 'nitrato', fosfuro: 'fosfato', fluoruro: 'cloruro', bromuro: 'bromato', yoduro: 'yodato' };
    wrong = [SW[a.n] + ' de ' + CAT[b.M].n].concat(shuffle(wrong));
    return mc('¿Cómo se llama <b>' + F(b.f) + '</b>?', b.stock, wrong, metalSol(b));
  }
  if (lv === 2) {
    var b2 = randCompound({ var: true }), a2 = AN[b2.ak];
    return { q: '<b>' + F(b2.f) + '</b>: el ion es ' + ion(a2.f, a2.c) + ' (<b>' + a2.n + '</b>) y hay ' + b2.ai + ' de ellos. Calcula la carga del ' + CAT[b2.M].n + ' y completa el nombre Stock.',
      parts: [{ k: 'charge', ans: b2.ch, label: 'Carga del ' + b2.M }, { k: 'text', ans: [ROM[b2.ch]], label: a2.n + ' de ' + CAT[b2.M].n + ' (…)', ph: 'romano, ej. III' }], sol: metalSol(b2) };
  }
  var b3 = randCompound(), parts = [{ k: 'text', ans: nameAns(b3, 'stock'), label: 'Nombre Stock' }];
  if (b3.isVar) parts.push({ k: 'text', ans: [b3.trad], label: 'Nombre tradicional' });
  return { q: 'Escribe el nombre de <b>' + F(b3.f) + '</b>' + (b3.isVar ? ' (Stock y tradicional).' : '.'), parts: parts, sol: metalSol(b3) };
} });

// 5 ----- Ácidos y anhídridos -----
T.push({ id: 'acidos', name: 'Ácidos y anhídridos', hoja: 'Hoja 5', gen: function (lv) {
  if (lv === 1) {
    return pick([
      function () { return mc('Si el ion termina en <b>-ato</b>, su ácido termina en…', '-ico', ['-oso', '-ito', '-hídrico'], '“El perICO toca el silbATO”: -ato → <b>-ico</b>.'); },
      function () { return mc('Si el ion termina en <b>-ito</b>, su ácido termina en…', '-oso', ['-ico', '-ato', '-hídrico'], '“El OSO toca el pITO”: -ito → <b>-oso</b>.'); },
      function () { var k = pick(OXI), a = AN[k]; return mc('¿Cuántos H lleva el ácido que viene del ion ' + ion(a.f, a.c) + '?', String(-a.c), ['1', '2', '3', '4'], 'Tantos H como la carga del ion: ' + ion(a.f, a.c) + ' → <b>' + F('H' + (-a.c > 1 ? -a.c : '') + a.f) + '</b>.'); },
      function () { var h = pick(HACID); return mc('<b>' + F(h.f) + '</b> no tiene oxígeno. ¿Cómo termina su nombre?', 'ácido …hídrico', ['ácido …ico', 'ácido …oso', '…uro de hidrógeno'], 'Sin oxígeno = hidrácido: ácido + raíz + <b>-hídrico</b> → ' + h.n + '.'); },
      function () { return mc('Un anhídrido (óxido ácido) está formado por…', 'un no metal y oxígeno', ['un metal y oxígeno', 'hidrógeno y un no metal', 'un metal y OH'], 'No metal + O → <b>anhídrido</b>. Metal + O es óxido básico.'); }
    ])();
  }
  var r = rnd(5);
  if (r <= 2) {
    var k = pick(OXI), a = AN[k], f = 'H' + (-a.c > 1 ? -a.c : '') + a.f, an = 'ácido ' + a.acid;
    var sol = F(f) + ': quitas los H → ' + ion(a.f, a.c) + ' = <b>' + a.n + '</b> → ' + (a.n.slice(-3) === 'ato' ? '-ato → -ico' : '-ito → -oso') + ' → <b>' + an + '</b>.';
    if (lv === 2) return { q: '<b>' + F(f) + '</b>: si quitas los H queda ' + ion(a.f, a.c) + ', que se llama <b>' + a.n + '</b>. Escribe el nombre del ácido.', parts: [{ k: 'text', ans: [an, a.acid], label: 'ácido …' }], sol: sol };
    return { q: 'Escribe el nombre de <b>' + F(f) + '</b>.', parts: [{ k: 'text', ans: [an], label: 'Nombre' }], sol: sol };
  }
  if (r === 3) {
    var h = pick(HACID), sol2 = F(h.f) + ' no tiene O → hidrácido: <b>' + h.n + '</b>.';
    if (lv === 2) return { q: '<b>' + F(h.f) + '</b> es un hidrácido: ácido + raíz del no metal + -hídrico. Escribe su nombre.', parts: [{ k: 'text', ans: [h.n, h.n.replace('ácido ', '')], label: 'Nombre' }], sol: sol2 };
    return { q: 'Escribe el nombre de <b>' + F(h.f) + '</b>.', parts: [{ k: 'text', ans: [h.n], label: 'Nombre' }], sol: sol2 };
  }
  var x = pick(ANH), sol3 = F(x.f) + ': no metal + O → anhídrido. El ' + x.el + ' tiene ' + nox(x.no) + ', igual que en el ion ' + x.ion + ' → tradicional: <b>' + x.tr + '</b>. Con prefijos (IUPAC): <b>' + x.iu[0] + '</b>.';
  if (lv === 2) return { q: '<b>' + F(x.f) + '</b> es un anhídrido. El ' + x.el + ' tiene número de oxidación ' + nox(x.no) + ', el mismo que en el ion <b>' + x.ion + '</b>. Escribe su nombre tradicional.', parts: [{ k: 'text', ans: [x.tr], label: 'Nombre tradicional' }], sol: sol3 };
  return { q: 'Escribe los dos nombres de <b>' + F(x.f) + '</b>.', parts: [{ k: 'text', ans: x.iu, label: 'IUPAC (prefijos)' }, { k: 'text', ans: [x.tr], label: 'Tradicional' }], sol: sol3 };
} });

// 6 ----- Del nombre a la fórmula -----
T.push({ id: 'formula', name: 'Del nombre a la fórmula', hoja: 'Hoja 4', gen: function (lv) {
  if (lv === 1) {
    if (rnd(2)) { var k = pick(OXI.concat(['OH'])), a = AN[k]; var wr = OXI.concat(['OH']).filter(function (j) { return j !== k; }).map(function (j) { return ion(AN[j].f, AN[j].c); });
      return mc('¿Cuál es la fórmula del ion <b>' + a.n + '</b>?', ion(a.f, a.c), shuffle(wr), 'El ion ' + a.n + ' es <b>' + ion(a.f, a.c) + '</b> (hoja 5).'); }
    var M = pick(['Na', 'K', 'Mg', 'Ca', 'Ba', 'Al']), X = pick(['F', 'Cl', 'Br', 'O', 'S', 'P']), bb = build(M, CAT[M].c[0], X), xc = AN[X].c;
    var cand = [M + X, M + X + '2', M + '2' + X, M + '2' + X + '3', M + '3' + X + '2', M + X + '3', M + '3' + X].filter(function (z) { return z !== bb.f && z !== 'NaN'; });
    return mc('¿Qué fórmula forman ' + ion(M, bb.ch) + ' y ' + ion(X, xc) + '?', F(bb.f), shuffle(cand).map(F), 'Cruzas las cargas: la carga de uno es el subíndice del otro → <b>' + F(bb.f) + '</b>. Comprueba: ' + bb.ci + ' × (' + nox(bb.ch) + ') + ' + bb.ai + ' × (' + nox(xc) + ') = 0.');
  }
  var b = randCompound(), a2 = AN[b.ak];
  var name = rnd(2) || !b.isVar ? b.stock : b.trad;
  var sol = name + ': ' + ion(b.M, b.ch) + ' y ' + ion(a2.f, a2.c) + '. Cruzas las cargas' + (a2.poly && b.ai > 1 ? ' (el ion va entre paréntesis)' : '') + ' → <b>' + F(b.f) + '</b>.';
  if (lv === 2) return { q: '<b>' + name + '</b>: los iones son ' + ion(b.M, b.ch) + ' y ' + ion(a2.f, a2.c) + '. Cruza las cargas y escribe la fórmula.', parts: [{ k: 'formula', ans: b.f, label: 'Fórmula' }], sol: sol };
  if (rnd(5) === 0) { var x = pick(OXI), aa = AN[x], ff = 'H' + (-aa.c > 1 ? -aa.c : '') + aa.f; return { q: 'Escribe la fórmula del <b>ácido ' + aa.acid + '</b>.', parts: [{ k: 'formula', ans: ff, label: 'Fórmula' }], sol: 'ácido ' + aa.acid + ' → ion ' + aa.n + ' ' + ion(aa.f, aa.c) + ' → lleva ' + (-aa.c) + ' H → <b>' + F(ff) + '</b>.' }; }
  return { q: 'Escribe la fórmula de <b>' + name + '</b>.', parts: [{ k: 'formula', ans: b.f, label: 'Fórmula' }], sol: sol };
} });

// 7 ----- Balanceo por tanteo -----
var EQS = [
  [['H2', 'O2'], ['H2O'], [2, 1, 2]], [['N2', 'H2'], ['NH3'], [1, 3, 2]], [['Na', 'Cl2'], ['NaCl'], [2, 1, 2]], [['Mg', 'O2'], ['MgO'], [2, 1, 2]],
  [['Al', 'O2'], ['Al2O3'], [4, 3, 2]], [['Fe', 'O2'], ['Fe2O3'], [4, 3, 2]], [['CH4', 'O2'], ['CO2', 'H2O'], [1, 2, 1, 2]], [['C3H8', 'O2'], ['CO2', 'H2O'], [1, 5, 3, 4]],
  [['C2H6', 'O2'], ['CO2', 'H2O'], [2, 7, 4, 6]], [['Fe', 'HCl'], ['FeCl3', 'H2'], [2, 6, 2, 3]], [['Zn', 'HCl'], ['ZnCl2', 'H2'], [1, 2, 1, 1]],
  [['Ca(OH)2', 'HCl'], ['CaCl2', 'H2O'], [1, 2, 1, 2]], [['NaOH', 'H2SO4'], ['Na2SO4', 'H2O'], [2, 1, 1, 2]], [['KClO3'], ['KCl', 'O2'], [2, 2, 3]],
  [['H2O2'], ['H2O', 'O2'], [2, 2, 1]], [['Al', 'HCl'], ['AlCl3', 'H2'], [2, 6, 2, 3]], [['P4', 'O2'], ['P2O5'], [1, 5, 2]], [['Al', 'Fe2O3'], ['Al2O3', 'Fe'], [2, 1, 1, 2]],
  [['Na', 'H2O'], ['NaOH', 'H2'], [2, 2, 2, 1]], [['N2O5'], ['NO2', 'O2'], [2, 4, 1]], [['K', 'O2'], ['K2O'], [4, 1, 2]], [['Ca', 'O2'], ['CaO'], [2, 1, 2]]
];
function eqHtml(e, coefs) { var i = 0; function side(arr) { return arr.map(function (f) { var c = coefs ? coefs[i] : ''; i++; return (c && c !== 1 ? c : '') + F(f); }).join(' + '); } var l = side(e[0]); return l + ' → ' + side(e[1]); }
function atomTable(e, c) {
  var L = {}, R = {}, i = 0;
  e[0].forEach(function (f) { var a = countAtoms(f); for (var k in a) L[k] = (L[k] || 0) + a[k] * c[i]; i++; });
  e[1].forEach(function (f) { var a = countAtoms(f); for (var k in a) R[k] = (R[k] || 0) + a[k] * c[i]; i++; });
  return Object.keys(L).map(function (k) { return k + ': ' + L[k] + ' = ' + R[k]; }).join(' · ');
}
T.push({ id: 'tanteo', name: 'Balanceo por tanteo', hoja: 'Hoja 7', gen: function (lv) {
  if (lv === 1) {
    var f = pick(['H2O', 'CO2', 'Ca(OH)2', 'Al2(SO4)3', 'NaOH', 'H2SO4', 'Fe2O3', 'Ca(NO3)2', 'NH3', 'C3H8']), coef = pick([1, 2, 3, 4]);
    var at = countAtoms(f), el = pick(Object.keys(at)), n = at[el] * coef;
    var expl = (coef > 1 ? 'El coeficiente ' + coef + ' multiplica toda la fórmula. ' : '') + (/\)\d/.test(f) && f.indexOf(el) > f.indexOf('(') ? 'El subíndice fuera del paréntesis multiplica lo de adentro. ' : '');
    return { q: '¿Cuántos átomos de <b>' + el + '</b> hay en <b>' + (coef > 1 ? coef : '') + F(f) + '</b>?', parts: [{ k: 'num', ans: n, tol: 0, label: 'Átomos de ' + el }], sol: expl + 'En ' + F(f) + ' hay ' + at[el] + ' ' + el + (coef > 1 ? ' × ' + coef : '') + ' = <b>' + n + '</b>.' };
  }
  var e = pick(EQS), sol = 'Balanceada: <b>' + eqHtml(e, e[2]) + '</b><br>Comprueba: ' + atomTable(e, e[2]);
  if (lv === 2) { var miss = rnd(e[2].length); return { q: 'Falta un solo coeficiente. Complétalo para que la ecuación quede balanceada.', parts: [{ k: 'coef', eq: e, given: e[2].map(function (c, i) { return i === miss ? null : c; }), ans: e[2] }], sol: sol }; }
  return { q: 'Balancea por tanteo (escribe todos los coeficientes; si es 1, pon 1).', parts: [{ k: 'coef', eq: e, given: e[2].map(function () { return null; }), ans: e[2] }], sol: sol };
} });

// 8 ----- Redox -----
var RX = [
  { e: [['Zn', 'CuSO4'], ['ZnSO4', 'Cu'], [1, 1, 1, 1]], ox: ['Zn', 0, 2], red: ['Cu', 2, 0] },
  { e: [['Na', 'Cl2'], ['NaCl'], [2, 1, 2]], ox: ['Na', 0, 1], red: ['Cl', 0, -1] },
  { e: [['CuO', 'H2'], ['Cu', 'H2O'], [1, 1, 1, 1]], ox: ['H', 0, 1], red: ['Cu', 2, 0] },
  { e: [['Mg', 'HCl'], ['MgCl2', 'H2'], [1, 2, 1, 1]], ox: ['Mg', 0, 2], red: ['H', 1, 0] },
  { e: [['Fe2O3', 'CO'], ['Fe', 'CO2'], [1, 3, 2, 3]], ox: ['C', 2, 4], red: ['Fe', 3, 0], bal: 1 },
  { e: [['Al', 'Cl2'], ['AlCl3'], [2, 3, 2]], ox: ['Al', 0, 3], red: ['Cl', 0, -1] },
  { e: [['Fe', 'O2'], ['Fe2O3'], [4, 3, 2]], ox: ['Fe', 0, 3], red: ['O', 0, -2] },
  { e: [['HNO3', 'H2S'], ['NO', 'S', 'H2O'], [2, 3, 2, 3, 4]], ox: ['S', -2, 0], red: ['N', 5, 2], bal: 1 },
  { e: [['CuO', 'NH3'], ['Cu', 'N2', 'H2O'], [3, 2, 3, 1, 3]], ox: ['N', -3, 0], red: ['Cu', 2, 0], bal: 1 },
  { e: [['Fe2O3', 'C'], ['Fe', 'CO2'], [2, 3, 4, 3]], ox: ['C', 0, 4], red: ['Fe', 3, 0], bal: 1 },
  { e: [['Cu', 'AgNO3'], ['Cu(NO3)2', 'Ag'], [1, 2, 1, 2]], ox: ['Cu', 0, 2], red: ['Ag', 1, 0], bal: 1 },
  { e: [['H2', 'O2'], ['H2O'], [2, 1, 2]], ox: ['H', 0, 1], red: ['O', 0, -2] }
];
function rxSol(r) {
  return eqHtml(r.e, r.e[2]) + '<br>' + r.ox[0] + ': ' + nox(r.ox[1]) + ' → ' + nox(r.ox[2]) + ' (sube) → <b>se oxida</b>, es el agente reductor.<br>' + r.red[0] + ': ' + nox(r.red[1]) + ' → ' + nox(r.red[2]) + ' (baja) → <b>se reduce</b>, es el agente oxidante.';
}
var RXCH = [['Fe', 2, 3], ['Fe', 3, 2], ['Cu', 1, 2], ['Cu', 2, 0], ['S', -2, 0], ['Cl', 0, -1], ['Zn', 0, 2], ['N', 5, 2], ['Sn', 2, 4], ['O', 0, -2], ['Ag', 1, 0], ['C', 2, 4]];
T.push({ id: 'redox', name: 'Redox', hoja: 'Hoja 7', gen: function (lv) {
  if (lv === 1) return pick([
    function () { return mc('Si el número de oxidación de un elemento <b>sube</b>, ese elemento…', 'se oxida', ['se reduce', 'no cambia', 'gana electrones'], 'Sube = <b>se oxida</b> (pierde electrones). Baja = se reduce (gana electrones).'); },
    function () { return mc('Si el número de oxidación de un elemento <b>baja</b>, ese elemento…', 'se reduce', ['se oxida', 'pierde electrones', 'no cambia'], 'Baja = <b>se reduce</b> porque gana electrones (negativos).'); },
    function () { return mc('Un elemento que <b>pierde electrones</b>…', 'se oxida', ['se reduce', 'es el agente oxidante', 'baja su número de oxidación'], 'Perder electrones = <b>oxidación</b>; su número de oxidación sube.'); },
    function () { return mc('Un elemento que <b>gana electrones</b>…', 'se reduce', ['se oxida', 'es el agente reductor', 'sube su número de oxidación'], 'Ganar electrones = <b>reducción</b>; su número de oxidación baja.'); },
    function () { return mc('El <b>agente reductor</b> es la sustancia que…', 'se oxida', ['se reduce', 'gana electrones', 'no participa'], 'El agente reductor <b>se oxida</b> (y así reduce al otro).'); },
    function () { return mc('El <b>agente oxidante</b> es la sustancia que…', 'se reduce', ['se oxida', 'pierde electrones', 'sube su número de oxidación'], 'El agente oxidante <b>se reduce</b> (y así oxida al otro).'); },
    function () { var x = pick(RXCH), up = x[2] > x[1]; return mc('El <b>' + x[0] + '</b> pasa de ' + nox(x[1]) + ' a ' + nox(x[2]) + '. ¿Ganó o perdió electrones?', up ? 'Perdió electrones' : 'Ganó electrones', [up ? 'Ganó electrones' : 'Perdió electrones', 'No cambió'], 'Su número de oxidación ' + (up ? '<b>subió</b>: perdió electrones (se oxida).' : '<b>bajó</b>: ganó electrones (se reduce).')); },
    function () { var s = pick(['Zn', 'Cu', 'Fe', 'Mg', 'Na', 'H<sub>2</sub>', 'O<sub>2</sub>', 'Cl<sub>2</sub>']); return mc('En una reacción aparece <b>' + s + '</b> solo, sin combinar. ¿Qué número de oxidación tiene?', '0', ['+1', '+2', MINUS + '1'], 'Un elemento solo siempre vale <b>0</b>. Por eso es fácil ver si cambió al otro lado de la reacción.'); },
    function () { return mc('En una reacción redox…', 'una sustancia se oxida y otra se reduce al mismo tiempo', ['solo hay oxidación', 'solo hay reducción', 'ningún número de oxidación cambia'], 'Los electrones que pierde una sustancia los gana la otra: <b>oxidación y reducción van juntas</b>.'); }
  ])();
  var r = pick(RX);
  if (lv === 2) {
    var w = pick(['ox', 'red']), d = r[w];
    return { q: 'En <b>' + eqHtml(r.e, r.e[2]) + '</b>, el <b>' + d[0] + '</b> pasa de ' + nox(d[1]) + ' a ' + nox(d[2]) + '. ¿Se oxida o se reduce?', parts: [{ k: 'mc', opts: ['Se oxida', 'Se reduce'], ans: w === 'ox' ? 0 : 1 }], sol: rxSol(r) };
  }
  var bals = RX.filter(function (x) { return x.bal; });
  if (rnd(5) === 0) { var b = pick(bals); return { q: 'Balancea por redox: primero ve qué se oxida y qué se reduce, iguala los electrones y termina por tanteo.', parts: [{ k: 'coef', eq: b.e, given: b.e[2].map(function () { return null; }), ans: b.e[2] }], sol: rxSol(b) }; }
  var els = Object.keys(Object.assign({}, countAtoms(r.e[0].join('')), countAtoms(r.e[1].join(''))));
  return { q: 'En <b>' + eqHtml(r.e, r.e[2]) + '</b>:', parts: [{ k: 'mc', label: '¿Qué elemento se oxida?', opts: els, ans: els.indexOf(r.ox[0]) }, { k: 'mc', label: '¿Qué elemento se reduce?', opts: els, ans: els.indexOf(r.red[0]) }], sol: rxSol(r) };
} });

// 9 ----- Partículas del átomo -----
var IONS = [['Na', 1], ['K', 1], ['Mg', 2], ['Ca', 2], ['Al', 3], ['Fe', 2], ['Fe', 3], ['Cu', 2], ['Zn', 2], ['Ag', 1], ['Ba', 2], ['F', -1], ['Cl', -1], ['Br', -1], ['I', -1], ['O', -2], ['S', -2], ['N', -3], ['P', -3]];
T.push({ id: 'particulas', name: 'Partículas del átomo', hoja: 'Hoja 6', gen: function (lv) {
  if (lv === 1) return pick([
    function () { return mc('El número atómico (Z) indica el número de…', 'protones', ['neutrones', 'electrones de valencia', 'protones + neutrones'], 'Z = número de <b>protones</b>. En un átomo neutro también es el número de electrones.'); },
    function () { return mc('El número de masa (A) es…', 'protones + neutrones', ['protones + electrones', 'solo neutrones', 'solo protones'], 'A = <b>protones + neutrones</b> (las partículas del núcleo).'); },
    function () { return mc('Un ion con carga <b>positiva</b> (catión) se formó porque el átomo…', 'perdió electrones', ['ganó electrones', 'perdió protones', 'ganó protones'], 'Los protones no cambian. Si pierde electrones queda con más + que − → <b>positivo</b>.'); },
    function () { return mc('¿Qué partícula tiene carga negativa?', 'electrón', ['protón', 'neutrón', 'núcleo'], 'El <b>electrón</b> es negativo, el protón positivo y el neutrón no tiene carga.'); },
    function () { return mc('¿Qué partícula <b>no</b> tiene carga?', 'neutrón', ['protón', 'electrón', 'ion'], 'El <b>neutrón</b> es neutro; el protón es positivo y el electrón negativo.'); },
    function () { return mc('¿Dónde se encuentran los protones y neutrones?', 'en el núcleo', ['alrededor del núcleo', 'en los orbitales', 'en la capa de valencia'], 'Protones y neutrones están en el <b>núcleo</b>; los electrones, alrededor.'); },
    function () { var s = pick(['Na', 'Mg', 'Al', 'C', 'N', 'O', 'S', 'Cl', 'K', 'Ca']), e = EL[s]; return mc('En <sup>' + e.A + '</sup>' + s + ', ¿qué indica el ' + e.A + '?', 'el número de masa (protones + neutrones)', ['el número de protones', 'el número de electrones', 'el número de neutrones'], 'El número de arriba es <b>A, el número de masa</b> = protones + neutrones. Los protones son Z = ' + e.Z + '.'); },
    function () { var s = pick(['Li', 'C', 'N', 'O', 'F', 'Na', 'Mg', 'S', 'Cl', 'Ca']), e = EL[s]; return mc('Un átomo <b>neutro</b> de ' + e.n + ' tiene Z = ' + e.Z + '. ¿Cuántos electrones tiene?', String(e.Z), [String(e.Z + 1), String(e.Z - 1), String(e.A)], 'Neutro = tantos electrones como protones: <b>' + e.Z + '</b>.'); },
    function () { var io = pick([['Cl', -1], ['O', -2], ['S', -2], ['F', -1], ['Na', 1], ['Ca', 2], ['Al', 3], ['Mg', 2]]), neg = io[1] < 0; return mc('El ion ' + ion(io[0], io[1]) + ' tiene ' + (neg ? 'más' : 'menos') + ' electrones que protones. ¿Qué le pasó al átomo?', neg ? 'ganó ' + (-io[1]) + ' electrón(es)' : 'perdió ' + io[1] + ' electrón(es)', [neg ? 'perdió ' + (-io[1]) + ' electrón(es)' : 'ganó ' + io[1] + ' electrón(es)', 'ganó protones', 'perdió protones'], 'Los protones nunca cambian. Carga ' + (neg ? 'negativa → <b>ganó</b> electrones.' : 'positiva → <b>perdió</b> electrones.')); }
  ])();
  var io = pick(IONS), s = io[0], c = lv === 2 ? (rnd(2) ? 0 : io[1]) : io[1], e = EL[s], p = e.Z, n = e.A - e.Z, el = p - c;
  var sp = c ? ion(s, c) : s;
  var sol = 'p = Z = <b>' + p + '</b> · n = A − Z = ' + e.A + ' − ' + p + ' = <b>' + n + '</b> · ' + (c ? 'e = p − carga = ' + p + ' − (' + nox(c) + ') = <b>' + el + '</b>' + (c > 0 ? ' (perdió ' + c + ')' : ' (ganó ' + (-c) + ')') : 'e = p = <b>' + el + '</b> (átomo neutro)');
  if (lv === 2) return { q: '<b>' + sp + '</b> con Z = ' + p + ' y A = ' + e.A + '. Ya tienes los protones: p = ' + p + '. Calcula neutrones y electrones.', parts: [{ k: 'num', ans: n, tol: 0, label: 'Neutrones' }, { k: 'num', ans: el, tol: 0, label: 'Electrones' }], sol: sol };
  return { q: 'Para <b>' + sp + '</b> (Z = ' + p + ', A = ' + e.A + '), calcula:', parts: [{ k: 'num', ans: p, tol: 0, label: 'Protones' }, { k: 'num', ans: n, tol: 0, label: 'Neutrones' }, { k: 'num', ans: el, tol: 0, label: 'Electrones' }], sol: sol };
} });

// 10 ----- Masa molar -----
var MMF = ['H2O', 'CO2', 'NaCl', 'NH3', 'CH4', 'H2SO4', 'HNO3', 'CaCO3', 'Mg(OH)2', 'NaOH', 'KCl', 'Al2O3', 'Ca(NO3)2', 'Al2(SO4)3', 'Fe2O3', 'CuSO4', 'Na2CO3', 'H3PO4',
  'C6H12O6', 'Ca(OH)2', 'K2SO4', 'FeCl3', 'MgO', 'ZnCl2', 'KNO3', 'NaNO3', 'MgCl2', 'CaCl2', 'AlCl3', 'K2CO3', 'NaHCO3', 'Na3PO4', '(NH4)2SO4', 'Mg(NO3)2',
  'Ba(OH)2', 'Fe(OH)3', 'Cu(NO3)2', 'CuO', 'ZnO', 'SO3', 'SO2', 'N2O5', 'H2S', 'NH4Cl', 'Al(OH)3', 'CaSO4', 'C2H6O', 'C12H22O11', 'BaCl2', 'Fe2(SO4)3', 'HCl', 'O2', 'Ca3(PO4)2'];
function massList(f) { var c = countAtoms(f); return Object.keys(c).map(function (e) { return e + ' ' + MASS[e]; }).join(' · '); }
// masa si alguien olvida multiplicar lo que está dentro del paréntesis
function massNoParen(f) { return molarMass(f.replace(/\)(\d+)/g, ')')); }
function countWhy(f, el) {
  var m = f.match(/\(([^)]+)\)(\d+)/), c = countAtoms(f)[el];
  if (m && countAtoms(m[1])[el]) { var inside = countAtoms(m[1])[el], outside = c - inside * +m[2]; return (outside ? outside + ' fuera del paréntesis + ' : '') + inside + ' dentro del paréntesis × ' + m[2] + ' = <b>' + c + '</b>'; }
  return 'el subíndice de ' + el + ' es <b>' + c + '</b>' + (c === 1 ? ' (cuando no hay número, es 1)' : '');
}
function mmSol(f) {
  var c = countAtoms(f), rows = Object.keys(c).map(function (e) { return e + ': ' + c[e] + ' × ' + MASS[e] + ' = ' + r1(c[e] * MASS[e]); });
  var out = rows.join('<br>') + '<br>Total = <b>' + molarMass(f) + ' g/mol</b>';
  if (/\)\d/.test(f)) out += '<br><span class="small">Si te dio ' + massNoParen(f) + ', olvidaste multiplicar lo de adentro del paréntesis por el número de afuera.</span>';
  return out;
}
T.push({ id: 'masa', name: 'Masa molar', hoja: 'Hoja 7', gen: function (lv) {
  if (lv === 1) {
    var r = rnd(5);
    if (r === 0) return mc('¿En qué unidades se da la masa molar?', 'g/mol', ['g', 'mol', 'uma/g'], 'La masa molar dice cuántos gramos pesa 1 mol de la sustancia: <b>g/mol</b>.');
    var f = pick(MMF), c = countAtoms(f), el = pick(Object.keys(c)), tot = r1(c[el] * MASS[el]);
    if (r === 1) return { q: '¿Cuántos átomos de <b>' + el + '</b> hay en <b>' + F(f) + '</b>?', parts: [{ k: 'num', ans: c[el], tol: 0, label: 'Átomos de ' + el }], sol: 'En ' + F(f) + ': ' + countWhy(f, el) + '.' };
    return { q: 'En <b>' + F(f) + '</b> hay ' + c[el] + ' átomo' + (c[el] > 1 ? 's' : '') + ' de <b>' + el + '</b>. Si cada ' + el + ' pesa ' + MASS[el] + ', ¿cuánto aportan en total a la masa molar?', parts: [{ k: 'num', ans: tot, tol: 0.05, label: 'Aporte del ' + el }],
      sol: c[el] + ' × ' + MASS[el] + ' = <b>' + tot + '</b>. Se multiplica la masa del elemento por cuántos átomos hay; así se hace con cada elemento y al final se suma todo.' };
  }
  var f2 = pick(MMF), mm = molarMass(f2);
  if (lv === 2) { var c2 = countAtoms(f2), keys = Object.keys(c2), miss = pick(keys);
    var rows = keys.map(function (e) { return e === miss ? e + ': ' + c2[e] + ' × ' + MASS[e] + ' = <b>?</b>' : e + ': ' + c2[e] + ' × ' + MASS[e] + ' = ' + r1(c2[e] * MASS[e]); });
    return { q: 'Masa molar de <b>' + F(f2) + '</b>. Completa el renglón que falta y suma todo.<div class="eq">' + rows.join('<br>') + '</div>', parts: [{ k: 'num', ans: mm, tol: 0.15, label: 'Total (g/mol)' }],
      sol: 'El renglón que faltaba: ' + miss + ': ' + c2[miss] + ' × ' + MASS[miss] + ' = <b>' + r1(c2[miss] * MASS[miss]) + '</b>.<br>' + mmSol(f2) }; }
  return { q: 'Calcula la masa molar de <b>' + F(f2) + '</b>.<div class="hint">Masas: ' + massList(f2) + '</div>', parts: [{ k: 'num', ans: mm, tol: 0.15, label: 'g/mol' }], sol: mmSol(f2) };
} });

// 11 ----- Planck -----
var h = 6.626e-34, cLight = 3.0e8;
T.push({ id: 'planck', name: 'Luz y energía (Planck)', hoja: 'Hoja 6', gen: function (lv) {
  if (lv === 1) return pick([
    function () { var a = pick([[400, 700], [450, 650], [380, 600], [420, 560]]); return mc('¿Qué luz tiene <b>más energía</b>: la de ' + a[0] + ' nm o la de ' + a[1] + ' nm?', a[0] + ' nm', [a[1] + ' nm', 'Tienen la misma'], 'Menor longitud de onda → mayor frecuencia → <b>más energía</b>: ' + a[0] + ' nm.'); },
    function () { return mc('Si la longitud de onda (λ) aumenta, la frecuencia (ν)…', 'disminuye', ['aumenta', 'no cambia'], 'c = λ · ν y c es constante: si λ sube, <b>ν baja</b>.'); },
    function () { return mc('Si la frecuencia (ν) de una luz aumenta, su energía…', 'aumenta', ['disminuye', 'no cambia'], 'E = h · ν: energía y frecuencia son <b>directamente proporcionales</b>.'); },
    function () { return mc('¿Qué luz tiene más energía?', 'la violeta', ['la roja', 'las dos igual'], 'La violeta tiene menor λ (≈ 400 nm) que la roja (≈ 700 nm) → mayor frecuencia → <b>más energía</b>.'); },
    function () { return mc('¿En qué unidades se mide la frecuencia?', 'Hz (1/s)', ['nm', 'J', 'm/s'], 'La frecuencia se mide en <b>hertz (Hz)</b> = 1/s. La energía en J y la longitud de onda en m o nm.'); },
    function () { return mc('¿Qué fórmula relaciona la energía con la frecuencia?', 'E = h · ν', ['E = c · λ', 'E = h ÷ ν', 'E = m · c'], 'Ecuación de Planck: <b>E = h · ν</b>, con h = 6.626 × 10⁻³⁴ J·s.'); },
    function () { var n = pick([400, 450, 500, 550, 600, 650, 700, 750]), m = (n / 100).toFixed(1); return mc('¿Cuántos metros son ' + n + ' nm?', m + ' × 10<sup>−7</sup> m', [m + ' × 10<sup>−9</sup> m', m + ' × 10<sup>−6</sup> m', n + ' × 10<sup>9</sup> m'], '1 nm = 10⁻⁹ m → ' + n + ' × 10⁻⁹ m = <b>' + m + ' × 10⁻⁷ m</b> (recorres el punto 2 lugares y sumas 2 al exponente).'); }
  ])();
  var lam = (38 + rnd(38)) * 10, lm = lam * 1e-9, nu = cLight / lm, E = h * nu;
  var sol = 'λ = ' + lam + ' nm = ' + sci(lm, 1) + ' m<br>ν = c ÷ λ = 3.0 × 10<sup>8</sup> ÷ ' + sci(lm, 1) + ' = <b>' + sci(nu) + ' Hz</b><br>E = h × ν = 6.626 × 10<sup>−34</sup> × ' + sci(nu) + ' = <b>' + sci(E) + ' J</b>';
  if (lv === 2) {
    if (rnd(2)) return { q: 'Luz de λ = ' + lam + ' nm. Ya calculamos ν = ' + sci(nu) + ' Hz. Calcula la energía con E = h · ν (h = 6.626 × 10<sup>−34</sup> J·s).', parts: [{ k: 'sci', ans: E, rel: 0.02, label: 'E (J)' }], sol: sol };
    return { q: 'Luz de λ = ' + lam + ' nm = ' + sci(lm, 1) + ' m. Calcula la frecuencia con ν = c ÷ λ (c = 3.0 × 10<sup>8</sup> m/s).', parts: [{ k: 'sci', ans: nu, rel: 0.02, label: 'ν (Hz)' }], sol: sol };
  }
  if (rnd(3) === 0) { var nu2 = (1 + rnd(9)) * 1e14 + (rnd(2) ? 0.5e14 : 0), E2 = h * nu2; return { q: 'Una luz tiene frecuencia ν = ' + sci(nu2, 1) + ' Hz. Calcula su energía (h = 6.626 × 10<sup>−34</sup> J·s).', parts: [{ k: 'sci', ans: E2, rel: 0.02, label: 'E (J)' }], sol: 'E = h × ν = 6.626 × 10<sup>−34</sup> × ' + sci(nu2, 1) + ' = <b>' + sci(E2) + ' J</b>' }; }
  return { q: 'Calcula la energía de una luz de λ = <b>' + lam + ' nm</b>.<div class="hint">h = 6.626 × 10<sup>−34</sup> J·s · c = 3.0 × 10<sup>8</sup> m/s</div>', parts: [{ k: 'sci', ans: E, rel: 0.02, label: 'E (J)' }], sol: sol };
} });

// 12 ----- Polaridad y Lewis -----
var METALS_EN = ['Li', 'Na', 'K', 'Mg', 'Ca', 'Al'];
var PAIRS = (function () { var ks = Object.keys(EN), out = []; ks.forEach(function (a, i) { ks.slice(i).forEach(function (b) {
  var am = METALS_EN.indexOf(a) >= 0, bm = METALS_EN.indexOf(b) >= 0;
  if (am && bm) return;                                   // metal–metal: enlace metálico, no aplica la regla
  if ((a === 'H' && bm) || (b === 'H' && am)) return;     // H con metal: hidruros, la regla de ΔEN no aplica
  var d = Math.round(Math.abs(EN[a] - EN[b]) * 10) / 10; if (Math.abs(d - 0.4) > 0.05 && Math.abs(d - 1.7) > 0.05) out.push([a, b, d]); }); }); return out; })();
function bondType(d) { return d >= 1.7 ? 'Iónico' : d > 0.4 ? 'Covalente polar' : 'Covalente no polar'; }
var VALEL = ['H', 'Li', 'Na', 'K', 'Mg', 'Ca', 'Be', 'Al', 'C', 'Si', 'N', 'P', 'O', 'S', 'F', 'Cl', 'Br', 'I', 'Ne', 'Ar'];
var VAL = { H: 1, Li: 1, Na: 1, K: 1, Mg: 2, Ca: 2, Be: 2, Al: 3, C: 4, Si: 4, N: 5, P: 5, O: 6, S: 6, F: 7, Cl: 7, Br: 7, I: 7, Ne: 8, Ar: 8 };

// ---- dibujos de Lewis (SVG) ----
var CM = '#2563eb', CN = '#ea580c';           // azul: metal (o átomo de afuera) · naranja: no metal (o átomo central)
var SIDES = ['t', 'r', 'b', 'l'], DIRS = { t: [0, -1], r: [1, 0], b: [0, 1], l: [-1, 0] }, OPP = { t: 'b', b: 't', l: 'r', r: 'l' };
function svgOpen(w, h) { return '<svg viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '" role="img" aria-label="Estructura de Lewis" style="max-width:100%;vertical-align:middle">'; }
function sym(x, y, s, size) { return '<text x="' + x + '" y="' + y + '" text-anchor="middle" dominant-baseline="central" font-size="' + (size || 22) + '" font-weight="700" font-family="system-ui,sans-serif" fill="#1a1a1a">' + s + '</text>'; }
function sup(x, y, t) { return '<text x="' + x + '" y="' + y + '" font-size="14" font-weight="700" font-family="system-ui,sans-serif" fill="#1a1a1a">' + t + '</text>'; }
function dot(x, y, c) { return '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="3.4" fill="' + c + '"/>'; }
function sideDots(x, y, s, side, cols) {
  var d = DIRS[side], off = d[0] ? (s.length > 1 ? 21 : 15) : 17, cx = x + d[0] * off, cy = y + d[1] * off, out = '';
  if (cols.length === 1) return dot(cx, cy, cols[0]);
  cols.forEach(function (c, i) { var k = i ? 4.5 : -4.5; out += d[0] ? dot(cx, cy + k, c) : dot(cx + k, cy, c); });
  return out;
}
function spread(cols) { var res = { t: [], r: [], b: [], l: [] }; cols.forEach(function (c, i) { res[SIDES[i % 4]].push(c); }); return res; }  // uno por lado y luego en pares
function atomDots(x, y, s, groups) { var out = ''; SIDES.forEach(function (sd) { if (groups[sd] && groups[sd].length) out += sideDots(x, y, s, sd, groups[sd]); }); return out; }
function rep(c, n) { var a = []; for (var i = 0; i < n; i++) a.push(c); return a; }
function chTxt(n, sign) { return (n > 1 ? n : '') + (sign > 0 ? '+' : '−'); }
function elemSVG(s, n, col) { return svgOpen(90, 76) + sym(45, 38, s) + atomDots(45, 38, s, spread(rep(col, n))) + '</svg>'; }

var MOLS = [
  { f: 'H2', c: 'H', nb: [['H', 'r']] }, { f: 'Cl2', c: 'Cl', nb: [['Cl', 'r']] }, { f: 'F2', c: 'F', nb: [['F', 'r']] },
  { f: 'HCl', c: 'Cl', nb: [['H', 'l']] }, { f: 'HF', c: 'F', nb: [['H', 'l']] }, { f: 'H2O', c: 'O', nb: [['H', 'l'], ['H', 'r']] },
  { f: 'NH3', c: 'N', nb: [['H', 'l'], ['H', 'r'], ['H', 'b']] }, { f: 'CH4', c: 'C', nb: [['H', 'l'], ['H', 'r'], ['H', 'b'], ['H', 't']] }
];
function molInfo(m) { var bonded = m.nb.map(function (n) { return n[1]; }); var free = ['t', 'b', 'l', 'r'].filter(function (s) { return bonded.indexOf(s) < 0; }); return { free: free, pairs: (VAL[m.c] - m.nb.length) / 2, nbPairs: (VAL[m.nb[0][0]] - 1) / 2 }; }
function molSVG(m, v) {
  v = v || {}; var W = 200, H = 150, cx = 100, cy = 75, info = molInfo(m), out = svgOpen(W, H);
  var homo = m.nb.every(function (n) { return n[0] === m.c; }), colC = CN, colN = homo ? CN : CM;
  if (v.ionic) {   // distractor: dibujado como si fuera iónico
    var D0 = 62; out += '<text x="' + (cx - 26) + '" y="' + cy + '" text-anchor="middle" dominant-baseline="central" font-size="40" fill="#1a1a1a">[</text><text x="' + (cx + 26) + '" y="' + cy + '" text-anchor="middle" dominant-baseline="central" font-size="40" fill="#1a1a1a">]</text>';
    out += sym(cx, cy, m.c) + atomDots(cx, cy, m.c, { t: [colC, colC], r: [colC, colC], b: [colC, colC], l: [colC, colC] }) + sup(cx + 32, cy - 14, chTxt(m.nb.length, -1));
    m.nb.forEach(function (n, i) { var d = DIRS[n[1]], x = cx + d[0] * D0 * (d[0] ? 1.15 : 1), y = cy + d[1] * D0; if (n[1] === 't' || n[1] === 'b') x += 34; out += sym(x, y, n[0]) + sup(x + 8, y - 14, '+'); });
    return out + '</svg>';
  }
  var D = m.c.length > 1 || m.nb[0][0].length > 1 ? 60 : 54;
  out += sym(cx, cy, m.c);
  var pc = Math.max(0, Math.min(info.free.length, info.pairs + (v.cpd || 0))), g = {};
  for (var i = 0; i < pc; i++) g[info.free[i]] = [colC, colC];
  out += atomDots(cx, cy, m.c, g);
  m.nb.forEach(function (n) {
    var d = DIRS[n[1]], x = cx + d[0] * D, y = cy + d[1] * D, mx = (cx + x) / 2, my = (cy + y) / 2;
    var bc = v.bond1 ? [colC] : [colC, colN];
    bc.forEach(function (c, k) { var o = bc.length === 1 ? 0 : (k ? 4.5 : -4.5); out += d[0] ? dot(mx, my + o, c) : dot(mx + o, my, c); });
    out += sym(x, y, n[0]);
    var np = v.nonb ? 0 : (VAL[n[0]] - 1) / 2, sides = SIDES.filter(function (s) { return s !== OPP[n[1]]; }), gg = {};
    if (v.nbExtra && n[0] === 'H') gg[n[1]] = [colN, colN];
    for (var j = 0; j < np; j++) gg[sides[j]] = [colN, colN];
    out += atomDots(x, y, n[0], gg);
  });
  return out + '</svg>';
}
var IONIC = [['Na', 'Cl'], ['K', 'Cl'], ['Na', 'F'], ['Li', 'F'], ['K', 'Br'], ['Mg', 'O'], ['Ca', 'O'], ['Mg', 'S'], ['Na', 'Br'], ['Ca', 'S']];
function ionSVG(M, X, v) {
  var n = VAL[M], vx = VAL[X], out = svgOpen(220, 100), y = 50;
  if (v === 'none') return out + sym(55, y, M) + atomDots(55, y, M, spread(rep(CM, n))) + sym(150, y, X) + atomDots(150, y, X, spread(rep(CN, vx))) + '</svg>';
  if (v === 'cov') {
    var g = spread(rep(CN, vx - 1)); delete g.l; var rest = rep(CN, vx - 1), gg = { t: [], r: [], b: [] }; rest.forEach(function (c, i) { gg[['t', 'r', 'b'][i % 3]].push(c); });
    out += sym(80, y, M) + sym(140, y, X) + dot(110, y - 4.5, CM) + dot(110, y + 4.5, CN) + atomDots(140, y, X, gg);
    if (n > 1) out += atomDots(80, y, M, spread(rep(CM, n - 1)));
    return out + '</svg>';
  }
  var cols = rep(CN, vx).concat(rep(CM, n)), gp = { t: cols.slice(0, 2), r: cols.slice(2, 4), b: cols.slice(4, 6), l: cols.slice(6, 8) };
  var sm = v === 'rev' ? -1 : 1;
  out += sym(45, y, M) + sup(M.length > 1 ? 62 : 56, y - 14, chTxt(n, sm));
  out += '<text x="112" y="' + y + '" text-anchor="middle" dominant-baseline="central" font-size="44" fill="#1a1a1a">[</text><text x="188" y="' + y + '" text-anchor="middle" dominant-baseline="central" font-size="44" fill="#1a1a1a">]</text>';
  out += sym(150, y, X) + atomDots(150, y, X, gp) + sup(196, y - 18, chTxt(n, -sm));
  return out + '</svg>';
}
function dotKey(a, ca, b, cb) { return '<div class="hint"><span style="color:' + ca + ';font-size:1.2em">●</span> electrones del ' + a + (b ? ' · <span style="color:' + cb + ';font-size:1.2em">●</span> electrones del ' + b : '') + '</div>'; }
function elemLewisQ(withGroup) {
  var s = pick(VALEL), e = EL[s], v = VAL[s], col = e.m ? CM : CN;
  var wrong = shuffle([v - 1, v + 1, v + 2, v - 2].filter(function (n) { return n >= 1 && n <= 8 && n !== v; })).slice(0, 3);
  var opts = shuffle([v].concat(wrong)), q = '¿Cuál es la estructura de Lewis del <b>' + e.n + '</b> (' + s + ')' + (withGroup ? ', que está en el grupo ' + e.g : '') + '?';
  return { q: q, parts: [{ k: 'mc', opts: opts.map(function (n) { return elemSVG(s, n, col); }), ans: opts.indexOf(v) }], sol: 'El ' + s + ' está en el grupo ' + e.g + ' → <b>' + v + ' electrones de valencia</b> → ' + v + ' punto' + (v > 1 ? 's' : '') + ' (uno por lado y después en pares).' };
}
function compLewisQ() {
  if (rnd(2)) {
    var p = pick(IONIC), M = p[0], X = p[1], n = VAL[M], f = M + X;
    var vs = ['ok', 'none', 'cov', 'rev'], opts = shuffle(vs);
    return { q: '¿Cuál es la estructura de Lewis del <b>' + F(f) + '</b>?' + dotKey(M + ' (metal)', CM, X + ' (no metal)', CN), parts: [{ k: 'mc', opts: opts.map(function (x) { return ionSVG(M, X, x); }), ans: opts.indexOf('ok') }],
      sol: 'Metal + no metal → <b>iónico</b>. El ' + M + ' <b>pierde</b> ' + n + ' electrón' + (n > 1 ? 'es' : '') + ' (queda ' + ion(M, n) + ') y el ' + X + ' los <b>gana</b> hasta tener 8 (queda ' + ion(X, -n) + '). Por eso el ' + X + ' tiene ' + VAL[X] + ' puntos naranjas y ' + n + ' azul' + (n > 1 ? 'es' : '') + ', entre corchetes con su carga. No se comparten: se transfieren.' };
  }
  var m = pick(MOLS), info = molInfo(m), cands = [{ bond1: 1 }, { ionic: 1 }];
  if (info.pairs > 0) cands.push({ cpd: -1 });
  if (info.free.length > info.pairs) cands.push({ cpd: 1 });
  if (info.nbPairs > 0) cands.push({ nonb: 1 });
  if (m.nb[0][0] === 'H' && m.c !== 'H') cands.push({ nbExtra: 1 });
  var picks = [{}].concat(shuffle(cands).slice(0, 3)), svgs = picks.map(function (x) { return molSVG(m, x); }), order = shuffle([0, 1, 2, 3].slice(0, svgs.length));
  var homo = m.nb[0][0] === m.c, n0 = m.nb[0][0];
  var key = homo ? dotKey(m.c, CN) : dotKey(m.c, CN, n0, CM);
  var tot = m.c === 'H' ? 2 : 8;
  return { q: '¿Cuál es la estructura de Lewis del <b>' + F(m.f) + '</b>?' + key, parts: [{ k: 'mc', opts: order.map(function (i) { return svgs[i]; }), ans: order.indexOf(0) }],
    sol: 'Dos no metales → <b>covalente</b>: comparten electrones. Cada enlace es un <b>par compartido</b> (un punto de cada átomo). El ' + m.c + ' tiene ' + VAL[m.c] + ' electrones de valencia: usa ' + m.nb.length + ' en enlace' + (m.nb.length > 1 ? 's' : '') + ' y le quedan ' + info.pairs + ' par' + (info.pairs === 1 ? '' : 'es') + ' solo' + (info.pairs === 1 ? '' : 's') + ' → ' + tot + ' electrones alrededor.' + (n0 === 'H' && !homo ? ' Cada H queda con 2.' : '') };
}

// ---- Lewis por el método N–D–C ----
// [fórmula(html-free), átomos con conteo, carga, N, D, C, enlaces, carga formal simple {el, val} o null]
var NDC = [
  ['H2O', [['H', 2], ['O', 1]], 0], ['NH3', [['H', 3], ['N', 1]], 0], ['CH4', [['H', 4], ['C', 1]], 0], ['HCl', [['H', 1], ['Cl', 1]], 0],
  ['HF', [['H', 1], ['F', 1]], 0], ['Cl2', [['Cl', 2]], 0], ['O2', [['O', 2]], 0], ['N2', [['N', 2]], 0], ['CO2', [['C', 1], ['O', 2]], 0],
  ['HCN', [['H', 1], ['C', 1], ['N', 1]], 0], ['H2CO', [['H', 2], ['C', 1], ['O', 1]], 0], ['CCl4', [['C', 1], ['Cl', 4]], 0], ['SO2', [['S', 1], ['O', 2]], 0],
  ['SO3', [['S', 1], ['O', 3]], 0], ['NH4', [['H', 4], ['N', 1]], 1], ['H3O', [['H', 3], ['O', 1]], 1], ['OH', [['O', 1], ['H', 1]], -1],
  ['ClO', [['Cl', 1], ['O', 1]], -1], ['ClO2', [['Cl', 1], ['O', 2]], -1], ['ClO3', [['Cl', 1], ['O', 3]], -1], ['ClO4', [['Cl', 1], ['O', 4]], -1],
  ['NO3', [['N', 1], ['O', 3]], -1], ['CO3', [['C', 1], ['O', 3]], -2], ['SO4', [['S', 1], ['O', 4]], -2], ['PO4', [['P', 1], ['O', 4]], -3]
];
// iones con todos los enlaces sencillos (central + O): para carga formal simple
var FCION = { ClO: 'Cl', ClO2: 'Cl', ClO3: 'Cl', ClO4: 'Cl', SO4: 'S', PO4: 'P' };
function ndc(it) {
  var N = 0, D = 0, nN = [], nD = [];
  it[1].forEach(function (a) { var need = a[0] === 'H' ? 2 : 8; N += a[1] * need; D += a[1] * VAL[a[0]]; nN.push(a[1] + ' ' + a[0] + ' × ' + need); nD.push(a[1] + ' ' + a[0] + ' × ' + VAL[a[0]]); });
  D -= it[2];
  var C = N - D;
  return { N: N, D: D, C: C, E: C / 2, nTxt: nN.join(' + '), dTxt: nD.join(' + ') + (it[2] ? (it[2] < 0 ? ' + ' + (-it[2]) : ' − ' + it[2]) + ' (por la carga)' : '') };
}
function ndcName(it) { return it[2] ? ion(it[0], it[2]) : F(it[0]); }
function fcData(it) {
  var c = FCION[it[0]], r = ndc(it), nO = it[1][1][1], bonds = nO;              // un enlace sencillo con cada O
  var loneC = r.D - 2 * bonds - nO * 6;                                           // electrones solos que le quedan al central
  return { c: c, nO: nO, lone: loneC, fc: VAL[c] - (loneC + bonds), r: r };
}
T.push({ id: 'enlace', name: 'Estructura de Lewis (N–D–C)', hoja: 'Hoja 6', gen: function (lv) {
  if (lv === 1) {
    if (rnd(3) === 0) return elemLewisQ(true);
    return pick([
      function () { return mc('En el método N–D–C, la <b>D</b> significa…', 'electrones disponibles (los de valencia)', ['electrones necesarios para el octeto', 'electrones compartidos', 'número de enlaces'], '<b>D = disponibles</b>: la suma de los electrones de valencia de todos los átomos (más o menos la carga).'); },
      function () { return mc('En el método N–D–C, la <b>N</b> significa…', 'electrones necesarios (8 por átomo, 2 por cada H)', ['electrones de valencia', 'electrones compartidos', 'número de átomos'], '<b>N = necesarios</b>: 8 por cada átomo para el octeto, excepto el H, que necesita 2.'); },
      function () { return mc('¿Cuántos electrones <b>necesita</b> el hidrógeno (H) en el método N–D–C?', '2', ['8', '1', '4'], 'El H se completa con <b>2</b> electrones (no con 8).'); },
      function () { return mc('Si la especie es un ion <b>negativo</b> (por ejemplo, con carga −1), a D le…', 'sumas 1 electrón', ['restas 1 electrón', 'no le haces nada', 'sumas 8 electrones'], 'Carga negativa = electrones de más → <b>se suman</b> a D. Si la carga es positiva, se restan.'); },
      function () { return mc('Si la especie es un ion <b>positivo</b> (por ejemplo, NH<sub>4</sub><sup>+</sup>), a D le…', 'restas 1 electrón', ['sumas 1 electrón', 'no le haces nada', 'restas 8 electrones'], 'Carga positiva = le faltan electrones → <b>se restan</b> a D.'); },
      function () { return mc('Una vez que tienes C (compartidos), el número de enlaces es…', 'C ÷ 2', ['C × 2', 'N − D', 'D ÷ 2'], 'Cada enlace es un <b>par</b> de electrones compartidos: enlaces = <b>C ÷ 2</b>.'); }
    ])();
  }
  var it = pick(NDC), r = ndc(it), nm = ndcName(it);
  var sol = '<b>N</b> = ' + r.nTxt + ' = <b>' + r.N + '</b><br><b>D</b> = ' + r.dTxt + ' = <b>' + r.D + '</b><br><b>C</b> = N − D = ' + r.N + ' − ' + r.D + ' = <b>' + r.C + '</b> → enlaces = ' + r.C + ' ÷ 2 = <b>' + r.E + '</b>';
  if (lv === 2) {
    var k = rnd(3);
    if (k === 0) return elemLewisQ(false);
    if (k === 1) return { q: '<b>' + nm + '</b>: ya tienes N = ' + r.nTxt + ' = ' + r.N + '. Calcula D' + (it[2] ? ' (no olvides la carga)' : '') + '.', parts: [{ k: 'num', ans: r.D, tol: 0, label: 'D (disponibles)' }], sol: sol };
    return { q: '<b>' + nm + '</b>: N = ' + r.N + ' y D = ' + r.D + '. Completa C y el número de enlaces.', parts: [{ k: 'num', ans: r.C, tol: 0, label: 'C = N − D' }, { k: 'num', ans: r.E, tol: 0, label: 'Enlaces = C ÷ 2' }], sol: sol };
  }
  var z = rnd(10);
  if (z < 2) return compLewisQ();
  if (z < 4) {
    var fk = pick(Object.keys(FCION)), fi = NDC.filter(function (x) { return x[0] === fk; })[0], d = fcData(fi);
    return { q: 'En el <b>' + ndcName(fi) + '</b> el ' + d.c + ' está en el centro, unido con un enlace sencillo a cada O. ¿Cuál es la <b>carga formal del ' + d.c + '</b>?<div class="hint">Carga formal = electrones de valencia − (electrones solos + enlaces)</div>', parts: [{ k: 'charge', ans: d.fc, label: 'Carga formal del ' + d.c }],
      sol: 'N = ' + d.r.N + ', D = ' + d.r.D + ' → ' + d.r.E + ' enlaces (uno con cada O). Cada O se queda con 6 electrones solos y 1 enlace → carga formal 6 − (6 + 1) = <b>−1</b>.<br>Al ' + d.c + ' le quedan ' + d.r.D + ' − ' + (2 * d.nO) + ' − ' + (6 * d.nO) + ' = ' + d.lone + ' electrones solos → ' + VAL[d.c] + ' − (' + d.lone + ' + ' + d.nO + ') = <b>' + nox(d.fc) + '</b>.<br>Comprueba: ' + nox(d.fc) + ' + ' + d.nO + '(−1) = ' + nox(d.fc - d.nO) + ', la carga del ion.' };
  }
  return { q: 'Para <b>' + nm + '</b> calcula N, D, C y el número de enlaces.', parts: [{ k: 'num', ans: r.N, tol: 0, label: 'N (necesarios)' }, { k: 'num', ans: r.D, tol: 0, label: 'D (disponibles)' }, { k: 'num', ans: r.C, tol: 0, label: 'C (compartidos)' }, { k: 'num', ans: r.E, tol: 0, label: 'Enlaces' }], sol: sol };
} });

// ---- Polaridad: el que está más cerca del flúor gana los electrones ----
// pares [a, b, ganador]; se evitan empates de distancia al F (N–Cl, O–Cl, C–S, C–I, P–H)
var POLP = [['H', 'F', 'F'], ['H', 'O', 'O'], ['H', 'N', 'N'], ['H', 'Cl', 'Cl'], ['H', 'Br', 'Br'], ['H', 'S', 'S'], ['C', 'F', 'F'], ['C', 'O', 'O'], ['C', 'N', 'N'],
  ['C', 'Cl', 'Cl'], ['C', 'Br', 'Br'], ['C', 'H', 'C'], ['N', 'O', 'O'], ['N', 'F', 'F'], ['O', 'F', 'F'], ['S', 'O', 'O'], ['P', 'Cl', 'Cl'], ['P', 'O', 'O'],
  ['Cl', 'F', 'F'], ['Br', 'Cl', 'Cl'], ['S', 'F', 'F'], ['S', 'Cl', 'Cl'], ['I', 'Cl', 'Cl'], ['I', 'F', 'F'], ['Br', 'F', 'F'], ['Na', 'Cl', 'Cl'], ['K', 'F', 'F'], ['Mg', 'O', 'O']];
var ELN = { F: 'flúor', O: 'oxígeno', N: 'nitrógeno', Cl: 'cloro', Br: 'bromo', I: 'yodo', S: 'azufre', C: 'carbono', H: 'hidrógeno', P: 'fósforo', Na: 'sodio', K: 'potasio', Mg: 'magnesio' };
function polSol(a, b, w) { var l = w === a ? b : a; return 'El <b>' + w + '</b> está más cerca del flúor que el ' + l + ': es más fuerte y <b>gana</b> los electrones del enlace → ' + w + ' (−) y ' + l + ' (+). La flecha apunta hacia el ' + w + '.'; }
// moléculas para dibujar: central y sustituyentes en t, r, b, l
var POLMOL = [
  { c: 'C', s: { t: 'H', r: 'Cl', b: 'H', l: 'H' } }, { c: 'C', s: { t: 'F', r: 'Cl', b: 'F', l: 'H' } }, { c: 'C', s: { t: 'H', r: 'F', b: 'H', l: 'Br' } },
  { c: 'C', s: { t: 'Cl', r: 'Cl', b: 'H', l: 'H' } }, { c: 'C', s: { t: 'F', r: 'H', b: 'H', l: 'H' } }, { c: 'C', s: { t: 'Br', r: 'F', b: 'Br', l: 'H' } },
  { c: 'N', s: { r: 'H', b: 'H', l: 'H' } }, { c: 'O', s: { r: 'H', l: 'H' } }, { c: 'C', s: { t: 'Cl', r: 'F', b: 'Cl', l: 'F' } }, { c: 'C', s: { t: 'H', r: 'O', l: 'H' }, dbl: 'r' }
];
var WIN = {}; POLP.forEach(function (p) { WIN[p[0] + p[1]] = p[2]; WIN[p[1] + p[0]] = p[2]; });
function polMolSVG(m) {
  var W = 200, H = 160, cx = 100, cy = 80, D = 52, out = svgOpen(W, H);
  Object.keys(m.s).forEach(function (sd) { var d = DIRS[sd], x = cx + d[0] * D, y = cy + d[1] * D, x1 = cx + d[0] * 14, y1 = cy + d[1] * 14, x2 = x - d[0] * 14, y2 = y - d[1] * 14;
    if (m.dbl === sd) { var px = d[1] * 3.5, py = d[0] * 3.5; out += '<line x1="' + (x1 + px) + '" y1="' + (y1 + py) + '" x2="' + (x2 + px) + '" y2="' + (y2 + py) + '" stroke="#1a1a1a" stroke-width="2"/><line x1="' + (x1 - px) + '" y1="' + (y1 - py) + '" x2="' + (x2 - px) + '" y2="' + (y2 - py) + '" stroke="#1a1a1a" stroke-width="2"/>'; }
    else out += '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="#1a1a1a" stroke-width="2"/>';
    out += sym(x, y, m.s[sd]); });
  return out + sym(cx, cy, m.c) + '</svg>';
}
T.push({ id: 'polaridad', name: 'Polaridad (el más cercano al flúor)', hoja: 'Hoja 6', gen: function (lv) {
  var p = pick(POLP), a = p[0], b = p[1], w = p[2], l = w === a ? b : a;
  if (lv === 1) return pick([
    function () { return mc('¿Cuál es más fuerte (más electronegativo): <b>' + a + '</b> o <b>' + b + '</b>?', w, [l], polSol(a, b, w)); },
    function () { return mc('¿Cuál es el elemento <b>más electronegativo</b> (el más fuerte) de la tabla periódica?', 'flúor (F)', ['oxígeno (O)', 'cloro (Cl)', 'hidrógeno (H)'], 'El <b>flúor</b>, arriba a la derecha. Entre dos átomos, gana el que esté más cerca de él.'); },
    function () { return mc('En un enlace, el átomo que <b>gana</b> los electrones queda con carga…', 'negativa (−)', ['positiva (+)', 'cero'], 'Gana electrones (negativos) → queda <b>(−)</b>. El que pierde queda (+).'); },
    function () { return mc('La flecha de polaridad de un enlace apunta hacia…', 'el átomo que gana los electrones', ['el átomo que pierde los electrones', 'el átomo más grande', 'el centro de la molécula'], 'La flecha va <b>hacia el más fuerte</b>, el que se queda con los electrones y queda (−).'); },
    function () { return mc('Para saber cuál átomo gana los electrones de un enlace, te fijas en…', 'cuál está más cerca del flúor en la tabla', ['cuál tiene más protones', 'cuál está más abajo en la tabla', 'cuál tiene el símbolo más largo'], 'Regla de clase: <b>el que esté más cerca del flúor</b> es el más fuerte y gana.'); }
  ])();
  if (lv === 2) {
    var o1 = a + ' (+) · ' + b + ' (−)', o2 = a + ' (−) · ' + b + ' (+)';
    return { q: 'En el enlace <b>' + a + '–' + b + '</b>, el <b>' + w + '</b> está más cerca del flúor. ¿Cómo quedan las cargas?', parts: [{ k: 'mc', opts: [o1, o2], ans: w === b ? 0 : 1 }], sol: polSol(a, b, w) };
  }
  var m = pick(POLMOL), subs = Object.keys(m.s).map(function (sd) { return m.s[sd]; }), uniq = subs.filter(function (x, i) { return subs.indexOf(x) === i; });
  var x = pick(uniq), wx = WIN[m.c + x], atoms = [m.c].concat(uniq);
  var strongest = atoms.slice().sort(function (p1, p2) { return EN[p2] - EN[p1]; })[0];
  var parts = [{ k: 'mc', label: 'En el enlace ' + m.c + '–' + x + ', la flecha apunta hacia…', opts: ['el ' + m.c, 'el ' + x], ans: wx === m.c ? 0 : 1 },
    { k: 'mc', label: '¿Qué átomo de la molécula es el más fuerte (el más negativo)?', opts: atoms, ans: atoms.indexOf(strongest) }];
  var sol = 'Enlace ' + m.c + '–' + x + ': ' + polSol(m.c, x, wx) + '<br>De ' + atoms.join(', ') + ', el más cercano al flúor es el <b>' + strongest + '</b>.';
  return { q: 'Observa la molécula:<div class="center">' + polMolSVG(m) + '</div>', parts: parts, sol: sol };
} });

// ---- Moles y partículas ----
var NA = 6.022e23, NAtxt = '6.022 × 10<sup>23</sup>';
var MOLF = ['H2O', 'CO2', 'NH3', 'CH4', 'O2', 'N2', 'H2SO4', 'C6H12O6', 'HCl', 'HNO3', 'SO2'];  // solo sustancias moleculares (se habla de moléculas)
var MOLE = [['Fe', 56, 'hierro'], ['Cu', 63.5, 'cobre'], ['Na', 23, 'sodio'], ['C', 12, 'carbono'], ['Al', 27, 'aluminio'], ['Ca', 40, 'calcio'], ['Mg', 24, 'magnesio']];
function grams(mm, k) { return Math.round(mm * k * 100) / 100; }
T.push({ id: 'mol', name: 'Moles y partículas', hoja: 'Hoja 7', gen: function (lv) {
  if (lv === 1) return pick([
    function () { return mc('¿Cuántas partículas hay en <b>1 mol</b> de cualquier sustancia?', NAtxt, ['6.022 × 10<sup>−23</sup>', '1 × 10<sup>23</sup>', '602.2'], 'Número de Avogadro: 1 mol = <b>' + NAtxt + '</b> partículas (átomos, moléculas o iones).'); },
    function () { var f = pick(MOLF); return mc('¿Cuántas moléculas hay en 1 mol de <b>' + F(f) + '</b>?', NAtxt, ['1', countAtoms(f)[Object.keys(countAtoms(f))[0]] + ' × 10<sup>23</sup>', '6.022 × 10<sup>−23</sup>'], 'Un mol de cualquier sustancia tiene <b>' + NAtxt + '</b> partículas; aquí, moléculas de ' + F(f) + '.'); },
    function () { return mc('Para pasar de <b>gramos a moles</b>…', 'divides entre la masa molar', ['multiplicas por la masa molar', 'multiplicas por 6.022 × 10²³', 'divides entre 6.022 × 10²³'], 'n = gramos ÷ masa molar. Ejemplo: 36 g de H<sub>2</sub>O ÷ 18 g/mol = 2 mol.'); },
    function () { return mc('Para pasar de <b>moles a partículas</b>…', 'multiplicas por 6.022 × 10²³', ['divides entre 6.022 × 10²³', 'multiplicas por la masa molar', 'divides entre la masa molar'], 'Partículas = moles × <b>' + NAtxt + '</b>.'); },
    function () { var f = pick(MOLF), c = countAtoms(f), el = pick(Object.keys(c)); return mc('¿Cuántos átomos de <b>' + el + '</b> hay en <b>una molécula</b> de ' + F(f) + '?', String(c[el]), shuffle(['1', '2', '3', '4', '6', '12'].filter(function (x) { return +x !== c[el]; })), 'Lo dice el subíndice: en ' + F(f) + ' hay <b>' + c[el] + '</b> ' + el + '. Para pasar de moléculas a átomos multiplicas por ese número.'); }
  ])();
  var k = pick([0.5, 1, 2, 3, 4, 5]);
  if (lv === 2) {
    var z = rnd(3), f = pick(MOLF), mm = molarMass(f);
    if (z === 0) { var g = grams(mm, k); return { q: 'Tienes <b>' + g + ' g</b> de ' + F(f) + ' (masa molar = ' + mm + ' g/mol). ¿Cuántos moles son?<div class="eq">n = ' + g + ' ÷ ' + mm + ' = ?</div>', parts: [{ k: 'num', ans: k, tol: 0.01, label: 'mol' }], sol: 'n = gramos ÷ masa molar = ' + g + ' ÷ ' + mm + ' = <b>' + k + ' mol</b>' }; }
    if (z === 1) return { q: 'Tienes <b>' + k + ' mol</b> de ' + F(f) + '. ¿Cuántas moléculas son?<div class="eq">moléculas = ' + k + ' × ' + NAtxt + ' = ?</div>', parts: [{ k: 'sci', ans: k * NA, rel: 0.02, label: 'Moléculas' }], sol: 'moléculas = moles × Avogadro = ' + k + ' × ' + NAtxt + ' = <b>' + sci(k * NA) + '</b>' };
    var c = countAtoms(f), el = pick(Object.keys(c)), nm = pick([1, 2, 3, 5]) * 1e23;
    return { q: 'Hay <b>' + sci(nm, 1) + '</b> moléculas de ' + F(f) + '. ¿Cuántos átomos de <b>' + el + '</b> hay? (cada molécula tiene ' + c[el] + ')', parts: [{ k: 'sci', ans: nm * c[el], rel: 0.02, label: 'Átomos de ' + el }], sol: 'átomos = moléculas × ' + c[el] + ' = ' + sci(nm, 1) + ' × ' + c[el] + ' = <b>' + sci(nm * c[el]) + '</b>' };
  }
  var y = rnd(3);
  if (y === 0) { var e = pick(MOLE), g2 = grams(e[1], k), at = k * NA;
    return { q: '¿Cuántos átomos hay en <b>' + g2 + ' g de ' + e[2] + '</b> (' + e[0] + ', masa atómica ' + e[1] + ')?', parts: [{ k: 'sci', ans: at, rel: 0.02, label: 'Átomos' }], sol: 'n = ' + g2 + ' ÷ ' + e[1] + ' = <b>' + k + ' mol</b><br>átomos = ' + k + ' × ' + NAtxt + ' = <b>' + sci(at) + '</b>' }; }
  var f3 = pick(MOLF), mm3 = molarMass(f3), g3 = grams(mm3, k), mol3 = k * NA, c3 = countAtoms(f3);
  var base = 'n = ' + g3 + ' ÷ ' + mm3 + ' = <b>' + k + ' mol</b><br>moléculas = ' + k + ' × ' + NAtxt + ' = <b>' + sci(mol3) + '</b>';
  var hint = '<div class="hint">Masas: ' + massList(f3) + '</div>';
  if (y === 1) return { q: '¿Cuántas <b>moléculas</b> hay en <b>' + g3 + ' g de ' + F(f3) + '</b>?' + hint, parts: [{ k: 'sci', ans: mol3, rel: 0.02, label: 'Moléculas' }], sol: 'Masa molar = ' + mm3 + ' g/mol<br>' + base };
  var el3 = pick(Object.keys(c3).filter(function (x) { return c3[x] > 1; }).concat(Object.keys(c3))), at3 = mol3 * c3[el3];
  return { q: '¿Cuántos <b>átomos de ' + el3 + '</b> hay en <b>' + g3 + ' g de ' + F(f3) + '</b>?' + hint, parts: [{ k: 'sci', ans: at3, rel: 0.02, label: 'Átomos de ' + el3 }], sol: 'Masa molar = ' + mm3 + ' g/mol<br>' + base + '<br>átomos de ' + el3 + ' = moléculas × ' + c3[el3] + ' = <b>' + sci(at3) + '</b>' };
} });

// 13 ----- Teoría -----
var TH = {
  1: [
    ['La materia es todo lo que…', 'tiene masa y ocupa un lugar en el espacio', ['se puede ver a simple vista', 'está formado por moléculas de agua', 'tiene color y olor'], 'Todo lo que tiene masa y ocupa espacio es materia, aunque no se vea: el aire también es materia.'],
    ['La partícula más pequeña de un elemento que conserva sus propiedades es el…', 'átomo', ['protón', 'electrón', 'compuesto'], 'El <b>átomo</b> es la unidad básica de un elemento. Protones y electrones son partes del átomo y por sí solos no tienen las propiedades del elemento.'],
    ['Una molécula está formada por…', 'dos o más átomos unidos químicamente', ['un solo protón', 'una mezcla de sustancias', 'solo electrones'], 'Una molécula son átomos unidos químicamente: O<sub>2</sub> (dos O) o H<sub>2</sub>O (dos H y un O).'],
    ['Un elemento está formado por…', 'un solo tipo de átomo', ['dos o más tipos de átomos', 'una mezcla de compuestos', 'moléculas de agua'], 'Un elemento tiene <b>un solo tipo de átomo</b>: Fe, Cu, O<sub>2</sub>. Por eso cada uno tiene su casilla en la tabla periódica.'],
    ['Un compuesto está formado por…', 'dos o más elementos unidos químicamente en proporción fija', ['un solo tipo de átomo', 'sustancias mezcladas que se separan al filtrar', 'solo gases'], 'En un compuesto los elementos están unidos químicamente y siempre en la misma proporción: el agua siempre es H<sub>2</sub>O. Solo se separan con métodos químicos.'],
    ['En los sólidos, las partículas…', 'están muy juntas y solo vibran en su lugar', ['se mueven libremente y muy separadas', 'resbalan unas sobre otras', 'no tienen ninguna fuerza de atracción'], 'En un sólido las partículas están muy juntas y fijas; solo vibran. Por eso tiene forma y volumen propios.'],
    ['Los gases tienen…', 'forma y volumen variables (los del recipiente)', ['forma y volumen fijos', 'volumen fijo y forma variable', 'forma fija y volumen variable'], 'Las partículas de un gas están muy separadas y se mueven libremente: toman la forma y el volumen de su recipiente.'],
    ['Los líquidos tienen…', 'volumen fijo y forma variable', ['forma y volumen fijos', 'forma y volumen variables', 'forma fija y volumen variable'], 'Las partículas de un líquido están juntas pero se deslizan: el volumen no cambia, pero toma la forma del recipiente.'],
    ['Las filas horizontales de la tabla periódica se llaman…', 'periodos', ['grupos', 'familias', 'bloques'], 'Filas (→) = <b>periodos</b>, hay 7. Columnas (↓) = grupos o familias, hay 18.'],
    ['Las columnas verticales de la tabla periódica se llaman…', 'grupos o familias', ['periodos', 'niveles', 'orbitales'], 'Columnas (↓) = <b>grupos o familias</b>, hay 18. Los del mismo grupo se parecen químicamente.'],
    ['El paso de sólido a líquido se llama…', 'fusión', ['solidificación', 'evaporación', 'condensación'], 'Sólido → líquido = <b>fusión</b> (el hielo se derrite). Al revés, líquido → sólido, es solidificación.'],
    ['El paso de gas a líquido se llama…', 'condensación', ['evaporación', 'fusión', 'sublimación'], 'Gas → líquido = <b>condensación</b> (las gotitas en un vaso frío). Al revés, líquido → gas, es evaporación.'],
    ['El paso directo de sólido a gas se llama…', 'sublimación', ['fusión', 'condensación', 'evaporación'], 'Sólido → gas sin pasar por líquido = <b>sublimación</b>, como el hielo seco.']
  ],
  2: [
    ['Según la teoría cinético-molecular, las partículas de un gas están en movimiento constante y desordenado.', true, 'Las partículas de un gas nunca se quedan quietas: se mueven en todas direcciones y chocan entre sí.'],
    ['Al aumentar la temperatura, las partículas se mueven más lento.', false, 'Es al revés: más temperatura = más energía = las partículas se mueven <b>más rápido</b>.'],
    ['Los gases se comprimen fácilmente porque hay mucho espacio entre sus partículas.', true, 'Entre las partículas de un gas hay mucho espacio vacío; por eso se pueden apretar, como en un tanque de gas.'],
    ['En un sólido cristalino las partículas forman un patrón ordenado que se repite.', true, 'Cristalino = partículas ordenadas en un patrón que se repite, como en la sal o el hielo.'],
    ['El vidrio es un sólido cristalino.', false, 'El vidrio es un sólido <b>amorfo</b>: sus partículas no siguen un orden que se repita.'],
    ['Un compuesto se puede separar en sus elementos filtrándolo.', false, 'Filtrar es un método físico y sirve para mezclas. Un compuesto solo se separa con <b>métodos químicos</b>.'],
    ['El agua (H₂O) es un compuesto.', true, 'El agua tiene dos elementos (H y O) unidos químicamente en proporción fija: es un compuesto.'],
    ['El O₂ es un compuesto.', false, 'El O<sub>2</sub> tiene un solo tipo de átomo (oxígeno): es una molécula de un <b>elemento</b>, no un compuesto.'],
    ['Los elementos de un mismo grupo tienen propiedades químicas parecidas.', true, 'Los del mismo grupo tienen los mismos electrones de valencia; por eso reaccionan parecido, como el Na y el K.'],
    ['La presión de un gas se debe a los choques de sus partículas contra las paredes del recipiente.', true, 'Cada choque empuja un poco la pared; la suma de todos esos choques es la presión.'],
    ['En los líquidos las fuerzas de atracción entre partículas son más fuertes que en los sólidos.', false, 'Es al revés: en los sólidos las fuerzas son más fuertes; por eso sus partículas no se mueven de su lugar.'],
    ['Los elementos de un mismo periodo tienen el mismo número de capas (niveles) de electrones.', true, 'El número del periodo dice cuántas capas de electrones tiene el átomo: los del periodo 3 tienen 3.'],
    ['Los gases tienen volumen fijo.', false, 'Los gases ocupan todo el recipiente: su volumen <b>cambia</b> según el recipiente.'],
    ['Un elemento está formado por dos o más tipos de átomos.', false, 'Eso describe un compuesto. Un <b>elemento</b> tiene un solo tipo de átomo.'],
    ['En la tabla periódica, las filas horizontales se llaman grupos.', false, 'Las filas son <b>periodos</b>; las columnas son los grupos.'],
    ['La evaporación es el paso de gas a líquido.', false, 'Gas → líquido es <b>condensación</b>. La evaporación es líquido → gas.'],
    ['En un sólido las partículas se mueven libremente por todo el recipiente.', false, 'En un sólido las partículas solo <b>vibran</b> en su lugar; las que se mueven libremente son las de un gas.'],
    ['Al calentar un sólido, sus partículas vibran más rápido.', true, 'Más temperatura = más energía: las partículas <b>vibran más rápido</b>; si se calienta lo suficiente, se funde.']
  ],
  3: [
    ['Un globo se infla más cuando lo dejas al sol. Según la teoría cinético-molecular, es porque…', 'las partículas del gas se mueven más rápido y chocan con más fuerza', ['el gas gana más partículas', 'las partículas se hacen más grandes', 'el gas se vuelve líquido'], 'Al calentarse, las partículas ganan energía, se mueven más rápido y empujan con más fuerza las paredes del globo. El número de partículas no cambia.'],
    ['El azufre (S, Z = 16) está en el periodo… y grupo…', 'periodo 3, grupo 16', ['periodo 16, grupo 3', 'periodo 2, grupo 16', 'periodo 3, grupo 6'], 'Búscalo en la tabla: el S está en la tercera fila (<b>periodo 3</b>) y en la columna 16 (<b>grupo 16</b>). El periodo es la fila y el grupo la columna.'],
    ['El calcio (Ca, Z = 20) está en el periodo…', '4', ['2', '3', '20'], 'El Ca está en la cuarta fila de la tabla: <b>periodo 4</b>. El 20 es su número atómico, no su periodo.'],
    ['¿Cuál es un ejemplo de sólido cristalino?', 'la sal de mesa (NaCl)', ['el vidrio', 'el aire', 'el agua líquida'], 'La sal forma cristales con partículas ordenadas. El vidrio es amorfo, y el aire y el agua líquida ni siquiera son sólidos.'],
    ['Los gases ocupan todo el recipiente porque…', 'sus partículas se mueven libremente y casi no se atraen', ['sus partículas son muy grandes', 'sus partículas están muy juntas', 'no tienen masa'], 'Como casi no se atraen, las partículas del gas se dispersan hasta llenar todo el espacio disponible.'],
    ['¿Cuál de estas es una molécula de un elemento (no un compuesto)?', 'O₂', ['H₂O', 'NaCl', 'CO₂'], 'O<sub>2</sub> tiene un solo tipo de átomo. H<sub>2</sub>O, NaCl y CO<sub>2</sub> tienen dos elementos distintos: son compuestos.'],
    ['¿En qué estado tienen más energía cinética las partículas de una sustancia?', 'gaseoso', ['sólido', 'líquido', 'es igual en los tres'], 'En el gas las partículas se mueven más rápido: tienen más energía cinética que en el líquido o el sólido.'],
    ['El hielo seco (CO₂ sólido) se convierte directamente en gas. Ese cambio es una…', 'sublimación', ['fusión', 'evaporación', 'condensación'], 'Pasar de sólido a gas directamente, sin volverse líquido, es <b>sublimación</b>.'],
    ['Al enfriar un gas, sus partículas…', 'se mueven más lento y se acercan', ['se mueven más rápido', 'se separan más', 'desaparecen'], 'Menos temperatura = menos energía: las partículas se mueven más lento y se acercan. Si sigues enfriando, el gas se condensa.'],
    ['El sodio (Na) y el potasio (K) reaccionan de forma parecida porque…', 'están en el mismo grupo', ['están en el mismo periodo', 'tienen la misma masa', 'son gases nobles'], 'Los dos están en el grupo 1: tienen 1 electrón de valencia y por eso reaccionan parecido.']
  ]
};
T.push({ id: 'teoria', name: 'Teoría: materia, estados y tabla', hoja: '', gen: function (lv) {
  var it = pick(TH[lv]);
  if (lv === 2) return tf(it[0], it[1], '<b>' + (it[1] ? 'Verdadero.' : 'Falso.') + '</b> ' + it[2]);
  return mc(it[0], it[1], it[2], it[3]);
} });

var ORDER = ['cargas', 'nox', 'clasif', 'nommetal', 'acidos', 'formula', 'tanteo', 'redox', 'particulas', 'masa', 'mol', 'planck', 'enlace', 'polaridad', 'teoria'];
var BY = {}; T.forEach(function (t) { BY[t.id] = t; });
function generate(topic, lv) { var q = BY[topic].gen(lv); q.t = topic; q.lv = lv; return q; }

// ---------- corrección ----------
function checkPart(p, v) {
  switch (p.k) {
    case 'mc': return { ok: Number(v) === p.ans, show: p.opts[p.ans] };
    case 'text': {
      var n = normText(v); var ok = p.ans.some(function (a) { return normText(a) === n; });
      return { ok: ok && n !== '', show: p.ans[0] };
    }
    case 'formula': {
      var a = normFormula(v), b = normFormula(p.ans);
      if (a === b) return { ok: true, show: F(p.ans) };
      return { ok: false, show: F(p.ans), hint: a.toLowerCase() === b.toLowerCase() && a !== '' ? 'Cuida las mayúsculas: cada símbolo empieza con mayúscula (Co es cobalto; CO es monóxido de carbono).' : '' };
    }
    case 'num': { var x = parseNum(v); return { ok: !isNaN(x) && Math.abs(x - p.ans) <= (p.tol || 0) + 1e-9, show: String(p.ans) }; }
    case 'charge': { var c = parseCharge(v); return { ok: c === p.ans, show: nox(p.ans), hint: !isNaN(c) && c === -p.ans ? 'Revisa el signo.' : '' }; }
    case 'sci': {
      var m = parseNum(v && v.m), e = parseNum(v && v.e); if (isNaN(m) || isNaN(e)) return { ok: false, show: sci(p.ans) };
      var val = m * Math.pow(10, e); return { ok: Math.abs(val - p.ans) / Math.abs(p.ans) <= (p.rel || 0.02), show: sci(p.ans) };
    }
    case 'coef': {
      var arr = (v || []).map(function (x, i) { return p.given[i] !== null ? p.given[i] : parseNum(x); });
      if (arr.some(function (x) { return isNaN(x) || x <= 0 || Math.round(x) !== x; })) return { ok: false, show: eqHtml(p.eq, p.ans) };
      var k = arr[0] / p.ans[0], ok2 = arr.every(function (x, i) { return Math.abs(x - p.ans[i] * k) < 1e-9; });
      return { ok: ok2, show: eqHtml(p.eq, p.ans), hint: ok2 && k !== 1 ? 'Está balanceada, pero se puede simplificar.' : '' };
    }
  }
  return { ok: false, show: '' };
}

var api = { TOPICS: T, ORDER: ORDER, BY: BY, generate: generate, checkPart: checkPart, F: F, ion: ion, nox: nox, sci: sci, eqHtml: eqHtml,
  _test: { NDC: NDC, ndc: ndc, fcData: fcData, FCION: FCION, POLP: POLP, POLMOL: POLMOL, WIN: WIN, build: build, countAtoms: countAtoms, molarMass: molarMass, normText: normText, normFormula: normFormula, parseCharge: parseCharge, NOX: NOX, noxEq: noxEq, EQS: EQS, RX: RX, PAIRS: PAIRS, CAT: CAT, AN: AN } };
if (typeof module !== 'undefined') module.exports = api; else root.QC = api;
})(this);
