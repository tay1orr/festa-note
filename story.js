// 스토리 한 장을 그리는 곳. 쓰는 화면 · 앞 화면 · 확인 화면이 모두 이것으로 그려서 어디서나 똑같이 보인다.
//
// 한 장 = { id, no: 학번, name: 이름, bg: 배경, ink: 선들, items: 글자와 스티커, at: 시각, st: on | wait | off }
//   선     = [붓(BRUSH 의 번호), 색, 굵기, x, y, x, y …]   한 장을 700 × 1200 으로 본 자리
//   글자   = { k: 't', v: 글, f: 글꼴, c: 색, b: 글자 모양(0 그대로 · 1 꽉 찬 색 위에 · 2 비치는 검정 위에 · 3 테두리 · 4 입체), a: 정렬, z: 크기, x, y, r, s }
//   스티커 = { k: 's', v: 그림 이름 또는 글자 스티커 번호, x, y, r, s }        x · y 는 %, z 는 너비의 %
//   사진   = { k: 'p', f: 모양(0 꽉 차게 · 1 폴라로이드 · 2 동그라미 · 3 하트 · 4 네모), w: 너비÷높이, t: 아주 작은 미리보기, x, y, r, s }   한 장에 하나 · 그림은 글의 pic 으로 따로 온다
import { getStroke } from './vendor/perfect-freehand.js';
import { STICKERS, TABS } from './stickers.js';

export const W = 700, H = 1200;

export const COLORS = [
  ['하양', '#ffffff'], ['검정', '#141414'], ['빨강', '#ff3347'], ['주황', '#ff8a1f'], ['노랑', '#ffd80d'],
  ['초록', '#14b866'], ['하늘', '#2cc6ff'], ['파랑', '#2a4dff'], ['보라', '#8c58ff'], ['분홍', '#ff78b6'],
  ['연분홍', '#ffd3e4'], ['살구', '#ffb596'], ['연노랑', '#fff2a3'], ['연두', '#a4dd5c'], ['민트', '#5edcbd'],
  ['연하늘', '#bde4ff'], ['남색', '#1c2c72'], ['와인', '#8c1230'], ['갈색', '#8a5a34'], ['회색', '#9ba1ab'],
];
export const BRUSH = ['펜', '형광펜', '네온', '무지개', '하트', '별', '눈송이'];

// 이름, 글꼴, 굵기, 크기 맞춤(글꼴마다 같은 크기로 보이게), 줄 간격
export const FONTS = [
  ['기본', '"Pretendard Variable",Pretendard,sans-serif', 800, 1, 1.26],
  ['묵직', '"Black Han Sans",sans-serif', 400, 1.08, 1.13],
  ['통통', '"Bagel Fat One",sans-serif', 400, 1.04, 1.16],
  ['동글', '"Jua",sans-serif', 400, 1.08, 1.17],
  ['손글씨', '"Nanum Pen Script",cursive', 400, 1.42, .86],
  ['붓', '"East Sea Dokdo",cursive', 400, 1.46, .9],
  ['명조', '"Gowun Batang",serif', 700, .98, 1.45],
  ['네온', '"Gugi",sans-serif', 400, .94, 1.3],
];

