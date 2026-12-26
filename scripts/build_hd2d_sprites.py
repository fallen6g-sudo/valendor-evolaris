#!/usr/bin/env python3
"""
Generate transparent RGBA HD-2D realistic character cutouts (.webp, 512x512)
for all 80 Valendor Evolaris /3d characters:
  - 48 Hero Evolutions (<race>_lv<1-6>.webp)
  - 8 Horsemen (horseman_<id>.webp)
  - 8 True Sense-Demons (demon_<id>.webp)
  - 8 Disguised Human Demons (demon_<id>_human.webp)
  - 8 Iconic Realm Fauna (fauna_<realm>.webp)

Uses exterior BFS flood-fill with color-distance + gradient edge barriers so
dark armor, shadow robes, and black boots inside the character silhouette are
never punched out, while the studio backdrop is cleanly stripped with soft
anti-aliased alpha edges.
"""

from collections import deque
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
SOURCE3D = ROOT / "public" / "assets" / "source3d"
PORTRAITS = ROOT / "public" / "assets" / "portraits"
OUT_DIR = ROOT / "public" / "assets" / "hd2d"

RACES = ["aerithar", "drahmari", "gorhun", "xerian", "stelmar", "heliark", "paraloid", "vektroid"]
HORSEMEN = ["war", "famine", "pestilence", "death", "madness", "calamity", "liar", "fanatic"]
DEMONS = [
    "ari_s",
    "const_aid",
    "hi_rd",
    "horelaa_th",
    "soolee_th",
    "v_ale_ekor",
    "v_eman",
    "yell_owe",
]
REALM_FAUNA = {
    "valendor": "axolotl",
    "cealmyra": "hydrosaurus",
    "elareth": "almosmadar",
    "khelldomar": "gavial",
    "evoxira": "colugo",
    "nexalor": "hermelin",
    "drahquloth": "jaguarundi",
    "gorventhar": "fakuszokenguru",
}


def compute_edge_magnitude(arr: np.ndarray) -> np.ndarray:
    """Simple Sobel-like RGB gradient magnitude to stop flood-fill at character outlines."""
    gx = np.abs(np.diff(arr, axis=1, prepend=arr[:, :1, :])).max(axis=2)
    gy = np.abs(np.diff(arr, axis=0, prepend=arr[:1, :, :])).max(axis=2)
    return np.maximum(gx, gy)


def strip_raw_frame(im: Image.Image, mode: str) -> Image.Image:
    """Clean border & nameplate for human-guise demons and fauna portraits."""
    arr = np.array(im.convert("RGB"), dtype=np.float32)
    h, w, _ = arr.shape
    if mode == "demon_human":
        patches = [
            arr[int(h * 0.18):int(h * 0.28), int(w * 0.12):int(w * 0.22)],
            arr[int(h * 0.18):int(h * 0.28), int(w * 0.78):int(w * 0.88)],
        ]
    else:  # fauna
        patches = [
            arr[int(h * 0.12):int(h * 0.22), int(w * 0.14):int(w * 0.24)],
            arr[int(h * 0.12):int(h * 0.22), int(w * 0.76):int(w * 0.86)],
        ]
    bg = np.median(np.concatenate([p.reshape(-1, 3) for p in patches], axis=0), axis=0)
    yy, xx = np.mgrid[0:h, 0:w]
    yn = yy / float(h)
    xn = xx / float(w)
    mask = np.zeros((h, w), dtype=np.bool_)
    if mode == "demon_human":
        mask |= (yn < 0.155) | (xn < 0.085) | (xn > 0.915) | (yn > 0.92)
        mask |= (yn > 0.83) & (xn > 0.20) & (xn < 0.80)
        mask |= (xn < 0.13) & (yn > 0.50)
        # Also remove the grey circular pedestal base at bottom of human guise
        mask |= (yn > 0.815) & (xn > 0.18) & (xn < 0.82)
    else:  # fauna
        mask |= (xn < 0.115) | (xn > 0.885) | (yn < 0.075) | (yn > 0.865)
        mask |= (yn < 0.12) & ((xn < 0.16) | (xn > 0.84))
    arr[mask] = bg
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), mode="RGB")


