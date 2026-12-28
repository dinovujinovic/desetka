#!/usr/bin/env python3
"""Slaže tri verzije filma: izvornu glazbu, zvučne efekte i ishodišne HTML datoteke. Treba samo numpy.
Vremena scena mijenjaju se u VERZIJE; adresa igre je u compositions/kraj.html. Pokretanje: python3 alati/napravi.py"""
import os, re, wave, json
import numpy as np
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../project')
SR, DOBA = 48000, .4  # 150 BPM: jedna doba je točno 12 sličica
# Scena i trajanje u sekundama (cijele dobe drže rez na ritmu).
VERZIJE = {
    'index': ('35 s', [('hook', 3.2), ('logo', 3.2), ('kviz', 8), ('bodovi', 3.2), ('ljestvica', 3.2), ('hangar', 4.8), ('sutra', 3.2), ('kraj', 6.4)]),
    'reels-15': ('15 s', [('hook', 2.8), ('logo', 2), ('kviz', 4.4), ('bodovi', 2.8), ('kraj', 3)]),
    'reels-20': ('20 s', [('sutra', 3.2), ('kviz', 4.4), ('ljestvica', 2.8), ('hangar', 4.8), ('kraj', 4.8)]),
}
BOJA = {'hook': '#090b1c', 'logo': '#090b1c', 'kviz': '#5a35c9', 'bodovi': '#0e1330', 'ljestvica': '#5a35c9', 'hangar': '#32e6dc', 'sutra': '#35208a', 'kraj': '#090b1c'}
R = np.random.default_rng(10)

def hz(n): return 440 * 2 ** ((n - 69) / 12)
def vrijeme(d): return np.arange(int(d * SR)) / SR
def rub(x, a=.002, r=.004):
    n = len(x); i, o = min(n, int(a * SR)), min(n, int(r * SR)); x[:i] *= np.linspace(0, 1, i); x[n - o:] *= np.linspace(1, 0, o); return x
def val(f, d, oblik='saw', svjetlo=5000):
    """Zbroj harmonika do granice svjetline: bez presavijanja i bez oštrih visokih tonova."""
    t = vrijeme(d); y = np.zeros_like(t)
    for k in range(1, max(2, int(min(svjetlo * 2, 15000) / f)) + 1):
        if oblik == 'square' and k % 2 == 0: continue
        if k > 60: break
        y += np.sin(2 * np.pi * f * k * t + k * .7) / k / (1 + (f * k / svjetlo) ** 4) ** .5
    return y * .6
def klizanje(a, b, d, oblik='sine', e=1.):
    t = vrijeme(d); f = a * (b / a) ** ((t / d) ** e); p = np.cumsum(f) / SR
    return np.sin(2 * np.pi * p) if oblik == 'sine' else sum(np.sin(2 * np.pi * p * k) / k * (f * k < 9000) for k in (range(1, 14) if oblik == 'saw' else range(1, 14, 2))) * .6
def pojas(x, lo, hi):
    F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(F / (1 + (f / hi) ** 6) ** .5 / (1 + (lo / np.maximum(f, 1)) ** 6) ** .5, len(x))
def sum_(d, lo, hi): return pojas(R.standard_normal(int(d * SR)), lo, hi)
def pad(d, k): return np.exp(-vrijeme(d) * k)

class Traka:
    def __init__(s, d): s.x = np.zeros((int(d * SR) + SR * 4, 2)); s.d = d
    def dodaj(s, t, y, g=1., pan=0.):
        i = int(round(t * SR)); y = np.asarray(y)[:len(s.x) - i]
        a = (pan + 1) * np.pi / 4; s.x[i:i + len(y), 0] += y * g * np.cos(a) * 1.41; s.x[i:i + len(y), 1] += y * g * np.sin(a) * 1.41
def odjek(x, dulj=1.6, g=.2):
    t = vrijeme(dulj); ir = np.stack([pojas(R.standard_normal(len(t)), 300, 6000) * np.exp(-t * 4.2 / dulj * 1.6) for _ in (0, 1)], 1); ir /= np.sqrt((ir ** 2).sum(0))
    n = 1 << int(np.ceil(np.log2(len(x) + len(ir)))); return x + g * np.fft.irfft(np.fft.rfft(x, n, axis=0) * np.fft.rfft(ir, n, axis=0), n, axis=0)[:len(x)]
def jeka(x, d=.3, g=.35):
    y = x.copy(); n = int(d * SR)
    for i in range(1, 4): y[n * i:] += (x[:-n * i] if i % 2 == 0 else x[:-n * i, ::-1]) * g ** i
    return y
