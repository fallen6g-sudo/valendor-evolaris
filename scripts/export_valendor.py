#!/usr/bin/env python3
"""Export Valendor_Evolaris_Cleaned.xlsx to structured bilingual JSON and YAML."""

from __future__ import annotations

import json
import re
import unicodedata
from pathlib import Path
from typing import Any

import openpyxl
import yaml

WORKBOOK_PATH = Path(__file__).resolve().parent.parent / "data" / "Valendor_Evolaris_Cleaned.xlsx"
EXPORT_DIR = Path(__file__).resolve().parent.parent / "data"
FORMULA_RE = re.compile(r'^=IF\((?:Worldbuilding!)?\$X\$2="HUN","((?:[^"]|"")*)","((?:[^"]|"")*)"\)$')


def slugify(text: str) -> str:
    norm = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode("ascii")
    return re.sub(r"[^a-z0-9]+", "_", norm.lower()).strip("_")


def parse_bilingual(val: Any) -> dict[str, str] | None:
    if val is None:
        return None
    if isinstance(val, str):
        m = FORMULA_RE.match(val)
        if m:
            return {
                "hun": m.group(1).replace('""', '"'),
                "eng": m.group(2).replace('""', '"'),
            }
        s = val.strip()
        return {"hun": s, "eng": s} if s else None
    s = str(val)
    return {"hun": s, "eng": s}


def parse_plain(val: Any) -> str | None:
    if val is None:
        return None
    if isinstance(val, str):
        m = FORMULA_RE.match(val)
        if m:
            return m.group(1).replace('""', '"')
        return val.strip() or None
    return str(val)


def extract_stats_config(wb: openpyxl.Workbook) -> tuple[dict[str, dict[str, int]], dict[int, dict[str, int]]]:
    ws_s = wb["Stats_Progression"]
    ws_draft = wb["Draft_Overview"]
    ws_w = wb["Worldbuilding"]

    # Map race name -> base stat dict from rows 4..11 (8 races)
    base_profiles: dict[str, dict[str, int]] = {}
    for r in range(4, 12):
        ref = ws_s[f"A{r}"].value
        if isinstance(ref, str) and ref.startswith("=Worldbuilding!"):
            target_coord = ref.split("!", 1)[1]
            race_name = parse_plain(ws_w[target_coord].value) or ""
        else:
            race_name = parse_plain(ref) or ""
        base_profiles[race_name] = {
            "hp": int(ws_s[f"B{r}"].value),
            "atk": int(ws_s[f"C{r}"].value),
            "mag_psy": int(ws_s[f"D{r}"].value),
            "def": int(ws_s[f"E{r}"].value),
            "spd": int(ws_s[f"F{r}"].value),
        }

    # Map tier level (1..6) -> multiplier & evo costs from rows 4..9 (J..N)
    tier_curve: dict[int, dict[str, int]] = {}
    for r in range(4, 10):
        lvl = int(ws_s[f"J{r}"].value)
        mult_val = ws_s[f"K{r}"].value
        if isinstance(mult_val, str) and mult_val.startswith("=Draft_Overview!"):
            mult = int(ws_draft[mult_val.split("!", 1)[1]].value)
        else:
            mult = int(mult_val)
        tier_curve[lvl] = {
            "multiplier": mult,
            "currency_cost": int(ws_s[f"L{r}"].value),
            "main_material_qty": int(ws_s[f"M{r}"].value),
            "secondary_material_qty": int(ws_s[f"N{r}"].value),
        }

    return base_profiles, tier_curve


