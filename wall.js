// 교실 앞 화면(전자칠판 · 빔프로젝터): 눈 오는 밤 건물. 글이 하나 올라올 때마다 창 하나에 불이 켜진다.
// 카메라는 건물을 넓게 보여 주다가 한 창으로 다가가 쓴 순서대로 다시 보여 주고 물러난다. 창이 다 차면 아래층으로 내려간다.
import { renderStory, replay } from './story.js';
import { store } from './store.js';
import { facade } from './facade.js';
import { mountCredits } from './credits.js';
import { mountSnow } from './snow.js';
import { FAN } from './fan.js';

const PACE = 1;                                             // 확인할 때만 줄여서 빨리 돌린다
const ROWS = 3, ROOMS = 21;
const T = { wide: 4200, look: 3600, near: 1400, back: 1200, floor: 2100, lamp: 900, burst: 230, dark: 1500 };
const GLIDE = 'cubic-bezier(.62,0,.16,1)';

const nap = ms => new Promise(r => setTimeout(r, ms * PACE));
const ready = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));      // 방금 바꾼 것이 화면에 다 그려질 때까지
const anim = (el, frames, ms, easing = GLIDE, more) => el.animate(frames, { duration: ms * PACE, easing, fill: 'forwards', ...more }).finished.catch(() => {});
const still = (...els) => els.forEach(el => el.getAnimations().forEach(a => a.cancel()));
const div = c => Object.assign(document.createElement('div'), { className: c });
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// 같은 층은 언제 열어도 같은 차례로 켜지게, 정해진 씨앗으로 섞는다
function shuffle(n, seed) {
  const a = Array.from({ length: n }, (_, i) => i);
  let s = seed * 7919 + 13;
  for (let i = n - 1; i > 0; i--) { s = (s * 1103515245 + 12345) % 2147483648; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function mountWall(root, { qr }) {
  root.className = 'wall';
  root.innerHTML = `
    <div class="stage"><div class="view"><div class="build"></div><div class="shade"></div></div><div class="sleigh" hidden><div><img src="img/sleigh.webp" alt=""><i></i><i></i></div></div><div class="focus"></div></div>
    <canvas class="snow"></canvas>
    <aside class="rail">
      <h2></h2>
      <div class="roll"></div>
      <p class="how"></p>
      <div class="in"><div class="qr">${qr}</div><div class="lit"><span>켜진 창</span><b>0</b></div></div>
    </aside>`;
  const $ = s => root.querySelector(s);
  const build = $('.build'), shade = $('.shade'), focus = $('.focus');
  let g = null, skin = null, laying = 0, era = 0;            // era 는 건물을 새로 지을 때마다 늘어난다. 하던 움직임은 그때 그만둔다
  let pages = [], cur = 0;
  let wake = null, cut = false, want = null, step = 0, shown = null;
  const queue = [], fresh = [], seen = new Map();
  const get = id => store.all().find(p => p.id === id);
  const wins = () => pages.flatMap(s => s.wins);

  /* ---------- 왼쪽 칸 ---------- */
  function head() {
    const h = $('h2');
    h.textContent = store.title;
    for (let n = 60; n >= 26; n -= 2) { h.style.fontSize = `calc(var(--u)*${n})`; if (h.scrollWidth <= h.clientWidth && h.offsetHeight <= root.clientHeight * .14) break; }
  }
  const line = () => { $('.how').innerHTML = store.online ? '글 하나를 남기면<br>창 하나가 켜져요' : '인터넷이 끊겼어요<br>다시 잇는 중이에요'; };
  const tally = () => { $('.lit b').textContent = wins().filter(w => w.dataset.on && w.dataset.id !== 'demo').length; };

  /* ---------- 건물 ---------- */
  async function layout() {
    const w = root.clientWidth, h = root.clientHeight, mine = ++laying;
    if (!w || !h) return;
    const u = h / 1080, f = Math.round(9 * u), ledge = Math.round(27 * u), bayH = h / ROWS - ledge, bayW = Math.round((bayH - 2 * f) * 7 / 12 + 2 * f), pillar = Math.round(34 * u);
    const cols = Math.max(2, Math.floor((w * .79 - pillar) / bayW));
    const G = { w: pillar + cols * bayW, h, u, f, ledge, bayW, bayH, pillar, cols, rows: ROWS, out: Math.round(64 * u) }, s = await facade(G);
    if (mine !== laying) return s.lamps.forEach(URL.revokeObjectURL);
    skin?.lamps.forEach(URL.revokeObjectURL);
    [g, skin] = [G, s];
    for (const [k, v] of Object.entries({ '--u': u, '--rail': w - g.w, '--out': g.out })) root.style.setProperty(k, v + 'px');
    head();
    fill();
  }
  function section(no) {
    const el = div('sec'), rooms = shuffle(ROOMS, no + 3), per = g.cols * ROWS, first = g.cols + (g.cols >> 1);
    const wins = Array.from({ length: per }, (_, i) => {
      const win = div('win'), r = Math.floor(i / g.cols), c = i % g.cols, [x, y, w, h] = skin.glass(r, c), room = name(rooms[i < ROOMS ? i : (i + 3) % ROOMS]);      // 방이 모자라 다시 쓸 때는 세 칸 비켜서, 좌우를 뒤집어
      win.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px;--room:url(rooms/r${room}.webp);--dim:url(rooms/d${room}.webp);--lift:url(rooms/l${room}.webp);--flip:${i >= ROOMS ? -1 : 1}`;
      win.spot = [r, c];
      win.onclick = () => { if (win.dataset.on) { want = win; nudge(); } };
      return win;
    });
    const face = sheet();
    el.append(...wins, face, ...skin.lamps.map(url => { const e = div('bulbs'); e.style.backgroundImage = `url(${url})`; return e; }));
    el.hidden = true;
    build.append(el);
    return { el, wins, face, order: [first, ...shuffle(per, no + 1).filter(i => i !== first)] };      // 첫 글은 가운데 창에
  }
  const sheet = () => Object.assign(document.createElement('canvas'), { className: 'face' }), name = n => String(n + 1).padStart(2, '0');
  const paint = (s, cv = s.face) => skin.draw(cv, s.wins.filter(w => w.dataset.on).map(w => [...w.spot, w.dataset.bg]));
  const home = win => pages.find(s => s.wins.includes(win));
  // 아직 안 켜진 창 하나. 다 켜졌으면 아래층을 새로 짓는다
  function empty() {
    for (const s of pages) { const i = s.order.find(i => !s.wins[i].dataset.id); if (i !== undefined) return s.wins[i]; }
    pages.push(section(pages.length));
    return empty();
  }
  // 창 안에 글을 넣는다. 확인을 기다리는 글은 자리만 희미하게
  function enter(win, p) {
    const s = renderStory(p);
    s.dataset.id = p.id;
    s.querySelector('.bg').after(div('lamp'), div('lamp'));      // 글 배경의 색이 조명이 되어 그 방을 물들인다
    win.querySelector('.story')?.remove();
    win.append(s);
    Object.assign(win.dataset, { id: p.id, bg: p.bg });
    win.classList.toggle('wait', p.st === 'wait');
    if (p.st === 'wait') delete win.dataset.on; else win.dataset.on = 1;
  }
  function leave(win) {
    win.querySelector('.story')?.remove();
    win.classList.remove('wait');
    for (const k of ['id', 'bg', 'on']) delete win.dataset[k];
  }
  function fill() {
    era++;
    still(build, shade);
    build.replaceChildren();
    focus.replaceChildren();
    queue.length = fresh.length = 0;
    shown = null;
    pages = [section(0)];
    for (const p of store.all()) if (p.st !== 'off') enter(empty(), p);
    cur = Math.min(cur, pages.length - 1);
    pages[cur].el.hidden = false;
    paint(pages[cur]);
    tally();
    nudge();
  }

  /* ---------- 카메라 ---------- */
  const hold = ms => new Promise(r => { const t = setTimeout(end, ms * PACE); function end() { clearTimeout(t); wake = null; r(); } wake = end; });
  function nudge() { cut = true; wake?.(); }                // 새 글이 왔거나 화면을 눌렀다: 보여 주던 것을 그만 본다

  // 다른 층으로. 크레딧과 같은 쪽으로 흐르게 건물이 위로 올라간다
  async function go(i, up) {
    const a = pages[cur], b = pages[i], d = up ? -100 : 100;
    if (a === b || !b) return;
    cur = i;
    b.el.style.transform = `translateY(${d}%)`;                // 화면 밖에서 먼저 펼쳐 두고 움직인다(느린 PC 에서 멈칫하지 않게)
    b.el.hidden = false;
    paint(b);
    await nap(120);
    await ready();
    await Promise.all([anim(a.el, [{ transform: 'none' }, { transform: `translateY(${-d}%)` }], T.floor), anim(b.el, [{ transform: `translateY(${d}%)` }, { transform: 'none' }], T.floor)]);
    a.el.hidden = true;
    a.face.width = 0;                                       // 안 보이는 층의 겉면은 비워 둔다
    b.el.style.transform = '';
    still(a.el, b.el);
  }
  // 형광등처럼 몇 번 깜빡이고 켜진다
  async function flick(win) {
    const s = home(win), next = sheet(), o = [0, .75, .08, .55, .2, 1, .82, 1], at = [0, .08, .16, .3, .4, .56, .72, 1], k = o.map((opacity, i) => ({ opacity, offset: at[i] }));
    paint(s, next);                                          // 이 창까지 켜진 겉면을 위에 겹쳐 함께 깜빡인 뒤 바꿔 끼운다
    s.face.after(next);
    tally();
    await Promise.all([anim(win.querySelector('.story'), k, T.lamp, 'linear', { fill: 'backwards' }), anim(next, k, T.lamp, 'linear')]);
    if (!s.el.isConnected) return;
    const last = [...s.el.querySelectorAll('.face')].at(-1);
    if (last === next) { s.el.querySelectorAll('.face').forEach(f => f !== next && f.remove()); s.face = next; still(next); }
  }
  // 한 창으로 다가가 쓴 순서대로 다시 보여 주고 물러난다
  async function near(win, p, name, note, no = '') {
    const mine = era, s = home(win), { w: W, h: H, u } = g;
    if (s !== pages[cur]) await go(pages.indexOf(s));
    if (mine !== era) return;
    shown = p.id;
    cut = queue.length > 0;
    const [x, y, w, h] = skin.glass(...win.spot), k = H * .85 / h, wx = x + w / 2, wy = y + h / 2;
    const tx = clamp(W * .56 - k * wx, W - k * W, 0), ty = clamp(H / 2 - k * wy, H - k * (H + g.out), k * g.out), cx = tx + k * wx, cy = ty + k * wy;
    // 이름은 카드 왼쪽에, 왼쪽이 좁으면 오른쪽에
    const left = cx > W * .4, wide = (left ? cx : W - cx) - k * w / 2 - 118 * u, card = renderStory({ ...p, name: '' }), say = div('say');
    const place = (el, m) => Object.assign(el.style, { left: cx - k * w / 2 - m + 'px', top: cy - k * h / 2 - m + 'px', width: k * w + 2 * m + 'px', height: k * h + 2 * m + 'px' });
    place(card, 0);
    place(shade, 1570 * u);                                  // 창틀과 바로 곁(70)은 남기고 그 바깥부터 부드럽게 어두워진다(그늘 두께 1500 은 style.css)
    for (const v of ['--dim', '--lift', '--flip']) card.style.setProperty(v, win.style.getPropertyValue(v));
    card.querySelector('.bg').after(div('lamp'), div('lamp'));
    say.append(...[['i', no], ['b', name], ['span', note]].map(([t, textContent]) => Object.assign(document.createElement(t), { textContent })));
    say.style.cssText = `${left ? 'right' : 'left'}:${(left ? W - cx : cx) + k * w / 2 + 58 * u}px;width:${wide}px;text-align:${left ? 'right' : 'left'};--s:${Math.min(88 * u, ...name.split('\n').map(l => wide / (l.length * .93 + .1)))}px`;
    focus.replaceChildren(card, say);
    s.el.classList.add('near');
    const from = `translate(${wx - cx}px,${wy - cy}px) scale(${1 / k})`, to = `translate(${tx}px,${ty}px) scale(${k})`, drawn = [...card.querySelectorAll('.ink,.items')];
    card.style.transform = from;                              // 창 위에 똑같이 겹쳐 둔 채 한 박자 쉬고 움직인다
    say.style.opacity = 0;
    await ready();
    await anim(card, [{ opacity: 0 }, { opacity: 1 }], 180, 'linear');        // 유리 앞에 늘어진 장식이 툭 사라지지 않게 스며들며 겹친다
    if (mine !== era) return;
    anim(shade, [{ opacity: 0 }, { opacity: 1 }], T.near);
    anim(say, [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 0, transform: 'translateY(24px)', offset: .6 }, { opacity: 1, transform: 'none' }], T.near * 1.35, 'ease-out');
    if (PACE === 1) drawn.forEach(e => anim(e, [{ opacity: 1 }, { opacity: 0 }], 260, 'ease-in', { delay: T.near * .72 }));
    await Promise.all([anim(build, [{ transform: 'none' }, { transform: to }], T.near), anim(card, [{ transform: from }, { transform: 'none' }], T.near)]);
    if (mine !== era) return;
    still(...drawn);
    if (PACE === 1 && !cut) await Promise.race([replay(card, p), new Promise(r => { wake = r; })]);
    if (mine === era && !cut && win.dataset.on) await hold(T.look);
    if (mine !== era) return;
    const t = queue.length ? T.back * .7 : T.back;
    anim(shade, [{ opacity: 1 }, { opacity: 0 }], t);
    anim(say, [{ opacity: 1 }, { opacity: 0 }], t * .3, 'ease-in');
    if (!win.dataset.on) anim(card, [{ opacity: 1 }, { opacity: 0 }], t * .5, 'ease-in');
    await Promise.all([anim(build, [{ transform: to }, { transform: 'none' }], t), anim(card, [{ transform: 'none' }, { transform: from }], t)]);
    if (mine !== era) return;
    if (win.dataset.on) await anim(card, [{ opacity: 1 }, { opacity: 0 }], 180, 'linear');
    if (mine !== era) return;
    s.el.classList.remove('near');
    focus.replaceChildren();
    shown = null;
    still(build, shade);
  }

  /* ---------- 새 글 ---------- */
  async function arrive() {
    const mine = era, many = queue.length > 3;                // 몰리면 창부터 잇달아 켜고, 크게 보여 주는 것은 나중에 차례로
    do {
      const p = get(queue.shift()), was = p && wins().find(w => w.dataset.id === p.id);
      if (p?.st !== 'on' || was?.dataset.on) continue;
      const win = was ?? empty();
      await go(pages.indexOf(home(win)));
      if (mine !== era) return;
      enter(win, p);
      const on = flick(win);
      if (many) { fresh.push(p.id); await nap(T.burst); } else { await on; if (mine === era) await near(win, p, p.name, '님이 방금 켰어요', p.no); }
      if (mine !== era) return;
    } while (many && queue.length);
    if (many) await nap(T.lamp);
  }

  /* ---------- 아직 글이 없을 때: 본보기 창이 켜졌다 꺼진다 ---------- */
  let turn = 0;
  async function demo() {
    const mine = era, s = pages[0], win = s.wins[s.order[turn % s.order.length]], p = { ...FAN[turn % FAN.length], id: 'demo', name: '', st: 'on' };
    await hold(T.dark);
    if (queue.length || want || mine !== era) return;
    turn++;
    enter(win, p);
    await flick(win);
    if (mine === era) await near(win, p, '첫 번째 창에\n불을 켜 주세요', '지금 보이는 것은 본보기예요');
    if (mine !== era) return;
    await anim(win.querySelector('.story'), [{ opacity: 1 }, { opacity: 0 }], 500, 'ease-in');
    if (mine !== era) return;
    leave(win);
    paint(s);
  }

  /* ---------- 하루 내내 도는 차례 ---------- */
  const when = at => { const d = new Date(at), h = d.getHours(); return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}시 ${d.getMinutes()}분에 켜진 창`; };
  let tour = 0;                                               // 돌던 층. 새 글을 보여 주러 건너뛰어도 잊지 않는다
  async function onward() {
    if (pages.length < 2) return;
    do tour = (tour + 1) % pages.length; while (tour === cur);
    await go(tour);
  }
  async function run() {
    let n = 0;                                                // 이 층에서 크게 보여 준 수
    for (;;) {
      const mine = era, busy = () => queue.length || want || step || mine !== era;
      if (!pages.length) { await hold(500); continue; }
      if (queue.length) {                                       // 새 글이 켜진 층은 잠깐만 더 보여 주고 돌던 차례로 돌아간다
        await arrive();
        if (!busy()) await hold(T.wide * .6);
        if (!busy()) { n = 0; await onward(); }
        continue;
      }
      if (want) { const win = want, p = get(win.dataset.id); want = null; if (p?.st === 'on' && home(win)) await near(win, p, p.name, when(p.at), p.no); continue; }
      if (step) { const d = step; step = n = 0; await go(tour = (cur + d + pages.length) % pages.length, d < 0); continue; }
      const here = pages[cur].wins.filter(w => w.dataset.on);
      if (!here.length && pages.length === 1) { await demo(); continue; }
      await hold(T.wide);
      if (busy()) continue;
      // 한꺼번에 켜져서 아직 크게 못 보여 준 글이 먼저, 그다음은 이 층에서 가장 덜 보여 준 글
      const late = fresh.shift(), win = late ? wins().find(w => w.dataset.id === late) : here.map(w => [seen.get(w.dataset.id) ?? 0, Math.random(), w]).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0]?.[2], p = win && get(win.dataset.id);
      if (p?.st === 'on') { seen.set(p.id, (seen.get(p.id) ?? 0) + 1); await near(win, p, p.name, when(p.at), p.no); }
      if (busy() || pages.length < 2 || ++n < (pages.length < 4 ? 3 : pages.length < 9 ? 2 : 1)) continue;
      await hold(T.wide * .6);
      if (busy()) continue;
      n = 0;
      await onward();
    }
  }

  // 이따금 산타 썰매가 왼쪽 하늘에서 나타나 건물 앞을 지나 멀어진다
  async function fly() {
    const s = $('.sleigh');
    for (let first = true; ; first = false) {
      await nap(first ? 16000 : 60000 + Math.random() * 50000);
      while (document.hidden || focus.firstChild || !g) await nap(600);        // 한 창을 크게 보는 동안에는 기다린다
      const W = g.w, H = g.h, L = root.clientWidth - W, at = t => [-L - W * .2 + t * (L + W * 1.35), H * (.5 - .5 * t - .09 * Math.sin(t * Math.PI)), 1.12 - .5 * t];
      s.hidden = false;
      await anim(s, Array.from({ length: 25 }, (_, i) => { const [x, y, z] = at(i / 24); return { transform: `translate(${x}px,${y}px) scale(${z})` }; }), 15000, 'linear');
      s.hidden = true;
      still(s);
    }
  }

  /* ---------- 받은 것 · 누르는 것 ---------- */
  focus.onclick = nudge;
  addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (d && pages.length > 1) step = d;
    if (d || e.key === 'Escape') nudge();
  });
  let soon = 0;
  store.on((type, p) => {
    if (type === 'set') return head();
    if (type === 'line' || type === 'denied') return line();
    if (type === 'old' || type === 'ready') { clearTimeout(soon); soon = setTimeout(() => skin && fill(), 60); return; }
    if (!skin) return;
    if (p.st === 'on') { queue.push(p.id); return nudge(); }
    const win = wins().find(w => w.dataset.id === p.id);
    if (p.st === 'wait') { if (!win) enter(empty(), p); } else if (win) { leave(win); if (home(win) === pages[cur]) paint(pages[cur]); tally(); if (shown === p.id) nudge(); }
  });
  line();
  head();
  mountCredits($('.roll'));
  mountSnow($('.snow'));
  let later = 0;
  new ResizeObserver(() => { clearTimeout(later); later = setTimeout(layout, skin ? 250 : 0); }).observe(root);
  run();
  fly();
}
