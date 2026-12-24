#!/usr/bin/env python3
"""
Valendor Evolaris — Individual Character Portrait Extractor

Cleanly extracts 66 standalone character portraits from the 14-Sheet Art Bible:
  - 42 Evolution portraits: public/assets/portraits/evos/<race_id>_lv<1..6>.jpg
  - 24 Sense-Demon portraits: public/assets/portraits/demons/<demon_id>_{true,human,other}.jpg

Every portrait is automatically centered on its character/nameplate, tightly
framed vertically so Lv 1 small forms fill the card cleanly while Lv 5-6 winged
apex forms retain full halos/wings, and saved as crisp uniform-aspect cards.
"""

import os
from pathlib import Path
import numpy as np
from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "public" / "assets"
EVO_OUT = ASSETS / "portraits" / "evos"
DEMON_OUT = ASSETS / "portraits" / "demons"
HORSEMEN_OUT = ASSETS / "portraits" / "horsemen"
RELICS_OUT = ASSETS / "portraits" / "relics"

HORSEMAN_IDS = [
    "pestilence",
    "war",
    "famine",
    "calamity",
    "madness",
    "liar",
    "death",
]

EVO_SHEETS = [
    ("aerithar", ASSETS / "07_Evolution_Aerithar.jpg"),
    ("gorhun", ASSETS / "08_Evolution_Gorhun.jpg"),
    ("drahmari", ASSETS / "09_Evolution_Drahmari.jpg"),
    ("xerian", ASSETS / "10_Evolution_Xerian.jpg"),
    ("stelmar", ASSETS / "11_Evolution_Stelmar.jpg"),
    ("heliark", ASSETS / "12_Evolution_Heliark.jpg"),
    ("paraloid", ASSETS / "13_Evolution_Paraloid.jpg"),
]

DEMON_IDS = [
    "v_eman",
    "hi_rd",
    "ari_s",
    "yell_owe",
    "const_aid",
    "soolee_th",
    "horelaa_th",
    "v_ale_ekor",
]

# Tier-aware top crop bounds (for 1344x756 evolution sheets) so Lv 1-2 aren't
# swimming in empty ceiling space while Lv 5-6 keep tall wings, halos & weapons.
EVO_TOP_Y = {
    1: 355,
    2: 315,
    3: 245,
    4: 195,
    5: 118,
    6: 88,
}

# Per-sheet vertical tweaks where tall spears/wings/halos reach higher
EVO_TOP_OVERRIDES = {
    ("aerithar", 5): 108,
    ("xerian", 5): 145,
    ("xerian", 6): 100,
    ("drahmari", 4): 245,
    ("drahmari", 5): 168,
    ("drahmari", 6): 118,
    ("stelmar", 5): 205,
    ("stelmar", 6): 115,
    ("heliark", 5): 168,
    ("heliark", 6): 108,
    ("paraloid", 4): 245,
    ("paraloid", 5): 178,
    ("paraloid", 6): 88,
}


def detect_gold_spans(arr: np.ndarray, y0: int, y1: int, min_width: int = 40):
    band = arr[y0:y1, :, :]
    r = band[:, :, 0].astype(int)
    b = band[:, :, 2].astype(int)
    gold = (r > 135) & ((r - b) > 35)
    hits = gold.sum(axis=0) > 8
    spans = []
    in_s = False
    start = 0
    for x in range(len(hits)):
        if hits[x] and not in_s:
            in_s = True
            start = x
        elif not hits[x] and in_s:
            in_s = False
            if x - start >= min_width:
                spans.append((start, x))
    if in_s and len(hits) - start >= min_width:
        spans.append((start, len(hits)))
    return spans


