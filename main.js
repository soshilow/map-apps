const $ = s => document.querySelector(s);
const en = document.documentElement.lang === 'en', IMG = en ? '../images/' : 'images/';
const APP = en ? {
  k: ['kashiori', '#kashiori'], t: ['teshigoto', '#teshigoto'],
  p: ['PekoPeko', '#pekopeko'], f: ['PhotoGeni', '#photogeni'],
} : {
  k: ['カシオリ', '#kashiori'], t: ['テシゴト', '#teshigoto'],
  p: ['ペコペコ', '#pekopeko'], f: ['フォトジェニ', '#photogeni'],
};
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const byId = Object.fromEntries(PINS.map(p => [p[0], p]));

/* ---------- トップの地図 ---------- */
const map = $('#map'), land = $('#land');
// 4つのアプリを順番に混ぜて、重なる場所は先に置いた方を残す
const mixed = [...PINS].sort((a, b) => a[0].slice(1) - b[0].slice(1));
const pins = mixed.map(p => {
  const b = document.createElement('button'), i = new Image();
  b.className = 'pin'; b.dataset.c = p[0][0]; b.dataset.id = p[0];
  b.style.left = p[1] / 10 + '%'; b.style.top = p[2] / 11.3 + '%';
  b.setAttribute('aria-label', en ? `${p[3]}, ${p[4]}` : `${p[3]}（${p[4]}）`);
  i.src = `${IMG}pins/${p[0]}.jpg`; i.alt = ''; b.append(i);
  b.onclick = () => { stop(); show(p[0]); };
  map.append(b); return b;
});
let app = '', visible = [], current = 'k0', timer = 0;

function drawLand() {
  const w = map.clientWidth, r = Math.min(devicePixelRatio || 1, 2), s = w / 1000;
  land.width = w * r; land.height = w * 1.13 * r;
  const c = land.getContext('2d'); c.scale(r * s, r * s);
  const pts = LAND.split(' ').map(v => v.split(',').map(n => n * 7));
  for (const [color, size] of [['#bfe5ea', 38], ['#d5eeee', 28], ['#fdf8ec', 18]]) {
    c.fillStyle = color; c.beginPath();
    for (const [x, y] of pts) { c.moveTo(x + size, y); c.arc(x, y, size, 0, 7); }
    c.fill();
  }
  // 奄美・沖縄の別枠
  c.strokeStyle = '#ffffffb8'; c.lineWidth = 3; c.beginPath();
  c.moveTo(660, 1110); c.lineTo(660, 930); c.lineTo(790, 800); c.lineTo(985, 800); c.stroke();
}
function layout() {
  const w = map.clientWidth, size = pins[0].offsetWidth, put = [];
  const gap = size * (app ? .8 : .8);
  for (const b of pins) {
    const p = byId[b.dataset.id], x = p[1] * w / 1000, y = p[2] * w / 1000;
    const ok = (!app || p[0][0] === app) && put.every(q => Math.hypot(q[0] - x, q[1] - y) > gap);
    b.hidden = !ok; if (ok) put.push([x, y, p[0]]);
  }
  visible = put.map(q => q[2]);
}
function show(id) {
  const p = byId[id], k = id[0], el = $('#place');
  current = id; el.dataset.c = k;
  el.querySelector('img').src = `${IMG}art/${id}.jpg`;
  el.querySelector('small').textContent = `${APP[k][0]}${en ? ', ' : '・'}${p[4]}`;
  el.querySelector('h2').textContent = p[3];
  el.querySelector('p').textContent = p[6] || p[5];
  const a = el.querySelector('a'); a.textContent = en ? `See ${APP[k][0]}` : `${APP[k][0]}を見る`; a.href = APP[k][1];
  for (const b of pins) b.classList.toggle('on', b.dataset.id === id);
}
function step() {
  if (document.hidden || scrollY > innerHeight) return;
  show(visible[(visible.indexOf(current) + 1) % visible.length]);
}
function stop() { clearInterval(timer); }
for (const t of document.querySelectorAll('.tabs button')) t.onclick = () => {
  app = app === t.dataset.k ? '' : t.dataset.k;
  for (const o of document.querySelectorAll('.tabs button')) o.setAttribute('aria-pressed', o.dataset.k === app);
  stop(); layout(); show(visible[0]);
};
const sizer = new ResizeObserver(() => { drawLand(); layout(); });
sizer.observe(map);
layout(); show('k0');
if (!calm) timer = setInterval(step, 4500);

