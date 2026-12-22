/* Rozpoznanie układu: rola po sieciach dookoła (pewne, liczone z płyty) + podpowiedź po oznaczeniu (wpisanym). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(typeof require === 'function' ? require('./repair.js') : null);
  else root.PakerIdent = factory(root.PakerRepair);
})(typeof self !== 'undefined' ? self : this, function (R) {
  'use strict';
  const leaf = (k) => k.slice(k.lastIndexOf('/') + 1);
  function nets(p) { const s = new Set(); for (const q of p.pins || []) { if (q.nc || !q.net) continue; const k = q.net.toUpperCase(); if (/^(GND|AGND|DGND|VSS|VSSA|NC|TP\d|DNP|OPEN)$/.test(leaf(k))) continue; s.add(k); } return s; }
  const has = (S, re) => { for (const k of S) if (re.test(k) || re.test(leaf(k))) return true; return false; };
  const hit = (S, re) => { const o = []; for (const k of S) if (re.test(k) || re.test(leaf(k))) o.push(leaf(k)); return [...new Set(o)]; };

  /* kolejność od najbardziej swoistych; test(S=sieci, n=liczba nóżek) */
  const ROLES = [
    { id: 'ec', big: 1, t: (S) => has(S, /KS[IO]\d|KSO\d|PM_PWRBTN#|LPC_(LAD|FRAME|AD\d)|ESPI_|KBRST#|A20GATE|EC_SMD|SMC_|SUSB_EC#|TP_?DATA/),
      r: ['Kontroler klawiatury (KBC/EC)', 'Keyboard controller (EC/KBC)'], spot: ['Setki nóżek, przy nim kwarc 32 kHz, linie klawiatury KSI/KSO, LPC lub eSPI do chipsetu, SMBus do baterii.', 'Hundreds of pins, a 32 kHz crystal, KSI/KSO keyboard lines, LPC or eSPI to the chipset, SMBus to the battery.'], chips: ['ENE KB9012/9016/9022', 'ITE IT8586/IT8987', 'Nuvoton NPCE/NPCX'] },
    { id: 'pch', big: 1, t: (S) => has(S, /SLP_S[345]#|RSMRST#|PLT_?RST#|PCH_|SUSCLK|DRAMPWROK|PM_SLP|CLKOUT_|SATA\w*_(TX|RX)|USB\d*_(DP|DN|OC)/),
      r: ['Mostek / chipset (PCH, FCH)', 'Chipset (PCH, FCH)'], spot: ['Duży BGA przy kości BIOS, wyprowadza SLP_S3/S4, RSMRST#, PLT_RST#, obsługuje SATA, USB, LPC.', 'A large BGA near the BIOS chip; it drives SLP_S3/S4, RSMRST#, PLT_RST#, and handles SATA, USB, LPC.'], chips: ['Intel PCH', 'AMD FCH'] },
    { id: 'cpu', big: 1, t: (S) => has(S, /VCC_?CORE|VCCSA|VCCIO|VCCGT|VNNAON|H_[A-Z]{2,}|FDI_|DMI_|SA_DDR|CPU_VID/) && has(S, /DDR|DRAM|SODIMM|MEM/),
      r: ['Procesor', 'CPU'], spot: ['Największy układ, zasilany z VCORE/VCCSA/VCCIO, prowadzi pamięć RAM i magistrale H_/DMI.', 'The largest chip, powered from VCORE/VCCSA/VCCIO, drives the RAM and the H_/DMI buses.'], chips: [] },
    { id: 'gpu', big: 1, t: (S) => has(S, /NVVDD|FBVDDQ|VGFX_?CORE|GPU_?CORE|GDDR|TMDS|DP_?AUX|VPU/),
      r: ['Karta grafiki (GPU)', 'GPU'], spot: ['Zasilany z osobnej przetwornicy (NVVDD/VGFX), obok pamięć VRAM, często układ wadliwy.', 'Powered from its own converter (NVVDD/VGFX), with VRAM beside it; often a faulty chip.'], chips: [] },
    { id: 'charger', n: 44, t: (S, n) => n >= 10 && ((has(S, R.N.main) && has(S, /BATT|VBAT(?!A)|\bPACK\b|CELL|\bVMB\b|SMB.*BAT/)) || has(S, /ACN|ACP|CSS[PN]|CSI[PN]|CSO[PN]|SR[NP]\b|ACDRV|BGATE|ACFET|BATFET|CMSRC|\bLEARN\b|ICL\b|IBAT|VREF_CHG/)),
      r: ['Układ ładowania baterii (charger)', 'Battery charger'], spot: ['Przy gnieździe zasilacza: rezystor pomiarowy w głównej gałęzi, dwa duże mosfety (ACFET/BATFET), SMBus do KBC.', 'Near the power jack: a sense resistor in the main rail, two large mosfets (ACFET/BATFET), SMBus to the EC.'], chips: ['TI bq24725/35/45', 'TI bq24780S', 'Intersil ISL6259/9237/9238', 'Maxim MAX17435/8724'] },
    { id: 'main35', n: 60, t: (S) => has(S, /\+?3V(ALW|S|L|PCU|_?S5|LP)|VREG3|V3P3|LDO_?3/) && has(S, /\+?5V(ALW|S|PCU|_?S5|LP)|VREG5|V5P0|LDO_?5/),
      r: ['Przetwornica główna 3/5 V', 'Main 3/5 V converter'], spot: ['Dwie cewki dające 3,3 V i 5 V, wbudowany stabilizator (VREG/LDO) do zasilania KBC, sygnały EN z KBC.', 'Two coils making 3.3 V and 5 V, a built-in regulator (VREG/LDO) for the EC, EN signals from the EC.'], chips: ['Richtek RT8205/8206', 'TI TPS51125', 'O2Micro OZ8681', 'Intersil ISL6237', 'uPI uP6103'] },
    { id: 'cpuvrm', n: 60, t: (S) => has(S, R.N.core) && has(S, /SVC\b|SVD\b|SVT\b|VID\d|H_VID|IMVP|VR_ON|VCC?SENSE|CSID|VRHOT/),
      r: ['Przetwornica procesora (VRM)', 'CPU converter (VRM)'], spot: ['Wiele faz (cewki, dolne i górne klucze), magistrala SVID do procesora, załączana sygnałem VR_ON.', 'Multiple phases (coils, high/low-side mosfets), SVID bus to the CPU, enabled by VR_ON.'], chips: ['Intersil ISL62xx', 'Richtek RT3606/3607', 'onsemi NCP81xx'] },
    { id: 'gpuvrm', n: 60, t: (S) => has(S, /VGFX|VGPU|NVVDD|GFX_?CORE|GPU_?CORE|VDDC/) && has(S, /PWM|PHASE|\bBOOT\b|SW\d|LX|UGATE|LGATE/),
      r: ['Przetwornica grafiki', 'GPU converter'], spot: ['Jak VRM procesora, ale zasila GPU (VGFX/NVVDD); w płytach z dwiema grafikami bywa wyłączana.', 'Like the CPU VRM but feeds the GPU (VGFX/NVVDD); switched off on boards with two graphics.'], chips: ['Richtek RT3663', 'onsemi NCP81xx', 'uPI uP9512'] },
    { id: 'ramvrm', n: 24, t: (S) => has(S, /VDDQ|\+?VTT|VDDR|VPP_?MEM|1\.35V|1\.2V_?DDR|0\.75V|1\.5V_?DDR/) && has(S, /VTTREF|VREFDQ|DDR|MEM|VLDO/),
      r: ['Przetwornica pamięci RAM', 'RAM converter'], spot: ['Daje napięcie pamięci (1,2/1,35/1,5 V) i VTT = połowa tego, z napięciem odniesienia VTTREF.', 'Makes the memory voltage (1.2/1.35/1.5 V) and VTT at half of it, with a VTTREF reference.'], chips: ['Richtek RT8111/8116', 'TI TPS51200', 'uPI uP1587'] },
    { id: 'backlight', n: 20, t: (S) => has(S, /BKLT|BKL_|\bBL_|LED.*(EN|PWM|VDD|DRV)|VLED|LED_?VCC|INV_?(PWM|EN)|BKOFF/),
      r: ['Podświetlenie matrycy', 'Panel backlight'], spot: ['Przetwornica podbijająca napięcie do diod LED matrycy; sygnały BL_EN i PWM z grafiki lub KBC.', 'A boost converter for the panel LEDs; BL_EN and PWM signals from the graphics or the EC.'], chips: ['TI TPS6116x', 'MPS MP3389', 'Richtek RT8561', 'O2Micro OZ'] },
    { id: 'audio', n: 64, t: (S) => has(S, /HDA_|AZ_|HDAUDIO|SPK[LR]?_|\bHP_?(OUT|L|R|DET)|CLASSD|MICBIAS|SPDIF|AMP_?(OUT|IN)/),
      r: ['Kodek lub wzmacniacz audio', 'Audio codec or amplifier'], spot: ['Przy gnieździe słuchawek; magistrala HDA do chipsetu, wyjścia na głośniki, sygnał wykrycia słuchawek.', 'Near the headphone jack; HDA bus to the chipset, speaker outputs, a headphone-detect signal.'], chips: ['Realtek ALC25x/26x/32x', 'wzmacniacz: TI/Realtek'] },
    { id: 'lan', n: 64, t: (S) => has(S, /\bLAN\b|MDI[0-3]?[+-]?|RJ45|ETH_|GBE_|RGMII|MAC_|PHY_/),
      r: ['Układ sieci przewodowej (LAN)', 'Wired LAN chip'], spot: ['Przy gnieździe RJ45 i transformatorze; linie MDI do gniazda, zasilanie często przez osobny LDO.', 'Near the RJ45 jack and its transformer; MDI lines to the jack, usually its own LDO supply.'], chips: ['Realtek RTL811x', 'Intel I21x'] },
    { id: 'usbsw', n: 8, t: (S) => has(S, /USB.*(VCC|VBUS|EN|PWR)|\bVBUS\b|5V_?USB|OTG_?VBUS/),
      r: ['Włącznik zasilania USB', 'USB power switch'], spot: ['Mała kostka podająca 5 V na gniazdo USB, z sygnałem EN i zabezpieczeniem nadprądowym (flag).', 'A small chip feeding 5 V to a USB port, with an EN signal and overcurrent flag.'], chips: ['AP22xx', 'TI TPS2051', 'Richtek RT9701', 'Silergy SY6280'] },
    { id: 'loadsw', n: 8, t: (S) => has(S, /_?EN\b|ENABLE/) && has(S, /^\+?\d|^\+?V|VS$|ALW|RUN|SUS|_PWR/),
      r: ['Włącznik zasilania (klucz)', 'Load switch'], spot: ['Tranzystor lub kostka podająca gałąź po sygnale EN; wejście i wyjście mają to samo napięcie.', 'A transistor or chip passing a rail on an EN signal; input and output share the same voltage.'], chips: [] },
    { id: 'ldo', n: 8, t: (S) => S.size >= 2, r: ['Stabilizator liniowy (LDO)', 'Linear regulator (LDO)'], spot: ['Mała kostka: wejście wyższe niż wyjście, bez cewki; daje stałe napięcie pomocnicze.', 'A small chip: input higher than output, no coil; provides a fixed auxiliary voltage.'], chips: [] },
  ];

  function role(p, b) {
    if (!p || !p.pins || p.pins.length < 3) return null; const S = nets(p), n = p.pins.length; if (!S.size) return null; const big = n > 60;
    for (const z of ROLES) { if (big ? !z.big : z.big) continue; if (!big && z.n && n > z.n) continue; if (!z.t(S, n)) continue; const why = hit(S, z.id === 'charger' ? /BATT|VBAT(?!A)|ACN|ACP|CSS|SR[NP]\b|B\+|VIN|DCIN|PWR_SRC/ : z.id === 'main35' ? /3V|5V|VREG/ : z.id === 'cpuvrm' ? R.N.core : /./).filter((x) => !/^(EN|PWM|BOOT)$/.test(x)).slice(0, 5); return { id: z.id, r: z.r, spot: z.spot, chips: z.chips || [], why }; }
    return null;
  }

  /* podpowiedź po wpisanym oznaczeniu – materiał pomocniczy, zawsze sprawdź z datasheetem */
  const MARK = [
    ['bq24725 bq24735 bq24745 bq24707 24725 24735', 'TI bq247xx', ['ładowarka baterii', 'battery charger']],
    ['bq24780s bq24780 24780 bq780', 'TI bq24780S', ['ładowarka baterii (SMBus)', 'battery charger (SMBus)']],
    ['isl6259 isl9237 isl9238 isl9241 6259 9238', 'Intersil ISL62xx/92xx', ['ładowarka baterii', 'battery charger']],
    ['max17435 max8724 max1535 max8731 17435', 'Maxim MAX17435/8724', ['ładowarka baterii', 'battery charger']],
    ['rt8205 rt8206 rt8207 8205l 8206b', 'Richtek RT8205/8206', ['przetwornica główna 3/5 V', 'main 3/5 V converter'], ['Uwaga: samo „8205” na małej obudowie SOT23-6 to zwykle podwójny MOSFET, nie ten sterownik.', 'Note: a bare “8205” on a tiny SOT23-6 is usually a dual MOSFET, not this controller.']],
    ['tps51125 51125 tps51124', 'TI TPS51125', ['przetwornica główna 3/5 V', 'main 3/5 V converter']],
    ['oz8681 8681 oz8603', 'O2Micro OZ8681', ['przetwornica główna 3/5 V', 'main 3/5 V converter']],
    ['isl6237 6237', 'Intersil ISL6237', ['przetwornica główna 3/5 V', 'main 3/5 V converter']],
    ['isl6265 isl62776 isl95870 rt3606 rt3607 3606 ncp81101', 'VRM procesora', ['przetwornica procesora (VRM)', 'CPU converter (VRM)']],
    ['kb9012 kb9016 kb9022 9012 9016', 'ENE KB901x/902x', ['kontroler klawiatury (KBC/EC)', 'keyboard controller (EC)'], ['Ma własną pamięć – po wymianie trzeba zaprogramować.', 'Has its own memory – program it after replacing.']],
    ['it8586 it8987 it8528 8586 8987', 'ITE IT85xx/IT89xx', ['kontroler klawiatury (KBC/EC)', 'keyboard controller (EC)']],
    ['npce npcx npce388 npce985', 'Nuvoton NPCE/NPCX', ['kontroler klawiatury (KBC/EC)', 'keyboard controller (EC)']],
    ['rt8111 rt8116 tps51200 up1587 ddr vtt', 'przetwornica pamięci', ['przetwornica pamięci RAM', 'RAM converter']],
    ['alc255 alc256 alc269 alc3234 alc3236 realtek', 'Realtek ALC', ['kodek audio', 'audio codec']],
    ['rtl8111 rtl8168 rtl8411 8111', 'Realtek RTL811x', ['układ sieci LAN', 'wired LAN chip']],
    ['ap2281 tps2051 rt9701 sy6280 slg59', 'włącznik USB', ['włącznik zasilania USB', 'USB power switch']],
    ['8205 8205a aon 4407 4435 4421 ao mosfet', 'podwójny MOSFET (klucz)', ['tranzystor, nie sterownik', 'transistor, not a controller'], ['Kod na małej obudowie to MOSFET. Sprawdź nóżki: dwa klucze wejściowe ładowarki albo klucz gałęzi.', 'A code on a tiny package is a MOSFET. Check the pins: the charger input mosfets or a rail switch.']],
  ];
  function search(q) { q = String(q || '').toLowerCase().replace(/[\s_-]/g, ''); if (q.length < 2) return []; return MARK.filter((m) => m[0].replace(/[\s_-]/g, ' ').split(' ').some((t) => t && (t.includes(q) || q.includes(t)))).slice(0, 8); }
  return { role, search, ROLES, MARK };
});