def fit_portrait_card(crop: Image.Image, target_size=(360, 460), bg_color=(36, 40, 44)) -> Image.Image:
    """Fit cropped character cleanly into a consistent portrait card without clipping."""
    tw, th = target_size
    cw, ch = crop.size
    # Sample subtle edge background color from top corners of crop for seamless padding
    arr = np.array(crop)
    edge_samples = np.concatenate(
        [arr[0:6, 0:6].reshape(-1, 3), arr[0:6, max(0, cw - 6):cw].reshape(-1, 3)],
        axis=0,
    )
    med = tuple(int(v) for v in np.median(edge_samples, axis=0))
    bg = med if sum(med) < 260 else bg_color

    scale = min(tw / cw, th / ch)
    nw = max(1, int(round(cw * scale)))
    nh = max(1, int(round(ch * scale)))
    resized = crop.resize((nw, nh), Image.Resampling.LANCZOS)
    canvas = Image.new("RGB", (tw, th), bg)
    # Anchor slightly toward bottom so nameplate sits neatly at card base
    ox = (tw - nw) // 2
    oy = th - nh - max(0, (th - nh) // 4)
    canvas.paste(resized, (ox, oy))
    return canvas


def extract_evolutions():
    EVO_OUT.mkdir(parents=True, exist_ok=True)
    count = 0
    for race_id, sheet_path in EVO_SHEETS:
        im = Image.open(sheet_path).convert("RGB")
        w, h = im.size
        arr = np.array(im)
        spans = detect_gold_spans(arr, 645, 695, min_width=40)
        assert len(spans) == 6, f"Expected 6 nameplates in {sheet_path.name}, found {len(spans)}"
        centers = [int((a + b) / 2) for a, b in spans]

        # Midpoint horizontal boundaries between adjacent characters (inset cleanly past sheet gold border)
        bounds = [54]
        for i in range(5):
            bounds.append(int((centers[i] + centers[i + 1]) / 2))
        bounds.append(w - 54)

        for idx in range(6):
            lv = idx + 1
            x0 = max(54, bounds[idx] - (4 if lv >= 5 else 0))
            x1 = min(w - 54, bounds[idx + 1] + (4 if lv >= 5 else 0))
            y0 = EVO_TOP_OVERRIDES.get((race_id, lv), EVO_TOP_Y[lv])
            y1 = 708  # cleanly includes golden nameplate below feet
            crop = im.crop((x0, y0, x1, y1))
            card = fit_portrait_card(crop, target_size=(300, 420))
            out_path = EVO_OUT / f"{race_id}_lv{lv}.jpg"
            card.save(out_path, "JPEG", quality=90, optimize=True)
            count += 1
    return count


def extract_demons():
    DEMON_OUT.mkdir(parents=True, exist_ok=True)
    count = 0

    # 1. Sheet 05 (True Forms) & Sheet 06 (Human Guises): open pedestals in 4x2 layout
    for form_key, fname in [
        ("true", "05_Sense_Demons_True_Forms.jpg"),
        ("human", "06_Sense_Demons_Human_Guises.jpg"),
    ]:
        im = Image.open(ASSETS / fname).convert("RGB")
        w, h = im.size
        arr = np.array(im)

        row_specs = [
            (0, (350, 398), 86, 404),
            (1, (670, 718), 400, 720),
        ]
        for row_idx, (py0, py1), cy0, cy1 in row_specs:
            spans = detect_gold_spans(arr, py0, py1, min_width=35)
            if len(spans) == 4:
                centers = [int((a + b) / 2) for a, b in spans]
            else:
                centers = [212, 514, 825, 1134]
            bounds = [46]
            for i in range(3):
                bounds.append(int((centers[i] + centers[i + 1]) / 2))
            bounds.append(w - 46)

            for col_idx in range(4):
                demon_id = DEMON_IDS[row_idx * 4 + col_idx]
                x0, x1 = bounds[col_idx], bounds[col_idx + 1]
                crop = im.crop((x0, cy0, x1, cy1))
                card = fit_portrait_card(crop, target_size=(360, 380))
                out_path = DEMON_OUT / f"{demon_id}_{form_key}.jpg"
                card.save(out_path, "JPEG", quality=90, optimize=True)
                count += 1

    # 2. Sheet 14 (Other-Race Guises): 4x2 ornate framed portrait cards
    im14 = Image.open(ASSETS / "14_Sense_Demons_Other_Races.jpg").convert("RGB")
    w14, h14 = im14.size
    # Exact framed card rectangles (4 cols x 2 rows) on 1344x756 Sheet #14
    col_x = [(44, 354), (360, 670), (676, 986), (992, 1302)]
    row_y = [(100, 418), (420, 738)]
    for row_idx, (y0, y1) in enumerate(row_y):
        for col_idx, (x0, x1) in enumerate(col_x):
            demon_id = DEMON_IDS[row_idx * 4 + col_idx]
            crop = im14.crop((x0, y0, x1, y1))
            card = fit_portrait_card(crop, target_size=(360, 380))
            out_path = DEMON_OUT / f"{demon_id}_other.jpg"
            card.save(out_path, "JPEG", quality=90, optimize=True)
            count += 1

    return count


def detect_parchment_spans(arr: np.ndarray, y0: int, y1: int, min_width: int = 50):
    band = arr[y0:y1, :, :]
    r = band[:, :, 0].astype(int)
    g = band[:, :, 1].astype(int)
    b = band[:, :, 2].astype(int)
    parchment = (r > 170) & (g > 155) & (b > 115) & ((r - b) > 20)
    hits = parchment.sum(axis=0) > 10
    spans = []
    in_s = False
    start = 0
    for x in range(len(hits)):
        if hits[x] and not in_s:
            in_s = True
            start = x
        elif not hits[x] and in_s:
            in_s = False
            if x - start >= min_width:
                spans.append((start, x))
    if in_s and len(hits) - start >= min_width:
        spans.append((start, len(hits)))
    return spans


def extract_horsemen_and_relics():
    HORSEMEN_OUT.mkdir(parents=True, exist_ok=True)
    RELICS_OUT.mkdir(parents=True, exist_ok=True)
    total = 0

    for out_dir, fname, target_sz in [
        (HORSEMEN_OUT, "04_Horsemen_Portraits.jpg", (360, 360)),
        (RELICS_OUT, "03_Horsemen_Relics.jpg", (340, 340)),
    ]:
        im = Image.open(ASSETS / fname).convert("RGB")
        w, h = im.size
        arr = np.array(im)

        # Top row: 4 items (0..3)
        top_spans = detect_parchment_spans(arr, 360, 412, min_width=45)
        if len(top_spans) == 4:
            tc = [int((a + b) / 2) for a, b in top_spans]
        else:
            tc = [208, 514, 825, 1134]
        t_bounds = [46]
        for i in range(3):
            t_bounds.append(int((tc[i] + tc[i + 1]) / 2))
        t_bounds.append(w - 46)

        for i in range(4):
            crop = im.crop((t_bounds[i], 102, t_bounds[i + 1], 418))
            card = fit_portrait_card(crop, target_size=target_sz)
            card.save(out_dir / f"{HORSEMAN_IDS[i]}.jpg", "JPEG", quality=90, optimize=True)
            total += 1

        # Bottom row: 3 items centered (4..6)
        bot_spans = detect_parchment_spans(arr, 668, 720, min_width=45)
        if len(bot_spans) == 3:
            bc = [int((a + b) / 2) for a, b in bot_spans]
        else:
            bc = [356, 672, 988]
        half_gap = int((bc[1] - bc[0]) / 2)
        b_bounds = [
            max(46, bc[0] - half_gap),
            int((bc[0] + bc[1]) / 2),
            int((bc[1] + bc[2]) / 2),
            min(w - 46, bc[2] + half_gap),
        ]
        for j in range(3):
            crop = im.crop((b_bounds[j], 416, b_bounds[j + 1], 726))
            card = fit_portrait_card(crop, target_size=target_sz)
            card.save(out_dir / f"{HORSEMAN_IDS[4 + j]}.jpg", "JPEG", quality=90, optimize=True)
            total += 1

    return total


def build_horsemen_relics_mosaic(out_file: Path):
    items = [HORSEMEN_OUT / f"{hid}.jpg" for hid in HORSEMAN_IDS] + [RELICS_OUT / f"{hid}.jpg" for hid in HORSEMAN_IDS]
    cols, rows = 7, 2
    tw, th = 200, 200
    sheet = Image.new("RGB", (cols * tw, rows * th), (18, 22, 28))
    for i, p in enumerate(items):
        im = ImageOps.contain(Image.open(p), (tw - 8, th - 8))
        r, c = divmod(i, cols)
        sheet.paste(im, (c * tw + (tw - im.width) // 2, r * th + (th - im.height) // 2))
    sheet.save(out_file, "JPEG", quality=88)


if __name__ == "__main__":
    n_evo = extract_evolutions()
    n_dem = extract_demons()
    n_hr = extract_horsemen_and_relics()
    print(f"Extracted {n_evo} evolution portraits -> {EVO_OUT}")
    print(f"Extracted {n_dem} sense-demon form portraits -> {DEMON_OUT}")
    print(f"Extracted {n_hr} horsemen & relic portraits -> {HORSEMEN_OUT} & {RELICS_OUT}")
    print(f"Total standalone portraits: {n_evo + n_dem + n_hr}")
    build_horsemen_relics_mosaic(Path("/tmp/horsemen_relics_verify.jpg"))
    print("Wrote verification mosaic -> /tmp/horsemen_relics_verify.jpg")
