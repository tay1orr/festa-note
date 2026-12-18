// 앞 화면 왼쪽: 부스를 만든 반과 이름이 영화 크레딧처럼 끊이지 않고 올라간다. 끝에는 글을 남긴 사람 이름도 올라간다.
import { store } from './store.js';

const SPEED = 60;        // 1초에 60px(1080 높이 기준). 60Hz 화면에서 한 번에 딱 한 줄씩 움직여 글자가 떨리지 않는다
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const div = (c, ...kids) => { const e = document.createElement('div'); e.className = c; e.append(...kids); return e; };

// 명단 글 → [{ tag: 반 이름, sub: 괄호 안, names }]   첫 줄이 반 이름, 다음 줄부터 이름, 반과 반 사이는 빈 줄
export function readCredits(text) {
  return (text ?? '').split(/\n\s*\n/).map(b => {
    const [head = '', ...rest] = b.split('\n').map(s => s.trim()).filter(Boolean);
    const [, tag, sub = ''] = head.match(/^(.*?)\s*(?:\((.+)\))?$/) ?? [, head];
    const names = rest.flatMap(l => {
      const c = l.replace(/\d+/g, ' ').split(/[,·\t]|\s{2,}/).map(s => s.trim()).filter(Boolean);
      return c.flatMap(s => s.split(/\s+/).length > 2 ? s.split(/\s+/) : s);       // 이름을 빈칸으로만 띄워 붙여 넣어도 받는다
    });
    return { tag, sub, names };
  }).filter(b => b.tag);
}
// 긴 반 이름은 뜻이 끊기는 곳에서 줄을 바꾼다: 디지털아트 / 창작반
const broken = t => t.length > 5 && /반$/.test(t) ? [t.slice(0, -3), document.createElement('br'), t.slice(-3)] : [t];

export function mountCredits(box) {
  let blocks = [], total = 1, y = 0, last = 0, high = 0, unit = 1, sign = '';

  function build() {
    const guests = [...new Set(store.all().filter(p => p.st === 'on').map(p => p.name))];
    const list = readCredits(store.credits).map(b => ({ ...b, tag: broken(b.tag) }));
    if (guests.length) list.push({ tag: ['글을', document.createElement('br'), '남긴 사람들'], sub: '', names: guests, two: guests.length > 8 });
    const now = JSON.stringify([store.credits, guests]);
    if (now === sign) return;
    sign = now;
    box.replaceChildren(...list.map(b => div('cb' + (b.two ? ' two' : ''), div('ctag', div('', ...b.tag), ...(b.sub ? [Object.assign(document.createElement('small'), { textContent: b.sub })] : [])), div('cnames', ...b.names.map(n => Object.assign(document.createElement('span'), { textContent: n }))))));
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
