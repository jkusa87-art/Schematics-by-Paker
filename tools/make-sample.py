"""Tworzy przykład dołączany do programu: wymyśloną płytkę (BRD) i jej schemat (PDF)."""
import math, os
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A3, landscape
OUT = os.path.join(os.path.dirname(__file__), '..', 'shared')
parts = []  # (nazwa, strona 1/2, [(x, y, siec)], opis)
def add(n, s, pins, d=''): parts.append((n, s, pins, d))
def two(n, s, x, y, a, b, d='', L=36, vert=False):
    h = L // 2; add(n, s, [(x, y - h, a), (x, y + h, b)] if vert else [(x - h, y, a), (x + h, y, b)], d)
def quad(n, s, cx, cy, side, pitch, nets, d):
    k = len(nets) // 4; r = side // 2; p = []
    for i, net in enumerate(nets):
        q, j = divmod(i, k); o = int((j - (k - 1) / 2) * pitch)
        x, y = [(-r, -o), (o, -r), (r, o), (-o, r)][q]; p.append((cx + x, cy + y, net))
    add(n, s, p, d)
def bga(n, s, cx, cy, c, r, pitch, f, d):
    add(n, s, [(int(cx + (i - (c - 1) / 2) * pitch), int(cy + ((r - 1) / 2 - j) * pitch), f(i, j)) for j in range(r) for i in range(c)], d)

add('PJ1', 1, [(150, 2300, 'DC_IN'), (150, 2200, 'DC_IN'), (150, 2100, 'GND'), (150, 2000, 'GND'), (250, 2350, 'GND'), (250, 1950, 'GND')], 'DC jack')
add('PQ1', 1, [(480, 2290, 'DC_IN'), (530, 2290, 'DC_IN'), (580, 2290, 'DC_IN'), (630, 2290, 'ACDRV'), (630, 2090, '+VIN'), (580, 2090, '+VIN'), (530, 2090, '+VIN'), (480, 2090, '+VIN')], 'P-MOS')
CH = ['ACN','ACP','ACDRV','ACOK','ACDET','IOUT','SMB_DATA','SMB_CLK','ILIM','GND','GND','BATDRV','SRN','SRP','GND','REGN','LG_CHG','PHASE_CHG','HG_CHG','BST_CHG']
quad('PU1', 1, 900, 2180, 150, 26, CH, 'charger')
two('PR1', 1, 480, 1940, '+VIN', 'ACN', '10m', 90); two('PC1', 1, 720, 2400, '+VIN', 'GND', '10u', 60, True); two('PC2', 1, 800, 2400, '+VIN', 'GND', '10u', 60, True)
two('PC3', 1, 1060, 2300, 'BST_CHG', 'PHASE_CHG', '47n'); two('PR2', 1, 1060, 2060, 'ACDET', 'GND', '66.5k'); two('PR3', 1, 1060, 2000, '+VIN', 'ACDET', '432k'); two('PC4', 1, 1060, 2240, 'REGN', 'GND', '1u')
add('PQ2', 1, [(1230, 2330, 'HG_CHG'), (1230, 2270, '+VIN'), (1330, 2300, 'PHASE_CHG')], 'N-MOS'); add('PQ3', 1, [(1230, 2190, 'LG_CHG'), (1230, 2130, 'GND'), (1330, 2160, 'PHASE_CHG')], 'N-MOS')
two('PL1', 1, 1560, 2230, 'PHASE_CHG', 'SRP', '4.7uH', 190); two('PR4', 1, 1760, 2230, 'SRP', '+VBAT', '10m', 90)
add('BAT1', 1, [(1950 + i * 60, 2380, n) for i, n in enumerate(['+VBAT', '+VBAT', 'SMB_CLK', 'SMB_DATA', 'BAT_PRS#', 'GND', 'GND'])], 'battery')
SY = ['GND','CS1','3V_FB','3V_PG','3V_EN','PHASE_3V','BST_3V','HG_3V','LG_3V','+3VL','+5VL','+VIN','LG_5V','HG_5V','BST_5V','PHASE_5V','5V_EN','5V_PG','5V_FB','CS2']
quad('PU2', 1, 620, 1420, 150, 26, SY, '3V/5V')
two('PL2', 1, 980, 1560, 'PHASE_5V', '+5VALW', '3.3uH', 170); two('PL3', 1, 980, 1260, 'PHASE_3V', '+3VALW', '3.3uH', 170)
for i in range(4): two(f'PC{10+i}', 1, 1160 + i * 50, 1560, '+5VALW', 'GND', '22u', 56, True); two(f'PC{20+i}', 1, 1160 + i * 50, 1260, '+3VALW', 'GND', '22u', 56, True)
two('PR10', 1, 760, 1640, '+5VALW', '5V_FB', '30k'); two('PR11', 1, 760, 1700, '5V_FB', 'GND', '19.6k'); two('PR12', 1, 760, 1180, '+3VALW', '3V_FB', '13k'); two('PR13', 1, 760, 1120, '3V_FB', 'GND', '19.6k')
def cpu(i, j):
    if 6 <= i <= 15 and 6 <= j <= 13: return 'VCORE' if (i + j) % 2 else 'GND'
    k = i * 7 + j * 3
    if k % 5 == 0: return 'GND'
    if j < 2 and i < 16: return f'DDR_DQ{j*16+i}'
    if i > 19 and j < 12: return f'PCIE_TX{j}+' if i == 20 else f'PCIE_TX{j}-'
    if (i, j) in SIG: return SIG[(i, j)]
    return '+3VALW' if k % 17 == 0 else '+1.05V' if k % 13 == 0 else 'NC'
