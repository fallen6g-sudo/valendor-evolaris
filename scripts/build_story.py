#!/usr/bin/env python3
"""Build both the interactive illustrated Web-Book Reader (public/story.html)
and the print-ready illustrated A4 Novel PDF (public/downloads/Valendor_Evolaris_Regeny_HUN.pdf)
from docs/Valendor_Evolaris_Chronicle_HUN.md.
"""
import base64
import html
import io
import re
import subprocess
import tempfile
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
MD_PATH = ROOT / "docs" / "Valendor_Evolaris_Chronicle_HUN.md"
ASSETS = ROOT / "public" / "assets"
OUT_HTML = ROOT / "public" / "story.html"
OUT_PDF = ROOT / "public" / "downloads" / "Valendor_Evolaris_Regeny_HUN.pdf"

CHAPTER_ART = [
    # 0: Prológus
    {
        "banner": "01_Valendor_World_Map.jpg",
        "caption": "Valendor Evolaris — A 8 Birodalom világtérképe (Nexalorral délen)",
        "portraits": [],
    },
    # 1: I. Fejezet — A Súly és a Kő
    {
        "banner": "07_Evolution_Aerithar.jpg",
        "caption": "Elareth & Gorventhar — Tear (Aerithar), Gobh (Gorhûn) és Vész, a negyedik Lovas",
        "portraits": [
            ("portraits/evos/aerithar_lv1.jpg", "Tear · Lv 1"),
            ("portraits/evos/gorhun_lv1.jpg", "Gobh · Lv 1"),
            ("portraits/horsemen/calamity.jpg", "Vész · Lovas"),
        ],
    },
    # 2: II. Fejezet — Parázs és Fény
    {
        "banner": "09_Evolution_Drahmari.jpg",
        "caption": "Khelldomar & Cealmyra — Doma, Feather és a leleplezett V'eman (Superbia)",
        "portraits": [
            ("portraits/evos/drahmari_lv3.jpg", "Doma · Lv 3"),
            ("portraits/evos/heliark_lv3.jpg", "Feather · Lv 3"),
            ("portraits/demons/v_eman_true.jpg", "V'eman · Igazi alak"),
        ],
    },
    # 3: III. Fejezet — Az Árapály és a Csend
    {
        "banner": "10_Evolution_Xerian.jpg",
        "caption": "Evoxira & Drahquloth — Wulg'n, Shatall, Yell\"Owe és Halál köpenye",
        "portraits": [
            ("portraits/evos/xerian_lv3.jpg", "Wulg'n · Lv 3"),
            ("portraits/evos/stelmar_lv4.jpg", "Shatall · Lv 4"),
            ("portraits/demons/yell_owe_true.jpg", 'Yell"Owe · Irigység'),
        ],
    },
    # 4: IV. Fejezet — Az Üres Páncél Ébredése
    {
        "banner": "22_Evolution_Vektroid.jpg",
        "caption": "Nexalor — Si'ri → Al'exa (Üres Páncél) → Vek'tor → Gem'ini → X-tray → Deus Ex",
        "portraits": [
            ("portraits/evos/vektroid_lv2.jpg", "Al'exa · Lv 2"),
            ("portraits/evos/vektroid_lv4.jpg", "Gem'ini · Lv 4"),
            ("portraits/evos/vektroid_lv6.jpg", "Deus Ex · Lv 6"),
        ],
    },
    # 5: V. Fejezet — A Kék Szemüveg Próbája
    {
        "banner": "04_Horsemen_Portraits.jpg",
        "caption": "A 8 Lovas próbája — Fanatikus kék szemüvege és V'Ale'Ekor árulása",
        "portraits": [
            ("portraits/horsemen/fanatic.jpg", "Fanatikus · 8. Lovas"),
            ("portraits/relics/fanatic.jpg", "Kék Szemüveg"),
            ("portraits/demons/v_ale_ekor_true.jpg", "V'Ale'Ekor · Térérzék"),
        ],
    },
    # 6: VI. Fejezet — A Két Teremtő Árnyékában
    {
        "banner": "05_Sense_Demons_True_Forms.jpg",
        "caption": "Deus Ex érzelemmentes ítélete és a 8 érző Érzék-Démon végső gyűrűje",
        "portraits": [
            ("portraits/evos/vektroid_lv5.jpg", "X-tray · Lv 5"),
            ("portraits/evos/vektroid_lv6.jpg", "Deus Ex · NULL-LINK"),
            ("portraits/demons/horelaa_th_true.jpg", "Horelaa'th · Idő"),
        ],
    },
    # 7: VII. Fejezet — A Hatodik Szint: Valendor Magja
    {
        "banner": "24_Eight_Gods_Epic_Scene.jpg",
        "caption": "A 8 Istenség Panteonja — a hat 6. szintű bajnok, Beme és Deus Ex",
        "portraits": [
            ("portraits/evos/aerithar_lv6.jpg", "E · Tudás"),
            ("portraits/evos/gorhun_lv6.jpg", "Gorth · Erő"),
            ("portraits/evos/paraloid_lv6.jpg", "Beme · Lét"),
        ],
    },
    # 8: VIII. Fejezet — A Tragikus Teremtés-Hurok
    {
        "banner": "20_Six_Level6_Gods_Pantheon.jpg",
        "caption": "A Hat Ősi Isten visszatérése a Kezdetbe — majd eggyé olvadásuk Valendor földjével",
        "portraits": [
            ("portraits/evos/drahmari_lv6.jpg", "Dlord · Háború"),
            ("portraits/evos/xerian_lv6.jpg", "Re'zh · Élet"),
            ("portraits/evos/stelmar_lv6.jpg", "Still · Halál"),
        ],
    },
    # 9: Epilógus
    {
        "banner": "23_Eight_Gods_Complete_Pantheon.jpg",
        "caption": "Valendor tovább él — a hat földbe olvadt isten hangja örökre a talajban marad",
        "portraits": [
            ("portraits/evos/heliark_lv6.jpg", "F'hadark · Fény"),
            ("portraits/evos/paraloid_lv6.jpg", "Beme · 8 Lovas"),
            ("portraits/evos/vektroid_lv6.jpg", "Deus Ex · 8 Démon"),
        ],
    },
]


