(() => {
  const byId = id => document.getElementById('intro3-' + id);
  const T = byId('T');
  const band = byId('band');
  const canvas = byId('canvas');
  const context = canvas.getContext('2d');

  function update() {
    const tau = Number(T.value);
    const delta = Number(band.value);
    const ts = -Math.log(delta) * tau;
    const fraction = 1 - Math.exp(-1);
    const slope = (1 / tau).toFixed(2);
    byId('value').textContent = tau.toFixed(2) + ' 秒';
    T.setAttribute('aria-valuetext', tau.toFixed(2) + ' 秒');
    byId('answer').textContent = '经过 ' + tau.toFixed(2) + ' 秒达到终值的 63.2%。初始斜率为 ' +
      slope + ' 每秒，' + Math.round(delta * 100) + '% 调节时间为 ' + ts.toFixed(3) + ' 秒。';
    if (!context) return;

    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = context;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // 同一组刻度方便比较拖动前后的真实快慢。
    const left = 40, right = w - 16, top = 23, bottom = h - 38;
    const x = t => left + t * (right - left) / 4.5;
    const y = value => bottom - value * (bottom - top) / 1.16;
    const ink = '#4a382d', faint = '#dedad1', orange = '#ac430e', green = '#17624d';
    function text(label, px, py, color = ink, align = 'center') {
      ctx.textAlign = align;
      ctx.textBaseline = 'middle';
      ctx.font = '13px "Microsoft YaHei",sans-serif';
      ctx.fillStyle = color;
      ctx.fillText(label, px, py);
    }
    function line(x1, y1, x2, y2, color, width = 1, dash = []) {
      ctx.beginPath();
      ctx.setLineDash(dash);
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    function dot(px, py, color) {
      ctx.beginPath();
      ctx.arc(px, py, 4.5, 0, 2 * Math.PI);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.setLineDash([]);
      ctx.lineWidth = 1.25;
      ctx.strokeStyle = 'white';
      ctx.stroke();
    }
    ctx.fillStyle = '#cde8d8';
    ctx.fillRect(left, y(1 + delta), right - left, y(1 - delta) - y(1 + delta));
    for (let i = 0; i <= 4; i++) {
      line(x(i), top, x(i), bottom, i ? faint : ink);
      text(String(i), x(i), bottom + 13);
    }
    text('t (s)', right, bottom + 29, ink, 'right');
    text('h(t)', left - 7, top - 9, ink, 'right');
    for (const value of [0, 0.25, 0.5, 0.75, 1]) {
      line(left, y(value), right, y(value), !value ? ink : value === 1 ? green : faint, 1, value === 1 ? [3, 3] : []);
      text(String(value), left - 6, y(value), ink, 'right');
    }
    line(left, bottom, x(tau), y(1), ink, 1.2, [5, 4]);
    line(x(tau), bottom, x(tau), y(fraction), orange, 1, [3, 3]);
    line(left, y(fraction), x(tau), y(fraction), orange, 1, [3, 3]);
    line(x(ts), bottom, x(ts), y(1 - delta), green, 1.6, [4, 4]);
    ctx.beginPath();
    ctx.setLineDash([]);
    ctx.moveTo(left, bottom);
    for (let i = 1; i <= 700; i++) {
      const seconds = 4.5 * i / 700;
      ctx.lineTo(x(seconds), y(1 - Math.exp(-seconds / tau)));
    }
    ctx.strokeStyle = orange;
    ctx.lineWidth = 2.7;
    ctx.stroke();
    dot(x(ts), y(1 - delta), green);
    dot(x(tau), y(fraction), orange);
    text('T', x(tau) + 6, y(fraction) + 13, orange, 'left');
    text('tₛ = ' + ts.toFixed(3) + ' s', Math.max(left + 38, Math.min(right - 36, x(ts))), top - 1, green);
  }

  T.addEventListener('input', update);
  band.addEventListener('change', update);
  byId('reset').addEventListener('click', () => {
    T.value = '0.5';
    band.value = '0.05';
    update();
  });
  if ('ResizeObserver' in window) new ResizeObserver(update).observe(canvas);
  else window.addEventListener('resize', update);
  update();
})();