const mesh = (base, ...spots) => spots.map(([x, y, c, r]) => `radial-gradient(circle at ${x}% ${y}%,${c},transparent ${r}%)`).join(',') + ',' + base;
const photo = (n, base) => `url(img/${n}.webp) center/cover,${base}`;
// ink: 그 배경 위에서 잘 보이는 글자 색
export const BGS = {
  tree:   { name: '트리', ink: 0, css: photo('xtree', '#14301f') },
  cabin:  { name: '눈 오는 숲', ink: 0, css: photo('xcabin', '#152642') },
  knit:   { name: '빨간 니트', ink: 0, css: photo('xknit', '#9c1c22') },
  dusk:   { name: '노을빛', ink: 0, css: mesh('#ff6a50', [8, 0, '#ffb85c', 60], [100, 100, '#ff3a76', 70]) },
  snow:   { name: '눈 오는 밤', ink: 0, css: photo('b1', '#14264a') },
  berry:  { name: '딸기우유', ink: 1, css: mesh('#ffb0cd', [10, 0, '#ffe9f0', 58], [100, 100, '#ff73a3', 64]) },
  sky:    { name: '한낮', ink: 0, css: photo('b3', '#2f7fe0') },
  butter: { name: '버터', ink: 1, css: mesh('#ffd040', [12, 4, '#fff3ad', 56], [96, 100, '#ff9d3c', 60]) },
  board:  { name: '칠판', ink: 0, css: photo('b6', '#2f5d4a') },
  sea:    { name: '바다', ink: 0, css: mesh('#1f4dff', [96, 0, '#49d2ff', 62], [0, 100, '#191d96', 68]) },
  sunset: { name: '옥상 하늘', ink: 0, css: photo('b2', '#e98a7a') },
  kraft:  { name: '포장지', ink: 1, css: photo('xkraft', '#b98d5e') },
  aurora: { name: '오로라', ink: 0, css: photo('xaurora', '#0f2c33') },
  brick:  { name: '전구 벽', ink: 1, css: photo('xbrick', '#e6ded2') },
  plaid:  { name: '체크 담요', ink: 0, css: photo('xplaid', '#3b1f1f') },
  ember:  { name: '벽난로', ink: 0, css: photo('xember', '#2a0f08') },
  cookie: { name: '쿠키 굽기', ink: 0, css: photo('xcookie', '#3a2a20') },
  paper:  { name: '구긴 종이', ink: 1, css: photo('b8', '#f2f2f2') },
  velvet: { name: '무대', ink: 0, css: photo('b7', '#8e1220') },
  leaf:   { name: '풀잎', ink: 0, css: mesh('#0f9e6c', [92, 0, '#a9ee8d', 56], [0, 100, '#075a54', 70]) },
  bokeh:  { name: '전구', ink: 0, css: photo('b4', '#1c2f27') },
  lilac:  { name: '라일락', ink: 1, css: mesh('#cfc0ff', [8, 0, '#fbe4ff', 58], [100, 100, '#93aaff', 64]) },
  gym:    { name: '체육관', ink: 0, css: photo('b5', '#c98b4b') },
  night:  { name: '밤', ink: 0, css: mesh('#17173f', [0, 0, '#4549bd', 60], [100, 100, '#070718', 70]) },
  white:  { name: '하양', ink: 1, css: '#ffffff' },
  black:  { name: '검정', ink: 0, css: '#101010' },
};

// 배경 사진(img/b1 ~ b8 · img/x*): GPT 로 그림(그림/의뢰서.md · 그림/볼거리/의뢰서.md)
export { STICKERS, TABS };
// 글자 스티커: 글, 글꼴, 색
export const WORDS = [['최고예요', 3, '#ff3347'], ['고생했어요', 3, '#2a4dff'], ['꿀잼', 1, '#ff7a1a'], ['또 올게요', 3, '#0fa35a'], ['응원해요', 3, '#ff4f9e'], ['메리 크리스마스', 3, '#d81f35'],
  ['컴파일러 파이팅', 3, '#2a4dff'], ['AI융합탐구반 파이팅', 3, '#0fa35a'], ['디지털아트창작반 파이팅', 3, '#8c58ff'], ['2026. 12. 24.', 1, '#d81f35']];

/* ---------- 선 ---------- */
const NS = 'http://www.w3.org/2000/svg';
const n1 = v => Math.round(v * 10) / 10;
const pairs = l => { const p = []; for (let i = 3; i < l.length; i += 2) p.push([l[i], l[i + 1]]); return p; };

