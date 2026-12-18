// 교실 앞 화면(전자칠판 · 빔프로젝터): 스토리로 가득 찬 전지가 한 장씩 저절로 넘어간다.
// 새 글이 오면 가운데에 크게 띄워 쓴 순서대로 보여 준 뒤, 마지막 전지의 제자리로 보낸다.
import { BGS, renderStory, replay } from './story.js';
import { store } from './store.js';

const DWELL = 9000;        // 전지 한 장을 보여 주는 시간
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = ms => new Promise(r => setTimeout(r, calm ? Math.min(ms, 60) : ms));

export function mountWall(root, { qr }) {
  root.classList.add('wall');
  root.innerHTML = `
    <aside class="rail">
      <h2></h2>
      <p>응원하는 말이나<br>소감을 남겨 주세요</p>
      <div class="qr">${qr}</div>
      <p class="scan"></p>
    </aside>
    <div class="sheets"></div>
    <div class="bars"></div>
    <div class="spot"><div class="say"></div><div class="big"></div></div>`;
  const $ = s => root.querySelector(s);
  const sheets = $('.sheets'), bars = $('.bars'), spot = $('.spot');
  let cols = 5, per = 7, pages = [], cur = 0, timer = 0, busy = false, open = null;
  const queue = [];

  // 제목은 왼쪽 칸에 들어갈 때까지 줄인다
  function head() {
    const h = $('h2');
    h.textContent = store.title;
    for (let n = 66; n >= 26; n -= 2) { h.style.fontSize = `calc(var(--u)*${n})`; if (h.scrollWidth <= h.clientWidth && h.offsetHeight <= root.clientHeight * .24) break; }
  }
  const line = () => { $('.scan').innerHTML = store.online ? '휴대폰으로 찍으면<br>바로 쓸 수 있어요' : '인터넷이 끊겼어요<br>다시 잇는 중이에요'; };

  /* ---------- 전지 짜기 ---------- */
  function layout() {
    const w = root.clientWidth, h = root.clientHeight;
    if (!w || !h) return;
    const gap = Math.max(2, Math.round(h * .0065)), th = (h - gap) / 2, tw = th * 7 / 12;
    cols = Math.max(2, Math.floor((w * .845 + gap) / (tw + gap)));
    per = 1 + (cols - 2) * 2;
    for (const [k, v] of Object.entries({ '--gap': gap, '--th': th, '--tw': tw, '--rail': w - cols * (tw + gap) + gap, '--u': h / 1080 })) root.style.setProperty(k, v + 'px');
    root.style.setProperty('--cols', cols);
    head();
    build();
  }
  // 전지마다 큰 자리가 왼쪽 · 오른쪽 · 가운데로 옮겨 다닌다
  function cells(n) {
    const big = [1, cols - 1, 2][n % 3], rest = [];
    for (let r = 1; r < 3; r++) for (let c = 1; c <= cols; c++) if (c !== big && c !== big + 1) rest.push(`${r}/${c}`);
    return [`1/${big}/3/${big + 2}`, ...rest];
  }
  function tile(p, area) {
    const el = renderStory(p);
    el.style.gridArea = area;
    el.dataset.id = p.id;
    el.classList.toggle('large', area.length > 4);
    el.classList.toggle('veil', p.st === 'wait');
    el.onclick = () => look(p.id);
    return el;
  }
  function fill(page) {
    page.el.querySelectorAll('.empty').forEach(e => e.remove());
    page.areas.slice(page.n).forEach((a, i) => {
      const e = document.createElement('div');
      e.className = 'empty';
      e.style.gridArea = a;
      e.style.setProperty('--bg', BGS[look6[(page.no * 3 + page.n + i) % look6.length]].css);
      if (!i) e.innerHTML = page.no || page.n ? '<span>다음 자리</span>' : '<span>첫 번째 글을<br>기다리고 있어요</span>';
      page.el.append(e);
    });
  }
  function page(n) {
    const el = document.createElement('div');
    el.className = 'page';
    el.hidden = true;
    sheets.append(el);
    return { el, areas: cells(n), n: 0, no: n };
  }
  const look6 = ['snow', 'dusk', 'sky', 'berry', 'board', 'butter', 'night', 'velvet', 'sea', 'sunset', 'leaf', 'bokeh'];
  const shown = () => store.all().filter(p => p.st !== 'off');
  function build() {
    const all = shown();
    sheets.replaceChildren();
    pages = [];
    for (let i = 0; i === 0 || i * per < all.length; i++) {
      const g = page(i);
      all.slice(i * per, (i + 1) * per).forEach(p => g.el.append(tile(p, g.areas[g.n++])));
      fill(g);
      pages.push(g);
    }
    cur = Math.min(cur, pages.length - 1);
    pages[cur].el.hidden = false;
    arm();
  }
  function append(p) {
    let g = pages[pages.length - 1];
    if (g.n >= per) { g = page(pages.length); pages.push(g); }
    const el = tile(p, g.areas[g.n++]);
    g.el.append(el);
    fill(g);
    return el;
  }

  /* ---------- 저절로 넘기기 ---------- */
  function arm() {
    clearTimeout(timer);
    const many = pages.length > 1, few = pages.length <= 24;
    bars.hidden = !many;
    bars.innerHTML = (few ? pages : [0]).map((_, i) => `<i${few && i < cur ? ' class="full"' : ''}><b></b></i>`).join('') + (few ? '' : `<span>${cur + 1} / ${pages.length}</span>`);
    if (!many || busy || open) return;
    bars.children[few ? cur : 0].firstChild.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: DWELL, fill: 'forwards' });
    timer = setTimeout(() => go((cur + 1) % pages.length), DWELL);
  }
  function go(i, now) {
    const a = pages[cur], b = pages[i];
    if (a === b) return arm();
    cur = i;
    b.el.hidden = false;
    if (now || calm) a.el.hidden = true;
    else {
      const o = { duration: 1150, easing: 'cubic-bezier(.74,0,.2,1)' };
      a.el.animate([{ transform: 'none' }, { transform: 'translateX(-100%)' }], o).onfinish = () => { if (pages[cur] !== a) a.el.hidden = true; };
      b.el.animate([{ transform: 'translateX(100%)' }, { transform: 'none' }], o);
    }
    arm();
  }

  /* ---------- 새 글을 크게 보여 주기 ---------- */
  async function arrivals() {
    if (busy) return;
    busy = true;
    close();
    clearTimeout(timer);
    while (queue.length) {
      const fast = queue.length > 4;                                  // 몰리면 빨리 넘긴다
      const { id } = queue.shift(), p = store.all().find(x => x.id === id);
      if (p?.st !== 'on') continue;
      const card = renderStory(p);
      $('.big').replaceChildren(card);
      $('.say').textContent = '';
      $('.say').append(Object.assign(document.createElement('b'), { textContent: p.name }), ' 님이 방금 남겼어요');
      spot.classList.add('on');
      card.animate([{ transform: 'translateY(60%) scale(.5) rotate(7deg)', opacity: 0 }, { transform: 'translateY(-2%) scale(1.02) rotate(-.6deg)', opacity: 1, offset: .75 }, { transform: 'none' }], { duration: calm ? 0 : 720, easing: 'cubic-bezier(.2,.8,.3,1)' });
      await (fast ? wait(900) : replay(card, p, calm));
      await wait(fast ? 500 : queue.length > 2 ? 900 : queue.length ? 1800 : 3600);
      const old = sheets.querySelector(`[data-id="${p.id}"]`);      // 확인을 기다리며 자리만 잡고 있던 글
      const el = old ? tile(p, old.style.gridArea) : append(p);
      old?.replaceWith(el);
      el.style.visibility = 'hidden';
      go(pages.findIndex(g => g.el.contains(el)), true);
      const a = card.getBoundingClientRect(), b = el.getBoundingClientRect();
      spot.classList.remove('on');
      await card.animate([{ transform: 'none' }, { transform: `translate(${b.x + b.width / 2 - a.x - a.width / 2}px,${b.y + b.height / 2 - a.y - a.height / 2}px) scale(${b.width / a.width})` }], { duration: calm ? 0 : 760, easing: 'cubic-bezier(.6,0,.15,1)', fill: 'forwards' }).finished;
      el.style.visibility = '';
      $('.big').replaceChildren();
      if (queue.length) await wait(350);
    }
    busy = false;
    arm();
  }

  /* ---------- 눌러서 크게 보기(← → 로 앞뒤) ---------- */
  function look(id) {
    if (busy) return;
    const p = store.all().find(x => x.id === id);
    if (!p || p.st !== 'on') return;
    open = id;
    $('.say').textContent = '';
    $('.big').replaceChildren(renderStory(p));
    spot.classList.add('on');
    clearTimeout(timer);
    bars.getAnimations({ subtree: true }).forEach(a => a.cancel());
    timer = setTimeout(close, 15000);
  }
  function close() {
    if (!open) return;
    open = null;
    spot.classList.remove('on');
    $('.big').replaceChildren();
    arm();
  }
  spot.onclick = close;
  addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (e.key === 'Escape') return close();
    if (!d || busy || /INPUT|TEXTAREA/.test(e.target.tagName) || e.target.isContentEditable) return;
    if (!open) return go((cur + d + pages.length) % pages.length);
    const on = shown().filter(p => p.st === 'on'), i = on.findIndex(p => p.id === open);
    look(on[(i + d + on.length) % on.length].id);
  });

  let soon = 0;
  store.on((type, p) => {
    if (type === 'set') return head();
    if (type === 'line' || type === 'denied') return line();
    if (type === 'old' || type === 'ready') { clearTimeout(soon); soon = setTimeout(build, 60); return; }
    if (p.st === 'on') { queue.push(p); arrivals(); } else if (type === 'new' && p.st === 'wait') { append(p); arm(); } else if (type === 'change') build();
  });
  line();
  new ResizeObserver(layout).observe(root);
  return { go, get pages() { return pages.length; }, get cur() { return cur; } };
}
