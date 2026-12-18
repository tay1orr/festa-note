// 학생 휴대폰 화면: 학번 · 이름 → 스토리 꾸미기 → 올림
import { BGS, BRUSH, COLORS, FONTS, H, TABS, W, WORDS, addInk, itemEl, moveItem, paintBg, renderStory, shapePic, styleText } from './story.js';
import { booth, fromFile } from './photo.js';

const MAX = 60;
const HELP = '손가락으로 옮기고,<br>두 손가락으로 키우고 돌려요';
const WHY = {
  net: '인터넷이 불안정해요.<br>다시 눌러 주세요', busy: '지금 많이 몰렸어요.<br>잠시 뒤 다시 눌러 주세요', many: '한 사람이 열다섯 장까지<br>남길 수 있어요',
  big: '그림이 너무 많아요.<br>조금 지우고 눌러 주세요', photo: '이 사진은 열 수 없어요.<br>다른 사진을 골라 주세요', camera: '카메라를 열 수 없어요.<br>앨범에서 골라 주세요', bad: '학번과 이름을<br>다시 확인해 주세요', book: '지금은 받지 않아요.<br>부스에 물어봐 주세요',
};
const IDEAS = ['만드느라 고생했어요', '설명이 친절했어요', '작품이 정말 멋졌어요', '제일 재밌는 부스였어요', '내년에도 꼭 해 주세요', '다음 작품도 기대할게요'];
const SHAPES = ['꽉 차게', '폴라로이드', '동그라미', '하트', '네모'];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICON = {
  pen: icon('<path d="M3 15c3-8 6-11 8-10 3 2-6 12-3 13s6-8 9-7c2 1-2 6 0 7 1 .6 2.5-.5 4-2"/>'),
  sticker: icon('<path d="M20 12.5V7a3 3 0 0 0-3-3H7a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h5.5zM20 12.5h-4.5a3 3 0 0 0-3 3V20"/><path d="M8.7 9.5v.1M14.8 9.5v.1M8.5 13c.8 1.2 1.9 1.7 3.2 1.7"/>'),
  photo: icon('<path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.7l1.3-2h5l1.3 2h1.7A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5z"/><circle cx="12" cy="12.5" r="3.4"/>'),
  undo: icon('<path d="M8 5 4 9l4 4M4 9h10a5.5 5.5 0 0 1 0 11H9"/>'),
  trash: icon('<path d="M5 7h14M10 7V4.5h4V7M7 7l1 12.5h8L17 7M10.5 11v5M13.5 11v5"/>'),
  left: icon('<path d="M4 6h16M4 12h10M4 18h13"/>'), center: icon('<path d="M4 6h16M7 12h10M5.5 18h13"/>'), right: icon('<path d="M4 6h16M10 12h10M7 18h13"/>'),
  b0: icon('<path d="m7 18 5-12 5 12M8.7 14h6.6"/>'),
  b1: icon('<rect x="2.5" y="2.5" width="19" height="19" rx="4" fill="currentColor"/><path d="m7.5 17.5 4.5-11 4.5 11M9.1 13.8h5.8" stroke="#000"/>'),
  b2: icon('<rect x="2.5" y="2.5" width="19" height="19" rx="4"/><path d="m7.5 17.5 4.5-11 4.5 11M9.1 13.8h5.8"/>'),
  b3: icon('<path d="m6 18.5 6-14 6 14M8 14h8" stroke-width="5.5"/><path d="m6 18.5 6-14 6 14M8 14h8" stroke="#000" stroke-width="1.8"/>'),
  b4: icon('<path d="m8 20 5-12 5 12M9.7 16h6.6" opacity=".45"/><path d="m6 18 5-12 5 12M7.7 14h6.6"/>'),
  q0: icon('<path d="M4 20c1-4 2-5 4-7l9-9 3 3-9 9c-2 2-3 3-7 4z"/>'),
  q1: icon('<path d="M4 20h7M7 16l-1.5-1.5L14 5l5 5-9.5 8.5L8 17z"/>'),
  q2: icon('<path d="M4 20c1-4 2-5 4-7l7-7 3 3-7 7c-2 2-3 3-7 4z"/><path d="M19 2v3M17.5 3.5h3M21 12v2M20 13h2M9 3v2M8 4h2"/>'),
  q3: icon('<path d="M3 18a9 9 0 0 1 18 0" stroke="#ff6b6b"/><path d="M6.2 18a5.8 5.8 0 0 1 11.6 0" stroke="#ffd84d"/><path d="M9.4 18a2.6 2.6 0 0 1 5.2 0" stroke="#5ab8ff"/>'),
  q4: icon('<path d="M12 19.5C5 14.5 3.5 11.5 3.5 9A4.3 4.3 0 0 1 12 7.6 4.3 4.3 0 0 1 20.5 9c0 2.5-1.5 5.5-8.5 10.5z"/>'),
  q5: icon('<path d="m12 3.5 2.6 5.5 6 .8-4.4 4.2 1.1 6L12 17.1 6.7 20l1.1-6L3.4 9.8l6-.8z"/>'),
  q6: icon('<path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5"/>'),
  qx: icon('<path d="m8.5 19.5-5-5a1.5 1.5 0 0 1 0-2.1l8.4-8.4a1.5 1.5 0 0 1 2.1 0l6 6a1.5 1.5 0 0 1 0 2.1l-7.4 7.4zM8.5 19.5H20M8 8.5l8 8"/>'),
};
const dots = `<div class="dots">${COLORS.map(([n, c], i) => `<button data-c="${i}" style="--c:${c}" aria-label="${n}"></button>`).join('')}</div>`;

