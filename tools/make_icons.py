"""Génère l'icône Luma Rush (PWA, iOS, macOS) et les écrans de lancement iPhone, à partir d'un dessin original de Luma.
Usage : python3 -I tools/make_icons.py <racine_du_jeu>   (nécessite Pillow)
"""
import os, sys
from PIL import Image, ImageDraw, ImageFilter

ROOT = sys.argv[1]
OUT = os.path.join(ROOT, 'icons')
os.makedirs(OUT, exist_ok=True)

def hexc(h, a=255):
    h = h.lstrip('#'); return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16), a)

def vgrad(w, h, stops):
    """Dégradé vertical : stops = [(position 0..1, '#hex'), ...]."""
    im = Image.new('RGBA', (w, h)); px = ImageDraw.Draw(im)
    for y in range(h):
        t = y / max(1, h - 1)
        for (p0, c0), (p1, c1) in zip(stops, stops[1:]):
            if p0 <= t <= p1:
                k = (t - p0) / max(1e-6, p1 - p0); a, b = hexc(c0), hexc(c1)
                px.line([(0, y), (w, y)], fill=tuple(int(a[i] + (b[i] - a[i]) * k) for i in range(4))); break
    return im

def glow(size, xy, r, color, alpha, blur):
    layer = Image.new('RGBA', size, (0, 0, 0, 0))
    ImageDraw.Draw(layer).ellipse([xy[0] - r, xy[1] - r, xy[0] + r, xy[1] + r], fill=hexc(color, alpha))
    return layer.filter(ImageFilter.GaussianBlur(blur))

def luma(canvas, cx, base, u):
    """Dessine Luma (mêmes proportions que dans le jeu) : pieds en (cx, base), u = taille d'une unité."""
    W, H = canvas.size
    P = lambda x, y: (cx + x * u, base + y * u)
    canvas.alpha_composite(glow((W, H), P(0, -28), 34 * u, '#3ef2ff', 120, 14 * u))
    d = ImageDraw.Draw(canvas)
    for x in (-10, 3):  # jambes
        d.rounded_rectangle([*P(x, -12), *P(x + 7, 0)], radius=3.5 * u, fill=hexc('#2b6bff'))
    tip = P(-6.5, -60.2)  # antenne
    d.line([P(-2, -46), P(-3, -54), tip], fill=hexc('#2b6bff'), width=max(1, int(2.2 * u)), joint='curve')
    canvas.alpha_composite(glow((W, H), tip, 7 * u, '#3ef2ff', 230, 3 * u))
    d = ImageDraw.Draw(canvas)
    d.ellipse([tip[0] - 2.8 * u, tip[1] - 2.8 * u, tip[0] + 2.8 * u, tip[1] + 2.8 * u], fill=hexc('#ffffff'))
    # corps avec dégradé
    x0, y0 = P(-16, -48); x1, y1 = P(16, -10)
    body = vgrad(int(x1 - x0), int(y1 - y0), [(0, '#6ff7ff'), (1, '#2b6bff')])
    mask = Image.new('L', body.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, body.size[0] - 1, body.size[1] - 1], radius=14 * u, fill=255)
    canvas.paste(body, (int(x0), int(y0)), mask)
    d = ImageDraw.Draw(canvas)
    d.ellipse([*P(-13.5, -43), *P(-2.5, -37)], fill=(255, 255, 255, 95))  # reflet
    core = P(-5, -21)
    canvas.alpha_composite(glow((W, H), core, 8 * u, '#3ef2ff', 200, 3 * u))
    d = ImageDraw.Draw(canvas)
    d.ellipse([core[0] - 2.6 * u, core[1] - 2.6 * u, core[0] + 2.6 * u, core[1] + 2.6 * u], fill=(255, 255, 255, 235))
    d.rounded_rectangle([*P(-2, -42), *P(18, -28)], radius=7 * u, fill=hexc('#120626'))  # visière
    for x in (5, 11):  # yeux
        d.rounded_rectangle([*P(x, -38.5), *P(x + 3, -31.5)], radius=1.5 * u, fill=hexc('#ffffff'))
    canvas.alpha_composite(glow((W, H), P(9.5, -35), 9 * u, '#ffffff', 90, 3 * u))