def inline_md(text: str) -> str:
    s = html.escape(text, quote=True)
    s = re.sub(r"`([^`]+)`", r"<code>\1</code>", s)
    s = re.sub(r"\*\*([^*]+)\*\*", r"<strong>\1</strong>", s)
    s = re.sub(r"\*([^*]+)\*", r"<em>\1</em>", s)
    return s


def parse_chapters(md_text: str):
    lines = md_text.splitlines()
    chapters = []
    cur = None
    for raw in lines:
        line = raw.strip()
        if line.startswith("## ") and not line.startswith("## A Földbe Olvadt"):
            if cur:
                chapters.append(cur)
            cur = {"title": line[3:].strip(), "blocks": []}
        elif cur is not None:
            if not line or line == "---":
                continue
            if line.startswith("> "):
                txt = line[2:].strip()
                if cur["blocks"] and cur["blocks"][-1]["type"] == "deus":
                    cur["blocks"][-1]["lines"].append(txt)
                else:
                    cur["blocks"].append({"type": "deus", "lines": [txt]})
            elif line.startswith("- "):
                item = line[2:].strip()
                if cur["blocks"] and cur["blocks"][-1]["type"] == "list":
                    cur["blocks"][-1]["items"].append(item)
                else:
                    cur["blocks"].append({"type": "list", "items": [item]})
            elif line.startswith("*") and line.endswith("*") and not line.startswith("**") and len(line) > 4:
                cur["blocks"].append({"type": "whisper", "text": line.strip("*")})
            else:
                cur["blocks"].append({"type": "p", "text": line})
    if cur:
        chapters.append(cur)
    return chapters


def render_blocks_html(blocks):
    out = []
    first_p = True
    for b in blocks:
        if b["type"] == "deus":
            inner = "<br/>".join(inline_md(x.strip("`")) for x in b["lines"])
            out.append(f'<div class="deus-log">{inner}</div>')
        elif b["type"] == "whisper":
            out.append(f'<p class="beme-whisper">{inline_md(b["text"])}</p>')
        elif b["type"] == "list":
            items = "".join(f"<li>{inline_md(i)}</li>" for i in b["items"])
            out.append(f'<ul class="ascend-list">{items}</ul>')
        else:
            cls = ' class="dropcap"' if first_p and not b["text"].startswith("—") else ""
            if cls:
                first_p = False
            out.append(f"<p{cls}>{inline_md(b['text'])}</p>")
    return "\n".join(out)