def spremi(ime, x, d, vrh=.8, zasit=1.):
    x = x[:int(d * SR)]; x = np.tanh(x / np.abs(x).max() * zasit) / np.tanh(zasit) * vrh; n = min(len(x), int(.03 * SR)); x[-n:] *= np.linspace(1, 0, n)[:, None]
    with wave.open(f'{P}/assets/zvuk/{ime}.wav', 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x * 32767).astype('<i2').tobytes())

# --- Glazba: a-mol, Am F C G; svaka scena ima svoj sloj, pa jačina raste prema kraju ---
AK = [(45, [57, 60, 64, 69]), (41, [57, 60, 65, 69]), (48, [55, 60, 64, 67]), (43, [55, 59, 62, 67])]
MEL = [76, 0, 74, 72, 0, 74, 76, 79, 81, 0, 79, 76, 0, 72, 74, 76]
def kick(): return np.tanh(klizanje(190, 52, .24, e=.3) * pad(.24, 15) * 2) + np.pad(sum_(.02, 1500, 7000) * pad(.02, 200) * .5, (0, int(.24 * SR) - int(.02 * SR)))
def snare(): return sum_(.2, 900, 9000) * pad(.2, 24) * .55 + klizanje(260, 170, .2) * pad(.2, 26) * .6
def hat(d=.05): return sum_(d, 6500, 14000) * pad(d, 70 if d < .1 else 14) * .5
def udarac(): return np.tanh(klizanje(120, 32, 1.4, e=.3) * pad(1.4, 3) * 2) + np.pad(sum_(1, 200, 7000) * pad(1, 7) * .4, (0, int(.4 * SR)))[:int(1.4 * SR)]
def glazba(ime, scene):
    ukupno = sum(d for _, d in scene); bub, bas, syn, uk = (Traka(ukupno) for _ in range(4)); K, S, H, HO = kick(), snare(), hat(), hat(.18); udari = []
    def ritam(t0, a, b, jako=1, saSnare=True, saHat=True):
        for i in range(round(a / DOBA * 4), round(b / DOBA * 4)):
            t = t0 + i * DOBA / 4
            if i % 4 == 0: bub.dodaj(t, K, .95 * jako); udari.append(t)
            if saSnare and i % 8 == 4: bub.dodaj(t, S, .6 * jako)
            if saHat and i % 2 == 0: bub.dodaj(t, HO if i % 4 == 2 else H, .26 * jako, .25 if i % 4 else -.2)
            elif saHat and jako > .9: bub.dodaj(t, H, .12, -.35)
    def ak(t): return AK[int((t + 1e-6) / (DOBA * 4)) % 4]
    def basovi(t0, a, b, g=.5, sv=900):
        for i in range(round(a / DOBA * 2), round(b / DOBA * 2)):
            t = t0 + i * DOBA / 2; n = ak(t)[0] - 12 + (12 if i % 2 else 0); bas.dodaj(t, rub(val(hz(n), DOBA * .46, 'saw', sv * 1.8) * pad(DOBA * .46, 5)), g)
    def arp(t0, a, b, g=.2, okt=12, sv=4200):
        for i in range(round(a / DOBA * 4), round(b / DOBA * 4)):
            t = t0 + i * DOBA / 4; n = ak(t)[1][[0, 1, 2, 3, 2, 1, 3, 2][i % 8]] + okt; syn.dodaj(t, rub(val(hz(n), .11, 'square', sv) * pad(.11, 16)), g, .55 if i % 2 else -.55)
    def podloga(t0, a, b, g=.07, sv=2200):
        t = a
        while t < b - 1e-6:
            d = min(DOBA * 4 - ((t0 + t) % (DOBA * 4)), b - t); d = d if d > 1e-3 else DOBA * 4
            for j, n in enumerate(ak(t0 + t)[1]):
                for det in (-.07, .07): syn.dodaj(t0 + t, rub(val(hz(n + det), d, 'saw', sv), .02, .06), g, (j - 1.5) / 2.5 + det * 4)
            t += d
    def melodija(t0, a, b, g=.24):
        for i in range(round(a / DOBA * 2), round(b / DOBA * 2)):
            n = MEL[i % 16]
            if n: syn.dodaj(t0 + i * DOBA / 2, rub((val(hz(n), DOBA * .48, 'square', 5200) + .5 * val(hz(n + .08), DOBA * .48, 'saw', 3500)) * pad(DOBA * .48, 4)), g, .1)
    def uzlet(t, d, g=.32): n = int(d * SR); uk.dodaj(t, sum_(d, 700, 9000) * np.linspace(0, 1, n) ** 2.5, g * .6); uk.dodaj(t, klizanje(180, 1500, d, 'saw') * np.linspace(0, 1, n) ** 2, g * .22)
    def pogodak(t, g=.8, prvi=True):
        uk.dodaj(t, udarac(), g)
        for j, n in enumerate(AK[0][1] + [81]):
            uk.dodaj(t, rub(val(hz(n), 1.2, 'saw', 5000) * pad(1.2, 3.2)), .13 * g, (j - 2) / 2.5)
    t0 = 0
    for k, (s, d) in enumerate(scene):
        zadnja = k == len(scene) - 1
        if s == 'hook':  # paljenje: gotovo tišina, otkucaj srca, prekid, udar
            uk.dodaj(t0, rub(val(55, 1.85, 'saw', 300) * np.linspace(.2, 1, int(1.85 * SR)), .3, .02), .28)
            for t in (.4, .6, .8, 1.2, 1.6): bub.dodaj(t0 + t, K, .75)
            uzlet(t0 + .8, 1.1); pogodak(t0 + 2); ritam(t0, 2.4, d, .8, False); basovi(t0, 2.4, d, .4)
        elif s == 'logo': pogodak(t0, .6); ritam(t0, 0, d, .85); basovi(t0, 0, d, .45); arp(t0, 0, d, .12); podloga(t0, 0, d, .035)
        elif s == 'kviz': ritam(t0, 0, d); basovi(t0, 0, d, .52, 1100); arp(t0, 0, d, .17); podloga(t0, 6.6, d, .04); uk.dodaj(t0, udarac(), .4)
        elif s == 'bodovi':  # bubnjevi stanu, sve raste do sto
            for i in range(16): bub.dodaj(t0 + i * .1, S, .1 + i * .03)
            uzlet(t0, 1.55, .5); arp(t0, 0, 1.5, .2, 12, 3000); pogodak(t0 + 1.6, 1.); ritam(t0, 1.6, d); basovi(t0, 1.6, d, .55, 1300); arp(t0, 1.6, d, .18, 24)
        elif s == 'ljestvica': ritam(t0, 0, d); basovi(t0, 0, d, .52, 1200); melodija(t0, 0, d, .15); arp(t0, 0, d, .1)
        elif s == 'hangar': ritam(t0, 0, d); basovi(t0, 0, d, .55, 1500); melodija(t0, 0, d, .2); arp(t0, 0, d, .14, 24); podloga(t0, 0, d, .05); uzlet(t0 + 3.6, 1.2, .3)
        elif s == 'sutra':  # predah i odbrojavanje, u ponoć opet udar
            if k == 0: pogodak(t0, .6)
            podloga(t0, 0, 1.6, .05, 1200); arp(t0, 0, 1.6, .08); uzlet(t0 + .5, 1.05, .35); pogodak(t0 + 1.6, .8); ritam(t0, 1.6, d); basovi(t0, 1.6, d, .55); arp(t0, 1.6, d, .15); podloga(t0, 1.6, d, .05)
        elif s == 'kraj':
            kraj = max(1.2, round((d - 1.8) / DOBA) * DOBA); pogodak(t0, .9); ritam(t0, 0, kraj); basovi(t0, 0, kraj, .55, 1300); melodija(t0, 0, kraj, .16); arp(t0, 0, kraj, .13, 24); podloga(t0, 0, kraj, .05); pogodak(t0 + kraj, 1.1)
            for i, n in enumerate([69, 72, 76, 81, 84, 88]): syn.dodaj(t0 + kraj + i * .1, rub(val(hz(n), .5, 'square', 4500) * pad(.5, 7)), .2, (-1) ** i * .5)
        t0 += d
    duck = np.ones(len(bas.x)); n = int(.2 * SR); oblik = .35 + .65 * np.linspace(0, 1, n) ** .8
    for t in udari: i = int(t * SR); duck[i:i + n] = np.minimum(duck[i:i + n], oblik)
    # Omjer je namješten za zvučnik mobitela: melodija i udarci u srednjim tonovima nose, bas samo podupire.
    mix = bub.x * .5 + bas.x * duck[:, None] * .5 + odjek(jeka(syn.x) * (.45 + .55 * duck[:, None]), 1.4, .16) * 2.3 + odjek(uk.x, 1.8, .18) * .62
    mix = np.stack([pojas(k, 38, 17000) for k in mix.T], 1)
    spremi(ime, mix, ukupno, .74, 1.7)

