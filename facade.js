// 밤 건물의 겉면(창틀 · 눈 쌓인 난간 · 벽 · 크리스마스 장식)과, 켜진 창에서 번져 나오는 빛을 한 장으로 그린다. 유리 자리는 비어 있어 뒤의 방과 글이 보인다.
// 부품 그림은 흐린 날 낮의 빛으로 되어 있다. 여기에 밤빛을 곱해 겉면을 만들고, 창 빛이 닿는 자리에는 원래 밝기를 그 빛의 색으로 되살린다.
// 그래서 눈과 난간처럼 밝은 것은 환하게, 검은 창틀은 모서리만 물든다.

// 배경마다 창밖으로 번지는 빛의 색
const GLOW = {
  dusk: '#ff7a4a', snow: '#86a6ee', berry: '#ff8fb9', sky: '#4b98ff', butter: '#ffc440', board: '#56b088', sea: '#3d8bff', sunset: '#ff9c78', paper: '#f3ece0',
  velvet: '#f0303f', leaf: '#45d493', bokeh: '#ffb04a', lilac: '#c6b4ff', gym: '#f4ab5e', night: '#7a77ff', white: '#ffffff', black: '#b4bad0',
  tree: '#6fce80', cabin: '#7ba2ee', knit: '#ff4d4d', kraft: '#ecc08c', aurora: '#6ce8bb', brick: '#f7ecd9', plaid: '#8cc08a', ember: '#ff7138', cookie: '#eab075',
};
const NIGHT = '#41506f';                         // 건물에 닿는 밤빛
const SAG = .14;                                 // 장식 그림 가운데가 처진 만큼(너비에 견줘)
const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
// 인터넷이 끊겨 못 받으면 받을 때까지 다시 받는다
const load = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => setTimeout(() => { i.src = src + '?' + Date.now(); }, 3000); i.src = src; });
const parts = Promise.all(['frame', 'ledge', 'concrete', 'swag', 'bow', 'frost', 'ball1', 'ball2', 'ball3', 'ball4'].map(n => load(`img/${n}.webp`)));

// 창틀 그림의 둘레 여덟 조각만 쓴다. 모서리는 그대로 두고 변만 늘이거나 줄인다(그림에서 창틀 굵기는 너비의 1/20)
function frame(c, img, x, y, w, h, f) {
  const s = img.width / 20, iw = img.width, ih = img.height;
  const sx = [0, s, iw - s], sw = [s, iw - 2 * s, s], sy = [0, s, ih - s], sh = [s, ih - 2 * s, s];
  const dx = [x, x + f, x + w - f], dw = [f, w - 2 * f, f], dy = [y, y + f, y + h - f], dh = [f, h - 2 * f, f];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) if (i !== 1 || j !== 1) c.drawImage(img, sx[i], sy[j], sw[i], sh[j], dx[i], dy[j], dw[i], dh[j]);
}

