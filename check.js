// 확인하는 화면: 누가 무엇을 썼는지 학번과 함께 보고, 이상한 글은 앞 화면에서 바로 내린다.
import { renderStory } from './story.js';
import { ready, store, watch } from './store.js';

export function mountCheck(root) {
  root.className = 'check';
  root.innerHTML = `
    <div class="ctop"><h1>확인하는 화면</h1><label class="sw"><input type="checkbox" id="c-hold"><i></i>확인한 글만 보이기</label></div>
    <form class="ct"><label for="c-title">앞 화면 제목</label><input id="c-title" maxlength="24" autocomplete="off"><button>바꾸기</button></form>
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
  function card(p) {
    const el = document.createElement('div'), b = document.createElement('button'), s = renderStory({ ...p, name: '' }), t = new Date(p.at);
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
    if (type === 'set') { $('#c-hold').checked = store.hold; if (document.activeElement !== $('#c-title')) $('#c-title').value = store.title; return; }
    if (p) {
      const el = card(p), was = cards.get(p.id);
      was ? was.replaceWith(el) : list.prepend(el);      // 새 글이 맨 앞
      cards.set(p.id, el);
    }
    count();
  });
  $('#c-hold').onchange = async e => { const on = e.target.checked; if (!await store.set({ hold: on })) { e.target.checked = !on; failed(); } };
  $('.ct').onsubmit = async e => {
    e.preventDefault();
    const title = $('#c-title').value.trim();
    $('#c-title').blur();
    if (!title) { $('#c-title').value = store.title; return; }
    if (await store.set({ title })) { say('앞 화면 제목을 바꿨어요'); setTimeout(count, 2500); } else failed();
  };
  watch(2500);
}