SIG = {(0, 14): 'SPI_CLK', (0, 16): 'SPI_CS#', (1, 15): 'SPI_MISO', (1, 17): 'SPI_MOSI', (2, 18): 'PLT_RST#', (4, 18): 'SLP_S3#', (3, 17): 'SMB_CLK', (5, 17): 'SMB_DATA', (7, 18): 'PWRBTN#'}
bga('U1', 1, 2080, 1420, 22, 20, 32, cpu, 'CPU')
add('U2', 1, [(1560 + i * 50, 720, n) for i, n in enumerate(['SPI_CS#', 'SPI_MISO', '+3V_SPI', 'GND'])] + [(1710 - i * 50, 930, n) for i, n in enumerate(['SPI_MOSI', 'SPI_CLK', '+3V_SPI', '+3V_SPI'])], '25Q128 BIOS')
two('R20', 1, 1420, 930, '+3VALW', '+3V_SPI', '0'); two('C30', 1, 1420, 870, '+3V_SPI', 'GND', '100n')
EC = ['PWRBTN#','SLP_S3#','PLT_RST#','ACOK','3V_EN','5V_EN','3V_PG','5V_PG','SMB_CLK','SMB_DATA','BAT_PRS#','GND','LID_SW#','+3VL','SPI_CLK','SPI_CS#','SPI_MISO','SPI_MOSI','FAN_PWM','FAN_TACH','KSO0','KSO1','KSI0','KSI1','GND','+3VL','NC','NC','VCORE_EN','PWR_LED#','CAPS_LED#','GND']
quad('U3', 1, 900, 700, 260, 30, EC, 'EC'); two('C31', 1, 1090, 560, '+3VL', 'GND', '100n'); two('R21', 1, 700, 520, '+3VL', 'PWRBTN#', '100k'); two('R22', 1, 700, 580, '+3VL', 'LID_SW#', '100k')
add('J1', 1, [(300 + i * 40, 200, n) for i, n in enumerate(['PWRBTN#', 'LID_SW#', 'PWR_LED#', 'GND', '+3VL', 'KSO0', 'KSO1', 'KSI0', 'KSI1', 'CAPS_LED#'])], 'keyboard')
add('J2', 1, [(2300, 300 + i * 50, n) for i, n in enumerate(['+5VALW', 'FAN_PWM', 'FAN_TACH', 'GND'])], 'fan')
for i in range(24): two(f'C{100+i}', 2, 1860 + (i % 8) * 60, 1300 + (i // 8) * 110, 'VCORE', 'GND', '22u', 50, True)
for i in range(12): two(f'C{140+i}', 2, 1880 + i * 38, 1680, '+1.05V' if i % 2 else '+3VALW', 'GND', '1u', 32, True)
add('PU3', 2, [(1500 + i * 40, 1250, n) for i, n in enumerate(['VCORE_EN', '+5VALW', 'CSP', 'CSN', 'GND'])] + [(1660 - i * 40, 1420, n) for i, n in enumerate(['LG_VC', 'PHASE_VC', 'HG_VC', 'BST_VC', '+VIN'])], 'VCORE')
two('PL4', 2, 1560, 1620, 'PHASE_VC', 'VCORE', '0.22uH', 200); two('PC30', 2, 1380, 1330, '+VIN', 'GND', '10u', 60, True)
nails = []; seen = set()
for n, s, ps, d in parts:
    for x, y, net in ps:
        if net not in seen and net not in ('NC',): seen.add(net); nails.append((len(nails) + 1, x + (70 if s == 1 else -70), y + 47, 2, net))
fmt = [(0, 0), (2500, 0), (2500, 2500), (1750, 2500), (1750, 2620), (0, 2620), (0, 0)]
npins = sum(len(p[2]) for p in parts); L = ['str_length: ', '0', 'var_data:', f'{len(fmt)} {len(parts)} {npins} {len(nails)}', 'Format:'] + [f'{x} {y}' for x, y in fmt] + ['Parts:']
c = 0
for n, s, ps, d in parts: c += len(ps); L.append(f'{n} {5 if s == 1 else 10} {c}')
L.append('Pins:')
for i, (n, s, ps, d) in enumerate(parts): L += [f'{x} {y} -99 {i+1} {net}' for x, y, net in ps]
L.append('Nails:'); L += [f'{a} {x} {y} {s} {n}' for a, x, y, s, n in nails]
open(os.path.join(OUT, 'sample-board.brd'), 'w', newline='').write('\r\n'.join(L) + '\r\n')

P = {n: (s, ps, d) for n, s, ps, d in parts}
W, H = landscape(A3); cv = canvas.Canvas(os.path.join(OUT, 'sample-schematic.pdf'), pagesize=(W, H), invariant=1); cv.setTitle('Sample schematic'); cv.setAuthor('Schematics by Paker')
page = [0]
def start(title):
    page[0] += 1; cv.bookmarkPage(f'p{page[0]}'); cv.addOutlineEntry(title, f'p{page[0]}'); cv.setStrokeColorRGB(.25, .25, .3); cv.setLineWidth(1); cv.rect(24, 24, W - 48, H - 48)
    cv.rect(W - 324, 24, 300, 54); cv.setFont('Helvetica-Bold', 12); cv.setFillColorRGB(.1, .1, .2); cv.drawString(W - 314, 58, title); cv.setFont('Helvetica', 8); cv.drawString(W - 314, 40, f'SAMPLE BOARD   Sheet {page[0]} of 4')
def net(x, y, s, right=True):
    cv.setFont('Helvetica', 7.5); cv.setFillColorRGB(*((.65, .1, .1) if s[0] == '+' or s == 'VCORE' else (.25, .25, .25) if s in ('GND', 'NC') else (.1, .25, .6)))
    (cv.drawString if right else cv.drawRightString)(x, y - 2.6, s)
def ic(n, x, y, w=120, names=None):
    s, ps, d = P[n]; k = (len(ps) + 1) // 2; h = k * 13 + 12; cv.setStrokeColorRGB(.55, .1, .1); cv.setLineWidth(1.1); cv.setFillColorRGB(1, .985, .9); cv.rect(x, y - h, w, h, fill=1); cv.setFillColorRGB(.1, .1, .1); cv.setFont('Helvetica-Bold', 10); cv.drawString(x, y + 14, n); cv.setFont('Helvetica', 8); cv.drawString(x, y + 4, d); cv.setLineWidth(.7); cv.setStrokeColorRGB(.1, .4, .15)
    for i, (_, _, nt) in enumerate(ps):
        r = i >= k; yy = y - 12 - (i % k if not r else i - k) * 13; x0 = x + w if r else x; cv.line(x0, yy, x0 + (26 if r else -26), yy); net(x0 + (29 if r else -29), yy, nt, r); cv.setFont('Helvetica', 6); cv.setFillColorRGB(.4, .4, .4); (cv.drawString if r else cv.drawRightString)(x0 + (3 if r else -3), yy + 1.6, str(i + 1))
def rc(n, x, y):
    s, ps, d = P[n]; cv.setStrokeColorRGB(.1, .4, .15); cv.setLineWidth(.9); cv.line(x, y, x + 18, y); cv.line(x + 52, y, x + 70, y); q = n.lstrip('P')[0]; cv.setStrokeColorRGB(.55, .1, .1)
    if q == 'C': cv.line(x + 18, y, x + 32, y); cv.line(x + 32, y - 8, x + 32, y + 8); cv.line(x + 38, y - 8, x + 38, y + 8); cv.line(x + 38, y, x + 52, y)
    elif q == 'L': [cv.arc(x + 18 + i * 8.5, y - 4.2, x + 26.5 + i * 8.5, y + 4.2, 0, 180) for i in range(4)]
    else: cv.rect(x + 18, y - 4.5, 34, 9)
    cv.setFillColorRGB(.1, .1, .1); cv.setFont('Helvetica-Bold', 7.5); cv.drawString(x + 18, y + 11, n); cv.setFont('Helvetica', 7); cv.drawString(x + 18, y - 16, d); net(x - 3, y, ps[0][2], False); net(x + 73, y, ps[1][2])
def grid(ns, x, y, cols=3, dx=200, dy=46):
    for i, n in enumerate(ns): rc(n, x + (i % cols) * dx, y - (i // cols) * dy)
start('Charger'); ic('PJ1', 130, H - 90); ic('PQ1', 400, H - 90); ic('PU1', 130, H - 270, 150); ic('PQ2', 500, H - 270, 80); ic('PQ3', 500, H - 350, 80); ic('BAT1', 820, H - 90)
grid(['PR1', 'PC1', 'PC2', 'PC3', 'PR2', 'PR3', 'PC4', 'PL1', 'PR4'], 500, H - 470); cv.showPage()
start('3V / 5V system power'); ic('PU2', 150, H - 100, 150); grid(['PL2', 'PL3', 'PR10', 'PR11', 'PR12', 'PR13'] + [f'PC{i}' for i in (10, 11, 12, 13, 20, 21, 22, 23)], 500, H - 110); cv.showPage()
start('EC, BIOS, connectors'); ic('U3', 150, H - 90, 150); ic('U2', 560, H - 90, 110); ic('J1', 560, H - 210); ic('J2', 860, H - 210); grid(['R20', 'C30', 'C31', 'R21', 'R22'], 560, H - 370); cv.showPage()
start('CPU and VCORE'); ic('PU3', 150, H - 90); rc('PL4', 480, H - 110); rc('PC30', 480, H - 160)
s, ps, d = P['U1']; x0, y0 = 700, H - 90; sig = [(f'{"ABCDEFGHJKLMNPRTUVWY"[i // 22]}{i % 22 + 1}', nt) for i, (_, _, nt) in enumerate(ps) if nt in SIG.values() or nt.startswith('DDR') or nt.startswith('PCIE')]
rows = 30; cv.setFillColorRGB(.1, .1, .1); cv.setFont('Helvetica-Bold', 10); cv.drawString(x0, y0 + 6, 'U1'); cv.setFont('Helvetica', 8); cv.drawString(x0 + 20, y0 + 6, d); cv.setStrokeColorRGB(.55, .1, .1); cv.setFillColorRGB(1, .985, .9); cv.rect(x0, y0 - rows * 13 - 8, 210, rows * 13 + 8, fill=1)
for i, (b, nt) in enumerate(sig[:rows * 2]):
    r = i >= rows; yy = y0 - 12 - (i % rows) * 13; xx = x0 + 210 if r else x0; cv.setStrokeColorRGB(.1, .4, .15); cv.line(xx, yy, xx + (24 if r else -24), yy); net(xx + (27 if r else -27), yy, nt, r); cv.setFont('Helvetica', 6.5); cv.setFillColorRGB(.4, .4, .4); (cv.drawRightString if r else cv.drawString)(xx + (-4 if r else 4), yy - 2, b)
grid([f'C{100+i}' for i in range(12)] + [f'C{140+i}' for i in range(6)], 110, H - 330, 3, 170, 44); cv.showPage(); cv.save()
print(len(parts), 'elementów', npins, 'nóżek')
