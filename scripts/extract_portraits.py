#!/usr/bin/env python3
"""
Valendor Evolaris — Precision Character, Relic & Fauna Portrait Isolator (109 Portraits)

Extracts 109 standalone, high-resolution, zero-clipping portraits from the 19-Sheet Art Bible:
  - 42 Evolution portraits: public/assets/portraits/evos/<race_id>_lv<1..6>.jpg (480x640)
  - 24 Sense-Demon portraits: public/assets/portraits/demons/<demon_id>_{true,human,other}.jpg (480x560)
  -  7 Horsemen portraits: public/assets/portraits/horsemen/<id>.jpg (480x480)
  -  7 Relic portraits: public/assets/portraits/relics/<id>.jpg (440x440)
  - 29 Fauna portraits: public/assets/portraits/fauna/<slug>.jpg (480x480)

Uses multi-seed weighted geodesic foreground isolation on the evolution lineup sheets so:
  1. Wide wings, weapons, halos, and limbs are NEVER cut off at column midpoints.
  2. Neighbor characters' hands, legs, wings, and weapons are 100% removed and blended
     seamlessly into the matching dark-slate backdrop.
"""

from collections import deque
import heapq
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "public" / "assets"
EVO_OUT = ASSETS / "portraits" / "evos"
DEMON_OUT = ASSETS / "portraits" / "demons"
HORSEMEN_OUT = ASSETS / "portraits" / "horsemen"
RELICS_OUT = ASSETS / "portraits" / "relics"
FAUNA_OUT = ASSETS / "portraits" / "fauna"

FAUNA_SHEETS = [
    (
        "15_Fauna_Birds.jpg",
        3,
        2,
        ["kivi", "kakapo", "almosmadar", "papucscsoru", "ibisz", None],
    ),
    (
        "16_Fauna_Reptiles.jpg",
        2,
        2,
        ["hydrosaurus", "gavial", "repulo_gyik", "axolotl"],
    ),
    (
        "17_Fauna_Fish.jpg",
        3,
        2,
        ["irukandzsi", "candiru", "repulohal", "szijhal", "kohal", "keksarkany"],
    ),
    (
        "18_Fauna_Mammals_Part1.jpg",
        4,
        2,
        [
            "maned_wolf",
            "cibetmacska",
            "ocelot",
            "jaguarundi",
            "repulo_mokus",
            "nagy_orru_repulokutya",
            "colugo",
            None,
        ],
    ),
    (
        "19_Fauna_Mammals_Part2.jpg",
        4,
        2,
        [
            "torpe_hangyasz",
            "fakuszokenguru",
            "voros_panda",
            "okapi",
            "ormanyos_medve",
            "szajga",
            "hermelin",
            None,
        ],
    ),
]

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
    ("vektroid", ASSETS / "22_Evolution_Vektroid.jpg"),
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


def estimate_sheet_bg(arr: np.ndarray, y0: int = 92, y1: int = 160, x_pad: int = 58) -> np.ndarray:
    """Estimate the clean dark slate backdrop color of a sheet, ignoring bright wings/halos."""
    h, w, _ = arr.shape
    patch = arr[y0:y1, x_pad : w - x_pad, :].reshape(-1, 3).astype(np.float32)
    luma = patch.mean(axis=1)
    # Dark slate background pixels sit cleanly in the 15th..55th luminance percentile
    lo, hi = np.percentile(luma, [15, 55])
    bg_pixels = patch[(luma >= lo) & (luma <= hi)]
    if len(bg_pixels) < 50:
        return np.median(patch, axis=0)
    return np.median(bg_pixels, axis=0)