def scene(w, h, char_h, char_cy, floor=True):
    """Fond néon + Luma. char_h : hauteur du personnage en px ; char_cy : centre vertical du personnage (0..1)."""
    im = vgrad(w, h, [(0, '#070220'), (0.55, '#2b0b52'), (0.8, '#8a2a7a'), (1, '#140630')])
    u = char_h / 62
    base = h * char_cy + 31 * u
    if floor:
        d = ImageDraw.Draw(im)
        d.rectangle([0, base, w, h], fill=hexc('#140630'))
        for i in range(1, 7):  # grille au sol en perspective
            y = base + (h - base) * (i / 7) ** 1.7
            d.line([(0, y), (w, y)], fill=hexc('#3ef2ff', 60), width=max(1, w // 400))
        for k in range(-8, 9):
            d.line([(w / 2 + k * w * 0.06, base), (w / 2 + k * w * 0.2, h)], fill=hexc('#3ef2ff', 55), width=max(1, w // 400))
        im.alpha_composite(glow((w, h), (w / 2, base), w * 0.55, '#3ef2ff', 70, w * 0.05))
        d = ImageDraw.Draw(im)
        d.rectangle([0, base - max(2, w // 300), w, base + max(2, w // 300)], fill=hexc('#3ef2ff'))
    luma(im, w / 2, base, u)
    return im

S = 2048
full = scene(S, S, S * 0.62, 0.47)
full.convert('RGB').resize((1024, 1024), Image.LANCZOS).save(os.path.join(OUT, 'icon-1024.png'))
for n in (512, 192):
    full.convert('RGB').resize((n, n), Image.LANCZOS).save(os.path.join(OUT, f'icon-{n}.png'))
full.convert('RGB').resize((180, 180), Image.LANCZOS).save(os.path.join(OUT, 'apple-touch-icon.png'))
full.convert('RGB').resize((32, 32), Image.LANCZOS).save(os.path.join(OUT, 'favicon-32.png'))
# Icône « maskable » (Android) : personnage dans la zone de sécurité centrale (80 %).
scene(S, S, S * 0.46, 0.5).convert('RGB').resize((512, 512), Image.LANCZOS).save(os.path.join(OUT, 'icon-maskable-512.png'))

# Icône macOS : carré arrondi avec marges transparentes (gabarit Apple 824/1024) et ombre douce.
mac = Image.new('RGBA', (S, S), (0, 0, 0, 0))
inner = int(S * 824 / 1024); off = (S - inner) // 2
shadow = Image.new('RGBA', (S, S), (0, 0, 0, 0))
ImageDraw.Draw(shadow).rounded_rectangle([off, off + S * 0.012, off + inner, off + inner + S * 0.012], radius=inner * 0.225, fill=(0, 0, 0, 110))
mac.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(S * 0.012)))
art = full.resize((inner, inner), Image.LANCZOS)
m = Image.new('L', (inner, inner), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, inner - 1, inner - 1], radius=inner * 0.225, fill=255)
mac.paste(art, (off, off), m)
mac = mac.resize((1024, 1024), Image.LANCZOS)
iconset = os.path.join(ROOT, 'macos', 'AppIcon.iconset'); os.makedirs(iconset, exist_ok=True)
for n in (16, 32, 128, 256, 512):
    mac.resize((n, n), Image.LANCZOS).save(os.path.join(iconset, f'icon_{n}x{n}.png'))
    mac.resize((n * 2, n * 2), Image.LANCZOS).save(os.path.join(iconset, f'icon_{n}x{n}@2x.png'))

# Écrans de lancement iPhone (portrait) : largeur, hauteur en points, densité.
SPLASH = [(440, 956, 3), (402, 874, 3), (430, 932, 3), (393, 852, 3), (390, 844, 3), (375, 812, 3), (414, 896, 2), (375, 667, 2)]
for w, h, r in SPLASH:
    W, H = w * r, h * r
    scene(W, H, W * 0.3, 0.45).convert('RGB').save(os.path.join(OUT, f'splash-{W}x{H}.png'), optimize=True)
print('icônes générées')
