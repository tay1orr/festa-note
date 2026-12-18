// 교실 앞 화면(전자칠판 · 빔프로젝터): 눈 오는 크리스마스 이브의 건물. 글이 하나 올라올 때마다 창 하나에 불이 켜진다.
// 건물은 늘 통째로 보이고, 창이 두세 개씩 제자리에서 앞으로 나왔다 들어간다. 새 글이 먼저, 그다음은 바퀴를 돌듯 모든 글이 한 번씩.
// 한가하면 카메라가 한 창으로 다가가 쓴 순서대로 다시 보여 준다. 카메라는 층마다 내려가 눈 쌓인 거리까지 갔다가 지붕까지 올라온다.
import { renderStory, replay } from './story.js';
import { store } from './store.js';
import { facade } from './facade.js';
import { mountCredits } from './credits.js';
import { mountSnow } from './snow.js';
import { FAN } from './fan.js';

const PACE = 1;                                             // 확인할 때만 줄여서 빨리 돌린다
const ROWS = 3, ROOMS = 21, POP = 1.62;                     // POP: 앞으로 나온 창이 커지는 배수
const T = { wide: 4200, look: 3600, near: 1400, back: 1200, floor: 2100, lamp: 900, burst: 230, dark: 1500, pop: 7000, view: 8000 };
const GLIDE = 'cubic-bezier(.62,0,.16,1)';

