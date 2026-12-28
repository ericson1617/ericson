/* 紙飛機和心願星星：寫一句話給 2027 的自己，摺成紙飛機飛上星空，變成一顆可以點開的星星。
   - 紙是左右各 3 片三角形。飛機和攤平的紙是同一張，open 從 0（飛機）變到 1（攤平），所以真的會「摺」。
   - 心願和首頁的便利貼存在同一張試算表，名字前面多一個「★」；阿光勾了「公開」，大家才看得到。
   - 自己寫的話也存在這台裝置，午夜還給本人。 */
window.wishes = ({ now, calm, say, cue, sfx, look, glow, view }) => {
  const $ = (id) => document.getElementById(id), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, u) => a + (b - a) * u, smooth = (u) => { u = clamp(u); return u * u * (3 - 2 * u); }, brake = (u, k) => 1 - (1 - u) ** k;
  const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const svg = $('paper'), tag = $('letter'), dlg = $('dlg-letter'), form = dlg.querySelector('form'), words = $('words'), card = $('dlg-wish');
  const SEEDS = ['放下一些堅持與迷惘，看見自己可能的光吧 ✨', '讓現在的自己，留下一點溫暖給未來的自己。❤️', '你有能力影響周圍的人，而選擇權，就在你的手上。', '把一點點快樂與愛分享給身邊的人。', '我覺得你很厲害耶！', '所以別怕。'].map((text) => ({ text, name: '阿光' })); // 都是阿光心得裡的句子

  // ===== 紙：每個角在飛機上的位置（前後、左右、上下），和攤平時在紙上的位置 =====
  const PLANE = { N: [1, 0, 0], K: [-.95, 0, -.36], F: [-1, .07, 0], R: [-1, .74, .12], C: [-.42, .12, .05] }, SHEET = { N: [0, -1], K: [0, 1], F: [.28, 1], R: [1, 1], C: [1, -1] }, WHEN = { N: [0, 1], K: [0, .6], F: [0, .6], R: [.1, .8], C: [.3, 1] };
  const PART = { body: ['N', 'F', 'K'], wing: ['N', 'R', 'F'], flap: ['N', 'C', 'R'] }, RULE = { body: ['N', 'K', 'N', 'F'], wing: ['N', 'F', 'N', 'R'], flap: ['N', 'R', 'C', 'R'] }, SUN = norm([-.4, -.55, .95]), UP = [0, -1, 0];
  const el = (k) => svg.appendChild(document.createElementNS('http://www.w3.org/2000/svg', k)), shade = el('ellipse'), bits = Array.from({ length: 6 }, () => [el('polygon'), el('path')]);
  let pose = null, paper = null; // pose 現在的樣子、paper 攤開時的位置和大小
  function draw(p) { // x、y 中心，s 機身一半的長度，f 往哪裡飛，tilt 從多上面看，roll 左右傾斜，open 攤開多少
    pose = p; const f = norm(p.f), a = norm(cross([0, -Math.cos(p.tilt), Math.sin(p.tilt)], f)), b = cross(f, a), c = Math.cos(p.roll || 0), d = Math.sin(p.roll || 0), r = a.map((v, i) => v * c + b[i] * d), u = b.map((v, i) => v * c - a[i] * d), o = p.open || 0, items = [];
    for (const side of [1, -1]) {
      const P = {}; for (const k in PLANE) {
        const [l, m, h] = PLANE[k], [t0, t1] = WHEN[k], e = smooth((o - t0) / (t1 - t0)), q = [0, 1, 2].map((i) => p.s * (l * f[i] + side * m * r[i] + h * u[i]));
        P[k] = e ? [mix(q[0], side * SHEET[k][0] * paper.w, e), mix(q[1], SHEET[k][1] * paper.h, e), mix(q[2], 0, e) + (k === 'C' ? Math.sin(e * Math.PI) * paper.w * .6 : 0)] : q;
      }
      const deep = (t) => PART[t].reduce((v, k) => v + P[k][2], 0); items.push([deep('body'), ['body'], P], [deep('wing'), u[2] > 0 || o > .3 ? ['wing', 'flap'] : ['flap', 'wing'], P]);
    }
    let n = 0; const at = ([x, y, z]) => { const m = 1100 / (1100 - z); return `${(p.x + x * m).toFixed(1)} ${(p.y + y * m).toFixed(1)}`; };
    for (const [, parts, P] of items.sort((x, y) => x[0] - y[0])) for (const k of parts) { // 遠的先畫
      const [A, B, C] = PART[k].map((v) => P[v]), e = norm(cross(B.map((v, i) => v - A[i]), C.map((v, i) => v - A[i]))), lit = clamp(.12 + .88 * Math.abs(e[0] * SUN[0] + e[1] * SUN[1] + e[2] * SUN[2]) / SUN[2]), [face, rule] = bits[n++], [i, j, g, h] = RULE[k].map((v) => P[v]), on = (v, w, t) => at(v.map((x, q) => mix(x, w[q], t)));
      face.setAttribute('points', [A, B, C].map(at).join(' ')); face.style.fill = `rgb(${[[132, 255], [137, 250], [205, 238]].map(([x, y]) => Math.round(mix(x, y, lit)))})`;
      rule.setAttribute('d', [.24, .38, .52, .66, .8, .93].map((t) => `M${on(i, j, t)}L${on(g, h, t)}`).join(''));
    }
  }
  function place() { // 紙飛機停在哪裡；手機過完年之後，左邊要讓給桌布
    const { W, me, wide, ridge, drop, crew } = view(), party = phase === 'after', x = crew ? (wide ? Math.max(W * .92, me.x + me.h * .5) : W * .155) : W * (wide ? .6 : party ? .475 : W < 360 ? .36 : .31), s = clamp(me.h * .23, 34, 66), a = Math.atan2(drop, W), y = ridge(x); home = { x, s, a, y: y - s * .26 };
    for (const [k, v] of [['cx', x], ['cy', y + s * .16], ['rx', s], ['ry', s * .16]]) shade.setAttribute(k, v); Object.assign(tag.style, { left: x + 'px', top: home.y + 'px', width: Math.max(80, s * 2.3) + 'px', height: Math.max(56, s * 1.3) + 'px' }); // 按鈕是透明的，蓋在飛機上
  }
  const show = (on) => { svg.style.display = on ? '' : 'none'; };

  // ===== 動畫：一次做一件事，做完才接下一件 =====
  let act = null, state = 'away', again = 0, home, seats = [], slots = [], phase = ''; const trail = [];
  const run = (ms, fn) => new Promise((ok) => { if (calm) { act = null; fn(1); ok(); } else act = { ms, fn, ok, t0: performance.now() }; });
  const bez = (P, u) => { const v = 1 - u, k = [v ** 3, 3 * v * v * u, 3 * v * u * u, u ** 3]; return [0, 1].map((i) => k.reduce((t, w, j) => t + w * P[j][i], 0)); };
  const course = (P, u) => { const a = bez(P, clamp(u - .01)), b = bez(P, clamp(u + .01)); return Math.atan2(b[1] - a[1], b[0] - a[0]); };
  const along = (P, u) => { const [x, y] = bez(P, u), h = course(P, u), t = course(P, clamp(u + .08)) - h; look(x, y); return { x, y, f: [Math.cos(h), Math.sin(h), 0], roll: clamp(Math.atan2(Math.sin(t), Math.cos(t)) * 1.6, -.8, .8) }; };
  const rest = () => ({ x: home.x, y: home.y, s: home.s, f: [.92, -.92 * Math.sin(home.a) - .1, .32], tilt: .72, roll: 0 }); // 機頭微微朝向畫面，看得到兩邊翅膀
  const park = () => { state = 'rest'; show(true); shade.style.opacity = 1; draw(rest()); tag.hidden = false; };
  async function arrive() { // 從左邊飛進來，停在阿光旁邊
    state = 'busy'; const { W, H } = view(), P = [[-90, H * .36], [home.x * .3, H * .1], [home.x * .6, home.y + 6], [home.x, home.y]], z = rest(); show(true); shade.style.opacity = 0; sfx('fly');
    await run(2700, (t) => { const u = brake(t, 1.7), q = along(P, u), k = smooth((u - .7) / .3); draw({ ...q, f: q.f.map((v, i) => mix(v, z.f[i], k)), s: home.s * mix(1.2, 1, u), tilt: mix(.85, z.tilt, u) }); shade.style.opacity = clamp((u - .85) / .15); });
    await run(520, (t) => draw({ ...rest(), y: home.y - Math.abs(Math.sin(t * Math.PI * 2)) * 7 * (1 - t), roll: Math.sin(t * 9) * .16 * (1 - t) })); park();
  }
  async function leave() { // 最後一分鐘：先飛走，把畫面留給倒數
    if (state === 'away') return; stash(); state = 'busy'; tag.hidden = true; if (pose && !calm && document.body.contains(svg) && !pose.open) { const { W, H } = view(), { x, y } = pose, P = [[x, y], [x + 70, y - 30], [x + 90, H * .3], [x - W * .12, -90]]; shade.style.opacity = 0; show(true); sfx('fly'); await run(1500, (t) => draw({ ...along(P, t ** 1.4), s: home.s, tilt: .5 })); } show(false); state = 'away';
  }
  function measure() { const r = form.getBoundingClientRect(); paper = { w: r.width / 2, h: r.height / 2, x: r.left + r.width / 2, y: r.top + r.height / 2 }; return { x: paper.x, y: paper.y, f: UP, tilt: .5, s: Math.min(paper.h * .62, 150) }; }
  async function unfold() { // 點紙飛機：飛到中間，攤開成一張信紙
    if (state !== 'rest') return; state = 'busy'; tag.hidden = true; shade.style.opacity = 0; form.inert = true; dlg.className = ''; const a = pose;
    $('dl-t').textContent = phase === 'after' ? '寫下你的 2027 心願' : '寫一句話給 2027 的自己';
    dlg.showModal(); dlg.append(svg); const b = measure(); sfx('paper');
    await run(1150, (t) => { const u = smooth(t / .55), v = 1 - u; draw({ x: mix(a.x, b.x, u), y: mix(a.y, b.y, u) - Math.sin(u * Math.PI) * 60, f: a.f.map((q, i) => q * v + UP[i] * u), tilt: mix(a.tilt, .5, u), roll: 0, s: mix(a.s, b.s, u), open: clamp((t - .4) / .6) }); });
    if (!dlg.open) return; dlg.className = 'ready'; form.inert = false; state = 'open'; if (matchMedia('(pointer: fine)').matches) words.focus(); setTimeout(() => { if (state === 'open') show(false); }, 200);
  }
  const refold = async (ms) => { state = 'busy'; form.inert = true; const b = measure(); draw({ ...b, open: 1 }); show(true); dlg.className = 'bye'; sfx('paper'); await run(ms, (t) => draw({ ...b, open: 1 - smooth(t) })); document.body.append(svg); if (dlg.open) dlg.close(); return b; };
  async function cancel() { // 先不要：摺回去，飛回屋頂；寫到一半的字會留著
    if (state !== 'open') return; const b = await refold(480), a = rest(); await run(700, (t) => { const u = smooth(t), v = 1 - u; draw({ x: mix(b.x, a.x, u), y: mix(b.y, a.y, u) - Math.sin(u * Math.PI) * 50, f: UP.map((q, i) => q * v + a.f[i] * u), tilt: mix(.5, a.tilt, u), roll: 0, s: mix(b.s, a.s, u) }); }); park();
  }
  async function send() { // 摺起來，投向星空，變成一顆星星
    const w = { text: words.value.trim().replace(/\s+/g, ' '), name: $('by').value.trim(), pub: $('pub').checked, at: now() }; if (!w.text) { words.focus(); words.classList.remove('shake'); void words.offsetWidth; words.classList.add('shake'); return; }
    if (state !== 'open') return; mine.push(w); mine = mine.slice(-20); save(); justSent.add(w); words.value = ''; if (w.pub) flush();
    let i = 0, best = 1e9; const { W, H } = view(); seats.forEach(([x, y], k) => { const d = Math.hypot(x - W / 2, y - H * .62) + (slots[k] && slots[k].at ? 1e4 : 0); if (d < best) { best = d; i = k; } }); // 放在中間最顯眼的位置，原本那顆搬去空位
    const moved = slots[i], free = seats.findIndex((_, k) => !slots[k]); slots[i] = null; if (moved && free >= 0) slots[free] = moved; paint(free);
    const b = await refold(640), [sx, sy] = seats[i] || [b.x, -40], side = sx < b.x ? 1 : -1, P = [[b.x, b.y + 30], [b.x + side * Math.min(W * .3, 280), b.y - H * .1], [sx + side * Math.min(W * .26, 230), sy + H * .16], [sx, sy]];
    await run(240, (t) => draw({ ...b, y: b.y + 30 * smooth(t), s: b.s * mix(1, .92, t) })); sfx('fly'); say('準備，飛～', 2400); // 先往後拉一下，再射出去
    await run(1900, (t) => { const u = brake(t, 1.55), q = along(P, u), k = clamp(t * 6), l = [q.f[0], q.f[1], -.7 * u]; trail.push([q.x, q.y, performance.now()]); draw({ ...q, f: l.map((v, j) => mix(UP[j], v, k)), tilt: .5, s: Math.max(3, b.s * .92 * (1 - smooth(u ** .55) * .97)) }); });
    show(false); slots[i] = w; paint(i); sfx('star'); state = 'away'; again = performance.now() + 9000; place();
    cue(['point', 2600], ['wish', 3600]); say(phase === 'after' ? '飛上去了！2027 一起發光發熱啦～' : w.pub ? '飛上去了！午夜俺會把這句話還給你。' : '飛上去了！只有你看得到，午夜還給你。', 7000);
  }
  function stash() { // 寫到一半就進入最後一分鐘：先存在這台裝置，午夜一樣會還
    if (!dlg.open) return; const text = words.value.trim(); if (text && state === 'open') { mine.push({ text, name: $('by').value.trim(), pub: false, at: now() }); save(); words.value = ''; } act = null; document.body.append(svg); show(false); pose = null; dlg.close();
  }
  form.addEventListener('submit', (e) => { e.preventDefault(); send(); }); $('not-now').addEventListener('click', cancel);
  let typing = false; dlg.addEventListener('pointerdown', () => { typing = words.value.trim() && /words|by/.test(document.activeElement.id); });
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); cancel(); }); dlg.addEventListener('click', (e) => { if (e.target === dlg && !typing) cancel(); }); // 正在打字時點旁邊，只收起鍵盤
  dlg.addEventListener('close', () => { if (state === 'open') { document.body.append(svg); park(); } }); // 連按兩次 Esc 時，瀏覽器會直接關掉
  const wiggle = () => { if (state === 'rest' && !act && !calm) run(1000, (t) => { if (state === 'rest') draw({ ...rest(), y: home.y - Math.sin(t * Math.PI) * 7, roll: Math.sin(t * Math.PI * 4) * .24 * (1 - t) }); }); };
  tag.addEventListener('click', unfold); tag.addEventListener('pointerenter', wiggle);

  // ===== 大家的心願 =====
  const KEY = 'ericson-letter-2027', SEEN = 'ny-wishes', API = 'https://script.google.com/macros/s/AKfycbzOkW12ryqnpHG2gI_V-5-YPxMP-dmNlcFGCksM22jAZ3ZH4ZpR8rDI5K5BeckQTbsa/exec', read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* 存不了就算了 */ } };
  if (/[?&]clear\b/.test(location.search)) { for (const k of [KEY, SEEN]) try { localStorage.removeItem(k); } catch (e) { /* 沒存過 */ } history.replaceState(null, '', location.pathname + location.search.replace(/([?&])clear\b[^&]*&?/, '$1').replace(/[?&]$/, '')); } // 阿光測試用：網址加 ?clear，清掉這台裝置寫過的
  let mine = read(KEY) || []; if (!Array.isArray(mine)) mine = mine.text ? [mine] : []; // 以前只能存一句
  let others = read(SEEN) || [], busy = false; const justSent = new Set(), save = () => keep(KEY, mine), same = (a, b) => a.text === b.text && (a.name || '') === (b.name || '');
  async function flush() { // 送給阿光看；沒送成功的，過一下再試
    if (busy) return; busy = true;
    for (const w of mine) if (w.pub && !w.sent) try { const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ name: '★' + w.name, text: w.text.replace(/^(?=[=+\-\d.'(])/, '\u200b'), color: '#FFF3A8' }) }); /* 開頭是 = 或數字時墊一個看不見的字，試算表才不會當成公式或日期 */ if (!(await r.json()).ok) throw 0; w.sent = true; save(); } catch (e) { setTimeout(flush, 7e4 + Math.random() * 3e4); break; }
    busy = false;
  }
  async function load() { try { const d = await (await fetch(API)).json(); others = (d.notes || []).filter((n) => /^★/.test(n.name)).map((n) => ({ text: n.text.replace(/^\u200b/, ''), name: n.name.slice(1) })); keep(SEEN, others); } catch (e) { /* 讀不到就先用上次的 */ } }
  const lit = (m) => !m.pub || justSent.has(m) || others.some((o) => same(o, m)); // 自己寫的：只給自己看的、這次剛飛上去的，或阿光勾了「公開」的，才會亮
  const LAST = 'ny-shown', luck = new Map(), before = new Set(read(LAST) || []), draw1 = (w) => { if (!luck.has(w.text)) luck.set(w.text, Math.random() + before.has(w.text)); return luck.get(w.text); }; // 每次打開抽一次籤；上次看過的排後面，大家的心願才會輪到
  const everyone = () => { const own = mine.filter(lit).slice(view().tight ? -2 : -3).reverse(), rest = others.map((o) => mine.find((m) => same(m, o)) || o).filter((o) => !own.includes(o)).sort((a, b) => draw1(a) - draw1(b)); return [...own, ...rest, ...SEEDS]; }; // 自己的、隨機抽到的、阿光的
  const HUES = ['255,226,150', '188,224,255', '222,208,255']; // 只用三種淡淡的顏色，星星多的時候才不會花
  const dice = 1 + Math.floor(Math.random() * 500), DEPTH = [1, .72, .86, .64, .92, .7]; // 每次打開位置也不一樣；有近有遠，大的亮、小的淡
  function seat() { // 幫星星找位置：避開數字、字和阿光，彼此也隔開一點。手機最多 6 顆、電腦 12 顆
    const { W, H, tight, no, digits, low } = view(), max = tight ? 6 : 12, m = tight ? 12 : 30, edge = tight ? 24 : 34, half = (i, b) => { let f = 1, r = 0; for (; i; i = Math.floor(i / b)) r += (f /= b) * (i % b); return r; };
    const find = (no, gap) => { const out = []; for (let i = dice; i < dice + 1200 && out.length < max; i++) { const x = edge + half(i, 2) * (W - edge * 2), y = edge + half(i, 3) * (low - edge); if (!no.some(([l, t, r, b]) => x > l - m && x < r + m && y > t - m && y < b + m) && !out.some(([a, b]) => Math.hypot(a - x, b - y) < gap)) out.push([x, y]); } return out; };
    const whole = digits.length ? [[0, Math.min(...digits.map((r) => r[1])), W, Math.max(...digits.map((r) => r[3]))]] : []; seats = [];
    for (const [zone, gap] of [[[...no, ...whole], tight ? 74 : 130], [[...no, ...whole], tight ? 56 : 92], [[...no, ...digits], 50]]) { const got = find(zone, gap); if (got.length > seats.length) seats = got; if (seats.length >= max * .7) break; } // 手機先不放數字中間；真的太擠才放
  }
  function fill(all) { const list = everyone(); slots = all ? [] : slots.map((s) => s && (s.at ? lit(s) : list.some((w) => same(s, w))) ? s : null); /* 阿光取消「公開」的就拿掉 */ const rest = list.filter((w) => !slots.some((s) => s && same(s, w))); for (let i = 0; i < seats.length; i++) if (!slots[i] && rest.length) slots[i] = rest.shift(); slots.length = Math.min(slots.length, seats.length); if (others.length) keep(LAST, slots.filter((w) => w && !w.at).map((w) => w.text)); paint(); }
  function paint(pop) {
    const sky = $('sky'); for (let i = 0; i < seats.length; i++) { const w = slots[i];
      let b = sky.children[i]; if (!b) { b = document.createElement('button'); b.type = 'button'; b.innerHTML = '<svg viewBox="0 0 24 24"><path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.2 6L12 16.7l-5.5 2.9 1.2-6L3.2 9.4l6.1-.8z"/></svg>'; b.addEventListener('click', () => read1(slots[i], b)); b.style.cssText = `--w:${(i * .13).toFixed(2)}s;--d:${(2.6 + i * .37 % 2).toFixed(2)}s;--r:${i * 37 % 40 - 20}deg;--z:${((innerWidth > 700 ? 29 : 25) * DEPTH[i % 6]).toFixed(1)}px;--a:${(.35 + .65 * DEPTH[i % 6]).toFixed(2)}`; sky.append(b); }
      b.hidden = !w || !seats[i]; if (b.hidden) continue; b.style.left = seats[i][0] + 'px'; b.style.top = seats[i][1] + 'px'; b.style.setProperty('--c', w.at ? '255,158,196' : HUES[(w.text.length + i) % 3]); b.setAttribute('aria-label', `打開${w.at ? '你' : w.name || '一位朋友'}的心願`); b.classList.toggle('new', i === pop); b.classList.toggle('seen', !!w.seen);
    } while (sky.children.length > seats.length) sky.lastChild.remove();
  }
  function read1(w, from) { // 從那顆星星的位置彈出來
    w.seen = true; const { W, H } = view(), r = (from || card).getBoundingClientRect(); $('wish-text').textContent = w.text; $('wish-by').textContent = '— ' + (w.name || (w.at ? '你' : '路過的朋友'));
    card.style.setProperty('--fx', from ? r.left + r.width / 2 - W / 2 + 'px' : '0px'); card.style.setProperty('--fy', from ? r.top + r.height / 2 - H / 2 + 'px' : '40px'); if (!card.open) card.showModal(); const f = card.querySelector('form'); f.style.animation = 'none'; void f.offsetWidth; f.style.animation = ''; sfx('star'); paint();
  }
  let ready = false; const news = load(), begin = () => { if (!ready) { ready = true; if (phase !== 'show') { seat(); fill(true); } } }; news.then(() => { if (!ready) begin(); else if (phase !== 'show') fill(); }); setTimeout(begin, 2600); // 等一下試算表，再一顆一顆亮起來
  setTimeout(flush, 4000); setInterval(() => { if (phase !== 'show' && document.visibilityState === 'visible') load().then(() => { if (phase !== 'show') fill(); }); }, 3e5 + Math.random() * 6e4);

  return {
    letters: () => mine,
    layout() { place(); if (state === 'rest') draw(rest()); if (ready && phase !== 'show') { seat(); fill(); } },
    tick(T, now) {
      const was = phase; phase = now; if (was !== now) { if (now === 'last' || now === 'show') { leave(); if (card.open) card.close(); } if (now === 'after' || was === 'after' || now === 'last' && !was) { place(); if (ready) { seat(); fill(true); } } }
      const here = now === 'wait' && T < -64 || now === 'after'; if (here && state === 'away' && performance.now() > Math.max(again, 1500)) arrive();
      if (Math.floor(T) % 6 === 0) wiggle(); // 偶爾動一下，提醒大家可以點
    },
    frame(t, g) {
      if (act) { const a = act, u = clamp((t - a.t0) / a.ms); a.fn(u); if (u >= 1 && act === a) { act = null; a.ok(); } }
      while (trail.length && t - trail[0][2] > 1700) trail.shift(); trail.forEach(([x, y, t0], i) => { const u = (t - t0) / 1700, z = (15 - 9 * u) * (i % 3 ? .6 : 1); if (u < 0) return; g.globalAlpha = (1 - u) ** 1.6 * .85; g.drawImage(glow('255,232,170'), x - z + Math.sin(i * 7) * 9 * u, y - z + 26 * u * u, z * 2, z * 2); }); // 飛過的地方留下一道光
    },
  };
};
