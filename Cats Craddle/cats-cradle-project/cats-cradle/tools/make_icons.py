"""Generates all app icons with Pillow (no downloads). Run: python3 tools/make_icons.py"""
import os
from PIL import Image, ImageDraw
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'www', 'icons')
os.makedirs(OUT, exist_ok=True)

def art(size, rounded):
    S = size * 4
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    bg = (15, 33, 40, 255)
    if rounded: d.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * .22), fill=bg)
    else: d.rectangle([0, 0, S, S], fill=bg)
    m, w = S * .2, S * .6                      # figure stays inside the maskable safe zone
    P = [(m + w * x, m + w * y) for x, y in ((.2, .25), (.8, .25), (.2, .75), (.8, .75))]
    thread, lw = (241, 231, 211, 255), int(S * .028)
    for a, b in ((0, 1), (1, 3), (3, 2), (2, 0), (0, 3), (1, 2)):
        d.line([P[a], P[b]], fill=thread, width=lw)
    r = S * .05
    for x, y in P:
        d.ellipse([x - r, y - r, x + r, y + r], fill=(217, 150, 120, 255))
    return im.resize((size, size), Image.LANCZOS)

for name, size, rounded in (('icon-192', 192, True), ('icon-512', 512, True), ('maskable-512', 512, False),
                            ('apple-touch-180', 180, False), ('favicon-32', 32, True)):
    img = art(size, rounded)
    if not rounded: img = img.convert('RGB')   # opaque: iOS and maskable apply their own mask
    img.save(os.path.join(OUT, name + '.png'))
    print('wrote', name, size)
