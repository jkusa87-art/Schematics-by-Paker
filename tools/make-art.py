"""Ikona i grafiki instalatora w stylu rodziny Paker (potrzebuje rsvg-convert i Pillow)."""
import os, subprocess, io
from PIL import Image, ImageDraw, ImageFont
R = os.path.join(os.path.dirname(__file__), '..')
P = [(112, 256), (196, 256), (214, 212), (240, 300), (266, 212), (292, 300), (312, 256), (400, 256)]
def svg(t=None):
    legs = ''.join(f'<path d="M{x} 132V94M{x} 380V418"/>' for x in (190, 256, 322))
    dot = ''
    if t is not None: x, y = P[t]; dot = f'<circle cx="{x}" cy="{y}" r="17" fill="#fff3e0" stroke="none" filter="url(#g)"/><circle cx="{x}" cy="{y}" r="13" fill="#fff" stroke="none"/>'
    g = f'<rect x="138" y="138" width="236" height="236" rx="20"/>{legs}<path d="M' + 'L'.join(f'{a} {b}' for a, b in P) + '" stroke-linejoin="round"/>'
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs>
<linearGradient id="t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#39393d"/><stop offset="1" stop-color="#1d1d1f"/></linearGradient>
<linearGradient id="o" x1="0" y1="80" x2="0" y2="430" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#ff9a45"/><stop offset="1" stop-color="#f07020"/></linearGradient>
<filter id="g" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="8"/></filter><filter id="s" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="7"/></filter></defs>
<rect x="42" y="50" width="428" height="426" rx="84" fill="#000" opacity=".38" filter="url(#s)"/><rect x="42" y="42" width="428" height="428" rx="84" fill="url(#t)" stroke="#57575c" stroke-width="3"/>
<g fill="none" stroke="url(#o)" stroke-width="17" stroke-linecap="round"><g filter="url(#g)" opacity=".6">{g}</g>{g}</g>{dot}</svg>'''
def png(s, n): return Image.open(io.BytesIO(subprocess.run(['rsvg-convert', '-w', str(n), '-h', str(n)], input=s.encode(), stdout=subprocess.PIPE, check=True).stdout)).convert('RGBA')
if __name__ == '__main__':
    os.makedirs(f'{R}/art', exist_ok=True); open(f'{R}/art/icon.svg', 'w').write(svg())
    ic = png(svg(), 512)
    for p in ('shared/icon.png', 'desktop/icon.png', 'ikona-dla-strony.png', 'android/app/src/main/res/drawable/ic_launcher.png'): ic.save(f'{R}/{p}')
    for p in ('desktop/build/icon.ico', 'desktop/installer/icon.ico'): png(svg(), 256).save(f'{R}/{p}', sizes=[(n, n) for n in (16, 24, 32, 48, 64, 128, 256)])
    F = '/usr/share/fonts/truetype/dejavu/DejaVuSans%s.ttf'
    W, H = 328, 628
    def welcome(t):
        o = Image.new('RGB', (W, H)); d = ImageDraw.Draw(o); a, b = (27, 115, 232), (8, 50, 145)
        for y in range(H): d.line([(0, y), (W, y)], fill=tuple(round(a[i] + (b[i] - a[i]) * y / H) for i in range(3)))
        i = png(svg(t), 252); o.paste(i, (W // 2 - 126, 52), i)
        def tx(y, s, n, bold=''): f = ImageFont.truetype(F % bold, n); d.text((W / 2, y), s, font=f, fill='white', anchor='mm')
        tx(360, 'Schematics', 34, '-Bold'); tx(411, 'by Paker', 22); d.line([(124, 450), (204, 450)], fill='white'); tx(490, 'schemat i płyta', 17); tx(520, 'w jednym oknie', 17); return o
    for k, t in enumerate((0, 2, 5, 7)): welcome(t).save(f'{R}/desktop/installer/welcome-{k+1}.bmp')
    welcome(None).save(f'{R}/desktop/installer/welcome.bmp')
    h = Image.new('RGB', (300, 114), 'white'); i = png(svg(), 98); h.paste(i, (191, 8), i); h.save(f'{R}/desktop/installer/header.bmp')
