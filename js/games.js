/* Juegos de descanso: culebra y burbujas. Cada uno devuelve una función para detenerlo. */
(function (root) {
'use strict';

function snake(box) {
  var N = 15, size = Math.min(320, box.clientWidth || 320), cell = Math.floor(size / N); size = cell * N;
  box.innerHTML = '<div class="game-wrap"><div class="muted">Desliza el dedo o usa las flechas. Puntos: <b id="sc">0</b></div>' +
    '<canvas class="game" width="' + size + '" height="' + size + '"></canvas>' +
    '<div class="pad"><span></span><button data-d="0,-1" aria-label="Arriba">▲</button><span></span><button data-d="-1,0" aria-label="Izquierda">◀</button><button data-d="0,1" aria-label="Abajo">▼</button><button data-d="1,0" aria-label="Derecha">▶</button></div></div>';
  var cv = box.querySelector('canvas'), ctx = cv.getContext('2d'), sc = box.querySelector('#sc');
  var s, dir, nextDir, food, score, timer;
  function reset() { s = [[7, 7], [6, 7], [5, 7]]; dir = [1, 0]; nextDir = dir; score = 0; sc.textContent = 0; place(); }
  function place() { do { food = [Math.floor(Math.random() * N), Math.floor(Math.random() * N)]; } while (s.some(function (p) { return p[0] === food[0] && p[1] === food[1]; })); }
  function setDir(d) { if (d[0] === -dir[0] && d[1] === -dir[1]) return; nextDir = d; }
  function step() {
    dir = nextDir;
    var h = [(s[0][0] + dir[0] + N) % N, (s[0][1] + dir[1] + N) % N];
    if (s.some(function (p) { return p[0] === h[0] && p[1] === h[1]; })) { reset(); return draw(); }
    s.unshift(h);
    if (h[0] === food[0] && h[1] === food[1]) { score++; sc.textContent = score; place(); } else s.pop();
    draw();
  }
  function draw() {
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.arc(food[0] * cell + cell / 2, food[1] * cell + cell / 2, cell / 2.4, 0, 7); ctx.fill();
    s.forEach(function (p, i) { ctx.fillStyle = i ? '#60a5fa' : '#bfdbfe'; ctx.fillRect(p[0] * cell + 1, p[1] * cell + 1, cell - 2, cell - 2); });
  }
  box.querySelectorAll('.pad button').forEach(function (b) { b.addEventListener('click', function () { setDir(b.dataset.d.split(',').map(Number)); }); });
  var sx, sy;
  cv.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  cv.addEventListener('touchend', function (e) { var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return; setDir(Math.abs(dx) > Math.abs(dy) ? [dx > 0 ? 1 : -1, 0] : [0, dy > 0 ? 1 : -1]); });
  function key(e) { var m = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]; if (m) { e.preventDefault(); setDir(m); } }
  document.addEventListener('keydown', key);
  reset(); draw(); timer = setInterval(step, 170);
  return function () { clearInterval(timer); document.removeEventListener('keydown', key); };
}

function bubbles(box) {
  var W = Math.min(340, box.clientWidth || 340), H = 380;
  box.innerHTML = '<div class="game-wrap"><div class="muted">Toca las burbujas antes de que se escapen. Reventadas: <b id="sc">0</b></div><canvas class="game" width="' + W + '" height="' + H + '"></canvas></div>';
  var cv = box.querySelector('canvas'), ctx = cv.getContext('2d'), sc = box.querySelector('#sc'), bs = [], score = 0, raf, last = 0, spawn = 0;
  var colors = ['#60a5fa', '#f59e0b', '#34d399', '#f472b6', '#a78bfa'];
  function add() { var r = 16 + Math.random() * 18; bs.push({ x: r + Math.random() * (W - 2 * r), y: H + r, r: r, v: 40 + Math.random() * 60, c: colors[Math.floor(Math.random() * colors.length)], pop: 0 }); }
  function frame(t) {
    var dt = Math.min(0.05, (t - last) / 1000 || 0); last = t; spawn -= dt;
    if (spawn <= 0) { add(); spawn = 0.55 + Math.random() * 0.4; }
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, W, H);
    bs.forEach(function (b) { if (b.pop) { b.pop += dt * 4; } else b.y -= b.v * dt; });
    bs = bs.filter(function (b) { return b.y > -b.r && b.pop < 1; });
    bs.forEach(function (b) { ctx.globalAlpha = b.pop ? 1 - b.pop : 0.9; ctx.fillStyle = b.c; ctx.beginPath(); ctx.arc(b.x, b.y, b.r * (1 + b.pop), 0, 7); ctx.fill();
      ctx.globalAlpha = 0.5; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(b.x - b.r / 3, b.y - b.r / 3, b.r / 5, 0, 7); ctx.fill(); ctx.globalAlpha = 1; });
    raf = requestAnimationFrame(frame);
  }
  function hit(cx, cy) { var r = cv.getBoundingClientRect(), x = (cx - r.left) * W / r.width, y = (cy - r.top) * H / r.height;
    for (var i = bs.length - 1; i >= 0; i--) { var b = bs[i]; if (!b.pop && (b.x - x) * (b.x - x) + (b.y - y) * (b.y - y) <= (b.r + 6) * (b.r + 6)) { b.pop = 0.01; score++; sc.textContent = score; break; } } }
  cv.addEventListener('pointerdown', function (e) { hit(e.clientX, e.clientY); });
  raf = requestAnimationFrame(frame);
  return function () { cancelAnimationFrame(raf); };
}

root.Games = { snake: snake, bubbles: bubbles };
})(this);