# --- Zvučni efekti: zvukovi igre i nekoliko novih ---
# Zapis tonova igre u trenutku izrade videa (kasnija dorada zvukova u fx.js ne mijenja video).
IGRA = {
    'click': ('square', '660:.03'),
    'confirm': ('square', '500:.05,750:.07'),
    'door': ('sawtooth', 'n:.15,80>130:.3,n:.08'),
    'final': ('sawtooth', '98:.18,104:.18,147>294:.3'),
    'install': ('square', 'n:.05,150:.06,300:.06,600:.14'),
    'mech': ('square', '180:.03,120:.03,240:.05'),
    'next': ('sawtooth', '300>900:.12'),
    'right': ('square', '784:.08,1047:.08,1568:.16'),
    'saved': ('square', '660:.07,880:.07,1320:.12'),
    'start': ('square', '262:.07,392:.07,523:.07,784:.14'),
    'title': ('square', '392:.12,523:.12,659:.12,784:.3'),
}
def igra(ime):
    oblik, zapis = IGRA[ime]; dio = []
    for p in zapis.split(','):
        n, d = p.split(':'); d = float(d)
        if n == 'n': y = sum_(d, 300, 9000) * .5
        else:
            f = [float(x) for x in n.split('>')]; y = klizanje(f[0], f[-1], d, {'square': 'square', 'sawtooth': 'saw'}.get(oblik, 'sine'))
        dio.append(rub(y * np.exp(-vrijeme(d) / d * 3)))
    return np.concatenate(dio)
