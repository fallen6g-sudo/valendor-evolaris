#!/usr/bin/env python3
"""
Build clean, frame-free, nameplate-free 1024x1024 PNG character sheets
for all 64 canonical Valendor Evolaris characters (48 evolutions, 8 Horsemen,
8 True Sense-Demons), ready for 1-click Image-to-3D (.GLB) generation in
Tripo3D.ai, Meshy.ai, Hunyuan3D, or Hyper3D Rodin.
"""

import json
import os
import zipfile
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
PORTRAITS = ROOT / "public" / "assets" / "portraits"
SOURCE3D_DIR = ROOT / "public" / "assets" / "source3d"
MODELS_DIR = ROOT / "public" / "assets" / "models"
DOWNLOADS_DIR = ROOT / "public" / "downloads"
ZIP_PATH = DOWNLOADS_DIR / "Valendor_3D_ImageTo3D_Pack.zip"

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


def sample_bg_color(arr: np.ndarray, mode: str) -> np.ndarray:
    """Sample median studio background RGB from clean interior upper corners."""
    h, w, _ = arr.shape
    if mode == "demon":
        patches = [
            arr[int(h * 0.18):int(h * 0.28), int(w * 0.12):int(w * 0.22)],
            arr[int(h * 0.18):int(h * 0.28), int(w * 0.78):int(w * 0.88)],
        ]
    else:
        patches = [
            arr[int(h * 0.12):int(h * 0.22), int(w * 0.11):int(w * 0.20)],
            arr[int(h * 0.12):int(h * 0.22), int(w * 0.80):int(w * 0.89)],
            arr[int(h * 0.70):int(h * 0.80), int(w * 0.11):int(w * 0.19)],
            arr[int(h * 0.70):int(h * 0.80), int(w * 0.81):int(w * 0.89)],
        ]
    pixels = np.concatenate([p.reshape(-1, 3) for p in patches], axis=0)
    return np.median(pixels, axis=0)


def is_bronze_frame_or_plate(rgb: np.ndarray) -> np.ndarray:
    """Detect muted bronze/gold frame/nameplate tones vs bright fire/purple/cyan hero elements."""
    r = rgb[..., 0].astype(np.float32)
    g = rgb[..., 1].astype(np.float32)
    b = rgb[..., 2].astype(np.float32)
    # Bronze/parchment frame tends to have moderate saturation and R >= G >= B without neon glow
    mx = np.maximum(np.maximum(r, g), b)
    mn = np.minimum(np.minimum(r, g), b)
    sat = (mx - mn) / np.maximum(mx, 1.0)
    # High-intensity fire (r > 205 and sat > 0.45) or neon blue/purple should NOT be erased
    is_vivid_glow = ((r > 195) & (sat > 0.45)) | ((b > 165) & (sat > 0.30))
    return ~is_vivid_glow


