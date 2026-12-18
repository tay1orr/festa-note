// 글을 서버에 올리고, 바뀐 것을 받아 화면에 알린다. 서버의 정해진 함수만 부른다.
// 서버 주소와 공개 열쇠는 이 저장소에 없다. QR 이나 여는 파일의 # 뒤로 받는다.
//   학생 · 앞 화면   #<서버>.<방>.<공개 열쇠>
//   선생님 확인 화면  #<서버>.<방>.<공개 열쇠>.<확인 암호>
import { BGS, BRUSH, COLORS, STICKERS, WORDS } from './story.js';

const [ref, book, key, pin] = location.hash.slice(1).split('.');
export const ready = /^[a-z0-9]{10,30}$/.test(ref ?? '') && !!book && !!key;
export const room = book;
export const studentLink = new URL('./', location.href.split('#')[0]).href + '#' + [ref, book, key].join('.');

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function rpc(fn, args) {
  const r = await fetch(`https://${ref}.supabase.co/rest/v1/rpc/${fn}`, {
    method: 'POST', headers: { apikey: key, 'content-type': 'application/json' },
    body: JSON.stringify({ p_book: book, ...args }), signal: AbortSignal.timeout(7000),
  });
  if (!r.ok) throw new Error(fn + ' ' + r.status);
  return r.json();
}

/* ---------- 학생: 올리기 ---------- */
// 답을 못 받으면 같은 번호로 다시 보낸다. 서버는 같은 번호를 한 번만 넣는다.
export async function send({ id, no, name, bg, ink, items, photo }) {
  for (let n = 0; n < 3; n++) {
    try { return await rpc('guest_add', { p_post: { id, no, name, bg, ink, items, ...(photo ? { photo } : {}) } }); } catch { await sleep(500 * (n + 1)); }
  }
  return { ok: false, why: 'net' };
}

/* ---------- 앞 화면 · 확인 화면: 받기 ---------- */
const posts = new Map(), subs = new Set();
const tell = (type, post) => subs.forEach(f => f(type, post));
export const store = {
  hold: false, photoHold: false, title: '', credits: '', online: true,
  all: () => [...posts.values()].sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1)),
  on(f) { subs.add(f); },
  put(p, how) {
    const was = posts.get(p.id);
    if (!was && p.st === 'off' && !pin) return;
    if (was && was.st === p.st) return;
    posts.set(p.id, was ? { ...was, ...p } : p);
    tell(was ? 'change' : how, posts.get(p.id));
  },
  // 누르는 순간 바뀌어 보이고, 서버가 안 받으면 되돌린다
  async mark(id, st) {
    const was = posts.get(id).st;
    this.put({ id, st });
    const r = await rpc('guest_mark', { p_pin: pin, p_id: id, p_st: st }).catch(() => ({}));
    if (!r.ok) this.put({ id, st: was });
    return !!r.ok;
  },
  async set(v) {
    const r = await rpc('guest_set', { p_pin: pin, p_title: v.title ?? null, p_hold: v.hold ?? null, p_credits: v.credits ?? null, p_photo_hold: v.photoHold ?? null }).catch(() => ({}));
    if (r.ok) { Object.assign(this, v); tell('set'); }
    return !!r.ok;
  },
};

// 사진은 글과 따로, 보여 줄 때 하나씩 받는다(한꺼번에 넷까지). 이 창이 열려 있는 동안만 들고 있는다
const pics = new Map(), line = [];
let running = 0;
function photo(id) {
  if (!pics.has(id)) pics.set(id, new Promise(ok => { line.push([id, ok]); pull(); }));
  return pics.get(id);
}
async function pull() {
  if (running > 3 || !line.length) return;
  running++;
  const [id, ok] = line.shift();
  for (let n = 0; ; n++) {
    try {
      const d = await rpc('guest_pic', pin ? { p_id: id, p_pin: pin } : { p_id: id });
      if (!d) pics.delete(id);                              // 아직 보여 줄 수 없는 글의 사진: 다음에 다시 묻는다
      ok(d ? URL.createObjectURL(await (await fetch(d)).blob()) : null);
      break;
    } catch { if (n > 5) { pics.delete(id); ok(null); break; } await sleep(900 * (n + 1)); }
  }
  running--;
  pull();
}

const num = (v, a, b, d = a) => Number.isFinite(+v) ? Math.min(b, Math.max(a, +v)) : d;
const int = (v, a, b) => Math.round(num(v, a, b));
function read(v) {
  if (v.st === 'off' && !v.items) return { id: String(v.id), st: 'off' };
  const ink = (v.ink ?? []).map(l => [int(l[0], 0, BRUSH.length - 1), int(l[1], 0, COLORS.length - 1), int(l[2], 2, 60), ...l.slice(3).map(n => int(n, -60, 1260))]).filter(l => l.length > 4);
  const items = (v.items ?? []).map(i => {
    const at = { x: num(i.x, -10, 110), y: num(i.y, -10, 110), r: num(i.r, -3600, 3600), s: num(i.s, .1, 12, 1) };
    if (i.k === 't') return { k: 't', v: String(i.v).slice(0, 80), f: int(i.f, 0, 7), c: int(i.c, 0, COLORS.length - 1), b: int(i.b, 0, 4), a: ['left', 'center', 'right'].includes(i.a) ? i.a : 'center', z: num(i.z, 3, 40), ...at };
    if (i.k === 'p') return { k: 'p', f: int(i.f, 0, 4), w: num(i.w, .3, 3.5, .58), t: /^data:image\/(webp|jpeg);base64,[\w+/=]{20,4000}$/.test(i.t) ? i.t : '', ...at };
    return (typeof i.v === 'number' ? WORDS[i.v] : STICKERS.has(i.v)) ? { k: 's', v: i.v, ...at } : null;
  }).filter(Boolean);
  const id = String(v.id);
  return { id, pic: items.some(i => i.k === 'p') ? () => photo(id) : null, no: v.no && String(v.no), name: String(v.name ?? ''), bg: BGS[v.bg] ? v.bg : 'black', ink, items, at: num(v.at, 0, 9e15), st: v.st };
}

// 앞에서 받은 번호 뒤로 바뀐 것만 받는다. 끊기면 기다리는 시간을 늘려 가며 다시 잇는다.
export function watch(every) {
  let v = 0, cv = null, live = false, pause = every;
  (async function loop() {
    let more = false;
    try {
      const r = pin ? await rpc('guest_check', { p_pin: pin, p_since: v, p_cv: cv }) : await rpc('guest_wall', { p_since: v, p_cv: cv });
      if (!r || r.ok === false) return tell('denied');
      if (r.title !== store.title || r.hold !== store.hold || !!r.photo_hold !== store.photoHold) { store.title = r.title; store.hold = r.hold; store.photoHold = !!r.photo_hold; tell('set'); }
      if (r.credits !== undefined) { cv = r.cv; store.credits = r.credits; tell('set'); }
      for (const p of r.posts) { v = Math.max(v, p.v); try { store.put(read(p), live ? 'new' : 'old'); } catch { /* 꼴이 다른 글은 건너뛴다 */ } }
      more = r.posts.length >= 40;
      if (!more && !live) { live = true; tell('ready'); }
      pause = every;
      if (!store.online) { store.online = true; tell('line'); }
    } catch {
      pause = Math.min(pause * 1.6, 10000);
      if (store.online) { store.online = false; tell('line'); }
    }
    setTimeout(loop, more ? 0 : pause);
  })();
}
