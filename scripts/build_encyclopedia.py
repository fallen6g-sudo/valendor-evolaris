#!/usr/bin/env python3
"""
Valendor Evolaris — Self-Contained Bilingual Offline Encyclopedia Builder

Generates a single-file, zero-dependency, print-ready HTML Encyclopedia
(public/encyclopedia.html) embedding:
  - Interactive HUN / ENG toggle & Parchment / Dark theme toggle
  - Print / Save PDF button
  - World Map + 7 Realms & Elemental Alliances
  - All 7 Races & 42 clean zero-clipping Evolution Portraits (inline base64 JPEG)
  - All 8 Three-Form Sense-Demons (24 clean portraits + hidden tells)
  - All 7 Horsemen & 7 Wearable Relics (14 clean portraits + quotes)
  - All 29 Canonical Fauna entries & 6th-Level Divine Domains

Works identically online at /encyclopedia AND completely offline via file://.
"""

import base64
import html
import io
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
DATA_JSON = ROOT / "data" / "valendor_evolaris.json"
ASSETS = ROOT / "public" / "assets"
OUT_HTML = ROOT / "public" / "encyclopedia.html"

HORSEMAN_SLUGS = ["pestilence", "war", "famine", "calamity", "madness", "liar", "death", "fanatic"]


def encode_jpeg_b64(path: Path, max_dim: int = 380, quality: int = 78) -> str:
    im = Image.open(path).convert("RGB")
    im.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, format="JPEG", quality=quality, optimize=True)
    b64 = base64.b64encode(buf.getvalue()).decode("ascii")
    return f"data:image/jpeg;base64,{b64}"


def e(s) -> str:
    return html.escape(str(s or ""), quote=True)


def bi(obj) -> str:
    if isinstance(obj, dict):
        hun = e(obj.get("hun", ""))
        eng = e(obj.get("eng", obj.get("hun", "")))
        return f'<span class="lang-hun">{hun}</span><span class="lang-eng">{eng}</span>'
    return e(obj)