def cutout_hd2d(im: Image.Image, extra_tol: float = 0.0) -> Image.Image:
    """
    Remove dark studio background via exterior BFS flood-fill starting from outer border.
    Preserves all interior dark armor/outlines and outputs a tight bottom-aligned 512x512 RGBA image.
    """
    im_small = im.convert("RGB").resize((560, 560), Image.Resampling.LANCZOS)
    arr = np.array(im_small, dtype=np.float32)
    h, w, _ = arr.shape

    # Sample background color from outer 18px ring
    ring = np.concatenate([
        arr[:18, :, :].reshape(-1, 3),
        arr[-18:, :, :].reshape(-1, 3),
        arr[:, :18, :].reshape(-1, 3),
        arr[:, -18:, :].reshape(-1, 3),
    ], axis=0)
    bg = np.median(ring, axis=0)
    luma_bg = float(bg.mean())

    # Compute distance to studio backdrop, luminance, chroma, and edge magnitude
    diff = arr - bg[None, None, :]
    dist = np.sqrt((diff ** 2).sum(axis=2))
    mx = arr.max(axis=2)
    mn = arr.min(axis=2)
    chroma = mx - mn
    luma = arr.mean(axis=2)
    grad = compute_edge_magnitude(arr)

    # Every Valendor artwork has a crisp dark ink outline around the character silhouette!
    # Never let BFS cross pixels significantly darker than the studio backdrop or sharp edges.
    grad_lim = 8.0 if extra_tol < 0 else 13.0
    is_ink_or_edge = (luma < luma_bg - 9.0) | (grad > grad_lim)
    is_bg_candidate = (
        (~is_ink_or_edge)
        & (chroma < 22.0)
        & (
            (dist < 22.0 + extra_tol)
            | ((dist < 36.0 + extra_tol) & (luma >= luma_bg - 5.0) & (luma <= luma_bg + 28.0) & (grad < 7.5))
        )
    )

    # Exterior-only BFS flood-fill from all 4 outer edges (NEVER punches interior holes!)
    visited = np.zeros((h, w), dtype=np.bool_)
    q = deque()
    for x in range(w):
        if is_bg_candidate[0, x]:
            visited[0, x] = True
            q.append((0, x))
        if is_bg_candidate[h - 1, x]:
            visited[h - 1, x] = True
            q.append((h - 1, x))
    for y in range(1, h - 1):
        if is_bg_candidate[y, 0]:
            visited[y, 0] = True
            q.append((y, 0))
        if is_bg_candidate[y, w - 1]:
            visited[y, w - 1] = True
            q.append((y, w - 1))

    while q:
        cy, cx = q.popleft()
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx]:
                if is_bg_candidate[ny, nx]:
                    visited[ny, nx] = True
                    q.append((ny, nx))

    fg = ~visited

    # Strip outer margin specks
    fg[:20, :] = False
    fg[-10:, :] = False
    fg[:, :14] = False
    fg[:, -14:] = False

    comp_id = np.zeros((h, w), dtype=np.int32)
    comp_meta = []
    cid = 0
    for y in range(h):
        for x in range(w):
            if fg[y, x] and comp_id[y, x] == 0:
                cid += 1
                cq = deque([(y, x)])
                comp_id[y, x] = cid
                sz = 0
                y_min = y_max = y
                while cq:
                    ry, rx = cq.popleft()
                    sz += 1
                    if ry < y_min: y_min = ry
                    if ry > y_max: y_max = ry
                    for ny, nx in ((ry - 1, rx), (ry + 1, rx), (ry, rx - 1), (ry, rx + 1)):
                        if 0 <= ny < h and 0 <= nx < w and fg[ny, nx] and comp_id[ny, nx] == 0:
                            comp_id[ny, nx] = cid
                            cq.append((ny, nx))
                comp_meta.append((cid, sz, y_min, y_max))

    if comp_meta:
        max_sz = max(sz for _, sz, _, _ in comp_meta)
        keep_ids = {
            c for c, sz, y_min, y_max in comp_meta
            if sz >= max(450, int(max_sz * 0.025))
            and not (y_max < 82 and (y_max - y_min) < 28)  # Drop thin top horizontal frame bars!
        }
        fg = np.isin(comp_id, list(keep_ids))

    alpha = fg.astype(np.uint8) * 255
    alpha_img = Image.fromarray(alpha, mode="L")
    # Lightly shave 1px outer dark fringe and soft-feather 0.75px for crisp anti-aliased edge
    alpha_eroded = alpha_img.filter(ImageFilter.MinFilter(3))
    alpha_soft = alpha_eroded.filter(ImageFilter.GaussianBlur(radius=0.75))
    alpha_arr = np.array(alpha_soft, dtype=np.float32)
    alpha_arr = np.clip((alpha_arr - 24.0) * 1.22, 0, 255).astype(np.uint8)

    rgba = np.dstack([arr.astype(np.uint8), alpha_arr])

    # Find tight bounding box of visible character pixels
    ys, xs = np.where(alpha_arr > 45)
    if len(ys) < 100 or len(xs) < 100:
        # Safety fallback: keep central crop if segmentation ever failed
        rgba[:, :, 3] = 255
        out = Image.fromarray(rgba, mode="RGBA").resize((512, 512), Image.Resampling.LANCZOS)
        return out

    y0 = max(0, int(ys.min()) - 6)
    y1 = min(h, int(ys.max()) + 4)
    x0 = max(0, int(xs.min()) - 6)
    x1 = min(w, int(xs.max()) + 6)

    crop = Image.fromarray(rgba[y0:y1, x0:x1], mode="RGBA")
    cw, ch = crop.size
    # Scale to fit cleanly inside 500x500 with bottom foot alignment at y = 508!
    scale = min(492.0 / max(1, cw), 496.0 / max(1, ch))
    nw = max(1, int(round(cw * scale)))
    nh = max(1, int(round(ch * scale)))
    resized = crop.resize((nw, nh), Image.Resampling.LANCZOS)

    canvas = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    px = (512 - nw) // 2
    py = 508 - nh  # Feet anchored cleanly to bottom edge so character stands on 3D ground!
    canvas.paste(resized, (px, max(4, py)), resized)
    return canvas


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    count = 0

    # 1. 48 Hero Evolutions
    for r in RACES:
        for lvl in range(1, 7):
            src = SOURCE3D / f"{r}_lv{lvl}.jpg"
            im = Image.open(src)
            out = cutout_hd2d(im, extra_tol=2.0)
            out.save(OUT_DIR / f"{r}_lv{lvl}.webp", format="WEBP", quality=92, method=5)
            count += 1

    # 2. 8 Horsemen
    for h_id in HORSEMEN:
        src = SOURCE3D / f"horseman_{h_id}.jpg"
        im = Image.open(src)
        out = cutout_hd2d(im, extra_tol=2.0)
        out.save(OUT_DIR / f"horseman_{h_id}.webp", format="WEBP", quality=92, method=5)
        count += 1

    # 3. 8 True Sense-Demons
    for d_id in DEMONS:
        src = SOURCE3D / f"demon_{d_id}.jpg"
        im = Image.open(src)
        out = cutout_hd2d(im, extra_tol=4.0)
        out.save(OUT_DIR / f"demon_{d_id}.webp", format="WEBP", quality=92, method=5)
        count += 1

    # 4. 8 Human-Guise Demons
    for d_id in DEMONS:
        src = PORTRAITS / "demons" / f"{d_id}_human.jpg"
        im = strip_raw_frame(Image.open(src), "demon_human")
        out = cutout_hd2d(im, extra_tol=5.0)
        out.save(OUT_DIR / f"demon_{d_id}_human.webp", format="WEBP", quality=92, method=5)
        count += 1

    # 5. 8 Iconic Realm Fauna
    for realm_id, fname in REALM_FAUNA.items():
        src = PORTRAITS / "fauna" / f"{fname}.jpg"
        im = strip_raw_frame(Image.open(src), "fauna")
        out = cutout_hd2d(im, extra_tol=-5.0)
        out.save(OUT_DIR / f"fauna_{realm_id}.webp", format="WEBP", quality=92, method=5)
        count += 1

    total_kb = sum(p.stat().st_size for p in OUT_DIR.glob("*.webp")) / 1024.0
    print(f"Generated {count} transparent HD-2D .webp sprites in {OUT_DIR} ({total_kb/1024:.2f} MB total)")


if __name__ == "__main__":
    main()