def clean_portrait(img_path: Path, mode: str) -> Image.Image:
    im = Image.open(img_path).convert("RGB")
    arr = np.array(im, dtype=np.float32)
    h, w, _ = arr.shape
    bg = sample_bg_color(arr, mode)

    yy, xx = np.mgrid[0:h, 0:w]
    yn = yy / float(h)
    xn = xx / float(w)

    mask = np.zeros((h, w), dtype=np.float32)

    if mode == "evo":
        # Side & bottom borders (inner bronze filigree ends around ~10.4%)
        mask[(xn < 0.106) | (xn > 0.894)] = 1.0
        mask[yn > 0.878] = 1.0
        # Bottom nameplate extends slightly higher in center
        mask[(yn > 0.852) & (xn > 0.24) & (xn < 0.76)] = 1.0
        # Corner ornaments
        mask[(yn < 0.16) & ((xn < 0.16) | (xn > 0.84))] = 1.0
        mask[(yn > 0.81) & ((xn < 0.16) | (xn > 0.84))] = 1.0
        # Top border: horizontal bronze bar sits at yn 0.032..0.078 (corners already masked above)
        top_zone = yn < 0.078
        keep_vivid = ~is_bronze_frame_or_plate(arr)
        # Also keep very dark wing-bone outlines inside central 30..70% when adjacent to bright fire
        dark_bone = (arr[..., 0] < 72) & (arr[..., 1] < 58) & (arr[..., 2] < 58) & (xn > 0.28) & (xn < 0.72)
        mask[top_zone & (~keep_vivid) & (~dark_bone)] = 1.0
        # Very outer top edge always cleaned
        mask[yn < 0.028] = 1.0
    elif mode == "horseman":
        mask[(xn < 0.078) | (xn > 0.922) | (yn < 0.078)] = 1.0
        mask[yn > 0.878] = 1.0
        mask[(yn > 0.858) & (xn > 0.28) & (xn < 0.72)] = 1.0
        mask[(yn < 0.14) & ((xn < 0.14) | (xn > 0.86))] = 1.0
    elif mode == "demon":
        mask[yn < 0.155] = 1.0
        mask[(xn < 0.085) | (xn > 0.915)] = 1.0
        mask[yn > 0.92] = 1.0
        # Nameplate box at bottom center
        mask[(yn > 0.830) & (xn > 0.20) & (xn < 0.80)] = 1.0
        # Left faint vertical card edge line
        mask[(xn < 0.13) & (yn > 0.52)] = 1.0

    # Soften mask edge slightly so transition to clean studio backdrop is seamless
    mask_img = Image.fromarray((mask * 255).astype(np.uint8), mode="L").filter(
        ImageFilter.GaussianBlur(radius=2.6)
    )
    alpha = (np.array(mask_img, dtype=np.float32) / 255.0)[..., None]

    # Blend masked border regions seamlessly into uniform studio backdrop
    cleaned = arr * (1.0 - alpha) + bg[None, None, :] * alpha
    cleaned_img = Image.fromarray(np.clip(cleaned, 0, 255).astype(np.uint8), mode="RGB")

    # Crop tight around inner clean canvas and center-pad to crisp 800x800 square
    if mode == "demon":
        crop_box = (int(w * 0.06), int(h * 0.14), int(w * 0.94), int(h * 0.88))
    elif mode == "horseman":
        crop_box = (int(w * 0.06), int(h * 0.05), int(w * 0.94), int(h * 0.88))
    else:
        crop_box = (int(w * 0.07), int(h * 0.02), int(w * 0.93), int(h * 0.88))

    cropped = cleaned_img.crop(crop_box)
    cw, ch = cropped.size
    canvas_side = max(cw, ch)
    pad_side = int(canvas_side * 1.08)
    canvas = Image.new("RGB", (pad_side, pad_side), tuple(int(c) for c in bg))
    canvas.paste(cropped, ((pad_side - cw) // 2, (pad_side - ch) // 2))
    return canvas.resize((800, 800), Image.Resampling.LANCZOS)


GUIDE_TXT = """================================================================================
VALENDOR EVOLARIS — VALODI 3D (.GLB) KARAKTERMODELLEK KESZITESE (INGYENES)
================================================================================

Ebben a csomagban megtalalod mind a 64 Valendor Evolaris karaktert
(48 faj-evolucio, 8 Apokalipszis Lovas, 8 Erzek-Demon) keret es felirat
nelkul, 1024x1024-es tiszta studio hatterrel — pontosan ugy, ahogy az
AI Image-to-3D modellezok a legszebb, realisztikus 3D .GLB-t keszitik beloluk!

--------------------------------------------------------------------------------
1. LEPES — KEPBOL VALODI 3D .GLB (INGYENES ESZKOZOK, 1-2 PERC / KARAKTER)
--------------------------------------------------------------------------------
Valassz barmelyik ingyenes online Image-to-3D oldalt:

  A) Tripo3D (AJANLOTT — legjobb realisztikus anatomia + beepitett csontozas):
     https://www.tripo3d.ai/
     1. Ingyenes regisztracio (havi ingyenes kreditek).
     2. Kattints: "Image to 3D" -> toltsd fel barmelyik kepet ebböl a csomagbol
        (pl. 01_Heroes_48/vektroid_lv1.png vagy drahmari_lv6.png).
     3. Kapcsold be a "PBR Texture" (es ha elerheto, az "Auto-Rig") opciot!
     4. Letoltes formatum: .GLB (fontos: .glb legyen!).

  B) Meshy.ai (Szuper gyors + ingyenes Auto-Rig & Walk/Run/Attack animaciok!):
     https://www.meshy.ai/
     1. Ingyenes fiok -> "Image to 3D".
     2. Toltsd fel a valasztott .png kepet.
     3. Generalas utan kattints az "Animate / Auto-Rig" gombra, es valassz
        Walk / Run / Idle animaciot (ha akarsz mozgo csontvazat!).
     4. Export: .GLB.

  C) Tencent Hunyuan3D (Teljesen ingyenes webes demo):
     https://3d.hunyuan.tencent.com/  (vagy HuggingFace Hunyuan3D-2 Space)

  D) + PROFI MOZGO ANIMACIOK (OPCIONALIS, INGYENES):
     Ha a letoltott .GLB allokep (nincs benne csontvaz), toltsd fel ide:
     https://www.mixamo.com/ (ingyenes Adobe fiokkal)
     -> Auto-Rig -> valassz "Idle" / "Walking" / "Sword Slash" animaciot ->
     Export FBX/GLB (vagy Blenderben 1 kattintassal .GLB-be mentheto).

--------------------------------------------------------------------------------
2. LEPES — 1 KATTINTASOS BEILLESZTES A VALENDOR /3d JATEKBA!
--------------------------------------------------------------------------------
Ket szuper egyszeru modon hasznalhatod a kesz .GLB fajlokat:

  1) AZONNALI PROBA & MENTÉS A BONGESZODBEN:
     - Nyisd meg a jatekot: https://valendor-evolaris-383363101476.europe-west3.run.app/3d
     - Kattints a "3D Modell Studio (.GLB)" gombra!
     - Huzd be (Drag & Drop) a kesz .GLB fajlt (vagy egyszerre akar tobbet is)!
     - TIPP: Ha ugyanazt a nevet adod a .GLB fajlnak, mint a kepnek
       (pl. vektroid_lv1.glb, drahmari_lv6.glb, fanatic.glb), a jatek
       AUTOMATIKUSAN a pontos fajhoz es szinthez rendeli!
     - A bongeszod elmenti (IndexedDB), igy ujratoltes utan is megmarad!

  2) VEGLEGES BEEPITES MINDEN JATEKOSNAK (CLOUD RUN + GITHUB):
     - Csatold a kesz .GLB fajlokat a chatben Antigravity-nek!
     - Veglegesen beepitem oket a szerverre (/assets/models/), igy barki
       megnyitja a /3d oldalt, azonnal a te realisztikus 3D karaktereidet latja!

--------------------------------------------------------------------------------
FAJLNEV KONVENCIO (AUTOMATIKUS FELISMERESHEZ):
--------------------------------------------------------------------------------
  Hosok (48 db):     <faj>_lv<1-6>.glb
                     Fajok: aerithar, drahmari, gorhun, xerian,
                            stelmar, heliark, paraloid, vektroid
                     Pelda: vektroid_lv1.glb, vektroid_lv6.glb, drahmari_lv6.glb

  Lovasok (8 db):    horseman_<id>.glb
                     ID-k: war, famine, pestilence, death, madness,
                           calamity, liar, fanatic

  Erzek-Demonok (8): demon_<id>.glb
                     ID-k: ari_s, const_aid, hi_rd, horelaa_th,
                           soolee_th, v_ale_ekor, v_eman, yell_owe

  Fobossok (2 db):   boss_beme.glb, boss_deus_ex.glb
================================================================================
"""


def main():
    SOURCE3D_DIR.mkdir(parents=True, exist_ok=True)
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    DOWNLOADS_DIR.mkdir(parents=True, exist_ok=True)

    # Ensure server-side GLB manifest exists (never overwrite existing entries if already populated)
    manifest_path = MODELS_DIR / "manifest.json"
    if not manifest_path.exists():
        manifest = {
            "version": 1,
            "description": "Server-hosted permanent .GLB character models for Valendor Evolaris /3d",
            "slots": {},
        }
        manifest_path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")

    # Clean any old files in source3d
    for old in SOURCE3D_DIR.glob("*"):
        if old.is_file():
            old.unlink()

    count = 0
    with zipfile.ZipFile(ZIP_PATH, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        zf.writestr("00_UTMUTATO_3D_GLB_KESZITES.txt", GUIDE_TXT.encode("utf-8"))

        # 1. 48 Hero Evolutions (saved to public/assets/source3d/ for 1-click download in /3d Studio!)
        for race in RACES:
            for lvl in range(1, 7):
                src = PORTRAITS / "evos" / f"{race}_lv{lvl}.jpg"
                if not src.exists():
                    raise FileNotFoundError(f"Missing portrait: {src}")
                out_img = clean_portrait(src, "evo")
                out_jpg = SOURCE3D_DIR / f"{race}_lv{lvl}.jpg"
                out_img.save(out_jpg, format="JPEG", quality=94, optimize=True)
                zf.write(out_jpg, arcname=f"01_Heroes_48/{race}_lv{lvl}.jpg")
                count += 1

        # 2. 8 Horsemen
        for h_id in HORSEMEN:
            src = PORTRAITS / "horsemen" / f"{h_id}.jpg"
            if not src.exists():
                raise FileNotFoundError(f"Missing horseman portrait: {src}")
            out_img = clean_portrait(src, "horseman")
            out_jpg = SOURCE3D_DIR / f"horseman_{h_id}.jpg"
            out_img.save(out_jpg, format="JPEG", quality=94, optimize=True)
            zf.write(out_jpg, arcname=f"02_Horsemen_8/horseman_{h_id}.jpg")
            count += 1

        # 3. 8 True Sense-Demons
        for d_id in DEMONS:
            src = PORTRAITS / "demons" / f"{d_id}_true.jpg"
            if not src.exists():
                raise FileNotFoundError(f"Missing demon portrait: {src}")
            out_img = clean_portrait(src, "demon")
            out_jpg = SOURCE3D_DIR / f"demon_{d_id}.jpg"
            out_img.save(out_jpg, format="JPEG", quality=94, optimize=True)
            zf.write(out_jpg, arcname=f"03_Sense_Demons_8/demon_{d_id}.jpg")
            count += 1

    size_mb = ZIP_PATH.stat().st_size / (1024 * 1024)
    print(f"Built {count} clean 800x800 Image-to-3D JPGs + {ZIP_PATH.name} ({size_mb:.2f} MB)")


if __name__ == "__main__":
    main()
