#!/usr/bin/env python3
"""把 Zen Maru Gothic 只留下網站用到的字，存成 assets/fonts/zmg-<粗細>.woff2（首頁的字）和 zmg-<粗細>-x.woff2（少用的字，用到才下載）。

另外替跨年倒數頁做一份很小的 ny27-<粗細>.woff2（只有 2027/ 用到的字）；
Zen Maru Gothic 是日文字型，沒有「你、桌、吧」這些字，用同樣圓圓的 Huninn（粉圓）補成 ny27-tc.woff2。
網站加了新文字（works.json、notes.json、index.html、holidays.js、2027/）後重跑一次：
    python3 scripts/subset-font.py
需要：pip install fonttools brotli；會自動從 Google Fonts 下載完整字型（放在 /tmp）。
沒收進來的字會用系統字型顯示，不會變成方塊。
"""
import json, os, pathlib, re, urllib.request
from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
TC = 'https://fonts.gstatic.com/s/huninn/v9/OpNNnoINg9bQ4xkpjg.ttf'
SRC = {500: 'cGWtCPA', 700: 'cUW1CPA', 900: 'caW9CPA'}
URL = 'https://fonts.gstatic.com/s/zenmarugothic/v20/o-0XIpIxzW5b-RxT-6A8jWAtCp-{}.ttf'
# 每日一抽的鼓勵語在賽爾號圖庫的共用模組裡，有那個 repo 就一起收
EXTRA = [ROOT.parent / 'seer-q-gallery' / 'daily-draw' / 'draw.js']

def strip(s):  # 註解裡的字不會顯示，不用收
    s = re.sub(r'<!--.*?-->|/\*.*?\*/', '', s, flags=re.S)
    return re.sub(r'(^|[\s;{},)])//[^\n]*', r'\1', s)

read = lambda f: (ROOT / f).read_text(encoding='utf-8')
index = read('index.html'); works = json.loads(read('works.json')); notes = json.loads(read('notes.json'))['notes']
about = re.search(r'<template id="about-full">.*?</template>', index, re.S).group(0)
plain = lambda s: re.sub(r'(?m)^@ .*$|^-{3,}$|^([-*>!"=] )|\*\*', '', s)
# 主檔：首頁看得到的字（心得只算卡片上的前 200 字）
core = ''.join(chr(c) for c in range(0x20, 0x7f))
core += '，。、！？：；「」『』（）《》〈〉…—～·・％＋－×÷＝０１２３４５６７８９'
core += '一二三四五六七八九十百千萬年月日時分秒星期週天今明昨早午晚上下前後'
core += strip(index.replace(about, '')) + json.dumps(works['categories'], ensure_ascii=False)
core += ''.join(str(w.get(k, '')) for w in works['works'] for k in ('title', 'desc', 'tags', 'note'))
core += ''.join(n.get('title', '') + ''.join(n.get('tags', [])) + plain(n['text'])[:200] for n in notes)
# -x 檔：文章全文、完整介紹、節日、每日一抽的字，畫面上出現時瀏覽器才下載
extra = about + json.dumps(notes, ensure_ascii=False) + strip(read('holidays.js')) + ''.join(strip(f.read_text(encoding='utf-8')) for f in EXTRA if f.exists())
core = {c for c in core if ord(c) >= 0x20}
extra = {c for c in extra if ord(c) >= 0x20} - core
for w, key in SRC.items():
    ttf = pathlib.Path('/tmp') / f'zmg-{w}.ttf'
    if not ttf.exists():
        urllib.request.urlretrieve(URL.format(key), ttf)
if not os.path.exists('/tmp/huninn.ttf'):
    urllib.request.urlretrieve(TC, '/tmp/huninn.ttf')
have = {chr(c) for c in TTFont('/tmp/zmg-500.ttf').getBestCmap()}  # 表情符號等字型沒有的字不用列
core &= have; extra &= have
ny = {c for c in ''.join(chr(c) for c in range(0x20, 0x7f)) + '，。、！？：；「」（）～…—・０１２３４５６７８９' + ''.join(strip(read('2027/' + f)) for f in ('index.html', 'show.js', 'wish.js', 'pals.js')) if ord(c) >= 0x20}
print(len(core), 'chars +', len(extra), 'extra')

out = ROOT / 'assets' / 'fonts'
out.mkdir(parents=True, exist_ok=True)
for w in [*SRC, 'tc']:
    ttf = '/tmp/huninn.ttf' if w == 'tc' else f'/tmp/zmg-{w}.ttf'
    for name, chars in [('ny27-tc', ny - have)] if w == 'tc' else [(f'zmg-{w}', core), (f'zmg-{w}-x', extra)] + ([(f'ny27-{w}', ny & have)] if w > 500 else []):
        opts = subset.Options()
        opts.flavor = 'woff2'
        opts.layout_features = ['*']
        opts.notdef_outline = True
        font = subset.load_font(str(ttf), opts)
        s = subset.Subsetter(opts)
        s.populate(text=''.join(sorted(chars)))
        s.subset(font)
        dst = out / f'{name}.woff2'
        subset.save_font(font, str(dst), opts)
        print(dst.name, os.path.getsize(dst) // 1024, 'KB')

# 把 @font-face 寫回 index.html（-x 檔用 unicode-range 指定哪些字才需要它）
codes, spans = sorted(map(ord, extra)), []
for c in codes:
    if spans and c == spans[-1][1] + 1: spans[-1][1] = c
    else: spans.append([c, c])
rng = ','.join(f'U+{a:x}' if a == b else f'U+{a:x}-{b:x}' for a, b in spans)
face = lambda w, f, r='': f'@font-face {{ font-family: "Zen Maru Gothic"; font-weight: {w}; font-display: swap; src: url(assets/fonts/{f}.woff2) format("woff2");{r} }}\n'
css = ''.join(face(w, f'zmg-{w}') for w in SRC) + ''.join(face(w, f'zmg-{w}-x', f' unicode-range: {rng};') for w in SRC)
index = re.sub(r'(/\* FONTS:START[^\n]*\n).*?(/\* FONTS:END)', lambda m: m.group(1) + css + m.group(2), index, flags=re.S)
(ROOT / 'index.html').write_text(index, encoding='utf-8')
