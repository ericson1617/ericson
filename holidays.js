/* 節日特別版：背景動畫、跨年倒數、彩蛋。
   只有節日期間和凌晨 1～4 點的彩蛋，index.html 才會載入這個檔案，平常不影響網站速度。
   期間設定在 index.html 的 HOLIDAYS、COUNT；網址加 ?theme=xmas|xmasday|newyear|newyearday|cny|cnyday|pi|desk 或 ?now=2026-12-31T23:59:40 可以預覽。 */
(() => {
  const TAU = Math.PI * 2, FONT = '"Zen Maru Gothic", "Noto Sans TC", sans-serif';
  const rnd = (a, b) => a + Math.random() * (b - a), one = (a) => a[Math.floor(Math.random() * a.length)];
  const el = (tag, cls, html = '') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; };
  const PARTY = ['255,211,106', '255,122,138', '124,226,255', '158,240,170', '205,160,255', '255,240,214'];

  // ===== 煙火：每朵只存方向，位置用時間算出來，一朵畫一次，手機也順 =====
  const TEXTS = {};
  function textDirs(text) { // 把字變成一群點
    if (TEXTS[text]) return TEXTS[text];
    const c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true });
    c.width = 40 + text.length * 44; c.height = 90;
    g.font = `900 76px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, c.width / 2, 48);
    const d = g.getImageData(0, 0, c.width, c.height).data, out = [];
    for (let y = 0; y < c.height; y += 5) for (let x = 0; x < c.width; x += 5) if (d[(y * c.width + x) * 4 + 3] > 120) out.push([(x - c.width / 2) / 60, (y - 45) / 60]);
    return (TEXTS[text] = out);
  }
  function curveDirs(kind) {
    if (kind === 'rose') return Array.from({ length: 110 }, (_, i) => { const a = i / 110 * TAU, r = Math.abs(Math.cos(2.5 * a)) * .85 + .15; return [Math.cos(a) * r, Math.sin(a) * r]; }); // 玫瑰線
    if (kind === 'heart') return Array.from({ length: 90 }, (_, i) => { const a = i / 90 * TAU; return [Math.sin(a) ** 3, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 17]; }); // 心臟線
    return Array.from({ length: 130 }, () => { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * .75 + .25; return [Math.cos(a) * r, Math.sin(a) * r]; });
  }
  function fireworks(size) {
    let shells = [], bursts = [];
    const explode = (s) => bursts.push({ x: s.x, y: s.y, t0: s.t1, R: s.R, col: s.col, text: s.text, life: s.text ? 3800 : 2300, dirs: s.text ? textDirs(s.text) : curveDirs(s.kind) });
    return {
      launch(t, o = {}) {
        const { W, H } = size(), k = Math.min(1, Math.max(.55, W / 1200));
        const s = { x: o.x ?? rnd(.08, .92) * W, y: o.y ?? rnd(.1, .48) * H, x0: 0, t0: t, t1: t + 900, R: (o.text ? 95 : rnd(90, 170)) * k * (o.big || 1), col: o.col || one(PARTY), text: o.text, kind: one(['ball', 'ball', 'rose', 'heart']) };
        s.x0 = s.x + rnd(-40, 40); shells.push(s);
      },
      draw(g, t) {
        const { H } = size();
        g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
        shells = shells.filter((s) => { if (t < s.t1) return true; explode(s); return false; });
        for (const s of shells) { // 往上衝的光點
          const at = (u) => { const e = 1 - (1 - u) ** 2; return [s.x0 + (s.x - s.x0) * u, H + (s.y - H) * e]; };
          const u = Math.max(0, (t - s.t0) / (s.t1 - s.t0)), [x, y] = at(u), [px, py] = at(Math.max(0, u - .07));
          g.globalAlpha = .8; g.strokeStyle = `rgb(${s.col})`; g.lineWidth = 2; g.beginPath(); g.moveTo(px, py); g.lineTo(x, y); g.stroke();
        }
        bursts = bursts.filter((b) => t - b.t0 < b.life);
        for (const b of bursts) {
          const u = Math.max(0, (t - b.t0) / b.life), sp = b.text ? 7 : 3.6, drop = b.text ? 26 : 60;
          const e = 1 - Math.exp(-sp * u), v = Math.max(0, u - (b.text ? .03 : .11)), e0 = 1 - Math.exp(-sp * v), f = drop * u * u, f0 = drop * v * v;
          const a = u < .55 ? 1 : 1 - (u - .55) / .45;
          if (u < .12) { const r = b.R * 1.1, gl = g.createRadialGradient(b.x, b.y, 0, b.x, b.y, r); gl.addColorStop(0, `rgba(${b.col},${.5 * (1 - u / .12)})`); gl.addColorStop(1, `rgba(${b.col},0)`); g.globalAlpha = 1; g.fillStyle = gl; g.fillRect(b.x - r, b.y - r, r * 2, r * 2); }
          g.globalAlpha = a * .95; g.strokeStyle = `rgb(${b.col})`; g.lineWidth = b.text ? 3.4 : 2.2; g.beginPath();
          for (const [dx, dy] of b.dirs) { g.moveTo(b.x + dx * b.R * e0, b.y + dy * b.R * e0 + f0); g.lineTo(b.x + dx * b.R * e + .1, b.y + dy * b.R * e + f); }
          g.stroke();
        }
        g.restore();
      },
    };
  }
  function confetti(n, W, H, step) {
    const cs = Array.from({ length: n }, () => ({ x: rnd(0, W), y: rnd(-H, H), w: rnd(5, 9), h: rnd(8, 14), v: rnd(.6, 1.5), p: rnd(0, TAU), k: rnd(.02, .05), c: one(PARTY.slice(0, 5)) }));
    return (g, reduce) => {
      for (const c of cs) {
        if (!reduce) { c.y += c.v * step(); c.p += c.k * step(); if (c.y > H + 20) { c.y = -20; c.x = rnd(0, W); } }
        g.save(); g.translate(c.x + Math.sin(c.p) * 16, c.y); g.rotate(c.p * .6); g.scale(1, Math.cos(c.p * 1.7)); g.globalAlpha = .85; g.fillStyle = `rgb(${c.c})`; g.fillRect(-c.w / 2, -c.h / 2, c.w, c.h); g.restore();
      }
      g.globalAlpha = 1;
    };
  }

  // ===== 場景：back 畫在城市後面，front 畫在城市前面 =====
  const SCENES = {
    // 跨年夜：101 煙火，偶爾有 π、∞、√ 形狀；過了午夜會炸出 2027
    newyear({ ctx, W, H, layer, reduce, now, midnight }) {
      const k = Math.min(1.2, Math.max(.6, W / 1200)), [c, g] = layer(W, H, 1.5), x = W * (W < 760 ? .8 : .95), h = Math.min(H * .5, 430 * k), w = h * .15, base = H;
      const body = g.createLinearGradient(0, base - h, 0, base); body.addColorStop(0, '#5B62B8'); body.addColorStop(1, '#2A2F74');
      g.fillStyle = body;
      const box = (y0, y1, w0, w1) => { g.beginPath(); g.moveTo(x - w0 / 2, base - h * y0); g.lineTo(x + w0 / 2, base - h * y0); g.lineTo(x + w1 / 2, base - h * y1); g.lineTo(x - w1 / 2, base - h * y1); g.closePath(); g.fill(); };
      box(0, .26, w * 1.5, w * .92);
      for (let i = 0; i < 8; i++) box(.26 + i * .067, .26 + (i + 1) * .067, w * .74, w * 1.04); // 八個斗
      box(.796, .84, w * .62, w * .5); box(.84, .88, w * .34, w * .26); box(.88, 1, w * .08, w * .02);
      g.fillStyle = 'rgba(255,220,140,.75)'; for (let i = 0; i < 8; i++) g.fillRect(x - w * .5, base - h * (.26 + (i + 1) * .067), w, 1.6);
      g.fillStyle = 'rgba(255,226,160,.4)'; const s = 7 * k; for (let i = 0; i < 8; i++) for (let q = -3; q <= 3; q++) if ((i * 5 + q * 3 + 30) % 4) g.fillRect(x + q * w * .115 - 1, base - h * (.283 + i * .067), 2.2, s * .8);
      const fw = fireworks(() => ({ W, H })); let next = 0, nextText = 0;
      if (reduce) { fw.launch(-1500, { x: W * .2, y: H * .24 }); fw.launch(-1600, { x: W * .7, y: H * .18 }); }
      return {
        back(t) {
          ctx.drawImage(c, 0, 0, W, H);
          const past = now() - midnight, party = past >= 0 && past < 6e5;
          if (!reduce) {
            if (t > next) { next = t + (party ? rnd(350, 800) : rnd(1100, 2600)); fw.launch(t); }
            if (t > nextText) { if (nextText) fw.launch(t, past >= 0 ? { text: '2027', x: W * rnd(.3, .7), y: H * rnd(.16, .34), col: '255,211,106', big: 1.25 } : { text: one(['π', '∞', '√', '∑']) }); nextText = t + (party ? 9000 : 14000); }
          }
          fw.draw(ctx, t);
        }, front() {},
      };
    },
    // 元旦白天：帶著數學符號的氣球和彩帶
    newyearday({ ctx, W, H, reduce, step }) {
      const k = Math.min(1.1, Math.max(.65, W / 1200)), SIGN = ['2', '0', '2', '7', 'π', '√', '∞', '∑', '×', '÷'], paper = confetti(Math.round(Math.min(46, W / 22)), W, H, step);
      const bs = SIGN.map((s, i) => ({ s, x: W * ((i + .5) / SIGN.length), y: H * rnd(.1, 1.1), r: rnd(24, 34) * k, v: rnd(.18, .4), p: rnd(0, TAU), c: PARTY[i % 5] }));
      return {
        back() {},
        front(t) {
          paper(ctx, reduce);
          for (const b of bs) {
            if (!reduce) { b.y -= b.v * step(); if (b.y < -b.r * 4) b.y = H + b.r * 2; }
            const x = b.x + Math.sin(t / 1900 + b.p) * 12, y = b.y;
            ctx.strokeStyle = 'rgba(70,90,130,.5)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x, y + b.r * 1.2); ctx.quadraticCurveTo(x + 8 * Math.sin(t / 800 + b.p), y + b.r * 2, x, y + b.r * 3); ctx.stroke();
            ctx.fillStyle = `rgb(${b.c})`; ctx.globalAlpha = .92; ctx.beginPath(); ctx.ellipse(x, y, b.r, b.r * 1.18, 0, 0, TAU); ctx.fill();
            ctx.beginPath(); ctx.moveTo(x, y + b.r * 1.14); ctx.lineTo(x - 5, y + b.r * 1.34); ctx.lineTo(x + 5, y + b.r * 1.34); ctx.fill();
            ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.ellipse(x - b.r * .4, y - b.r * .5, b.r * .15, b.r * .28, .6, 0, TAU); ctx.fill();
            ctx.globalAlpha = 1; ctx.fillStyle = '#23365F'; ctx.font = `900 ${b.r}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(b.s, x, y + 2);
          }
        },
      };
    },
    xmas(env) { return snowy(env, false); },
    xmasday(env) { return snowy(env, true); },
    cny(env) { return lunar(env, false); },
    cnyday(env) { return lunar(env, true); },
    pi: piDay,
    desk: nightDesk,
  };

  // ===== 農曆新年：燈籠、梅花、金箔、鞭炮，還有坐在祥雲上的小羊 =====
  function lunar({ ctx, W, H, layer, seeded, reduce, dot, step }, day) {
    const narrow = W < 760, k = Math.min(1.15, Math.max(.6, W / 1250)), R = seeded(20270206), rr = (a, b) => a + R() * (b - a);
    // 梅花枝（從右邊伸進來）
    const [branch, b] = layer(W, H, 1.5), tips = [];
    b.strokeStyle = day ? '#5A2418' : '#2C0A12'; b.lineCap = 'round';
    const grow = (x, y, a, len, w) => {
      const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
      b.lineWidth = w; b.beginPath(); b.moveTo(x, y); b.quadraticCurveTo((x + x2) / 2 + rr(-9, 9) * k, (y + y2) / 2 + rr(-9, 9) * k, x2, y2); b.stroke(); tips.push([x2, y2], [(x + x2) / 2, (y + y2) / 2]);
      if (w > 1.6) { grow(x2, y2, a + rr(-.32, .18), len * rr(.76, .9), w * .7); if (R() < .85) grow(x2, y2, a + (R() < .5 ? -1 : 1) * rr(.5, .95), len * rr(.5, .72), w * .52); }
    };
    grow(W + 14, H * .5, Math.PI + .28, 92 * k, 11 * k);
    for (const [x, y] of tips) for (let n = R() < .55 ? 1 : 2; n--;) {
      const r = rr(4.5, 8.5) * k, fx = x + rr(-9, 9) * k, fy = y + rr(-9, 9) * k, a0 = rr(0, TAU);
      b.fillStyle = R() < .6 ? '#FFC2CF' : '#FF8FA6'; b.beginPath(); for (let i = 0; i < 5; i++) { const a = a0 + i * TAU / 5, px = fx + Math.cos(a) * r * .72, py = fy + Math.sin(a) * r * .72; b.moveTo(px + r * .62, py); b.arc(px, py, r * .62, 0, TAU); } b.fill();
      b.fillStyle = '#FFE08A'; b.beginPath(); b.arc(fx, fy, r * .32, 0, TAU); b.fill();
    }
    // 燈籠：先畫好四個，再輕輕搖
    const lantern = (word, r) => {
      const [c, g] = layer(r * 3, r * 4.4, 2), x = r * 1.5, y = r * 1.5;
      g.fillStyle = '#F0B93C'; g.beginPath(); g.roundRect(x - r * .5, y - r * 1.02, r, r * .24, 3); g.roundRect(x - r * .5, y + r * .78, r, r * .24, 3); g.fill();
      const gr = g.createRadialGradient(x, y, r * .1, x, y, r * 1.2); gr.addColorStop(0, '#FF8A4A'); gr.addColorStop(.5, '#EE3A32'); gr.addColorStop(1, '#B81424');
      g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r * 1.12, r * .86, 0, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(255,205,110,.5)'; g.lineWidth = 1.3; for (const q of [.38, .76]) { g.beginPath(); g.ellipse(x, y, r * 1.12 * q, r * .86, 0, 0, TAU); g.stroke(); }
      g.fillStyle = '#FFE7A6'; g.font = `900 ${r * .95}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(word, x, y + r * .04);
      g.strokeStyle = '#F0B93C'; g.lineWidth = 1.8; for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(x + i * r * .1, y + r); g.lineTo(x + i * r * .15, y + r * 2.1); g.stroke(); }
      return c;
    };
    const lamps = (narrow ? [[.1, .13, '福', 24], [.9, .17, '∞', 24]] : [[.045, .2, '福', 40], [.955, .2, '∞', 40], ...(W >= 1100 ? [[.565, .07, 'π', 27], [.675, .07, '春', 27]] : [])]).map(([x, y, word, r], i) => ({ x: x * W, y: y * H, r: r * (narrow ? 1 : k), p: i * 1.7, c: lantern(word, r * (narrow ? 1 : k)) }));
    const flakes = Array.from({ length: Math.round(Math.min(70, W / 14)) }, () => ({ x: rnd(0, W), y: rnd(0, H), r: rnd(1.6, 4.4), v: rnd(.3, .9), p: rnd(0, TAU), k: rnd(.015, .045) }));
    const gs = narrow ? 58 : Math.min(120, Math.max(66, (W - 1180) * .28)), [goat, gg] = layer(gs * 2.4, gs * 2.2, 2); drawGoat(gg, gs * 1.2, gs * 1.05, gs);
    const crack = W < 1100 ? null : { x: W * .62, n: 11 }; // 鞭炮
    return {
      back() { ctx.drawImage(branch, 0, 0, W, H); },
      front(t) {
        for (const f of flakes) {
          if (!reduce) { f.y += f.v * step(); f.p += f.k * step(); if (f.y > H + 6) { f.y = -6; f.x = rnd(0, W); } }
          const s = Math.abs(Math.cos(f.p)); ctx.globalAlpha = .45 + .5 * s; ctx.fillStyle = s > .8 ? '#FFF2BE' : '#F6C344';
          ctx.beginPath(); ctx.ellipse(f.x + Math.sin(f.p) * 14, f.y, f.r, f.r * (.25 + s * .75), f.p, 0, TAU); ctx.fill();
        }
        ctx.globalAlpha = 1;
        if (crack) for (let i = 0; i < crack.n; i++) {
          const y = i * 15 * k, x = crack.x + (reduce ? 0 : Math.sin(t / 1300) * i * .7), side = i % 2 ? 1 : -1;
          ctx.save(); ctx.translate(x + side * 7 * k, y + 8); ctx.rotate(side * -.5); ctx.fillStyle = '#D8242C'; ctx.fillRect(-4 * k, -9 * k, 8 * k, 18 * k); ctx.fillStyle = '#F6C344'; ctx.fillRect(-4 * k, -9 * k, 8 * k, 3 * k); ctx.restore();
          if (i === crack.n - 1 && !reduce) { ctx.globalAlpha = .5 + .5 * Math.abs(Math.sin(t / 90)); dot(x, y + 26 * k, 20 * k, '255,220,120'); ctx.globalAlpha = 1; }
        }
        for (const l of lamps) {
          const sw = reduce ? 0 : Math.sin(t / 1500 + l.p) * .07;
          ctx.save(); ctx.translate(l.x, -6); ctx.rotate(sw); ctx.strokeStyle = '#F0B93C'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, l.y); ctx.stroke();
          if (!day) { ctx.globalAlpha = reduce ? .35 : .32 + .08 * Math.sin(t / 700 + l.p); dot(0, l.y + l.r, l.r * 2.7, '255,150,70'); ctx.globalAlpha = 1; }
          ctx.drawImage(l.c, -l.r * 1.5, l.y - l.r * .5, l.r * 3, l.r * 4.4); ctx.restore();
        }
        const x = W - gs * (narrow ? 1.05 : .98) + (reduce ? 0 : Math.sin(t / 4200) * 6), y = H * (narrow ? .86 : .62) + (reduce ? 0 : Math.sin(t / 1700) * 6);
        ctx.drawImage(goat, x - gs * 1.2, y - gs * 1.05, gs * 2.4, gs * 2.2);
      },
    };
  }
  function drawGoat(g, x, y, s) {
    const ball = (cx, cy, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x + cx * s, y + cy * s, r * s, 0, TAU); g.fill(); };
    const oval = (cx, cy, rx, ry, a, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x + cx * s, y + cy * s, rx * s, ry * s, a, 0, TAU); g.fill(); };
    const line = (c, w, f) => { g.strokeStyle = c; g.lineWidth = w * s; g.lineCap = 'round'; g.beginPath(); f(); g.stroke(); };
    // 祥雲
    for (const [cx, cy, r] of [[-.72, .72, .2], [-.4, .66, .28], [0, .7, .32], [.42, .66, .28], [.74, .73, .2]]) ball(cx, cy, r + .025, '#F0B93C');
    for (const [cx, cy, r] of [[-.72, .72, .2], [-.4, .66, .28], [0, .7, .32], [.42, .66, .28], [.74, .73, .2]]) ball(cx, cy, r, '#FFF3DA');
    for (const cx of [-.42, .42]) line('#F0B93C', .028, () => { for (let i = 0; i <= 26; i++) { const a = i / 26 * TAU * 1.4, r = .035 + i * .005; g.lineTo(x + (cx + Math.cos(a) * r) * s, y + (.72 + Math.sin(a) * r) * s); } });
    // 身體的捲毛、腳
    oval(-.2, .52, .1, .07, 0, '#8A5A44'); oval(.2, .52, .1, .07, 0, '#8A5A44');
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; ball(Math.cos(a) * .34, .22 + Math.sin(a) * .24, .145, '#FFFDF6'); } oval(0, .22, .38, .28, 0, '#FFFDF6');
    // 圍巾與金幣
    oval(0, .03, .3, .09, 0, '#D8242C'); g.fillStyle = '#D8242C'; g.beginPath(); g.roundRect(x + .1 * s, y + .05 * s, .12 * s, .26 * s, .03 * s); g.fill(); ball(-.02, .15, .085, '#F6C344'); ball(-.02, .15, .055, '#FFE28A');
    // 角：兩圈螺線
    for (const m of [-1, 1]) line('#D79A3A', .085, () => { for (let i = 0; i <= 24; i++) { const a = -1.9 + i / 24 * 4.6, r = .17 - i * .0045; g.lineTo(x + m * (.33 + Math.cos(a) * r) * s, y + (-.36 + Math.sin(a) * r) * s); } });
    oval(-.37, -.16, .13, .06, -.4, '#F2C7A6'); oval(.37, -.16, .13, .06, .4, '#F2C7A6');
    oval(0, -.2, .3, .28, 0, '#FBE3CB');
    for (const [cx, cy, r] of [[-.2, -.42, .12], [0, -.47, .15], [.2, -.42, .12], [-.1, -.38, .11], [.1, -.38, .11]]) ball(cx, cy, r, '#FFFDF6');
    for (const m of [-1, 1]) { oval(m * .125, -.19, .042, .056, 0, '#3A2226'); ball(m * .125 + .013, -.21, .015, '#FFF'); oval(m * .2, -.1, .05, .032, 0, '#FFA9A0'); }
    oval(0, -.11, .035, .024, 0, '#B96A5C'); line('#9A5246', .017, () => { g.arc(x - .035 * s, y - .075 * s, .035 * s, .2, 2.7); g.moveTo(x + .068 * s, y - .068 * s); g.arc(x + .035 * s, y - .075 * s, .035 * s, .2, 2.7); });
  }

  // ===== 聖誕節：極光、雪地、聖誕樹、小屋、禮物、上方燈串、飄雪 =====
  const BULB = ['255,211,106', '255,107,107', '110,231,160', '125,190,255'];
  function snowy({ ctx, W, H, res, layer, seeded, reduce, dot, step }, day) {
    const XM = { aurora: null, scene: null, bulbs: [], flakes: [], star: null };
    const R = seeded(1225), rr = (a, b) => a + R() * (b - a), sc = Math.min(1.25, Math.max(.6, W / 1200));
    if (!day) { // 極光：兩條彎彎的光帶，下緣亮、往上淡出（半解析度就夠柔）
      const [c, g] = layer(W, H, .5); g.globalCompositeOperation = 'lighter';
      for (const [y0, amp, ph, a, x0, x1] of [[.3, .07, .4, .5, -.05, .78], [.44, .05, 1.7, .32, .02, .6]]) {
        for (let x = W * x0; x < W * x1; x += 3) {
          const u = (x / W - x0) / (x1 - x0), y = H * (y0 + amp * Math.sin(u * 5 + ph) + .08 * u), len = H * (.16 + .06 * Math.sin(u * 13 + ph) + .03 * Math.sin(u * 37));
          const k = Math.sin(Math.PI * u) * a * (.8 + .2 * Math.sin(u * 60)), gr = g.createLinearGradient(0, y, 0, y - len);
          gr.addColorStop(0, 'rgba(90,240,200,0)'); gr.addColorStop(.1, `rgba(90,240,200,${k})`); gr.addColorStop(.5, `rgba(120,130,245,${k * .45})`); gr.addColorStop(1, 'rgba(150,90,240,0)');
          g.fillStyle = gr; g.fillRect(x, y - len, 3.4, len);
        }
      }
      XM.aurora = c;
    }
    const [c, g] = layer(W, H, res), line = day ? '#5B6F93' : '#1A1B55';
    // 雪地：後面一層淡紫的坡、前面一層亮白的坡
    const gh = Math.max(46, Math.min(110, H * .11)), hill = (k, top, bot, pts) => {
      const gr = g.createLinearGradient(0, H - gh * k, 0, H); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr;
      g.beginPath(); g.moveTo(0, H); g.lineTo(0, H - gh * pts[0]); g.bezierCurveTo(W * .3, H - gh * pts[1], W * .55, H - gh * pts[2], W, H - gh * pts[3]); g.lineTo(W, H); g.fill();
    };
    hill(1, day ? '#E4EEFA' : '#BDB4EE', day ? '#CFDFF2' : '#8F86D6', [.5, .95, .1, .85]);
    const ground = (x) => { const u = x / W; return H - gh * (.28 * (1 - u) ** 3 + 3 * .05 * u * (1 - u) ** 2 + 3 * .75 * u * u * (1 - u) + .55 * u ** 3); };
    hill(.8, day ? '#FFFFFF' : '#F1EDFF', day ? '#DCE8F6' : '#B9B0EC', [.28, .05, .75, .55]);
    g.lineJoin = g.lineCap = 'round';
    const box = (x, y, w, h, col, rib) => { // 禮物盒
      g.lineWidth = 2 * sc; g.strokeStyle = line; g.fillStyle = col; g.beginPath(); g.roundRect(x, y - h, w, h, 3 * sc); g.fill();
      g.fillStyle = rib; g.fillRect(x + w * .42, y - h, w * .16, h); g.fillRect(x, y - h * .62, w, h * .16); g.stroke();
      g.strokeStyle = rib; g.lineWidth = 3 * sc; g.beginPath(); g.ellipse(x + w * .37, y - h - 4 * sc, w * .14, 4 * sc, .5, 0, 6.283); g.ellipse(x + w * .63, y - h - 4 * sc, w * .14, 4 * sc, -.5, 0, 6.283); g.stroke();
    };
    // 聖誕樹：一層一層由下往上疊，每層有積雪
    const th = Math.min(H * (W < 600 ? .19 : .46), 430), tx = W < 600 ? W * .84 : W - Math.max(110, Math.min(W * .1, 190)), by = ground(tx) + 6 * sc, tk = th * .12, n = 4;
    g.fillStyle = day ? 'rgba(90,120,165,.22)' : 'rgba(60,45,140,.3)'; g.beginPath(); g.ellipse(tx, by, th * .3, th * .035, 0, 0, 6.283); g.fill();
    g.fillStyle = '#8A5238'; g.strokeStyle = line; g.lineWidth = Math.max(1.6, th * .008); g.beginPath(); g.rect(tx - th * .035, by - tk * 1.4, th * .07, tk * 1.4); g.fill(); g.stroke();
    for (let i = 0; i < n; i++) {
      const hw = th * (.31 - i * .057), yb = by - tk - i * th * .185, yt = yb - th * (.34 - i * .02), sw = hw * 2 / 6;
      const side = () => { g.moveTo(tx, yt); g.quadraticCurveTo(tx + hw * .3, yt + (yb - yt) * .65, tx + hw, yb); };
      g.beginPath(); side(); for (let k = 0; k < 6; k++) g.quadraticCurveTo(tx + hw - sw * (k + .5), yb + th * .035, tx + hw - sw * (k + 1), yb - (k < 5 ? th * .008 : 0));
      g.quadraticCurveTo(tx - hw * .3, yt + (yb - yt) * .65, tx, yt);
      const gr = g.createLinearGradient(tx - hw, 0, tx + hw, 0); gr.addColorStop(0, '#2F9468'); gr.addColorStop(.55, '#1F7455'); gr.addColorStop(1, '#155443'); g.fillStyle = gr; g.fill(); g.stroke();
      g.save(); g.clip(); // 積雪貼著兩側斜坡，下緣像融雪一樣起伏
      const m = yt + (yb - yt) * .56, e = hw * .62; g.fillStyle = day ? '#FFFFFF' : '#F3F0FF';
      g.beginPath(); g.moveTo(tx, yt - 9); g.lineTo(tx + hw, m); g.lineTo(tx + e, m + th * .02);
      for (let k = 0; k < 4; k++) g.quadraticCurveTo(tx + e - e * 2 / 4 * (k + .5), m + th * (k % 2 ? -.045 : .035), tx + e - e * 2 / 4 * (k + 1), m - th * .012);
      g.lineTo(tx - hw, m); g.closePath(); g.fill(); g.restore();
      for (let k = 0; k < 5 - i; k++) { // 樹上的小燈和彩球
        const u = (k + .5) / (5 - i) * 2 - 1, x = tx + u * hw * .74, y = yb - th * (.045 + .02 * Math.cos(u * 3));
        if ((k + i) % 3 === 1) { g.fillStyle = k % 2 ? '#F5B93C' : '#E2434F'; g.lineWidth = 1.4 * sc; g.beginPath(); g.arc(x, y, th * .019, 0, 6.283); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(x - th * .006, y - th * .006, th * .005, 0, 6.283); g.fill(); g.lineWidth = Math.max(1.6, th * .008); }
        else XM.bulbs.push({ x, y, r: Math.max(1.6, th * .0085), c: BULB[0], p: R() * 6.28 });
      }
    }
    XM.star = { x: tx, y: by - tk - (n - 1) * th * .185 - th * .28 - th * .03, r: th * .055 };
    const gs = Math.max(.6, th / 430);
    box(tx - th * .3, by + 4, 34 * gs, 26 * gs, '#D8404E', '#FFE3A0'); box(tx - th * .19, by + 9, 26 * gs, 34 * gs, '#3E6FD8', '#FFFFFF'); box(tx + th * .13, by + 7, 38 * gs, 24 * gs, '#2F9A6A', '#FFD36A');
    if (W >= 1000) { // 雪地上的小屋（煙囪、亮著的窗）
      const hx = Math.max(72, W * .085), hy = ground(hx) + 5, k = Math.min(1, H / 800);
      g.save(); g.translate(hx, hy); g.scale(k, k); g.lineWidth = 2.4; g.strokeStyle = line;
      g.fillStyle = '#9A5A48'; g.beginPath(); g.rect(22, -78, 13, 30); g.fill(); g.stroke(); g.fillStyle = '#FFF'; g.beginPath(); g.roundRect(19, -83, 19, 8, 4); g.fill(); g.stroke();
      g.fillStyle = day ? '#C98B6B' : '#7C5490'; g.beginPath(); g.rect(-38, -42, 76, 42); g.fill(); g.stroke();
      g.fillStyle = day ? '#FFFFFF' : '#F1EDFF'; g.beginPath(); g.moveTo(-50, -38); g.quadraticCurveTo(-46, -46, 0, -76); g.quadraticCurveTo(46, -46, 50, -38); g.quadraticCurveTo(40, -31, 30, -38); g.quadraticCurveTo(16, -31, 4, -38); g.quadraticCurveTo(-12, -30, -26, -38); g.quadraticCurveTo(-40, -31, -50, -38); g.fill(); g.stroke();
      g.fillStyle = '#FFD98A'; for (const wx0 of [-28, 12]) { g.beginPath(); g.rect(wx0, -27, 16, 14); g.fill(); g.stroke(); g.beginPath(); g.moveTo(wx0 + 8, -27); g.lineTo(wx0 + 8, -13); g.stroke(); }
      g.fillStyle = '#6B3340'; g.beginPath(); g.roundRect(-8, -24, 15, 24, [7, 7, 0, 0]); g.fill(); g.stroke(); g.restore();
    }
    // 畫面最上方的燈串
    const span = Math.max(150, Math.min(260, W / 5)), m = Math.ceil(W / span), sw = W / m; g.strokeStyle = day ? 'rgba(60,80,120,.55)' : 'rgba(20,16,70,.75)'; g.lineWidth = 1.6;
    for (let i = 0; i < m; i++) {
      const sag = 20 + (i % 2) * 7; g.beginPath(); g.moveTo(i * sw, -2); g.quadraticCurveTo((i + .5) * sw, sag * 2, (i + 1) * sw, -2); g.stroke();
      for (let k = 1; k < 6; k++) { const u = k / 6, y = -2 * (1 - u) ** 2 + 2 * u * (1 - u) * sag * 2 - 2 * u * u; XM.bulbs.push({ x: (i + u) * sw, y: y + 5, r: 3.6, c: BULB[(i * 5 + k) % 4], p: R() * 6.28 }); }
    }
    XM.scene = c;
    XM.flakes = Array.from({ length: Math.round(Math.max(45, Math.min(150, W * H / 9500))) }, () => { const z = Math.random(); return { x: Math.random() * W, y: Math.random() * H, r: .9 + z * z * 2.8, v: .35 + z * .85, p: Math.random() * 6.28, big: z > .6 }; });
    return {
      back(t) { if (!XM.aurora) return; ctx.globalAlpha = reduce ? .85 : .8 + .2 * Math.sin(t / 2600); ctx.drawImage(XM.aurora, -W * .015 + (reduce ? 0 : Math.sin(t / 7000) * W * .012), 0, W * 1.03, H); ctx.globalAlpha = 1; },
      front(t) {
        ctx.drawImage(XM.scene, 0, 0, W, H);
        for (const b of XM.bulbs) { // 燈泡輪流一明一暗
          const k = reduce ? .8 : .55 + .45 * Math.sin(t / 620 + b.p);
          if (!day) { ctx.globalAlpha = .5 * k; dot(b.x, b.y, b.r * 4.2, b.c); }
          ctx.globalAlpha = .55 + .45 * k; ctx.fillStyle = `rgb(${b.c})`; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 6.283); ctx.fill();
        }
        const s = XM.star; ctx.globalAlpha = (day ? .3 : .55) + (reduce ? 0 : .15 * Math.sin(t / 700)); dot(s.x, s.y, s.r * 2.8, '255,214,110');
        ctx.globalAlpha = 1; ctx.fillStyle = '#FFD04A'; ctx.strokeStyle = '#C98A1C'; ctx.lineWidth = 1.5; ctx.lineJoin = 'round'; ctx.beginPath();
        for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? s.r * .48 : s.r; ctx.lineTo(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r); }
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        for (const big of [false, true]) { // 飄雪：遠的小而慢、近的大而快
          ctx.globalAlpha = big ? .92 : .6; ctx.beginPath();
          for (const f of XM.flakes) { if (f.big !== big) continue; const x = f.x + Math.sin(f.p) * 14; ctx.moveTo(x + f.r, f.y); ctx.arc(x, f.y, f.r, 0, 6.283); }
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        if (!reduce) for (const f of XM.flakes) { f.y += f.v * step(); f.p += .012 * step(); if (f.y > H + 6) { f.y = -6; f.x = Math.random() * W; } }
      },
    };
  }

  // ===== 凌晨 1～4 點的彩蛋：夜裡的書桌。筆尖的光會飄出窗外變成星星 =====
  // 座標都用原圖的 1122×1402；圖檔左邊多 8px 純色，拿來往左拉長成一整片窗戶
  function nightDesk({ ctx, W, H, layer, seeded, reduce, step, dot, redraw }) {
    const IW = 1122, IH = 1402, tall = W / H < .85, R = seeded(114);
    const s = tall ? Math.max(H / IH, W / 800) : H / IH, vis = W / s; // 手機：桌燈和阿光都要在畫面裡
    const x0 = tall ? -Math.min(IW - vis, Math.max(0, 675 - vis / 2)) * s : W - IW * s, y0 = H - IH * s, left = -x0 / s; // left＝畫面左緣在原圖的位置
    const sky = [[85, 590, 20, 560], [85, 765, 110, 560]]; if (left < -40) sky.push([left, -30, 20, 600], [left, -30, 20, 600]);
    const inSky = (r) => { const [a, b, c, d] = sky[Math.floor(r() * sky.length)]; return [a + r() * (b - a), c + Math.pow(r(), 1.3) * (d - c)]; };
    const stars = Array.from({ length: Math.round(Math.min(110, 34 + Math.max(0, -left) * .06)) }, () => { const [x, y] = inSky(R); return { x, y, r: .7 + R() * 1.3, p: R() * TAU, k: .4 + R() * .9 }; });
    const lamps = [[126, 762, 15, 18], [217, 739, 9, 9], [565, 763, 10, 9]].map((w, i) => ({ w, p: i * 2.1 })); // 遠方還亮著的窗，偶爾有一戶熄燈
    let pic = null, born = 0, dust = [], next = 0, met = null, nextMet = 0, blink = 0, nextBlink = 0;
    const im = new Image(); im.decoding = 'async';
    im.onload = () => {
      const [c, g] = layer(W, H, 1.5); g.translate(x0, y0); g.scale(s, s); g.imageSmoothingQuality = 'high';
      if (left < 0) { // 寬螢幕：窗景和桌面往左延伸，再補上窗框和遠方的房子
        g.drawImage(im, 1, 0, 5, IH, left - 2, 0, -left + 4, IH);
        g.save(); g.beginPath(); g.rect(left - 2, 0, -left - 2, 893); g.clip();
        for (let x = left - 60; x < 0;) { const w = 60 + R() * 90, h = 90 + R() * 130; g.fillStyle = `rgba(12,26,66,${.22 + R() * .2})`; g.fillRect(x, 893 - h, w, h); if (R() < .3) { const wx = x + w * (.25 + R() * .4), wy = 893 - h * (.4 + R() * .35), z = 7 + R() * 5; g.fillStyle = 'rgba(255,190,96,.75)'; g.fillRect(wx, wy, z, z * 1.15); g.fillStyle = 'rgba(40,34,60,.6)'; g.fillRect(wx + z / 2 - .6, wy, 1.2, z * 1.15); } x += w * (.55 + R() * .5); }
        g.restore();
        for (let x = -690; x > left - 60; x -= 700) g.drawImage(im, 26, 0, 57, 893, x, 0, 57, 893);
      }
      g.drawImage(im, 8, 0, IW, IH, 0, 0, IW, IH);
      if (y0 > 0) g.drawImage(im, 8, 0, IW, 2, 0, -y0 / s - 2, IW, y0 / s + 3);
      pic = c; redraw();
    };
    im.src = 'assets/egg-desk.webp';
    const eye = (x, y, rx, ry, rot, skin) => {
      ctx.fillStyle = skin; ctx.beginPath(); ctx.ellipse(x + .6, y + 1, rx + 2.8, ry + 2.6, rot, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#2B1D3E'; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - rx, y + 5); ctx.quadraticCurveTo(x, y + 11, x + rx + 1, y + 4); ctx.stroke();
    };
    return {
      back(t) {
        if (!pic) return;
        born ||= t; ctx.globalAlpha = reduce ? 1 : Math.min(1, (t - born) / 900); const on = ctx.globalAlpha;
        ctx.drawImage(pic, 0, 0, W, H); ctx.save(); ctx.translate(x0, y0); ctx.scale(s, s);
        for (const a of stars) { ctx.globalAlpha = on * (reduce ? .7 : .25 + .6 * Math.abs(Math.sin(t / 1300 * a.k + a.p))) * (1 - a.y / 640); ctx.fillStyle = '#FFF4DC'; ctx.beginPath(); ctx.arc(a.x, a.y, a.r / Math.max(.6, s), 0, TAU); ctx.fill(); }
        if (!reduce) for (const { w, p } of lamps) { const k = Math.min(1, Math.max(0, (Math.sin(t / 7300 + p) - .72) * 14)); if (k) { ctx.globalAlpha = on * k; ctx.fillStyle = '#13244F'; ctx.fillRect(...w); } }
        // 桌燈的光慢慢呼吸
        ctx.globalAlpha = on * (reduce ? .1 : .1 + .05 * Math.sin(t / 1500) + .012 * Math.sin(t / 210)); dot(405, 815, 330, '255,190,96');
        if (reduce) { ctx.restore(); ctx.globalAlpha = 1; return; }
        // 馬克杯的熱氣
        ctx.lineCap = 'round'; ctx.strokeStyle = '#E9EEFF';
        for (let i = 0; i < 3; i++) {
          const u = (t / 5200 + i / 3) % 1; ctx.lineWidth = 5 + u * 7;
          for (let q = 0; q < 9; q++) { const f = (v) => [198 + i * 7 - 7 + Math.sin(v * 5 + t / 1100 + i * 2) * (3 + v * 9), 958 - v * 92 - u * 26], a = f(q / 9), b = f((q + 1) / 9); ctx.globalAlpha = on * .055 * Math.sin(Math.PI * u) * Math.sin(Math.PI * (q + .5) / 9); ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke(); }
        }
        // 筆尖的光飄上去，到了窗外亮一下，像多了一顆星
        if (t > next) { next = t + rnd(700, 1500); const [x, y] = [rnd(tall ? Math.max(left + 30, 330) : 180, 610), rnd(130, 470)]; dust.push({ x, y, bx: rnd(420, 560), by: rnd(620, 760), t0: t, d: rnd(6500, 9500), r: rnd(3.2, 6) }); }
        dust = dust.filter((p) => t < p.t0 + p.d); ctx.fillStyle = '#FFD98A';
        for (const p of dust) {
          const u = (t - p.t0) / p.d, m = Math.min(1, u / .8), e = 1 - (1 - m) ** 1.8, x = (1 - e) ** 2 * 592 + 2 * e * (1 - e) * p.bx + e * e * p.x + Math.sin(u * 9 + p.r) * 7, y = (1 - e) ** 2 * 972 + 2 * e * (1 - e) * p.by + e * e * p.y;
          const a = u < .08 ? u / .08 : u < .8 ? .75 : 1 - (u - .8) / .2, r = p.r * (u < .8 ? .8 + .2 * Math.sin(t / 260 + p.r) : 1 + 1.1 * Math.sin((u - .8) / .2 * Math.PI));
          ctx.globalAlpha = on * a * .35; dot(x, y, r * 3.4, '255,200,110'); ctx.globalAlpha = on * a; ctx.fillStyle = '#FFE3A6';
          ctx.beginPath(); ctx.moveTo(x, y - r); ctx.quadraticCurveTo(x + r * .16, y - r * .16, x + r, y); ctx.quadraticCurveTo(x + r * .16, y + r * .16, x, y + r); ctx.quadraticCurveTo(x - r * .16, y + r * .16, x - r, y); ctx.quadraticCurveTo(x - r * .16, y - r * .16, x, y - r); ctx.fill();
        }
        // 偶爾一顆流星劃過窗外
        if (!nextMet) nextMet = t + 4000;
        if (!met && t > nextMet) met = { t0: t, x: left < -500 ? rnd(left * .7, -120) : rnd(430, 700), y: rnd(60, 180) };
        if (met) {
          const u = (t - met.t0) / 1100; if (u >= 1) { met = null; nextMet = t + rnd(9000, 17000); } else {
            const x = met.x - u * 330, y = met.y + u * 170, g = ctx.createLinearGradient(x, y, x + 120, y - 62); g.addColorStop(0, 'rgba(255,250,235,.95)'); g.addColorStop(1, 'rgba(180,205,255,0)');
            ctx.save(); ctx.beginPath(); if (met.x < 0) ctx.rect(left, 0, -left - 4, 640); else ctx.rect(80, 0, 690, 640); ctx.clip();
            ctx.globalAlpha = on * Math.sin(Math.PI * u); ctx.strokeStyle = g; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 120, y - 62); ctx.stroke(); ctx.restore();
          }
        }
        if (t > nextBlink) { if (nextBlink) blink = t; nextBlink = t + rnd(2600, 5600); }
        if (t - blink < 150) { ctx.globalAlpha = 1; eye(715, 770, 7.5, 16, -.2, '#EEAA7C'); eye(762.5, 765.5, 8.5, 17.5, -.19, '#E5A17B'); }
        ctx.restore(); ctx.globalAlpha = 1;
      }, front() {},
    };
  }

  // ===== 圓周率日：π 的數字雨、滾一圈剛好是 π 的派、1:59 彩蛋 =====
  function piDigits(n) { // Machin 公式，用大整數算到第 n 位
    const one10 = 10n ** BigInt(n + 10), atan = (x) => { let s = 0n, p = one10 / x; const q = x * x; for (let i = 1n, sg = 1n; p; i += 2n, sg = -sg) { s += sg * (p / i); p /= q; } return s; };
    return String(4n * (4n * atan(5n) - atan(239n))).slice(0, n);
  }
  function piDay({ ctx, W, H, layer, reduce, dot, now, step }) {
    const D = piDigits(1200), size = W < 760 ? 17 : 21, gap = size * 1.9, rows = 16;
    const cols = Array.from({ length: Math.ceil(W / gap) }, (_, i) => { // 每一直行是連續的 π 小數，尾巴漸淡
      const [c, g] = layer(gap, size * 1.35 * rows, 1.5); g.font = `700 ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let j = 0; j < rows; j++) { g.globalAlpha = .06 + .74 * (j / (rows - 1)) ** 2; g.fillStyle = j === rows - 1 ? '#FFE9A8' : '#7FE3E0'; g.fillText(D[(i * rows + j) % D.length], gap / 2, (j + .5) * size * 1.35); }
      return { c, x: i * gap, h: size * 1.35 * rows, y: rnd(-H * .8, H), v: rnd(.5, 1.5) };
    });
    // 派：直徑 1，邊緣一圈就是 π
    // 電腦版放在頁首名字和時鐘中間，手機版放在畫面底部
    const wide = W >= 1200, u = wide ? 80 : Math.min(W * .21, 165), r = u / 2, x0 = wide ? (W - 1180) / 2 + 645 : (W - u * 4) / 2, by = wide ? 246 : H - (W < 760 ? 34 : 46), [pie, p] = layer(u, u, 2);
    p.translate(r, r); p.fillStyle = '#E9A24C'; p.beginPath(); p.arc(0, 0, r * .95, 0, TAU); p.fill();
    p.fillStyle = '#D9545A'; p.beginPath(); p.arc(0, 0, r * .76, 0, TAU); p.fill(); p.save(); p.clip(); p.strokeStyle = '#F6C777'; p.lineWidth = r * .13;
    for (let i = -2; i <= 2; i++) { p.beginPath(); p.moveTo(i * r * .36, -r); p.lineTo(i * r * .36, r); p.moveTo(-r, i * r * .36); p.lineTo(r, i * r * .36); p.stroke(); } p.restore();
    p.fillStyle = '#FFF4D8'; p.beginPath(); p.arc(0, 0, r * .36, 0, TAU); p.fill(); p.fillStyle = '#A8402F'; p.font = `900 ${r * .62}px ${FONT}`; p.textAlign = 'center'; p.textBaseline = 'middle'; p.fillText('π', 0, 0);
    const paper = confetti(60, W, H, step); let shown = false;
    return {
      back(t) {
        ctx.globalAlpha = .55; for (const c of cols) { if (!reduce) { c.y += c.v * step(); if (c.y > H) { c.y = -c.h; c.v = rnd(.5, 1.5); } } ctx.drawImage(c.c, c.x, c.y, gap, c.h); }
        ctx.globalAlpha = 1;
        const d = new Date(now() + 8 * 36e5), egg = d.getUTCHours() % 12 === 1 && d.getUTCMinutes() === 59;
        if (!egg) return;
        const cx = W / 2, cy = H * .42, R0 = Math.min(W, H) * .4; ctx.globalAlpha = .5; dot(cx, cy, R0 * 1.3, '255,205,90'); ctx.globalAlpha = 1; // 金色的 π 數字環
        ctx.fillStyle = '#FFE08A'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `900 ${size * 1.2}px ${FONT}`;
        for (let i = 0; i < 60; i++) { const a = i / 60 * TAU - Math.PI / 2 + (reduce ? 0 : t / 9000); ctx.save(); ctx.translate(cx + Math.cos(a) * R0, cy + Math.sin(a) * R0); ctx.rotate(a + Math.PI / 2); ctx.fillText(D[i], 0, 0); ctx.restore(); }
        paper(ctx, reduce);
        if (!shown) { shown = true; pop('<b>π</b><strong>3.14159</strong><span>你在 3 月 14 日 1:59 來到這裡，<br>剛好就是圓周率的前六個數字！</span>', 7000); }
      },
      front(t) {
        const cyc = reduce ? .8 : (t % 10000) / 10000, m = Math.min(1, cyc / .6), e = m < .5 ? 2 * m * m : 1 - (2 - 2 * m) ** 2 / 2, dist = Math.PI * u * e, th = e * TAU;
        ctx.globalAlpha = cyc > .93 ? (1 - cyc) / .07 : Math.min(1, cyc / .04 + (reduce ? 1 : 0));
        ctx.strokeStyle = '#D8F3F0'; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0 - u * .2, by); ctx.lineTo(x0 + u * 4.2, by); ctx.stroke();
        ctx.fillStyle = '#D8F3F0'; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.font = `700 ${W < 760 ? 13 : 16}px ${FONT}`;
        for (let i = 0; i <= 4; i++) { ctx.fillRect(x0 + i * u - 1, by - 6, 2, 12); ctx.fillText(i, x0 + i * u, by + 9); }
        ctx.strokeStyle = '#FFD04A'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x0, by); ctx.lineTo(x0 + dist, by); ctx.stroke(); // 邊緣攤開的長度
        const cx = x0 + dist, cy = by - r; ctx.save(); ctx.translate(cx, cy); ctx.rotate(th); ctx.drawImage(pie, -r, -r, u, u); ctx.restore();
        if (e < .999) { ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(cx, cy, r - 2, Math.PI / 2, Math.PI / 2 - (TAU - th), true); ctx.stroke(); }
        else { ctx.fillStyle = '#FFD04A'; ctx.font = `900 ${W < 760 ? 18 : 24}px ${FONT}`; ctx.fillText('π', x0 + Math.PI * u, by + 5); }
        ctx.globalAlpha = 1;
      },
    };
  }

  // ===== 畫面中央跳出的大字（最後十秒、1:59 彩蛋），不擋點擊 =====
  function pop(html, ms) {
    document.querySelector('.hol-pop')?.remove();
    const e = el('div', 'hol-pop', html); e.setAttribute('role', 'status'); document.body.append(e);
    setTimeout(() => e.remove(), ms);
  }
  function celebrate() { // 午夜：整個畫面放煙火 14 秒
    const c = el('canvas', 'hol-fire'), W = innerWidth, H = innerHeight, r = Math.min(devicePixelRatio || 1, 1.5), g = c.getContext('2d');
    c.width = W * r; c.height = H * r; g.setTransform(r, 0, 0, r, 0, 0); document.body.append(c);
    const fw = fireworks(() => ({ W, H })); let start = 0, next = 0;
    const step = (t) => {
      start = start || t; g.clearRect(0, 0, W, H);
      if (t > next && t - start < 11000) { next = t + rnd(180, 420); fw.launch(t, { y: H * rnd(.08, .75) }); }
      fw.draw(g, t); if (t - start < 14500) requestAnimationFrame(step); else c.remove();
    };
    requestAnimationFrame(step);
  }

  // ===== 跨年倒數：每一秒都做質因數分解；最後十秒用算式倒數 =====
  const LAST = { 10: '1 + 2 + 3 + 4', 9: '3<sup>2</sup>', 8: '2<sup>3</sup>', 7: '111<sub>(2)</sub>', 6: '3!', 5: '√25', 4: '2<sup>2</sup>', 3: 'π 的整數部分', 2: '√4', 1: '0!' };
  function factor(n) {
    const out = []; for (let p = 2; p * p <= n; p++) { let e = 0; while (n % p === 0) { n /= p; e++; } if (e) out.push([p, e]); } if (n > 1) out.push([n, 1]); return out;
  }
  function countdown({ now, reduce, from, target, end, slot }) {
    if (document.getElementById('count')) return;
    const day = (t) => { const d = new Date(+t + 8 * 36e5); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`; }; // 時間線下面的日期
    const box = el('section', 'count', `
      <div class="ct-live"><div class="ct-tiles" role="timer" aria-label="離 2027 還有">${['天', '時', '分', '秒'].map((u) => `<div><b>00</b><span>${u}</span></div>`).join('')}</div>
        <p class="ct-math" id="ct-math"></p></div>
      <a class="ct-go" href="2027/">🎆 進入倒數現場</a>
      <div class="ct-line" aria-hidden="true"><i></i><u></u><b></b><span style="left:0">${day(from)}</span><span style="left:50%">${day((from + target) / 2)}</span><span style="left:100%">2027</span></div>`);
    box.id = 'count'; box.setAttribute('aria-label', '跨年倒數'); slot.append(box);
    const go = box.querySelector('.ct-go');
    go.addEventListener('click', (e) => { // 夜色從按鈕散開，再進到倒數頁；那邊的光點會從同一個位置飛出來
      if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault();
      const r = go.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, iris = el('div', 'ct-iris'); iris.style.cssText = `--x: ${x}px; --y: ${y}px`; document.body.append(iris);
      try { sessionStorage.setItem('ny-from', JSON.stringify({ x: x / innerWidth, y: y / innerHeight, t: Date.now() })); } catch (err) { /* 存不了就從阿光身邊飛出來 */ }
      const sim = /[?&]now=/.test(location.search) ? '?now=' + new Date(now() + 8 * 36e5).toISOString().slice(0, 19) : ''; // 彩排的時間一起帶過去
      setTimeout(() => { location.href = go.getAttribute('href') + sim; }, reduce ? 0 : 560); addEventListener('pageshow', () => iris.remove(), { once: true });
    });
    const tiles = box.querySelectorAll('.ct-tiles b'), math = box.querySelector('.ct-math'), run = box.querySelector('.ct-line b'), bar = box.querySelector('.ct-line u');
    let last = null; // 時間線上走路的是瀚宇星皇蘇摩（assets/suma/hanyu-walk.webp：上排平常走，下排笑著走，各 12 格，取自蘇摩養成攻略的動作）
    const party = () => {
      run.style.left = bar.style.width = '100%';
      box.classList.add('done');
      go.textContent = '🎆 看 5 分鐘的煙火';
      box.querySelector('.ct-live').innerHTML = '<h2>🎉 2027 新年快樂！</h2><p class="ct-wish">新的一年，也做<b>獨一無二</b>的自己。</p>';
    };
    const tick = () => {
      const ms = target - now(), s = Math.ceil(ms / 1000);
      if (now() >= end) { clearInterval(timer); slot.remove(); return; }
      if (s === last) return; const prev = last; last = s;
      if (s <= 0) {
        if (!box.classList.contains('done')) { party(); if (prev > 0 && prev <= 10) { pop('<small>e<sup>iπ</sup> + 1 = 0</small><b>2027</b><strong>新年快樂！</strong>', 9000); if (!reduce) celebrate(); } }
        return;
      }
      [Math.floor(s / 86400), Math.floor(s / 3600) % 24, Math.floor(s / 60) % 60, s % 60].forEach((v, i) => { const x = String(v).padStart(2, '0'); if (tiles[i].textContent !== x) tiles[i].textContent = x; });
      const fs = factor(s), prime = fs.length === 1 && fs[0][1] === 1; math.classList.toggle('prime', prime);
      math.innerHTML = `剩下 <b>${s.toLocaleString('en-US')}</b> 秒${s === 1 ? '' : prime ? ' <em>是質數！✨</em>' : ' = ' + fs.map(([p, e]) => p + (e > 1 ? `<sup>${e}</sup>` : '')).join(' × ')}`;
      const k = Math.max(0, Math.min(1, 1 - ms / (target - from))) * 100; run.style.left = bar.style.width = k + '%';
      if (s <= 10) pop(`<small>${LAST[s]}</small><b>${s}</b>`, 1100);
    };
    const timer = setInterval(tick, 200); tick();
  }

  document.head.append(el('style', '', `
    .count { max-width: 1180px; margin: 0 auto; padding: 22px 26px 18px; border-radius: 22px; background: var(--surface); border: 1px solid var(--line); color: var(--ink); }
    .ct-live { display: flex; flex-wrap: wrap; align-items: center; gap: 14px 28px; margin: 0 0 4px; } .ct-live h2 { margin: 0; font-size: 22px; font-weight: 900; }
    .ct-tiles { display: flex; gap: 10px; } .ct-tiles div { display: grid; justify-items: center; width: 84px; padding: 8px 0 7px; border-radius: 16px; background: var(--surface-2); border: 1px solid var(--line); }
    .ct-tiles b { font-size: 42px; font-weight: 900; line-height: 1.1; color: var(--accent); font-variant-numeric: tabular-nums; } .ct-tiles span { font-size: 14px; color: var(--soft); }
    .ct-math { margin: 0; min-height: 1.6em; font-size: 19px; font-weight: 700; font-variant-numeric: tabular-nums; } .ct-math sup, .hol-pop sup, .hol-pop sub { font-size: .62em; line-height: 0; } .ct-math em { font-style: normal; color: var(--accent); }
    .ct-go { display: inline-block; margin: 12px 0 2px; padding: 11px 24px; border-radius: 99px; background: #FFD45A; color: #33260A; font-size: 17px; font-weight: 900; text-decoration: none; box-shadow: 0 6px 20px rgba(20, 16, 60, .22); transition: transform .2s; } .ct-go:hover { transform: translateY(-2px); }
    .ct-iris { position: fixed; inset: 0; z-index: 95; background: #070A2E; clip-path: circle(0 at var(--x) var(--y)); animation: ctiris .56s cubic-bezier(.5, 0, .75, .5) forwards; } @keyframes ctiris { to { clip-path: circle(150vmax at var(--x) var(--y)); } }
    .ct-line { position: relative; height: 104px; margin: 0 34px; } .ct-line i, .ct-line u { position: absolute; left: 0; top: 74px; height: 5px; border-radius: 3px; } .ct-line i { width: 100%; background: var(--line); } .ct-line u { background: var(--accent); }
    .ct-line b { position: absolute; top: 3px; width: 86px; height: 78px; margin-left: -43px; background: url(assets/suma/hanyu-walk.webp) 0 0 / 1032px 156px; animation: sumawalk .78s steps(12) infinite, sumasmile 7s step-end infinite; }
    .count.done .ct-line b { background-position-y: -78px; animation: sumawalk .78s steps(12) infinite, sumahop .62s ease-in-out infinite alternate; }
    @keyframes sumawalk { to { background-position-x: -1032px; } } @keyframes sumasmile { 82% { background-position-y: -78px; } } @keyframes sumahop { to { transform: translateY(-13px); } }
    @media (prefers-reduced-motion: reduce) { .ct-line b, .count.done .ct-line b { animation: none; } } .ct-line span { position: absolute; top: 82px; transform: translateX(-50%); font-size: 13px; font-weight: 700; color: var(--soft); }
    .ct-wish { margin: 0; font-size: 22px; font-weight: 700; } .ct-wish b { color: var(--accent); font-weight: 900; }
    .hol-fire { position: fixed; inset: 0; width: 100%; height: 100%; z-index: 60; pointer-events: none; }
    .hol-pop { position: fixed; z-index: 59; inset: 0; display: grid; place-content: center; justify-items: center; text-align: center; pointer-events: none; color: #FFF6DC; background: radial-gradient(circle at 50% 50%, rgba(10, 12, 50, .82), rgba(10, 12, 50, .5) 45%, rgba(10, 12, 50, 0) 75%); animation: holpop .3s ease-out; }
    .hol-pop b { font-size: min(38vw, 260px); font-weight: 900; line-height: 1.05; color: #FFD45A; } .hol-pop small { font-size: min(8vw, 46px); font-weight: 700; } .hol-pop strong { font-size: min(11vw, 64px); font-weight: 900; } .hol-pop span { margin-top: 10px; font-size: min(4.8vw, 22px); font-weight: 700; line-height: 1.6; }
    @keyframes holpop { from { opacity: 0; transform: scale(1.12); } }
    @media (max-width: 600px) { .count { padding: 16px 14px 14px; } .ct-tiles { gap: 7px; width: 100%; } .ct-tiles div { width: auto; flex: 1; } .ct-tiles b { font-size: 32px; } .ct-math { font-size: 16px; } .ct-line { margin: 0 22px; } }
  `));
  window.Holidays = { scene: (name, env) => SCENES[name] && SCENES[name](env), countdown };
})();
