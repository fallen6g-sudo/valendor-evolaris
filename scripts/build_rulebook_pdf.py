#!/usr/bin/env python3
"""Generate print-ready bilingual A4 Official Rulebook & 8-Realm Playmat PDFs for Valendor Evolaris."""
import base64
import html
import io
import json
import subprocess
import tempfile
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
DATA_JSON = ROOT / "data" / "valendor_evolaris.json"
ASSETS = ROOT / "public" / "assets"
OUT_DIR = ROOT / "public" / "downloads"


def e(val):
    return html.escape(str(val or ""), quote=True)


def b64_img(path: Path, max_dim=1600, quality=88) -> str:
    img = Image.open(path).convert("RGB")
    if max(img.size) > max_dim:
        img.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=quality, optimize=True)
    return "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode("ascii")


def render_html(data: dict, lang: str, imgs: dict) -> str:
    is_hun = lang == "hun"
    t = lambda obj: obj.get(lang, obj.get("hun", "")) if isinstance(obj, dict) else str(obj or "")

    tier_curve = [
        (1, 1, 0, 0, 0),
        (2, 3, 100, 10, 5),
        (3, 5, 300, 25, 15),
        (4, 7, 750, 60, 35),
        (5, 9, 1800, 140, 80),
        (6, 10, 4000, 300, 200),
    ]

    races_rows = "\n".join(
        f"""
        <tr>
          <td><strong>{e(r['name'])}</strong></td>
          <td>{e(r['country'])}</td>
          <td>{e(t(r['element']))}</td>
          <td>{e(t(r['evolutions'][0]['name']))} &rarr; <strong>{e(t(r['evolutions'][5]['name']))}</strong></td>
          <td>{e(t(r['divine_domain']))}</td>
        </tr>"""
        for r in data["races"]
    )

    tier_rows = "\n".join(
        f"""
        <tr>
          <td><strong>Lv {lv}</strong></td>
          <td>&times;{mult}</td>
          <td>{cost if cost else '—'}</td>
          <td>{'—' if lv == 1 else f'{m1} + {m2}'}</td>
          <td>{6 + lv} {'lap' if is_hun else 'cards'}</td>
        </tr>"""
        for lv, mult, cost, m1, m2 in tier_curve
    )

    horsemen_rows = "\n".join(
        f"""
        <tr>
          <td><strong>{e(t(h['name']))}</strong></td>
          <td>{e(t(h['color']))}</td>
          <td>{e(t(h['wearable_item']))}</td>
          <td>{e(t(h['symbol']))}</td>
        </tr>"""
        for h in data["horsemen"]
    )

    demons_rows = "\n".join(
        f"""
        <tr>
          <td><strong>{e(d['name'])}</strong> ({e(d['latin'])})</td>
          <td>{e(t(d['sense']))}</td>
          <td>{e(t(d['forms']['hidden_tell']))}</td>
        </tr>"""
        for d in data["sense_demons"]
    )

    cheat = f"""
      <div class="cheat-card">
        <div class="cheat-hdr">
          <span>VALENDOR EVOLARIS · {'JÁTÉKOS SEGÉDLAP' if is_hun else 'PLAYER QUICK-REF'}</span>
          <span>8×8×8</span>
        </div>
        <div><strong>{'1. Kör:' if is_hun else '1. Turn:'}</strong> {'Utazás (hátas) → 1 Akció (Gyűjtés / Démon / Lovas / Esemény) → Evolúció.' if is_hun else 'Travel (mount) → 1 Action (Forage / Demon / Horseman / Event) → Ascend.'}</div>
        <div><strong>{'2. Harc:' if is_hun else '2. Combat:'}</strong> {'3 Energia · 4 lap húzás (Hosszú: 5) · Nyílt ellenség szándék · Pajzs 1 körig véd.' if is_hun else '3 Energy · Draw 4 (Long: 5) · Enemy Intent open · Shield lasts 1 turn.'}</div>
        <div><strong>{'3. Árak:' if is_hun else '3. Costs:'}</strong> Lv2: 100(10+5) · Lv3: 300(25+15) · Lv4: 750(60+35) · Lv5: 1800(140+80) · Lv6: 4000(300+200)</div>
        <div><strong>{'4. Élet:' if is_hun else '4. Life:'}</strong> {'Rövid: +1 E (1. kör) · Hosszú: +1 Kéz & +10% DEF · Halhatatlan: Idő-immunis.' if is_hun else 'Short: +1 Turn-1 E · Long: +1 Hand & +10% DEF · Immortal: Time-immune.'}</div>
        <div><strong>{'5. Bónusz:' if is_hun else '5. Bonus:'}</strong> {'Hazai Biom +15% SPD · Jel kiszúrás = +1 E & 2 kör immunitás · 2/4/8 Relikvia szett.' if is_hun else 'Home Biome +15% SPD · Spot Tell = +1 E & 2t immunity · 2/4/8 Relic sets.'}</div>
        <div class="cheat-score">{'Pontszám: 1000 + Démon×150 + Relikvia×200 − Kör×5' if is_hun else 'Score: 1000 + Demons×150 + Relics×200 − Turns×5'}</div>
      </div>
    """

    biomes = [
        ("Elareth", "Aerithar", "Levegő / Air", "+25% Valuta · Repülő Mókus, Colugo, Repülő gyík" if is_hun else "+25% Currency · Flying Squirrel, Colugo, Flying Lizard"),
        ("Gorventhar", "Gorhûn", "Föld / Earth", "+35% Fő Nyersanyag · Maned wolf, Ormányos Medve, Kakapo" if is_hun else "+35% Primary Mat · Maned Wolf, Coati-Bear, Kakapo"),
        ("Khelldomar", "Drahmari", "Tűz / Fire", "+35% Mellék Nyersanyag · Álmosmadár, Hydrosaurus, Jaguarundi" if is_hun else "+35% Secondary Mat · Nightjar-Dragon, Hydrosaurus, Jaguarundi"),
        ("Evoxira", "Xerián", "Víz / Water", "×2 Gyűjtési Gyógyulás · Kéksárkány, Kőhal, Axolotl, Gaviál" if is_hun else "2× Forage Healing · Blue Dragon, Stonefish, Axolotl, Gharial"),
        ("Drahquloth", "Stelmar", "Sötét / Dark", "+30% Valuta & +25% Mellék · Papucscsőrű, Repülőkutya, Cibetmacska" if is_hun else "+30% Currency & +25% Mat2 · Shoebill, Flying Fox, Binturong"),
        ("Cealmyra", "Heliark", "Fény / Light", "+25% Minden Nyersanyag & +15% HP · Ibisz, Okapi, Hermelin" if is_hun else "+25% All Materials & +15% HP · Ibis, Okapi, Ermine"),
        ("Valendor", "Paraloid (Beme)", "Lélek · Mag", "Lv 6 Zár · +30% Zsákmány · Irukandzsi, Szíjhal, Vörös panda" if is_hun else "Lv 6 Gate · +30% All Loot · Irukandji, Oarfish, Red Panda"),
        ("Nexalor", "Vektroid (Deus Ex)", "Energia / Energy", "+30% Adat & +25% Fém · Kéksárkány, Kőhal, Repülőkutya" if is_hun else "+30% Data & +25% Metal · Blue Dragon, Stonefish, Flying Fox"),
    ]
    biome_boxes = "\n".join(
        f"""
        <div class="box">
          <div class="b-title"><strong>{e(realm)}</strong> <span>{e(race)} · {e(el)}</span></div>
          <div class="b-sub">{e(desc)}</div>
        </div>"""
        for realm, race, el, desc in biomes
    )

    turn_cells = "".join(f'<div class="turn-cell">{i:02d}</div>' for i in range(1, 21)) + '<div class="turn-cell turn-plus">+20</div>'

    return f"""<!DOCTYPE html>
<html lang="{'hu' if is_hun else 'en'}">
<head>
<meta charset="UTF-8" />
<title>Valendor Evolaris — {'Hivatalos Szabálykönyv & Játéktábla (A4)' if is_hun else 'Official Tabletop Rulebook & Playmat (A4)'}</title>
<style>
  @page {{ size: A4 portrait; margin: 7mm; }}
  * {{ box-sizing: border-box; }}
  body {{
    margin: 0; padding: 0;
    font-family: "DejaVu Sans", Arial, sans-serif;
    color: #16181f; background: #ffffff;
    font-size: 9pt; line-height: 1.38;
  }}
  .page {{
    page-break-after: always; break-after: page;
    border: 1.5pt solid #8c6a2f; border-radius: 7pt;
    padding: 10pt 12pt; height: 281mm; overflow: hidden;
    display: flex; flex-direction: column; justify-content: space-between;
  }}
  .page:last-child {{ page-break-after: auto; break-after: auto; }}
  .hdr {{
    display: flex; justify-content: space-between; align-items: baseline;
    border-bottom: 1.4pt solid #8c6a2f; padding-bottom: 5pt; margin-bottom: 7pt;
  }}
  .hdr h1 {{ font-family: "DejaVu Serif", Georgia, serif; margin: 0; font-size: 15pt; color: #1b1712; }}
  .hdr .kicker {{ font-size: 7.2pt; text-transform: uppercase; letter-spacing: 0.12em; color: #7a5820; font-weight: 700; }}
  .badge {{ font-family: "DejaVu Sans Mono", monospace; font-size: 7.8pt; border: 1pt solid #8c6a2f; padding: 2pt 6pt; border-radius: 4pt; background: #fbf6eb; color: #5c4217; white-space: nowrap; }}
  .hero-img {{ width: 100%; border-radius: 6pt; border: 1pt solid #b59555; display: block; object-fit: cover; }}
  .grid-2 {{ display: grid; grid-template-columns: 1fr 1fr; gap: 8pt; }}
  .grid-4 {{ display: grid; grid-template-columns: repeat(4, 1fr); gap: 6pt; }}
  .box {{ border: 0.8pt solid #cbb58a; background: #fdfaf3; border-radius: 6pt; padding: 6pt 8pt; }}
  .box h3 {{ margin: 0 0 3.5pt 0; font-family: "DejaVu Serif", Georgia, serif; font-size: 10pt; color: #5c4217; }}
  table {{ width: 100%; border-collapse: collapse; font-size: 7.9pt; }}
  th, td {{ border-bottom: 0.6pt solid #dfd0b2; padding: 2.5pt 4pt; text-align: left; vertical-align: top; }}
  th {{ background: #f5ebd6; font-weight: 700; color: #4a3513; }}
  .quote {{ border-left: 3pt solid #8c6a2f; background: #f8f2e4; padding: 6pt 9pt; font-style: italic; font-size: 8.8pt; border-radius: 0 5pt 5pt 0; }}
  .cheat-grid {{ display: grid; grid-template-columns: 1fr 1fr; gap: 8pt; }}
  .cheat-card {{ border: 1.2pt dashed #666; border-radius: 6pt; padding: 7pt 8pt; background: #fffdf8; font-size: 8pt; line-height: 1.38; }}
  .cheat-hdr {{ display: flex; justify-content: space-between; font-weight: 700; border-bottom: 0.8pt solid #b59555; padding-bottom: 3pt; margin-bottom: 4pt; color: #4a3513; }}
  .cheat-score {{ margin-top: 4pt; padding-top: 3pt; border-top: 0.6pt solid #dfd0b2; font-family: "DejaVu Sans Mono", monospace; font-size: 7.5pt; }}
  .b-title {{ display: flex; justify-content: space-between; font-size: 8pt; margin-bottom: 2pt; }}
  .b-title span {{ color: #666; font-size: 7pt; }}
  .b-sub {{ font-size: 7.4pt; color: #333; }}
  .evo-track {{ display: grid; grid-template-columns: repeat(6, 1fr); gap: 6pt; text-align: center; }}
  .evo-slot {{ border: 1pt dashed #8c6a2f; border-radius: 6pt; padding: 6pt 4pt; background: #fdfaf3; }}
  .turn-grid {{ display: grid; grid-template-columns: repeat(11, 1fr); gap: 4pt; text-align: center; font-family: "DejaVu Sans Mono", monospace; font-weight: 700; font-size: 8.5pt; }}
  .turn-cell {{ border: 0.8pt solid #999; border-radius: 4pt; padding: 5pt 2pt; background: #fbf8f0; }}
  .turn-plus {{ border: 1.2pt dashed #8c6a2f; background: #f5ebd6; }}
  .footer {{ margin-top: 8pt; padding-top: 5pt; border-top: 0.6pt solid #dfd0b2; display: flex; justify-content: space-between; font-size: 7.5pt; color: #666; }}
</style>
</head>
<body>

<!-- PAGE 1: COVER & 8x8x8 COSMOLOGY + SETUP -->
<section class="page">
  <div>
    <div class="hdr">
      <div>
        <div class="kicker">{'Hivatalos Dobozos Asztali Kiadás · 8 × 8 × 8 Kánon · A4' if is_hun else 'Official Boxed Tabletop Edition · 8 × 8 × 8 Canon · A4'}</div>
        <h1>VALENDOR EVOLARIS — {'SZABÁLYKÖNYV' if is_hun else 'RULEBOOK'}</h1>
      </div>
      <span class="badge">{'1 / 6. oldal' if is_hun else 'Page 1 / 6'}</span>
    </div>

    <img class="hero-img" style="max-height: 64mm; margin-bottom: 7pt;" src="{imgs['pantheon']}" alt="8 Supreme Gods Pantheon" />

    <div class="quote" style="margin-bottom: 9pt;">
      {'„Mindenek előtt a Hat Ősi Isten megteremtette Valendort és eggyé vált a földdel. Beme (a 8 érző Lovas teremtője) szemben áll az érzelemmentes Deus Ex-szel (a 8 érző Érzék-Démon alkotójával) — és a 6. szintű bajnokok Beme által visszakerülnek a Kezdetbe.”' if is_hun else '“Before all else, the Six Primordial Gods shaped Valendor and merged into its soil. Beme (creator of the 8 sentient Horsemen) opposes emotionless Deus Ex (creator of the 8 sentient Sense-Demons) — and Level-6 champions are cast back to Genesis through Beme.”'}
    </div>

    <div class="grid-2" style="margin-bottom: 9pt;">
      <div class="box">
        <h3>{'Asztali Előkészület (1–8 fő · 45–90 perc)' if is_hun else 'Tabletop Setup (1–8 Players · 45–90 min)'}</h3>
        <div><strong>1.</strong> {'Tedd középre a 8-Birodalmas Világtérképet (5. oldal) és az Evolúciós/Körkövető Táblát (6. oldal).' if is_hun else 'Place the 8-Realm World Map (Page 5) and Evolution/Turn Tracker Board (Page 6) in the center.'}</div>
        <div><strong>2.</strong> {'Minden játékos választ 1 Faji Táblát, megkapja az Lv 1 Evolúciós lapot, az Lv 1 Aláíró lapot és a 6 alap harci lapot.' if is_hun else 'Each player picks 1 Faction Dashboard, Lv 1 Evolution Card, Lv 1 Signature Card & 6 core combat cards.'}</div>
        <div><strong>3.</strong> {'Kezdő készlet: <strong>60 Valuta, 6 Mat1, 4 Mat2</strong>, 100% Lv 1 HP. Helyezd a bábudat a hazai birodalmadra.' if is_hun else 'Starting supply: <strong>60 Currency, 6 Mat1, 4 Mat2</strong>, full Lv 1 HP. Place your pawn on your home realm.'}</div>
        <div><strong>4.</strong> {'Keverd meg képpel lefelé a 8 Érzék-Démon, 8 Lovas Relikvia és 29 Fauna paklit.' if is_hun else 'Shuffle the 8 Sense-Demons, 8 Horsemen Relics, and 29 Fauna cards face-down.'}</div>
      </div>
      <div class="box">
        <h3>{'Doboz Tartalma (199 Nyomtatható Elem)' if is_hun else 'Complete Box Inventory (199 Pieces)'}</h3>
        <div>&bull; {'6 oldalas Hivatalos Szabálykönyv + 8-Birodalmas Játéktábla' if is_hun else '6-Page Official Rulebook + 8-Realm World Map Playmat'}</div>
        <div>&bull; {'8 Faji Játékostábla (egyenként 8 Relikvia hellyel)' if is_hun else '8 Faction Player Dashboards (8 Relic Slots each)'}</div>
        <div>&bull; {'48 Evolúciós Kártya + 48 Faji Aláíró Akciólap' if is_hun else '48 Evolution Cards + 48 Faction Signature Cards'}</div>
        <div>&bull; {'8 Lovas Relikvia + 8 háromalakú Érzék-Démon + 29 Fauna lap' if is_hun else '8 Horsemen Relics + 8 3-Form Sense-Demons + 29 Fauna'}</div>
        <div>&bull; {'40 Kivágandó Zseton (8×4 nyersanyag + 8 átok) + 4 Zseb-Segédlap' if is_hun else '40 Cut-Out Tokens (8×4 materials + 8 curses) + 4 Quick-Ref Cards'}</div>
      </div>
    </div>

    <div class="box">
      <h3>{'A 8 Játszható Faj & 6. Szintű Isteni Szféráik' if is_hun else 'The 8 Playable Races & Level-6 Divine Domains'}</h3>
      <table>
        <thead>
          <tr>
            <th>{'Faj' if is_hun else 'Race'}</th>
            <th>{'Birodalom' if is_hun else 'Realm'}</th>
            <th>{'Elem' if is_hun else 'Element'}</th>
            <th>Lv 1 &rarr; Lv 6</th>
            <th>{'Isteni Szféra' if is_hun else 'Divine Domain'}</th>
          </tr>
        </thead>
        <tbody>{races_rows}</tbody>
      </table>
    </div>
  </div>
  <div class="footer"><span>Valendor Evolaris · 8×8×8 Canon</span><span>{'1. oldal — Előkészület & 8 Faj' if is_hun else 'Page 1 — Setup & 8 Races'}</span></div>
</section>

<!-- PAGE 2: EXPLORATION, EVOLUTION CURVE & ALLIANCES -->
<section class="page">
  <div>
    <div class="hdr">
      <div>
        <div class="kicker">{'II. Fejezet · Világfelfedezés & Fejlődés' if is_hun else 'Chapter II · Exploration & Ascension'}</div>
        <h1>{'Birodalmi Kör, 1–3–5–7–9–10 Evolúció & Szövetségek' if is_hun else 'Overworld Turn, 1–3–5–7–9–10 Ascension & Alliances'}</h1>
      </div>
      <span class="badge">{'2 / 6. oldal' if is_hun else 'Page 2 / 6'}</span>
    </div>

    <div class="grid-2" style="margin-bottom: 10pt;">
      <div class="box">
        <h3>{'A Birodalmi Kör 3 Lépése' if is_hun else '3 Steps of an Overworld Turn'}</h3>
        <p style="margin:4pt 0;"><strong>1. {'Utazás Hátassal:' if is_hun else 'Mount Travel:'}</strong> {'Lépj bármely nyitott birodalomba (Valendor Magja Lv 6-tól nyílik). Saját hazádban harcolva <strong>+15% SPD</strong> jár!' if is_hun else 'Move to any unlocked realm (Valendor Core opens at Lv 6). Fighting in your homeland grants <strong>+15% SPD</strong>!'}</p>
        <p style="margin:4pt 0;"><strong>2. {'Birodalmi Akció (válassz 1-et):' if is_hun else 'Realm Action (choose 1):'}</strong></p>
        <ul style="margin:2pt 0 4pt 14pt; padding:0;">
          <li><strong>{'Gyűjtés (Forage):' if is_hun else 'Forage:'}</strong> {'Kapj (50×Szorzó) Valutát, (5×Szorzó) Mat1-et, (3×Szorzó) Mat2-t + 20% HP-t (a biom bónuszával). Dobj d6-tal: 1–2 esetén helyi <strong>Fauna harc</strong>!' if is_hun else 'Gain (50×Mult) Currency, (5×Mult) Mat1, (3×Mult) Mat2 + 20% HP (with Biome bonus). Roll d6: 1–2 triggers a local <strong>Fauna</strong> fight!'}</li>
          <li><strong>{'Álca Találkozás:' if is_hun else 'Undercover Encounter:'}</strong> {'Húzz 1 Érzék-Démon lapot és próbáld kiszúrni a Rejtett jelet!' if is_hun else 'Draw 1 Sense-Demon card and try to Spot the Hidden Tell!'}</li>
          <li><strong>{'Lovas Keresése:' if is_hun else 'Seek Horseman:'}</strong> {'Húzz 1 Lovas Relikviát: fogadd el az átkával, vagy hívd ki harcra dupla zsákmányért!' if is_hun else 'Draw 1 Horseman Relic: accept with its curse, or duel for double loot!'}</li>
        </ul>
        <p style="margin:4pt 0 0 0;"><strong>3. {'Körkörös Kereskedelem & Evolúció:' if is_hun else 'Circular Trade & Ascension:'}</strong> {'2:1 csere a kör mentén: Kenyér → Levél → Kő → Só → Lélek → Arany → Kenyér (+ Üveg Valendorban, + Fém Nexalorban). Fizesd ki a köv. szint árát és cseréld le az Evolúciós Kártyát!' if is_hun else 'Trade 2:1 along the loop: Bread → Leaf → Stone → Salt → Soul → Gold → Bread (+ Glass in Valendor, + Metal in Nexalor). Pay the next tier cost and swap in your new Evolution Card!'}</p>
      </div>

      <div class="box">
        <h3>{'1–3–5–7–9–10 Evolúciós Költségtábla' if is_hun else '1–3–5–7–9–10 Ascension Cost Table'}</h3>
        <table style="margin-bottom: 8pt;">
          <thead>
            <tr>
              <th>{'Szint' if is_hun else 'Tier'}</th>
              <th>{'Szorzó' if is_hun else 'Mult'}</th>
              <th>{'Valuta' if is_hun else 'Currency'}</th>
              <th>Mat1 + Mat2</th>
              <th>{'Pakli' if is_hun else 'Deck'}</th>
            </tr>
          </thead>
          <tbody>{tier_rows}</tbody>
        </table>
        <h3>{'Élettartam Mechanika (Minden Evolúción)' if is_hun else 'Lifespan Rules (Every Tier)'}</h3>
        <div>&bull; <strong>{'Rövid (Short):' if is_hun else 'Short:'}</strong> {'+1 bónusz Energia az 1. harci körben.' if is_hun else '+1 bonus Energy on Turn 1 of every battle.'}</div>
        <div>&bull; <strong>{'Hosszú (Long):' if is_hun else 'Long:'}</strong> {'+1 Kézméret (5 lap húzás) és +10% DEF.' if is_hun else '+1 Hand Size (draw 5 cards) and +10% DEF.'}</div>
        <div>&bull; <strong>{'Halhatatlan (Immortal):' if is_hun else 'Immortal:'}</strong> {'Teljes immunitás Idő- és Öregedés-átkokra.' if is_hun else 'Complete immunity to Time & Aging curses.'}</div>
      </div>
    </div>

    <div class="box" style="margin-bottom: 10pt;">
      <h3>{'A Négy Elemi Szövetség (3. szinttől köthető)' if is_hun else 'The Four Elemental Alliances (Unlock at Lv 3)'}</h3>
      <div class="grid-2" style="margin-top: 5pt;">
        <div class="box"><strong>{'Rend (Fény + Tűz)' if is_hun else 'Order (Light + Fire)'}</strong> — Heliark &amp; Drahmari<br/>{'+35% sebzés Égő / Bénított célpontokra.' if is_hun else '+35% damage against Burning or Stunned enemies.'}</div>
        <div class="box"><strong>{'Egyensúly (Föld + Levegő)' if is_hun else 'Balance (Earth + Air)'}</strong> — Gorhûn &amp; Aerithar<br/>{'−20% evolúciós nyersanyagköltség & +15% Pajzs.' if is_hun else '−20% Evolution Material costs & +15% Shield strength.'}</div>
        <div class="box"><strong>{'Káosz (Víz + Sötét)' if is_hun else 'Chaos (Water + Dark)'}</strong> — Xerián &amp; Stelmar<br/>{'Körönként 8% Max HP regeneráció harc közben.' if is_hun else 'Regenerate 8% Max HP every combat turn.'}</div>
        <div class="box"><strong>{'Szingularitás (Lélek + Energia)' if is_hun else 'Singularity (Soul + Energy)'}</strong> — Paraloid &amp; Vektroid<br/>{'+1 Energia az 1. körben & +15% MAG — Beme vs. Deus Ex.' if is_hun else '+1 Turn-1 Energy & +15% MAG — Beme vs. Deus Ex.'}</div>
      </div>
    </div>

    <div class="box">
      <h3>{'Kártyaharc & Sebzés Képlet (Gyors DEF Tábla)' if is_hun else 'Card-Driven Combat & DEF Mitigation Quick Table'}</h3>
      <p style="margin: 3pt 0 6pt 0;">
        {'Minden kör elején kapsz <strong>3 Energiát</strong> és húzol <strong>4 lapot</strong> (Hosszú élettartamnál 5-öt). <strong>Fizikai</strong> = (Lap + ATK) × 100/(100+DEF) · <strong>Mágikus</strong> = (Lap + MAG) × 100/(100+0.6×DEF). A <strong>Pajzstörő (Shatter)</strong> lapok sebzés előtt lenullázzák az ellenség Pajzsát!' if is_hun else 'Each turn refill <strong>3 Energy</strong> and draw <strong>4 cards</strong> (5 if Long lifespan). <strong>Physical</strong> = (Card + ATK) × 100/(100+DEF) · <strong>Magic</strong> = (Card + MAG) × 100/(100+0.6×DEF). <strong>Shatter</strong> cards strip enemy Shield before dealing damage!'}
      </p>
      <table>
        <thead><tr><th>DEF</th><th>0</th><th>25</th><th>50</th><th>100</th><th>150</th><th>200</th></tr></thead>
        <tbody>
          <tr><td><strong>{'Fizikai áthaladó' if is_hun else 'Physical Taken'}</strong></td><td>100%</td><td>80%</td><td>67%</td><td>50%</td><td>40%</td><td>33%</td></tr>
          <tr><td><strong>{'Mágikus áthaladó' if is_hun else 'Magic Taken'}</strong></td><td>100%</td><td>87%</td><td>77%</td><td>63%</td><td>53%</td><td>45%</td></tr>
        </tbody>
      </table>
    </div>
  </div>
  <div class="footer"><span>Valendor Evolaris · 8×8×8 Canon</span><span>{'2. oldal — Felfedezés, Evolúció & Harc' if is_hun else 'Page 2 — Exploration, Evolution & Combat'}</span></div>
</section>

<!-- PAGE 3: 8 SENSE-DEMONS & 8 HORSEMEN RELICS -->
<section class="page">
  <div>
    <div class="hdr">
      <div>
        <div class="kicker">{'III. Fejezet · Deus Ex 8 Démona & Beme 8 Lovasa' if is_hun else 'Chapter III · Deus Ex’s 8 Demons & Beme’s 8 Horsemen'}</div>
        <h1>{'Háromalakú Érzék-Démonok & 8 Lovas Relikvia' if is_hun else 'Three-Form Sense-Demons & 8 Horsemen Relics'}</h1>
      </div>
      <span class="badge">{'3 / 6. oldal' if is_hun else 'Page 3 / 6'}</span>
    </div>

    <div class="box" style="margin-bottom: 8pt;">
      <h3>{'„Szúrd ki a jelet!” — A 8 Érzék-Démon (Teremtő: az érzelemmentes Deus Ex)' if is_hun else '“Spot the Tell!” — The 8 Sense-Demons (Creator: Emotionless Deus Ex)'}</h3>
      <p style="margin: 2pt 0 5pt 0; font-size: 8.4pt;">
        {'Minden démon 3 alakban létezik (Emberi álca, Más fajú álca, Igazi alak). <strong>Sikeres leleplezés</strong>: +1 1. körös Energia &amp; 2 kör Érzék-Immunitás! <strong>Hazai Ösztön</strong>: ha a te fajodnak adja ki magát, 1 hamis nyomot kizárhatsz. <strong>Tévedés</strong>: rajtaütés azonnali átokkal!' if is_hun else 'Each demon has 3 forms (Human Guise, Other-Race Guise, True Form). <strong>Correct Unmask</strong>: +1 Turn-1 Energy &amp; 2 turns Sensory Immunity! <strong>Homeland Intuition</strong>: if impersonating your own race, eliminate 1 decoy. <strong>Wrong Guess</strong>: ambush with immediate curse!'}
      </p>
      <table>
        <thead>
          <tr>
            <th>{'Érzék-Démon (Latin)' if is_hun else 'Sense-Demon (Latin)'}</th>
            <th>{'Érzék' if is_hun else 'Sense'}</th>
            <th>{'Rejtett Jel (Árulkodó részlet)' if is_hun else 'Hidden Tell (Unmasking Clue)'}</th>
          </tr>
        </thead>
        <tbody>{demons_rows}</tbody>
      </table>
    </div>

    <div class="grid-2" style="margin-bottom: 6pt;">
      <img class="hero-img" style="max-height: 35mm;" src="{imgs['horsemen']}" alt="8 Horsemen" />
      <img class="hero-img" style="max-height: 35mm;" src="{imgs['relics']}" alt="8 Relics" />
    </div>

    <div class="box">
      <h3>{'A 8 Lovas & Hordozható Átkozott Tárgyak (Teremtő: Beme · Szett: 2 / 4 / 8 db)' if is_hun else 'The 8 Horsemen & Wearable Cursed Relics (Creator: Beme · Sets: 2 / 4 / 8)'}</h3>
      <p style="margin: 2pt 0 5pt 0; font-size: 8.2pt;">
        {'<strong>2 Relikvia:</strong> +10% minden stat · <strong>4 Relikvia:</strong> 1×/harc 2 kör Átoktörés · <strong>8 Relikvia:</strong> Teljes Apokalipszis titkos végjáték!' if is_hun else '<strong>2 Relics:</strong> +10% all stats · <strong>4 Relics:</strong> 1×/battle 2t Curse Ward · <strong>8 Relics:</strong> Full Apocalypse secret ending!'}
      </p>
      <table>
        <thead>
          <tr>
            <th>{'Lovas' if is_hun else 'Horseman'}</th>
            <th>{'Szín' if is_hun else 'Color'}</th>
            <th>{'Hordozható Tárgy' if is_hun else 'Wearable Relic'}</th>
            <th>{'Szimbólum / Attribútum' if is_hun else 'Symbol / Attribute'}</th>
          </tr>
        </thead>
        <tbody>{horsemen_rows}</tbody>
      </table>
    </div>
  </div>
  <div class="footer"><span>Valendor Evolaris · 8×8×8 Canon</span><span>{'3. oldal — 8 Démon & 8 Lovas' if is_hun else 'Page 3 — 8 Demons & 8 Horsemen'}</span></div>
</section>

<!-- PAGE 4: ENDGAME + 4 CUT-OUT A6 PLAYER CHEAT-SHEETS -->
<section class="page">
  <div>
    <div class="hdr">
      <div>
        <div class="kicker">{'IV. Fejezet · Végjáték & Kivágandó Segédlapok' if is_hun else 'Chapter IV · Endgame & Cut-Out Player Aids'}</div>
        <h1>{'Valendor Magja, Teremtés-Hurok & 4 Játékos Segédlap' if is_hun else 'Valendor’s Core, Creation Loop & 4 Quick-Ref Cards'}</h1>
      </div>
      <span class="badge">{'4 / 6. oldal' if is_hun else 'Page 4 / 6'}</span>
    </div>

    <div class="box" style="margin-bottom: 10pt;">
      <h3>{'A Tragikus Teremtés-Hurok (6. Szintű Végjáték)' if is_hun else 'The Tragic Bootstrap Creation Loop (Level-6 Endgame)'}</h3>
      <p style="margin: 3pt 0;">
        {'Amint eléred a <strong>6. Isteni Szintet (&times;10)</strong>, megnyílik a térkép közepén lévő <strong>Valendor Magja</strong>. Ott vár a névtelen narrátor — <strong>Beme</strong> (Paraloid Lv 6) — és feltárja a sors tragikus titkát: az egyesülés vagy összecsapás visszarepíti a 6. szintű hősöket az idő Kezdetébe, hogy ők maguk váljanak a Földbe Olvadt 6 Ősi Istenné, miközben a jelen Valendorja nélküled él tovább.' if is_hun else 'Upon reaching <strong>Apex Level 6 (&times;10)</strong>, central <strong>Valendor’s Core</strong> opens. The unmarked narrator — <strong>Beme</strong> (Paraloid Lv 6) — steps forward and reveals the tragic truth: uniting or confronting her casts Level-6 heroes back to Genesis to become the Six Earth-Merged Ancient Gods while present Valendor lives on.'}
      </p>
      <div class="grid-2" style="margin-top: 6pt;">
        <div class="box"><strong>{'Egyesülés Bemével:' if is_hun else 'Unite with Beme:'}</strong> {'Zárd le a korszakot Rend / Egyensúly / Káosz / Szingularitás világrenddel.' if is_hun else 'Seal the age under Order / Balance / Chaos / Singularity.'}</div>
        <div class="box"><strong>{'Elutasítás (Titkos Boss):' if is_hun else 'Refuse Union (Secret Boss):'}</strong> {'Hívd ki Beme-t végső párbajra (3.6× HP) és oldd fel a Paraloid fajt!' if is_hun else 'Challenge Beme in a final duel (3.6× HP) and unlock Paraloid for NG+!'}</div>
      </div>
    </div>

    <div style="font-size: 8.5pt; font-weight: 700; color: #5c4217; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 6pt;">
      ✂ {'4 db Kivágandó Zseb-Segédlap (1–4 játékos számára az asztal körül)' if is_hun else '4 Cut-Out Pocket Reference Cards (1 per player around the table)'}
    </div>
    <div class="cheat-grid">
      {cheat}{cheat}{cheat}{cheat}
    </div>
  </div>
  <div class="footer"><span>Valendor Evolaris · 8×8×8 Canon</span><span>{'4. oldal — Végjáték & 4 Segédlap' if is_hun else 'Page 4 — Endgame & 4 Player Aids'}</span></div>
</section>

<!-- PAGE 5: PRINTABLE 8-REALM WORLD MAP PLAYMAT -->
<section class="page">
  <div>
    <div class="hdr">
      <div>
        <div class="kicker">{'Játéktábla 1/2 · Nyomtatható A4 Világtérkép' if is_hun else 'Playmat 1/2 · Printable A4 World Map Board'}</div>
        <h1>{'VALENDOR EVOLARIS — A 8 BIRODALOM JÁTÉKTÁBLÁJA' if is_hun else 'VALENDOR EVOLARIS — 8 REALMS WORLD MAP BOARD'}</h1>
      </div>
      <span class="badge">{'5 / 6. oldal' if is_hun else 'Page 5 / 6'}</span>
    </div>

    <img class="hero-img" style="margin-bottom: 10pt;" src="{imgs['world_map']}" alt="8-Realm World Map" />

    <div style="font-size: 8.5pt; font-weight: 700; color: #5c4217; text-transform: uppercase; margin-bottom: 5pt;">
      {'Birodalmi Biom Bónuszok & Helyi Fauna (Hazai Biom: +15% SPD)' if is_hun else 'Realm Biome Forage Bonuses & Local Fauna (Home Biome: +15% SPD)'}
    </div>
    <div class="grid-2" style="gap: 6pt; margin-bottom: 8pt;">
      {biome_boxes}
    </div>

    <div class="box" style="display:flex; justify-content:space-between; font-size: 8pt;">
      <div><strong>{'Körkörös Hurok:' if is_hun else 'Trade Loop:'}</strong> {'Kenyér → Levél → Kő → Só → Lélek → Arany → Kenyér' if is_hun else 'Bread → Leaf → Stone → Salt → Soul → Gold → Bread'}</div>
      <div><strong>{'Exkluzív:' if is_hun else 'Exclusives:'}</strong> {'Üveg (Valendor) · Fém/Adat (Nexalor)' if is_hun else 'Glass (Valendor) · Metal/Data (Nexalor)'}</div>
    </div>
  </div>
  <div class="footer"><span>Valendor Evolaris · 8×8×8 Canon</span><span>{'5. oldal — 8-Birodalmas Játéktábla' if is_hun else 'Page 5 — 8-Realm Playmat'}</span></div>
</section>

<!-- PAGE 6: PRINTABLE EVOLUTION, TURN & SEAL TRACKER BOARD -->
<section class="page">
  <div>
    <div class="hdr">
      <div>
        <div class="kicker">{'Játéktábla 2/2 · Nyomtatható A4 Követőtábla' if is_hun else 'Playmat 2/2 · Printable A4 Tracker Board'}</div>
        <h1>{'EVOLÚCIÓS, KÖR- & PECSÉTKÖVETŐ TÁBLA' if is_hun else 'EVOLUTION, TURN & SEAL TRACKER BOARD'}</h1>
      </div>
      <span class="badge">{'6 / 6. oldal' if is_hun else 'Page 6 / 6'}</span>
    </div>

    <div style="font-size: 8.5pt; font-weight: 700; color: #5c4217; margin-bottom: 5pt;">
      {'I. 1–3–5–7–9–10 EVOLÚCIÓS PÁLYA (Lv 3: Szövetség · Lv 6: Isteni Szféra & Valendor Mag)' if is_hun else 'I. 1–3–5–7–9–10 EVOLUTION TRACK (Lv 3: Alliance · Lv 6: Divine Domain & Core)'}
    </div>
    <div class="evo-track" style="margin-bottom: 12pt;">
      {"".join(f'<div class="evo-slot"><div style="font-weight:700;">Lv {lv} (&times;{mult})</div><div style="margin:6pt 0;font-size:12pt;">○</div><div style="font-size:7.2pt;color:#555;">{"START" if lv==1 else f"{cost} · {m1}+{m2}"}</div></div>' for lv, mult, cost, m1, m2 in tier_curve)}
    </div>

    <div style="font-size: 8.5pt; font-weight: 700; color: #5c4217; margin-bottom: 5pt;">
      {'II. KAMPÁNY KÖRKÖVETŐ (01–20+) · Pont = 1000 + Démon×150 + Relikvia×200 − Kör×5' if is_hun else 'II. CAMPAIGN TURN TRACK (01–20+) · Score = 1000 + Demons×150 + Relics×200 − Turns×5'}
    </div>
    <div class="turn-grid" style="margin-bottom: 12pt;">{turn_cells}</div>

    <div style="font-size: 8.5pt; font-weight: 700; color: #5c4217; margin-bottom: 5pt;">
      {'III. A 8 LOVAS RELIKVIA PECSÉTHELYEI (2 db: +10% · 4 db: Átoktörő · 8 db: Teljes Apokalipszis)' if is_hun else 'III. THE 8 HORSEMEN RELIC SEAL SLOTS (2: +10% · 4: Curse Ward · 8: Full Apocalypse)'}
    </div>
    <div class="grid-4" style="margin-bottom: 12pt;">
      {"".join(f'<div class="evo-slot"><div style="font-size:7pt;color:#666;">0{idx} · {e(t(h["color"]))}</div><div style="font-weight:700;margin:2pt 0;">{e(t(h["name"]))}</div><div style="font-size:7.5pt;border-top:0.5pt solid #dfd0b2;padding-top:2pt;">{e(t(h["wearable_item"]))}</div></div>' for idx, h in enumerate(data["horsemen"], 1))}
    </div>

    <div style="font-size: 8.5pt; font-weight: 700; color: #5c4217; margin-bottom: 5pt;">
      {'IV. A 8 ÉRZÉK-DÉMON LELEPLEZÉSI NAPLÓ & VÉGJÁTÉK PECSÉT' if is_hun else 'IV. THE 8 SENSE-DEMONS UNMASK LOG & ENDGAME SEAL'}
    </div>
    <div class="grid-2">
      <div class="box">
        {"".join(f'<div style="padding:2pt 0;border-bottom:0.5pt solid #e8dcc4;">☐ <strong>{e(d["name"])}</strong> ({e(d["latin"])}) — {e(t(d["sense"]))}</div>' for d in data["sense_demons"])}
      </div>
      <div class="box">
        <h3>{'Valendor Magja Végjáték Pecsét' if is_hun else 'Valendor Core Endgame Seal'}</h3>
        <div style="padding:3pt 0;border-bottom:0.5pt dashed #cbb58a;">☐ <strong>{'Rend' if is_hun else 'Order'}</strong> ({'Fény + Tűz' if is_hun else 'Light + Fire'})</div>
        <div style="padding:3pt 0;border-bottom:0.5pt dashed #cbb58a;">☐ <strong>{'Egyensúly' if is_hun else 'Balance'}</strong> ({'Föld + Levegő' if is_hun else 'Earth + Air'})</div>
        <div style="padding:3pt 0;border-bottom:0.5pt dashed #cbb58a;">☐ <strong>{'Káosz' if is_hun else 'Chaos'}</strong> ({'Víz + Sötét' if is_hun else 'Water + Dark'})</div>
        <div style="padding:3pt 0;border-bottom:0.5pt dashed #cbb58a;">☐ <strong>{'Szingularitás' if is_hun else 'Singularity'}</strong> ({'Lélek + Energia' if is_hun else 'Soul + Energy'})</div>
        <div style="padding:3pt 0;">☐ <strong>{'Titkos Beme Párbaj' if is_hun else 'Secret Beme Boss Duel'}</strong> (NG+ Paraloid)</div>
      </div>
    </div>
  </div>
  <div class="footer"><span>Valendor Evolaris · 8×8×8 Canon</span><span>{'6. oldal — Evolúciós, Kör- & Pecsétkövető' if is_hun else 'Page 6 — Evolution, Turn & Seal Tracker'}</span></div>
</section>

</body>
</html>
"""


