# DESETKA: promo video

Zaseban HyperFrames projekt. Datoteke web-aplikacije nisu mijenjane.

| Video | Trajanje | Sadržaj |
|---|---|---|
| `final/desetka-tiktok-35s.mp4` | 35,2 s | cijela priča u sedam kadrova |
| `final/desetka-reels-15s.mp4` | 15 s | uvod, logotip, 10 pitanja, 1 pokušaj, 100/100, poziv |
| `final/desetka-reels-20s.mp4` | 20 s | dnevni izazov, kviz, usporedba, hangar, poziv |

Svi su 1080×1920, 30 sličica/s, H.264 i stereo AAC, bez naracije.

## Mape

- `project/`: izvor. `index.html` je verzija od 35 s, `compositions/reels-15.html` i `reels-20.html` su kraće. Osam scena je u `compositions/`, zajednički kod u `assets/film.js` i `film.css`.
- `assets/`: pregled korištenih slika i logotipa (kopije; video čita `project/assets/`). Popis je u `assets/POPIS.md`.
- `alati/napravi.py`: slaže glazbu, efekte i tri ishodišne datoteke (Python 3 i numpy).
- `alati/snimi-sucelje.js`: ponovno snima sučelje iz stvarne igre (Node i Playwright).

## Izmjene

Treba Node 22 ili noviji i FFmpeg. Naredbe se pokreću iz mape `project/`.

Pregled u pregledniku:

```bash
npm run dev
```

Provjera:

```bash
npm run check
```

Render u mapu `final/`:

```bash
npm run render:35
```

```bash
npm run render:15
```

```bash
npm run render:20
```

- **Tekst i animacija:** odgovarajuća scena u `project/compositions/`.
- **Adresa igre:** element `kraj-url` u `project/compositions/kraj.html`. Vrijedi za sve tri verzije.
- **Redoslijed i trajanje scena, glazba, efekti:** `alati/napravi.py`, zatim `python3 alati/napravi.py`. Skripta prepisuje `index.html`, `reels-15.html`, `reels-20.html` i `assets/zvuk/`, pa te datoteke ne treba uređivati ručno. Ritam je 150 BPM, jedna doba traje 0,4 s.

## Naracija

Nije dodana jer nije bio dostupan kvalitetan hrvatski glas. Predloženi tekst za snimanje:

> Misliš da znaš sve? Deset pitanja. Jedan pokušaj. Svaki dan novi izazov.
> Osvoji bodove, usporedi rezultat i pokaži što znaš.
> Možeš li do čiste desetke? DESETKA. Izazov te čeka.

Snimku spremiti u `project/assets/zvuk/naracija.wav`, dodati `<audio>` element po uzoru na postojeće i glazbu (`z-glazba`) stišati na oko 0.35.

## Poznato

- `npm run check` prijavljuje dvije pogreške i jedno upozorenje zbog satova u kodu (`Date.now`, `performance.now`, `setInterval`). Potječu iz knjižnice GSAP i neizmijenjene kopije `ship3d.js`; video ih ne koristi jer letjelicu crta izravno iz vremena filma.
- Provjera sigurnih zona upozorava na natpise bliže desnom rubu od najstrožih pravila; razmaci su simetrični, a glavni tekst je unutar 105–975 px širine.
