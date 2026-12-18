// 앞 화면 왼쪽: 부스를 만든 반과 학생(학번 · 이름)이 영화 크레딧처럼 끊이지 않고 올라간다.
import { store } from './store.js';

const SPEED = 60;        // 1초에 60px(1080 높이 기준). 60Hz 화면에서 한 번에 딱 한 줄씩 움직여 글자가 떨리지 않는다
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const tag = (t, c, ...kids) => { const e = document.createElement(t); if (c) e.className = c; e.append(...kids); return e; };

const NUM = /^\d{4,5}$/, TEACHER = /선생님|지도\s*교사/;
// 이름 줄들 → [[학번, 이름], …]   '10312 김하늘' · '김하늘 10312' · 학번과 이름이 한 줄씩 번갈아 · 엑셀에서 붙인 칸 · 이름만도 받는다
function people(lines) {
  const out = [], after = lines.length > 1 && !/\d/.test(lines[0]) && NUM.test(lines[1]);      // 이름이 먼저, 학번이 다음 줄인가
  let no = '';
  for (const l of lines) {
    const t = l.split(/[\s,·]+/).filter(x => x && !/^\d{1,3}$/.test(x)), lead = !after && NUM.test(t[0] ?? '');
    for (const x of t) {
      if (!NUM.test(x)) { out.push([no, x]); no = ''; }
      else if (lead) no = x;
      else if (out.length) out.at(-1)[0] = x;
    }
  }
  return out;
}
// 명단 글 → [{ tag: 반 이름, sub: 괄호 안, teacher, names }]
// 첫 줄이 반 이름, 다음 줄부터 학번과 이름, '홍길동 선생님' 은 선생님, 반과 반 사이는 빈 줄
export function readCredits(text) {
  return (text ?? '').split(/\n\s*\n/).map(b => {
    const [head = '', ...rest] = b.split('\n').map(s => s.trim()).filter(Boolean);
    const [, tag, sub = ''] = head.match(/^(.*?)\s*(?:\((.+)\))?$/) ?? [, head];
    const teacher = rest.filter(l => TEACHER.test(l)).map(l => l.replace(/지도\s*교사\s*:?|선생님/g, '').trim() + ' 선생님').join(' · ');
    return { tag, sub, teacher, names: people(rest.filter(l => !TEACHER.test(l))) };
  }).filter(b => b.tag);
}
// 긴 반 이름은 뜻이 끊기는 곳에서 줄을 바꾼다: 디지털아트 / 창작반
const broken = t => t.length > 5 && /반$/.test(t) ? [t.slice(0, -3), document.createElement('br'), t.slice(-3)] : [t];

export function mountCredits(box) {
  let blocks = [], total = 1, y = 0, last = 0, high = 0, unit = 1, now = null;

  function build() {
    if (store.credits === now) return;
    now = store.credits;
    box.replaceChildren(...readCredits(now).map(b => tag('div', 'cb',
      tag('div', 'ctag', tag('div', '', ...broken(b.tag)), ...(b.sub ? [tag('small', '', b.sub)] : []), ...(b.teacher ? [tag('em', '', b.teacher)] : [])),
      tag('div', 'cnames', ...b.names.map(([no, name]) => tag('span', '', ...(no ? [tag('i', '', no)] : []), name))))));
    lay();
  }
  function lay() {
    high = box.clientHeight;
    unit = parseFloat(getComputedStyle(box).getPropertyValue('--u')) || 1;
    let p = 0;
    blocks = [...box.children].map(el => { const b = { el, tag: el.firstChild, h: el.offsetHeight, t: el.firstChild.offsetHeight, p }; p += b.h + 96 * unit; return b; });
    total = Math.max(p, high + Math.max(0, ...blocks.map(b => b.h)));        // 명단이 짧아도 올라간 것이 아래에서 다시 나올 때 겹치지 않게
  }
  const px = v => Math.round(v * devicePixelRatio) / devicePixelRatio;
  function step(t) {
    y = (y + SPEED * unit * Math.min(50, t - last) / 1000) % total;
    last = t;
    const hang = high * .3;                                                  // 반 이름은 그 반 이름들이 다 지나갈 때까지 여기에 머문다
    for (const b of blocks) {
      let top = b.p - y + high * .55;
      if (top < -b.h) top += total;
      else if (top >= high && top - total > -b.h) top -= total;
      const on = top < high;
      b.el.style.visibility = on ? 'visible' : 'hidden';
      if (!on) continue;
      b.el.style.transform = `translateY(${px(top)}px)`;
      b.tag.style.transform = `translateY(${px(clamp(hang - top, 0, Math.max(0, b.h - b.t)))}px)`;
    }
    requestAnimationFrame(step);
  }
  store.on(build);
  build();
  new ResizeObserver(lay).observe(box);
  document.fonts.ready.then(lay);
  requestAnimationFrame(t => { last = t; step(t); });
}