// g: { w, h, u, f 창틀 굵기, ledge 난간 높이, bayW, bayH, pillar 왼쪽 벽, cols, rows, out 위아래로 더 그려 두는 높이 }
export async function facade(g) {
  const [fr, le, co, sw, bo, fo, ...balls] = await parts;
  const { w, h, u, f, ledge, bayW, bayH, pillar, cols, rows, out } = g, floor = ledge + bayH, tall = h + out * 2;
  const glass = (r, c) => [pillar + c * bayW + f, r * floor + ledge + f, bayW - 2 * f, bayH - 2 * f];
  const k = Math.min(3000 / w, Math.max(1.6, devicePixelRatio * 1.5)), at = (c, s = k) => c.setTransform(s, 0, 0, s, 0, out * s);

  // 낮빛 그대로의 겉면
  const day = canvas(w * k, tall * k), c = day.getContext('2d');
  at(c);
  for (let r = -1; r <= rows; r++) {
    for (let i = 0; i < cols; i++) frame(c, fr, pillar + i * bayW, r * floor + ledge, bayW, bayH, f);
    c.drawImage(co, 0, 0, co.width, Math.min(co.height, co.width * bayH / pillar), 0, r * floor + ledge, pillar, bayH);
  }
  // 난간 그림은 위에서 25% ~ 87% 가 눈과 난간이다. 눈은 위층 창틀에 살짝 걸치고, 층마다 다른 데를 잘라 써서 되풀이되어 보이지 않게
  const cut = le.width * .84, lap = 6 * u, high = (ledge + lap) / .62;
  for (let r = 0; r <= rows; r++) c.drawImage(le, (r * .618 % 1) * (le.width - cut), 0, cut, le.height, 0, r * floor - lap - high * .25, w, high);

  // 층마다 칸 사이에 늘어뜨린 전나무 장식과 리본. 장식 그림은 양 끝이 위에서 14% 자리에 있고, 가운데가 너비의 SAG 만큼 처진다
  const hang = (r, i) => [pillar + i * bayW, r * floor + ledge * .62], sag = bayW * SAG, deep = bayW * sw.height / sw.width;
  // 리본 아래에는 방울을 길이를 달리해 매단다(유리가 아니라 창틀 앞에 오게)
  const dress = (c, at, n, r) => {
    for (let i = 0; i < n; i++) { const [x, y] = at(i); c.save(); c.translate(x + bayW / 2, y); if ((i + r) % 2) c.scale(-1, 1); c.drawImage(sw, -bayW / 2 - u, -deep * .14, bayW + 2 * u, deep); c.restore(); }
    for (let i = 0; i <= n; i++) {
      const [x, y] = at(i), s = 35 * u, b = balls[(i * 3 + r * 5) % 4], w = (19 + (i + r) % 3 * 3) * u;
      c.drawImage(b, x - w / 2, y + (4 + (i * 2 + r) % 3 * 7) * u, w, w * b.height / b.width);
      c.drawImage(bo, x - s / 2, y - s * .42, s, s * bo.height / bo.width);
    }
  };
  for (let r = 0; r <= rows; r++) dress(c, i => hang(r, i), cols, r);
  // 장식에 감긴 꼬마전구 자리: 늘어진 줄을 따라 조금씩 어긋나게. 세 무리가 따로 천천히 밝아졌다 어두워진다
  const bulbs = [[], [], []], odd = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  for (let r = -1; r <= rows; r++) for (let i = 0; i < cols; i++) for (let j = 0; j < 9; j++) {
    const n = (r + 1) * 97 + i * 13 + j, t = (j + .5 + (odd(n) - .5) * .7) / 9, [x, y] = hang(r, i);
    bulbs[n % 3].push([x + t * bayW, y + sag * 4 * t * (1 - t) + (odd(n + 999) - .5) * 9 * u, .8 + odd(n + 77) * .5, n]);
  }
  const shine = (b, list) => {
    b.globalCompositeOperation = 'lighter';
    for (const [x, y, z, n] of list) {
      const [hot, mid, core] = { 2: ['255,92,72', '255,40,30', '#ffd9d0'], 5: ['92,232,140', '30,190,90', '#dcffe6'], 8: ['112,176,255', '50,120,255', '#dbe9ff'] }[n % 11] ?? ['255,190,96', '255,160,60', '#fff4d8'];      // 열에 일곱은 노란 전구, 사이사이 빨강 · 초록 · 파랑
      const g1 = b.createRadialGradient(x, y, 0, x, y, 11 * u * z);
      g1.addColorStop(0, `rgba(${hot},.9)`); g1.addColorStop(.24, `rgba(${mid},.44)`); g1.addColorStop(1, `rgba(${mid},0)`);
      b.fillStyle = g1; b.fillRect(x - 12 * u * z, y - 12 * u * z, 24 * u * z, 24 * u * z);
      b.fillStyle = core; b.beginPath(); b.arc(x, y, 1.6 * u * z, 0, 7); b.fill();
    }
  };
  const lamps = await Promise.all(bulbs.map(async list => {
    const cv = canvas(day.width, day.height), b = cv.getContext('2d');
    at(b);
    shine(b, list);
    return URL.createObjectURL(await new Promise(ok => cv.toBlob(ok, 'image/webp', .9)));
  }));

  // 밤빛을 곱한 겉면 + 창틀이 유리에 드리우는 그늘
  const night = canvas(day.width, day.height), n = night.getContext('2d');
  n.drawImage(day, 0, 0);
  n.globalCompositeOperation = 'multiply'; n.fillStyle = NIGHT; n.fillRect(0, 0, night.width, night.height);
  n.globalCompositeOperation = 'destination-in'; n.drawImage(day, 0, 0);
  // 꼬마전구의 따뜻한 빛이 장식과 눈 · 난간에 은은하게 닿는다
  const glow = canvas(w * .5, tall * .5), gl = glow.getContext('2d'), touch = canvas(day.width, day.height), th = touch.getContext('2d');
  at(gl, .5);
  gl.filter = `blur(${7 * u}px)`; gl.strokeStyle = '#ff9a3a'; gl.lineWidth = 17 * u;
  for (let r = 0; r <= rows; r++) for (let i = 0; i < cols; i++) { const [x, y] = hang(r, i); gl.beginPath(); gl.moveTo(x, y); gl.quadraticCurveTo(x + bayW / 2, y + sag * 2, x + bayW, y); gl.stroke(); }
  th.fillStyle = '#000'; th.fillRect(0, 0, touch.width, touch.height); th.drawImage(glow, 0, 0, touch.width, touch.height);
  th.globalCompositeOperation = 'multiply'; th.drawImage(day, 0, 0);
  th.globalCompositeOperation = 'destination-in'; th.drawImage(day, 0, 0);
  n.globalCompositeOperation = 'lighter'; n.globalAlpha = .62; n.drawImage(touch, 0, 0); n.globalAlpha = 1;
  n.globalCompositeOperation = 'destination-over';
  at(n);
  for (let r = -1; r <= rows; r++) for (let i = 0; i < cols; i++) {
    const [x, y, gw, gh] = glass(r, i);
    for (const [x1, y1, a] of [[0, 24, .6], [13, 0, .46], [-10, 0, .32], [0, -10, .28]]) {
      const ox = x1 < 0 ? x + gw : x, oy = y1 < 0 ? y + gh : y, q = n.createLinearGradient(ox, oy, ox + x1 * u, oy + y1 * u);
      q.addColorStop(0, `rgba(3,6,14,${a})`); q.addColorStop(1, 'rgba(3,6,14,0)');
      n.fillStyle = q; n.fillRect(x, y, gw, gh);
    }
    if (r < 0 || r === rows) { n.fillStyle = '#0d1524'; n.fillRect(x, y, gw, gh); }
    else { n.save(); n.globalAlpha = .5; if ((r * cols + i) % 2) { n.translate(2 * x + gw, 0); n.scale(-1, 1); } n.drawImage(fo, x, y, gw, gh); n.restore(); }      // 유리 가장자리의 성에
  }

  const s = .5, dots = canvas(w * s, tall * s), beam = canvas(w * s, tall * s), hit = canvas(day.width, day.height);
  // 난간과 장식만 있는 띠 한 줄(거리 그림 위에 얹는다), 왼쪽 칸 위에 거는 장식
  function strip(cv, wide, top, deepU, withLedge) {
    const n = Math.max(1, Math.round((wide - top) / bayW)), step = (wide - top) / n, q = canvas(wide * k, deepU * k), a = q.getContext('2d'), y0 = withLedge ? out : 0;
    const put = fit => { a.setTransform(k, 0, 0, k, 0, y0 * k); fit(); a.setTransform(1, 0, 0, 1, 0, 0); };
    put(() => { if (withLedge) a.drawImage(le, 0, 0, cut, le.height, 0, -lap - high * .25, wide, high); });
    const posts = i => [top + i * step, withLedge ? ledge * .62 : 8 * u];
    put(() => { a.scale(step / bayW, 1); dress(a, i => [posts(i)[0] * bayW / step, posts(i)[1]], n, 1); });
    const keep = canvas(q.width, q.height); keep.getContext('2d').drawImage(q, 0, 0);
    a.globalCompositeOperation = 'multiply'; a.fillStyle = '#7d86a0'; a.fillRect(0, 0, q.width, q.height);
    a.globalCompositeOperation = 'destination-in'; a.drawImage(keep, 0, 0);
    a.globalCompositeOperation = 'source-over';
    put(() => shine(a, Array.from({ length: n * 9 }, (_, j) => { const i = Math.floor(j / 9), t = (j % 9 + .5 + (odd(j + 5) - .5) * .7) / 9, [x, y] = posts(i); return [x + t * step, y + sag * 4 * t * (1 - t) + (odd(j + 999) - .5) * 9 * u, .8 + odd(j + 77) * .5, j]; })));
    cv.width = q.width; cv.height = q.height; cv.getContext('2d').drawImage(q, 0, 0);
    Object.assign(cv.style, { width: wide + 'px', height: deepU + 'px' });
    return cv;
  }

  return {
    glass, lamps,
    band: cv => strip(cv, w, pillar, out + 96 * u, true),
    trim: (cv, wide) => strip(cv, wide, 0, 92 * u, false),
    // 겉면 한 장을 cv 에 그린다. lit: 켜진 창들 [[줄, 칸, 배경 이름], …]
    draw(cv, lit) {
      cv.width = night.width; cv.height = night.height;
      const p = cv.getContext('2d');
      p.drawImage(night, 0, 0);
      if (!lit.length) return;
      const o = dots.getContext('2d'), b = beam.getContext('2d');
      b.globalCompositeOperation = 'source-over'; b.clearRect(0, 0, beam.width, beam.height); b.globalCompositeOperation = 'lighter';
      for (const [blur, grow, al] of [[9, 3, 1], [40, -4, .7], [118, -20, .5]]) {        // 창 바로 곁은 또렷하게, 멀리는 넓고 옅게
        o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, dots.width, dots.height); at(o, s);
        for (const [r, i, bg] of lit) { const [x, y, gw, gh] = glass(r, i), m = grow * u; o.fillStyle = GLOW[bg] ?? '#fff'; o.fillRect(x - m, y - m, gw + 2 * m, gh + 2 * m); }
        b.filter = `blur(${blur * u * s}px)`; b.globalAlpha = al; b.drawImage(dots, 0, 0);
      }
      b.filter = 'none'; b.globalAlpha = 1;
      // 닿은 빛 × 원래 밝기를 겉면에 더한다
      const q = hit.getContext('2d');
      q.globalCompositeOperation = 'source-over'; q.fillStyle = '#000'; q.fillRect(0, 0, hit.width, hit.height); q.drawImage(beam, 0, 0, hit.width, hit.height);
      q.globalCompositeOperation = 'multiply'; q.drawImage(day, 0, 0);
      q.globalCompositeOperation = 'destination-in'; q.drawImage(day, 0, 0);
      p.globalCompositeOperation = 'lighter'; p.drawImage(hit, 0, 0);
      // 꺼진 이웃 창의 유리에도 아주 옅게 비친다
      p.globalCompositeOperation = 'destination-over'; p.globalAlpha = .13;
      at(p); p.beginPath();
      const on = new Set(lit.map(([r, i]) => r * cols + i));
      for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) if (!on.has(r * cols + i)) p.rect(...glass(r, i));
      p.clip(); p.setTransform(1, 0, 0, 1, 0, 0); p.drawImage(beam, 0, 0, cv.width, cv.height);
    },
  };
}