def b64_img(rel_path: str, max_dim=1400, quality=85) -> str:
    img = Image.open(ASSETS / rel_path).convert("RGB")
    if max(img.size) > max_dim:
        img.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=quality, optimize=True)
    return "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode("ascii")


def build_web_reader(chapters):
    toc_links = "\n".join(
        f'<a href="#ch-{i}" class="toc-link block px-3 py-1.5 rounded-lg text-xs hover:bg-[var(--secondary)] text-[var(--muted-foreground)] hover:text-[var(--foreground)] truncate">{html.escape(ch["title"])}</a>'
        for i, ch in enumerate(chapters)
    )

    ch_sections = []
    for i, ch in enumerate(chapters):
        art = CHAPTER_ART[i] if i < len(CHAPTER_ART) else CHAPTER_ART[0]
        portraits_html = ""
        if art["portraits"]:
            p_cards = "".join(
                f"""
                <figure class="rounded-xl overflow-hidden border border-[var(--card-border)] bg-[var(--background)] p-1.5 text-center">
                  <img src="/assets/{p_src}" alt="{html.escape(p_lbl)}" loading="lazy" class="w-full h-44 sm:h-52 object-contain rounded-lg block mx-auto" />
                  <figcaption class="text-[11px] font-semibold text-[var(--muted-foreground)] mt-1">{html.escape(p_lbl)}</figcaption>
                </figure>"""
                for p_src, p_lbl in art["portraits"]
            )
            portraits_html = f'<div class="grid grid-cols-3 gap-2.5 my-5">{p_cards}</div>'

        ch_sections.append(f"""
        <article id="ch-{i}" class="story-chapter bg-[var(--card)] border border-[var(--border)] rounded-2xl overflow-hidden shadow-sm">
          <div class="relative bg-[var(--background)] border-b border-[var(--card-border)]">
            <img src="/assets/{art['banner']}" alt="{html.escape(ch['title'])}" loading="lazy" class="w-full max-h-[26rem] object-cover object-center block" />
            <div class="px-5 py-2 bg-[var(--content)] border-t border-[var(--card-border)] text-[11px] text-[var(--muted-foreground)] flex items-center justify-between gap-2">
              <span>{html.escape(art['caption'])}</span>
              <span class="font-mono shrink-0">{i + 1} / {len(chapters)}</span>
            </div>
          </div>
          <div class="p-5 sm:p-8 space-y-4">
            <h2 class="story-heading text-xl sm:text-2xl font-black tracking-tight text-[var(--foreground)] border-b border-[var(--card-border)] pb-3">
              {html.escape(ch['title'])}
            </h2>
            {portraits_html}
            <div class="story-prose space-y-3.5 text-[var(--foreground)]">
              {render_blocks_html(ch['blocks'])}
            </div>
          </div>
        </article>
        """)

    html_doc = f"""<!DOCTYPE html>
<html lang="hu">
<head>
  <link rel="stylesheet" href="/theme.css" />
  <script>if(localStorage.getItem("valendor_theme")==="light")document.documentElement.classList.add("light");</script>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Valendor Evolaris — A Földbe Olvadt Istenek Krónikája (Regény)</title>
  <script src="https://www.gstatic.com/antigravity/web/dev/tailwindcss.min.js"></script>
  <style>
    .story-heading {{ font-family: Georgia, "Times New Roman", serif; }}
    .story-prose {{ font-family: Georgia, "Times New Roman", serif; font-size: var(--story-size, 1.06rem); line-height: 1.82; }}
    .story-prose p.dropcap::first-letter {{
      float: left; font-size: 3.1em; line-height: 0.85; padding-right: 0.14em; padding-top: 0.06em;
      font-weight: 800; color: var(--primary);
    }}
    .beme-whisper {{
      font-style: italic; color: var(--muted-foreground);
      border-left: 3px solid var(--primary); padding: 0.65rem 1rem;
      background: var(--content); border-radius: 0 0.65rem 0.65rem 0;
    }}
    .deus-log {{
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.82rem; line-height: 1.6;
      border: 1px solid #38bdf8; background: rgba(14, 116, 144, 0.14); color: #7dd3fc;
      padding: 0.75rem 1rem; border-radius: 0.65rem;
    }}
    html.light .deus-log {{ background: #ecfeff; color: #0e7490; border-color: #0284c7; }}
    .ascend-list {{ list-style: disc; padding-left: 1.4rem; display: grid; gap: 0.4rem; }}
    html {{ scroll-behavior: smooth; }}
  </style>
</head>
<body class="bg-[var(--background)] text-[var(--foreground)] antialiased m-0 p-0">
  <div class="valendor-backbar no-print">
    <a href="/">&larr; Valendor Evolaris Hub</a>
    <div style="display:flex;gap:0.5rem;align-items:center;flex-wrap:wrap;">
      <a href="/story" style="font-weight:700;color:var(--primary);">Regény</a>
      <a href="/play">Play RPG</a>
      <a href="/explorer">Codex</a>
      <a href="/tabletop">Tabletop A4</a>
      <a href="/pitch">Pitch Deck</a>
      <button type="button" onclick="const l=document.documentElement.classList.toggle('light');localStorage.setItem('valendor_theme',l?'light':'dark');">Theme</button>
    </div>
  </div>

  <!-- Hero Book Cover -->
  <header class="relative overflow-hidden border-b border-[var(--border)]">
    <img src="/assets/24_Eight_Gods_Epic_Scene.jpg" alt="Valendor Evolaris — A Földbe Olvadt Istenek Krónikája" class="w-full h-64 sm:h-80 object-cover object-center block" />
    <div class="absolute inset-0 bg-gradient-to-t from-[var(--background)] via-[var(--background)]/65 to-transparent flex items-end">
      <div class="max-w-5xl mx-auto w-full px-4 sm:px-6 pb-6 space-y-2">
        <div class="text-xs font-bold uppercase tracking-widest" style="color:var(--primary)">Kanonikus Illusztrált Fantasy Kisregény · 8 × 8 × 8</div>
        <h1 class="story-heading text-2xl sm:text-4xl font-black tracking-tight text-[var(--foreground)]">Valendor Evolaris — A Földbe Olvadt Istenek Krónikája</h1>
        <p class="text-xs sm:text-sm text-[var(--muted-foreground)] max-w-2xl">Prológus + 8 Fejezet + Epilógus · A 6 ősi bajnok, Nexalor üres páncélja, Beme 8 Lovasa, az érzelemmentes Deus Ex és a Tragikus Teremtés-Hurok.</p>
        <div class="flex flex-wrap items-center gap-2 pt-1">
          <a href="/api/story/pdf" class="px-4 py-2 rounded-lg text-xs font-semibold bg-[var(--primary)] text-[var(--primary-foreground)] hover:opacity-90 no-underline">📥 Illusztrált Regény PDF letöltése</a>
          <a href="/api/story/md" target="_blank" class="px-3.5 py-2 rounded-lg text-xs font-semibold bg-[var(--card)] border border-[var(--border)] text-[var(--foreground)] hover:border-[var(--primary)] no-underline">Markdown (.md)</a>
          <button type="button" id="btn-font-down" class="px-2.5 py-2 rounded-lg text-xs font-bold bg-[var(--card)] border border-[var(--border)] text-[var(--foreground)]">A−</button>
          <button type="button" id="btn-font-up" class="px-2.5 py-2 rounded-lg text-xs font-bold bg-[var(--card)] border border-[var(--border)] text-[var(--foreground)]">A+</button>
        </div>
      </div>
    </div>
  </header>

  <main class="max-w-5xl mx-auto px-3 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
    <!-- Sticky Table of Contents -->
    <aside class="lg:sticky lg:top-16 bg-[var(--card)] border border-[var(--border)] rounded-xl p-3.5 space-y-2">
      <div class="text-xs font-bold uppercase tracking-wider text-[var(--muted-foreground)] px-2 pb-1 border-b border-[var(--card-border)]">Fejezetek (10)</div>
      <nav class="space-y-0.5">{toc_links}</nav>
      <div class="pt-2 border-t border-[var(--card-border)] flex flex-col gap-1.5 text-xs">
        <a href="/play" class="text-center py-1.5 rounded-lg bg-[var(--secondary)] text-[var(--secondary-foreground)] border border-[var(--border)] hover:border-[var(--primary)] font-semibold no-underline">⚔️ Játszd végig a történetet!</a>
      </div>
    </aside>

    <!-- Chapters Stream -->
    <section id="story-root" class="lg:col-span-3 space-y-6 min-w-0">
      {"".join(ch_sections)}
    </section>
  </main>

  <script>
    (function () {{
      let size = parseFloat(localStorage.getItem("valendor_story_size") || "1.06");
      const apply = () => {{
        size = Math.max(0.9, Math.min(1.38, size));
        document.documentElement.style.setProperty("--story-size", size.toFixed(2) + "rem");
        try {{ localStorage.setItem("valendor_story_size", size.toFixed(2)); }} catch (_e) {{}}
      }};
      apply();
      document.getElementById("btn-font-down").addEventListener("click", () => {{ size -= 0.08; apply(); }});
      document.getElementById("btn-font-up").addEventListener("click", () => {{ size += 0.08; apply(); }});
    }})();
  </script>
</body>
</html>
"""
    OUT_HTML.write_text(html_doc, encoding="utf-8")
    print(f"Built Web-Book Reader -> {OUT_HTML} ({OUT_HTML.stat().st_size/1024:.1f} KB)")