def build_pdfs():
    data = json.loads(DATA_JSON.read_text(encoding="utf-8"))
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    imgs = {
        "world_map": b64_img(ASSETS / "01_Valendor_World_Map.jpg", max_dim=1600, quality=88),
        "pantheon": b64_img(ASSETS / "24_Eight_Gods_Epic_Scene.jpg", max_dim=1600, quality=88),
        "horsemen": b64_img(ASSETS / "04_Horsemen_Portraits.jpg", max_dim=1400, quality=85),
        "relics": b64_img(ASSETS / "03_Horsemen_Relics.jpg", max_dim=1400, quality=85),
    }

    with tempfile.TemporaryDirectory() as tmp:
        for lang, suffix in [("hun", "HUN"), ("eng", "ENG")]:
            html_path = Path(tmp) / f"rulebook_{suffix}.html"
            pdf_path = OUT_DIR / f"Valendor_Evolaris_Rulebook_{suffix}.pdf"
            html_path.write_text(render_html(data, lang, imgs), encoding="utf-8")
            subprocess.check_call([
                "/usr/bin/google-chrome",
                "--headless=new",
                "--disable-gpu",
                "--no-sandbox",
                "--disable-dev-shm-usage",
                "--no-pdf-header-footer",
                f"--print-to-pdf={pdf_path}",
                html_path.as_uri(),
            ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            print(f"Generated {pdf_path} ({pdf_path.stat().st_size / 1024:.1f} KB)")


if __name__ == "__main__":
    build_pdfs()