const nap = ms => new Promise(r => setTimeout(r, ms * PACE));
const ready = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));      // 방금 바꾼 것이 화면에 다 그려질 때까지
const anim = (el, frames, ms, easing = GLIDE, more) => el.animate(frames, { duration: ms * PACE, easing, fill: 'forwards', ...more }).finished.catch(() => {});
const still = (...els) => els.forEach(el => el.getAnimations().forEach(a => a.cancel()));
const tag = (t, c, ...kids) => { const e = document.createElement(t); if (c) e.className = c; e.append(...kids); return e; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// 같은 층은 언제 열어도 같은 차례로 켜지게, 정해진 씨앗으로 섞는다
function shuffle(n, seed) {
  const a = Array.from({ length: n }, (_, i) => i);
  let s = seed * 7919 + 13;
  for (let i = n - 1; i > 0; i--) { s = (s * 1103515245 + 12345) % 2147483648; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const clock = at => { const d = new Date(at), h = d.getHours(); return `${h < 12 ? '오전' : '오후'} ${h % 12 || 12}시 ${d.getMinutes()}분`; };

export function mountWall(root, { qr }) {
  root.className = 'wall';
  root.innerHTML = `
    <div class="stage">
      <div class="view"><div class="build"></div><div class="shade"></div></div>
      <div class="sleigh" hidden><div><img src="img/sleigh.webp" alt=""><i></i><i></i></div></div>
      <div class="pops"></div>
      <div class="focus"></div>
    </div>
    <canvas class="snow"></canvas>
    <aside class="rail">
      <canvas class="trim"></canvas>
      <h2></h2>
      <div class="roll"></div>
      <p class="how"></p>
      <div class="in"><div class="qr">${qr}</div><div class="lit"><span>남겨진<br>응원 메시지</span><b>0</b></div></div>
    </aside>`;
  const $ = s => root.querySelector(s);
  const build = $('.build'), shade = $('.shade'), focus = $('.focus'), layer = $('.pops');
  let g = null, skin = null, laying = 0, era = 0;            // era 는 건물을 새로 지을 때마다 늘어난다. 하던 움직임은 그때 그만둔다
  let floors = [], roof = null, street = null, cur = null, dir = 1;
  let wake = null, cut = false, want = null, step = 0, shown = null, zoomAt = -Infinity;
  const queue = [], fresh = [], came = [], seen = new Map(), pops = new Map();      // fresh 켜졌지만 아직 앞으로 못 나온 새 글 · came 새 글이 온 때 · pops 앞에 나와 있는 창
  const get = id => store.all().find(p => p.id === id);
  const wins = () => floors.flatMap(s => s.wins);
  const here = s => s.wins.filter(w => w.dataset.on && w.dataset.id !== 'demo');
  const times = w => seen.get(w.dataset.id) ?? 0, count = id => seen.set(id, (seen.get(id) ?? 0) + 1);
  // 모든 글이 한 번씩 나와야 다음 바퀴로 넘어간다. 새로 온 글은 지금 바퀴부터 함께 센다(먼저 온 글을 따라잡느라 되풀이해 나오지 않게)
  const low = ids => Math.min(...ids.filter(id => seen.has(id)).map(id => seen.get(id))), lap = () => low(floors.flatMap(here).map(w => w.dataset.id));
  const join = (id, m) => seen.set(id, Math.max(seen.get(id) ?? 0, Number.isFinite(m) ? m : 0));
  const news = s => here(s).filter(w => !pops.has(w) && fresh.includes(w.dataset.id)).sort((a, b) => fresh.indexOf(a.dataset.id) - fresh.indexOf(b.dataset.id));
  const due = s => { const m = lap(); return here(s).filter(w => times(w) <= m && !pops.has(w) && !fresh.includes(w.dataset.id)).map(w => [Math.random(), w]).sort((a, b) => a[0] - b[0]).map(a => a[1]); };
  const rushing = () => { while (came.length && performance.now() - came[0] > 30000 * PACE) came.shift(); return fresh.length > 1 || came.length > 2; };      // 학생이 몰리는 중인가

  /* ---------- 왼쪽 칸 ---------- */
  function head() {
    const h = $('h2');
    h.textContent = store.title;
    for (let n = 60; n >= 26; n -= 2) { h.style.fontSize = `calc(var(--u)*${n})`; if (h.scrollWidth <= h.clientWidth && h.offsetHeight <= root.clientHeight * .14) break; }
  }
  const line = () => { $('.how').innerHTML = store.online ? '응원 메시지를 남기면<br>창 하나가 켜져요' : '인터넷이 끊겼어요<br>다시 잇는 중이에요'; };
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
    skin.trim($('.trim'), w - g.w);
    head();
    fill();
  }
  const name = n => String(n + 1).padStart(2, '0');
  function section(no) {
    const el = tag('div', 'sec'), rooms = shuffle(ROOMS, no + 3), per = g.cols * ROWS, first = g.cols + (g.cols >> 1);
    const wins = Array.from({ length: per }, (_, i) => {
      const win = tag('div', 'win'), r = Math.floor(i / g.cols), c = i % g.cols, [x, y, w, h] = skin.glass(r, c), room = name(rooms[i < ROOMS ? i : (i + 3) % ROOMS]);      // 방이 모자라 다시 쓸 때는 세 칸 비켜서, 좌우를 뒤집어
      win.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${h}px;--room:url(rooms/r${room}.webp);--dim:url(rooms/d${room}.webp);--lift:url(rooms/l${room}.webp);--flip:${i >= ROOMS ? -1 : 1}`;
      win.spot = [r, c];
      win.onclick = () => { if (win.dataset.on) { want = win; nudge(); } };
      return win;
    });
    const face = tag('canvas', 'face');
    el.append(...wins, face, ...skin.lamps.map(url => { const e = tag('div', 'bulbs'); e.style.backgroundImage = `url(${url})`; return e; }));
    el.hidden = true;
    build.append(el);
    return { el, wins, face, order: [first, ...shuffle(per, no + 1).filter(i => i !== first)] };      // 첫 글은 가운데 창에
  }
  // 거리 · 지붕: 그림 한 장과, 따로 깜빡이는 작은 불빛 두 겹
  function scene(kind) {
    const el = tag('div', 'sec scene'), pic = n => Object.assign(tag('img'), { src: `img/${kind}${n}.webp`, alt: '' });
    el.append(pic(''), pic(1), pic(2));
    if (kind === 'street') el.append(skin.band(tag('canvas', 'band')));
    el.hidden = true;
    build.append(el);
    return { el, kind };
  }
  const paint = (s, cv = s.face) => skin.draw(cv, s.wins.filter(w => w.dataset.on).map(w => [...w.spot, w.dataset.bg]));
  const home = win => floors.find(s => s.wins.includes(win));
  // 아직 안 켜진 창 하나. 다 켜졌으면 아래층을 새로 짓는다
  function empty() {
    for (const s of floors) { const i = s.order.find(i => !s.wins[i].dataset.id); if (i !== undefined) return s.wins[i]; }
    floors.push(section(floors.length));
    return empty();
  }
  // 창 안에 글을 넣는다. 확인을 기다리는 글은 자리만 희미하게
  const lit = (card, from) => { card.querySelector('.bg').after(tag('div', 'lamp'), tag('div', 'lamp')); for (const v of ['--dim', '--lift', '--flip']) card.style.setProperty(v, from.style.getPropertyValue(v)); return card; };      // 글 배경의 색이 조명이 되어 그 방을 물들인다
  function enter(win, p) {
    const s = lit(renderStory(p), win);
    s.dataset.id = p.id;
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
    const at = floors.indexOf(cur);
    for (const p of pops.values()) p.close();
    pops.clear();
    for (const e of [build, focus, layer]) e.replaceChildren();
    queue.length = fresh.length = 0;
    shown = null;
    floors = [section(0)];
    [roof, street] = [scene('roof'), scene('street')];
    const on = store.all().filter(p => p.st === 'on').map(p => p.id), m = low(on);
    on.forEach(id => join(id, m));
    for (const p of store.all()) if (p.st !== 'off') enter(empty(), p);
    cur = floors[clamp(at, 0, floors.length - 1)];
    cur.el.hidden = false;
    paint(cur);
    tally();
    nudge();
  }

  /* ---------- 카메라 ---------- */
  const hold = ms => new Promise(r => { const t = setTimeout(end, ms * PACE); function end() { clearTimeout(t); wake = null; r(); } wake = end; });
  function nudge() { cut = true; wake?.(); }                // 새 글이 왔거나 화면을 눌렀다: 보여 주던 것을 그만 본다
  const path = () => [roof, ...floors, street];

  // 위나 아래 칸으로. 내려갈 때는 크레딧과 같은 쪽으로 건물이 올라간다
  async function go(b) {
    const a = cur;
    if (a === b || !b) return;
    const d = path().indexOf(b) < path().indexOf(a) ? -100 : 100;
    cur = b;
    root.classList.toggle('top', b === roof);                // 지붕에는 썰매가 내려앉아 있으니 날던 썰매는 감춘다
    b.el.style.transform = `translateY(${d}%)`;                // 화면 밖에서 먼저 펼쳐 두고 움직인다(느린 PC 에서 멈칫하지 않게)
    b.el.hidden = false;
    if (b.wins) paint(b);
    await nap(120);
    await ready();
    await Promise.all([anim(a.el, [{ transform: 'none' }, { transform: `translateY(${-d}%)` }], T.floor), anim(b.el, [{ transform: `translateY(${d}%)` }, { transform: 'none' }], T.floor)]);
    a.el.hidden = true;
    if (a.face) a.face.width = 0;                            // 안 보이는 층의 겉면은 비워 둔다
    b.el.style.transform = '';
    still(a.el, b.el);
  }
  // 형광등처럼 몇 번 깜빡이고 켜진다
  async function flick(win) {
    const s = home(win), next = tag('canvas', 'face'), o = [0, .75, .08, .55, .2, 1, .82, 1], at = [0, .08, .16, .3, .4, .56, .72, 1], k = o.map((opacity, i) => ({ opacity, offset: at[i] }));
    paint(s, next);                                          // 이 창까지 켜진 겉면을 위에 겹쳐 함께 깜빡인 뒤 바꿔 끼운다
    s.face.after(next);
    tally();
    await Promise.all([anim(win.querySelector('.story'), k, T.lamp, 'linear', { fill: 'backwards' }), anim(next, k, T.lamp, 'linear')]);
    if (!s.el.isConnected) return;
    const last = [...s.el.querySelectorAll('.face')].at(-1);
    if (last === next) { s.el.querySelectorAll('.face').forEach(f => f !== next && f.remove()); s.face = next; still(next); }
  }
  // 한 창으로 다가가 쓴 순서대로 다시 보여 주고 물러난다
  async function near(win, p, title, note, no = '') {
    const mine = era, s = home(win), { w: W, h: H, u } = g;
    if (s !== cur) await go(s);
    if (mine !== era) return;
    shown = p.id;
    count(p.id);
    cut = queue.length > 0;
    const [x, y, w, h] = skin.glass(...win.spot), k = H * .85 / h, wx = x + w / 2, wy = y + h / 2;
    const tx = clamp(W * .56 - k * wx, W - k * W, 0), ty = clamp(H / 2 - k * wy, H - k * (H + g.out), k * g.out), cx = tx + k * wx, cy = ty + k * wy;
    // 이름은 카드 왼쪽에, 왼쪽이 좁으면 오른쪽에
    const left = cx > W * .4, wide = (left ? cx : W - cx) - k * w / 2 - 118 * u, card = lit(renderStory({ ...p, name: '' }), win), say = tag('div', 'say', ...[['i', no], ['b', title], ['span', note]].map(([t, v]) => tag(t, '', v)));
    const place = (el, m) => Object.assign(el.style, { left: cx - k * w / 2 - m + 'px', top: cy - k * h / 2 - m + 'px', width: k * w + 2 * m + 'px', height: k * h + 2 * m + 'px' });
    place(card, 0);
    place(shade, 1570 * u);                                  // 창틀과 바로 곁(70)은 남기고 그 바깥부터 부드럽게 어두워진다(그늘 두께 1500 은 style.css)
    say.style.cssText = `${left ? 'right' : 'left'}:${(left ? W - cx : cx) + k * w / 2 + 58 * u}px;width:${wide}px;text-align:${left ? 'right' : 'left'};--s:${Math.min(88 * u, ...title.split('\n').map(l => wide / (l.length * .93 + .1)))}px`;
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
  const close = (win, isNew) => { const p = get(win.dataset.id); return p?.st === 'on' && home(win) ? near(win, p, p.name, isNew ? '님이 방금 남겼어요' : clock(p.at) + '에 남긴 메시지', p.no) : null; };

  /* ---------- 창이 제자리에서 앞으로 나오기 ---------- */
  function area(win) {                                        // 나왔을 때 차지할 자리(이름표까지). 건물 밖으로 나가지 않게
    const [x, y, w, h] = skin.glass(...win.spot), { u } = g, W = w * POP, H = h * POP, tall = H + 64 * u, m = 18 * u;
    return { x: clamp(x + w / 2 - W / 2, m, g.w - W - m), y: clamp(y + h / 2 - tall / 2, m, g.h - tall - m), W, H, tall };
  }
  const hit = (a, b) => { const m = 12 * g.u; return a.x + a.W + m >= b.x && b.x + b.W + m >= a.x && a.y + a.tall + m >= b.y && b.y + b.tall + m >= a.y; };      // 두 자리가 겹치나
  const clash = win => { const a = area(win); return [...pops.values()].filter(p => hit(a, p.at)); }, fits = win => !clash(win).length;      // clash: 이 창이 나오려면 비켜야 하는 창들
  function pop(win) {
    const p = get(win.dataset.id), at = area(win), [x, y] = skin.glass(...win.spot), i = fresh.indexOf(p.id), isNew = i >= 0, { u } = g;
    if (isNew) fresh.splice(i, 1);
    count(p.id);
    const card = lit(renderStory({ ...p, name: '' }), win), plate = tag('div', 'plate', tag('i', '', p.no ?? ''), tag('b', '', p.name), tag('span', '', isNew ? '방금' : clock(p.at))), el = tag('div', 'pop' + (isNew ? ' new' : ''), card, plate);
    el.style.cssText = `left:${at.x}px;top:${at.y}px;width:${at.W}px;--h:${at.H}px;--n:${Math.max(3, p.name.length)}`;
    el.onclick = () => { want = win; nudge(); };
    let close, live = true;
    const shut = new Promise(r => { close = r; }), from = `translate(${x - at.x}px,${y - at.y}px) scale(${1 / POP})`, mine = era;
    const me = { at, isNew, id: p.id, since: performance.now(), close: () => { live = false; close(); } };
    pops.set(win, me);
    layer.append(el);
    me.done = (async () => {
      anim(plate, [{ opacity: 0 }, { opacity: 0, offset: .55 }, { opacity: 1 }], 760, 'ease-out');
      await anim(el, [{ transform: from, boxShadow: '0 0 0 0 #0000' }, { transform: 'none' }], 660, 'cubic-bezier(.2,1.14,.34,1)');
      if (PACE === 1 && live) replay(card, p);
      await Promise.race([shut, nap(T.pop)]);
      if (mine === era && el.isConnected) { anim(plate, [{ opacity: 1 }, { opacity: 0 }], 160, 'ease-in'); await anim(el, win.dataset.on ? [{ transform: 'none' }, { transform: from }] : [{ opacity: 1 }, { opacity: 0 }], 460); }
      el.remove();
      if (pops.get(win) === me) pops.delete(win);
    })();
  }
  const settle = now => { if (now) pops.forEach(p => p.close()); return Promise.all([...pops.values()].map(p => p.done)); };
  // 다음에 나올 창: 새 글이 먼저지만 자리 하나는 먼저 쓴 글 몫으로 남긴다(새 글이 셋 넘게 밀리면 그 자리도 쓴다). 먼저 쓴 글은 이번 바퀴에 아직 안 나온 것만
  const open = s => [...pops.values()].filter(p => p.isNew).length < (news(s).length > 2 ? 3 : 2), oldest = () => [...pops.values()].find(p => !p.isNew);      // open: 새 글이 나올 자리가 남았나
  // 새 글이 나오려면 들여보내야 하는 먼저 쓴 글들. 새 글끼리 겹쳐 기다리는 것이면 null
  const inWay = s => { const l = open(s) && news(s).map(clash).filter(c => c.every(p => !p.isNew)).sort((a, b) => a.length - b.length)[0]; return l ? l.length ? l : [oldest()].filter(Boolean) : null; };
  const pick = s => (!open(s) ? [...due(s), ...news(s)] : inWay(s) ? news(s) : due(s)).find(fits);

  /* ---------- 새 글 ---------- */
  // 지금 보이는 층에 자리를 잡는다. 빈 창이 없으면 가장 많이 나온 글을 다른 층으로 옮기고 그 창을 쓴다.
  // 나와 있는 창이나 기다리는 새 글과 떨어져 있어 바로 앞으로 나올 수 있는 창부터(가장 먼저 나온 창은 곧 들여보내니 빼고 본다)
  function seat(s) {
    const old = oldest(), busy = [...pops.values()].filter(p => p !== old).map(p => p.at).concat(news(s).map(area)), all = s.order.map(i => s.wins[i]);
    const roomy = l => l.map(w => [busy.filter(b => hit(area(w), b)).length, w]).sort((a, b) => a[0] - b[0])[0]?.[1], bare = roomy(all.filter(w => !w.dataset.id));
    if (bare) return bare;
    const win = roomy(all.filter(w => !pops.has(w) && !fresh.includes(w.dataset.id)).sort((a, b) => times(b) - times(a))) ?? all.find(w => !pops.has(w)), p = get(win.dataset.id), to = empty();
    if (p) enter(to, p);
    leave(win);
    return win;
  }
  async function light(s) {
    const mine = era;
    while (queue.length && mine === era) {
      const p = get(queue.shift()), was = p && wins().find(w => w.dataset.id === p.id);
      if (p?.st !== 'on' || was?.dataset.on) continue;
      if (was && home(was) !== s) leave(was);
      const win = was && home(was) === s ? was : seat(s);
      join(p.id, lap());
      enter(win, p);
      const on = flick(win);
      came.push(performance.now());
      if (here(s).length < 3 && !queue.length) { await on; if (mine === era) await close(win, true); } else { fresh.push(p.id); await nap(queue.length ? T.burst : 420); }      // 글이 두어 개뿐일 때는 다가가서 크게
    }
  }

  /* ---------- 아직 글이 없을 때: 본보기 창이 켜졌다 꺼진다 ---------- */
  let turn = 0;
  async function demo() {
    const mine = era, s = floors[0], win = s.wins[s.order[turn % s.order.length]], p = { ...FAN[turn % FAN.length], id: 'demo', name: '', st: 'on' };
    await hold(T.dark);
    if (queue.length || want || step || mine !== era) return;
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
  // 한 층에 머무는 동안: 이번 바퀴에 아직 안 나온 창들이 번갈아 앞으로 나오고, 한가하면 이따금 한 창으로 다가간다. 다 나온 층은 잠깐 보고 지나간다.
  // 새 글은 언제 와도 이 층에 바로 켜고, 앞자리가 차 있으면 먼저 나온 창을 들여보내고 앞으로 낸다
  async function stay(s) {
    const mine = era, t0 = performance.now(), off = () => mine !== era || want || step;
    let next = t0 + 900 * PACE;
    while (!off()) {
      if (queue.length) { await light(s); next = 0; continue; }
      const now = performance.now(), past = (now - t0) / PACE, n = floors.length, on = here(s), left = due(s), waiting = news(s).length;
      if (!waiting && (past > 40000 || !on.length || (n > 1 && past > 7000 && !left.length))) {      // 다 봤으면 나와 있는 창이 들어가기를 기다렸다 다음 칸으로
        if (!pops.size) break;
        await hold(160);
        continue;
      }
      if (n < 2 && on.length < 3) {                             // 온 글이 두어 개뿐이면 하나씩 다가가 보여 준다
        await hold(T.wide);
        if (off() || queue.length) continue;
        await close(on.sort((a, b) => times(a) - times(b))[0]);
        continue;
      }
      if (left.length && !waiting && past > 12000 && !rushing() && now - zoomAt > (30000 + 10000 * n) * PACE) {      // 글이 많을수록 드물게
        while (pops.size && !off() && !queue.length) await hold(160);
        if (off() || queue.length) continue;
        await nap(700);
        const win = due(s)[0];
        if (win) await close(win);
        zoomAt = performance.now();
        next = zoomAt + 1300 * PACE;
        continue;
      }
      const more = rushing() || n > 2;                          // 몰리거나 층이 많으면 한 번에 세 창까지
      if (now >= next) {
        const win = pops.size < (more ? 3 : 2) ? pick(s) : null;
        if (win) { pop(win); next = now + (more ? 900 : 2600) * PACE; } else { const l = inWay(s); if (l?.every(p => now - p.since > 3000 * PACE)) l.forEach(p => p.close()); }      // 들여보내더라도 3초는 보인 다음에
      }
      await hold(160);
    }
    await settle(off());
  }
  // 다음 칸: 아래로 내려가 거리까지, 다시 올라가 지붕까지. 몰릴 때는 거리와 지붕을 건너뛴다
  function ahead() {
    const p = rushing() || queue.length ? floors : path(), i = p.indexOf(cur);
    if (i < 0) return cur === roof ? floors[0] : floors.at(-1);
    if (p.length < 2) return null;
    if (!p[i + dir]) dir = -dir;
    return p[i + dir];
  }
  async function run() {
    for (let shows = 0; ;) {
      const mine = era;
      if (!cur) { await hold(500); continue; }
      if (want) { const win = want; want = null; await settle(true); await close(win); continue; }
      if (step) { const p = path(), to = p[p.indexOf(cur) + step]; dir = step; step = 0; await settle(true); await go(to); continue; }
      if (!cur.wins) { await hold(T.view); if (mine === era && !want && !step) await go(ahead()); continue; }
      if (!here(cur).length && floors.length === 1 && !queue.length) { if (shows++ % 3 < 2) { await demo(); continue; } } else await stay(cur);
      if (mine === era && !want && !step) { const to = ahead(); if (to) await go(to); }
    }
  }

  // 이따금 산타 썰매가 왼쪽 하늘에서 나타나 건물 앞을 지나 멀어진다
  async function fly() {
    const s = $('.sleigh');
    for (let first = true; ; first = false) {
      await nap(first ? 16000 : 60000 + Math.random() * 50000);
      while (document.hidden || focus.firstChild || !g || cur === roof) await nap(600);        // 한 창을 크게 보거나 썰매가 지붕에 있는 동안에는 기다린다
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
    if (d && path()[path().indexOf(cur) + d]) step = d;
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
    if (p.st === 'wait') { if (!win) enter(empty(), p); return; }
    if (!win) return;
    if (fresh.includes(p.id)) fresh.splice(fresh.indexOf(p.id), 1);
    pops.get(win)?.close();                                   // 가린 글: 나와 있으면 거두고, 창을 끈다
    leave(win);
    if (home(win) === cur) paint(cur);
    tally();
    if (shown === p.id) nudge();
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
