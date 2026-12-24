# Valendor Evolaris

Bilingual (`HUN` / `ENG`) fantasy worldbuilding codex, playable vertical-slice RPG, 14-sheet visual art bible, Game Design Document, and printable A4 tabletop playtest kit.

## Project Structure

- `data/Valendor_Evolaris_Cleaned.xlsx` — Canonical 4-tab bilingual workbook (`Draft_Overview`, `Worldbuilding`, `Stats_Progression`, `Fauna`) with live `HUN`/`ENG` toggle in `Worldbuilding!X2` and `1–3–5–7–9–10` evolution scaling.
- `data/valendor_evolaris.json` & `data/valendor_evolaris.yaml` — Structured bilingual game-data exports.
- `scripts/export_valendor.py` — Repeatable Python exporter regenerating JSON and YAML from the workbook.
- `docs/Valendor_Evolaris_GDD.md` — Complete Game Design Document & Lore Bible (Hybrid Exploration + Card-Driven RPG).
- `public/` — Web portal (`index.html`), Lore Codex (`explorer.html`), Playable RPG Prototype (`play.html`), Printable A4 Tabletop Kit (`tabletop.html`), and the 14-sheet Visual Art Bible (`assets/`).
- `server.js` — Lightweight Node.js server exposing `/`, `/explorer`, `/play`, `/tabletop`, `/api/codex`, and `/api/gdd`.

## Local Usage

```bash
npm install
npm start
```

To regenerate JSON/YAML exports after editing the Excel workbook:

```bash
python3 scripts/export_valendor.py
```
