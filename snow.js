// 앞 화면에 내리는 눈. 멀리 있는 것은 작고 느리게, 앞에 있는 것은 크고 흐리게 몇 송이만 내린다.
export function mountSnow(cv) {
  const c = cv.getContext('2d'), flakes = [], rnd = (a, b) => a + Math.random() * (b - a);
  const dot = document.createElement('canvas'), d = dot.getContext('2d');
  dot.width = dot.height = 64;
  const q = d.createRadialGradient(32, 32, 0, 32, 32, 32);
  q.addColorStop(0, '#fff'); q.addColorStop(.35, '#ffffffd0'); q.addColorStop(1, '#fff0');
  d.fillStyle = q; d.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 84; i++) {
    const near = i % 14 === 0, z = near ? rnd(2.6, 4.2) : rnd(.6, 1.5);
    flakes.push({ x: Math.random(), y: Math.random(), z, a: near ? rnd(.12, .24) : rnd(.35, .8), w: rnd(.25, .7), t: rnd(0, 9) });
  }
  let W = 0, H = 0, last = 0;
  const fit = () => { W = cv.width = cv.clientWidth; H = cv.height = cv.clientHeight; };
  new ResizeObserver(fit).observe(cv);
  fit();
  function step(t) {
    const dt = Math.min(50, t - last) / 1000, u = H / 1080;
    last = t;
    c.clearRect(0, 0, W, H);
    const wind = Math.sin(t / 7300) * .5 + Math.sin(t / 3100) * .22;                // 바람은 모두 함께 맞는다
    for (const f of flakes) {
      f.y += dt * (34 + 30 * f.z) / 1080;
      f.x += dt * (wind * 20 * f.z + Math.sin(t / 1000 * f.w + f.t) * 9) * u / W;
      if (f.y > 1.03) { f.y = -.03; f.x = Math.random(); }
      if (f.x > 1.03) f.x = -.03; else if (f.x < -.03) f.x = 1.03;
      const s = f.z * 5.4 * u;
      c.globalAlpha = f.a;
      c.drawImage(dot, f.x * W - s / 2, f.y * H - s / 2, s, s);
    }
    requestAnimationFrame(step);
  }
  requestAnimationFrame(t => { last = t; step(t); });
}
