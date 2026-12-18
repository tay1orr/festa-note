// 사진: 휴대폰에서 줄여 보낸다. 다시 그려서 보내므로 찍은 곳 같은 사진 속 정보는 모두 사라진다.
const MAX = 118 * 1024, W = 720, H = 1234;                  // 앞 화면에 크게 나와도 또렷한 만큼만
const sheet = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
const toBlob = (c, type, q) => new Promise(r => c.toBlob(r, type, q));
const toData = b => new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(b); });

// 그릴 수 있는 것(사진 · 캔버스) → { data: 보낼 사진, t: 아주 작은 미리보기, w: 너비÷높이 }
export async function shrink(src, w, h) {
  const tiny = sheet(20, 20 * h / w);
  tiny.getContext('2d').drawImage(src, 0, 0, tiny.width, tiny.height);
  const t = tiny.toDataURL('image/jpeg', .5);
  for (let k = Math.min(1, W / w, H / h); ; k *= .8) {
    const c = sheet(w * k, h * k), x = c.getContext('2d');
    x.imageSmoothingQuality = 'high';
    x.drawImage(src, 0, 0, c.width, c.height);
    for (const q of [.84, .74, .62, .5]) {
      let b = await toBlob(c, 'image/webp', q);
      if (b?.type !== 'image/webp') b = await toBlob(c, 'image/jpeg', q);      // 사파리는 webp 로 못 만든다
      if (b && b.size <= MAX) return { data: await toData(b), t, w: w / h };
    }
  }
}
export async function fromFile(file) {
  const url = URL.createObjectURL(file), img = new Image();
  try {
    img.src = url;
    await img.decode();
    return await shrink(img, img.naturalWidth, img.naturalHeight);
  } finally { URL.revokeObjectURL(url); }
}

/* ---------- 네 컷 ---------- */
// 이름, 바탕(색 또는 그림), 글자 색
const THEMES = [['빨강', '#a81e2b', '#fff'], ['초록', '#1d5638', '#fff'], ['니트', 'xknit', '#fff'], ['눈 오는 밤', 'b1', '#fff'], ['트리', 'xtree', '#fff'], ['체크', 'xplaid', '#fff'], ['하양', '#ffffff', '#141414'], ['검정', '#121212', '#fff']];
const CELL = { x: 38, y: 40, w: 312, h: 500, gap: 20 };       // 720 × 1234 안의 네 칸
const cell = i => [CELL.x + (i % 2) * (CELL.w + CELL.gap), CELL.y + (i >> 1) * (CELL.h + CELL.gap)];
const load = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

async function strip(cuts, [, bg, ink]) {
  const c = sheet(W, H), x = c.getContext('2d');
  if (bg[0] === '#') { x.fillStyle = bg; x.fillRect(0, 0, W, H); } else {
    const i = await load(`img/${bg}.webp`), k = i ? Math.max(W / i.width, H / i.height) : 1;
    x.fillStyle = '#222'; x.fillRect(0, 0, W, H);
    if (i) x.drawImage(i, (W - i.width * k) / 2, (H - i.height * k) / 2, i.width * k, i.height * k);
  }
  cuts.forEach((cut, i) => {
    const [cx, cy] = cell(i);
    x.save(); x.beginPath(); x.roundRect ? x.roundRect(cx, cy, CELL.w, CELL.h, 12) : x.rect(cx, cy, CELL.w, CELL.h); x.clip();
    x.drawImage(cut, cx, cy, CELL.w, CELL.h);
    x.restore();
  });
  const d = new Date(), date = `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.`;
  await Promise.all([document.fonts.load('54px Jua', '메리 크리스마스'), document.fonts.load('600 24px "Pretendard Variable"', date)]).catch(() => {});
  x.fillStyle = ink; x.textAlign = 'center';
  if (bg[0] !== '#') { x.shadowColor = '#000a'; x.shadowBlur = 14; }
  x.font = '400 54px Jua,sans-serif';
  x.fillText('메리 크리스마스', W / 2, 1136);
  x.textAlign = 'right';
  x.font = '600 24px "Pretendard Variable",Pretendard,sans-serif';
  x.fillText(date, W - CELL.x, 1196);
  return c;
}