def extract_data(wb_path: Path) -> dict[str, Any]:
    wb = openpyxl.load_workbook(wb_path, data_only=False)
    ws = wb["Worldbuilding"]
    ws_draft = wb["Draft_Overview"]
    ws_fauna = wb["Fauna"]

    base_profiles, tier_curve = extract_stats_config(wb)

    # 1. Races & 6-tier evolutions (rows 3..44 for Races 1-7 + rows 72..77 for Race 8 Vektroid)
    races: list[dict[str, Any]] = []
    race_block_starts = list(range(3, 45, 6)) + [72]
    for block_start in race_block_starts:
        race_name = parse_plain(ws[f"B{block_start}"].value) or ""
        country = parse_plain(ws[f"C{block_start}"].value) or ""
        base = base_profiles[race_name]
        main_mat = parse_bilingual(ws[f"N{block_start}"].value) or {"hun": "", "eng": ""}
        sec_mat = parse_bilingual(ws[f"O{block_start}"].value) or {"hun": "", "eng": ""}
        currency = parse_bilingual(ws[f"Q{block_start}"].value) or {"hun": "", "eng": ""}

        evolutions = []
        for r in range(block_start, block_start + 6):
            lvl = int(ws[f"D{r}"].value)
            tc = tier_curve[lvl]
            mult = tc["multiplier"]
            hp = round(base["hp"] * mult)
            atk = round(base["atk"] * mult)
            mag_psy = round(base["mag_psy"] * mult)
            dfn = round(base["def"] * mult)
            spd = round(base["spd"] * mult)
            power_rating = round(hp / 10 + atk + mag_psy + dfn + spd)

            lifespan = parse_bilingual(ws[f"H{r}"].value) or {"hun": "", "eng": ""}
            if lifespan["eng"] == "immortal":
                lifespan_years: dict[str, str] | int = {"hun": "Végtelen (∞)", "eng": "Infinite (∞)"}
            elif lifespan["eng"] == "short":
                lifespan_years = 40 + (lvl - 1) * 15
            else:
                lifespan_years = 180 + (lvl - 1) * 140

            evo_cost = (
                {"hun": "—", "eng": "—"}
                if lvl == 1
                else {
                    "hun": f"{tc['currency_cost']} {currency['hun']}",
                    "eng": f"{tc['currency_cost']} {currency['eng']}",
                }
            )
            evo_materials = (
                {"hun": "—", "eng": "—"}
                if lvl == 1
                else {
                    "hun": f"{tc['main_material_qty']} {main_mat['hun']} + {tc['secondary_material_qty']} {sec_mat['hun']}",
                    "eng": f"{tc['main_material_qty']} {main_mat['eng']} + {tc['secondary_material_qty']} {sec_mat['eng']}",
                }
            )

            divine_domain = parse_bilingual(ws[f"W{r}"].value)
            evo: dict[str, Any] = {
                "level": lvl,
                "name": parse_bilingual(ws[f"E{r}"].value),
                "form": parse_bilingual(ws[f"G{r}"].value),
                "lifespan": lifespan,
                "lifespan_years": lifespan_years,
                "mount": parse_bilingual(ws[f"U{r}"].value),
                "preferred_environment": parse_bilingual(ws[f"V{r}"].value),
                "stats": {
                    "tier_multiplier": mult,
                    "hp": hp,
                    "atk": atk,
                    "mag_psy": mag_psy,
                    "def": dfn,
                    "spd": spd,
                    "power_rating": power_rating,
                },
                "evolution_cost": {
                    "currency_amount": tc["currency_cost"],
                    "main_material_qty": tc["main_material_qty"],
                    "secondary_material_qty": tc["secondary_material_qty"],
                    "currency_label": evo_cost,
                    "materials_label": evo_materials,
                },
            }
            if divine_domain:
                evo["divine_domain"] = divine_domain
            evolutions.append(evo)

        lv6_domain = parse_bilingual(ws[f"W{block_start + 5}"].value)
        races.append(
            {
                "id": slugify(race_name),
                "name": race_name,
                "country": country,
                "sex": parse_bilingual(ws[f"F{block_start}"].value),
                "element": parse_bilingual(ws[f"I{block_start}"].value),
                "trait": parse_bilingual(ws[f"J{block_start}"].value),
                "philosophy": parse_bilingual(ws[f"K{block_start}"].value),
                "divine_domain": lv6_domain,
                "light_weapon": parse_bilingual(ws[f"L{block_start}"].value),
                "heavy_weapon": parse_bilingual(ws[f"M{block_start}"].value),
                "main_material": main_mat,
                "secondary_material": sec_mat,
                "job": parse_bilingual(ws[f"P{block_start}"].value),
                "currency": currency,
                "main_skill": parse_bilingual(ws[f"R{block_start}"].value),
                "passive": parse_bilingual(ws[f"S{block_start}"].value),
                "origin": parse_bilingual(ws[f"T{block_start}"].value),
                "base_stats": base,
                "evolutions": evolutions,
            }
        )

    # 2. Paraloid narrative note (row 46)
    paraloid_lore = parse_bilingual(ws["B46"].value)

    # 3. Sense-Demons (rows 51..58)
    sense_demons: list[dict[str, Any]] = []
    for r in range(51, 59):
        name = parse_plain(ws[f"I{r}"].value) or ""
        sense_demons.append(
            {
                "id": slugify(name),
                "index": int(ws[f"C{r}"].value),
                "name": name,
                "sense": parse_bilingual(ws[f"D{r}"].value),
                "organ": parse_bilingual(ws[f"E{r}"].value),
                "medium": parse_bilingual(ws[f"F{r}"].value),
                "stimulus": parse_bilingual(ws[f"G{r}"].value),
                "measurement": parse_bilingual(ws[f"H{r}"].value),
                "sin_1": parse_bilingual(ws[f"J{r}"].value),
                "sin_2": parse_bilingual(ws[f"K{r}"].value),
                "deadly_sin": parse_bilingual(ws[f"L{r}"].value),
                "latin": parse_plain(ws[f"M{r}"].value),
                "primary_element": parse_bilingual(ws[f"N{r}"].value),
                "forms": {
                    "human_guise": parse_bilingual(ws[f"O{r}"].value),
                    "hidden_tell": parse_bilingual(ws[f"P{r}"].value),
                    "other_race_guise": parse_bilingual(ws[f"Q{r}"].value),
                },
            }
        )

    # 4. Eight Horsemen (rows 62..69)
    horsemen: list[dict[str, Any]] = []
    for idx, r in enumerate(range(62, 70), start=1):
        title = parse_bilingual(ws[f"D{r}"].value) or {"hun": "", "eng": ""}
        horsemen.append(
            {
                "id": slugify(title["eng"]),
                "index": idx,
                "name": title,
                "color": parse_bilingual(ws[f"E{r}"].value),
                "symbol": parse_bilingual(ws[f"F{r}"].value),
                "wearable_item": parse_bilingual(ws[f"G{r}"].value),
                "item_color": parse_bilingual(ws[f"H{r}"].value),
                "item_motif": parse_bilingual(ws[f"I{r}"].value),
                "description": parse_bilingual(ws[f"J{r}"].value),
            }
        )

    # 5. Elemental Alignment Pairs (3 outer pairs + 4th cosmic Soul/Energy axis)
    elemental_alliances = [
        {
            "id": "order",
            "pair": [
                {"hun": "Fény (Heliark)", "eng": "Light (Heliark)"},
                {"hun": "Tűz (Drahmari)", "eng": "Fire (Drahmari)"},
            ],
            "note": {
                "hun": parse_plain(ws_draft["J7"].value) or "",
                "eng": "Hand in hand (Devil - God), yet far apart",
            },
            "outcome": {"hun": "Rend", "eng": "Order"},
        },
        {
            "id": "balance",
            "pair": [
                {"hun": "Föld (Gorhûn)", "eng": "Earth (Gorhûn)"},
                {"hun": "Levegő (Aerithar)", "eng": "Air (Aerithar)"},
            ],
            "note": {
                "hun": parse_plain(ws_draft["J9"].value) or "",
                "eng": "Closest to each other (Human - Non-human)",
            },
            "outcome": {"hun": "Egyensúly / Fejlődés", "eng": "Balance / Evolution"},
        },
        {
            "id": "chaos",
            "pair": [
                {"hun": "Víz (Xerián)", "eng": "Water (Xerián)"},
                {"hun": "Sötét (Stelmar)", "eng": "Dark (Stelmar)"},
            ],
            "note": {
                "hun": parse_plain(ws_draft["J11"].value) or "",
                "eng": "Nature and the Supernatural (Life - Death)",
            },
            "outcome": {"hun": "Káosz", "eng": "Chaos"},
        },
        {
            "id": "singularity",
            "pair": [
                {"hun": "Lélek (Paraloid)", "eng": "Soul (Paraloid)"},
                {"hun": "Energia (Vektroid)", "eng": "Energy (Vektroid)"},
            ],
            "note": {
                "hun": "A két külső teremtő tengely: Beme (érző Lét & 8 Lovas) szemben az érzések nélküli Deus Ex-szel (Kód & 8 érző Érzék-Démon).",
                "eng": "The two outer creator poles: Beme (sentient Being & 8 Horsemen) opposite emotionless Deus Ex (Code & 8 sentient Sense-Demons).",
            },
            "outcome": {"hun": "Szingularitás / Kontroll", "eng": "Singularity / Control"},
        },
    ]

    # 5B. Canonical Bilingual Master Backstory (5 Acts)
    master_backstory = [
        {
            "act": 1,
            "id": "genesis",
            "title": {"hun": "I. A Kezdet és a Földbe Olvadt Hat Isten", "eng": "I. Genesis & The Six Earth-Merged Gods"},
            "body": {
                "hun": "Mindenek előtt hat 6. szintű Isten jelent meg: E (Tudás — Egó / Fejlesztés), Gorth (Erő — Túlélés / Becsület), Dlord (Háború — Ellentétek / Feszültség), Re'zh (Élet — Alkalmazkodás / Evolúció), Still (Halál — Mozdulatlanság / Kitartás) és F'hadark (Fény — Jóslás / Rend). Megteremtették Valendor világát és a hat birodalmat, majd eggyé váltak magával a földdel. Testükből lettek a kontinensek és elemek, de tudatuk, erejük és hangjuk máig aktív a világban.",
                "eng": "Before all else, six Level-6 Gods existed: E (Knowledge — Ego / Upgrade), Gorth (Power — Survival / Honor), Dlord (War — Opposites / Tension), Re'zh (Life — Adaptation / Evolution), Still (Death — Stillness / Persistence), and F'hadark (Light — Divination / Order). They created Valendor and the six realms, then merged into the very earth itself. Though their bodies became land and element, their minds, power, and voices remain active within the world.",
            },
        },
        {
            "act": 2,
            "id": "two_creators",
            "title": {"hun": "II. A Két Teremtő: Beme és az Érzések Nélküli Deus Ex", "eng": "II. Two Creators: Beme & Emotionless Deus Ex"},
            "body": {
                "hun": "A hat birodalom közepén áll Beme (Paraloid · Lélek · Lét — Teremtés / Irányítás), a titkos narrátor, aki megteremtette a 8 érző Lovast (Pestis, Háború, Ínség, Vész, Őrült, Hazug, Halál, Fanatikus) és 8 hordozható Relikviájukat. Vele szemben Nexalorban emelkedik Deus Ex (Vektroid · Energia · Deus Ex Machina): egy tökéletesen érzések nélküli gép-istenség, aki mégis megalkotta a 8 érző Érzék-Démont — érzékekkel és érzelmekkel ruházva fel őket, hogy rajtuk át feltérképezze és fegyverként használja a halandók gyarlóságait.",
                "eng": "At Valendor's center stands Beme (Paraloid · Soul · Being — Creation / Control), the hidden narrator who forged the 8 sentient Horsemen (Pestilence, War, Famine, Calamity, Madness, Liar, Death, Fanatic) and their 8 wearable Relics. Opposite stands Deus Ex of Nexalor (Vektroid · Energy · Deus Ex Machina): an utterly emotionless Machine God who nonetheless created the 8 sentient Sense-Demons — endowing them with senses and emotions to map and weaponize mortal frailty.",
            },
        },
        {
            "act": 3,
            "id": "crisis",
            "title": {"hun": "III. A Jelenlegi Válság (A Nyitány)", "eng": "III. The Present-Day Crisis"},
            "body": {
                "hun": "Hosszú korszaknyi csend után a hidegháború megtört: Deus Ex 8 Érzék-Démona emberi és más fajú álcákban beszivárgott a birodalmakba, hogy belülről bontsa meg a népeket. Válaszul Beme útnak indította a 8 Lovast, Nexalor határain pedig megmozdultak az első Vektroid egységek. A földben szunnyadó Hat Isten nyugtalan hangja ekkor szólítani kezdi a birodalmak 1. szintű halandóit.",
                "eng": "After an age of uneasy quiet, the cold war breaks open: Deus Ex's 8 Sense-Demons have infiltrated the realms in human and other-race guises to corrupt mortals from within. In response, Beme unleashes the 8 Horsemen, while the first Vektroid frames awaken along Nexalor's borders. Deep beneath the soil, the dormant voices of the Six Gods begin calling humble Level-1 mortals to rise.",
            },
        },
        {
            "act": 4,
            "id": "creation_loop",
            "title": {"hun": "IV. A Tragikus Teremtés-Hurok (6. Szintű Csavar)", "eng": "IV. The Tragic Creation Loop (Level-6 Revelation)"},
            "body": {
                "hun": "Amikor a fejlődő bajnokok elérik a 6. isteni szintet és Valendor magjában beszélnek vagy konfrontálódnak Beme-vel, feltárul a végső igazság: e találkozás által visszakerülnek az idő kezdetére, és ők maguk válnak azzá a Hat Ősi Istenné, aki megteremti Valendort és eggyé válik a földdel. Személyes sorsuk tragikus áldozattal zárul, miközben a jelen Valendorja tovább él nélkülük — de a földbe olvadt hatalmuk és hangjuk miatt a távoli jövőben a visszatérésük kapuja nyitva marad.",
                "eng": "When ascending champions reach Level 6 and speak with or confront Beme at Valendor's core, the ultimate truth unfolds: through this encounter they are cast back to the dawn of time, becoming the very Six Ancient Gods who create Valendor and merge into the earth. Their mortal arc ends in tragic sacrifice while present-day Valendor marches onward without them — yet because their power and voices endure in the land, the door remains open for their return in a distant age.",
            },
        },
    ]

    # 6. Fauna inspiration lists (from Fauna sheet)
    fauna_cols = [
        ("birds", {"hun": "Madár", "eng": "Birds"}, "B", "C"),
        ("reptiles", {"hun": "Hüllő", "eng": "Reptiles"}, "E", None),
        ("fish", {"hun": "Hal", "eng": "Fish & Aquatic"}, "G", None),
        ("mammals", {"hun": "Emlős", "eng": "Mammals"}, "I", "J"),
    ]
    fauna: list[dict[str, Any]] = []
    for fid, label, primary_col, note_col in fauna_cols:
        entries = []
        for r in range(3, ws_fauna.max_row + 1):
            main_val = parse_plain(ws_fauna[f"{primary_col}{r}"].value)
            extra_val = parse_plain(ws_fauna[f"{note_col}{r}"].value) if note_col else None
            if main_val:
                item: dict[str, Any] = {"name": main_val}
                if extra_val:
                    item["note"] = extra_val
                entries.append(item)
        fauna.append({"id": fid, "category": label, "entries": entries})

    return {
        "meta": {
            "title": "Valendor Evolaris",
            "source_workbook": wb_path.name,
            "languages": ["hun", "eng"],
            "default_language": "hun",
            "tier_curve": [tier_curve[lvl] | {"level": lvl} for lvl in range(1, 7)],
            "counts": {
                "races": len(races),
                "evolution_tiers": sum(len(r["evolutions"]) for r in races),
                "sense_demons": len(sense_demons),
                "horsemen": len(horsemen),
                "fauna_entries": sum(len(cat["entries"]) for cat in fauna),
            },
        },
        "master_backstory": master_backstory,
        "races": races,
        "paraloid_lore": paraloid_lore,
        "elemental_alliances": elemental_alliances,
        "sense_demons": sense_demons,
        "horsemen": horsemen,
        "fauna": fauna,
    }


def main() -> None:
    EXPORT_DIR.mkdir(parents=True, exist_ok=True)
    data = extract_data(WORKBOOK_PATH)

    json_path = EXPORT_DIR / "valendor_evolaris.json"
    yaml_path = EXPORT_DIR / "valendor_evolaris.yaml"

    json_path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    yaml_path.write_text(
        yaml.safe_dump(data, allow_unicode=True, sort_keys=False, width=100),
        encoding="utf-8",
    )
    print(f"Exported {json_path} ({json_path.stat().st_size} bytes)")
    print(f"Exported {yaml_path} ({yaml_path.stat().st_size} bytes)")
    print("Counts:", data["meta"]["counts"])


if __name__ == "__main__":
    main()
