/* 屋頂上的豆豆人：12/31 中午開始，每兩個小時走來一位，坐下來陪阿光到歸零。電腦六位都在，手機只有阿光旁邊那一位。
   每個人六格圖（assets/2027/pal-*.webp）：0、1 走路，2、3 坐著做自己的事，4 被點到，5 歡呼。圖用 cut-beans.py 剪好。
   要改台詞就改 CAST 和 GOSSIP。 */
window.pals = ({ calm, view, say, cue, look, quiet, relayout }) => {
  const $ = (id) => document.getElementById(id), { sin, cos, min, max, abs, floor, random: rnd, PI } = Math, clamp = (v, a, b) => max(a, min(b, v)), pick = (a) => a[floor(rnd() * a.length)];
  const CAST = [ // at 幾點到；cut 每格的寬、高、坐著時小腿的長度、坐著的高度（圖的像素）；tall 是阿光的幾倍高；seat 離阿光多遠（1 是走到最左邊的位子）；talk、calm 說話時和倒數時用哪一格
    { id: 'white', name: '白上衣的朋友', at: 12, cut: [385, 435, 122, 433], tall: .62, seat: 0, talk: 3, calm: 2, hi: '我先來陪你等。', re: '好，一起等。', tap: ['怎麼了嗎？', '嗯？我在聽。', '今天的風很舒服。'] },
    { id: 'granny', name: '阿嬤', at: 14, cut: [330, 396, 82, 395], tall: .55, seat: .19, talk: 3, calm: 4, hi: '天冷，圍巾要圍好。', re: '阿嬤，這邊坐～', tap: ['會冷嗎？', '快織好了。', '晚餐有沒有吃飽？'] },
    { id: 'boy', name: '小弟弟', at: 16, cut: [287, 356, 69, 356], tall: .47, seat: .355, talk: 3, calm: 3, hi: '現在可以開始數了嗎？', re: '還要再等一下下喔。', tap: ['這塊是我的！', '好啦，分你一半。', '我一點都不想睡！'] },
    { id: 'blue', name: '藍外套的朋友', at: 18, cut: [455, 432, 108, 432], tall: .59, seat: .54, talk: 2, calm: 4, hi: '有人要下棋嗎？', re: '等一下一定有人陪你下。', tap: ['噓，換我走了。', '等一下，我在想。', '這步可以重來嗎？'] },
    { id: 'black', name: '黑上衣的朋友', at: 20, cut: [430, 432, 90, 432], tall: .6, seat: .82, talk: 2, calm: 2, hi: '來，我陪你下。', from: 'blue', re: '好，這盤我不讓喔。', tap: ['不要吵我，快贏了。', '……嗯？', '再一步就好。'] },
    { id: 'girl', name: '國中女生', at: 22, cut: [380, 420, 104, 418], tall: .55, seat: 1, talk: 3, calm: 3, hi: '老師，我也來了！', re: '妳來了，快坐。', tap: ['噓，正精彩。', '我有點緊張。', '你也是來等煙火的嗎？'] },
  ];
  const GOSSIP = [ // 他們自己聊天；me 是阿光。要全部的人都到了才會說
    [['white', '你每年都這樣等嗎？'], ['me', '今年比較熱鬧。']], [['white', '今年過得好嗎？'], ['me', '很累，可是很好。']], [['me', '你會冷嗎？'], ['white', '還好，坐近一點就不冷了。']], [['white', '你看，那顆星星好亮。'], ['me', '那是有人剛許的願。']],
    [['granny', '餅乾好吃嗎？'], ['boy', '好吃！']], [['boy', '阿嬤，這條是織給誰的？'], ['granny', '織給最怕冷的那個人。']], [['granny', '想睡就靠著阿嬤。'], ['boy', '我要等到煙火！']],
    [['black', '將軍。'], ['blue', '……等一下。']], [['blue', '你是不是偷動我的棋？'], ['black', '我沒有。']], [['girl', '哇，這步好厲害。'], ['black', '還好啦。']], [['girl', '誰快贏了？'], ['blue', '我。'], ['black', '是我。']],
  ];
  const cv = $('pals'), q = cv.getContext('2d'), box = $('pal-taps'), tip = $('pal-say'), all = CAST.map((c, i) => ({ ...c, i, due: c.at * 3600 - 86400, img: null, ok: false, state: 'away', f: 2, x: 0, y: 0, k: 0, sq: 1, sv: 0, seed: i * 1.7 + .4, till: 0, next: 0, tapped: 0, hop: 0, hv: 0 })), by = Object.fromEntries(all.map((b) => [b.id, b]));
  let W = 0, V = null, top = 0, tall = 0, R = 1, phase = 'wait', time = 0, on = false, queue = [], free = 0, order = [], board = null, turn = 'blue', move = 0, watch = 0, first = true, odd = false;
  const here = (b) => V.wide || b.i === 0, sits = (b) => b.state === 'sit' && b.ok, turnTo = (b, f, keep = 0) => { if (b.f !== f) { b.f = f; b.sv = -2.6; b.sq = .93; } if (keep) b.till = time + keep; };

  function layout() {
    V = view(); ({ W } = V); const { me, ridge, wide, H } = V, h = me.h, near = (wide ? .54 : .55) * h, far = me.x - W * .3, unit = (far - near) * .165, fit = wide ? min(1, unit / (h * .42)) : 1.2;
    for (const b of all) { b.x = me.x - (wide ? near + (far - near) * b.seat : near); b.y = ridge(b.x); b.k = b.tall * fit * h / b.cut[3]; if (b.tag) Object.assign(b.tag.style, { left: b.x - b.cut[3] * b.k * .3 + 'px', top: b.y - (b.cut[3] - b.cut[2]) * b.k + 'px', width: b.cut[3] * b.k * .6 + 'px', height: b.cut[3] * b.k + 'px' }), b.tag.hidden = !here(b) || b.state === 'away'; }
    top = floor(max(0, ridge(me.x) - h * .85)); tall = H - top; R = min(devicePixelRatio || 1, 2); cv.width = W * R; cv.height = tall * R; Object.assign(cv.style, { top: top + 'px', width: W + 'px', height: tall + 'px' }); tip.classList.remove('show');
  }
  function fetchPic(b) { if (b.img) return; b.img = new Image(); b.img.onload = () => { b.ok = true; if (b.state === 'soon') enter(b); }; b.img.src = `../assets/2027/pal-${b.id}.webp`; }
  function enter(b) { // 從左邊走進來
    b.tag.hidden = false; if (calm) { b.state = 'sit'; return greet(b); }
    b.state = 'walk'; b.px = -b.cut[0] * b.k / 2 - 10; b.f = 0; cue(['wave', 4200]);
  }
  function greet(b) { free = 0; queue = [[b.id, b.hi], [b.from || 'me', b.re]]; next(); }

  // ===== 說話：一次只有一個人說，才看得清楚 =====
  function speak(b, s) {
    quiet(); turnTo(b, phase === 'show' ? 5 : b.talk, 2.8); const { me, wide } = V, end = wide ? me.x - me.h * .3 : me.x - me.h * .26, r = document.createRange(); tip.style.maxWidth = min(240, end - 10) + 'px'; tip.style.width = ''; tip.textContent = s; r.selectNodeContents(tip); const w = Math.ceil(r.getBoundingClientRect().width) + 29, left = clamp(b.x - w / 2, 8, max(8, end - w));
    tip.style.width = w + 'px'; tip.style.left = left + 'px'; tip.style.bottom = V.H - (b.y - (b.cut[3] - b.cut[2]) * b.k) + 9 + 'px'; tip.style.setProperty('--t', clamp(b.x - left, 16, w - 16) + 'px'); tip.classList.add('show'); free = time + 2.2 + s.length * .14;
  }
  function next() { const [who, s] = queue.shift(); if (who === 'me') { tip.classList.remove('show'); say(s, 3600); free = time + 3.4; } else speak(by[who], s); }
  function hush() { queue = []; tip.classList.remove('show'); free = time; } // 阿光要說話的時候，先讓他說
  function gossip() { // 找一段人都到齊的對話
    const can = GOSSIP.filter((g) => g.every(([w]) => w === 'me' || sits(by[w]) && here(by[w]))); if (!can.length) return false; if (!order.length) order = GOSSIP.map((_, i) => i).sort(() => rnd() - .5); let i; do { i = order.shift(); } while (i !== undefined && !can.includes(GOSSIP[i])); if (i === undefined) i = GOSSIP.indexOf(pick(can)); queue = GOSSIP[i].slice(); next(); return true;
  }
  function tap(b) {
    if (!sits(b) || phase === 'last') return; hush(); if (phase === 'show') { b.hv = 260; return speak(b, '新年快樂！'); }
    speak(b, b.tap[b.tapped++ % b.tap.length]); turnTo(b, 4, 2.8); look(b.x, b.y - 60);
  }

  // ===== 象棋：棋盤是畫的，輪流走 =====
  const deal = () => { const cells = Array.from({ length: 20 }, (_, i) => i).sort(() => rnd() - .5); return cells.slice(0, 11).map((c, i) => ({ red: i % 2, c, from: c, t: 1 })); };
  function step(b) { const mine = board.filter((p) => p.red === (b.id === 'blue' ? 1 : 0)), p = pick(mine), open = Array.from({ length: 20 }, (_, i) => i).filter((c) => !board.some((o) => o.c === c)), near = open.sort((u, v) => abs(u % 5 - p.c % 5) + abs(u - v) * .01 - abs(v % 5 - p.c % 5)); p.from = p.c; p.c = near[floor(rnd() * 3)]; p.t = 0; }
  function table(dt) {
    const a = by.black, b = by.blue, x = (a.x + b.x) / 2 - b.k * 12, s = b.k * 150, y = V.ridge(x) + s * .06, tilt = (V.ridge(x + 1) - V.ridge(x)), at = (u, v) => [x + (u - .5) * s + (v - .5) * s * .3, y - s * .34 + (u - .5) * s * tilt + (v - .5) * s * -.5];
    const quad = (pts, c) => { q.fillStyle = c; q.beginPath(); pts.forEach((p) => q.lineTo(...p)); q.closePath(); q.fill(); }, A = at(0, 0), B = at(1, 0), C = at(1, 1), D = at(0, 1), low = ([u, v]) => [u, v + s * .16];
    q.lineJoin = 'round'; q.lineWidth = max(1.6, s * .045); q.strokeStyle = '#140B44'; quad([A, B, low(B), low(A)], '#B97A3E'); q.stroke(); quad([B, C, low(C), low(B)], '#97602E'); q.stroke(); quad([A, B, C, D], '#F2C985'); q.stroke();
    q.strokeStyle = 'rgba(120,70,30,.5)'; q.lineWidth = max(.6, s * .012); q.beginPath(); for (let i = 0; i < 5; i++) { q.moveTo(...at(.12 + i * .19, .12)); q.lineTo(...at(.12 + i * .19, .88)); } for (let i = 0; i < 4; i++) { q.moveTo(...at(.12, .14 + i * .24)); q.lineTo(...at(.88, .14 + i * .24)); } q.stroke();
    for (const p of board.slice().sort((m, n) => floor(n.c / 5) - floor(m.c / 5))) { p.t = min(1, p.t + dt * 3); const g = p.t * p.t * (3 - 2 * p.t), pos = (c) => at(.12 + c % 5 * .19, .14 + floor(c / 5) * .24), [x0, y0] = pos(p.from), [x1, y1] = pos(p.c), X = x0 + (x1 - x0) * g, Y = y0 + (y1 - y0) * g - sin(g * PI) * s * .16, r = s * .078; q.fillStyle = '#C89A5E'; q.beginPath(); q.ellipse(X, Y, r, r * .66, 0, 0, PI * 2); q.fill(); q.fillStyle = '#FFF4DC'; q.beginPath(); q.ellipse(X, Y - r * .45, r, r * .66, 0, 0, PI * 2); q.fill(); q.strokeStyle = p.red ? '#D8343F' : '#2A2350'; q.lineWidth = r * .36; q.beginPath(); q.ellipse(X, Y - r * .45, r * .6, r * .38, 0, 0, PI * 2); q.stroke(); }
  }

  // ===== 每一秒：誰該來了、誰在做什麼 =====
  function tick(T, ph) {
    phase = ph; if (!V) return; const late = first; first = false; let newest = null; for (const b of all) if (T >= b.due) newest = b;
    for (const b of all) {
      if (T > b.due - 300 && here(b)) fetchPic(b); if (T < b.due || b.state !== 'away') continue;
      if (!b.tag) { b.tag = document.createElement('button'); b.tag.type = 'button'; b.tag.setAttribute('aria-label', `跟${b.name}說話`); b.tag.addEventListener('click', () => tap(b)); box.append(b.tag); }
      const walk = here(b) && T < -60 && (!late || b === newest && T - b.due < 600); b.state = walk ? 'soon' : 'sit'; b.next = time + 2 + rnd() * 5; if (walk && b.ok) enter(b);
      if (!on) { on = true; relayout(); } else layout();
    }
    if (ph === 'last' && (queue.length || time < free)) hush();
  }
  function idle(b) { // 坐著的時候換哪一格
    if (phase === 'last') return turnTo(b, b.calm); if (time < b.till) return;
    if (phase === 'show') { const c = (time * .22 + b.seed) % 1; return turnTo(b, watch < 14 || c < .55 ? 5 : b.calm); }
    if (b.id === 'blue' || b.id === 'black') return turnTo(b, 2); if (b.id === 'girl') { if (b.f !== 2) turnTo(b, 2); return; }
    if (time > b.next) { const chat = b.f === 2; turnTo(b, chat ? 3 : 2); b.next = time + (chat ? 2 + rnd() * 2 : 5 + rnd() * 6); } else if (b.f > 3) turnTo(b, 2);
  }
  function chess() {
    if (!sits(by.blue) || !here(by.blue)) return; board = board || deal(); if (phase !== 'wait' && phase !== 'after') return; const b = by[turn];
    if (move && time > move) { move = 0; step(b); if (sits(by.girl) && time > by.girl.till && rnd() < .4) turnTo(by.girl, 3, 2.2); turn = sits(by.black) && turn === 'blue' ? 'black' : 'blue'; b.next = by[turn].next = time + 4 + rnd() * 5; } else if (!move && time > b.next && time > b.till) { turnTo(b, 3, 1.3); move = time + .55; }
  }

  // ===== 畫：一條一條橫著畫，身體會呼吸、會左右晃，腳會前後晃 =====
  function paint(b, x, lift, sit) {
    const [w, h, leg] = b.cut, k = b.k * R, n = max(2, Math.round(h * k / 64)), breath = sit ? sin(time * 1.7 + b.seed) * .011 : 0, sway = sit ? sin(time * .62 + b.seed * 2) * .03 + sin(time * .23 + b.seed) * .02 : .03, kick = sit ? sin(time * 2 + b.seed * 3) * .12 + sin(time * .7 + b.seed) * .06 : 0, sy = b.sq * (1 + breath), sx = 1 + (1 - b.sq) * .6;
    const X = x * R, Y = (V.ridge(x) - top - lift) * R, up = (h - leg) * k * sy, y0 = floor(Y - up), y1 = Math.ceil(Y + leg * k);
    for (let y = y0; y < y1; y += n) { const m = min(n, y1 - y), v = (y - Y) / k, s = v < 0 ? h - leg + v / sy : h - leg + v, hi = v < 0 ? -v / (h - leg) : 0, lo = v > 0 ? v / leg : 0, dx = (sway * hi * hi * (h - leg) + kick * lo * lo * leg) * k, sh = m / k / (v < 0 ? sy : 1), s0 = max(0, s), s1 = min(h, s + sh); if (s1 <= s0) continue; q.drawImage(b.img, b.f * w, s0, w, s1 - s0, X - w * k * sx / 2 + dx, y + (s0 - s) / sh * m, w * k * sx, (s1 - s0) / sh * m); }
  }
  function frame(dt, T, light) {
    if (!on) return; time += calm ? .9 : dt; watch = T; if (queue.length && time > free) next(); else if (time > free) tip.classList.remove('show');
    if (V.lite && (odd = !odd)) return; const step = V.lite ? dt * 2 : dt; q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, cv.width, cv.height); chess(); if (board && sits(by.blue) && here(by.blue)) { q.setTransform(R, 0, 0, R, 0, -top * R); table(step); q.setTransform(1, 0, 0, 1, 0, 0); }
    for (const b of all) {
      if (!b.ok || !here(b) || b.state === 'away' || b.state === 'soon') continue; b.sv += ((1 - b.sq) * 260 - b.sv * 13) * min(step, .033); b.sq = clamp(b.sq + b.sv * min(step, .033), .8, 1.15); const leg = b.cut[2] * b.k, size = b.cut[3] * b.k;
      if (b.state === 'walk') { // 走路：兩格輪流，走一步身體起伏一下
        b.px = min(b.x, b.px + size * .62 * step); const u = (b.px + 1e4) / (size * .4); b.f = floor(u) % 2; paint(b, b.px, leg + abs(sin(u * PI)) * size * .035, false); look(b.px, b.y - size * .5); if (b.px >= b.x) { b.state = 'down'; b.t0 = time; } continue;
      }
      if (b.state === 'down') { const u = min(1, (time - b.t0) / .42); if (u > .45) b.f = 2; paint(b, b.x, leg * (1 - u) + sin(u * PI) * size * .1, u > .45); if (u === 1) { b.state = 'sit'; b.sv = -3.5; b.next = time + 5; b.till = 0; greet(b); } continue; }
      idle(b); if (b.hop || b.hv) { b.hv -= 1100 * min(step, .033); b.hop += b.hv * min(step, .033); if (b.hop <= 0) { b.hop = b.hv = 0; b.sv = -2; } } else if (!calm && phase === 'show' && b.f === 5 && rnd() < step * (watch < 14 ? 2.6 : .7)) b.hv = 150 + rnd() * 70; else if (!calm && phase === 'last' && T > -10 && rnd() < step * .8) b.hv = 90;
      paint(b, b.x, b.hop * size / 150, true);
    }
    const lit = max(...light); if (lit > .02) { q.globalCompositeOperation = 'source-atop'; q.fillStyle = `rgba(${light.map((v) => floor(v / lit * 255)).join()},${min(.3, lit * .8)})`; q.fillRect(0, 0, cv.width, cv.height); q.globalCompositeOperation = 'source-over'; } // 煙火照在身上的光
  }
  return { layout, tick, frame, gossip, hush, get on() { return on; }, busy: () => queue.length > 0 || time < free || all.some((b) => b.state === 'walk' || b.state === 'down') };
};