def fijuk(d=.35, gore=True): n = int(d * SR); x = sum_(d, 500, 7000) * np.sin(np.linspace(0, np.pi, n)) ** 2; return x if gore else x[::-1]
def otkucaj(f=1200): return rub(val(f, .05, 'square', 6000) * pad(.05, 60))
def paljenje(): return np.concatenate([klizanje(60, 420, .22, 'square') * np.linspace(.3, 1, int(.22 * SR)), igra('start')])
def tup(): return np.tanh(klizanje(420, 70, .28, e=.4) * pad(.28, 15) * 2) * .7 + np.pad(sum_(.08, 400, 8000) * pad(.08, 40) * .8, (0, int(.28 * SR) - int(.08 * SR)))
def motor(d): n = int(d * SR); return (pojas(R.standard_normal(n), 60, 900) * 1.6 + klizanje(55, 210, d, 'saw') * .5) * np.linspace(.15, 1, n) ** 1.5
def fanfara():
    y = np.zeros(int(1.5 * SR))
    for i, n in enumerate([60, 64, 67, 72, 76, 79, 84]): a = val(hz(n), .8, 'square', 6000) * pad(.8, 4); j = int(i * .06 * SR); y[j:j + len(a)] += rub(a) * .5
    return y
EFEKTI = {
    'hook': lambda: [(0, paljenje(), .5), (.4, tup(), .8), (.6, tup(), .8), (.8, tup(), 1)] + [(1 + i * .2, otkucaj(900 + i * 90), .3) for i in range(5)] + [(2, tup(), 1.1), (2, igra('confirm'), .5), (2.2, tup(), 1.2)],
    'logo': lambda: [(i * .045, otkucaj(500 + 70 * i), .16) for i in range(18)] + [(.8, tup(), .7), (.8, igra('title'), .4), (.5, fijuk(.5), .5)] + [(.95 + i * .05, igra('click'), .14) for i in range(7)],
    'kviz': lambda: [(0, tup(), .8), (.2, tup(), .7)] + [(.4 + i * .06, otkucaj(700 + 80 * i), .25) for i in range(10)] + [(1.1, fijuk(.25), .5), (2.2, igra('click'), .5), (2.6, igra('right'), .5), (3.2, tup(), 1.1), (3.4, tup(), .8), (4.4, igra('next'), .3), (4.6, igra('click'), .5), (4.8, igra('next'), .3), (5, igra('click'), .5), (5.2, igra('next'), .3)] + [(5.35 + i * .15, otkucaj(1300), .4) for i in range(4)] + [(5.95, igra('confirm'), .4), (6.2, igra('right'), .55), (6.6, tup(), .9), (6.8, tup(), .8), (7, tup(), .9)],
    'bodovi': lambda: [(1.5 * ((i + 1) / 10) ** (1 / 1.35), otkucaj(520 * 2 ** (i / 9)), .4) for i in range(10)] + [(1.6, tup(), 1.2), (1.6, fanfara(), .6), (1.8, tup(), .9), (2, tup(), .9), (2.1, fijuk(.35), .4)],
    'ljestvica': lambda: [(.02, tup(), .7), (.15, otkucaj(700), .3), (.28, otkucaj(900), .3), (.4, igra('mech'), .4), (.8, igra('mech'), .45), (1.2, igra('mech'), .5), (1.45, tup(), .7), (1.4, fijuk(.3), .4), (2, igra('saved'), .45)],
    'hangar': lambda: [(0, igra('door'), .4)] + [x for t in (.4, 1.2, 2, 2.6, 3.2) for x in ((t, igra('install'), .42), (t + .02, tup(), .5))] + [(3.7, motor(1.1), .7), (4.25, fijuk(.55), .8)],
    'sutra': lambda: [(.4 * i, otkucaj(1000 + (i == 3) * 300), .55) for i in range(4)] + [(1.6, tup(), 1.1), (1.6, igra('start'), .5), (1.8, tup(), .8), (2, tup(), .8)],
    'kraj': lambda: [(0, tup(), 1), (.4, tup(), .7), (.6, tup(), .7), (.8, tup(), .8), (1.2, igra('final'), .35), (1.2, igra('saved'), .4), (1.35, fijuk(.25), .3)],
}
def efekti(scena, d):
    tr = Traka(d)
    for i, (t, y, g) in enumerate(EFEKTI[scena]()): tr.dodaj(t, y, g, (-1) ** i * .15)
    vrh = min(.62, np.abs(tr.x).max() * .4); spremi('sfx-' + scena, odjek(tr.x, .7, .08), d, vrh, 1.2)

