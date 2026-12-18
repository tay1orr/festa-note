// 스토리 한 장을 그리는 곳. 쓰는 화면 · 앞 화면 · 확인 화면이 모두 이것으로 그려서 어디서나 똑같이 보인다.
//
// 한 장 = { id, no: 학번, name: 이름, bg: 배경, ink: 선들, items: 글자와 스티커, at: 시각, st: on | wait | off }
//   선     = [붓(0 펜 · 1 형광펜 · 2 네온), 색, 굵기, x, y, x, y …]   한 장을 700 × 1200 으로 본 자리
//   글자   = { k: 't', v: 글, f: 글꼴, c: 색, b: 글자 배경(0 없음 · 1 꽉 찬 색 · 2 비치는 검정), a: 정렬, z: 크기, x, y, r, s }
//   스티커 = { k: 's', v: 그림 이름 또는 글자 스티커 번호, x, y, r, s }        x · y 는 %, z 는 너비의 %
import { getStroke } from './vendor/perfect-freehand.js';

export const W = 700, H = 1200;

export const COLORS = [
  ['하양', '#ffffff'], ['검정', '#141414'], ['빨강', '#ff3347'], ['주황', '#ff8a1f'], ['노랑', '#ffd80d'],
  ['초록', '#14b866'], ['하늘', '#2cc6ff'], ['파랑', '#2a4dff'], ['보라', '#8c58ff'], ['분홍', '#ff78b6'],
];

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
  dusk:   { name: '노을빛', ink: 0, css: mesh('#ff6a50', [8, 0, '#ffb85c', 60], [100, 100, '#ff3a76', 70]) },
  snow:   { name: '눈 오는 밤', ink: 0, css: photo('b1', '#14264a') },
  berry:  { name: '딸기우유', ink: 1, css: mesh('#ffb0cd', [10, 0, '#ffe9f0', 58], [100, 100, '#ff73a3', 64]) },
  sky:    { name: '한낮', ink: 0, css: photo('b3', '#2f7fe0') },
  butter: { name: '버터', ink: 1, css: mesh('#ffd040', [12, 4, '#fff3ad', 56], [96, 100, '#ff9d3c', 60]) },
  board:  { name: '칠판', ink: 0, css: photo('b6', '#2f5d4a') },
  sea:    { name: '바다', ink: 0, css: mesh('#1f4dff', [96, 0, '#49d2ff', 62], [0, 100, '#191d96', 68]) },
  sunset: { name: '옥상 하늘', ink: 0, css: photo('b2', '#e98a7a') },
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

// 스티커 그림(st/): Microsoft Fluent Emoji 3D · MIT License · @lobehub/fluent-emoji-3d 1.1.0
// 배경 사진(img/b1 ~ b8): GPT 로 그림(그림/의뢰서.md)
export const STICKERS = ['2764-fe0f', '1faf6', '1f525', '1f44f', '1f44d', '1f4aa', '1f389', '1f388', '2b50', '2728', '1f3c6', '1f451',
  '1f602', '1f970', '1f979', '1f929', '1f60e', '1fae0', '1fae1', '1f92f', '1f921', '1f63a', '1f440', '1f4af',
  '1f64f', '1f3a4', '1f380', '1f381', '1f384', '26c4', '1f385', '2744-fe0f', '1f514', '1f35a', '1f340', '1f680'];
// 글자 스티커: 글, 글꼴, 색
export const WORDS = [['최고예요', 3, '#ff3347'], ['고생했어요', 3, '#2a4dff'], ['꿀잼', 1, '#ff7a1a'], ['또 올게요', 3, '#0fa35a'], ['응원해요', 3, '#ff4f9e'], ['메리 크리스마스', 3, '#d81f35']];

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
// 선 하나를 붙이고, 점이 늘 때마다 다시 그리는 함수를 돌려준다
export function addInk(svg, l) {
  const g = svg.appendChild(document.createElementNS(NS, 'g')), color = COLORS[l[1]][1], size = l[2];
  const path = at => { const p = g.appendChild(document.createElementNS(NS, 'path')); for (const k in at) p.setAttribute(k, at[k]); return p; };
  const round = { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
  const ps = l[0] === 0 ? [path({ fill: color })]
    : l[0] === 1 ? [path({ ...round, stroke: color, 'stroke-width': size * 2.4, 'stroke-opacity': .5, 'stroke-linecap': 'butt' })]
    : [[8, .05], [6.4, .06], [5, .08], [3.8, .12], [2.8, .2], [2, .42], [1.5, .8]].map(([k, o]) => path({ ...round, stroke: color, 'stroke-width': size * k, 'stroke-opacity': o })).concat(path({ ...round, stroke: '#fff', 'stroke-width': size * .8 }));
  const draw = p => { const d = l[0] === 0 ? penPath(p, size * 1.7) : linePath(p); ps.forEach(x => x.setAttribute('d', d)); };
  draw(pairs(l));
  return { g, draw: () => draw(pairs(l)), part: n => draw(pairs(l).slice(0, n)) };
}

/* ---------- 글자 · 스티커 ---------- */
const light = c => ['#ffffff', '#ffd80d', '#2cc6ff', '#ff78b6'].includes(c);
export function styleText(box, it) {
  const [, family, weight, k, lh] = FONTS[it.f], c = COLORS[it.c][1], span = box.firstElementChild;
  box.className = 't';
  box.style.cssText = `font-family:${family};font-weight:${weight};font-size:${it.z * k}cqw;line-height:${it.b ? Math.max(1.42, lh) : lh};text-align:${it.a};color:${c}`;
  span.style.cssText = it.b === 1 ? `background:${c};color:${light(c) ? '#141414' : '#fff'}` : it.b === 2 ? 'background:#000000a6' : '';
  span.className = it.b ? 'fill' : '';
  if (it.f === 7 && !it.b) box.style.cssText += `;color:#fff;text-shadow:0 0 .06em #fff,0 0 .18em ${c},0 0 .36em ${c},0 0 .7em ${c}`;
}
function wordSvg([v, f, c]) {
  const w = [...v].reduce((a, ch) => a + (ch === ' ' ? 34 : 96), 40);
  return `<svg viewBox="0 0 ${w} 132" style="width:${w / 9}cqw" aria-hidden="true"><text x="${w / 2}" y="99" text-anchor="middle" font-size="98" style="font-family:${FONTS[f][1].replace(/"/g, "'")}" fill="${c}" stroke="#fff" stroke-width="24" stroke-linejoin="round" paint-order="stroke">${v}</text></svg>`;
}
export function itemEl(it) {
  const el = document.createElement('div');
  el.className = 'it';
  if (it.k === 't') {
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
  el.innerHTML = '<div class="bg"></div><svg class="ink" viewBox="0 0 700 1200" preserveAspectRatio="none" aria-hidden="true"></svg><div class="items"></div><span class="who"></span>';
  paintBg(el, s.bg);
  s.ink.forEach(l => addInk(el.querySelector('.ink'), l));
  el.querySelector('.items').append(...s.items.map(itemEl));
  tagWho(el.querySelector('.who'), s);
  return el;
}
// 쓴 순서대로 다시 그려지게 한다. 글자와 스티커가 먼저 하나씩 나타나고, 이어서 선이 그려진다.
export async function replay(el, s, calm) {
  if (calm) return;
  const svg = el.querySelector('.ink'), its = [...el.querySelectorAll('.it')];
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
