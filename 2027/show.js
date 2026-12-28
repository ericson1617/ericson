/* 阿光的 2027 跨年倒數。網址加 ?now=2026-12-31T23:59:40 可以彩排（台灣時間）。
   煙火是固定的劇本，位置用時間算出來：每個人看到的都一樣，晚到會直接接上正在放的那一段。
   阿光說的話在 TALK、ACTS、HUGS，桌布在 WALL；會動的阿光在 aguang.js，紙飛機和心願星星在 wish.js，12/31 來陪他的豆豆人在 pals.js。 */
(() => {
  const $ = (id) => document.getElementById(id), body = document.body, TAU = Math.PI * 2;
  const TARGET = Date.UTC(2026, 11, 31, 16), SHOW = 300, GIFT_END = Date.UTC(2027, 0, 1, 16); // 台灣時間 1/1 00:00；煙火放 300 秒；1/2 00:00 收起桌布
  const SHIFT = (() => { const v = Date.parse((new URLSearchParams(location.search).get('now') || '') + '+08:00'); return v ? v - Date.now() : 0; })();
  const now = () => Date.now() + SHIFT, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (u) => (u < .5 ? 4 * u ** 3 : 1 - (2 - 2 * u) ** 3 / 2);
  let replay = 0; // 按「再放一次」之後，重新歸零的時刻
  const since = () => (replay ? Date.now() - replay : now() - TARGET) / 1000; // 歸零後幾秒，負的就是還沒到

  const guy = window.aguang ? aguang($('guy')) : null; if (guy) guy.ready = () => $('me').classList.add('live'); // 會動的阿光
  const WALL = { pc: '../assets/2027/desktop.jpg', phone: '../assets/2027/phone.jpg', small: ['../assets/2027/wall-pc.webp', '../assets/2027/wall-phone.webp'] };

  // ===== 阿光說的話 =====
  const TALK = {
    far: ['俺先來佔位子，你慢慢來，不急～', '這一年辛苦了，先坐下來休息一下吧。', '你一來，天上就多了一顆光。', '午夜過後，俺有一張限定桌布要送你。', '天上的星星是大家的心願，點一顆看看吧。', '一個人跨年也沒關係，俺在這裡陪你。'],
    eve: ['今天是 2026 的最後一天，謝謝你來陪俺。', '晚餐吃了沒？跨年也要好好吃飯喔 XD', '有想見的人，記得傳個訊息給他。', '天上的星星是大家的心願，點一顆看看吧。', '一個人跨年也沒關係，俺在這裡陪你。', '午夜過後，俺有一張限定桌布要送你。'],
    hour: ['倒杯熱的，找個舒服的位子坐好吧～', '等一下有 5 分鐘的煙火，俺準備很久了！', '想聽音樂和煙火聲，按右上角的「開音樂」。'],
    soon: ['快到了快到了，俺好緊張 🥹', '可以叫家人一起來看喔！', '想聽音樂和煙火聲，按右上角的「開音樂」。'],
    late: ['這麼晚還沒睡呀？早點休息，明天俺還在。'],
  };
  const HUGS = { 60: '深呼吸，這一年辛苦了。', 50: '謝謝 2026 年的自己，願意嘗試那麼多事。', 40: '沒做完的事，也沒關係。', 30: '所以，別怕。', 20: '準備好了嗎？一起數！' };
  const ACTS = [ // 第幾秒開始、標題（可以沒有）、一句話、阿光的動作（每 5 秒換下一個，輪完再從頭）
    [0, '2027 新年快樂！', '俺好開心，可以跟你一起走到這裡。', 'cheer cheer cheer point'],
    [20, '2、3、5、7、11', '獨一無二，跟你一樣。', 'point watch watch'],
    [50, '1、1、2、3、5、8', '今天的你，是前面每一個自己加起來的。', 'watch watch point'],
    [80, '咦，那是俺？', '不小心把自己也放上去了 XD', 'point point cheer'],
    [110, '', '放下一些迷惘，看見自己可能的光吧 ✨', 'watch watch point'],
    [140, '', '送給這一年，一直陪著你的人 ❤️', 'wish wish watch'],
    [170, '', '慢慢來，時間到了就會開花。', 'watch'],
    [200, '3、4、5、6、8', '每次多一點點，就會越來越圓滿。', 'point watch watch'],
    [230, '', '每一顆種子，都找得到自己的位置。', 'watch watch point'],
    [255, '', '先不急著許願，看一下就好。', 'watch'],
    [275, '', '2026 謝謝你，2027 請多指教！', 'cheer'],
  ];

  // ===== 線條：數字和阿光的臉都用線描出來，再沿著線平均排點 =====
  const D = ['M50 5C76 5 90 32 90 70S76 135 50 135 10 108 10 70 24 5 50 5Z', 'M26 30L56 5V135', 'M13 38C13 17 29 5 50 5S87 18 87 39C87 72 40 96 12 135H90', 'M14 20C23 10 36 5 50 5 71 5 85 17 85 36S69 66 44 66C72 66 90 79 90 100S72 135 48 135C31 135 17 128 9 115', 'M67 135V5L8 97H94', 'M84 5H28L20 61C29 53 41 48 53 48 75 48 90 66 90 90S73 135 48 135C32 135 18 128 10 116', 'M79 15C72 8 63 5 52 5 26 5 10 33 10 80 10 115 27 135 51 135S90 118 90 93 75 54 53 54 14 67 10 88', 'M10 5H90C66 42 50 84 42 135', 'M50 65C30 60 18 50 18 35 18 17 31 5 50 5S82 17 82 35C82 50 70 60 50 65 25 71 10 82 10 101 10 122 27 135 50 135S90 122 90 101C90 82 75 71 50 65Z'];
  const line = document.createElementNS('http://www.w3.org/2000/svg', 'path'), STEPS = 240;
  const trace = (d, turn) => { line.setAttribute('d', d); const len = line.getTotalLength(); return { len, p: Array.from({ length: STEPS + 1 }, (_, i) => { const q = line.getPointAtLength(len * i / STEPS); return turn ? [100 - q.x, 140 - q.y] : [q.x, q.y]; }) }; };
  const GLYPH = [...D.map((d) => trace(d)), trace(D[6], true)]; // 9 就是 6 轉半圈
  const FACE = [ // 阿光的煙火，照屋頂上那張圖描的：頭髮、臉、眼鏡、眼睛、嘴巴、白色挑染（顏色、線、點數、點的大小）
    ['255,158,92', ['M53 117 60 97 82 75 72 50 100 50 125 42 116 28 122 9 132 17 147 19 150 13 163 21 190 7 230 7 215 30 255 40 273 56 262 62 290 82 301 103 285 107 298 135 296 160 282 155 280 180 264 200 256 190 236 204'], 78, 1], ['255,158,92', ['M75 107 104 96 108 106 125 86 131 108 141 92 152 118 172 98 181 120 195 97 206 127'], 27, .8],
    ['255,226,196', ['M69 128C67 160 74 178 100 194 130 206 165 206 203 198', 'M205 172C214 160 240 164 242 180 240 198 222 204 205 197'], 34, .9], ['140,226,255', ['M73 112 124 117C126 140 112 149 100 149 86 149 74 140 73 112Z', 'M143 120 197 131C197 152 186 161 173 161 154 160 142 148 143 120Z', 'M126 120 141 127'], 48, .75],
    ['255,255,255', ['M108 119 103 137', 'M166 128 161 147'], 8, 1.1], ['255,130,160', ['M112 159C118 171 138 172 145 162'], 7, .9], ['255,255,255', ['M215 64C234 74 246 98 239 122 234 136 226 142 214 147L220 129 206 128C216 112 222 92 215 64'], 19, .85]];
  const even = (pts, n) => { const c = [...pts, pts[0]], len = [0]; for (let i = 1; i < c.length; i++) len.push(len[i - 1] + Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1])); const out = []; for (let i = 0, k = 0; i < n; i++) { const d = i / n * len[len.length - 1]; while (len[k + 1] < d) k++; const f = (d - len[k]) / (len[k + 1] - len[k] || 1); out.push([c[k][0] + (c[k + 1][0] - c[k][0]) * f, c[k][1] + (c[k + 1][1] - c[k][1]) * f]); } return out; }; // 一圈線上平均排點
  const along = (gl, n) => Array.from({ length: n }, (_, i) => { const u = i / Math.max(1, n - 1) * STEPS, k = Math.min(STEPS - 1, Math.floor(u)), f = u - k, a = gl.p[k], b = gl.p[k + 1]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; });

  // ===== 畫面大小、城市和屋頂（不會動的只畫一次）=====
  let W, H, R, B, wide, Q = 1, me, posed = ''; // R 畫布倍率、B 煙火半徑、Q 畫質、me 阿光的位置、posed 現在的動作
  const roof = { y: 0, drop: 0, th: 0 }, ridge = (x) => roof.y + (1 - x / W) * roof.drop;
  const g = $('fire').getContext('2d');
  const seeded = (s) => () => (s = s * 16807 % 2147483647) / 2147483647;
  const SPR = {}; const glow = (c) => SPR[c] || (SPR[c] = (() => { // 一顆光
    const e = document.createElement('canvas'), q = e.getContext('2d'), m = q.createRadialGradient(32, 32, 0, 32, 32, 32); e.width = e.height = 64;
    m.addColorStop(0, '#fff'); m.addColorStop(.16, `rgba(255,255,255,.95)`); m.addColorStop(.3, `rgba(${c},.75)`); m.addColorStop(.55, `rgba(${c},.2)`); m.addColorStop(1, `rgba(${c},0)`); q.fillStyle = m; q.fillRect(0, 0, 64, 64); return e;
  })());
  const HALO = {}; const halo = (c) => HALO[c] || (HALO[c] = (() => { // 炸開那一下的光暈，刻意很淡，不會閃眼睛
    const e = document.createElement('canvas'), q = e.getContext('2d'), m = q.createRadialGradient(64, 64, 0, 64, 64, 64); e.width = e.height = 128; [[0, .5], [.25, .3], [.55, .1], [1, 0]].forEach(([u, a]) => m.addColorStop(u, `rgba(${c},${a})`)); q.fillStyle = m; q.fillRect(0, 0, 128, 128); return e;
  })());
  const star = (q, x, y, r, a) => { q.globalAlpha = a; q.fillStyle = '#FFE08A'; q.beginPath(); for (let i = 0; i < 8; i++) { const d = i % 2 ? r * .3 : r, z = i * TAU / 8; q.lineTo(x + Math.sin(z) * d, y - Math.cos(z) * d); } q.fill(); q.globalAlpha = 1; };
  let twinkle = [];
  function still(id) { const c = $(id), r = Math.min(devicePixelRatio || 1, 2), q = c.getContext('2d'); c.width = W * r; c.height = H * r; q.setTransform(r, 0, 0, r, 0, 0); return q; }
  const css = (id, o) => { for (const k in o) $(id).style[k] = typeof o[k] === 'number' ? o[k] + 'px' : o[k]; };
  const REACH = { cheer: 236, point: 208, wave: 152 }, place = () => { const { x, ay, kk } = me, far = (REACH[posed] || 122) * kk; css('say', { right: W - x + far, bottom: H - ay + (crew.on ? (wide ? 245 : 312) : wide && H < 520 && body.dataset.phase === 'show' ? 500 : 205) * kk, maxWidth: Math.min(300, x - far - 14) }); }; // 手伸出去的時候，對話泡泡往左讓一點；手機橫放時移到頭上，才不會蓋到字幕
  function layout() {
    W = innerWidth; H = innerHeight; wide = W >= 640 && W > H * .85;
    R = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.2e6 / (W * H))) * (Q < 1 ? .7 : 1); $('fire').width = W * R; $('fire').height = H * R;
    B = Math.min(W * .36, H * .2, 230); roof.y = H - clamp(H * .2, 78, 215); roof.drop = Math.min(W * .12, 150, H * .13); roof.th = clamp(H * .062, 30, 64);
    const h = clamp(Math.min(H * .31, W * .52), 112, 320), kk = h / 558, w = 304 * kk, x = W * (wide ? .8 : .75), ay = ridge(x), y = ay - 365 * kk, mid = ridge(W / 2); me = { x, y, h, w, kk, ax: x - 2 * kk, ay }; // kk：阿光的 1 單位是幾個像素；ax、ay：他坐在屋頂上的那一點
    if (guy) { const [side, up, down] = guy.stage, dpr = Math.min(devicePixelRatio || 1, 2); $('guy').width = side * 2 * kk * dpr; $('guy').height = (up + down) * kk * dpr; css('guy', { left: me.ax - side * kk, top: ay - up * kk, width: side * 2 * kk, height: (up + down) * kk }); }
    css('me', { left: x - w / 2, top: y, width: w, height: h });
    crew.layout(); place();
    const head = crew.on ? h * .32 : 0; css('hug', { top: wide ? Math.min(H * .68, mid - 90) - head : y - 66 }); css('cap', { top: wide ? mid - 116 - head * 1.9 : y - 92 - 95 * kk }); // 豆豆人來了，字要往上讓
    css('after', { top: H * (wide ? .4 : .34) }); const roomy = wide && H >= 520; $('mail').textContent = roomy ? '✉️ 2026 年的你，留了一句話' : '✉️ 你的信'; css('mail', roomy ? { left: '50%', right: 'auto', top: mid + roof.th + 14, bottom: 'auto', transform: 'translateX(-50%)' } : { left: W > 700 ? 'auto' : 14, right: W > 700 ? 14 : 'auto', top: 'auto', bottom: W > 700 ? 40 : 'max(8px, env(safe-area-inset-bottom))', transform: 'none' }); // 右下角是回網站的小字，寬螢幕要往上讓
    css('gift', wide ? { left: W * .05, width: clamp(Math.min(W * .21, H * .4), 150, 360), top: H * .4 } : crew.on ? { left: 12, width: Math.min(W * .32, 176), top: y + 30 } : { left: 14, width: Math.min(W * .41, 176), top: Math.min(y + h * .3 + 14, H - 122 - Math.min(W * .41, 176) * .53) }); // 手機：下面要留給左下角的連結
    $('gift').style.setProperty('--low', crew.on && !wide ? '10%' : '40%'); // 星星
    const q = still('back'), r = seeded(77), n = Math.round(W * H / 7000); twinkle = [];
    q.fillStyle = '#fff'; for (let i = 0; i < n; i++) { q.globalAlpha = .2 + r() * .6; q.beginPath(); q.arc(r() * W, r() ** 1.4 * roof.y, .5 + r() * .9, 0, TAU); q.fill(); }
    for (let i = 0; i < (wide ? 18 : 10); i++) { const s = [r() * W, r() * roof.y * .75, 3 + r() ** 2 * 8]; if (i % 2) twinkle.push(s); else star(q, ...s, .9); }
    city(still('city')); relay = true; sky.layout();
  }
  function view() { // 給紙飛機和星星用：畫面大小、屋頂，和星星要避開的地方（no）
    const goal = dotGoal, party = since() >= 0, tight = !wide || H < 520, rect = (e) => { const q = e.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom]; }, { x, y, ay, kk } = me, tw = Math.min(H * (wide ? .34 : .25), 330 * clamp(H / 850, .5, 1.5)), tx = W * (wide ? .19 : .2);
    const cell = (key) => cellsFor(key).out.map(([a, b, h]) => [a, b, a + h * .714, b + h]), all = (l) => [Math.min(...l.map((r) => r[0])), Math.min(...l.map((r) => r[1])), Math.max(...l.map((r) => r[2])), Math.max(...l.map((r) => r[3]))], title = document.createRange(); title.selectNodeContents($('title'));
    let digits = []; const no = [rect(title), ...['share', 'sound', 'full'].map((k) => rect($(k))), [x - 122 * kk - 300, ay - 205 * kk - 95, x - 100 * kk, ay - 205 * kk], [x - 150 * kk, y - 40 * kk, x + 150 * kk, ay], [tx - tw * .12, roof.y - tw * .8, tx + tw * .12, H]];
    if (party) { no.push(all(cell('mini'))); if (!$('after').hidden) no.push(rect($('after'))); no.push(wide ? [0, H * .38, W * .05 + 380, H] : [0, y - 20, 200, H]); }
    else if (tight) digits = [...cell('wait'), ...[...$('units').children].map(rect)]; // 小螢幕：數字附近盡量不放星星，最後一分鐘再收起來
    else { const w = all(cell('wait')); w[3] += (w[3] - w[1]) * .3; no.push(w, all(cell('two')), [W / 2 - 230, 0, W / 2 + 230, 110]); } // 大螢幕：最後十秒的大數字和算式也要避開
    dotGoal = goal; return { W, H, wide, tight, me, crew: crew.on, ridge, drop: roof.drop, no, digits, low: wide ? roof.y - clamp(H * .13, 50, 130) : y - 12 };
  }
  const crew = pals({ calm, view: () => ({ W, H, wide, me, ridge, lite: Q < 1 }), relayout: () => layout(), cue: (...l) => cue(...l), look: (x, y) => { eye = { x, y, till: performance.now() + 300 }; }, say: (s, ms) => { say(s, ms, true); talkAt = Date.now(); }, quiet: () => { sayEnd = 0; talkAt = Date.now(); $('say').classList.remove('show'); } }); // 12/31 來陪阿光的豆豆人
  function city(q) {
    const r = seeded(11), k = clamp(H / 850, .5, 1.5), base = ridge(W * .3) + 30;
    for (const [col, lo, hi, a] of [['#2C3283', 60, 150, .75], ['#1C2160', 24, 96, 1]]) for (let x = -20; x < W; ) {
      const w = (24 + r() * 40) * k, h = (lo + r() * (hi - lo)) * k; q.globalAlpha = a; q.fillStyle = col; q.fillRect(x, base - h, w, h + 200);
      q.fillStyle = '#FFD98A'; for (let y = base - h + 9; y < base + 60; y += 11 * k) for (let z = x + 6; z < x + w - 6; z += 9 * k) if (r() < .13) { q.globalAlpha = a * (.25 + r() * .5); q.fillRect(z, y, 2.6 * k, 3.6 * k); }
      x += w + 1 + r() * 6;
    }
    q.globalAlpha = 1; { // 101
      const x = W * (wide ? .19 : .2), h = Math.min(H * (wide ? .34 : .25), 330 * k), w = h * .15, m = q.createLinearGradient(0, base - h, 0, base); m.addColorStop(0, '#6A72CC'); m.addColorStop(1, '#2A2F74'); q.fillStyle = m;
      const box = (y0, y1, w0, w1) => { q.beginPath(); q.moveTo(x - w0 / 2, base - h * y0); q.lineTo(x + w0 / 2, base - h * y0); q.lineTo(x + w1 / 2, base - h * y1); q.lineTo(x - w1 / 2, base - h * y1); q.fill(); };
      box(0, .26, w * 1.5, w * .92); for (let i = 0; i < 8; i++) box(.26 + i * .067, .327 + i * .067, w * .74, w * 1.04); box(.796, .84, w * .62, w * .5); box(.84, .88, w * .34, w * .26); box(.88, 1, w * .08, w * .02);
      q.fillStyle = 'rgba(255,220,140,.8)'; for (let i = 1; i < 9; i++) q.fillRect(x - w * .5, base - h * (.26 + i * .067), w, 1.6);
    }
    // 屋頂：跟阿光的明信片同一種藍瓦
    const a = Math.atan2(-roof.drop, W), L = Math.hypot(W, roof.drop) + 40, th = roof.th, tw = th * 1.5, ink = '#150A4E';
    q.fillStyle = '#120842'; q.beginPath(); q.moveTo(0, ridge(0)); q.lineTo(W, ridge(W)); q.lineTo(W, H); q.lineTo(0, H); q.fill();
    q.save(); q.translate(-10, ridge(-10)); q.rotate(a); q.fillStyle = '#2B1899'; q.fillRect(0, th * .8, L, th * .62); q.lineWidth = Math.max(2, th * .055); q.strokeStyle = ink; q.lineJoin = 'round';
    for (let x = -tw * .4, i = 0; x < L; x += tw, i++) { // 一片一片的瓦
      const s = th * .55, e = th * .16; q.beginPath(); q.moveTo(x + s, 0); q.lineTo(x + s + tw, 0); q.lineTo(x + tw + e, th - e); q.quadraticCurveTo(x + tw, th, x + tw - e * 1.4, th); q.lineTo(x + e, th); q.quadraticCurveTo(x - e * .4, th, x + e * .5, th - e); q.closePath();
      const m = q.createLinearGradient(0, 0, 0, th); m.addColorStop(0, i % 3 ? '#3B52CF' : '#4660DC'); m.addColorStop(1, i % 2 ? '#2B3AAE' : '#3043BC'); q.fillStyle = m; q.fill(); q.stroke();
      q.save(); q.strokeStyle = 'rgba(140,165,255,.5)'; q.beginPath(); q.moveTo(x + s + tw * .1, th * .16); q.lineTo(x + s + tw * .62, th * .16); q.stroke(); q.restore();
    }
    q.fillStyle = '#DCE4FF'; q.fillRect(0, -th * .07, L, th * .11); q.fillStyle = ink; q.fillRect(0, th * 1.4, L, th * .09);
    const n = Math.floor(L / (th * .95)); q.globalCompositeOperation = 'lighter'; for (let i = 0; i <= n; i++) { const x = i * L / n, y = th * (1.5 + .26 * Math.abs(Math.sin(i * Math.PI / 3)) + .1), z = th * .62; q.drawImage(glow('255,200,110'), x - z / 2, y - z / 2, z, z); } // 屋簷的小燈
    q.restore();
  }

  // ===== 倒數的光點：每一位數字有固定一群光，換數字時自己飛過去 =====
  const N = 320, HUE = ['130,222,255', '168,214,255', '214,206,255', '255,216,170', '255,206,110'], YOU = '255,120,170';
  const dots = Array.from({ length: N }, () => ({ x0: 0, y0: 0, x1: 0, y1: 0, t0: 0, d: 1, bow: 0, on: 1, c: HUE[0] }));
  const at = (p, t) => { const u = clamp((t - p.t0) / p.d, 0, 1), e = ease(u), b = Math.sin(u * Math.PI) * p.bow, x = p.x1 - p.x0, y = p.y1 - p.y0; return [p.x0 + x * e - y * b, p.y0 + y * e + x * b, u]; };
  const fly = (p, x, y, t, d, wait = 0, bow = 0) => { const [a, b] = at(p, t); Object.assign(p, { x0: a, y0: b, x1: x, y1: y, t0: t + wait, d: calm ? 1 : d, bow }); };
  let mode = '', text = '', cells, dotSize = 20, dotGoal = 20, relay = false, born = 0;
  function cellsFor(key) {
    const out = [], put = (x, y, h, n) => { for (let i = 0; i < n; i++) out.push([x + i * h * .914, y, h]); };
    if (key === 'wait') {
      const h = wide ? clamp(Math.min(W * .1, H * .25), 50, 215) : Math.min(W * .235, H * .125), gw = h * 1.628, gg = h * (wide ? .52 : .44), cols = wide ? 4 : 2, x0 = (W - cols * gw - (cols - 1) * gg) / 2, y0 = wide ? H * (H < 480 ? .43 : .37) - h / 2 : H * .178, dy = h + clamp(H * .07, 42, 62);
      [...$('units').children].forEach((s, i) => { const x = x0 + (i % cols) * (gw + gg), y = y0 + (wide ? 0 : i >> 1) * dy; put(x, y, h, 2); s.style.left = x + gw / 2 + 'px'; s.style.top = y + h * 1.05 + 'px'; });
      dotGoal = h / 11.5 * 1.95; return { out, gap: h / 11.5 };
    }
    if (key === 'mini') { const h = clamp(Math.min(W * .09, H * .075), 24, 72); put((W - h * 3.456) / 2, wide ? 20 : 72, h, 4); dotGoal = h / 7; return { out, gap: Math.max(h / 15, 2.6) }; }
    if (key === 'year') { const h = clamp(Math.min(W * .15, H * .16), 44, 170); put((W - h * 3.456) / 2, H * (wide ? .1 : .115), h, 4); dotGoal = h / 8.5; return { out, gap: Math.max(h / 22, 3) }; }
    const two = key === 'two', h = two ? Math.min(H * .44, W * .5) : Math.min(H * .5, W * 1.02), y = Math.max(H * (two ? .37 : .4) - h / 2, two ? 60 : 96);
    put((W - h * (two ? 1.628 : .714)) / 2, y, h, two ? 2 : 1); dotGoal = clamp(h / 14, 15, 34); return { out, gap: h / (two ? 46 : 90) };
  }
  function arrange(txt, t, all, first) {
    const per = Math.floor(N / txt.length);
    for (let k = 0; k < txt.length; k++) {
      if (!all && text[k] === txt[k]) continue;
      const [x, y, h] = cells.out[k], gl = GLYPH[txt[k]], n = clamp(Math.round(gl.len / 140 * h / cells.gap), 6, per), ps = along(gl, n);
      for (let i = 0; i < per; i++) {
        const p = dots[k * per + i], j = Math.floor(i * n / per), X = x + ps[j][0] * h / 140, Y = y + ps[j][1] * h / 140, slow = first || mode === 'year' || mode === 'mini';
        p.on = i === 0 || Math.floor((i - 1) * n / per) !== j; p.c = HUE[mode === 'wait' ? clamp(Math.floor(X / W * 5), 0, 4) : 4];
        fly(p, X, Y, t, slow ? 1500 + Math.random() * 900 : all ? 620 : 430, slow ? Math.random() * 900 : Math.random() * 90, slow ? (Math.random() - .5) * .9 : (Math.random() - .5) * .3);
      }
    }
  }
  function lights(T, t) {
    const n = Math.ceil(-T), key = T < -60 ? 'wait' : T < 0 ? (n > 9 ? 'two' : 'one') : T < 9 ? 'gone' : T < 20 ? 'year' : 'mini', year = key === 'year' || key === 'mini';
    const txt = key === 'wait' ? [n / 86400, n / 3600 % 24, n / 60 % 60, n % 60].map((v) => String(Math.floor(v)).padStart(2, '0')).join('') : year ? '2027' : key === 'gone' ? '' : String(n);
    if (key !== mode || relay) {
      const first = !born, from = mode; mode = key; relay = false;
      if (first) { born = t; const s = start(); for (const p of dots) Object.assign(p, { x0: s[0], y0: s[1], x1: s[0], y1: s[1], t0: t, d: 1 }); }
      if (key === 'gone') for (const p of dots) { const a = Math.random() * TAU, d = Math.min(W, H) * (.25 + Math.random() * .6), [x, y] = at(p, t); fly(p, x + Math.cos(a) * d, y + Math.sin(a) * d, t, 1500); p.on = 1; }
      else { if (year && !first && from !== 'year' && from !== 'mini') for (const p of dots) { const x = Math.random() * W; Object.assign(p, { x0: x, x1: x, y0: ridge(x), y1: ridge(x), t0: t, d: 1 }); } cells = cellsFor(key); arrange(txt, t, true, first); }
    } else if (txt !== text) arrange(txt, t, false);
    text = txt; dotSize += (dotGoal - dotSize) * .14;
    const all = key === 'gone' ? clamp(1 - T / 1.5, 0, 1) : key === 'year' && T < 10 ? T - 9 : 1; if (all <= 0) return;
    for (let i = N - 1; i >= 0; i--) {
      const p = dots[i], [x, y, u] = at(p, t), v = p.on ? 1 : 1 - u; if (v <= 0) continue;
      const z = dotSize * (i ? 1 : 1.7); g.globalAlpha = all * v * (.86 + .14 * Math.sin(t / 380 + i * 1.3));
      g.drawImage(glow(i ? p.c : YOU), x - z / 2 + Math.sin(t / 900 + i) * .7, y - z / 2 + Math.cos(t / 1100 + i * 1.7) * .7, z, z);
    }
  }
  function start() { // 從首頁按鈕進來：光從按下去的地方散開，煙火放完了就直接重播；直接打開網址：從阿光手邊飛起來
    try { const s = JSON.parse(sessionStorage.getItem('ny-from')); sessionStorage.removeItem('ny-from'); if (s && Date.now() - s.t < 15000) { if (since() >= SHOW) replay = Date.now() + 10400; return [s.x * W, s.y * H]; } } catch (e) { /* 沒有就算了 */ }
    return [me.x - me.w * .45, me.y + me.h * .6];
  }

  // ===== 煙火劇本 =====
  const GOLD = '255,206,104', PINK = '255,126,168', CYAN = '116,224,255', GREEN = '146,240,172', VIOLET = '192,154,255', WHITE = '255,243,220', RED = '255,108,100', ORANGE = '255,160,80', MIX = [GOLD, PINK, CYAN, GREEN, VIOLET, RED, ORANGE];
  const show = []; {
    const r = seeded(20270101), rr = (a, b) => a + r() * (b - a), one = (a) => a[Math.floor(r() * a.length)];
    const on = (t, g = .3125) => Math.round(t / g) * g; // 對準音樂的拍子：每分鐘 96 拍，一拍 .625 秒
    const add = (t, o = {}) => show.push({ t, x: rr(.1, .9), y: rr(.13, .4), size: rr(.8, 1.12), col: one(MIX), kind: 'ball', rise: rr(.95, 1.35), sway: rr(-.04, .04), id: show.length + 1, ...o });
    const row = (t, n, o = {}) => { for (let i = 0; i < n; i++) add(on(t, .625) + i * .06, { x: n === 1 ? .5 : .13 + .74 * i / (n - 1), y: .17 + .13 * ((i * 2 + n) % 3) / 2, size: Math.min(1.3, 2 / Math.sqrt(n + 1)), rise: 1.2, ...o }); };
    const big = (t, o) => add(on(t), { x: .5, y: .34, sway: 0, rise: 1.3, ...o }), pair = (t, o) => [.25, .75].forEach((x, i) => big(t + i * .3125, { x, y: .3, size: .95, ...o, col: (o.cols || MIX)[i] }));
    const me = (t, x, y, size) => FACE.forEach(([col, , , dot], k) => big(t, { kind: 'face', k, dot, x, y, size, col, sway: k ? 0 : .02, quiet: k > 0 }));
    for (let t = 1; t < 296; t += rr(.5, 1.1)) add(t, { size: rr(.26, .44), x: rr(.04, .96), y: rr(.42, .56), far: true, rise: .8 }); // 遠方的小煙火，天空才不會空掉
    // 開場
    big(0, { kind: 'year', y: .3, size: 1.05, col: GOLD }); for (let i = 0; i < 8; i++) add(.3125 + i * .15625, { x: i < 4 ? .06 + .1 * i : .64 + .1 * (i - 4), y: .2 + .06 * (i % 3), size: .95, rise: 1.3 });
    for (let t = 1.9; t < 19; t += rr(.24, .46)) add(on(t), { kind: one(['ball', 'ball', 'ball', 'ring', 'willow']) });
    [2, 3, 5, 7, 11].forEach((n, i) => { row(21.6 + i * 3.1, n, { col: MIX[i] }); row(37.8 + i * 2.4, n, { col: MIX[(i + 3) % 7], kind: 'ring' }); });
    [1, 1, 2, 3, 5, 8].forEach((n, i) => { row(51.5 + i * 2.5, n, { col: MIX[(i + 2) % 7], kind: i % 2 ? 'ring' : 'ball' }); row(67.5 + i * 2, n, { col: MIX[(i + 4) % 7] }); });
    me(81.8, .5, .33, 1.5); me(88, .24, .3, 1.05); me(88.5, .76, .3, 1.05); me(94.4, .5, .33, 1.35); [.18, .5, .82].forEach((x, i) => me(100 + i * .5, x, .3, .85)); me(105.6, .5, .34, 1.6);
    big(111.8, { kind: 'star', size: 1.6, col: GOLD }); pair(116, { kind: 'star', size: 1.15, cols: [CYAN, PINK] }); for (let i = 0; i < 7; i++) add(120.3125 + i * .3125, { kind: 'star', x: .11 + .13 * i, y: .22 + .12 * (i % 2), size: .62, col: MIX[i], sway: 0 });
    big(125.6, { kind: 'star', size: 1.8, col: WHITE }); big(125.7, { kind: 'star', size: 1, col: GOLD }); pair(130.4, { kind: 'star', size: 1.2, cols: [GREEN, VIOLET] }); for (let i = 0; i < 9; i++) add(134.375 + i * .15625, { kind: 'star', x: rr(.08, .92), y: rr(.14, .46), size: rr(.4, .8), col: i % 2 ? WHITE : GOLD, sway: 0 });
    big(141.8, { kind: 'heart', size: 1.35, col: RED }); pair(146.4, { kind: 'heart', cols: [PINK, PINK] }); [[151, .18, .7, VIOLET], [151.3, .5, .8, RED], [151.6, .82, .7, VIOLET]].forEach(([t, x, size, col]) => big(t, { kind: 'heart', x, size, col })); big(156, { kind: 'heart', size: 1.5, col: PINK }); big(156.1, { kind: 'heart', size: .9, col: WHITE }); pair(161, { kind: 'heart', cols: [RED, RED] }); big(166, { kind: 'heart', size: 1.6, col: PINK });
    [[171.8, .5, 3, PINK], [176.2, .27, 5, GOLD], [176.6, .73, 5, GOLD], [181, .5, 2, CYAN], [185.2, .22, 7, VIOLET], [185.6, .78, 3, GREEN], [190, .5, 5, RED], [194.4, .3, 4, ORANGE], [194.8, .7, 4, PINK]].forEach(([t, x, k, col]) => big(t, { kind: 'rose', k, x, size: x === .5 ? 1.5 : 1.1, col }));
    [3, 4, 5, 6, 8].forEach((k, i) => { big(201.8 + i * 2.6, { kind: 'poly', k, size: 1.3, col: MIX[i] }); big(218 + i * .3, { kind: 'poly', k, x: .14 + .18 * i, y: .3, size: .8, col: MIX[i] }); }); big(215, { kind: 'ring', size: 1.6, col: WHITE }); big(224.5, { kind: 'ring', size: 1.6, col: GOLD }); big(224.6, { kind: 'ring', size: 1.55, col: PINK });
    [[231.8, .5, 1.45], [236.6, .24, 1], [237.1, .76, 1], [242, .5, 1.25], [247.6, .5, 1.75]].forEach(([t, x, size]) => big(t, { kind: 'sun', x, size, col: x === .5 ? GOLD : ORANGE }));
    [[255.8, .5, 1.6], [258, .24, 1.3], [259.4, .78, 1.35], [262, .42, 1.5], [264.2, .66, 1.45], [266.4, .16, 1.3], [268, .86, 1.3], [270.4, .5, 1.75], [272.6, .3, 1.3], [273, .72, 1.3]].forEach(([t, x, size]) => add(on(t), { kind: 'willow', x, y: rr(.16, .26), size, col: GOLD }));
    for (let t = 275.6; t < 295.5; t += Math.max(.13, .4 - (t - 275) * .014) * rr(.7, 1.3)) add(on(t, .15625), { kind: one(['ball', 'ball', 'ball', 'ring', 'willow', 'star']), size: rr(.8, 1.35) });
    row(296.4, 9, { kind: 'willow', col: GOLD, size: 1.25 }); big(297.5, { kind: 'year', y: .29, size: 1.15, col: WHITE });
  }
  function dirs(s) { // 每一顆火花的方向；圖案就是線上的點
    const r = seeded(s.id * 7919), out = [], push = (x, y) => out.push(x, y), curve = (n, f) => even(Array.from({ length: 720 }, (_, i) => f(i / 720 * TAU)), n).forEach(([x, y]) => push(x, y));
    if (s.kind === 'year') [2, 0, 2, 7].forEach((d, k) => along(GLYPH[d], 46).forEach(([x, y]) => push((x + k * 128 - 242) / 100, (y - 70) / 100)));
    else if (s.kind === 'face') { const [, lines, n] = FACE[s.k], gl = lines.map((l) => trace(l)), all = gl.reduce((v, l) => v + l.len, 0); for (const l of gl) along(l, Math.max(3, Math.round(n * l.len / all))).forEach(([x, y]) => push((x - 176) / 122, (y - 106) / 122)); }
    else if (s.kind === 'star') curve(68, (a) => [Math.cos(a) ** 3 * 1.1, Math.sin(a) ** 3 * 1.3]);
    else if (s.kind === 'heart') curve(84, (a) => { const q = 1 - Math.sin(a); return [Math.cos(a) * q * .8, -Math.sin(a) * q * .8 - .75]; });
    else if (s.kind === 'rose') curve(s.k > 4 ? 170 : 130, (a) => [Math.cos(a) * Math.cos(s.k * a), -Math.sin(a) * Math.cos(s.k * a)]);
    else if (s.kind === 'poly') { const n = s.k, m = Math.round(78 / n); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = -TAU / 4 + i * TAU / n, b = a + TAU / n, u = j / m; push(Math.cos(a) * (1 - u) + Math.cos(b) * u, Math.sin(a) * (1 - u) + Math.sin(b) * u); } }
    else if (s.kind === 'sun') for (let i = 0; i < 170; i++) { const a = i * 137.508 / 360 * TAU, q = Math.sqrt((i + .5) / 170); push(Math.cos(a) * q, Math.sin(a) * q); }
    else if (s.kind === 'ring') { const k = s.size > 1.5 ? 1 : .35 + r() * .6, z = s.size > 1.5 ? 0 : (r() - .5) * 1.4; for (let i = 0; i < 58; i++) { const a = i / 58 * TAU, x = Math.cos(a), y = Math.sin(a) * k; push(x * Math.cos(z) - y * Math.sin(z), x * Math.sin(z) + y * Math.cos(z)); } }
    else for (let i = 0, n = s.kind === 'willow' ? 62 : 88; i < n; i++) { const u = r() * 2 - 1, a = r() * TAU, q = Math.sqrt(1 - u * u) * (.86 + r() * .14); push(Math.cos(a) * q, i % 2 ? u : Math.sin(a) * q); }
    return out;
  }
  const FEEL = { ball: [2.6, 3.3, 30, .1, 2.1], ring: [2.6, 3.1, 20, .07, 2.6], willow: [4.6, 2, 36, .55, 1.8], face: [5.4, 4.2, 5, .04, 2] }, DRAWN = [4.6, 4.4, 6, .045, 2]; // 壽命、散開多快、下墜、尾巴、線寬
  function burst(s, a, T) {
    const x = s.x * W, y = s.y * H, rad = Math.min(B * s.size, W * .46 / ({ year: 2.45, face: 1.05, star: 1.1, heart: 1.05 }[s.kind] || 1)), [life, k, fall, tail, lw] = FEEL[s.kind] || DRAWN;
    if (a < 0) { // 往上衝的光點
      const up = (u) => { const v = Math.max(0, u); return [x + s.sway * (1 - v) * W, roof.y + 40 + (y - roof.y - 40) * (1 - (1 - v) ** 2)]; }, u = 1 + a / s.rise, [x1, y1] = up(u), [x2, y2] = up(u - .1);
      if (s.quiet) return; g.globalAlpha = s.far ? .35 : .8; g.strokeStyle = `rgb(${s.col})`; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x2, y2); g.lineTo(x1, y1); g.stroke(); return;
    }
    const d = s.d || (s.d = dirs(s)), hold = FEEL[s.kind] ? .5 : .62, fade = (a < life * hold ? 1 : 1 - (a - life * hold) / (life * (1 - hold))) * (s.far ? .6 : 1), parts = s.kind === 'willow' ? 4 : 1, G = fall * H / 800, spark = s.kind === 'ball' && s.id % 2 && a > .9, beat = Math.floor(T * 14), hop = Q < 1 ? 4 : 2;
    if (a < .22 && !s.quiet) { const z = rad * 2.8, v = 1 - a / .22; g.globalAlpha = .55 * v * v; g.drawImage(halo(s.col), x - z / 2, y - z / 2, z, z); }
    const dotted = !FEEL[s.kind] || s.kind === 'face', z = dotted ? clamp(B / 170, .75, 1.35) * (s.kind === 'sun' ? 13 : 15.5) * clamp(rad / B, .6, 1.25) * (s.dot || 1) : 0, bead = dotted && glow(s.col);
    for (let q = 0; q < parts; q++) {
      const a1 = Math.max(0, a - tail * q / parts), a0 = Math.max(0, a - tail * (q + 1) / parts), e1 = 1 - Math.exp(-k * a1), e0 = 1 - Math.exp(-k * a0), f1 = G * a1 * a1, f0 = G * a0 * a0;
      g.globalAlpha = fade * (1 - q / parts * .85); g.strokeStyle = `rgb(${a < .1 ? WHITE : s.col})`; g.lineWidth = lw * (Q < 1 ? 1.3 : 1) * clamp(B / 170, .8, 1.3); g.beginPath();
      for (let i = 0; i < d.length; i += hop) { if (spark && (i * 7 + beat * 5) % 11 > 6) continue; const h = d[i] * rad, v = d[i + 1] * rad; g.moveTo(x + h * e0, y + v * e0 + f0); g.lineTo(x + h * e1 + .1, y + v * e1 + f1); }
      if (dotted) { if (a < .9) { g.globalAlpha *= 1 - a / .9; g.stroke(); } g.globalAlpha = fade * clamp(a / .25, 0, 1); for (let i = 0; i < d.length; i += 2) { if (fade < .8 && (i * 7 + beat * 3) % 13 > 8) continue; g.drawImage(bead, x + d[i] * rad * e1 - z / 2, y + d[i + 1] * rad * e1 + f1 - z / 2, z, z); } continue; } // 圖案用一顆一顆的光，看得比較清楚
      g.stroke(); if (Q === 1 && !q) { g.globalAlpha *= .2; g.lineWidth *= 4.2; g.stroke(); }
    }
  }

  function sparkler(t) { // 仙女棒：手移到哪裡，火花就跟到哪裡
    if (!guy || !guy.tip) return; const k = me.kk, x = me.ax + guy.tip[0] * k, y = me.ay + guy.tip[1] * k, rnd = Math.random, z = (78 + 18 * rnd()) * k, dot = (c, x, y, r) => g.drawImage(c, x - r, y - r, r * 2, r * 2);
    g.globalAlpha = .9; dot(halo(GOLD), x, y, z); dot(glow(GOLD), x, y, z * .3); g.lineWidth = Math.max(1, 2.4 * k); g.strokeStyle = `rgb(${WHITE})`; g.beginPath();
    for (let i = 0; i < 16; i++) { const a = rnd() * TAU, r = (18 + 36 * rnd() ** 2) * k, c = Math.cos(a) * r, s = Math.sin(a) * r; g.moveTo(x + c * .35, y + s * .35); g.lineTo(x + c, y + s); } g.stroke();
    for (let i = 0; i < 10; i++) { const v = t / 700 + i * .37, u = v % 1, a = (Math.floor(v) * 7 + i * 13) % 20 / 20 * TAU, d = 70 * k * u; g.globalAlpha = 1 - u; dot(glow(GOLD), x + Math.cos(a) * d, y + Math.sin(a) * d * .7 + 95 * k * u * u, (9 - 4 * u) * k); } // 掉下來的小火星
  }

  // ===== 聲音：預設開（瀏覽器規定要點過畫面才能出聲，所以打不開的時候會等第一次點擊）。煙火聲用程式合成；音樂是兩首原創曲子，用 Python 編曲，樂器音色是 FluidR3 GM（MIT 授權）=====
  let ac, out, bus, vol, noise, loud = false;
  function wake() {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback' }); ac.resume(); if (bus) return;
    out = ac.createDynamicsCompressor(); for (const [k, v] of [['threshold', -4], ['knee', 4], ['ratio', 16], ['attack', .002], ['release', .12]]) out[k].value = v; out.connect(ac.destination); // 最後一關：音樂加煙火也不會爆音
    bus = ac.createDynamicsCompressor(); vol = ac.createGain(); vol.gain.value = .85; bus.connect(vol); vol.connect(out);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const env = (at0, dur, vol) => { const v = ac.createGain(); v.gain.setValueAtTime(.0001, at0); v.gain.exponentialRampToValueAtTime(vol, at0 + .01); v.gain.exponentialRampToValueAtTime(.0001, at0 + dur); v.connect(bus); return v; };
  function puff(at0, dur, hz, to, vol, type = 'lowpass') { const s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = noise; f.type = type; f.frequency.setValueAtTime(hz, at0); f.frequency.exponentialRampToValueAtTime(to, at0 + dur); s.connect(f); f.connect(env(at0, dur, vol)); s.start(at0, Math.random()); s.stop(at0 + dur); }
  function note(at0, dur, hz, to, vol, type = 'sine') { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(hz, at0); o.frequency.exponentialRampToValueAtTime(to, at0 + dur); o.connect(env(at0, dur, vol)); o.start(at0); o.stop(at0 + dur); }
  let lastBoom = 0;
  function boom(s) {
    if (s.quiet || s.far && s.id % 3) return; const t = ac.currentTime + .02 + Math.random() * (band() ? .03 : .15); if (t - lastBoom < .07) return; lastBoom = t; const v = clamp(s.size * .5, .12, .8);
    puff(t, .9 + s.size * .5, 1500, 90, v); note(t, .5, 105, 36, v); if (s.kind === 'willow' || s.id % 3 === 0) for (let i = 0; i < 9; i++) puff(t + .5 + Math.random() * 1.1, .04, 5200, 3800, .1, 'highpass');
  }

  const sfx = (k) => { // 紙飛機的聲音：紙的沙沙聲、飛過去、變成星星
    if (!loud) return; const t = ac.currentTime + .02;
    if (k === 'paper') [0, .13, .31].forEach((d) => puff(t + d, .16, 6000, 2400, .16, 'highpass')); else if (k === 'fly') { puff(t, .5, 300, 2600, .2, 'bandpass'); puff(t + .4, 1.1, 2600, 500, .14, 'bandpass'); } else [1175, 1480, 1760, 2349].forEach((hz, i) => note(t + i * .07, .9, hz, hz, .12));
  };

  // 音樂：wait 等待時循環，每一聲滴答對準一秒；show 的第 64 秒就是歸零（從 -64 秒開始放，最前面兩秒多沒有聲音，用來對時間）
  // 兩首都讓瀏覽器自己放，不經過 Web Audio，也不調快慢：iPhone 上這兩件事都會讓音樂一頓一頓。先靜音對好時間，放出聲音以後就不再動它
  const SONG = { wait: 144, show: 373 }, HUSH = 'data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQIAAAAAAA==', LEVEL = .85, deck = {}, saved = {};
  const hand = matchMedia('(hover: none) and (pointer: coarse)').matches; // 手機、平板
  const band = () => loud && deck.show && deck.show.set && !deck.show.a.paused && deck.show.a.readyState > 2; // 最後一分鐘的曲子有沒有真的在放
  const url = (k) => `../assets/2027/bgm-${k}.m4a`, save = (k) => (saved[k] = saved[k] || fetch(url(k)).then((r) => (r.ok ? r.blob() : Promise.reject())).then((b) => URL.createObjectURL(new Blob([b], { type: 'audio/mp4' }))).catch(() => url(k))); // 先整首下載好，才不會放到一半等網路
  const load = (d, k, src) => { if (d.ready) return; d.ready = true; d.a.src = src; d.a.loop = k === 'wait'; music(); };
  const fade = (d, to, ms) => { clearInterval(d.fader); const from = d.a.volume, t0 = performance.now(); d.fader = setInterval(() => { const u = Math.min(1, (performance.now() - t0) / ms); d.a.volume = from + (to - from) * u; if (u === 1) { clearInterval(d.fader); if (!to) d.a.pause(); } }, 40); }; // iPhone 不能調音量，會直接開始、直接停
  const stop = (d, fast) => { d.on = d.set = false; clearTimeout(d.bye); d.bye = 0; if (hand || fast) { clearInterval(d.fader); d.a.pause(); } else fade(d, 0, 250); };
  function unlock() { // 手機規定要在按下去的那一刻先播過，之後才能自己換歌；所以兩首都先放一小段無聲的
    ac.resume();
    for (const k in SONG) {
      if (!deck[k]) { const a = new Audio(HUSH); for (const e of ['playing', 'seeked']) a.addEventListener(e, () => setTimeout(music, 320)); deck[k] = { a, ok: false, asked: false, ready: false, on: false, set: false, tries: 0, lead: .1, moved: -9e9, need: 0, bye: 0 }; }
      const d = deck[k]; if (d.ok) continue; d.a.muted = d.ready; d.a.play().then(() => { d.ok = true; if (!d.on) d.a.pause(); }).catch((e) => { if (e.name !== 'NotAllowedError') d.ok = true; });
    }
    music();
  }
  function music() { // 每半秒看一次：該放哪一首
    if (!deck.show) return; const T = since(), t = performance.now(), here = loud && !(hand && document.hidden); vol.gain.setTargetAtTime(band() ? .5 : .85, ac.currentTime, .3); // 手機切到別的 App 就先停，回來再接著放
    for (const k in deck) {
      const d = deck[k], { a } = d, len = SONG[k], wait = k === 'wait', on = here && (wait ? T < -60 || T >= 308 : T >= -64 && T < 308);
      if (loud && !d.asked && (on || !wait && T > -300 && T < 0)) { d.asked = true; if (!wait && T > -64 && !saved.show) load(d, k, url(k)); else save(k).then((src) => load(d, k, src)); } // 晚到的人直接邊下載邊放
      if (!on) { if (d.on) stop(d); continue; }
      if (!d.on) { d.on = true; d.set = false; d.tries = 0; d.need = t; d.moved = -9e9; clearInterval(d.fader); if (!a.paused) a.pause(); }
      if (!d.ready) { if (t - d.need > (wait ? 5000 : 1000)) load(d, k, url(k)); continue; }
      if (wait && T > -61.2 && T < -60 && !d.bye) d.bye = setTimeout(() => stop(d, true), (-60.05 - T) * 1000); // 接到最後一分鐘的曲子
      const at = wait ? ((T < 0 ? T + 60 : T - 308) % len + len) % len : T + 64; if (!wait && at > len - 1) continue;
      const jump = () => { a.currentTime = at + d.lead; d.moved = t; }, mute = () => { clearInterval(d.fader); a.muted = true; a.volume = 0; };
      if (a.paused) { if (t - d.moved < 1500 || wait && T > -64.5 && T < -60) continue; d.set = false; d.tries = 0; mute(); jump(); a.play().catch(() => {}); continue; }
      if (a.seeking || a.readyState < 3 || t - d.moved < 300) continue; let gap = a.currentTime - at; if (wait) gap = ((gap + len / 2) % len + len) % len - len / 2;
      if (d.set) { if (!wait && Math.abs(gap) > 1 && t - d.moved > 3000) { d.set = false; d.tries = 0; mute(); jump(); } continue; } // 差超過一秒（接過電話、按了再放一次）才重新對
      if (Math.abs(gap) > (d.tries > 2 ? .25 : wait ? .15 : .07) && d.tries < 5 && !(!wait && T > -61.2 && T < -58)) { if (Math.abs(gap) < 1) d.lead = clamp(d.lead - gap, 0, 1); d.tries++; jump(); continue; } // 跳過去要花一點時間，下次就多跳一點
      d.set = true; a.muted = false; fade(d, LEVEL, wait ? 1200 : 400);
    }
  }
  document.addEventListener('visibilitychange', music);
  setInterval(music, 500);

  // ===== 每一秒：換階段、換字、換動作 =====
  const seen = {}, put = (id, html) => { if (seen[id] === html) return; seen[id] = html; const e = $(id); e.innerHTML = html; e.classList.remove('fade'); void e.offsetWidth; e.classList.add('fade'); };
  let eye = { till: 0 }, sayEnd = 0, talkNext = 0, talkAt = 0, watched = 0, chatted = 0, arrived = null, plan = 'wait', cues = []; // plan 現在該做的動作、cues 臨時插播的動作
  const say = (s, ms = 6500, keep) => { if (!keep) crew.hush(); const b = $('say'), r = document.createRange(); b.style.width = ''; b.textContent = s; r.selectNodeContents(b); b.style.width = Math.ceil(r.getBoundingClientRect().width) + 31 + 'px'; /* 兩行的時候，泡泡剛好包住字 */ $('say').classList.add('show'); sayEnd = Date.now() + ms; if (guy) guy.talk(Math.min(ms, s.length * 95)); };
  const pose = (k) => { if (posed === k) return; posed = k; if (guy) guy.mood(k); place(); };
  const cue = (...list) => { let at = performance.now(); cues = list.map(([k, ms]) => [k, at += ms]); pose(cues[0][0]); }; // 依序做幾個動作，做完回到原本的
  function chat(T) { // 看時間說不同的話
    const h = new Date(now() + 8 * 36e5).getUTCHours(), left = -T, set = left < 600 ? 'soon' : left < 3600 ? 'hour' : h < 5 ? 'late' : left < 86400 ? 'eve' : 'far', a = TALK[set].filter((v) => !loud || !/開音樂/.test(v)); say(a[talkNext++ % a.length], 7500); talkAt = Date.now();
  }
  const sky = wishes({ now, calm, cue, sfx, glow, view, look: (x, y) => { eye = { x, y, till: performance.now() + 300 }; }, say: (s, ms) => { say(s, ms); talkAt = Date.now(); } });
  function tick(T) {
    const n = Math.ceil(-T), phase = T < -60 ? 'wait' : T < 0 ? 'last' : T < SHOW ? 'show' : 'after', late = arrived === null; if (late) arrived = T;
    if (phase === 'last' || T >= 0 && T < 2) cues = [];
    body.dataset.phase = phase; body.toggleAttribute('data-ten', phase === 'last' && n <= 10);
    if (phase !== 'after') $('after').hidden = true;
    if (Date.now() > sayEnd) $('say').classList.remove('show');
    if (phase === 'wait') {
      plan = n < 600 ? 'tense' : 'wait'; if (late) cue(['wave', 5200]); if (Date.now() - talkAt > 12000 && performance.now() > 3200 && !crew.busy() && !(crew.on && ++chatted % 2 && crew.gossip())) chat(T);
      if (late || n % 60 === 0) $('sr').textContent = `距離 2027 年還有 ${Math.floor(n / 86400)} 天 ${Math.floor(n / 3600) % 24} 小時 ${Math.floor(n / 60) % 60} 分`;
    } else if (phase === 'last') {
      plan = 'tense'; for (const d of ['dlg-open', 'dlg-wall']) if ($(d).open) $(d).close();
      if (n > 10) put('hug', HUGS[Math.ceil(n / 10) * 10]); else if (loud && !band()) note(ac.currentTime, .16, 880, 860, .3, 'triangle');
      $('sr').textContent = n <= 10 ? String(n) : '';
    } else if (phase === 'show') {
      const k = ACTS.findLastIndex ? ACTS.findLastIndex((a) => T >= a[0]) : ACTS.filter((a) => T >= a[0]).length - 1, act = ACTS[k];
      put('cap', arrived > 3 && T - arrived < 6 && !replay ? '<b>晚到也沒關係</b><span>煙火還在放，快坐下來一起看～</span>' : act[1] ? `<b>${act[1]}</b><span>${act[2]}</span>` : `<b class="solo">${act[2]}</b>`);
      const moves = act[3].split(' '); plan = moves[Math.floor((T - act[0]) / 5) % moves.length]; $('sr').textContent = ''; watched++;
      if (T < 1.5) { say('新年快樂！！🎉', 9000); if (loud && !band()) [523, 659, 784, 1047].forEach((hz, i) => note(ac.currentTime + i * .07, 1.8, hz, hz, .22, 'triangle')); }
      else if (T >= 15 && T < 16.1 && !$('gift').hidden) say('這張桌布送你，只有今天有喔！', 8000);
      else if (T >= 30 && T < 31.1 && sky.letters().length) say('對了，這是你之前交給俺保管的。', 9000);
    } else {
      plan = 'wave'; const ok = watched > 20 || replay;
      if ($('after').hidden) { $('after').querySelector('h2').textContent = ok ? '謝謝你陪俺跨年' : '錯過了也沒關係'; $('after').querySelector('p').textContent = ok ? '新的一年，一起發光發熱啦～' : '按一下，俺再放一次給你看。'; $('after').hidden = false; }
    }
    const party = phase === 'show' || phase === 'after', gift = party && (T >= 10) && now() < GIFT_END && now() >= TARGET; if (gift && !$('gift-img').src) $('gift-img').src = WALL.small[0]; $('gift').hidden = !gift; $('gift').classList.toggle('small', T > 32);
    $('mail').hidden = !(party && T >= 28 && sky.letters().length); crew.tick(T, phase); sky.tick(T, phase);
  }

  // ===== 主迴圈 =====
  let wished = 0, sec = null, prev = 0, slow = 0, count = 0, before = 0;
  function frame(t) {
    requestAnimationFrame(frame); if (calm && t - before < 900) return;
    const T = since(), dt = t - before; before = t;
    if (Q === 1 && !calm && dt < 200) { slow += dt; if (++count === 90) { if (slow / 90 > 27) { Q = .5; layout(); } slow = count = 0; } } // 跑不動就降一點畫質
    if (Math.floor(T) !== sec) { sec = Math.floor(T); tick(T); }
    while (cues.length && t > cues[0][1]) cues.shift(); pose(cues.length ? cues[0][0] : plan);
    g.setTransform(R, 0, 0, R, 0, 0); g.clearRect(0, 0, W, H);
    twinkle.forEach(([x, y, r], i) => star(g, x, y, r, .35 + .6 * Math.abs(Math.sin(t / 1300 + i * 1.9))));
    if (T < -60 && !calm) { const k = Math.floor(t / 9000), u = (t % 9000) / 850; if (u < 1) { if (k % 4 === 2 && k !== wished) { wished = k; talkAt = Date.now(); cue(['point', 2600], ['wish', 3600]); say('有流星！快許願～', 5600); } const r = seeded(k * 97 + 5), x = (.15 + r() * .6) * W, y = (.05 + r() * .2) * H, v = u * W * .16, m = g.createLinearGradient(x + v - 90, y + v * .4 - 36, x + v, y + v * .4); m.addColorStop(0, 'rgba(255,240,200,0)'); m.addColorStop(1, `rgba(255,240,200,${.9 * Math.sin(u * Math.PI)})`); g.strokeStyle = m; g.lineWidth = 2; g.beginPath(); g.moveTo(x + v - 90, y + v * .4 - 36); g.lineTo(x + v, y + v * .4); g.stroke(); } } // 流星
    g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; const light = [0, 0, 0]; let at = null, newest = -9; // 煙火照在阿光身上的光、他要看的方向
    if (T > -2 && T < SHOW + 5) { const S = calm ? Math.floor(T / 3) * 3 + .8 : T; for (const s of show) { const a = S - s.t; if (a < -s.rise || a > (FEEL[s.kind] || DRAWN)[0]) { if (a > 5) s.d = null; continue; } if (loud && a >= 0 && prev < s.t && T - prev < .5) boom(s); burst(s, a, S); if (a >= 0 && a < 2 && !s.far && !s.quiet) { const v = Math.exp(-a * 2.6) * s.size * .36; s.col.split(',').forEach((c, i) => { light[i] += c / 255 * v; }); if (s.t > newest && s.size > .6) { newest = s.t; at = [clamp((s.x * W - me.x) / W * 2, -1, 1), 0]; } } } }
    if (!at && t < eye.till) at = [clamp((eye.x - me.x) / W * 2.4, -1, 1), clamp((me.y + me.h * .25 - eye.y) / H * 1.6, -.6, .9)]; // 沒有煙火時，眼睛跟著滑鼠或手指
    if (guy && guy.tip) [.1, .08, .03].forEach((v, i) => { light[i] += v * (.85 + .15 * Math.sin(t / 45)); }); // 仙女棒的光
    sky.frame(t, g); g.globalAlpha = 1; lights(T, t); crew.frame(Math.min(dt, 60) / 1000, T, light); if (guy) guy.frame(calm ? 0 : Math.min(dt, 60) / 1000, at, light.map((v) => Math.min(v, .36))); sparkler(t); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; prev = T;
  }

  // ===== 按鈕 =====
  for (const k of ['pointermove', 'pointerdown']) addEventListener(k, (e) => { eye = { x: e.clientX, y: e.clientY, till: performance.now() + 2600 }; }, { passive: true });
  const toast = (s) => { $('toast').textContent = s; $('toast').classList.add('show'); setTimeout(() => $('toast').classList.remove('show'), 2200); };
  const TRICKS = ['cheer', 'point', 'wave', 'wish', 'tense']; let trick = 0; // 點阿光，他會換一個動作
  $('me').addEventListener('click', () => { const T = since(); if (T < -60 || T >= 0) { if (TRICKS[trick % 5] === posed) trick++; cue([TRICKS[trick++ % 5], 3600]); } if (guy) guy.poke(); if (T < -60) chat(T); else if (T >= 0) say(['新年快樂！！🎉', '今年也一起發光發熱啦～', '有你一起看，真好。'][talkNext++ % 3]); });
  $('share').addEventListener('click', async () => { const url = document.querySelector('link[rel=canonical]').href + '?v=2' /* LINE 會記住舊的預覽卡，換個尾巴它才會重抓 */, o = { title: document.title, url }; try { if (navigator.share) await navigator.share(o); else { await navigator.clipboard.writeText(url); toast('連結複製好了，貼給朋友吧！'); } } catch (e) { /* 取消分享 */ } });
  const sound = (on, hint) => { if (on === loud) return; loud = on; $('sound').setAttribute('aria-pressed', on); $('sound').querySelector('span').textContent = '開音樂'; try { sessionStorage.setItem('ny-quiet', on ? 0 : 1); } catch (e) { /* 記不住就算了 */ } if (on) { wake(); unlock(); } else music(); toast(on ? hint || '音樂打開了 ♪' : '音樂關掉了'); };
  $('sound').addEventListener('click', () => sound(!loud));
  let quiet = false; try { quiet = sessionStorage.getItem('ny-quiet') === '1'; } catch (e) { /* 沒有就算了 */ } // 自己關掉的人，重新整理也不會再響
  if (!quiet) { // 一進來就放音樂
    const FIRST = ['pointerup', 'touchend', 'click', 'keydown'], go = () => sound(true, '音樂開始囉 ♪ 右上角可以關'), first = (e) => {
      if (e.target.closest && e.target.closest('#sound')) return FIRST.forEach((k) => removeEventListener(k, first)); // 直接按音樂鍵的，就照他按的
      if (!loud) go(); else if (Object.values(deck).every((d) => d.ok)) FIRST.forEach((k) => removeEventListener(k, first)); else unlock();
    };
    if (since() < -64 && !navigator.connection?.saveData) setTimeout(() => save('wait'), 2500); // 先下載好，點下去就有聲音
    FIRST.forEach((k) => addEventListener(k, first)); $('sound').querySelector('span').textContent = '點一下開音樂';
    try { wake(); ac.onstatechange = () => { if (ac.state === 'running') { ac.onstatechange = null; go(); } }; if (ac.state === 'running') ac.onstatechange(); } catch (e) { /* 不能出聲的瀏覽器 */ }
  }
  if (navigator.mediaSession && window.MediaMetadata) { const m = navigator.mediaSession; m.metadata = new MediaMetadata({ title: '阿光的 2027 跨年倒數', artist: '軟Q的阿光', artwork: [{ src: '../assets/avatar.jpg' }] }); try { m.setActionHandler('pause', () => sound(false)); m.setActionHandler('play', () => sound(true)); } catch (e) { /* 舊瀏覽器 */ } } // 手機鎖定畫面上的播放鍵
  if (document.documentElement.requestFullscreen) $('full').addEventListener('click', () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {})); else $('full').hidden = true;
  $('again').addEventListener('click', () => { replay = Date.now() + 10400; $('after').hidden = true; });
  $('mail').addEventListener('click', () => { // 午夜把寫給自己的話還給本人
    const list = sky.letters(), day = (at) => { const d = new Date(at + 8 * 36e5); return `${d.getUTCFullYear()} 年 ${d.getUTCMonth() + 1} 月 ${d.getUTCDate()} 日`; }; $('do-t').textContent = list.length > 1 ? '2026 年的你，留給現在的你' : `${day(list[0].at)}的你，留給現在的你`;
    $('letter-text').replaceChildren(...list.map((w) => { const q = document.createElement('blockquote'); q.textContent = w.text; if (list.length > 1) { const e = document.createElement('small'); e.textContent = day(w.at) + (w.name ? '，' + w.name : ''); q.append(e); } return q; })); $('dlg-open').showModal();
  });
  $('gift').addEventListener('click', () => { $('dl-pc').classList.toggle('main', wide); $('dl-phone').classList.toggle('main', !wide); $('dl-pc').style.order = wide ? 0 : 1; $('wall-img').src = WALL.small[wide ? 0 : 1]; $('dl-pc').href = WALL.pc; $('dl-pc').download = '阿光的2027跨年桌布-電腦版.jpg'; $('dl-phone').href = WALL.phone; $('dl-phone').download = '阿光的2027跨年桌布-手機版.jpg'; $('dlg-wall').showModal(); });
  for (const d of document.querySelectorAll('dialog:not(#dlg-letter)')) d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  const awake = () => { if (document.visibilityState === 'visible') navigator.wakeLock?.request('screen').catch(() => {}); }; awake(); document.addEventListener('visibilitychange', awake); // 倒數時手機不要自己關螢幕
  let rs; addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(layout, 120); });
  if (/github\.io$/.test(location.hostname) && !SHIFT) (async () => {
    for (const [u, k] of [['https://abacus.jasoncameron.dev/hit/ericson1617-ericson/countdown-2027', 'value'], ['https://api.counterapi.dev/v1/ericson1617-ericson/countdown-2027/up', 'count']]) try { const v = (await (await fetch(u)).json())[k]; if (Number.isFinite(v)) { $('views').querySelector('b').textContent = v.toLocaleString('zh-TW'); $('views').hidden = false; return; } } catch (e) { /* 換下一個 */ }
  })();
  layout(); requestAnimationFrame(frame);
})();