function penPath(p, size) {
  const o = getStroke(p, { size, thinning: .52, smoothing: .6, streamline: .4, simulatePressure: true });
  if (!o.length) return '';
  let d = `M${n1(o[0][0])} ${n1(o[0][1])}Q`;
  o.forEach((a, i) => { const b = o[(i + 1) % o.length]; d += `${n1(a[0])} ${n1(a[1])} ${n1((a[0] + b[0]) / 2)} ${n1((a[1] + b[1]) / 2)} `; });
  return d + 'Z';
}
function linePath(p) {
  if (p.length < 3) return `M${p[0]}L${p[p.length - 1][0] + .1} ${p[p.length - 1][1]}`;
  let d = `M${p[0]}`;
  for (let i = 1; i < p.length - 1; i++) d += `Q${p[i]} ${n1((p[i][0] + p[i + 1][0]) / 2)} ${n1((p[i][1] + p[i + 1][1]) / 2)}`;
  return d + `L${p[p.length - 1]}`;
}
// 무지개: 같은 길을 옆으로 조금씩 비켜 여섯 줄
const RAINBOW = ['#ff4b4b', '#ff9a3d', '#ffe14d', '#4fd37a', '#4aa8ff', '#a070ff'];
function beside(p, d) {
  return p.map((a, i) => { const b = p[Math.max(0, i - 2)], c = p[Math.min(p.length - 1, i + 2)], l = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1; return [n1(a[0] - (c[1] - b[1]) / l * d), n1(a[1] + (c[0] - b[0]) / l * d)]; });
}
// 도장: 길을 따라 일정한 간격으로 찍는다. 크기와 기울기는 찍는 차례로 정해져 어디서 그려도 같다
const STAMP = {
  4: 'M0 6C-9-2-8-10-3-10-1-10 0-8 0-7 0-8 1-10 3-10 8-10 9-2 0 6Z',
  5: 'M0-10 2.9-3.6 9.8-2.9 4.6 1.7 6.1 8.5 0 5-6.1 8.5-4.6 1.7-9.8-2.9-2.9-3.6Z',
  6: 'M0-10V10M-8.7-5 8.7 5M-8.7 5 8.7-5M-2.6-8.6 0-6 2.6-8.6M-2.6 8.6 0 6 2.6 8.6M-8.8-2-5.2-3-6.1-6.6M8.8 2 5.2 3 6.1 6.6M-8.8 2-5.2 3-6.1 6.6M8.8-2 5.2-3 6.1-6.6',
};
function stamps(p, gap) {
  const out = [];
  let left = 0;
  p.forEach((a, i) => {
    if (!i) return out.push(a);
    const b = p[i - 1], l = Math.hypot(a[0] - b[0], a[1] - b[1]);
    for (left += l; left >= gap; left -= gap) { const k = 1 - (left - gap) / (l || 1); out.push([b[0] + (a[0] - b[0]) * k, b[1] + (a[1] - b[1]) * k]); }
  });
  return out;
}
// 선 하나를 붙이고, 점이 늘 때마다 다시 그리는 함수를 돌려준다
export function addInk(svg, l) {
  const g = svg.appendChild(document.createElementNS(NS, 'g')), color = COLORS[l[1]][1], size = l[2];
  const path = at => { const p = g.appendChild(document.createElementNS(NS, 'path')); for (const k in at) p.setAttribute(k, at[k]); return p; };
  const round = { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
  if (l[0] === 3) {
    const ps = RAINBOW.map(c => path({ ...round, stroke: c, 'stroke-width': n1(size * .62) })), draw = p => ps.forEach((x, i) => x.setAttribute('d', linePath(beside(p, (i - 2.5) * size * .56))));
    draw(pairs(l));
    return { g, draw: () => draw(pairs(l)), part: n => draw(pairs(l).slice(0, n)) };
  }
  if (l[0] > 3) {
    const draw = p => stamps(p, size * 2.7 + 14).forEach((a, i) => {
      const x = g.children[i] ?? path(l[0] === 6 ? { ...round, stroke: color, 'stroke-width': 1.7 } : { fill: color }), k = (size * .13 + .9) * (.82 + (i * 7 % 5) * .09);
      x.setAttribute('d', STAMP[l[0]]);
      x.setAttribute('transform', `translate(${n1(a[0])} ${n1(a[1])}) rotate(${(i * 47 % 50) - 25}) scale(${n1(k * 10) / 10})`);
    });
    draw(pairs(l));
    return { g, draw: () => draw(pairs(l)), part: n => draw(pairs(l).slice(0, n)) };
  }
  const ps = l[0] === 0 ? [path({ fill: color })]
    : l[0] === 1 ? [path({ ...round, stroke: color, 'stroke-width': size * 2.4, 'stroke-opacity': .5, 'stroke-linecap': 'butt' })]
    : [[8, .05], [6.4, .06], [5, .08], [3.8, .12], [2.8, .2], [2, .42], [1.5, .8]].map(([k, o]) => path({ ...round, stroke: color, 'stroke-width': size * k, 'stroke-opacity': o })).concat(path({ ...round, stroke: '#fff', 'stroke-width': size * .8 }));
  const draw = p => { const d = l[0] === 0 ? penPath(p, size * 1.7) : linePath(p); ps.forEach(x => x.setAttribute('d', d)); };
  draw(pairs(l));
  return { g, draw: () => draw(pairs(l)), part: n => draw(pairs(l).slice(0, n)) };
}

/* ---------- 글자 · 스티커 ---------- */
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), light = c => { const [r, g, b] = rgb(c); return r * .299 + g * .587 + b * .114 > 150; };
const around = (d, c, n = 12) => Array.from({ length: n }, (_, i) => `${(Math.cos(i / n * 6.2832) * d).toFixed(3)}em ${(Math.sin(i / n * 6.2832) * d).toFixed(3)}em 0 ${c}`).join(',');
export function styleText(box, it) {
  const [, family, weight, k, lh] = FONTS[it.f], c = COLORS[it.c][1], span = box.firstElementChild;
  box.className = 't';
  box.style.cssText = `font-family:${family};font-weight:${weight};font-size:${it.z * k}cqw;line-height:${it.b === 1 || it.b === 2 ? Math.max(1.42, lh) : lh};text-align:${it.a};color:${c}`;
  span.style.cssText = it.b === 1 ? `background:${c};color:${light(c) ? '#141414' : '#fff'}` : it.b === 2 ? 'background:#000000a6' : '';
  span.className = it.b === 1 || it.b === 2 ? 'fill' : '';
  if (it.b === 3) box.style.textShadow = around(.075, light(c) ? '#141414' : '#fff') + ',0 .05em .18em #0004';
  if (it.b === 4) { const d = `rgb(${rgb(c).map(v => Math.round(v * .5)).join(' ')})`; box.style.textShadow = Array.from({ length: 7 }, (_, i) => `${((i + 1) * .014).toFixed(3)}em ${((i + 1) * .02).toFixed(3)}em 0 ${d}`).join(',') + ',.13em .2em .22em #0005'; }
  if (it.f === 7 && !it.b) box.style.cssText += `;color:#fff;text-shadow:0 0 .06em #fff,0 0 .18em ${c},0 0 .36em ${c},0 0 .7em ${c}`;
}
function wordSvg([v, f, c]) {
  const w = [...v].reduce((a, ch) => a + (ch === ' ' ? 34 : 96), 40);
  return `<svg viewBox="0 0 ${w} 132" style="width:${w / 9}cqw" aria-hidden="true"><text x="${w / 2}" y="99" text-anchor="middle" font-size="98" style="font-family:${FONTS[f][1].replace(/"/g, "'")}" fill="${c}" stroke="#fff" stroke-width="24" stroke-linejoin="round" paint-order="stroke">${v}</text></svg>`;
}
// 사진 모양을 바꾼다. 꽉 찬 사진은 너비 전체가, 나머지는 너비의 62% 가 크기 1 이다
export function shapePic(el, it) { el.firstChild.className = 'pic f' + it.f; el.firstChild.style.setProperty('--r', it.w); }
export function itemEl(it, pic) {
  const el = document.createElement('div');
  el.className = 'it';
  el.item = it;
  if (it.k === 'p') {
    const img = el.appendChild(document.createElement('div')).appendChild(document.createElement('img'));
    img.alt = ''; img.draggable = false;
    if (it.t) img.src = it.t;
    Promise.resolve(typeof pic === 'function' ? pic() : pic).then(u => { if (u) img.src = u; });      // 미리보기를 먼저 깔고, 사진이 오면 바꾼다
    shapePic(el, it);
  } else if (it.k === 't') {
    const box = el.appendChild(document.createElement('div'));
    box.appendChild(document.createElement('span')).textContent = it.v;
    styleText(box, it);
  } else if (typeof it.v === 'number') el.innerHTML = `<div class="word">${wordSvg(WORDS[it.v])}</div>`;
  else el.innerHTML = `<img src="st/${it.v}.webp" alt="" draggable="false">`;
  moveItem(el, it);
  return el;
}
export function moveItem(el, it) {
  el.style.left = it.x + '%';
  el.style.top = it.y + '%';
  el.style.transform = `translate(-50%,-50%) rotate(${it.r}deg) scale(${it.s})`;
}