def build_novel_pdf(chapters):
    OUT_PDF.parent.mkdir(parents=True, exist_ok=True)
    img_cache = {}
    def get_uri(rel, max_dim=1300):
        key = (rel, max_dim)
        if key not in img_cache:
            img_cache[key] = b64_img(rel, max_dim=max_dim, quality=84)
        return img_cache[key]

    cover_uri = get_uri("24_Eight_Gods_Epic_Scene.jpg", 1500)
    ch_pages = []
    for i, ch in enumerate(chapters):
        art = CHAPTER_ART[i] if i < len(CHAPTER_ART) else CHAPTER_ART[0]
        banner_uri = get_uri(art["banner"], 1300)
        p_strip = ""
        if art["portraits"]:
            p_items = "".join(
                f'<div class="p-card"><img src="{get_uri(p_src, 480)}" alt="{html.escape(p_lbl)}" /><div>{html.escape(p_lbl)}</div></div>'
                for p_src, p_lbl in art["portraits"]
            )
            p_strip = f'<div class="p-strip">{p_items}</div>'

        ch_pages.append(f"""
        <section class="chapter">
          <div class="ch-kicker">VALENDOR EVOLARIS · {i + 1} / {len(chapters)}</div>
          <h2>{html.escape(ch['title'])}</h2>
          <img class="ch-banner" src="{banner_uri}" alt="{html.escape(ch['title'])}" />
          <div class="ch-cap">{html.escape(art['caption'])}</div>
          {p_strip}
          <div class="prose">
            {render_blocks_html(ch['blocks'])}
          </div>
        </section>
        """)

    pdf_html = f"""<!DOCTYPE html>
<html lang="hu">
<head>
<meta charset="UTF-8" />
<title>Valendor Evolaris — A Földbe Olvadt Istenek Krónikája</title>
<style>
  @page {{ size: A4 portrait; margin: 10mm 13mm 10mm 13mm; }}
  * {{ box-sizing: border-box; }}
  body {{ margin: 0; font-family: "DejaVu Serif", Georgia, serif; color: #1a1714; background: #fff; font-size: 8.9pt; line-height: 1.38; }}
  .cover {{
    page-break-after: always; break-after: page;
    height: 276mm; border: 2pt solid #8c6a2f; border-radius: 8pt; padding: 18pt;
    display: flex; flex-direction: column; justify-content: space-between; text-align: center;
    background: linear-gradient(180deg, #faf4e6 0%, #ffffff 65%, #f7efe0 100%);
  }}
  .cover-kicker {{ font-family: "DejaVu Sans", sans-serif; font-size: 8.5pt; letter-spacing: 0.18em; text-transform: uppercase; color: #7a5820; font-weight: 700; }}
  .cover h1 {{ font-size: 28pt; margin: 10pt 0 4pt 0; letter-spacing: 0.04em; color: #19140e; }}
  .cover h2 {{ font-size: 14pt; font-weight: 400; font-style: italic; color: #5c4217; margin: 0 0 14pt 0; }}
  .cover img {{ width: 100%; border-radius: 8pt; border: 1.5pt solid #8c6a2f; max-height: 124mm; object-fit: cover; }}
  .cover-quote {{ font-style: italic; font-size: 9.8pt; color: #3a3022; max-width: 88%; margin: 10pt auto; line-height: 1.55; }}
  .cover-foot {{ font-family: "DejaVu Sans", sans-serif; font-size: 8pt; color: #6b5636; border-top: 0.8pt solid #cbb58a; padding-top: 8pt; }}
  .chapter {{ page-break-before: always; break-before: page; }}
  .ch-kicker {{ font-family: "DejaVu Sans", sans-serif; font-size: 7.2pt; letter-spacing: 0.15em; color: #8c6a2f; font-weight: 700; text-transform: uppercase; }}
  .chapter h2 {{ font-size: 13.8pt; margin: 2pt 0 5pt 0; border-bottom: 1.1pt solid #8c6a2f; padding-bottom: 3pt; color: #1b1610; }}
  .ch-banner {{ width: 100%; max-height: 41mm; object-fit: cover; border-radius: 5pt; border: 1pt solid #b59555; display: block; }}
  .ch-cap {{ font-family: "DejaVu Sans", sans-serif; font-size: 7pt; color: #665843; margin: 2pt 0 5pt 0; text-align: right; }}
  .p-strip {{ display: grid; grid-template-columns: repeat(3, 1fr); gap: 6pt; margin: 0 0 6pt 0; }}
  .p-card {{ border: 0.8pt solid #d4c099; border-radius: 5pt; background: #fbf8f0; padding: 3pt; text-align: center; break-inside: avoid; }}
  .p-card img {{ height: 22mm; width: auto; max-width: 100%; object-fit: contain; display: block; margin: 0 auto; }}
  .p-card div {{ font-family: "DejaVu Sans", sans-serif; font-size: 6.9pt; font-weight: 700; color: #4a3513; margin-top: 2pt; }}
  .prose p {{ margin: 0 0 4.3pt 0; text-align: justify; }}
  .prose p.dropcap::first-letter {{ float: left; font-size: 2.65em; line-height: 0.85; padding-right: 4pt; font-weight: 700; color: #7a5820; }}
  .beme-whisper {{ font-style: italic; color: #4c3d28; border-left: 2.2pt solid #8c6a2f; background: #f9f3e6; padding: 4pt 8pt; border-radius: 0 4pt 4pt 0; break-inside: avoid; }}
  .deus-log {{ font-family: "DejaVu Sans Mono", monospace; font-size: 7.3pt; line-height: 1.38; border: 0.9pt solid #0284c7; background: #ecfeff; color: #0e7490; padding: 4pt 8pt; border-radius: 4pt; margin: 4.5pt 0; break-inside: avoid; }}
  .ascend-list {{ margin: 3pt 0 5pt 14pt; padding: 0; }}
  .ascend-list li {{ margin-bottom: 2pt; }}
</style>
</head>
<body>
  <section class="cover">
    <div>
      <div class="cover-kicker">Kanonikus Illusztrált Fantasy Kisregény · 8 × 8 × 8 Kánon</div>
      <h1>VALENDOR EVOLARIS</h1>
      <h2>A Földbe Olvadt Istenek Krónikája</h2>
    </div>
    <img src="{cover_uri}" alt="A 8 Istenség Kozmikus Panteonja" />
    <div class="cover-quote">
      „Mindenek előtt a Hat Ősi Isten megteremtette Valendort, majd eggyé vált a földdel. Beme nyolc érző Lovasa szemben áll az érzelemmentes Deus Ex nyolc érző Démonával — és a 6. szintű bajnokok sorsa bezárja a Teremtés-Hurkot.”
    </div>
    <div class="cover-foot">Prológus · 8 Fejezet · Epilógus · Valendor Evolaris Világépítő Kiadás</div>
  </section>
  {"".join(ch_pages)}
</body>
</html>
"""
    with tempfile.TemporaryDirectory() as tmp:
        hpath = Path(tmp) / "valendor_story.html"
        hpath.write_text(pdf_html, encoding="utf-8")
        subprocess.check_call([
            "/usr/bin/google-chrome",
            "--headless=new",
            "--disable-gpu",
            "--no-sandbox",
            "--disable-dev-shm-usage",
            "--no-pdf-header-footer",
            f"--print-to-pdf={OUT_PDF}",
            hpath.as_uri(),
        ], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    print(f"Built Illustrated Novel PDF -> {OUT_PDF} ({OUT_PDF.stat().st_size/1024:.1f} KB)")


def main():
    md_text = MD_PATH.read_text(encoding="utf-8")
    chapters = parse_chapters(md_text)
    assert len(chapters) == 10, f"Expected 10 sections (Prologue + 8 Chapters + Epilogue), got {len(chapters)}"
    build_web_reader(chapters)
    build_novel_pdf(chapters)


if __name__ == "__main__":
    main()