def build():
    data = json.loads(DATA_JSON.read_text(encoding="utf-8"))

    # Embed World Map + all 80 clean portraits as compact inline base64 data URIs
    world_map_uri = encode_jpeg_b64(ASSETS / "01_Valendor_World_Map.jpg", max_dim=1100, quality=80)
    emblems_uri = encode_jpeg_b64(ASSETS / "02_Faction_Emblems.jpg", max_dim=900, quality=78)
    pantheon_uri = encode_jpeg_b64(ASSETS / "23_Eight_Gods_Complete_Pantheon.jpg", max_dim=1200, quality=84)

    race_sections = []
    for r in data["races"]:
        evo_cards = []
        for evo in r["evolutions"]:
            p_path = ASSETS / "portraits" / "evos" / f"{r['id']}_lv{evo['level']}.jpg"
            uri = encode_jpeg_b64(p_path, max_dim=360, quality=78)
            st = evo["stats"]
            divine_badge = ""
            if evo["level"] == 6 and r.get("divine_domain"):
                divine_badge = f'<div class="pill-gold">✦ {bi(r["divine_domain"])}</div>'
            evo_cards.append(f"""
            <article class="card evo-card">
              <div class="portrait-box evo-box">
                <img src="{uri}" alt="{e(evo['name']['hun'])} Lv {evo['level']}" />
                <span class="badge">Lv {evo['level']} · &times;{st['tier_multiplier']}</span>
              </div>
              <div class="card-body">
                <div class="row-between">
                  <h4>{bi(evo['name'])}</h4>
                  <span class="mono muted">PWR {st['power_rating']}</span>
                </div>
                <div class="sub">{bi(evo['form'])} · {bi(evo['lifespan'])}</div>
                {divine_badge}
                <div class="stat-grid mono">
                  <div><span>HP</span><b>{st['hp']}</b></div>
                  <div><span>ATK</span><b>{st['atk']}</b></div>
                  <div><span>MAG</span><b>{st['mag_psy']}</b></div>
                  <div><span>DEF</span><b>{st['def']}</b></div>
                  <div><span>SPD</span><b>{st['spd']}</b></div>
                </div>
                <div class="meta-lines">
                  <div><b><span class="lang-hun">Hátas:</span><span class="lang-eng">Mount:</span></b> {bi(evo['mount'])}</div>
                  <div><b><span class="lang-hun">Környezet:</span><span class="lang-eng">Habitat:</span></b> {bi(evo['preferred_environment'])}</div>
                </div>
              </div>
            </article>
            """)

        race_sections.append(f"""
        <section id="race-{e(r['id'])}" class="chapter">
          <div class="chapter-head">
            <div>
              <div class="kicker">{e(r['country'])} · {bi(r['element'])} · {bi(r['philosophy'])}</div>
              <h3>{e(r['name'])}</h3>
            </div>
            <div class="pill-gold">✦ Lv 6: {bi(r['divine_domain'])}</div>
          </div>
          <div class="facts-grid">
            <div class="fact"><span><span class="lang-hun">Eredet / Jellemző</span><span class="lang-eng">Origin / Trait</span></span><b>{bi(r['origin'])} · {bi(r['trait'])}</b></div>
            <div class="fact"><span><span class="lang-hun">Fegyverzet</span><span class="lang-eng">Weapons</span></span><b>{bi(r['light_weapon'])} / {bi(r['heavy_weapon'])}</b></div>
            <div class="fact"><span><span class="lang-hun">Gazdaság</span><span class="lang-eng">Economy</span></span><b>{bi(r['currency'])} · {bi(r['main_material'])} + {bi(r['secondary_material'])}</b></div>
            <div class="fact"><span><span class="lang-hun">Képesség / Paszív</span><span class="lang-eng">Skill / Passive</span></span><b>{bi(r['main_skill'])} / {bi(r['passive'])}</b></div>
          </div>
          <div class="grid-3">{''.join(evo_cards)}</div>
        </section>
        """)

    demon_cards = []
    for d in data["sense_demons"]:
        d_id = d["id"]
        h_uri = encode_jpeg_b64(ASSETS / "portraits" / "demons" / f"{d_id}_human.jpg", max_dim=320, quality=78)
        o_uri = encode_jpeg_b64(ASSETS / "portraits" / "demons" / f"{d_id}_other.jpg", max_dim=320, quality=78)
        t_uri = encode_jpeg_b64(ASSETS / "portraits" / "demons" / f"{d_id}_true.jpg", max_dim=320, quality=78)
        demon_cards.append(f"""
        <article class="card demon-card">
          <div class="card-body">
            <div class="row-between">
              <h4>#{d['index']} · {e(d['name'])}</h4>
              <span class="pill">{e(d['latin'])} · {bi(d['sense'])}</span>
            </div>
            <div class="demon-triptych">
              <figure><img src="{h_uri}" alt="{e(d['name'])} Human" /><figcaption><span class="lang-hun">Emberi álca</span><span class="lang-eng">Human Guise</span></figcaption></figure>
              <figure><img src="{o_uri}" alt="{e(d['name'])} Other-Race" /><figcaption><span class="lang-hun">Más fajú álca</span><span class="lang-eng">Other-Race</span></figcaption></figure>
              <figure><img src="{t_uri}" alt="{e(d['name'])} True Form" /><figcaption><span class="lang-hun">Igazi démon</span><span class="lang-eng">True Form</span></figcaption></figure>
            </div>
            <div class="meta-lines">
              <div><b><span class="lang-hun">Elem & Bűnök:</span><span class="lang-eng">Element & Sins:</span></b> {bi(d['primary_element'])} · {bi(d['deadly_sin'])} ({bi(d['sin_1'])}, {bi(d['sin_2'])})</div>
              <div><b><span class="lang-hun">Emberi álca:</span><span class="lang-eng">Human Guise:</span></b> {bi(d['forms']['human_guise'])}</div>
              <div><b><span class="lang-hun">Rejtett jel:</span><span class="lang-eng">Hidden Tell:</span></b> {bi(d['forms']['hidden_tell'])}</div>
              <div><b><span class="lang-hun">Más fajú álca:</span><span class="lang-eng">Other-Race Guise:</span></b> {bi(d['forms']['other_race_guise'])}</div>
            </div>
          </div>
        </article>
        """)

    horsemen_cards = []
    for h_obj in data["horsemen"]:
        slug = HORSEMAN_SLUGS[h_obj["index"] - 1]
        hm_uri = encode_jpeg_b64(ASSETS / "portraits" / "horsemen" / f"{slug}.jpg", max_dim=340, quality=78)
        rel_uri = encode_jpeg_b64(ASSETS / "portraits" / "relics" / f"{slug}.jpg", max_dim=320, quality=78)
        horsemen_cards.append(f"""
        <article class="card">
          <div class="card-body">
            <div class="row-between">
              <h4>0{h_obj['index']} · {bi(h_obj['name'])}</h4>
              <span class="pill">{bi(h_obj['color'])} · {bi(h_obj['wearable_item'])}</span>
            </div>
            <div class="hm-pair">
              <img src="{hm_uri}" alt="{e(h_obj['name']['eng'])}" />
              <img src="{rel_uri}" alt="{e(h_obj['wearable_item']['eng'])}" />
            </div>
            <blockquote class="quote">&ldquo;{bi(h_obj['description'])}&rdquo;</blockquote>
            <div class="meta-lines">
              <div><b><span class="lang-hun">Szimbólum:</span><span class="lang-eng">Symbol:</span></b> {bi(h_obj['symbol'])}</div>
              <div><b><span class="lang-hun">Relikvia motívum:</span><span class="lang-eng">Relic Motif:</span></b> {bi(h_obj['item_motif'])}</div>
            </div>
          </div>
        </article>
        """)

    alliance_cards = []
    for al in data["elemental_alliances"]:
        pair_txt = " + ".join(bi(p) for p in al["pair"])
        alliance_cards.append(f"""
        <article class="card">
          <div class="card-body">
            <h4>{bi(al['outcome'])}</h4>
            <div class="sub">{pair_txt}</div>
            <p>{bi(al['note'])}</p>
          </div>
        </article>
        """)

    import unicodedata, re as _re
    def fauna_slug(name: str) -> str:
        norm = unicodedata.normalize("NFD", str(name or ""))
        ascii_only = "".join(ch for ch in norm if unicodedata.category(ch) != "Mn").lower()
        return _re.sub(r"[^a-z0-9]+", "_", ascii_only).strip("_")

    fauna_sections = []
    for cat in data["fauna"]:
        cards_html = []
        for ent in cat["entries"]:
            slug = fauna_slug(ent["name"])
            f_uri = encode_jpeg_b64(ASSETS / "portraits" / "fauna" / f"{slug}.jpg", max_dim=320, quality=80)
            note_html = f'<div class="sub">{e(ent["note"])}</div>' if ent.get("note") else ""
            cards_html.append(f"""
            <article class="card">
              <div class="portrait-box" style="height:210px;"><img src="{f_uri}" alt="{e(ent['name'])}" /></div>
              <div class="card-body">
                <h4>{e(ent['name'])}</h4>
                {note_html}
              </div>
            </article>
            """)
        fauna_sections.append(f"""
        <h3 style="margin:22px 0 10px; font-size:17px; color:var(--gold);">{bi(cat['category'])} ({len(cat['entries'])})</h3>
        <div class="grid-3">{''.join(cards_html)}</div>
        """)
    fauna_cards = fauna_sections

    backstory_cards = []
    for act in data.get("master_backstory", []):
        backstory_cards.append(f"""
        <article class="card">
          <div class="card-body">
            <div class="kicker">{bi(act['title'])}</div>
            <p style="margin:4px 0 0;font-size:12.5px;">{bi(act['body'])}</p>
          </div>
        </article>
        """)

    toc_races = "".join(f'<a href="#race-{e(r["id"])}">{e(r["name"])}</a>' for r in data["races"])

    doc = f"""<!DOCTYPE html>
<html lang="hu" data-lang="hun">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Valendor Evolaris — Illustrated Lore &amp; Art Encyclopedia (Offline Edition)</title>
  <style>
    :root {{
      --bg: #111419; --card: #191e26; --content: #212732; --fg: #ece6d9; --muted: #a6a093;
      --border: #313948; --gold: #d9a441; --gold-soft: rgba(217,164,65,0.16);
    }}
    html.light {{
      --bg: #f4efe4; --card: #fbf8f1; --content: #efe8d8; --fg: #1d1a14; --muted: #5c5346;
      --border: #d5cab6; --gold: #9e6b17; --gold-soft: rgba(158,107,23,0.12);
    }}
    * {{ box-sizing: border-box; }}
    body {{ margin: 0; font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; background: var(--bg); color: var(--fg); line-height: 1.5; }}
    html[data-lang="hun"] .lang-eng {{ display: none; }}
    html[data-lang="eng"] .lang-hun {{ display: none; }}
    .topbar {{ position: sticky; top: 0; z-index: 40; background: var(--card); border-bottom: 1px solid var(--border); padding: 10px 16px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; }}
    .topbar .links {{ display: flex; flex-wrap: wrap; gap: 8px; align-items: center; font-size: 12px; }}
    .topbar a, .topbar button {{ color: var(--fg); background: var(--content); border: 1px solid var(--border); border-radius: 8px; padding: 6px 10px; font-size: 12px; font-weight: 600; text-decoration: none; cursor: pointer; }}
    .topbar button.primary {{ background: var(--gold); color: #111; border-color: var(--gold); }}
    .wrap {{ max-width: 1180px; margin: 0 auto; padding: 24px 16px 64px; }}
    .hero {{ background: var(--card); border: 1px solid var(--border); border-radius: 18px; overflow: hidden; margin-bottom: 24px; }}
    .hero img {{ width: 100%; max-height: 460px; object-fit: cover; display: block; }}
    .hero-copy {{ padding: 20px 24px; }}
    .kicker {{ font-size: 11px; font-weight: 800; letter-spacing: 0.1em; text-transform: uppercase; color: var(--gold); }}
    h1 {{ margin: 4px 0 8px; font-size: 32px; letter-spacing: -0.02em; }}
    h2 {{ font-size: 22px; margin: 36px 0 14px; border-bottom: 2px solid var(--border); padding-bottom: 6px; }}
    h3 {{ margin: 4px 0; font-size: 22px; }}
    h4 {{ margin: 0; font-size: 15px; }}
    .toc {{ display: flex; flex-wrap: wrap; gap: 8px; margin-top: 14px; }}
    .toc a {{ font-size: 12px; padding: 5px 10px; border-radius: 999px; background: var(--content); border: 1px solid var(--border); color: var(--fg); text-decoration: none; font-weight: 600; }}
    .toc a:hover {{ border-color: var(--gold); }}
    .chapter {{ margin-top: 28px; page-break-inside: avoid; }}
    .chapter-head {{ display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 12px; }}
    .facts-grid {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; margin-bottom: 14px; }}
    .fact {{ background: var(--card); border: 1px solid var(--border); border-radius: 10px; padding: 10px 12px; font-size: 12px; display: flex; flex-direction: column; gap: 3px; }}
    .fact span {{ color: var(--muted); font-size: 11px; }}
    .grid-3 {{ display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 14px; }}
    .grid-2 {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(360px, 1fr)); gap: 16px; }}
    .card {{ background: var(--card); border: 1px solid var(--border); border-radius: 14px; overflow: hidden; display: flex; flex-direction: column; break-inside: avoid; }}
    .card-body {{ padding: 14px; display: flex; flex-direction: column; gap: 8px; font-size: 12.5px; }}
    .portrait-box {{ position: relative; background: #1e2226; display: flex; align-items: center; justify-content: center; padding: 8px; border-bottom: 1px solid var(--border); }}
    .evo-box {{ height: 320px; }}
    .portrait-box img {{ max-width: 100%; max-height: 100%; object-fit: contain; display: block; border-radius: 6px; }}
    .badge {{ position: absolute; top: 8px; left: 8px; font-size: 11px; font-weight: 700; padding: 3px 8px; border-radius: 6px; background: rgba(17,20,25,0.88); color: #f5f0e5; border: 1px solid var(--border); }}
    .row-between {{ display: flex; align-items: center; justify-content: space-between; gap: 8px; }}
    .sub {{ font-size: 12px; color: var(--muted); }}
    .mono {{ font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }}
    .muted {{ color: var(--muted); font-size: 11px; }}
    .pill {{ font-size: 11px; padding: 3px 8px; border-radius: 999px; background: var(--content); border: 1px solid var(--border); font-weight: 600; }}
    .pill-gold {{ font-size: 11.5px; padding: 4px 10px; border-radius: 8px; background: var(--gold-soft); border: 1px solid var(--gold); font-weight: 700; display: inline-block; }}
    .stat-grid {{ display: grid; grid-template-columns: repeat(5, 1fr); gap: 4px; text-align: center; background: var(--content); border: 1px solid var(--border); border-radius: 8px; padding: 6px 4px; font-size: 11px; }}
    .stat-grid span {{ display: block; color: var(--muted); font-size: 10px; }}
    .meta-lines {{ display: flex; flex-direction: column; gap: 4px; color: var(--muted); font-size: 12px; }}
    .meta-lines b {{ color: var(--fg); }}
    .demon-triptych {{ display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 6px 0; }}
    .demon-triptych figure {{ margin: 0; background: #1e2226; border: 1px solid var(--border); border-radius: 8px; padding: 4px; text-align: center; }}
    .demon-triptych img {{ width: 100%; height: 170px; object-fit: contain; display: block; }}
    .demon-triptych figcaption {{ font-size: 10px; color: #c7c0b0; padding-top: 3px; }}
    .hm-pair {{ display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }}
    .hm-pair img {{ width: 100%; height: 210px; object-fit: contain; background: #1e2226; border: 1px solid var(--border); border-radius: 8px; padding: 4px; }}
    .quote {{ margin: 4px 0; padding: 8px 12px; border-left: 3px solid var(--gold); background: var(--content); border-radius: 6px; font-style: italic; font-size: 12.5px; }}
    .chip-wrap {{ display: flex; flex-wrap: wrap; gap: 6px; }}
    .chip {{ font-size: 11.5px; padding: 4px 8px; border-radius: 8px; background: var(--content); border: 1px solid var(--border); }}
    @media print {{
      .topbar {{ display: none !important; }}
      body {{ background: #fff !important; color: #111 !important; }}
      .card {{ border-color: #999 !important; }}
    }}
  </style>
</head>
<body>
  <header class="topbar">
    <div class="links">
      <strong style="color:var(--gold)">Valendor Evolaris</strong>
      <a href="/">&larr; Hub</a>
      <a href="#backstory"><span class="lang-hun">Mester Háttértörténet</span><span class="lang-eng">Master Backstory</span></a>
      <a href="#races"><span class="lang-hun">8 Faj &amp; 48 Evolúció</span><span class="lang-eng">8 Races &amp; 48 Evos</span></a>
      <a href="#demons"><span class="lang-hun">8 Érzék-Démon</span><span class="lang-eng">8 Sense-Demons</span></a>
      <a href="#horsemen"><span class="lang-hun">8 Lovas &amp; Relikviák</span><span class="lang-eng">8 Horsemen &amp; Relics</span></a>
      <a href="#alliances"><span class="lang-hun">Szövetségek &amp; Fauna</span><span class="lang-eng">Alliances &amp; Fauna</span></a>
    </div>
    <div class="links">
      <button type="button" onclick="setLang('hun')">HUN</button>
      <button type="button" onclick="setLang('eng')">ENG</button>
      <button type="button" onclick="document.documentElement.classList.toggle('light')"><span class="lang-hun">Világos / Sötét</span><span class="lang-eng">Light / Dark</span></button>
      <button type="button" class="primary" onclick="window.print()"><span class="lang-hun">PDF / Nyomtatás</span><span class="lang-eng">Print / Save PDF</span></button>
    </div>
  </header>

  <main class="wrap">
    <section class="hero">
      <img src="{world_map_uri}" alt="Valendor Evolaris World Map" />
      <div class="hero-copy">
        <div class="kicker"><span class="lang-hun">Offline Illusztrált Enciklopédia · 8 × 8 × 8 Kánon · 117 Tiszta Portré</span><span class="lang-eng">Offline Illustrated Encyclopedia · 8 × 8 × 8 Canon · 117 Isolated Portraits</span></div>
        <h1>Valendor Evolaris</h1>
        <p style="margin:0;color:var(--muted);max-width:780px;font-size:14px;">
          <span class="lang-hun">Teljes, önállóan is megnyitható kétnyelvű világépítő enciklopédia: 8 faj (köztük a Vektroid Nexalorból), 48 evolúciós fokozat (1–3–5–7–9–10 skála), 6+2 Isteni Szféra, 8 háromalakú Érzék-Démon (Deus Ex teremtményei), a 8 Lovas és hordozható tárgyai (Beme teremtményei), 4 Elemi Szövetség és 29 őshonos fauna.</span>
          <span class="lang-eng">Complete self-contained bilingual worldbuilding encyclopedia: 8 races (including Vektroid from Nexalor), 48 evolution tiers (1–3–5–7–9–10 curve), 6+2 Divine Domains, 8 three-form Sense-Demons (creations of emotionless Deus Ex), the 8 Horsemen &amp; wearable relics (creations of Beme), 4 Elemental Alliances, and 29 canonical fauna.</span>
        </p>
        <div class="toc">
          <a href="#backstory"><span class="lang-hun">Mester Lore (4 Felvonás)</span><span class="lang-eng">Master Backstory (4 Acts)</span></a>
          {toc_races}
          <a href="#demons"><span class="lang-hun">8 Érzék-Démon</span><span class="lang-eng">8 Sense-Demons</span></a>
          <a href="#horsemen"><span class="lang-hun">8 Lovas</span><span class="lang-eng">8 Horsemen</span></a>
          <a href="#alliances"><span class="lang-hun">4 Szövetség</span><span class="lang-eng">4 Alliances</span></a>
          <a href="#fauna">Fauna (29)</a>
        </div>
      </div>
    </section>

    <section id="backstory" style="margin-bottom:24px;">
      <h2 style="margin-top:0;"><span class="lang-hun">Kanonikus Mester Háttértörténet (4 Felvonás)</span><span class="lang-eng">Canonical Master Backstory (4 Acts)</span></h2>
      <div class="grid-2">{''.join(backstory_cards)}</div>
    </section>

    <section class="card" style="margin-bottom:24px;">
      <div class="card-body">
        <div class="kicker"><span class="lang-hun">A Hat 6. Szintű Isten — Panteon (E · Gorth · Dlord · Re'zh · Still · F'hadark)</span><span class="lang-eng">The Six Level-6 Ascended Gods — Pantheon (E · Gorth · Dlord · Re'zh · Still · F'hadark)</span></div>
        <img src="{pantheon_uri}" alt="The Six Level-6 Gods of Valendor Together" style="width:100%;max-height:440px;object-fit:contain;background:#0e121a;border-radius:10px;" />
        <p style="margin:4px 0 0;font-size:13px;">
          <span class="lang-hun">E (Tudás — Egó / Fejlesztés) · Gorth (Erő — Túlélés / Becsület) · Dlord (Háború — Ellentétek / Feszültség) · Re'zh (Élet — Alkalmazkodás / Evolúció) · Still (Halál — Mozdulatlanság / Kitartás) · F'hadark (Fény — Jóslás / Rend) — középen Beme (Lét — Teremtés / Irányítás), vele szemben Nexalorban Deus Ex (Gép — Kód / Autonómia).</span>
          <span class="lang-eng">E (Knowledge — Ego / Upgrade) · Gorth (Power — Survival / Honor) · Dlord (War — Opposites / Tension) · Re'zh (Life — Adaptation / Evolution) · Still (Death — Stillness / Persistence) · F'hadark (Light — Divination / Order) — centered around Beme (Being — Creation / Control), opposite Nexalor's Deus Ex (Machine — Code / Autonomy).</span>
        </p>
      </div>
    </section>

    <section class="card" style="margin-bottom:24px;">
      <div class="card-body">
        <div class="kicker"><span class="lang-hun">Birodalmi Címerek &amp; A Két Teremtő</span><span class="lang-eng">Realm Emblems &amp; The Two Creators</span></div>
        <img src="{emblems_uri}" alt="Valendor Faction Emblems" style="width:100%;max-height:300px;object-fit:contain;background:#1e2226;border-radius:10px;" />
        <p style="margin:4px 0 0;font-size:13px;">{bi(data['paraloid_lore'])}</p>
      </div>
    </section>

    <h2 id="races"><span class="lang-hun">I. A 8 Faj &amp; 48 Evolúciós Fokozat</span><span class="lang-eng">I. The 8 Races &amp; 48 Evolution Tiers</span></h2>
    {''.join(race_sections)}

    <h2 id="demons"><span class="lang-hun">II. A 8 Háromalakú Érzék-Démon (Deus Ex Teremtményei)</span><span class="lang-eng">II. The 8 Three-Form Sense-Demons (Creations of Deus Ex)</span></h2>
    <div class="grid-2">{''.join(demon_cards)}</div>

    <h2 id="horsemen"><span class="lang-hun">III. A 8 Lovas &amp; Hordozható Relikviáik (Beme Teremtményei)</span><span class="lang-eng">III. The 8 Horsemen &amp; Wearable Relics (Creations of Beme)</span></h2>
    <div class="grid-2">{''.join(horsemen_cards)}</div>

    <h2 id="alliances"><span class="lang-hun">IV. A 4 Elemi Szövetség</span><span class="lang-eng">IV. The 4 Elemental Alliances</span></h2>
    <div class="grid-2">{''.join(alliance_cards)}</div>

    <h2 id="fauna"><span class="lang-hun">V. Valendor Őshonos Faunája (29 faj)</span><span class="lang-eng">V. Canonical Fauna of Valendor (29 Entries)</span></h2>
    {''.join(fauna_cards)}
  </main>

  <script>
    function setLang(l) {{
      document.documentElement.setAttribute('data-lang', l);
      document.documentElement.lang = l === 'hun' ? 'hu' : 'en';
      try {{ localStorage.setItem('valendor_lang', l); }} catch (_e) {{}}
    }}
    try {{
      const saved = localStorage.getItem('valendor_lang');
      if (saved === 'eng' || saved === 'hun') setLang(saved);
      if (localStorage.getItem('valendor_theme') === 'light') document.documentElement.classList.add('light');
    }} catch (_e) {{}}
  </script>
</body>
</html>
"""
    OUT_HTML.write_text(doc, encoding="utf-8")
    size_kb = OUT_HTML.stat().st_size / 1024
    print(f"Built offline self-contained encyclopedia -> {OUT_HTML} ({size_kb:.1f} KB)")


if __name__ == "__main__":
    build()
