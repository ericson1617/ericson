#!/usr/bin/env python3
"""把 Zen Maru Gothic 只留下網站用到的字，存成 assets/fonts/zmg-<粗細>.woff2。

網站加了新文字（works.json、notes.json、index.html）後重跑一次：
    python3 scripts/subset-font.py
需要：pip install fonttools brotli；會自動從 Google Fonts 下載完整字型（放在 /tmp）。
沒收進來的字會用系統字型顯示，不會變成方塊。
"""
import os, pathlib, urllib.request
from fontTools import subset

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = {500: 'cGWtCPA', 700: 'cUW1CPA', 900: 'caW9CPA'}
URL = 'https://fonts.gstatic.com/s/zenmarugothic/v20/o-0XIpIxzW5b-RxT-6A8jWAtCp-{}.ttf'
FILES = ['index.html', 'works.json', 'notes.json']
# 每日一抽的鼓勵語在賽爾號圖庫的共用模組裡，有那個 repo 就一起收
EXTRA = [ROOT.parent / 'seer-q-gallery' / 'daily-draw' / 'draw.js']

text = ''.join(chr(c) for c in range(0x20, 0x7f))
text += '，。、！？：；「」『』（）《》〈〉…—～·・％＋－×÷＝０１２３４５６７８９'
text += '一二三四五六七八九十百千萬年月日時分秒星期週天今明昨早午晚上下前後'
for f in [ROOT / f for f in FILES] + EXTRA:
    if f.exists():
        text += f.read_text(encoding='utf-8')
chars = sorted({c for c in text if ord(c) >= 0x20})
print(len(chars), 'chars')

out = ROOT / 'assets' / 'fonts'
out.mkdir(parents=True, exist_ok=True)
for w, key in SRC.items():
    ttf = pathlib.Path('/tmp') / f'zmg-{w}.ttf'
    if not ttf.exists():
        urllib.request.urlretrieve(URL.format(key), ttf)
    opts = subset.Options()
    opts.flavor = 'woff2'
    opts.layout_features = ['*']
    opts.name_IDs = ['*']
    opts.notdef_outline = True
    font = subset.load_font(str(ttf), opts)
    s = subset.Subsetter(opts)
    s.populate(text=''.join(chars))
    s.subset(font)
    dst = out / f'zmg-{w}.woff2'
    subset.save_font(font, str(dst), opts)
    print(dst.name, os.path.getsize(dst) // 1024, 'KB')