// send(글) 은 { ok, st, why } 를 돌려준다. room 은 쓰던 글을 따로 적어 두는 이름표다.
export function mountWrite(root, { fan = [], send, room = '' }) {
  root.classList.add('app');
  root.innerHTML = `
  <section class="enter">
    <div class="fan"></div>
    <form autocomplete="off">
      <h2>응원 한마디, 체험 소감<br>남기고 가세요</h2>
      <label>학번<input id="w-no" inputmode="numeric" maxlength="5" placeholder="다섯 자리 숫자"></label>
      <label>이름<input id="w-name" maxlength="10" placeholder="이름"></label>
      <button class="big">시작하기</button>
      <p>학번과 이름이 글과 함께 앞 화면에 나와요</p>
    </form>
  </section>
  <section class="edit" hidden>
    <div class="box"><div class="canvas">
      <div class="ph"><b>응원하는 말이나<br>소감을 남겨 주세요</b><span>탭해서 글쓰기</span></div>
      <i class="guide v"></i><i class="guide h"></i>
      <div class="top idle">
        <button class="round me" aria-label="학번과 이름 고치기">${icon('<path d="M14.5 5.5 8 12l6.5 6.5"/>')}</button>
        <button class="round" data-go="text" aria-label="글자">가</button>
        <button class="round" data-go="draw" aria-label="그리기">${ICON.pen}</button>
        <button class="round" data-go="sticker" aria-label="스티커">${ICON.sticker}</button>
        <button class="round" data-go="photo" aria-label="사진">${ICON.photo}</button>
        <button class="round" data-go="bg" aria-label="배경"><i></i></button>
      </div>
      <div class="top drawing">
        <button class="round undo" aria-label="되돌리기">${ICON.undo}</button>
        <div class="seg">${[...BRUSH.entries(), ['x', '지우개']].map(([i, n]) => `<button data-q="${i}" aria-label="${n}">${ICON['q' + i]}</button>`).join('')}</div>
        <button class="ok">완료</button>
      </div>
      <div class="bin">${ICON.trash}</div>
      <i class="tip"></i>
    </div></div>
    <div class="bar">
      <div class="idle"><span class="help">${HELP}</span><button class="post"><b>붙이기</b>${icon('<path d="M5 12h13M12.5 6l6 6-6 6"/>')}</button></div>
      <div class="drawing">${dots}</div>
      <div class="bgs">${Object.entries(BGS).map(([k, b]) => `<button data-bg="${k}" style="--bg:${b.css.replace(/"/g, "'")}" aria-label="${b.name}"></button>`).join('')}</div>
    </div>
    <div class="typing" hidden>
      <div class="tbar">
        <button class="round" data-t="a" aria-label="줄 맞춤"></button><button class="round" data-t="b" aria-label="글자 배경"></button>
        <button class="ok">완료</button>
      </div>
      <div class="fonts">${FONTS.map(([n, f, w], i) => `<button data-f="${i}" style="font-family:${f.replace(/"/g, "'")};font-weight:${w}">${n}</button>`).join('')}</div>
      ${dots}
      <div class="ideas"><span>이런 말은 어때요?</span>${IDEAS.map(t => `<button>${t}</button>`).join('')}</div>
      <div class="field"><div class="t"><span contenteditable="true" role="textbox" aria-label="쓸 글" spellcheck="false"></span></div></div>
    </div>
    <div class="size" aria-hidden="true"><i></i></div>
    <div class="sheet" data-for="sticker" hidden><div class="grab"></div><div class="tabs">${TABS.map((t, i) => t.list.length ? `<button data-tab="${i}">${t.name}</button>` : '').join('')}</div><div class="grid"></div></div>
    <div class="sheet low" data-for="photo" hidden><div class="grab"></div>
      <div class="shapes"><b>사진 모양</b><div>${SHAPES.map((n, i) => `<button data-f="${i}">${n}</button>`).join('')}</div></div>
      <div class="pick3">
        <label>${ICON.photo}<b>사진 찍기</b><input type="file" accept="image/*" capture="environment"></label>
        <label>${icon('<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><path d="m4 16 4.5-4.5 4 4 2.5-2.5 5 5"/><circle cx="15.5" cy="9" r="1.4"/>')}<b>앨범에서 고르기</b><input type="file" accept="image/*"></label>
        <button data-four>${icon('<rect x="5" y="2.5" width="14" height="19" rx="2"/><path d="M8 6h3.2v4.5H8zM12.8 6H16v4.5h-3.2zM8 12.3h3.2v4.5H8zM12.8 12.3H16v4.5h-3.2z"/>')}<b>네 컷 찍기</b></button>
      </div>
      <button class="out">사진 빼기</button>
    </div>
  </section>
  <section class="done" hidden><div class="mini"></div><b class="d1"></b><p class="d2"></p><button class="big again">한 장 더 쓰기</button><button class="swap">다른 친구가 쓰기</button></section>`;

  const $ = s => root.querySelector(s), $$ = s => [...root.querySelectorAll(s)];
  const edit = $('.edit'), canvas = $('.canvas');
  let me = { no: '', name: '' }, S, story, svg, mode = 'idle', busy = false;
  const brush = { q: 0, c: 0, w: 13 };
  const last = { f: 0, c: 0, b: 0, a: 'center', z: 13 };

  /* 손가락으로 그리다 뗀 뒤 0.2초 안의 누름은 크롬이 click 으로 쳐 주지 않아, 손가락은 떼는 순간 바로 받는다 */
  let touched = 0;
  const press = (el, fn) => {
    let down = null;
    el.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
    el.addEventListener('pointerup', e => {
      if (e.pointerType === 'mouse' || el.disabled || !down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 12) return;
      touched = performance.now();
      fn(e);
    });
    el.addEventListener('click', e => { if (performance.now() - touched > 600) fn(e); });
  };

  /* ---------- 학번 · 이름 ---------- */
  $('.fan').append(...fan.map(s => renderStory(s)));
  try { Object.assign(me, JSON.parse(localStorage.getItem('guest') || '{}')); } catch { /* 저장이 막힌 브라우저 */ }
  $('#w-no').value = me.no; $('#w-name').value = me.name;
  $('#w-no').oninput = e => { e.target.value = e.target.value.replace(/\D/g, ''); };
  $('form').onsubmit = e => {
    e.preventDefault();
    const no = $('#w-no'), name = $('#w-name'), bad = no.value.length < 4 ? no : name.value.trim().length < 2 ? name : null;
    $$('.enter label').forEach(l => l.classList.toggle('bad', l.contains(bad)));
    if (bad) return bad.focus();
    me = { no: no.value, name: name.value.trim() };
    try { localStorage.setItem('guest', JSON.stringify(me)); } catch { /* 저장이 막힌 브라우저 */ }
    document.activeElement?.blur();
    S ? fresh(S) : fresh();
    show('edit');
  };
  const show = k => ['enter', 'edit', 'done'].forEach(s => { $('.' + s).hidden = s !== k; });
  press($('.me'), () => { if (!busy) show('enter'); });

  /* ---------- 꾸미는 종이 ---------- */
  const bgKeys = Object.keys(BGS), past = [];                // past: 되돌리기에 쓸 그린 일 · 지운 일
  function fresh(keep) {
    S = keep ?? { bg: bgKeys[Math.floor(Math.random() * 14)], ink: [], items: [] };
    $('.post b').textContent = '붙이기';
    story?.remove();
    story = renderStory({ ...S, ...me, pic: S.photo });
    svg = story.querySelector('.ink');
    canvas.prepend(story);
    canvas.classList.remove('gone');
    past.length = 0;
    busy = false;
    setMode('idle');
  }
  const say = why => { $('.help').innerHTML = why ? WHY[why] ?? WHY.net : HELP; $('.help').classList.toggle('warn', !!why); };
  // 쓰던 글은 이 창에 적어 두어, 다른 앱에 갔다 와서 페이지가 새로 열려도 그대로 있다
  const draft = 'draft:' + room;
  const jot = v => { try { v ? sessionStorage.setItem(draft, JSON.stringify(v)) : sessionStorage.removeItem(draft); } catch { /* 저장이 막힌 브라우저 */ } };
  function refresh() {
    delete S.id;
    say();
    jot({ bg: S.bg, ink: S.ink, items: S.items, photo: S.photo });
    const empty = !S.items.length && !S.ink.length;
    $('.ph').hidden = !empty || mode === 'draw' || mode === 'text';
    $('.ph').style.color = COLORS[BGS[S.bg].ink][1];
    $('.post').disabled = empty;
    $('.undo').disabled = !S.ink.length && !past.length;
    $('[data-go=bg] i').style.background = BGS[S.bg].css;
    $$('.bgs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.bg === S.bg));
    $$('[data-q]').forEach(b => b.setAttribute('aria-pressed', b.dataset.q === String(brush.q)));
    const pic = shot();
    $('.shapes').hidden = $('.out').hidden = !pic;
    $$('.shapes [data-f]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.f === pic?.item.f));
    edit.classList.toggle('erasing', brush.q === 'x');
    $$('.bar [data-c]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.c === brush.c));
  }
  function setMode(m) {
    mode = m;
    edit.dataset.mode = m;
    $$('.sheet').forEach(s => { s.hidden = s.dataset.for !== m; });
    if (m === 'sticker' && !$('.grid').firstChild) tab(0);
    if (m === 'draw') $('.seg [aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    $('.typing').hidden = m !== 'text';
    if (m === 'draw' || m === 'text') placeKnob();
    refresh();
  }
  $$('[data-go]').forEach(b => press(b, () => {
    const m = b.dataset.go;
    if (busy) return;
    if (m === 'text') return write();
    if (m === 'draw' && !S.ink.length && !S.items.length) brush.c = BGS[S.bg].ink;
    setMode(mode === m ? 'idle' : m);
  }));
  $$('[data-bg]').forEach(b => press(b, () => {
    const was = BGS[S.bg].ink;
    S.bg = b.dataset.bg;
    paintBg(story, S.bg);
    const now = BGS[S.bg].ink;      // 배경과 같은 색이 되어 안 보이게 된 글자는 함께 뒤집는다
    if (was !== now) story.querySelectorAll('.it').forEach(el => { const it = el.item; if (it.k === 't' && it.c === was && !it.b) { it.c = now; styleText(el.firstChild, it); } });
    refresh();
  }));

  /* ---------- 옮기기 · 키우기 · 돌리기 ---------- */
  const ptr = new Map();
  let act = null, tap = null, line = null;
  const centre = () => {
    const p = [...ptr.values()].slice(0, 2), q = p[1] ?? p[0];
    return { x: (p[0][0] + q[0]) / 2, y: (p[0][1] + q[1]) / 2, d: Math.hypot(q[0] - p[0][0], q[1] - p[0][1]) || 1, a: Math.atan2(q[1] - p[0][1], q[0] - p[0][0]) * 180 / Math.PI, two: p.length > 1 };
  };
  // 지우개: 닿은 선을 통째로 지운다
  function rub(e) {
    const [x, y] = at(e), near = l => { for (let i = 3; i < l.length; i += 2) if (Math.hypot(l[i] - x, l[i + 1] - y) < 20 + l[2] * .8) return true; return false; };
    for (let i = S.ink.length - 1; i >= 0; i--) if (near(S.ink[i])) { past.push(['-', S.ink[i], i]); svg.children[i].remove(); S.ink.splice(i, 1); }
  }
  function begin(e) {
    if (line) return;
    if (brush.q === 'x') { line = { id: e.pointerId, rub: true }; return rub(e); }
    const l = [brush.q, brush.c, brush.w, ...at(e)];
    S.ink.push(l);
    line = { id: e.pointerId, l, el: addInk(svg, l) };
  }
  const rebase = () => { act.from = centre(); const { x, y, r, s } = act.it; act.was = { x, y, r, s }; };

  canvas.addEventListener('pointerdown', e => {
    if (busy || e.button || e.target.closest('button')) return;
    if (mode === 'sticker' || mode === 'bg' || mode === 'photo') { setMode('idle'); return; }
    e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    if (mode === 'draw') return begin(e);
    ptr.set(e.pointerId, [e.clientX, e.clientY]);
    const el = e.target.closest('.it');
    if (!act && el) {
      act = { el, it: el.item, moved: false };
      if (act.it.k !== 'p') { S.items.push(S.items.splice(S.items.indexOf(act.it), 1)[0]); el.parentNode.append(el); }      // 만진 것이 맨 위로. 사진은 늘 맨 아래
      edit.classList.add('holding');
    } else if (!act && ptr.size === 1) tap = [e.clientX, e.clientY];
    if (act) rebase();
  });
  canvas.addEventListener('pointermove', e => {
    if (line && e.pointerId === line.id) {
      if (line.rub) return rub(e);
      const l = line.l;
      for (const c of e.getCoalescedEvents?.() ?? [e]) { const [x, y] = at(c); if (Math.hypot(x - l[l.length - 2], y - l[l.length - 1]) >= 4) l.push(x, y); }
      return line.el.draw();
    }
    if (!ptr.has(e.pointerId)) return;
    ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (!act) return;
    const n = centre(), { from, was, it } = act, w = canvas.offsetWidth, h = canvas.offsetHeight;
    if (!act.moved && Math.hypot(n.x - from.x, n.y - from.y) < 5 && !n.two) return;
    act.moved = true;
    it.x = clamp(was.x + (n.x - from.x) / w * 100, -5, 105);
    it.y = clamp(was.y + (n.y - from.y) / h * 100, -5, 105);
    if (n.two) {
      it.s = clamp(was.s * n.d / from.d, .25, 8);
      it.r = was.r + n.a - from.a;
      const near = Math.round(it.r / 90) * 90;
      if (Math.abs(it.r - near) < 4) it.r = near;
    }
    const v = Math.abs(it.x - 50) < 1.6, hh = Math.abs(it.y - 50) < 1.1;
    if (v) it.x = 50;
    if (hh) it.y = 50;
    canvas.classList.toggle('snap-v', v);
    canvas.classList.toggle('snap-h', hh);
    const b = $('.bin').getBoundingClientRect();
    act.drop = !n.two && Math.hypot(n.x - b.x - b.width / 2, n.y - b.y - b.height / 2) < 52;
    edit.classList.toggle('dropping', act.drop);
    act.el.classList.toggle('drop', act.drop);
    moveItem(act.el, it);
  });
  const up = e => {
    if (line && e.pointerId === line.id) { if (line.l) past.push(['+', line.l]); line = null; return refresh(); }
    if (!ptr.delete(e.pointerId)) return;
    if (act && ptr.size) return rebase();
    canvas.classList.remove('snap-v', 'snap-h');
    edit.classList.remove('holding', 'dropping');
    if (act) {
      const { it, el, moved, drop } = act;
      act = null;
      if (drop) { S.items.splice(S.items.indexOf(it), 1); el.remove(); if (it.k === 'p') delete S.photo; return refresh(); }
      const tapped = !moved && e.type === 'pointerup';
      if (tapped && it.k === 't') write(el); else if (tapped && it.k === 'p') setMode('photo'); else refresh();
    } else if (tap && e.type === 'pointerup' && Math.hypot(e.clientX - tap[0], e.clientY - tap[1]) < 12) write();
    tap = null;
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('wheel', e => {          // 마우스로 볼 때: 굴리면 커지고, Shift 를 누르고 굴리면 돌아간다
    const el = e.target.closest('.it');
    if (!el || mode !== 'idle') return;
    e.preventDefault();
    const d = e.deltaY || e.deltaX;
    e.shiftKey ? el.item.r += d / 12 : el.item.s = clamp(el.item.s * Math.exp(-d / 900), .25, 8);
    moveItem(el, el.item);
  }, { passive: false });
  const at = e => {
    const r = canvas.getBoundingClientRect();
    return [Math.round((e.clientX - r.left) / r.width * W), Math.round((e.clientY - r.top) / r.height * H)];
  };
  function add(it) {
    it.k === 'p' ? S.items.unshift(it) : S.items.push(it);
    const el = itemEl(it, S.photo);
    story.querySelector(it.k === 'p' ? '.pics' : '.items').append(el);
    el.animate([{ scale: .5, opacity: 0 }, { scale: 1.08, opacity: 1, offset: .7 }, { scale: 1 }], { duration: 260, easing: 'ease-out' });
    refresh();
  }

  /* ---------- 스티커 ---------- */
  function tab(n) {
    const grid = $('.grid'), { name, list } = TABS[n] ?? TABS[0], wide = name === '글자';
    if (!TABS[n]?.list.length) return tab(TABS.findIndex(t => t.list.length));
    $$('[data-tab]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.tab === n));
    $(`[data-tab="${n}"]`)?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
    grid.innerHTML = list.map(s => `<button${wide ? ' class="wide"' : s[0] === 'g' ? ' class="own"' : ''} data-s="${s}" aria-label="스티커"><img src="st/${s}.webp" alt="" draggable="false"></button>`).join('') + (wide ? WORDS.map((w, i) => `<button class="wide" data-w="${i}" aria-label="${w[0]}"></button>`).join('') : '');
    grid.querySelectorAll('[data-w]').forEach(b => b.append(itemEl({ k: 's', v: +b.dataset.w, x: 50, y: 50, r: 0, s: 1 }).firstChild));
    grid.scrollTop = 0;
  }
  $$('[data-tab]').forEach(b => press(b, () => tab(+b.dataset.tab)));
  const spot = () => ({ x: 34 + Math.random() * 32, y: 58 + Math.random() * 18, r: Math.round(Math.random() * 20 - 10) });
  press($('.grid'), e => {
    const b = e.target.closest('[data-s],[data-w]');
    if (!b) return;
    const own = b.dataset.s?.[0] === 'g';                    // 우리 스티커는 그림이 자세해서 조금 크게 붙인다
    add({ k: 's', v: b.dataset.s ?? +b.dataset.w, ...spot(), s: own ? b.classList.contains('wide') ? 1.7 : 1.3 : 1 });
    setMode('idle');
  });
  $$('.grab').forEach(b => press(b, () => setMode('idle')));

  /* ---------- 사진 ---------- */
  const shot = () => story?.querySelector('.pics .it');
  const cover = w => Math.max(1, 12 / 7 * w);               // 꽉 차게: 종이를 다 덮는 크기
  function place(p) {
    const was = shot();
    if (was) { S.items.splice(S.items.indexOf(was.item), 1); was.remove(); }
    S.photo = p.data;
    add({ k: 'p', f: 0, w: Math.round(p.w * 1000) / 1000, t: p.t, x: 50, y: 50, r: 0, s: cover(p.w) });
    setMode('idle');
  }
  async function take(job) {
    if (busy) return;
    busy = true;
    edit.classList.add('loading');
    let why = null, p = null;
    try { p = await job(); } catch (e) { why = e?.name === 'NotAllowedError' || e?.name === 'NotFoundError' || e?.message === 'camera' || e?.name === 'NotReadableError' ? 'camera' : 'photo'; }
    edit.classList.remove('loading');
    busy = false;
    if (p) place(p); else if (why) { setMode('idle'); say(why); }
  }
  $$('.pick3 input').forEach(i => { i.onchange = () => { const f = i.files[0]; i.value = ''; if (f) take(() => fromFile(f)); }; });
  press($('[data-four]'), () => take(() => booth(root, icon)));
  $$('.shapes [data-f]').forEach(b => press(b, () => {
    const el = shot(), f = +b.dataset.f;
    if (!el || el.item.f === f) return;
    const full = el.item.f === 0 || f === 0;
    Object.assign(el.item, { f }, full ? { s: f === 0 ? cover(el.item.w) : 1, x: 50, y: f === 0 ? 50 : 42, r: f === 1 ? -4 : 0 } : {});
    shapePic(el, el.item);
    moveItem(el, el.item);
    refresh();
  }));
  press($('.out'), () => { const el = shot(); if (!el) return; S.items.splice(S.items.indexOf(el.item), 1); el.remove(); delete S.photo; setMode('idle'); });

  /* ---------- 그리기 ---------- */
  $$('[data-q]').forEach(b => press(b, () => { brush.q = b.dataset.q === 'x' ? 'x' : +b.dataset.q; refresh(); }));
  $$('.bar [data-c]').forEach(b => press(b, () => { brush.c = +b.dataset.c; if (brush.q === 'x' || brush.q === 3) brush.q = 0; refresh(); }));      // 지우개 · 무지개에는 색이 없으니 펜으로 돌아간다
  press($('.undo'), () => {
    const [what, l, i] = past.pop() ?? ['+', S.ink.at(-1)];
    if (!l) return;
    if (what === '+') S.ink.splice(S.ink.lastIndexOf(l), 1); else S.ink.splice(i, 0, l);
    svg.replaceChildren();
    S.ink.forEach(l => addInk(svg, l));
    refresh();
  });
  press($('.drawing .ok'), () => setMode('idle'));

  /* ---------- 글자 쓰기 ---------- */
  const typing = $('.typing'), box = $('.field .t'), span = box.firstChild;
  if ('plaintextOnly' in span || CSS.supports('-webkit-user-modify', 'read-write-plaintext-only')) span.contentEditable = 'plaintext-only';
  let it = null, editing = null;
  const value = () => span.innerText.replace(/\u00a0/g, ' ').replace(/\n+$/, '');
  function look() {
    styleText(box, it);
    $('[data-t=a]').innerHTML = ICON[it.a];
    $('[data-t=b]').innerHTML = ICON['b' + it.b];
    $$('.fonts button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.f === it.f));
    $$('.typing [data-c]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.c === it.c));
  }
  function write(el) {
    editing = el ?? null;
    it = el ? { ...el.item } : { k: 't', v: '', ...last, x: 50, y: 44, r: 0, s: 1 };
    if (!el && it.b === 0 && it.c < 2) { it.c = BGS[S.bg].ink; if (shot()?.item.f === 0) Object.assign(it, { c: 0, b: 3 }); }      // 사진 위에서도 읽히게 테두리를 둘러 준다
    if (el) el.style.visibility = 'hidden';
    span.textContent = it.v;
    look();
    typing.classList.toggle('blank', !it.v);
    setMode('text');
    typing.style.setProperty('--w', canvas.offsetWidth + 'px');
    span.focus();
    const r = document.createRange(); r.selectNodeContents(span); r.collapse(false);
    const s = getSelection(); s.removeAllRanges(); s.addRange(r);
    $('.fonts [aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  function finish() {
    if (mode !== 'text') return;
    const v = [...value().trim()].slice(0, MAX).join('');
    span.blur();
    Object.assign(last, { f: it.f, c: it.c, b: it.b, a: it.a, z: it.z });
    if (editing) {
      editing.style.visibility = '';
      if (!v) { S.items.splice(S.items.indexOf(editing.item), 1); editing.remove(); }
      else { Object.assign(editing.item, it, { v }); editing.firstChild.firstChild.textContent = v; styleText(editing.firstChild, editing.item); }
    } else if (v) add({ ...it, v });
    editing = null;
    setMode('idle');
  }
  const keepFocus = e => e.preventDefault();       // 글꼴 · 색을 눌러도 자판이 내려가지 않게
  $$('.typing .tbar button,.typing .fonts button,.typing .dots button,.ideas button').forEach(b => b.addEventListener('mousedown', keepFocus));
  $$('.fonts button').forEach(b => press(b, () => { it.f = +b.dataset.f; look(); }));
  $$('.typing [data-c]').forEach(b => press(b, () => { it.c = +b.dataset.c; look(); }));
  press($('[data-t=a]'), () => { it.a = { center: 'left', left: 'right', right: 'center' }[it.a]; look(); });
  press($('[data-t=b]'), () => { it.b = (it.b + 1) % 5; look(); });
  $$('.ideas button').forEach(b => press(b, () => {
    span.textContent = b.textContent;
    typing.classList.remove('blank');
    span.focus();
    const s = getSelection(); s.selectAllChildren(span); s.collapseToEnd();
  }));
  press($('.typing .ok'), finish);
  $('.field').addEventListener('pointerdown', e => { if (!span.contains(e.target)) { e.preventDefault(); span.focus(); } });
  span.addEventListener('input', e => {
    typing.classList.toggle('blank', !value());
    if (e.isComposing || [...value()].length <= MAX) return;
    span.textContent = [...value()].slice(0, MAX).join('');
    const s = getSelection(); s.selectAllChildren(span); s.collapseToEnd();
  });

  /* ---------- 굵기 · 글자 크기 막대 ---------- */
  const size = $('.size'), knob = size.firstElementChild, tip = $('.tip');
  const range = () => mode === 'text' ? [6, 30, it.z] : [5, 46, brush.w];
  function placeKnob() { const [a, b, v] = range(); knob.style.top = (1 - (v - a) / (b - a)) * 100 + '%'; }
  const slide = e => {
    const r = size.getBoundingClientRect(), [a, b] = range(), v = a + clamp(1 - (e.clientY - r.top) / r.height, 0, 1) * (b - a);
    if (mode === 'text') { it.z = Math.round(v * 2) / 2; look(); } else {
      brush.w = Math.round(v);
      tip.style.cssText = `--d:${brush.w * ({ 1: 2.4, 3: 3.4, 4: 3.2, 5: 3.2, 6: 3.2, x: 2 }[brush.q] ?? 1.4) / W * canvas.offsetWidth}px;--c:${brush.q === 'x' ? '#ffffff80' : COLORS[brush.c][1]};opacity:1`;
    }
    placeKnob();
  };
  size.addEventListener('pointerdown', e => {
    e.preventDefault();
    // 막대 가까이에서 그리기 시작하면 크롬이 손가락을 막대로 끌어다 붙인다. 실제로 막대 밖이면 그림으로 받는다.
    if (mode === 'draw' && e.clientX > size.getBoundingClientRect().right) { canvas.setPointerCapture(e.pointerId); return begin(e); }
    size.setPointerCapture(e.pointerId);
    slide(e);
  });
  size.addEventListener('pointermove', e => { if (size.hasPointerCapture(e.pointerId)) slide(e); });
  size.addEventListener('pointerup', () => { tip.style.opacity = 0; });
  size.addEventListener('mousedown', keepFocus);

  /* ---------- 올리기 ---------- */
  press($('.post'), async () => {
    if (busy || $('.post').disabled) return;
    busy = true;
    S.id ??= 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);      // 답을 못 받고 다시 누르면 같은 번호로 간다
    const post = { id: S.id, ...me, bg: S.bg, ink: S.ink, items: S.items, photo: S.photo };
    say();
    $('.post b').textContent = '올리는 중';
    $('.post').classList.add('sending');
    const r = await send(post);
    $('.post').classList.remove('sending');
    if (!r?.ok) { busy = false; $('.post b').textContent = '붙이기'; return say(r?.why ?? 'net'); }
    canvas.classList.add('gone');
    await new Promise(r => setTimeout(r, 480));
    jot();
    $('.mini').replaceChildren(renderStory({ ...post, pic: post.photo }));
    $('.d1').textContent = r.st === 'wait' ? '잘 받았어요' : '창에 불이 켜졌어요';
    $('.d2').textContent = r.st === 'wait' ? '확인이 끝나면 앞 화면 창에 불이 켜져요' : '앞을 보면 내 글이 크게 나와요';
    S = null;
    show('done');
  });
  press($('.again'), () => { fresh(); show('edit'); });
  press($('.swap'), () => { me = { no: '', name: '' }; $('#w-no').value = $('#w-name').value = ''; show('enter'); });

  try {
    const d = JSON.parse(sessionStorage.getItem(draft));
    if (me.no && d && (d.ink.length || d.items.length)) { if (!d.photo) d.items = d.items.filter(i => i.k !== 'p'); fresh(d); show('edit'); }
  } catch { /* 적어 둔 것이 없거나 깨졌으면 처음부터 */ }
}
