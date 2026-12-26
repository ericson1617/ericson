/* 會動的阿光：6 張動作圖各切成身體和手腳，鋪在細網格上，每一格畫面都重新算呼吸、轉頭、晃腳、揮手，所以很順，也不用準備很多張圖。
   換動作時先蹲一下再彈起來換圖。換圖時在 RIG 填那張圖的關節位置（單位是剪圖的像素），動作的個性在 MOOD，手腳怎麼動在 TURN。瀏覽器不支援就回傳 null，頁面會用原本的圖片。 */
window.aguang = (cv) => {
  const RIG = { // at 碰到屋頂的點、neck 脖子、skull 頭的範圍、look 臉的範圍、patch 臉上會重畫的範圍
    // eyes：上端、下端、半寬、鏡框下緣（左、右）；limbs：cut 剪下來的範圍、from 關節、to 末端、bend 從哪裡開始彎、how 怎麼動、back 畫在身體後面，這塊補外套的顏色、under 底下補的顏色
    sit: { w: 268, h: 486, at: [139, 316], neck: [141, 184], skull: [161, 97, 110, 91], look: [120, 131, 84, 72], patch: [68, 90, 114, 76], skin: '#FED2B8',
      eyes: [[96, 104, 90, 117, 7.4, 100, 104], [147, 113, 140, 127.5, 7.6, 111, 113]], mouth: [101, 140, 125, 142], blush: [[82, 138], [154, 146]],
      limbs: [
        { how: 'kick', cut: [-5, 344, 93, 344, 92, 428, 80, 440, 74, 452, 74, 486, -5, 486], from: [62, 322], to: [48, 440], bend: .17 },
        { how: 'kick', cut: [93, 358, 92, 428, 80, 440, 74, 452, 74, 490, 200, 490, 200, 358], from: [128, 336], to: [116, 472], bend: .17 },
        { how: 'flap', dir: 1, cut: [-5, 240, 72, 240, 66, 262, 68, 284, 62, 299, 60, 306, 52, 312, 45, 320, 44, 329, -5, 329], from: [92, 205], to: [30, 310], bend: .3 },
        { how: 'flap', dir: -1, cut: [176, 241, 181, 268, 185, 297, 188, 314, 196, 313, 196, 322, 202, 333, 262, 333, 262, 238, 205, 238], from: [186, 205], to: [222, 315], bend: .3 },
        { how: 'flutter', cut: [176, 201, 186, 193, 203, 197, 226, 224, 224, 234, 201, 245, 196, 238, 187, 217], from: [186, 198], to: [208, 235], bend: 0, under: [177, 200, 196, 197, 203, 215, 206, 240, 200, 241, 196, 236, 187, 216] }] },
    tense: { w: 242, h: 474, at: [129, 306], neck: [125, 195], skull: [122, 103, 112, 92], look: [95, 145, 84, 72], patch: [38, 110, 110, 72], skin: '#FED2B8',
      eyes: [[65, 122, 62, 136, 7.6, 120, 122.5], [120, 125, 115, 140, 7.9, 122, 123]], mouth: [78, 157, 103, 158], blush: [[54, 157], [128, 161]], fists: [[70, 217, 34], [120, 220, 34]],
      limbs: [
        { how: 'kick', cut: [-5, 332, 83, 332, 81, 342, 81, 400, 80, 414, 71, 428, 55, 442, 55, 474, -5, 474], from: [52, 312], to: [40, 430], bend: .17 },
        { how: 'kick', cut: [82, 346, 81, 400, 80, 414, 71, 428, 55, 442, 55, 480, 200, 480, 200, 346], from: [118, 326], to: [104, 455], bend: .16 },
        { how: 'flutter', cut: [161, 197, 171, 189, 191, 191, 213, 217, 211, 224, 191, 237, 183, 225, 174, 208], from: [172, 195], to: [198, 228], bend: 0, under: [163, 196, 183, 192, 192, 210, 197, 232, 190, 234, 183, 222, 174, 207] }] },
    cheer: { w: 366, h: 406, at: [190, 387], neck: [188, 197], skull: [200, 100, 108, 95], look: [173, 145, 84, 72], patch: [112, 90, 112, 74], skin: '#FCCEB4',
      eyes: [[148, 104, 140, 120, 7.8, 99, 106], [197, 116, 189, 132, 7.8, 111, 119]], blush: [[127, 141], [206, 153]],
      limbs: [
        { how: 'spark', cut: [115, 225, 106, 150, 104.8, 147, 102, 144, 101, 141, 99.5, 137.5, 95, 132, 92, 120, 92, 60, -5, 60, -5, 225], back: [102, 147, 112, 150, 140, 185, 128, 216, 114, 226], from: [120, 192], to: [67, 139], bend: 0, tip: [52, 76] },
        { how: 'hail', cut: [258, 229, 285, 167, 288.5, 163.3, 291, 160, 291, 150, 292.2, 146, 296, 142.3, 301, 139.5, 304, 134, 310, 120, 371, 120, 371, 240, 262, 240], back: [287, 164, 276, 150, 240, 176, 232, 205, 250, 223, 258, 228], from: [246, 202], to: [321, 172], bend: 0 },
        { how: 'front', cut: [58, 304, 112, 331, 112, 400, -5, 400, -5, 304], from: [88, 306], to: [48, 365], bend: .2 },
        { how: 'rear', cut: [226, 314, 234, 392, 306, 396, 306, 312], from: [212, 360], to: [282, 350], bend: .27 },
        { how: 'flutter', cut: [209, 203, 222, 195, 257, 226, 236, 245, 231, 238], from: [216, 200], to: [245, 234], bend: 0, under: [211, 203, 222, 197, 252, 226, 236, 241] }] },
    point: { w: 312, h: 500, at: [178, 327], neck: [187, 197], skull: [195, 102, 108, 92], look: [175, 145, 84, 72], patch: [128, 104, 108, 64], skin: '#FDCFB7',
      eyes: [[157, 113, 153, 132.5, 7.8, 111, 113], [209, 121, 204, 141.5, 7.8, 118, 123]], blush: [[143, 149], [220, 158]],
      limbs: [
        { how: 'jab', cut: [116, 236, 126, 182, 118, 172, 115, 168.3, 113, 166.3, 111, 164.2, 107.7, 162, 105.5, 159, 104, 154, 94, 146, 80, 132, 76, 118, 76, 90, -5, 90, -5, 236], back: [112, 170, 122, 170, 150, 195, 135, 214, 124, 238, 115, 236], from: [128, 205], to: [38, 137], bend: 0 },
        { how: 'kick', cut: [50, 352, 134, 352, 132, 362, 132, 420, 130, 433, 122, 447, 108, 461, 108, 500, 50, 500], from: [100, 332], to: [88, 450], bend: .17 },
        { how: 'kick', cut: [132, 366, 132, 420, 130, 433, 122, 447, 108, 461, 108, 505, 230, 505, 230, 366], from: [168, 346], to: [158, 480], bend: .15 },
        { how: 'flutter', cut: [217, 208, 227, 202, 239, 203, 270, 233, 267, 241, 246, 253, 239, 242, 228, 224], from: [228, 205], to: [252, 242], bend: 0, under: [219, 207, 238, 205, 246, 225, 250, 249, 246, 250, 239, 241, 228, 223] }] },
    wish: { w: 258, h: 500, at: [125, 330], neck: [128, 197], skull: [140, 102, 108, 92], look: [118, 145, 84, 72], patch: [66, 140, 104, 44], skin: '#FED0B7', mouth: [98, 155, 122, 157],
      limbs: [
        { how: 'kick', cut: [-5, 360, 82, 360, 80, 370, 80, 428, 77, 440, 68, 455, 62, 468, 62, 500, -5, 500], from: [48, 338], to: [38, 450], bend: .18 },
        { how: 'kick', cut: [80, 374, 80, 428, 77, 440, 68, 455, 62, 468, 62, 505, 200, 505, 200, 374], from: [118, 352], to: [106, 482], bend: .16 },
        { how: 'flutter', cut: [157, 211, 168, 203, 180, 205, 209, 235, 207, 242, 185, 253, 178, 243, 168, 226], from: [168, 207], to: [193, 243], bend: 0, under: [159, 210, 178, 206, 187, 226, 190, 250, 185, 250, 178, 242, 168, 225] }] },
    wave: { w: 276, h: 504, at: [139, 334], neck: [150, 200], skull: [150, 100, 110, 92], look: [140, 150, 84, 72], patch: [84, 114, 114, 72], skin: '#FDCFB5',
      eyes: [[108.5, 127, 108.5, 145, 7.8, 122, 123], [167, 125, 166, 142.5, 7.8, 120, 121]], mouth: [125, 163, 150, 163], blush: [[97, 158], [180, 156]],
      limbs: [
        { how: 'hello', cut: [82, 277, 81, 245, 80, 224.5, 80.3, 222, 81, 219.5, 81, 214, 81.5, 206, 83, 197, 84.5, 190, 83.5, 185, 81, 181.5, 79, 179.3, 73, 177.3, 71, 172, 68, 160, 62, 153, -5, 153, -5, 277], back: [79, 223, 92, 217, 98, 240, 92, 277, 82, 276], from: [64, 262], to: [53, 202], bend: 0 },
        { how: 'kick', cut: [10, 358, 99, 358, 96, 366, 96, 437, 90, 451, 80, 465, 74, 478, 74, 504, 10, 504], from: [62, 338], to: [50, 455], bend: .17 },
        { how: 'kick', cut: [96, 374, 96, 437, 90, 451, 80, 465, 74, 478, 74, 509, 200, 509, 200, 374], from: [134, 352], to: [122, 484], bend: .16 },
        { how: 'flutter', cut: [187, 211, 198, 204, 209, 205, 237, 237, 234, 245, 211, 255, 205, 246, 196, 228], from: [198, 208], to: [219, 244], bend: 0, under: [189, 210, 207, 207, 214, 226, 217, 250, 211, 252, 205, 244, 196, 227] }] },
  };
  // 呼吸、晃腳幅度和速度、左右搖幅度和速度、抬頭多少；rig 用哪張圖；joy 常常笑瞇瞇；hop 一直跳；shine 眼睛裡有光
  const MOOD = {
    wait: { rig: 'sit', breath: .014, kick: .1, kps: .42, sway: .035, sps: .12, up: .1 },
    tense: { rig: 'tense', breath: .02, kick: .15, kps: .95, sway: .02, sps: .35, up: .5 },
    watch: { rig: 'sit', breath: .014, kick: .11, kps: .5, sway: .02, sps: .14, up: 1, shine: 1 },
    point: { rig: 'point', breath: .014, kick: .16, kps: .8, sway: .025, sps: .2, up: .7, shine: 1 },
    wish: { rig: 'wish', breath: .016, kick: .03, kps: .3, sway: .03, sps: .1, up: -.4 },
    cheer: { rig: 'cheer', breath: .01, kick: .1, kps: 1.5, sway: .05, sps: .8, up: .5, hop: 1, shine: 1 },
    wave: { rig: 'wave', breath: .014, kick: .12, kps: .6, sway: .05, sps: .3, up: .15, joy: 1 },
  };
  const TURN = { // 手腳怎麼動：[關節轉多少, 腳踝或手腕再多轉多少]
    kick: (i) => [sin(kick + i * 2.3) * P.kick, sin(kick + i * 2.3 - 1.2) * P.kick * 1.1], // 晃腳
    flap: (i, l) => [l.dir * (y * .0075 - (body.x - 1) * .5), 0], // 彈起來的時候張手
    flutter: () => [sin(time * 2.1) * .07 + sin(time * 3.7) * .03 - min(.3, y * .012) + (tilt.x - lag.x) * 1.2, sin(time * 2.1 - 1) * .08], // 圍巾飄
    hello: () => { const w = clamp(sin(time * 1.25 + 1) * 3 + 2, 0, 1); return [sin(time * 9) * .1 * w, sin(time * 9 - .8) * .22 * w]; }, // 揮幾下，停一下
    jab: () => { const p = max(0, sin(time * 2.6)) ** 8; return [sin(time * 1.9) * .035 + p * .05, sin(time * 1.9 - .6) * .05 - p * .08]; }, // 指著天空：看那邊！
    spark: () => [air() * .13 - .07 + sin(time * 9) * .025, sin(time * 11) * .08], hail: () => [.08 - air() * .2 + sin(time * 7) * .03, sin(time * 12) * .13], // 跳起來：拿仙女棒的手、張開的手、前腳、後腳
    front: () => [air() * .17 - .05, air() * .08], rear: () => [.05 - air() * .16, air() * -.1],
  };
  const K = 1.187, LEFT = 260, UP = 600, DOWN = 215; // 圖上 1 像素＝舞台 1.187 單位；舞台從 at 往左右、上、下各多大
  const opt = { antialias: false }, gl = cv.getContext('webgl2', opt) || cv.getContext('webgl', opt); if (!gl) return null;
  const TAU = Math.PI * 2, INK = '#140B44', { sin, cos, min, max, round, random: rnd } = Math, clamp = (v, a, b) => max(a, min(b, v)), soft = (a, b, v) => { const u = clamp((v - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
  const big = (v) => (typeof v === 'number' ? v * K : v.map(big)), scale = (o, keys) => { for (const k of keys) if (o[k]) o[k] = big(o[k]); };
  for (const r of Object.values(RIG)) { scale(r, ['w', 'h', 'at', 'neck', 'skull', 'look', 'patch', 'eyes', 'mouth', 'blush', 'fists']); for (const l of r.limbs) scale(l, ['cut', 'back', 'from', 'to', 'under', 'tip']); }

  // ===== 畫圖：一個網格、一張貼圖；l 是煙火照在身上的光 =====
  const pr = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, `attribute vec2 p,u;varying vec2 t;varying float d;void main(){t=u;d=1.15-(p.y+460.)/900.;gl_Position=vec4(p.x/${LEFT}.,1.-(p.y+${UP}.)*2./${UP + DOWN}.,0.,1.);}`], [gl.FRAGMENT_SHADER, 'precision mediump float;varying vec2 t;varying float d;uniform sampler2D s;uniform vec3 l;void main(){vec4 c=texture2D(s,t);gl_FragColor=vec4(c.rgb+l*(.12*c.a+c.rgb*.38)*d,c.a);}']]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(pr, s); }
  gl.bindAttribLocation(pr, 0, 'p'); gl.bindAttribLocation(pr, 1, 'u'); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
  gl.useProgram(pr); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const uL = gl.getUniformLocation(pr, 'l'), pos = gl.createBuffer(), fine = !!window.WebGL2RenderingContext && gl instanceof WebGL2RenderingContext;
  const face = document.createElement('canvas'), q = face.getContext('2d');

  const buffer = (type, data) => { const b = gl.createBuffer(); gl.bindBuffer(type, b); gl.bufferData(type, data, gl.STATIC_DRAW); return b; };
  const path = (v) => { const p = new Path2D(); for (let i = 0; i < v.length; i += 2) p.lineTo(v[i], v[i + 1]); p.closePath(); return p; };
  function sheet(r, pic, x0, y0, limb) { // 一層＝一張小圖＋一片網格；每個格點先算好：頭、臉、頭髮、手腳動的時候它要跟多少
    const w = pic.width / r.px, h = pic.height / r.px, nx = Math.ceil(w / 11), ny = Math.ceil(h / 11), n = (nx + 1) * (ny + 1), uv = new Float32Array(n * 2), ix = [], arr = () => new Float32Array(n), o = { limb, n, x: arr(), y: arr(), head: arr(), face: arr(), hair: arr(), fist: arr(), bend: arr(), tip: arr(), out: new Float32Array(n * 2), mark: -1 };
    for (let j = 0, i = 0, best = 1e9; j <= ny; j++) for (let k = 0; k <= nx; k++, i++) {
      const x = x0 + w * k / nx, y = y0 + h * j / ny, far = ([a, b, c, d]) => Math.hypot((x - a) / c, (y - b) / (d || c)); o.x[i] = x; o.y[i] = y; uv[i * 2] = k / nx; uv[i * 2 + 1] = j / ny;
      if (limb) { const [ax, ay] = limb.from, dx = limb.to[0] - ax, dy = limb.to[1] - ay, u = ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy); o.bend[i] = soft(limb.bend, limb.bend + .34, u); o.tip[i] = soft(.7, .95, u); if (limb.tip) { const d = Math.hypot(x - limb.tip[0], y - limb.tip[1]); if (d < best) { best = d; o.mark = i; } } }
      else { const f = far(r.look), a = soft(-16, 14, r.neck[1] - y) * (1 - soft(1.1, 1.5, far(r.skull))); o.head[i] = a; o.face[i] = a * (1 - soft(.4, 1.15, f)); o.hair[i] = a * soft(1, 1.9, f); for (const c of r.fists || []) o.fist[i] = max(o.fist[i], 1 - soft(.45, 1.1, far(c))); }
      if (j < ny && k < nx) ix.push(i, i + 1, i + nx + 1, i + nx + 1, i + 1, i + nx + 2);
    }
    o.count = ix.length; o.uv = buffer(gl.ARRAY_BUFFER, uv); o.ix = buffer(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix)); o.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, o.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pic);
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, fine ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    if (fine) gl.generateMipmap(gl.TEXTURE_2D); return o;
  }
  function build(r) { // 手腳剪下來各成一層，蓋在身體上面，多留一點邊，接縫才看不出來；back 的墊在身體後面
    const px = r.px = r.img.naturalWidth / r.w, page = (w, h) => { const c = document.createElement('canvas'), k = c.getContext('2d'); c.width = w; c.height = h; k.scale(px, px); return [c, k]; }, [body, d] = page(r.img.naturalWidth, r.img.naturalHeight), under = [], over = [];
    d.drawImage(r.img, 0, 0, r.w, r.h); d.fillStyle = '#2A2D5E'; // 圍巾飄開的時候，底下補外套的顏色
    for (const limb of r.limbs) {
      const all = [...limb.cut, ...(limb.back || [])], xs = all.filter((_, i) => i % 2 === 0), ys = all.filter((_, i) => i % 2), x0 = Math.floor(max(0, min(...xs) - 2) * px) / px, y0 = Math.floor(max(0, min(...ys) - 2) * px) / px, [pic, k] = page(Math.ceil((min(r.w, max(...xs) + 2) - x0) * px), Math.ceil((min(r.h, max(...ys) + 2) - y0) * px)), cut = path(limb.cut);
      d.globalCompositeOperation = 'destination-out'; d.fill(cut); if (limb.under) { d.globalCompositeOperation = 'destination-over'; d.fill(path(limb.under)); }
      k.translate(-x0, -y0); k.fill(cut); if (!limb.back) { k.lineWidth = 2.4; k.stroke(cut); } k.globalCompositeOperation = 'source-in'; k.drawImage(r.img, 0, 0, r.w, r.h); if (limb.back) { k.globalCompositeOperation = 'destination-over'; k.fillStyle = d.fillStyle; k.fill(path(limb.back)); } (limb.back ? under : over).push(sheet(r, pic, x0, y0, limb));
    }
    r.page = body; r.body = sheet(r, body, 0, 0, null); r.layers = [...under, r.body, ...over];
  }
  function use(r) { rig = r; seen = ''; face.width = round(r.patch[2] * r.px); face.height = round(r.patch[3] * r.px); }

  function paint(lid, joy, open, glint) { // 在臉上畫眼皮、笑瞇瞇的眼睛、張開的嘴巴、眼睛裡的煙火
    const s = rig.px, [px, py] = rig.patch.map((v) => round(v * s)), line = (w, c) => { q.lineWidth = w; q.strokeStyle = c; q.stroke(); }; q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, face.width, face.height); q.drawImage(rig.page, -px, -py); q.setTransform(s, 0, 0, s, -px, -py); q.lineCap = q.lineJoin = 'round';
    for (const [x1, y1, x2, y2, r, t1, t2] of rig.eyes || []) {
      const x = x1 + (x2 - x1) * .75, y = y1 + (y2 - y1) * .75;
      if (lid > 0 || joy) {
        const low = joy || lid >= 1 ? y2 + 24 : t1 + (y2 + r - t1) * lid; q.save(); q.beginPath(); q.moveTo(x - 20, t1); q.lineTo(x + 20, t2); q.lineTo(x + 20, low); q.lineTo(x - 20, low); q.clip(); q.beginPath(); q.moveTo(x1, y1); q.lineTo(x2, y2); line(r * 2 + 4, rig.skin); q.restore();
        if (joy || lid >= 1) { q.beginPath(); q.moveTo(x - r - 1.5, y + (joy ? 4 : 0)); q.quadraticCurveTo(x, y + (joy ? -15 : 8), x + r + 1.5, y + (joy ? 5 : 1)); line(4.6, INK); }
      } else if (glint) for (const [u, z] of [[.36, 3], [.9, 1.7]]) { q.fillStyle = z > 2 ? '#fff' : `rgb(${glint})`; q.beginPath(); q.arc(x1 + (x2 - x1) * u + (z > 2 ? 2 : -1), y1 + (y2 - y1) * u, z, 0, TAU); q.fill(); }
    }
    if (joy) { q.fillStyle = 'rgba(255,105,120,.3)'; for (const [x, y] of rig.blush || []) { q.beginPath(); q.ellipse(x, y, 11, 6.5, .1, 0, TAU); q.fill(); } }
    if (open > .05 && rig.mouth) {
      const [x1, y1, x2, y2] = rig.mouth, x = (x1 + x2) / 2, y = (y1 + y2) / 2, d = 22 * open, m = new Path2D(); q.fillStyle = rig.skin; q.beginPath(); q.ellipse(x, y + 3, 22, 11, .06, 0, TAU); q.fill();
      m.moveTo(x1 + 1, y1); m.quadraticCurveTo(x, y + 3, x2 - 1, y2); m.bezierCurveTo(x2 - 2, y2 + d * 1.35, x1 + 2, y1 + d * 1.35, x1 + 1, y1); m.closePath(); q.fillStyle = '#D05866'; q.fill(m);
      q.save(); q.clip(m); q.fillStyle = '#F78E8D'; q.beginPath(); q.ellipse(x, y + d + 2, 11, 7, 0, 0, TAU); q.fill(); q.restore(); q.lineWidth = 4.4; q.strokeStyle = INK; q.stroke(m);
    }
    gl.bindTexture(gl.TEXTURE_2D, rig.body.tex); gl.texSubImage2D(gl.TEXTURE_2D, 0, px, py, gl.RGBA, gl.UNSIGNED_BYTE, face); if (fine) gl.generateMipmap(gl.TEXTURE_2D);
  }

  // ===== 動作：彈簧讓每個動作都有緩衝，頭髮和腳尖慢半拍 =====
  const spring = (k, c, x = 0) => ({ x, v: 0, to: x, go(dt) { this.v += ((this.to - this.x) * k - this.v * c) * dt; this.x += this.v * dt; } });
  const tilt = spring(36, 8.5), lag = spring(70, 5), lookX = spring(36, 10), lookY = spring(36, 10), body = spring(260, 13, 1), P = { ...MOOD.wait, hop: 0 }; delete P.rig;
  let rig = null, squat = 0, seen = '', mood = 'wait', time = 0, kick = 0, sway = 0, y = 0, vy = 0, rest = 0, blinkAt = 1.6, glanceAt = 2, gx = -.2, gy = 0, talkTo = 0, joyTo = 0, open = 0;
  const jump = (v) => { if (y === 0) { vy = v; body.v += 1.2; } }, air = () => min(1, y / 45);

  function frame(dt, at = null, light = [0, 0, 0]) { // at：[左右 -1～1, 再抬高多少]，看煙火或滑鼠；沒有的話就自己東看西看
    const m = MOOD[mood], want = RIG[m.rig], e = 1 - Math.exp(-dt * 3.5); for (const k in P) P[k] += ((m[k] || 0) - P[k]) * e;
    if (want === rig || !want.layers) squat = 0; else if (!rig || !dt) { const first = !rig; use(want); if (first && me.ready) me.ready(); }
    else if (squat) { if ((squat -= dt) <= 0) { squat = 0; use(want); body.v = 4; if (m.hop) jump(330); } } else if (y === 0) { squat = .09; body.v = -5; } // 換動作：蹲一下，彈起來的時候換圖
    if (!rig) return;
    time += dt; kick += dt * TAU * P.kps; sway += dt * TAU * P.sps;
    if (at) { [gx, gy] = at; } else if (time > glanceAt) { glanceAt = time + 2.2 + rnd() * 4; gx = rnd() * 2 - 1; gy = rnd() < .5 ? .3 + rnd() * .5 : 0; }
    const up = (m.up || 0) + gy; tilt.to = up * (.1 - .05 * gx) + sin(sway) * P.sway; lookX.to = gx * 5; lookY.to = -9 * up;
    for (let left = dt; left > 0; left -= 1 / 120) { // 切小步算，掉幀也不會抖
      const d = min(left, 1 / 120); lag.to = tilt.x; for (const s of [tilt, lag, lookX, lookY, body]) s.go(d);
      if (vy || y) { vy -= 900 * d; y += vy * d; if (y <= 0) { body.v += vy * .011; y = vy = rest = 0; } } else if ((rest += d) > .06 && P.hop > .6 && want === rig) jump(280 + rnd() * 60);
    }
    if (time > blinkAt + .24) blinkAt = time + 1.8 + rnd() * 4; const b = time - blinkAt, joy = m.joy && time % 6 < 2.6 || time < joyTo, lid = b < 0 ? 0 : b < .07 ? b / .07 : b < .12 ? 1 : max(0, 1 - (b - .12) / .12);
    const lit = max(...light); open += ((time < talkTo ? .2 + .4 * Math.abs(sin(time * 10)) : mood === 'watch' && lit > .22 ? .55 : 0) - open) * (1 - Math.exp(-dt * 14));
    const glint = lit > .05 ? light.map((v) => round(clamp(v / lit, .3, 1) * 5) * 51).join() : m.shine ? '255,230,170' : '';
    const key = [round(lid * 6), joy, round(open * 10), glint].join('|'); if (key !== seen) { seen = key; paint(round(lid * 6) / 6, joy, open, glint); }

    const [ax, ay] = rig.at, [nx, ny] = rig.neck, br = sin(time * 1.75) * P.breath, lean = sin(sway * .8 + 1) * P.sway * .3, sy = body.x * (1 + vy * .00016), sx = 1 + (1 - sy) * .7, pump = (1 + sin(time * 9)) * 1.7 * soft(0, .3, sin(time * 1.1) + .35), wind = sin(time * 1.4), wave = cos(time * 1.4);
    gl.viewport(0, 0, cv.width, cv.height); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform3f(uL, ...light); me.tip = null;
    for (const o of rig.layers) {
      const L = o.limb; let a1 = 0, a2 = 0, fx = 0, fy = 0, tx = 0, ty = 0; // 關節轉多少、腳踝再多轉多少
      if (L) { [fx, fy] = L.from; tx = fx + (L.to[0] - fx) * .78; ty = fy + (L.to[1] - fy) * .78; [a1, a2] = TURN[L.how](rig.limbs.indexOf(L), L); }
      for (let i = 0; i < o.n; i++) {
        let x = o.x[i], v = o.y[i]; const y0 = v, h = o.head[i];
        if (L) for (const [w, a0, px, py] of [[o.tip[i], a2, tx, ty], [o.bend[i], a1, fx, fy]]) if (w && a0) { const c = cos(a0 * w), s = sin(a0 * w), dx = x - px, dy = v - py; x = px + dx * c - dy * s; v = py + dx * s + dy * c; }
        if (h) { x += lookX.x * o.face[i] + (wind * cos(y0 * .035) + wave * sin(y0 * .035)) * 1.8 * o.hair[i]; v += lookY.x * o.face[i]; const a = tilt.x * h + (lag.x - tilt.x) * 1.5 * o.hair[i], c = cos(a), s = sin(a), dx = x - nx, dy = v - ny; x = nx + dx * c - dy * s; v = ny + dx * s + dy * c; }
        v -= o.fist[i] * pump;
        const high = max(0, ay - y0); if (high) { const g = min(1, high / 110), a = lean * g, dx = (x - ax) * (1 + br * .5 * g), dy = v - ay - high * br; x = ax + dx - dy * a; v = ay + dy + dx * a; }
        o.out[i * 2] = (x - ax) * sx; o.out[i * 2 + 1] = (v - ay) * sy - y;
      }
      if (o.mark >= 0) me.tip = [o.out[o.mark * 2] + L.tip[0] - o.x[o.mark], o.out[o.mark * 2 + 1] + L.tip[1] - o.y[o.mark]]; // 仙女棒的頭現在在哪裡
      gl.bindTexture(gl.TEXTURE_2D, o.tex); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, o.ix); gl.bindBuffer(gl.ARRAY_BUFFER, o.uv); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, pos); gl.bufferData(gl.ARRAY_BUFFER, o.out, gl.DYNAMIC_DRAW); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.drawElements(gl.TRIANGLES, o.count, gl.UNSIGNED_SHORT, 0);
    }
  }

  const me = { frame, ready: null, tip: null, stage: [LEFT, UP, DOWN],
    mood(k) { if (k === mood) return; const same = MOOD[k].rig === MOOD[mood].rig; mood = k; if (same) jump(130); },
    talk(ms) { talkTo = time + ms / 1000; }, poke() { joyTo = time + 1.4; if (RIG[MOOD[mood].rig] === rig) jump(230); } };
  for (const [k, r] of Object.entries(RIG)) { r.img = new Image(); r.img.onload = () => build(r); r.img.src = `../assets/2027/${k}.webp`; }
  return me;
};