/* ---------- テシゴト: 周辺カード ---------- */
{
  const ids = ['t35', 't33', 't13', 't27', 't16', 't2', 't26', 't22'], box = $('#cards'), want = new Set();
  let deck = [];
  const place = () => deck.forEach((c, i) => {
    c.style.zIndex = 9 - i; c.style.opacity = i > 2 ? 0 : 1;
    c.style.transform = `translateY(${i * 12}px) rotate(${[0, 2.5, -2.5][i] || 0}deg) scale(${1 - i * .03})`;
  });
  const leave = dir => {
    const c = deck.shift(), id = c.dataset.id;
    if (dir < 0) want.add(id);
    c.style.transform = `translateX(${dir * 130}%) rotate(${dir * 16}deg)`; c.style.opacity = 0;
    deck.push(c); place.busy = true;
    c.style.transform = `translateX(${dir * 130}%) rotate(${dir * 16}deg)`;
    deck.slice(0, -1).forEach((d, i) => {
      d.style.zIndex = 9 - i; d.style.opacity = i > 2 ? 0 : 1;
      d.style.transform = `translateY(${i * 12}px) rotate(${[0, 2.5, -2.5][i] || 0}deg) scale(${1 - i * .03})`;
    });
    setTimeout(() => { c.style.zIndex = 0; place(); place.busy = false; }, calm ? 0 : 340);
    if (want.size) $('#saved').textContent = en ? `${want.size} saved to your list. In the app, you can look back at them any time.` : `「行きたい」に${want.size}件入りました。アプリなら、あとから一覧で見返せます。`;
  };
  deck = ids.map(id => {
    const p = byId[id], c = document.createElement('div'), i = new Image(), h = document.createElement('h3'), t = document.createElement('p');
    c.className = 'card'; c.dataset.id = id; i.src = `${IMG}art/${id}.jpg`; i.alt = ''; i.loading = 'lazy';
    h.textContent = p[3]; t.textContent = p[6]; c.append(i, h, t); box.append(c);
    let x0 = null, dx = 0;
    c.onpointerdown = e => { if (place.busy || deck[0] !== c) return; x0 = e.clientX; dx = 0; c.setPointerCapture(e.pointerId); c.classList.add('drag'); };
    c.onpointermove = e => { if (x0 === null) return; dx = e.clientX - x0; c.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`; };
    c.onpointerup = c.onpointercancel = () => { if (x0 === null) return; x0 = null; c.classList.remove('drag'); Math.abs(dx) > 70 ? leave(Math.sign(dx)) : place(); };
    return c;
  });
  place();
  $('#want').onclick = () => place.busy || leave(-1);
  $('#next').onclick = () => place.busy || leave(1);
}

/* ---------- ペコペコ: メシ帖 ---------- */
{
  const ids = ['p4', 'p11', 'p23', 'p1', 'p34', 'p6', 'p20', 'p24', 'p13'], on = new Set(['p11', 'p24']), box = $('#stamps');
  const say = () => $('#ate').textContent = en ? `Been to ${on.size} of ${ids.length}` : on.size === ids.length ? 'ぜんぶ色づきました！' : `${ids.length}軒のうち${on.size}軒に行った`;
  for (const id of ids) {
    const b = document.createElement('button'), i = new Image(), s = document.createElement('span');
    i.src = `${IMG}art/${id}.jpg`; i.alt = ''; i.loading = 'lazy'; s.textContent = byId[id][3];
    b.append(i, s); b.setAttribute('aria-pressed', on.has(id));
    b.onclick = () => { on.has(id) ? on.delete(id) : on.add(id); b.setAttribute('aria-pressed', on.has(id)); say(); };
    box.append(b);
  }
}