def ishodiste(ime, opis, scene):
    t = 0; dom, zvuk, rez = [], [], []; ukupno = round(sum(d for _, d in scene), 3)
    for i, (s, d) in enumerate(scene):
        dom.append(f'    <div id="s-{s}" class="clip" data-composition-id="{s}" data-composition-src="compositions/{s}.html" data-start="{t:g}" data-duration="{d:g}" data-width="1080" data-height="1920" data-track-index="0"></div>')
        zvuk.append(f'    <audio id="z-{s}" src="assets/zvuk/sfx-{s}.wav" data-start="{t:g}" data-duration="{d:g}" data-track-index="{20 + i % 2}" data-volume="1"></audio>')
        if i: rez.append([round(t, 3), BOJA[s]])
        t = round(t + d, 3)
    nl = '\n'
    open(f'{P}/{"" if ime == "index" else "compositions/"}{ime}.html', 'w', encoding='utf8').write(f'''<!doctype html>
<!-- DESETKA promo, {opis}. Datoteku slaže alati/napravi.py iz tablice VERZIJE; scene se uređuju u compositions/. -->
<html lang="hr">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=1080, height=1920">
    <title>DESETKA promo {opis}</title>
    <script src="assets/gsap.min.js"></script>
    <script src="assets/igra/icons.js"></script>
    <script src="assets/igra/ship3d.js"></script>
    <script src="assets/igra/bay3d.js"></script>
    <script src="assets/film.js"></script>
    <link rel="stylesheet" href="assets/film.css">
    <style>
{open(f'{P}/assets/fonts/fontovi.css').read().strip()}
      html,body{{margin:0;width:1080px;height:1920px;overflow:hidden;background:#090b1c}}
      #film{{position:relative;width:1080px;height:1920px;overflow:hidden}}
      #prijelaz{{position:absolute;inset:0;z-index:50;pointer-events:none}}
    </style>
  </head>
  <body>
    <div id="film" data-composition-id="{ime}" data-start="0" data-duration="{ukupno:g}" data-width="1080" data-height="1920">
{nl.join(dom)}
    <canvas id="prijelaz" width="1080" height="1920" data-layout-ignore></canvas>
    <audio id="z-glazba" src="assets/zvuk/glazba-{ime}.wav" data-start="0" data-duration="{ukupno:g}" data-track-index="10" data-volume="0.7"></audio>
{nl.join(zvuk)}
    </div>
    <script>
      window.__timelines=window.__timelines||{{}};
      {{const tl=gsap.timeline({{paused:true}});FILM.prijelazi(FILM.q('#prijelaz'),tl,{ukupno:g},{json.dumps(rez)});window.__timelines['{ime}']=tl}}
    </script>
  </body>
</html>
''')

if __name__ == '__main__':
    os.makedirs(f'{P}/assets/zvuk', exist_ok=True); naj = {}
    for ime, (opis, scene) in VERZIJE.items():
        assert all(abs(d * 30 - round(d * 30)) < 1e-6 for _, d in scene), 'trajanje mora biti cijeli broj sličica'
        ishodiste(ime, opis, scene); glazba('glazba-' + ime, scene)
        for s, d in scene: naj[s] = max(naj.get(s, 0), d)
    for s, d in naj.items(): efekti(s, d)
    print('gotovo:', ', '.join(VERZIJE))
