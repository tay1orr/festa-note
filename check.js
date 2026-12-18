// 확인하는 화면: 누가 무엇을 썼는지 학번과 함께 보고, 이상한 글은 앞 화면에서 바로 내린다.
import { renderStory } from './story.js';
import { ready, store, watch } from './store.js';
import { readCredits } from './credits.js';

export function mountCheck(root) {
  root.className = 'check';
  root.innerHTML = `
    <div class="ctop"><h1>확인하는 화면</h1><div class="sws"><label class="sw"><input type="checkbox" id="c-hold"><i></i>확인한 글만 보이기</label><label class="sw"><input type="checkbox" id="c-photo"><i></i>사진은 확인하고 보이기</label></div></div>
    <form class="ct"><label for="c-title">앞 화면 제목</label><input id="c-title" maxlength="24" autocomplete="off"><button>바꾸기</button></form>
    <details class="cc"><summary>앞 화면에 올라가는 명단<span></span></summary><form>
      <textarea rows="9" spellcheck="false" aria-label="명단" placeholder="컴파일러(코딩반)&#10;홍길동 선생님&#10;10312 김하늘&#10;20718 이서준&#10;&#10;AI융합탐구반&#10;10425 박지우"></textarea>
      <p>첫 줄에 반 이름, 그 아래에 학번과 이름을 적어 주세요. '홍길동 선생님'처럼 적은 줄은 반 이름 아래에 나옵니다. 반과 반 사이는 한 줄 띄웁니다.</p>
      <button>명단 바꾸기</button></form></details>
    <p class="state">불러오는 중이에요</p>
    <div class="clist"></div>`;
  const $ = s => root.querySelector(s), list = $('.clist'), cards = new Map();
  const say = (t, warn) => { $('.state').textContent = t; $('.state').classList.toggle('warn', !!warn); };
  if (!ready) return say('여는 파일의 확인용 QR로 들어와 주세요', true);

  const count = () => {
    const n = { on: 0, wait: 0, off: 0 };
    store.all().forEach(p => n[p.st]++);
    say(store.online ? `앞 화면에 ${n.on}장${n.wait ? ` · 확인 기다림 ${n.wait}장` : ''}${n.off ? ` · 가림 ${n.off}장` : ''}` : '인터넷이 끊겼어요. 다시 잇는 중이에요', !store.online);
  };
  const failed = () => { say('바뀌지 않았어요. 다시 눌러 주세요', true); setTimeout(count, 3000); };
  // 사진은 화면에 들어온 카드 것만 받는다
  const eye = new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { eye.unobserve(e.target); e.target.load?.(); } }), { rootMargin: '300px' });
  const later = (p, el) => p.pic && (() => new Promise(ok => { el().load = () => p.pic().then(ok); }));
  function card(p) {
    const el = document.createElement('div'), b = document.createElement('button'), s = renderStory({ ...p, name: '', pic: later(p, () => el) }), t = new Date(p.at);
    if (p.pic) eye.observe(el);
    el.className = 'card ' + p.st;
    s.onclick = () => zoom(p);
    b.textContent = p.st === 'on' ? '가리기' : '보이기';
    b.onclick = async () => { b.disabled = true; if (!await store.mark(p.id, p.st === 'on' ? 'off' : 'on')) failed(); b.disabled = false; };
    el.append(s, Object.assign(document.createElement('b'), { textContent: p.name }),
      Object.assign(document.createElement('span'), { textContent: `${p.no} · ${String(t.getHours()).padStart(2, '0')}:${String(t.getMinutes()).padStart(2, '0')}` }), b);
    return el;
  }
  function zoom(p) {
    const z = document.createElement('div');
    z.className = 'zoom';
    z.append(renderStory(p));
    z.onclick = () => z.remove();
    document.body.append(z);
  }
  store.on((type, p) => {
    if (type === 'denied') return say('확인 암호가 맞지 않아요. 여는 파일의 QR로 다시 들어와 주세요', true);
    if (type === 'set') { $('#c-hold').checked = store.hold; $('#c-photo').checked = store.photoHold; if (document.activeElement !== $('#c-title')) $('#c-title').value = store.title; names(); return; }
    if (p) {
      const el = card(p), was = cards.get(p.id);
      was ? was.replaceWith(el) : list.prepend(el);      // 새 글이 맨 앞
      cards.set(p.id, el);
    }
    count();
  });
  for (const [id, key] of [['#c-hold', 'hold'], ['#c-photo', 'photoHold']]) $(id).onchange = async e => { const on = e.target.checked; if (!await store.set({ [key]: on })) { e.target.checked = !on; failed(); } };
  // 명단: 고치는 중이면 건드리지 않는다
  const area = $('.cc textarea'), names = () => {
    $('.cc summary span').textContent = readCredits(store.credits).map(b => `${b.tag} ${b.names.length}명`).join(' · ') || '아직 없음';
    if (document.activeElement !== area) area.value = store.credits;
  };
  $('.cc form').onsubmit = async e => {
    e.preventDefault();
    const b = $('.cc button'), credits = area.value.split('\n').map(l => l.replace(/[ \t]+/g, ' ').trim()).join('\n').replace(/\n{3,}/g, '\n\n').trim();
    area.blur();
    b.disabled = true;
    if (await store.set({ credits })) { say('앞 화면 명단을 바꿨어요'); setTimeout(count, 2500); } else failed();
    b.disabled = false;
  };
  $('.ct').onsubmit = async e => {
    e.preventDefault();
    const title = $('#c-title').value.trim();
    $('#c-title').blur();
    if (!title) { $('#c-title').value = store.title; return; }
    if (await store.set({ title })) { say('앞 화면 제목을 바꿨어요'); setTimeout(count, 2500); } else failed();
  };
  watch(2500);
}
