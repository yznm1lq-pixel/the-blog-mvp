"""يولّد خامات قالب «أرشيف»: ورق محبّب، وقصاصات ممزقة، وجريدة بلا كلمات، وشريط لاصق."""
import random
from PIL import Image, ImageDraw, ImageFilter, ImageChops

random.seed(7)
OUT = "public/rowad/archive/"

def noise(w, h, sigma):
    return Image.frombytes("L", (w, h), bytes(max(0, min(255, int(random.gauss(128, sigma)))) for _ in range(w * h)))

def paper(w, h, color, grain=20, fibers=900, mottle=4):
    base = Image.new("RGB", (w, h), color)
    blot = noise(w // 60 + 2, h // 60 + 2, mottle * 4).resize((w, h), Image.BICUBIC)
    for src, amount in ((blot, 0.18), (noise(w, h, grain), 0.5)):
        delta = src.point(lambda v, a=amount: int(128 + (v - 128) * a))
        base = ImageChops.add(base, Image.merge("RGB", [delta] * 3), 1, -128)
    d = ImageDraw.Draw(base, "RGBA")
    for _ in range(fibers):
        x, y = random.randrange(w), random.randrange(h)
        d.line([x, y, x + random.randint(-9, 9), y + random.randint(-4, 4)], fill=(80, 65, 40, random.randint(25, 70)), width=1)
    for _ in range(fibers // 3):
        x, y = random.randrange(w), random.randrange(h)
        d.point((x, y), fill=(50, 40, 25, 150))
    return base

def edge(a, b, step=14, jitter=9):
    n = max(2, int(max(abs(b[0] - a[0]), abs(b[1] - a[1])) / step))
    horizontal = abs(b[0] - a[0]) > abs(b[1] - a[1])
    pts = []
    for i in range(n):
        t = i / n
        x, y = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
        j = random.uniform(-jitter, jitter)
        pts.append((x, y + j) if horizontal else (x + j, y))
    return pts

def torn(img, m=22):
    """قصّ ممزق بظل خفيف"""
    w, h = img.size
    c = [(m, m), (w - m, m), (w - m, h - m), (m, h - m)]
    poly = [p for i in range(4) for p in edge(c[i], c[(i + 1) % 4])]
    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).polygon(poly, fill=255)
    shadow = ImageChops.offset(mask, 5, 9).filter(ImageFilter.GaussianBlur(6)).point(lambda v: v * 70 // 255)
    out = Image.new("RGBA", (w, h), (40, 30, 15, 0))
    out.putalpha(shadow)
    top = img.convert("RGBA")
    top.putalpha(mask)
    return Image.alpha_composite(out, top)

def save_png(img, name):
    img.quantize(colors=96, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(OUT + name, optimize=True)

paper(1080, 1350, (231, 222, 201), fibers=1800).save(OUT + "paper.jpg", quality=82)
for name, color in (("cream", (244, 238, 222)), ("kraft", (196, 170, 128)), ("olive", (174, 176, 142))):
    save_png(torn(paper(900, 640, color, fibers=600)), f"scrap-{name}.png")

# قصاصة جريدة: أعمدة وعناوين مرسومة كخطوط، بلا كلمات حقيقية
news = paper(600, 820, (220, 212, 192), fibers=500)
d = ImageDraw.Draw(news)
ink = (66, 60, 50)
def words(x, y, width, height, gap=5):
    at = x + width
    while at > x + 6:
        n = random.randint(8, 30)
        left = max(x, at - n)
        d.rounded_rectangle([left, y + random.randint(0, 1), at, y + height], 1, fill=ink)
        at = left - gap
for y, h, w in ((46, 30, 520), (88, 18, 380)):
    words(40 + 520 - w, y, w, h, 9)
d.line([40, 128, 560, 128], fill=ink, width=3)
d.line([40, 135, 560, 135], fill=ink, width=1)
for col in range(3):
    x = 40 + col * 178
    y = 156
    if col == 0:
        for gy in range(y, y + 170, 7):
            for gx in range(x, x + 162, 7):
                r = 1 + 2.4 * random.random() * (0.4 + 0.6 * (gy - y) / 170)
                d.ellipse([gx - r, gy - r, gx + r, gy + r], fill=ink)
        y += 192
    while y < 780:
        words(x, y, 164 if random.random() > 0.12 else random.randint(60, 130), 7)
        y += 16
    if col:
        d.line([x - 8, 156, x - 8, 780], fill=(120, 110, 95), width=1)
save_png(torn(news), "news.png")

tape = paper(300, 84, (205, 188, 140), grain=26, fibers=160).convert("RGBA")
mask = Image.new("L", tape.size, 0)
ImageDraw.Draw(mask).polygon(edge((12, 6), (288, 6), 30, 2) + edge((290, 6), (290, 78), 8, 7) + edge((288, 78), (12, 78), 30, 2) + edge((10, 78), (10, 6), 8, 7), fill=175)
tape.putalpha(mask)
save_png(tape, "tape.png")
