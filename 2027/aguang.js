/* 會動的阿光：把一張圖切成身體和手腳，各自鋪在細網格上，每一格畫面都重新算呼吸、轉頭、晃腳，所以很順，也不用準備很多張圖。
   換圖時在 RIG 填那張圖的關節位置（單位是圖上的像素），動作的個性在 MOOD。瀏覽器不支援就回傳 null，頁面會用原本的圖片。 */
window.aguang = (cv) => {
  const RIG = {
    sit: { src: '../assets/2027/wait.webp', w: 304, h: 558,
      at: [150, 365], neck: [152, 208], skull: [176, 105, 130, 108], look: [128, 145, 100, 85], // 碰到屋頂的點、脖子、頭的範圍、臉的範圍
      limbs: [ // 手腳：剪下來的範圍、關節、末端、從哪裡開始彎、會做什麼（kick 晃腳、flap 張手、flutter 圍巾飄）、方向
        { cut: [-5, 388, 101, 388, 100, 480, 90, 505, 86, 530, 86, 560, -5, 560], from: [67, 365], to: [54, 505], bend: .17, how: 'kick', dir: 1 },
        { cut: [101, 405, 100, 480, 90, 505, 86, 530, 86, 560, 200, 560, 200, 405], from: [140, 380], to: [130, 540], bend: .17, how: 'kick', dir: 1 },
        { cut: [96, 232, 86, 285, 72, 316, 68, 342, 57, 352, 56, 362, 46, 375, 38, 380, -5, 380, -5, 229, 92, 229], from: [98, 238], to: [30, 360], bend: 0, how: 'flap', dir: 1 },
        { cut: [205, 277, 209, 305, 219, 340, 224, 352, 231, 360, 232, 372, 244, 388, 309, 388, 309, 271, 243, 271], from: [222, 245], to: [262, 365], bend: .2, how: 'flap', dir: -1 },
        { cut: [196, 229, 214, 222, 229, 224, 242, 242, 254, 264, 253, 272, 208, 276, 202, 258], from: [212, 228], to: [230, 270], bend: 0, how: 'flutter', dir: 1, under: ['#24256F', [196, 229, 229, 224, 240, 246, 245, 272, 208, 276]] }],
      patch: [66, 104, 132, 88], skin: '#FFD7C0', ink: '#1D0674', // 臉上會重畫的範圍
      eyes: [[110, 110, 102, 135, 8.5, 112, 118], [168, 120, 160, 145, 8.8, 118.6, 126]], // 上端、下端、半寬、鏡框下緣（左、右）
      mouth: [114, 160, 142, 162], blush: [[92, 160], [176, 172]] },
  };
  // 呼吸、晃腳幅度和速度、左右搖幅度和速度、抬頭多少；eyes: joy 笑瞇瞇 / shut 閉著；mouth 嘴巴張多開；hop 一直跳
  const MOOD = {
    wait: { breath: .014, kick: .1, kps: .42, sway: .035, sps: .12, up: .1 },
    tense: { breath: .02, kick: .15, kps: .95, sway: .02, sps: .35, up: .5 },
    watch: { breath: .014, kick: .11, kps: .5, sway: .02, sps: .14, up: 1 },
    wish: { breath: .016, kick: .03, kps: .3, sway: .025, sps: .1, up: -.6, eyes: 'shut' },
    cheer: { breath: .01, kick: .22, kps: 1.5, sway: .06, sps: .8, up: .9, eyes: 'joy', mouth: 1, hop: 1 },
    wave: { breath: .014, kick: .12, kps: .6, sway: .1, sps: .45, up: .15, eyes: 'joy' },
  };
  const opt = { antialias: false }, gl = cv.getContext('webgl2', opt) || cv.getContext('webgl', opt); if (!gl) return null;
  const TAU = Math.PI * 2, { sin, cos, min, max, random: rnd } = Math, clamp = (v, a, b) => max(a, min(b, v)), soft = (a, b, v) => { const u = clamp((v - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };

  // ===== 畫圖：一個網格、一張貼圖；l 是煙火照在身上的光 =====
  const pr = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, 'attribute vec2 p,u;varying vec2 t;varying float d;void main(){t=u;d=1.15-(p.y+460.)/900.;gl_Position=vec4(p.x/210.,1.-(p.y+460.)/337.5,0.,1.);}'], [gl.FRAGMENT_SHADER, 'precision mediump float;varying vec2 t;varying float d;uniform sampler2D s;uniform vec3 l;void main(){vec4 c=texture2D(s,t);gl_FragColor=vec4(c.rgb+l*(.12*c.a+c.rgb*.38)*d,c.a);}']]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(pr, s); }
  gl.bindAttribLocation(pr, 0, 'p'); gl.bindAttribLocation(pr, 1, 'u'); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const uL = gl.getUniformLocation(pr, 'l'), pos = gl.createBuffer(), fine = !!gl.generateMipmap && !!window.WebGL2RenderingContext && gl instanceof WebGL2RenderingContext;
  const face = document.createElement('canvas'), q = face.getContext('2d');

  const buffer = (type, data) => { const b = gl.createBuffer(); gl.bindBuffer(type, b); gl.bufferData(type, data, gl.STATIC_DRAW); return b; };
  function sheet(r, pic, x0, y0, limb) { // 一層＝一張小圖＋一片網格；每個格點先算好：頭、臉、頭髮、手腳動的時候它要跟多少
    const w = pic.width, h = pic.height, nx = Math.ceil(w / 11), ny = Math.ceil(h / 11), n = (nx + 1) * (ny + 1), uv = new Float32Array(n * 2), ix = [], arr = () => new Float32Array(n), o = { limb, n, x: arr(), y: arr(), head: arr(), face: arr(), hair: arr(), bend: arr(), tip: arr(), out: new Float32Array(n * 2) };
    for (let j = 0, i = 0; j <= ny; j++) for (let k = 0; k <= nx; k++, i++) {
      const x = x0 + w * k / nx, y = y0 + h * j / ny, far = ([a, b, c, d]) => Math.hypot((x - a) / c, (y - b) / d); o.x[i] = x; o.y[i] = y; uv[i * 2] = k / nx; uv[i * 2 + 1] = j / ny;
      if (limb) { const [ax, ay] = limb.from, dx = limb.to[0] - ax, dy = limb.to[1] - ay, u = ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy); o.bend[i] = soft(limb.bend, limb.bend + .34, u); o.tip[i] = soft(.7, .95, u); }
      else { const f = far(r.look), a = soft(-16, 14, r.neck[1] - y) * (1 - soft(1.1, 1.5, far(r.skull))); o.head[i] = a; o.face[i] = a * (1 - soft(.4, 1.15, f)); o.hair[i] = a * soft(1, 1.9, f); }
      if (j < ny && k < nx) ix.push(i, i + 1, i + nx + 1, i + nx + 1, i + 1, i + nx + 2);
    }
    o.count = ix.length; o.uv = buffer(gl.ARRAY_BUFFER, uv); o.ix = buffer(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix)); o.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, o.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pic);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, fine ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    if (fine) gl.generateMipmap(gl.TEXTURE_2D); return o;
  }
  function build(r) { // 手腳剪下來各成一層，蓋在身體上面；剪的時候多留一點邊，接縫才看不出來
    const page = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }, [body, d] = page(r.w, r.h); d.drawImage(r.img, 0, 0, r.w, r.h); d.globalCompositeOperation = 'destination-out'; r.layers = [];
    for (const limb of r.limbs) {
      const c = limb.cut, xs = c.filter((_, i) => i % 2 === 0), ys = c.filter((_, i) => i % 2), x0 = Math.floor(max(0, min(...xs) - 2)), y0 = Math.floor(max(0, min(...ys) - 2)), [pic, k] = page(Math.ceil(min(r.w, max(...xs) + 2) - x0), Math.ceil(min(r.h, max(...ys) + 2) - y0)), path = new Path2D();
      for (let i = 0; i < c.length; i += 2) path.lineTo(c[i], c[i + 1]); path.closePath(); d.fill(path);
      if (limb.under) { const [col, u] = limb.under, p = new Path2D(); for (let i = 0; i < u.length; i += 2) p.lineTo(u[i], u[i + 1]); d.globalCompositeOperation = 'destination-over'; d.fillStyle = col; d.fill(p); d.globalCompositeOperation = 'destination-out'; } // 圍巾飄開的時候，底下補外套的顏色
      k.translate(-x0, -y0); k.fill(path); k.lineWidth = 2.4; k.stroke(path); k.globalCompositeOperation = 'source-in'; k.drawImage(r.img, 0, 0, r.w, r.h); r.layers.push(sheet(r, pic, x0, y0, limb));
    }
    r.layers.unshift(sheet(r, body, 0, 0, null));
  }
  function use(r) { rig = r; seen = ''; if (r.patch) { face.width = r.patch[2]; face.height = r.patch[3]; } }

  function paint(lid, joy, open, glint) { // 在臉上畫眼皮、笑瞇瞇的眼睛、張開的嘴巴、眼睛裡的煙火
    const [px, py, pw, ph] = rig.patch, line = (w, c) => { q.lineWidth = w; q.strokeStyle = c; q.stroke(); }; q.setTransform(1, 0, 0, 1, -px, -py); q.clearRect(px, py, pw, ph); q.drawImage(rig.img, 0, 0); q.lineCap = q.lineJoin = 'round';
    for (const [x1, y1, x2, y2, r, t1, t2] of rig.eyes) {
      const x = x1 + (x2 - x1) * .75, y = y1 + (y2 - y1) * .75;
      if (lid > 0 || joy) {
        const low = joy || lid >= 1 ? y2 + 24 : t1 + (y2 + r - t1) * lid; q.save(); q.beginPath(); q.moveTo(x - 20, t1); q.lineTo(x + 20, t2); q.lineTo(x + 20, low); q.lineTo(x - 20, low); q.clip(); q.beginPath(); q.moveTo(x1, y1); q.lineTo(x2, y2); line(r * 2 + 4, rig.skin); q.restore();
        if (joy || lid >= 1) { q.beginPath(); q.moveTo(x - r - 1.5, y + (joy ? 4 : 0)); q.quadraticCurveTo(x, y + (joy ? -15 : 8), x + r + 1.5, y + (joy ? 5 : 1)); line(4.4, rig.ink); }
      } else if (glint) for (const [u, z] of [[.36, 3], [.9, 1.7]]) { q.fillStyle = z > 2 ? '#fff' : `rgb(${glint})`; q.beginPath(); q.arc(x1 + (x2 - x1) * u + (z > 2 ? 2 : -1), y1 + (y2 - y1) * u, z, 0, TAU); q.fill(); }
    }
    if (joy) { q.fillStyle = 'rgba(255,105,120,.3)'; for (const [x, y] of rig.blush) { q.beginPath(); q.ellipse(x, y, 11, 6.5, .1, 0, TAU); q.fill(); } }
    if (open > .05) {
      const [x1, y1, x2, y2] = rig.mouth, x = (x1 + x2) / 2, y = (y1 + y2) / 2, d = 22 * open, m = new Path2D(); q.fillStyle = rig.skin; q.beginPath(); q.ellipse(x, y + 3, 22, 11, .06, 0, TAU); q.fill();
      m.moveTo(x1 + 1, y1); m.quadraticCurveTo(x, y + 3, x2 - 1, y2); m.bezierCurveTo(x2 - 2, y2 + d * 1.35, x1 + 2, y1 + d * 1.35, x1 + 1, y1); m.closePath(); q.fillStyle = '#8A2142'; q.fill(m);
      q.save(); q.clip(m); q.fillStyle = '#FF8C93'; q.beginPath(); q.ellipse(x, y + d + 2, 11, 7, 0, 0, TAU); q.fill(); q.restore(); q.lineWidth = 3.8; q.strokeStyle = '#290C4C'; q.stroke(m);
    }
    gl.bindTexture(gl.TEXTURE_2D, rig.layers[0].tex); gl.texSubImage2D(gl.TEXTURE_2D, 0, px, py, gl.RGBA, gl.UNSIGNED_BYTE, face); if (fine) gl.generateMipmap(gl.TEXTURE_2D);
  }

  // ===== 動作：彈簧讓每個動作都有緩衝，頭髮和腳尖慢半拍 =====
  const spring = (k, c, x = 0) => ({ x, v: 0, to: x, go(dt) { this.v += ((this.to - this.x) * k - this.v * c) * dt; this.x += this.v * dt; } });
  const tilt = spring(36, 8.5), lag = spring(70, 5), lookX = spring(36, 10), lookY = spring(36, 10), body = spring(260, 13, 1), P = { ...MOOD.wait, hop: 0 };
  let rig = null, coming = null, swapIn = 0, seen = '', mood = 'wait', time = 0, kick = 0, sway = 0, y = 0, vy = 0, rest = 0, blinkAt = 1.6, glanceAt = 2, gx = -.2, gy = 0, talkTo = 0, joyTo = 0, open = 0;
  const jump = (v) => { if (y === 0) { vy = v; body.v += 1.2; } };

  function frame(dt, at = null, light = [0, 0, 0]) { // at：[左右 -1～1, 再抬高多少]，看煙火或滑鼠；沒有的話就自己東看西看
    if (!rig) return; const m = MOOD[mood], e = 1 - Math.exp(-dt * 3.5); for (const k in P) P[k] += ((m[k] || 0) - P[k]) * e;
    if (coming && (swapIn -= dt) <= 0) { use(coming); coming = null; body.v = 4; }
    time += dt; kick += dt * TAU * P.kps; sway += dt * TAU * P.sps;
    if (at) { [gx, gy] = at; } else if (time > glanceAt) { glanceAt = time + 2.2 + rnd() * 4; gx = rnd() * 2 - 1; gy = rnd() < .5 ? .3 + rnd() * .5 : 0; }
    const up = (m.up || 0) + gy; tilt.to = up * (.1 - .05 * gx) + sin(sway) * P.sway; lookX.to = gx * 5; lookY.to = -9 * up;
    for (let left = dt; left > 0; left -= 1 / 120) { // 切小步算，掉幀也不會抖
      const d = min(left, 1 / 120); lag.to = tilt.x; for (const s of [tilt, lag, lookX, lookY, body]) s.go(d);
      if (vy || y) { vy -= 900 * d; y += vy * d; if (y <= 0) { body.v += vy * .011; y = vy = rest = 0; } } else if ((rest += d) > .06 && P.hop > .6) jump(235 + rnd() * 45);
    }
    if (time > blinkAt + .24) blinkAt = time + 1.8 + rnd() * 4; const b = time - blinkAt, joy = m.eyes === 'joy' || time < joyTo, lid = m.eyes === 'shut' ? 1 : b < 0 ? 0 : b < .07 ? b / .07 : b < .12 ? 1 : max(0, 1 - (b - .12) / .12);
    const lit = max(...light); open += ((m.mouth || (time < talkTo ? .2 + .4 * Math.abs(sin(time * 10)) : m === MOOD.watch && lit > .22 ? .55 : 0)) - open) * (1 - Math.exp(-dt * 14));
    const glint = lit > .05 ? light.map((v) => Math.round(clamp(v / lit, .3, 1) * 5) * 51).join() : mood === 'watch' ? '255,230,170' : '';
    if (rig.patch) { const key = [Math.round(lid * 6), joy, Math.round(open * 10), glint].join('|'); if (key !== seen) { seen = key; paint(Math.round(lid * 6) / 6, joy, open, glint); } }

    const [ax, ay] = rig.at, [nx, ny] = rig.neck, br = sin(time * 1.75) * P.breath, lean = sin(sway * .8 + 1) * P.sway * .3, sy = body.x * (1 + vy * .00016), sx = 1 + (1 - sy) * .7;
    gl.viewport(0, 0, cv.width, cv.height); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform3f(uL, ...light);
    rig.layers.forEach((o, id) => {
      const L = o.limb, wind = sin(time * 1.4), wave = cos(time * 1.4); let a1 = 0, a2 = 0, fx = 0, fy = 0, tx = 0, ty = 0; // 關節轉多少、腳踝再多轉多少
      if (L) { [fx, fy] = L.from; tx = fx + (L.to[0] - fx) * .78; ty = fy + (L.to[1] - fy) * .78; if (L.how === 'kick') { a1 = sin(kick + id * 2.3) * P.kick * L.dir; a2 = sin(kick + id * 2.3 - 1.2) * P.kick * 1.1 * L.dir; } else if (L.how === 'flutter') { a1 = sin(time * 2.1) * .07 + sin(time * 3.7) * .03 - y * .012 + (tilt.x - lag.x) * 1.2; a2 = sin(time * 2.1 - 1) * .08; } else a1 = L.dir * (y * .0075 - (body.x - 1) * .5); }
      for (let i = 0; i < o.n; i++) {
        let x = o.x[i], v = o.y[i]; const y0 = v, h = o.head[i];
        if (L) for (const [w, a0, px, py] of [[o.tip[i], a2, tx, ty], [o.bend[i], a1, fx, fy]]) if (w && a0) { const c = cos(a0 * w), s = sin(a0 * w), dx = x - px, dy = v - py; x = px + dx * c - dy * s; v = py + dx * s + dy * c; }
        if (h) { x += lookX.x * o.face[i] + (wind * cos(y0 * .035) + wave * sin(y0 * .035)) * 1.8 * o.hair[i]; v += lookY.x * o.face[i]; const a = tilt.x * h + (lag.x - tilt.x) * 1.5 * o.hair[i], c = cos(a), s = sin(a), dx = x - nx, dy = v - ny; x = nx + dx * c - dy * s; v = ny + dx * s + dy * c; }
        const high = max(0, ay - y0); if (high) { const g = min(1, high / 110), a = lean * g, dx = (x - ax) * (1 + br * .5 * g), dy = v - ay - high * br; x = ax + dx - dy * a; v = ay + dy + dx * a; }
        o.out[i * 2] = (x - ax) * sx; o.out[i * 2 + 1] = (v - ay) * sy - y;
      }
      gl.bindTexture(gl.TEXTURE_2D, o.tex); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, o.ix); gl.bindBuffer(gl.ARRAY_BUFFER, o.uv); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, pos); gl.bufferData(gl.ARRAY_BUFFER, o.out, gl.DYNAMIC_DRAW); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.drawElements(gl.TRIANGLES, o.count, gl.UNSIGNED_SHORT, 0);
    });
  }

  const me = { frame, ready: null,
    mood(k) { if (k === mood) return; mood = k; const r = RIG[MOOD[k].rig || 'sit']; if (rig && r !== rig && r.layers) { coming = r; swapIn = .09; body.v = -5; } else if (k !== 'wish') jump(k === 'cheer' ? 300 : 130); },
    talk(ms) { talkTo = time + ms / 1000; }, poke() { jump(230); joyTo = time + 1.4; } };
  for (const r of Object.values(RIG)) { r.img = new Image(); r.img.onload = () => { build(r); if (rig) use(rig); else if (r === RIG[MOOD[mood].rig || 'sit']) { use(r); if (me.ready) me.ready(); } }; r.img.src = r.src; }
  return me;
};