/* ---------- 한 장 ---------- */
export function paintBg(el, bg) {
  el.style.setProperty('--bg', BGS[bg].css);
  el.style.setProperty('--on', COLORS[BGS[bg].ink][1]);
}
// 이름표: 학번과 이름. 이름이 비어 있으면 달지 않는다
function tagWho(el, { no, name }) {
  el.textContent = name ? [no, name].filter(Boolean).join(' ') : '';
  el.style.setProperty('--w', [...el.textContent].reduce((w, c) => w + (/[\d ]/.test(c) ? .58 : .97), 0) || 1);
}
export function renderStory(s) {
  const el = document.createElement('div');
  el.className = 'story';
  el.innerHTML = '<div class="bg"></div><div class="pics"></div><svg class="ink" viewBox="0 0 700 1200" preserveAspectRatio="none" aria-hidden="true"></svg><div class="items"></div><span class="who"></span>';
  paintBg(el, s.bg);
  s.ink.forEach(l => addInk(el.querySelector('.ink'), l));
  s.items.forEach(it => el.querySelector(it.k === 'p' ? '.pics' : '.items').append(itemEl(it, s.pic)));      // 사진은 그림과 글자 아래에 깔린다
  tagWho(el.querySelector('.who'), s);
  return el;
}
// 쓴 순서대로 다시 그려지게 한다. 글자와 스티커가 먼저 하나씩 나타나고, 이어서 선이 그려진다.
export async function replay(el, s, calm) {
  if (calm) return;
  const svg = el.querySelector('.ink'), its = [...el.querySelectorAll('.items .it')];
  svg.replaceChildren();
  its.forEach((i, k) => i.animate([{ opacity: 0, scale: .6 }, { opacity: 1, scale: 1.06, offset: .7 }, { opacity: 1, scale: 1 }], { duration: 420, delay: k * 170, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' }));
  await new Promise(r => setTimeout(r, its.length * 170 + 200));
  const total = s.ink.reduce((a, l) => a + (l.length - 3) / 2, 0), ms = Math.min(2600, 500 + total * 2.2);
  if (!total) return;
  await new Promise(end => {
    const t0 = performance.now();
    let i = 0, before = 0, cur = null;
    const step = now => {
      const upto = total * Math.min(1, Math.max(0, (now - t0) / ms));
      while (i < s.ink.length && upto > before) {
        const n = (s.ink[i].length - 3) / 2;
        cur ??= addInk(svg, s.ink[i]);
        if (upto >= before + n) { cur.draw(); cur = null; before += n; i++; } else { cur.part(Math.max(2, Math.floor(upto - before))); break; }
      }
      now - t0 < ms ? requestAnimationFrame(step) : end();
    };
    requestAnimationFrame(step);
  });
}