// 화면 가득 카메라를 열고 네 번 찍는다. 다 고르면 shrink 와 같은 것을, 닫으면 null 을, 카메라를 못 쓰면 오류를 돌려준다
export async function booth(root, icon) {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error('camera');
  let face = 'user', stream = null, over = false;
  const open = async () => {
    stream?.getTracks().forEach(t => t.stop());
    stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: face, width: { ideal: 1280 }, height: { ideal: 960 } } });
  };
  await open();
  const el = document.createElement('div');
  el.className = 'booth';
  el.innerHTML = `
    <div class="btop"><button class="round" data-b="x" aria-label="닫기">${icon('<path d="M6 6l12 12M18 6 6 18"/>')}</button><b>네 컷 찍기</b><button class="round" data-b="flip" aria-label="앞뒤 카메라 바꾸기">${icon('<path d="M4 9a8 8 0 0 1 14-3l2 2M20 4v4h-4M20 15a8 8 0 0 1-14 3l-2-2M4 20v-4h4"/>')}</button></div>
    <div class="bview"><video playsinline muted autoplay></video><canvas hidden></canvas><b class="count"></b><i class="flash"></i></div>
    <div class="cuts">${'<i></i>'.repeat(4)}</div>
    <div class="bbar"><button class="big" data-b="go">찍기 시작</button></div>
    <div class="bbar pick" hidden><div class="themes">${THEMES.map(([n, bg], i) => `<button data-th="${i}" aria-label="${n}" style="background:${bg[0] === '#' ? bg : `url(img/${bg}.webp) center/cover`}"></button>`).join('')}</div><div class="two"><button class="soft" data-b="again">다시 찍기</button><button class="big" data-b="ok">이걸로 할게요</button></div></div>`;
  root.append(el);
  const $ = s => el.querySelector(s), video = $('video'), prev = $('canvas'), marks = [...el.querySelectorAll('.cuts i')];
  const show = () => { video.srcObject = stream; video.classList.toggle('mirror', face === 'user'); return video.play().catch(() => {}); };
  show();
  let cuts = [], theme = THEMES[0], made = null, round = 0;
  const nap = ms => new Promise(r => setTimeout(r, ms));

  function snap() {
    const c = sheet(CELL.w * 1.4, CELL.h * 1.4), x = c.getContext('2d'), vw = video.videoWidth, vh = video.videoHeight, k = Math.max(c.width / vw, c.height / vh);
    if (face === 'user') { x.translate(c.width, 0); x.scale(-1, 1); }        // 거울로 보던 모습 그대로
    x.drawImage(video, (c.width - vw * k) / 2, (c.height - vh * k) / 2, vw * k, vh * k);
    return c;
  }
  async function shoot() {
    const mine = ++round;
    cuts = [];
    marks.forEach(m => m.replaceChildren());
    el.dataset.on = 'shoot';
    while (!video.videoWidth && !over) await nap(60);        // 카메라가 켜지기 전에 눌렀으면 켜질 때까지 기다렸다 센다
    for (let i = 0; i < 4; i++) {
      for (let n = 3; n; n--) {
        $('.count').textContent = n;
        $('.count').animate([{ scale: 1.5, opacity: 0 }, { scale: 1, opacity: 1, offset: .25 }, { scale: .92, opacity: .9 }], { duration: 850 });
        await nap(850);
        if (over || mine !== round) return;
      }
      $('.count').textContent = '';
      $('.flash').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, easing: 'ease-out' });
      cuts.push(snap());
      marks[i].replaceChildren(cuts[i]);
      await nap(520);
      if (over || mine !== round) return;
    }
    el.dataset.on = 'pick';
    $('.bbar').hidden = true; $('.pick').hidden = false;
    await paint();
  }
  async function paint() {
    el.querySelectorAll('[data-th]').forEach((b, i) => b.setAttribute('aria-pressed', THEMES[i] === theme));
    made = await strip(cuts, theme);
    prev.width = W; prev.height = H;
    prev.getContext('2d').drawImage(made, 0, 0);
    prev.hidden = false;
  }
  return new Promise(done => {
    const close = v => { over = true; stream?.getTracks().forEach(t => t.stop()); el.remove(); done(v); };
    el.addEventListener('click', async e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.th) { theme = THEMES[b.dataset.th]; return paint(); }
      const k = b.dataset.b;
      if (k === 'x') close(null);
      else if (k === 'go') { b.parentNode.hidden = true; shoot(); }
      else if (k === 'again') { prev.hidden = true; $('.pick').hidden = true; shoot(); }
      else if (k === 'flip' && el.dataset.on !== 'shoot') { face = face === 'user' ? 'environment' : 'user'; try { await open(); } catch { face = 'user'; await open().catch(() => {}); } show(); }
      else if (k === 'ok' && made) { b.disabled = true; close(await shrink(made, W, H)); }
    });
  });
}
