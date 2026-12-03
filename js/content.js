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
    var r = rnd(3);
    if (r === 0) return mc('¿El <b>' + e.n + '</b> (' + s + ') es metal o no metal?', e.m ? 'Metal' : 'No metal', [e.m ? 'No metal' : 'Metal'], 'Fíjate en el color de su casilla en la hoja 1. ' + (e.m ? 'Los metales están a la izquierda de la escalera.' : 'Los no metales están a la derecha de la escalera.'));
    if (r === 1) { var g = pick([1, 2, 13, 15, 16, 17]), cc = { 1: 1, 2: 2, 13: 3, 15: -3, 16: -2, 17: -1 }[g];
      return mc('Los elementos del <b>grupo ' + g + '</b> forman iones con carga…', nox(cc), shuffle(['+1', '+2', '+3', MINUS + '1', MINUS + '2', MINUS + '3']), 'Grupo ' + g + ' → carga <b>' + nox(cc) + '</b>. Es el número amarillo arriba del grupo en tu tabla.'); }
    return mc('Un metal, al formar un ion…', 'pierde electrones y queda con carga positiva', ['gana electrones y queda con carga positiva', 'gana electrones y queda con carga negativa', 'no cambia su carga'], 'Los metales <b>pierden</b> electrones → quedan positivos (cationes). Los no metales <b>ganan</b> electrones → quedan negativos (aniones).');
  }
  if (lv === 2) return { q: 'El <b>' + e.n + '</b> (' + s + ') está en el <b>grupo ' + e.g + '</b>. Escribe la carga de su ion (con signo, por ejemplo +2 o −1).', parts: [{ k: 'charge', ans: c, label: 'Carga' }], sol: why };
  if (rnd(2)) return { q: '¿Qué carga tiene el ion que forma el <b>' + e.n + '</b> (' + s + ')? Usa tu tabla.', parts: [{ k: 'charge', ans: c, label: 'Carga' }], sol: why };
  var M = pick(['Na', 'K', 'Mg', 'Ca', 'Ba', 'Al']), A = pick(['F', 'Cl', 'Br', 'I', 'S', 'N', 'P']), b = build(M, CAT[M].c[0], A);
  return { q: 'Escribe la fórmula del compuesto que forman el <b>' + EL[M].n + '</b> y el <b>' + EL[A].n + '</b>.', parts: [{ k: 'formula', ans: b.f, label: 'Fórmula' }],
    sol: M + ' → ' + ion(M, b.ch) + ' · ' + A + ' → ' + ion(A, AN[A].c) + '. Cruzas las cargas: <b>' + F(b.f) + '</b>.' };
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
  ['KMnO4', 'Mn', [['K', 1, 1], ['O', 4, -2]], 1, 7], ['K2Cr2O7', 'Cr', [['K', 2, 1], ['O', 7, -2]], 2, 6], ['NH3', 'N', [['H', 3, 1]], 1, -3],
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
T.push({ id: 'clasif', name: '¿Qué compuesto es?', hoja: 'Hoja 3', gen: function (lv) {
  var c = randAny(), name = TYPE[c.type], all = Object.keys(TYPE).map(function (k) { return TYPE[k]; });
  var sol = F(c.f) + ': ' + TYPE_WHY[c.type] + '.';
  if (lv === 1) return mc('¿Con qué empieza la fórmula <b>' + F(c.f) + '</b>?', FIRST[c.type], ['Un metal', 'Hidrógeno (H)', 'Un no metal'], 'Lee la fórmula de izquierda a derecha. ' + sol);
  if (lv === 2) { var hint = { bin: 'Empieza con un metal y le sigue un no metal (sin oxígeno).', ox: 'Empieza con un metal y le sigue solo oxígeno.', hidrox: 'Empieza con un metal y termina en OH.', hidruro: 'Empieza con un metal y le sigue H.', oxisal: 'Empieza con un metal y le sigue un ion que tiene oxígeno.', hidracido: 'Empieza con H y le sigue un no metal sin oxígeno.', oxiacido: 'Empieza con H y además lleva oxígeno.', anh: 'Es un no metal unido solo a oxígeno.', mol: 'Son dos no metales y ninguno es oxígeno.' }[c.type];
    return mcN('<b>' + F(c.f) + '</b>: ' + hint + ' ¿Qué tipo de compuesto es?', name, all, sol, 4); }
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
    var M = pick(VAR), ch = pick(CAT[M].c); return mc('En el nombre “… de ' + CAT[M].n + ' (' + ROM[ch] + ')”, ¿qué carga tiene el ' + M + '?', nox(ch), ['+1', '+2', '+3', '+4'], 'El número romano es la carga: (' + ROM[ch] + ') → <b>' + nox(ch) + '</b>.');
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
T.push({ id: 'redox', name: 'Redox', hoja: 'Hoja 7', gen: function (lv) {
  if (lv === 1) return pick([
    function () { return mc('Si el número de oxidación de un elemento <b>sube</b>, ese elemento…', 'se oxida', ['se reduce', 'no cambia', 'gana electrones'], 'Sube = <b>se oxida</b> (pierde electrones). Baja = se reduce (gana electrones).'); },
    function () { return mc('Si el número de oxidación de un elemento <b>baja</b>, ese elemento…', 'se reduce', ['se oxida', 'pierde electrones', 'no cambia'], 'Baja = <b>se reduce</b> porque gana electrones (negativos).'); },
    function () { return mc('Un elemento que <b>pierde electrones</b>…', 'se oxida', ['se reduce', 'es el agente oxidante', 'baja su número de oxidación'], 'Perder electrones = <b>oxidación</b>; su número de oxidación sube.'); },
    function () { return mc('El <b>agente reductor</b> es la sustancia que…', 'se oxida', ['se reduce', 'gana electrones', 'no participa'], 'El agente reductor <b>se oxida</b> (y así reduce al otro).'); },
    function () { return mc('El <b>agente oxidante</b> es la sustancia que…', 'se reduce', ['se oxida', 'pierde electrones', 'sube su número de oxidación'], 'El agente oxidante <b>se reduce</b> (y así oxida al otro).'); }
  ])();
  var r = pick(RX);
  if (lv === 2) {
    var w = pick(['ox', 'red']), d = r[w];
    return { q: 'En <b>' + eqHtml(r.e, r.e[2]) + '</b>, el <b>' + d[0] + '</b> pasa de ' + nox(d[1]) + ' a ' + nox(d[2]) + '. ¿Se oxida o se reduce?', parts: [{ k: 'mc', opts: ['Se oxida', 'Se reduce'], ans: w === 'ox' ? 0 : 1 }], sol: rxSol(r) };
  }
  var bals = RX.filter(function (x) { return x.bal; });
  if (rnd(3) === 0) { var b = pick(bals); return { q: 'Balancea por redox: primero ve qué se oxida y qué se reduce, iguala los electrones y termina por tanteo.', parts: [{ k: 'coef', eq: b.e, given: b.e[2].map(function () { return null; }), ans: b.e[2] }], sol: rxSol(b) }; }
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
    function () { return mc('¿Dónde se encuentran los protones y neutrones?', 'en el núcleo', ['alrededor del núcleo', 'en los orbitales', 'en la capa de valencia'], 'Protones y neutrones están en el <b>núcleo</b>; los electrones, alrededor.'); }
  ])();
  var io = pick(IONS), s = io[0], c = lv === 2 ? (rnd(2) ? 0 : io[1]) : io[1], e = EL[s], p = e.Z, n = e.A - e.Z, el = p - c;
  var sp = c ? ion(s, c) : s;
  var sol = 'p = Z = <b>' + p + '</b> · n = A − Z = ' + e.A + ' − ' + p + ' = <b>' + n + '</b> · ' + (c ? 'e = p − carga = ' + p + ' − (' + nox(c) + ') = <b>' + el + '</b>' + (c > 0 ? ' (perdió ' + c + ')' : ' (ganó ' + (-c) + ')') : 'e = p = <b>' + el + '</b> (átomo neutro)');
  if (lv === 2) return { q: '<b>' + sp + '</b> con Z = ' + p + ' y A = ' + e.A + '. Ya tienes los protones: p = ' + p + '. Calcula neutrones y electrones.', parts: [{ k: 'num', ans: n, tol: 0, label: 'Neutrones' }, { k: 'num', ans: el, tol: 0, label: 'Electrones' }], sol: sol };
  return { q: 'Para <b>' + sp + '</b> (Z = ' + p + ', A = ' + e.A + '), calcula:', parts: [{ k: 'num', ans: p, tol: 0, label: 'Protones' }, { k: 'num', ans: n, tol: 0, label: 'Neutrones' }, { k: 'num', ans: el, tol: 0, label: 'Electrones' }], sol: sol };
} });

// 10 ----- Masa molar e isótopos -----
var MMF = ['H2O', 'CO2', 'NaCl', 'NH3', 'CH4', 'H2SO4', 'HNO3', 'CaCO3', 'Mg(OH)2', 'NaOH', 'KCl', 'Al2O3', 'Ca(NO3)2', 'Al2(SO4)3', 'Fe2O3', 'CuSO4', 'Na2CO3', 'H3PO4', 'C6H12O6', 'Ca(OH)2', 'K2SO4', 'FeCl3', 'MgO', 'ZnCl2'];
var ISO = [['Cl', [[35, 75.77], [37, 24.23]]], ['Cu', [[63, 69.17], [65, 30.83]]], ['B', [[10, 20], [11, 80]]], ['Li', [[6, 7.5], [7, 92.5]]], ['Ga', [[69, 60.1], [71, 39.9]]], ['Br', [[79, 50.7], [81, 49.3]]]];
function massList(f) { var c = countAtoms(f); return Object.keys(c).map(function (e) { return e + ' ' + MASS[e]; }).join(' · '); }
function mmSol(f) { var c = countAtoms(f), rows = Object.keys(c).map(function (e) { return e + ': ' + c[e] + ' × ' + MASS[e] + ' = ' + r1(c[e] * MASS[e]); }); return rows.join('<br>') + '<br>Total = <b>' + molarMass(f) + ' g/mol</b>'; }
T.push({ id: 'masa', name: 'Masa molar e isótopos', hoja: 'Hoja 7', gen: function (lv) {
  if (lv === 1) { var f = pick(MMF), c = countAtoms(f), el = pick(Object.keys(c));
    return { q: '¿Cuántos átomos de <b>' + el + '</b> hay en <b>' + F(f) + '</b>?', parts: [{ k: 'num', ans: c[el], tol: 0, label: 'Átomos de ' + el }], sol: 'En ' + F(f) + ' hay <b>' + c[el] + '</b> ' + el + (/\(/.test(f) ? '. Recuerda: el número fuera del paréntesis multiplica todo lo de adentro.' : '.') }; }
  if (rnd(4) === 0) {
    var iso = pick(ISO), s = iso[0], tot = iso[1].reduce(function (t, x) { return t + x[0] * x[1] / 100; }, 0), ans = Math.round(tot * 100) / 100;
    var parts = iso[1].map(function (x) { return x[0] + ' × ' + (x[1] / 100).toFixed(4).replace(/0+$/, '').replace(/\.$/, '') + ' = ' + (x[0] * x[1] / 100).toFixed(2); });
    var sol = parts.join(' · ') + ' → suma = <b>' + ans.toFixed(2) + ' uma</b>';
    var txt = iso[1].map(function (x) { return s + '-' + x[0] + ' (' + x[1] + ' %)'; }).join(' y ');
    if (lv === 2) return { q: 'Isótopos: ' + txt + '. Ya se multiplicó cada masa por su porcentaje: ' + parts.join(' y ') + '. ¿Cuál es la masa atómica promedio?', parts: [{ k: 'num', ans: ans, tol: 0.05, label: 'uma' }], sol: sol };
    return { q: 'Calcula la masa atómica promedio con estos isótopos: ' + txt + '.', parts: [{ k: 'num', ans: ans, tol: 0.05, label: 'uma' }], sol: sol };
  }
  var f2 = pick(MMF), mm = molarMass(f2);
  if (lv === 2) { var c2 = countAtoms(f2), keys = Object.keys(c2), miss = pick(keys);
    var rows = keys.map(function (e) { return e === miss ? e + ': ' + c2[e] + ' × ' + MASS[e] + ' = <b>?</b>' : e + ': ' + c2[e] + ' × ' + MASS[e] + ' = ' + r1(c2[e] * MASS[e]); });
    return { q: 'Masa molar de <b>' + F(f2) + '</b>. Completa lo que falta y suma.<div class="eq">' + rows.join('<br>') + '</div>', parts: [{ k: 'num', ans: mm, tol: 0.15, label: 'Total (g/mol)' }], sol: mmSol(f2) }; }
  return { q: 'Calcula la masa molar de <b>' + F(f2) + '</b>.<div class="hint">Masas: ' + massList(f2) + '</div>', parts: [{ k: 'num', ans: mm, tol: 0.15, label: 'g/mol' }], sol: mmSol(f2) };
} });

// 11 ----- Planck -----
var h = 6.626e-34, cLight = 3.0e8;
T.push({ id: 'planck', name: 'Luz y energía (Planck)', hoja: 'Hoja 6', gen: function (lv) {
  if (lv === 1) return pick([
    function () { var a = pick([[400, 700], [450, 650], [380, 600]]); return mc('¿Qué luz tiene <b>más energía</b>: la de ' + a[0] + ' nm o la de ' + a[1] + ' nm?', a[0] + ' nm', [a[1] + ' nm', 'Tienen la misma'], 'Menor longitud de onda → mayor frecuencia → <b>más energía</b>: ' + a[0] + ' nm.'); },
    function () { return mc('Si la longitud de onda (λ) aumenta, la frecuencia (ν)…', 'disminuye', ['aumenta', 'no cambia'], 'c = λ · ν y c es constante: si λ sube, <b>ν baja</b>.'); },
    function () { return mc('¿En qué unidades se mide la frecuencia?', 'Hz (1/s)', ['nm', 'J', 'm/s'], 'La frecuencia se mide en <b>hertz (Hz)</b> = 1/s. La energía en J y la longitud de onda en m o nm.'); },
    function () { return mc('¿Qué fórmula relaciona la energía con la frecuencia?', 'E = h · ν', ['E = c · λ', 'E = h ÷ ν', 'E = m · c'], 'Ecuación de Planck: <b>E = h · ν</b>, con h = 6.626 × 10⁻³⁴ J·s.'); },
    function () { return mc('¿Cuántos metros son 500 nm?', '5.0 × 10<sup>−7</sup> m', ['5.0 × 10<sup>−9</sup> m', '5.0 × 10<sup>−6</sup> m', '500 × 10<sup>9</sup> m'], '1 nm = 10⁻⁹ m → 500 × 10⁻⁹ = <b>5.0 × 10⁻⁷ m</b>.'); }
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
var PAIRS = (function () { var ks = Object.keys(EN), out = []; ks.forEach(function (a, i) { ks.slice(i).forEach(function (b) { var d = Math.round(Math.abs(EN[a] - EN[b]) * 10) / 10; if (Math.abs(d - 0.4) > 0.05 && Math.abs(d - 1.7) > 0.05) out.push([a, b, d]); }); }); return out; })();
function bondType(d) { return d >= 1.7 ? 'Iónico' : d > 0.4 ? 'Covalente polar' : 'Covalente no polar'; }
var VALEL = ['H', 'Li', 'Na', 'K', 'Mg', 'Ca', 'Be', 'Al', 'C', 'Si', 'N', 'P', 'O', 'S', 'F', 'Cl', 'Br', 'I', 'Ne', 'Ar'];
T.push({ id: 'enlace', name: 'Polaridad y Lewis', hoja: 'Hoja 6', gen: function (lv) {
  if (lv === 1) return pick([
    function () { return mc('Si la diferencia de electronegatividad (ΔEN) es <b>1.7 o más</b>, el enlace es…', 'iónico', ['covalente polar', 'covalente no polar', 'metálico'], 'ΔEN ≥ 1.7 → <b>iónico</b>; entre 0.4 y 1.7 → polar; menos de 0.4 → no polar.'); },
    function () { return mc('Dos átomos <b>iguales</b> (como Cl–Cl) forman un enlace…', 'covalente no polar', ['iónico', 'covalente polar', 'metálico'], 'Átomos iguales → ΔEN = 0 → <b>covalente no polar</b>.'); },
    function () { return mc('Los electrones de valencia se dibujan en la estructura de Lewis como…', 'puntos alrededor del símbolo', ['números arriba del símbolo', 'flechas', 'el número de grupo'], 'En Lewis, cada electrón de valencia es un <b>punto</b> alrededor del símbolo.'); },
    function () { return mc('La regla del octeto dice que los átomos tienden a tener…', '8 electrones de valencia', ['8 protones', '2 electrones de valencia', '8 neutrones'], 'Regla del octeto: <b>8 electrones</b> en la última capa (el H busca 2).'); }
  ])();
  if (rnd(3) === 0) { var s = pick(VALEL), e = EL[s], v = e.g > 12 ? e.g - 10 : e.g;
    return { q: '¿Cuántos electrones de valencia tiene el <b>' + e.n + '</b> (' + s + ')' + (lv === 2 ? ', que está en el grupo ' + e.g : '') + '? Son los puntos que dibujarías en su estructura de Lewis.', parts: [{ k: 'num', ans: v, tol: 0, label: 'Electrones de valencia' }], sol: 'El ' + s + ' está en el grupo ' + e.g + ' → <b>' + v + '</b> electrones de valencia (último dígito del grupo).' }; }
  var p = pick(PAIRS), a = p[0], b = p[1], d = p[2], hi = EN[a] >= EN[b] ? a : b, lo = hi === a ? b : a;
  var sol = 'ΔEN = ' + EN[hi].toFixed(1) + ' − ' + EN[lo].toFixed(1) + ' = <b>' + d.toFixed(1) + '</b> → <b>' + bondType(d).toLowerCase() + '</b>.';
  var lab = a + '–' + b + ' (' + a + ' ' + EN[a].toFixed(1) + (a === b ? '' : ', ' + b + ' ' + EN[b].toFixed(1)) + ')';
  if (lv === 2) return { q: 'Enlace <b>' + lab + '</b>. Calcula ΔEN (mayor − menor) y di qué tipo de enlace es.', parts: [{ k: 'num', ans: d, tol: 0.05, label: 'ΔEN' }, { k: 'mc', label: 'Tipo de enlace', opts: ['Iónico', 'Covalente polar', 'Covalente no polar'], ans: ['Iónico', 'Covalente polar', 'Covalente no polar'].indexOf(bondType(d)) }], sol: sol };
  return { q: '¿Qué tipo de enlace forman <b>' + lab + '</b>?', parts: [{ k: 'mc', opts: ['Iónico', 'Covalente polar', 'Covalente no polar'], ans: ['Iónico', 'Covalente polar', 'Covalente no polar'].indexOf(bondType(d)) }], sol: sol };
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
    ['Los elementos de un mismo periodo tienen el mismo número de capas (niveles) de electrones.', true, 'El número del periodo dice cuántas capas de electrones tiene el átomo: los del periodo 3 tienen 3.']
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

var ORDER = ['cargas', 'nox', 'clasif', 'nommetal', 'acidos', 'formula', 'tanteo', 'redox', 'particulas', 'masa', 'planck', 'enlace', 'teoria'];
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
  _test: { build: build, countAtoms: countAtoms, molarMass: molarMass, normText: normText, normFormula: normFormula, parseCharge: parseCharge, NOX: NOX, noxEq: noxEq, EQS: EQS, RX: RX, PAIRS: PAIRS, CAT: CAT, AN: AN } };
if (typeof module !== 'undefined') module.exports = api; else root.QC = api;
})(this);