def segment_lineup_owners(arr: np.ndarray, spans: list[tuple[int, int]], bg_rgb: np.ndarray):
    """
    Segment the 6 characters on a 1344x756 lineup sheet using multi-seed weighted
    geodesic distance at half-res (672x378), then upsample to full resolution.
    Returns (owner_full[H,W] in 0..5 or -1, fg_full[H,W] bool, dist[H,W] float32).
    """
    h, w, _ = arr.shape
    # Interior region cleanly inside ornate gold sheet border & below top title header
    ix0, ix1 = 62, w - 62
    iy0, iy1 = 92, 704

    # Estimate smooth per-row background slate (eliminates faint horizontal sheet gradients/lines!)
    row_bg = np.zeros((h, 1, 3), dtype=np.float32)
    for y in range(h):
        strip = arr[y, ix0:ix1, :].astype(np.float32)
        d_global = np.sqrt(((strip - bg_rgb[None, :]) ** 2).sum(axis=1))
        bg_pts = strip[d_global < 20.0]
        row_bg[y, 0, :] = np.median(bg_pts, axis=0) if len(bg_pts) > 60 else bg_rgb

    diff = arr.astype(np.float32) - row_bg
    dist = np.sqrt((diff * diff).sum(axis=2))

    # Foreground threshold cleanly above subtle parchment/slate texture & faint divider rules
    fg_raw = dist > 20.5
    fg_raw[:iy0, :] = False
    fg_raw[iy1:, :] = False
    fg_raw[:, :ix0] = False
    fg_raw[:, ix1:] = False
    # Mask bottom corners where sheet corner flourishes intrude slightly
    fg_raw[680:, :82] = False
    fg_raw[680:, w - 82 :] = False

    # Close tiny 1px pinholes inside characters via Pillow MaxFilter
    fg_pil = Image.fromarray((fg_raw.astype(np.uint8) * 255))
    fg_dil = np.array(fg_pil.filter(ImageFilter.MaxFilter(3))) > 127

    # Work at half resolution (672 x 378) for blazing-fast exact Dijkstra
    sh, sw = h // 2, w // 2
    fg_s = fg_dil.reshape(sh, 2, sw, 2).any(axis=(1, 3))
    dist_s = dist.reshape(sh, 2, sw, 2).mean(axis=(1, 3))

    # Build character core seeds: nameplate + torso column directly above each nameplate
    centers = [int((a + b) / 2) for a, b in spans]
    centers_s = [c // 2 for c in centers]
    owner_s = np.full((sh, sw), -1, dtype=np.int16)
    cost_s = np.full((sh, sw), 1e9, dtype=np.float32)
    pq = []

    for idx, (sa, sb) in enumerate(spans):
        cx = centers_s[idx]
        sx0, sx1 = max(ix0 // 2, sa // 2 + 2), min(ix1 // 2, sb // 2 - 2)
        # 1. Nameplate seed (y: 646..696 -> 323..348)
        for y in range(323, min(sh, 349)):
            for x in range(sx0, sx1):
                if fg_s[y, x]:
                    owner_s[y, x] = idx
                    cost_s[y, x] = 0.0
                    heapq.heappush(pq, (0.0, y, x, idx))
        # 2. Central torso & lower-body core column above nameplate (avoids wings!)
        core_x0 = max(ix0 // 2, cx - 13)
        core_x1 = min(ix1 // 2, cx + 14)
        core_y0 = 260 if idx <= 1 else (230 if idx == 2 else (195 if idx == 3 else 160))
        for y in range(core_y0, 316):
            for x in range(core_x0, core_x1):
                if fg_s[y, x] and dist_s[y, x] > 26.0:
                    if cost_s[y, x] > 0.0:
                        owner_s[y, x] = idx
                        cost_s[y, x] = 0.0
                        heapq.heappush(pq, (0.0, y, x, idx))

    # Pass 1: Weighted geodesic Dijkstra strictly through foreground pixels!
    # Solid opaque pixels cost ~1.0; faint ambient aura/glow bridges cost 7.5;
    # gentle horizontal distance prior breaks ties cleanly when two giant wings touch!
    nbrs = [
        (-1, 0, 1.0), (1, 0, 1.0), (0, -1, 1.0), (0, 1, 1.0),
        (-1, -1, 1.414), (-1, 1, 1.414), (1, -1, 1.414), (1, 1, 1.414),
    ]

    while pq:
        d_cur, y, x, lbl = heapq.heappop(pq)
        if d_cur > cost_s[y, x] + 1e-4:
            continue
        cx_lbl = centers_s[lbl]
        for dy, dx, step_len in nbrs:
            ny, nx = y + dy, x + dx
            if 0 <= ny < sh and 0 <= nx < sw and fg_s[ny, nx]:
                horiz_reach = abs(nx - cx_lbl)
                # Generous reach cap (155 half-res px = 310 full-res px) so wide angel/dragon wings stay 100% intact
                if horiz_reach > 155:
                    continue
                px_dist = dist_s[ny, nx]
                # Solid connected wings/weapons travel at pure unit cost (1.0); faint aura/glow gaps cost 9.0
                if px_dist >= 32.0:
                    w_step = 1.0 + 0.002 * max(0, horiz_reach - 55)
                else:
                    w_step = 9.0 + 0.03 * max(0, horiz_reach - 35)
                nd = d_cur + step_len * w_step
                if nd < cost_s[ny, nx]:
                    cost_s[ny, nx] = nd
                    owner_s[ny, nx] = lbl
                    heapq.heappush(pq, (nd, ny, nx, lbl))

    # Pass 2: Assign detached floating fragments (magic sparks, floating orbs, detached blades)
    # to their nearest owned character component via multi-source BFS
    unassigned_fg = fg_s & (owner_s == -1)
    if unassigned_fg.any():
        dist_owner = owner_s.copy()
        q = deque()
        ys, xs = np.where(owner_s >= 0)
        for y, x in zip(ys.tolist(), xs.tolist()):
            if (
                (y > 0 and owner_s[y - 1, x] == -1)
                or (y + 1 < sh and owner_s[y + 1, x] == -1)
                or (x > 0 and owner_s[y, x - 1] == -1)
                or (x + 1 < sw and owner_s[y, x + 1] == -1)
            ):
                q.append((y, x, int(owner_s[y, x])))
        while q:
            y, x, lbl = q.popleft()
            for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                ny, nx = y + dy, x + dx
                if 0 <= ny < sh and 0 <= nx < sw and dist_owner[ny, nx] == -1:
                    dist_owner[ny, nx] = lbl
                    q.append((ny, nx, lbl))
        owner_s[unassigned_fg] = dist_owner[unassigned_fg]

    owner_full = np.repeat(np.repeat(owner_s, 2, axis=0), 2, axis=1)
    owner_full = owner_full[:h, :w]
    return owner_full, fg_dil, dist


def fit_clean_card(
    crop: Image.Image,
    target_size=(480, 640),
    bg_color=(52, 55, 52),
    pad_px: int = 16,
    anchor_bottom: bool = True,
) -> Image.Image:
    """Fit an isolated character cleanly inside a high-res card with guaranteed zero clipping."""
    tw, th = target_size
    cw, ch = crop.size
    avail_w = max(1, tw - pad_px * 2)
    avail_h = max(1, th - pad_px * 2)
    scale = min(avail_w / cw, avail_h / ch)
    nw = max(1, int(round(cw * scale)))
    nh = max(1, int(round(ch * scale)))
    resized = crop.resize((nw, nh), Image.Resampling.LANCZOS)

    canvas = Image.new("RGB", (tw, th), tuple(int(round(c)) for c in bg_color))
    ox = (tw - nw) // 2
    if anchor_bottom:
        oy = th - pad_px - nh - max(0, (avail_h - nh) // 6)
    else:
        oy = (th - nh) // 2
    canvas.paste(resized, (ox, oy))
    return canvas


def extract_evolutions():
    EVO_OUT.mkdir(parents=True, exist_ok=True)
    count = 0
    rng = np.random.default_rng(20261224)

    for race_id, sheet_path in EVO_SHEETS:
        im = Image.open(sheet_path).convert("RGB")
        w, h = im.size
        arr = np.array(im)
        spans = detect_gold_spans(arr, 645, 695, min_width=40)
        assert len(spans) == 6, f"Expected 6 nameplates in {sheet_path.name}, found {len(spans)}"
        centers = [int((a + b) / 2) for a, b in spans]

        bg_rgb = estimate_sheet_bg(arr)
        owner_full, fg_dil, dist = segment_lineup_owners(arr, spans, bg_rgb)

        # Subtle matched slate texture for seamlessly filling erased neighbor pixels
        noise = rng.normal(0.0, 2.0, size=(h, w, 1)).astype(np.float32)
        clean_bg = np.clip(bg_rgb[None, None, :] + noise, 0, 255).astype(np.float32)

        # Surgical cleanup rectangles (dx0, dx1, y0, y1) relative to character center cx
        # for the few places where adjacent huge wings/cloaks physically touch on the lineup sheet
        PER_CARD_ERASE = {
            ("aerithar", 2): [(88, 180, 260, 560)],     # tiny floating swirl from Eathan on Earl's right
            ("aerithar", 6): [(-180, -64, 90, 325)],    # Ea's white wingtip touching E's top-left aura
            ("drahmari", 4): [(70, 180, 120, 315)],     # Drahma's wingtip touching Drohma's top-right
            ("xerian", 2): [(76, 180, 350, 580)],       # Wulg'n's water droplet on sSup's right
            ("stelmar", 4): [(82, 180, 420, 620)],      # Stain's red cloak sliver on Shatall's right
            ("stelmar", 5): [(74, 190, 100, 315)],      # Still's wing/scythe tip on Stain's top-right
            ("heliark", 2): [(78, 180, 340, 580)],      # Feather's gold spark on Fa's right
            ("vektroid", 4): [(92, 180, 440, 560)],     # X-tray's tiny wingtip speck on Gem'ini's far right
            ("vektroid", 6): [(-240, 180, 88, 142), (-240, -138, 430, 620)],  # Subtitle & X-tray wingtip speck
        }
        # Floor y_min & max horizontal half-width where faint background smoke/texture stretched framing
        PER_CARD_BOUNDS = {
            ("gorhun", 5): (245, 118, 122),
            ("drahmari", 2): (330, 105, 102),
            ("stelmar", 2): (305, 102, 96),
            ("aerithar", 4): (210, 108, 104),
            ("paraloid", 2): (280, 96, 96),
            ("vektroid", 6): (145, 180, 180),
        }

        if race_id == "vektroid":
            # Exact zero-overlap boundaries on 22_Evolution_Vektroid.jpg (v11)
            owner_full = np.full((h, w), -1, dtype=np.int16)
            # Characters live cleanly below subtitle band (y >= 142)
            owner_full[142:640, 55:183] = 0       # LV 1 Si'ri
            owner_full[142:640, 183:373] = 1      # LV 2 Al'exa (full pistol & full shield)
            owner_full[142:640, 373:546] = 2      # LV 3 Vek'tor
            owner_full[142:640, 546:752] = 3      # LV 4 Gem'ini (all 3 units)
            # Diagonal wing seam between LV 5 X-tray (lower rainbow wings) and LV 6 Deus Ex (upper crystal wings)
            owner_full[142:292, 758:958] = 4      # LV 5 X-tray upper (cannons/head)
            owner_full[292:640, 758:1022] = 4     # LV 5 X-tray lower (full rainbow wings)
            owner_full[142:292, 958:1290] = 5     # LV 6 Deus Ex upper (full crystal wings & halo)
            owner_full[292:640, 1022:1290] = 5    # LV 6 Deus Ex lower
            # Plaque row cleanly separated per nameplate span
            plaque_seams = [55, 205, 375, 555, 752, 996, 1290]
            for si in range(6):
                owner_full[640:704, plaque_seams[si] : plaque_seams[si + 1]] = si

        for idx in range(6):
            lv = idx + 1
            cx = centers[idx]
            sa, sb = spans[idx]

            my_mask = owner_full == idx
            my_mask[644:700, max(62, sa - 6) : min(w - 62, sb + 6)] = True

            # Apply surgical cleanup boxes for physical-touch seams
            extra_erase = np.zeros((h, w), dtype=bool)
            for dx0, dx1, ey0, ey1 in PER_CARD_ERASE.get((race_id, lv), []):
                ex0 = max(0, cx + dx0)
                ex1 = min(w, cx + dx1)
                my_mask[ey0:ey1, ex0:ex1] = False
                extra_erase[ey0:ey1, ex0:ex1] = True

            # Solid character mask (ignoring faint slate vignette noise)
            solid_mask = my_mask & (dist > 25.0)
            solid_mask[:, : max(62, cx - 260)] = False
            solid_mask[:, min(w - 62, cx + 260) :] = False
            solid_mask[644:700, max(62, sa - 4) : min(w - 62, sb + 4)] = True

            ys, xs = np.where(solid_mask)
            assert len(xs) > 100, f"Empty segmentation for {race_id} Lv {lv}"

            # Walk UPWARD from the nameplate (y=640) to find the true contiguous top of the
            # character (head/halo/spear/wings), stopping after 30 consecutive empty rows so
            # stray ceiling specks never shrink Lv 1-3 characters!
            row_counts = np.bincount(ys, minlength=h)
            y_min = 640
            empty_run = 0
            for y in range(640, 88, -1):
                if row_counts[y] >= 5:
                    y_min = y
                    empty_run = 0
                else:
                    empty_run += 1
                    if empty_run >= 30:
                        break
            y_max = max(698, int(ys.max()))

            if (race_id, lv) in PER_CARD_BOUNDS:
                min_y_floor, max_l, max_r = PER_CARD_BOUNDS[(race_id, lv)]
                y_min = max(y_min, min_y_floor)
            else:
                max_l, max_r = 260, 260

            # Recompute horizontal span strictly within [y_min, y_max] (contiguous outward from cx)
            ys_in, xs_in = np.where(solid_mask[y_min : y_max + 1, :])
            col_counts = np.bincount(xs_in, minlength=w)
            x_min = sa
            empty_l = 0
            for x in range(cx, max(61, cx - max_l), -1):
                if col_counts[x] >= 3:
                    x_min = min(x_min, x)
                    empty_l = 0
                else:
                    empty_l += 1
                    if empty_l >= 30:
                        break
            x_max = sb
            empty_r = 0
            for x in range(cx, min(w - 61, cx + max_r)):
                if col_counts[x] >= 3:
                    x_max = max(x_max, x)
                    empty_r = 0
                else:
                    empty_r += 1
                    if empty_r >= 30:
                        break

            pad_x = 14
            pad_top = 14
            pad_bot = 10
            bx0 = max(60, x_min - pad_x)
            bx1 = min(w - 60, x_max + pad_x)
            by0 = max(88, y_min - pad_top)
            by1 = min(708, y_max + pad_bot)

            # Build neighbor-removal mask inside this bounding box:
            sub_owner = owner_full[by0:by1, bx0:bx1]
            other_mask = ((sub_owner >= 0) & (sub_owner != idx)) | extra_erase[by0:by1, bx0:bx1]

            # Dilate other_mask by 5px (protected against eating into my_mask!) to erase neighbor glow halos
            other_pil = Image.fromarray((other_mask.astype(np.uint8) * 255))
            other_dil = np.array(other_pil.filter(ImageFilter.MaxFilter(11))) > 127
            my_sub = my_mask[by0:by1, bx0:bx1]
            erase_hard = (other_dil & (~my_sub)) | extra_erase[by0:by1, bx0:bx1]

            # Soft feather the erase mask (2.2px Gaussian blur) for seamless invisible edges
            erase_soft = (
                np.array(
                    Image.fromarray((erase_hard.astype(np.uint8) * 255)).filter(
                        ImageFilter.GaussianBlur(radius=2.2)
                    )
                ).astype(np.float32)
                / 255.0
            )
            erase_soft[my_sub & (dist[by0:by1, bx0:bx1] > 24.0)] = 0.0

            sub_rgb = arr[by0:by1, bx0:bx1].astype(np.float32)
            sub_bg = clean_bg[by0:by1, bx0:bx1]
            alpha = erase_soft[:, :, None]
            cleaned = np.clip(sub_rgb * (1.0 - alpha) + sub_bg * alpha, 0, 255).astype(np.uint8)

            crop = Image.fromarray(cleaned, mode="RGB")
            card = fit_clean_card(
                crop,
                target_size=(480, 640),
                bg_color=bg_rgb,
                pad_px=12,
                anchor_bottom=True,
            )
            out_path = EVO_OUT / f"{race_id}_lv{lv}.jpg"
            card.save(out_path, "JPEG", quality=92, optimize=True)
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
        bg_rgb = estimate_sheet_bg(arr, y0=88, y1=130, x_pad=48)

        row_specs = [
            (0, (350, 398), 84, 404),
            (1, (670, 718), 400, 722),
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
                card = fit_clean_card(crop, target_size=(480, 560), bg_color=bg_rgb, pad_px=14, anchor_bottom=True)
                out_path = DEMON_OUT / f"{demon_id}_{form_key}.jpg"
                card.save(out_path, "JPEG", quality=92, optimize=True)
                count += 1

    # 2. Sheet 14 (Other-Race Guises): 4x2 ornate framed portrait cards (inset cleanly inside frame edges)
    im14 = Image.open(ASSETS / "14_Sense_Demons_Other_Races.jpg").convert("RGB")
    arr14 = np.array(im14)
    bg14 = np.median(arr14[94:102, 46:350].reshape(-1, 3), axis=0)
    col_x = [(48, 350), (364, 666), (680, 982), (996, 1298)]
    row_y = [(104, 412), (424, 732)]
    for row_idx, (y0, y1) in enumerate(row_y):
        for col_idx, (x0, x1) in enumerate(col_x):
            demon_id = DEMON_IDS[row_idx * 4 + col_idx]
            crop = im14.crop((x0, y0, x1, y1))
            card = fit_clean_card(crop, target_size=(480, 560), bg_color=bg14, pad_px=12, anchor_bottom=False)
            out_path = DEMON_OUT / f"{demon_id}_other.jpg"
            card.save(out_path, "JPEG", quality=92, optimize=True)
            count += 1

    return count


def extract_horsemen_and_relics():
    HORSEMEN_OUT.mkdir(parents=True, exist_ok=True)
    RELICS_OUT.mkdir(parents=True, exist_ok=True)
    total = 0

    for out_dir, fname, target_sz in [
        (HORSEMEN_OUT, "04_Horsemen_Portraits.jpg", (480, 480)),
        (RELICS_OUT, "03_Horsemen_Relics.jpg", (440, 440)),
    ]:
        im = Image.open(ASSETS / fname).convert("RGB")
        w, h = im.size
        arr = np.array(im)
        bg_rgb = estimate_sheet_bg(arr, y0=92, y1=140, x_pad=46)

        # Top row: 4 items (0..3)
        top_spans = detect_parchment_spans(arr, 360, 412, min_width=45)
        if len(top_spans) == 4:
            tc = [int((a + b) / 2) for a, b in top_spans]
        else:
            tc = [208, 514, 825, 1134]
        t_bounds = [40]
        for i in range(3):
            t_bounds.append(int((tc[i] + tc[i + 1]) / 2))
        t_bounds.append(w - 40)

        for col_idx in range(4):
            hid = HORSEMAN_IDS[col_idx]
            crop = im.crop((t_bounds[col_idx], 84, t_bounds[col_idx + 1], 414))
            card = fit_clean_card(crop, target_size=target_sz, bg_color=bg_rgb, pad_px=16, anchor_bottom=True)
            card.save(out_dir / f"{hid}.jpg", "JPEG", quality=92, optimize=True)
            total += 1

        # Bottom row: 3 items (4..6)
        bot_spans = detect_parchment_spans(arr, 685, 738, min_width=45)
        if len(bot_spans) == 3:
            bc = [int((a + b) / 2) for a, b in bot_spans]
        else:
            bc = [320, 672, 1024]
        half_w = 184
        b_bounds = [
            max(40, bc[0] - half_w),
            int((bc[0] + bc[1]) / 2),
            int((bc[1] + bc[2]) / 2),
            min(w - 40, bc[2] + half_w),
        ]
        for col_idx in range(3):
            hid = HORSEMAN_IDS[4 + col_idx]
            crop = im.crop((b_bounds[col_idx], 416, b_bounds[col_idx + 1], 736))
            card = fit_clean_card(crop, target_size=target_sz, bg_color=bg_rgb, pad_px=16, anchor_bottom=True)
            card.save(out_dir / f"{hid}.jpg", "JPEG", quality=92, optimize=True)
            total += 1

    return total


def find_gutter_splits(profile, n_cells):
    """Find n_cells-1 darkest gutter valleys separating evenly spaced card columns/rows."""
    length = len(profile)
    splits = [0]
    for i in range(1, n_cells):
        expected = int(round(length * i / n_cells))
        lo = max(0, expected - max(24, length // (n_cells * 6)))
        hi = min(length, expected + max(24, length // (n_cells * 6)))
        best = lo + int(np.argmin(profile[lo:hi]))
        splits.append(best)
    splits.append(length)
    return splits


def extract_fauna():
    FAUNA_OUT.mkdir(parents=True, exist_ok=True)
    total = 0

    for fname, ncols, nrows, slugs in FAUNA_SHEETS:
        im = Image.open(ASSETS / fname).convert("RGB")
        arr = np.array(im)
        col_profile = arr.mean(axis=(0, 2))
        row_profile = arr.mean(axis=(1, 2))
        x_splits = find_gutter_splits(col_profile, ncols)
        y_splits = find_gutter_splits(row_profile, nrows)

        for r in range(nrows):
            for c in range(ncols):
                slug = slugs[r * ncols + c]
                if not slug:
                    continue
                x0, x1 = x_splits[c], x_splits[c + 1]
                y0, y1 = y_splits[r], y_splits[r + 1]
                cell = arr[y0:y1, x0:x1]
                # Trim dark outer charcoal gutter cleanly right to the outer gold border
                cell_gray = cell.mean(axis=2)
                row_active = np.where(cell_gray.max(axis=1) > 48)[0]
                col_active = np.where(cell_gray.max(axis=0) > 48)[0]
                if len(row_active) > 20 and len(col_active) > 20:
                    cy0 = max(0, int(row_active[0]) - 6)
                    cy1 = min(cell.shape[0], int(row_active[-1]) + 7)
                    cx0 = max(0, int(col_active[0]) - 6)
                    cx1 = min(cell.shape[1], int(col_active[-1]) + 7)
                    crop = Image.fromarray(cell[cy0:cy1, cx0:cx1], mode="RGB")
                else:
                    crop = im.crop((x0, y0, x1, y1))

                bg_rgb = np.array([15.0, 19.0, 29.0], dtype=np.float32)
                card = fit_clean_card(crop, target_size=(480, 480), bg_color=bg_rgb, pad_px=8, anchor_bottom=False)
                card.save(FAUNA_OUT / f"{slug}.jpg", "JPEG", quality=92, optimize=True)
                total += 1
    return total


def main():
    evo_n = extract_evolutions()
    demon_n = extract_demons()
    hm_n = extract_horsemen_and_relics()
    fauna_n = extract_fauna()
    print(f"Extracted {evo_n} evolution portraits -> {EVO_OUT}")
    print(f"Extracted {demon_n} sense-demon form portraits -> {DEMON_OUT}")
    print(f"Extracted {hm_n} horsemen & relic portraits -> {HORSEMEN_OUT} & {RELICS_OUT}")
    print(f"Extracted {fauna_n} fauna portraits -> {FAUNA_OUT}")
    print(f"Total standalone portraits: {evo_n + demon_n + hm_n + fauna_n}")


if __name__ == "__main__":
    main()
