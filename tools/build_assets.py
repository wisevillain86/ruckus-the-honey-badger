import json
import math
import os
import random
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageOps

BRAIN_DIR = Path(r"C:\Users\wise_villain_777\.gemini\antigravity\brain\10859a81-b28e-48fa-8199-7a1ec6fb460e")
PROJECT_DIR = Path(r"C:\Users\wise_villain_777\.gemini\antigravity\scratch\ruckus-the-honey-badger")
ASSETS_DIR = PROJECT_DIR / "assets"

RAW_SOURCES = {
    "ruckus_a": BRAIN_DIR / "ruckus_sheet_a_v3_1796242237424.jpg",
    "ruckus_b": BRAIN_DIR / "ruckus_sheet_b_final_1796242240893.jpg",
    "portraits": BRAIN_DIR / "ruckus_portraits_1796242191765.jpg",
    "enemies_1": BRAIN_DIR / "enemies_pack_1_1796242223423.jpg",
    "enemies_2": BRAIN_DIR / "enemies_pack_2_1796242235860.jpg",
    "bosses": BRAIN_DIR / "bosses_pack_1796242222117.jpg",
    "props_vfx": BRAIN_DIR / "props_vfx_pack_1796242228785.jpg",
    "level1_sky": BRAIN_DIR / "level1_sky_1796242242170.jpg",
    "level1_midground": BRAIN_DIR / "level1_midground_buildings_1796242245280.jpg",
}


def chroma_key_green(img: Image.Image, strict_bottle: bool = False) -> Image.Image:
    """Remove solid neon chroma-key green (#00FF00) with smooth edge alpha and green despill."""
    rgba = img.convert("RGBA")
    arr = np.array(rgba, dtype=np.float32)
    r, g, b = arr[:, :, 0], arr[:, :, 1], arr[:, :, 2]

    max_rb = np.maximum(r, b)
    green_excess = g - max_rb

    # Neon chroma green has high green channel (>135) and strong excess over R and B.
    # For Bottle Crow (strict_bottle=True), keep darker forest green bottle pixels intact.
    if strict_bottle:
        hi_thresh = 105.0
        lo_thresh = 52.0
        min_g = 148.0
    else:
        hi_thresh = 92.0
        lo_thresh = 36.0
        min_g = 122.0

    # Alpha: 0 when strongly chroma-green, 1 when not chroma-green, smooth ramp in between
    is_bright_green = g >= min_g
    t = np.clip((green_excess - lo_thresh) / (hi_thresh - lo_thresh), 0.0, 1.0)
    alpha = np.where(is_bright_green, 1.0 - t, 1.0)

    # Secondary cleanup for bright pale-green JPEG compression halo pixels near background
    halo = (g > 155.0) & (green_excess > 24.0)
    alpha = np.where(halo, np.minimum(alpha, np.clip(1.0 - (green_excess - 24.0) / 48.0, 0.0, 1.0)), alpha)

    # Despill edge pixels so no green fringe remains on character outlines
    despill_mask = (green_excess > 14.0) & (alpha > 0.0) & (alpha < 0.99)
    g_despilled = np.where(despill_mask, np.minimum(g, max_rb + 8.0), g)
    # Also gently despill outer pixels that have bright green bleed
    bleed_mask = (g > 130.0) & (green_excess > 22.0) & (alpha >= 0.99)
    g_despilled = np.where(bleed_mask, np.minimum(g_despilled, max_rb + 18.0), g_despilled)

    out = np.zeros_like(arr, dtype=np.uint8)
    out[:, :, 0] = np.clip(r, 0, 255).astype(np.uint8)
    out[:, :, 1] = np.clip(g_despilled, 0, 255).astype(np.uint8)
    out[:, :, 2] = np.clip(b, 0, 255).astype(np.uint8)
    out[:, :, 3] = np.clip(alpha * 255.0, 0, 255).astype(np.uint8)

    # Clean tiny isolated 1-2px specks with alpha < 28
    out[:, :, 3] = np.where(out[:, :, 3] < 28, 0, out[:, :, 3])
    return Image.fromarray(out, "RGBA")


def trim_and_fit_cell(
    cell_rgba: Image.Image,
    cell_size: int = 256,
    pad_bottom: int = 6,
    pad_top: int = 8,
    pad_side: int = 8,
    center_y: bool = False,
) -> tuple[Image.Image, dict]:
    """Trim transparent margins and place sprite foot-anchored into a cell_size x cell_size frame."""
    alpha = np.array(cell_rgba.split()[-1])
    ys, xs = np.where(alpha > 32)
    if len(xs) == 0 or len(ys) == 0:
        blank = Image.new("RGBA", (cell_size, cell_size), (0, 0, 0, 0))
        return blank, {"trimW": 1, "trimH": 1, "anchorX": 0.5, "anchorY": 1.0}

    x0, x1 = int(xs.min()), int(xs.max()) + 1
    y0, y1 = int(ys.min()), int(ys.max()) + 1
    cropped = cell_rgba.crop((x0, y0, x1, y1))

    avail_w = cell_size - pad_side * 2
    avail_h = cell_size - pad_top - pad_bottom
    scale = min(avail_w / cropped.width, avail_h / cropped.height)
    new_w = max(1, int(round(cropped.width * scale)))
    new_h = max(1, int(round(cropped.height * scale)))
    resized = cropped.resize((new_w, new_h), Image.Resampling.LANCZOS)

    canvas = Image.new("RGBA", (cell_size, cell_size), (0, 0, 0, 0))
    paste_x = (cell_size - new_w) // 2
    if center_y:
        paste_y = (cell_size - new_h) // 2
        anchor_y = 0.5
    else:
        paste_y = cell_size - pad_bottom - new_h
        anchor_y = (cell_size - pad_bottom) / cell_size

    canvas.paste(resized, (paste_x, paste_y), resized)
    return canvas, {
        "trimX": paste_x,
        "trimY": paste_y,
        "trimW": new_w,
        "trimH": new_h,
        "anchorX": 0.5,
        "anchorY": round(anchor_y, 4),
    }


def _find_best_splits(alpha_1d: np.ndarray, count: int) -> list[int]:
    """Find `count - 1` optimal cut coordinates near even divisions where alpha density is minimal."""
    length = len(alpha_1d)
    splits = [0]
    for i in range(1, count):
        ideal = int(round(length * i / count))
        margin = int(round(length * 0.085))
        lo = max(1, ideal - margin)
        hi = min(length - 1, ideal + margin)
        window = alpha_1d[lo:hi]
        # Prefer exact zero-density pixels closest to ideal
        zeros = np.where(window == 0)[0]
        if len(zeros) > 0:
            best_offset = zeros[np.argmin(np.abs((lo + zeros) - ideal))]
            splits.append(int(lo + best_offset))
        else:
            best_offset = int(np.argmin(window))
            splits.append(int(lo + best_offset))
    splits.append(length)
    return splits


def slice_keyed_grid(rgba_img: Image.Image, cols: int, rows: int) -> list[Image.Image]:
    """Slice a chroma-keyed RGBA sheet along lowest-density alpha valleys so limbs never clip."""
    alpha = np.array(rgba_img.split()[-1])
    row_density = (alpha > 32).sum(axis=1)
    y_splits = _find_best_splits(row_density, rows)

    cells = []
    for r in range(rows):
        y0, y1 = y_splits[r], y_splits[r + 1]
        row_strip = rgba_img.crop((0, y0, rgba_img.width, y1))
        col_density = (alpha[y0:y1, :] > 32).sum(axis=0)
        x_splits = _find_best_splits(col_density, cols)
        for c in range(cols):
            x0, x1 = x_splits[c], x_splits[c + 1]
            cell = row_strip.crop((x0, 0, x1, y1 - y0))
            # Remove tiny disconnected edge specks (<1.5% of cell area touching cell border)
            cell = _clean_border_specks(cell)
            cells.append(cell)
    return cells


def _clean_border_specks(cell: Image.Image) -> Image.Image:
    """Drop tiny stray fragments touching the outer 6px border of a sliced cell."""
    arr = np.array(cell)
    mask = arr[:, :, 3] > 32
    h, w = mask.shape
    visited = np.zeros((h, w), dtype=bool)
    total_fg = int(mask.sum())
    if total_fg == 0:
        return cell

    # Fast BFS over foreground components only starting from border strips
    border_ys, border_xs = np.where(
        mask
        & (
            (np.arange(h)[:, None] < 6)
            | (np.arange(h)[:, None] >= h - 6)
            | (np.arange(w)[None, :] < 6)
            | (np.arange(w)[None, :] >= w - 6)
        )
    )
    for sy, sx in zip(border_ys, border_xs):
        if visited[sy, sx]:
            continue
        stack = [(int(sy), int(sx))]
        comp = []
        visited[sy, sx] = True
        while stack:
            cy, cx = stack.pop()
            comp.append((cy, cx))
            for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
                if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not visited[ny, nx]:
                    visited[ny, nx] = True
                    stack.append((ny, nx))
        # If component is tiny (<3% of sprite) and touches the border, erase it
        if len(comp) < max(120, int(total_fg * 0.03)):
            for cy, cx in comp:
                arr[cy, cx, 3] = 0
    return Image.fromarray(arr, "RGBA")


def slice_grid(img: Image.Image, cols: int, rows: int, inset: float = 0.012) -> list[Image.Image]:
    """Slice a non-keyed grid image (like HUD portraits) into row-major cells."""
    w, h = img.size
    cw = w / cols
    ch = h / rows
    cells = []
    for r in range(rows):
        for c in range(cols):
            x0 = int(round((c + inset) * cw))
            y0 = int(round((r + inset) * ch))
            x1 = int(round((c + 1 - inset) * cw))
            y1 = int(round((r + 1 - inset) * ch))
            cells.append(img.crop((x0, y0, x1, y1)))
    return cells


def pack_atlas(
    frames: list[tuple[str, Image.Image, dict]],
    cols: int,
    cell_size: int,
    out_png: Path,
    out_json: Path,
    animations: dict | None = None,
):
    rows = math.ceil(len(frames) / cols)
    atlas = Image.new("RGBA", (cols * cell_size, rows * cell_size), (0, 0, 0, 0))
    meta_frames = {}

    for idx, (name, frame_img, info) in enumerate(frames):
        col = idx % cols
        row = idx // cols
        x = col * cell_size
        y = row * cell_size
        atlas.paste(frame_img, (x, y), frame_img)
        meta_frames[name] = {
            "x": x,
            "y": y,
            "w": cell_size,
            "h": cell_size,
            "trimX": info["trimX"],
            "trimY": info["trimY"],
            "trimW": info["trimW"],
            "trimH": info["trimH"],
            "anchorX": info["anchorX"],
            "anchorY": info["anchorY"],
        }

    out_png.parent.mkdir(parents=True, exist_ok=True)
    atlas.save(out_png, "PNG", optimize=True)
    payload = {
        "meta": {
            "image": out_png.name,
            "size": {"w": atlas.width, "h": atlas.height},
            "cellSize": cell_size,
            "frameCount": len(frames),
        },
        "frames": meta_frames,
    }
    if animations:
        payload["animations"] = animations
    out_json.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    print(f"[ATLAS] Saved {out_png.name} ({atlas.width}x{atlas.height}, {len(frames)} frames)")


def build_ruckus_atlas():
    sheet_a = Image.open(RAW_SOURCES["ruckus_a"])
    sheet_b = Image.open(RAW_SOURCES["ruckus_b"])

    # Copy raw masters into assets/raw for archival reference
    raw_dir = ASSETS_DIR / "raw"
    raw_dir.mkdir(parents=True, exist_ok=True)
    sheet_a.save(raw_dir / "ruckus_sheet_a.png", "PNG")
    sheet_b.save(raw_dir / "ruckus_sheet_b.png", "PNG")

    names_a = [
        "idle_1", "idle_2", "walk_1",
        "walk_2", "walk_3", "walk_4",
        "jump_rise", "jump_fall", "guard",
    ]
    names_b = [
        "jab", "cross", "uppercut",
        "kick", "air_kick", "dash_tackle",
        "zero_fear", "hurt", "victory",
    ]

    frames = []
    ruckus_dir = ASSETS_DIR / "sprites" / "ruckus"
    ruckus_dir.mkdir(parents=True, exist_ok=True)

    for sheet_img, names in [(sheet_a, names_a), (sheet_b, names_b)]:
        keyed_sheet = chroma_key_green(sheet_img)
        cells = slice_keyed_grid(keyed_sheet, 3, 3)
        for name, cell in zip(names, cells):
            fitted, info = trim_and_fit_cell(cell, cell_size=256)
            fitted.save(ruckus_dir / f"{name}.png", "PNG", optimize=True)
            frames.append((name, fitted, info))

    animations = {
        "idle": {"frames": ["idle_1", "idle_2"], "fps": 5, "loop": True},
        "walk": {"frames": ["walk_1", "walk_2", "walk_3", "walk_4"], "fps": 11, "loop": True},
        "jump_rise": {"frames": ["jump_rise"], "fps": 8, "loop": False},
        "jump_fall": {"frames": ["jump_fall"], "fps": 8, "loop": False},
        "guard": {"frames": ["guard"], "fps": 8, "loop": True},
        "jab": {"frames": ["jab"], "fps": 16, "loop": False},
        "cross": {"frames": ["cross"], "fps": 14, "loop": False},
        "uppercut": {"frames": ["uppercut"], "fps": 14, "loop": False},
        "kick": {"frames": ["kick"], "fps": 14, "loop": False},
        "air_kick": {"frames": ["air_kick"], "fps": 14, "loop": False},
        "dash_tackle": {"frames": ["dash_tackle"], "fps": 14, "loop": False},
        "zero_fear": {"frames": ["zero_fear"], "fps": 10, "loop": False},
        "hurt": {"frames": ["hurt"], "fps": 10, "loop": False},
        "victory": {"frames": ["victory"], "fps": 8, "loop": True},
    }

    pack_atlas(
        frames,
        cols=6,
        cell_size=256,
        out_png=ruckus_dir / "ruckus_master.png",
        out_json=ruckus_dir / "ruckus_master.json",
        animations=animations,
    )


def build_portraits():
    img = Image.open(RAW_SOURCES["portraits"]).convert("RGBA")
    cells = slice_grid(img, 2, 2, inset=0.008)
    names = ["smirk", "snarl", "hurt", "overdrive"]
    out_dir = ASSETS_DIR / "portraits"
    out_dir.mkdir(parents=True, exist_ok=True)
    for name, cell in zip(names, cells):
        resized = cell.resize((256, 256), Image.Resampling.LANCZOS)
        resized.save(out_dir / f"{name}.png", "PNG", optimize=True)
    print(f"[PORTRAITS] Saved {len(names)} HUD portraits to {out_dir}")


def build_enemies_atlas():
    e1 = Image.open(RAW_SOURCES["enemies_1"])
    e2 = Image.open(RAW_SOURCES["enemies_2"])
    bosses = Image.open(RAW_SOURCES["bosses"])

    specs = [
        (e1, ["alley_rat_idle", "alley_rat_attack", "alley_rat_hurt", "slash_weasel_idle", "slash_weasel_attack", "slash_weasel_hurt"], False),
        (e2, ["iron_bull_idle", "iron_bull_attack", "iron_bull_hurt", "bottle_crow_idle", "bottle_crow_attack", "bottle_crow_hurt"], True),
        (bosses, ["big_lou_idle", "big_lou_attack", "big_lou_hurt", "apex_viper_idle", "apex_viper_attack", "apex_viper_hurt"], False),
    ]

    frames = []
    out_dir = ASSETS_DIR / "sprites" / "enemies"
    out_dir.mkdir(parents=True, exist_ok=True)

    for sheet, names, strict_bottle in specs:
        keyed_sheet = chroma_key_green(sheet, strict_bottle=strict_bottle)
        cells = slice_keyed_grid(keyed_sheet, 3, 2)
        for name, cell in zip(names, cells):
            fitted, info = trim_and_fit_cell(cell, cell_size=256)
            frames.append((name, fitted, info))

    pack_atlas(
        frames,
        cols=6,
        cell_size=256,
        out_png=out_dir / "enemies_master.png",
        out_json=out_dir / "enemies_master.json",
    )


def build_props_vfx_atlas():
    sheet = Image.open(RAW_SOURCES["props_vfx"])
    names = [
        ("hydrant_intact", False),
        ("hydrant_broken", False),
        ("trash_can", False),
        ("crate", False),
        ("honey_jar", False),
        ("water_geyser", False),
        ("vfx_slash", True),
        ("vfx_impact", True),
        ("vfx_shockwave", True),
    ]
    keyed_sheet = chroma_key_green(sheet)
    cells = slice_keyed_grid(keyed_sheet, 3, 3)
    frames = []
    for (name, center_y), cell in zip(names, cells):
        fitted, info = trim_and_fit_cell(cell, cell_size=256, center_y=center_y)
        frames.append((name, fitted, info))

    out_dir = ASSETS_DIR / "sprites" / "props"
    out_dir.mkdir(parents=True, exist_ok=True)
    pack_atlas(
        frames,
        cols=3,
        cell_size=256,
        out_png=out_dir / "props_vfx_master.png",
        out_json=out_dir / "props_vfx_master.json",
    )


def make_seamless_sky(src_img: Image.Image, target_w: int = 1280, target_h: int = 420) -> Image.Image:
    """Create a horizontally tileable painted sky by mirror-blending."""
    base = src_img.convert("RGB").resize((target_w // 2, target_h), Image.Resampling.LANCZOS)
    mirrored = ImageOps.mirror(base)
    full = Image.new("RGB", (target_w, target_h))
    full.paste(base, (0, 0))
    full.paste(mirrored, (target_w // 2, 0))
    return full


def bake_far_skyline(level: int, w: int = 1280, h: int = 420) -> Image.Image:
    """Bake a crisp 90s anime silhouetted far metropolitan/harbor skyline with lit windows & neon signs."""
    rng = random.Random(42 if level == 1 else 99)
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # Back silhouette ridge (lighter atmospheric haze)
    x = 0
    while x < w:
        bw = rng.randint(52, 118)
        bh = rng.randint(155, 290) if level == 1 else rng.randint(120, 230)
        y0 = h - bh
        col = (36, 26, 58, 225) if level == 1 else (18, 34, 48, 225)
        draw.rectangle([x, y0, x + bw, h], fill=col)
        # Spire / antenna
        if rng.random() < 0.45:
            ax = x + bw // 2
            draw.line([ax, y0, ax, y0 - rng.randint(24, 58)], fill=col, width=2)
            draw.ellipse([ax - 3, y0 - 44, ax + 3, y0 - 38], fill=(255, 70, 90, 240))
        x += bw - rng.randint(4, 14)

    # Front skyscraper silhouettes
    x = -10
    while x < w:
        bw = rng.randint(64, 134)
        bh = rng.randint(135, 255) if level == 1 else rng.randint(110, 210)
        y0 = h - bh
        col = (22, 17, 38, 250) if level == 1 else (12, 22, 34, 250)
        rim = (72, 46, 102, 255) if level == 1 else (36, 98, 128, 255)
        draw.rectangle([x, y0, x + bw, h], fill=col)
        draw.line([x, y0, x + bw, y0], fill=rim, width=2)
        draw.line([x, y0, x, h], fill=rim, width=1)

        # Rooftop details: water tower or crane gantry
        if level == 2 and rng.random() < 0.45:
            # Dockyard gantry crane silhouette
            cx = x + bw // 2
            draw.line([cx - 18, y0, cx - 8, y0 - 65], fill=col, width=4)
            draw.line([cx + 18, y0, cx + 8, y0 - 65], fill=col, width=4)
            draw.line([cx - 60, y0 - 52, cx + 85, y0 - 65], fill=col, width=5)
            draw.ellipse([cx + 80, y0 - 68, cx + 87, y0 - 61], fill=(255, 65, 65, 255))
        elif rng.random() < 0.35:
            # Rooftop glowing neon billboard
            bx0, bx1 = x + 10, x + bw - 10
            by0, by1 = y0 - 24, y0 - 4
            neon = rng.choice([(255, 68, 136, 235), (60, 225, 255, 235), (255, 175, 55, 235)])
            draw.rectangle([bx0, by0, bx1, by1], fill=(15, 10, 24, 240), outline=neon, width=2)
            draw.line([bx0 + 6, (by0 + by1) // 2, bx1 - 6, (by0 + by1) // 2], fill=neon, width=3)

        # Lit window grid
        win_col_a = (255, 210, 118, 215) if level == 1 else (110, 235, 255, 210)
        win_col_b = (255, 130, 180, 170) if level == 1 else (255, 110, 88, 185)
        for wy in range(y0 + 14, h - 22, 15):
            for wx in range(x + 10, x + bw - 12, 13):
                if rng.random() < 0.34:
                    wc = win_col_a if rng.random() < 0.78 else win_col_b
                    draw.rectangle([wx, wy, wx + 6, wy + 8], fill=wc)

        x += bw + rng.randint(-6, 16)

    return img


def bake_street_playfield(level: int, w: int = 1280, h: int = 340) -> Image.Image:
    """Bake a crisp textured 2.5D sidewalk + curb + cracked wet asphalt/pier playfield PNG."""
    rng = random.Random(101 if level == 1 else 202)
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # Playfield starts at y=40 (top 40px transparent for seamless curb/wall overlap)
    sidewalk_y0 = 40
    curb_y0 = 132
    curb_y1 = 152
    road_y0 = 152

    if level == 1:
        # Concrete sidewalk base
        for y in range(sidewalk_y0, curb_y0):
            t = (y - sidewalk_y0) / (curb_y0 - sidewalk_y0)
            c = int(78 - t * 14)
            draw.line([0, y, w, y], fill=(c + 4, c, c + 8, 255))
        # Sidewalk expansion joints & subtle wear
        for sx in range(0, w, 128):
            draw.line([sx, sidewalk_y0, sx - 16, curb_y0], fill=(38, 34, 46, 220), width=3)
            draw.line([sx + 2, sidewalk_y0, sx - 14, curb_y0], fill=(104, 98, 114, 120), width=1)
        draw.line([0, sidewalk_y0, w, sidewalk_y0], fill=(22, 18, 28, 255), width=4)
        draw.line([0, sidewalk_y0 + 44, w, sidewalk_y0 + 44], fill=(50, 46, 60, 150), width=2)

        # Chipped curb
        draw.rectangle([0, curb_y0, w, curb_y0 + 8], fill=(108, 102, 116, 255))
        draw.rectangle([0, curb_y0 + 8, w, curb_y1], fill=(54, 50, 64, 255))
        for sx in range(0, w, 96):
            draw.line([sx, curb_y0, sx, curb_y1], fill=(30, 26, 38, 230), width=2)
        # Storm drain grates along curb
        for gx in [220, 860]:
            draw.rectangle([gx, curb_y0 + 5, gx + 76, curb_y1 + 8], fill=(24, 24, 30, 255), outline=(74, 72, 86, 255), width=2)
            for bar in range(gx + 8, gx + 70, 9):
                draw.line([bar, curb_y0 + 7, bar, curb_y1 + 6], fill=(58, 58, 70, 255), width=3)

        # Wet night asphalt gradient
        for y in range(road_y0, h):
            t = (y - road_y0) / (h - road_y0)
            r = int(34 - t * 10)
            g = int(32 - t * 9)
            b = int(44 - t * 10)
            draw.line([0, y, w, y], fill=(r, g, b, 255))

        # Subtle neon puddle reflections on asphalt
        puddles = [(140, 210, 210, 28, (255, 70, 150, 38)), (560, 245, 250, 32, (60, 210, 255, 36)), (960, 220, 190, 24, (255, 165, 65, 34))]
        for px, py, pw, ph, pcol in puddles:
            draw.ellipse([px, py, px + pw, py + ph], fill=pcol)

        # Painted dashed amber street centerline
        for dx in range(30, w, 160):
            draw.polygon([(dx, 244), (dx + 88, 244), (dx + 82, 256), (dx - 6, 256)], fill=(214, 162, 52, 195))

        # Asphalt cracks
        for _ in range(18):
            cx = rng.randint(20, w - 40)
            cy = rng.randint(road_y0 + 12, h - 24)
            pts = [(cx, cy)]
            for _ in range(4):
                cx += rng.randint(-28, 34)
                cy += rng.randint(-10, 14)
                pts.append((cx, cy))
            draw.line(pts, fill=(14, 13, 20, 190), width=2)
    else:
        # Level 2: Chrome Docks riveted steel diamond-plate pier walkway + hazard curb + wet concrete dock
        for y in range(sidewalk_y0, curb_y0):
            t = (y - sidewalk_y0) / (curb_y0 - sidewalk_y0)
            v = int(66 - t * 14)
            draw.line([0, y, w, y], fill=(v - 6, v + 4, v + 14, 255))
        # Steel panel seams & rivets
        for sx in range(0, w, 128):
            draw.line([sx, sidewalk_y0, sx, curb_y0], fill=(24, 34, 46, 240), width=3)
            for ry in range(sidewalk_y0 + 12, curb_y0 - 8, 22):
                draw.ellipse([sx + 6, ry, sx + 10, ry + 4], fill=(104, 130, 150, 200))
                draw.ellipse([sx + 116, ry, sx + 120, ry + 4], fill=(104, 130, 150, 200))
        # Hazard yellow-black striped curb
        draw.rectangle([0, curb_y0, w, curb_y1], fill=(216, 168, 34, 255))
        for hx in range(-32, w + 32, 36):
            draw.polygon([(hx, curb_y0), (hx + 18, curb_y0), (hx + 6, curb_y1), (hx - 12, curb_y1)], fill=(22, 24, 28, 255))

        # Wet industrial concrete pier
        for y in range(road_y0, h):
            t = (y - road_y0) / (h - road_y0)
            draw.line([0, y, w, y], fill=(int(24 - t * 8), int(34 - t * 10), int(44 - t * 10), 255))
        # Cyan neon & crimson puddle sheen
        for px, py, pw, ph, pcol in [(180, 210, 240, 30, (40, 235, 255, 42)), (680, 250, 260, 32, (255, 55, 95, 36))]:
            draw.ellipse([px, py, px + pw, py + ph], fill=pcol)
        for dx in range(20, w, 160):
            draw.polygon([(dx, 246), (dx + 92, 246), (dx + 86, 256), (dx - 6, 256)], fill=(65, 215, 235, 160))

    # Add subtle asphalt/concrete surface grain (numpy)
    arr = np.array(img, dtype=np.int16)
    noise = np.random.default_rng(7 if level == 1 else 13).integers(-9, 10, size=(h, w, 1))
    mask = arr[:, :, 3:4] > 0
    arr[:, :, :3] = np.where(mask, np.clip(arr[:, :, :3] + noise, 0, 255), 0)
    return Image.fromarray(arr.astype(np.uint8), "RGBA")


def bake_foreground_occluders(level: int, w: int = 1280, h: int = 720) -> Image.Image:
    """Bake sparse silhouetted foreground parallax framing elements (lamp posts, steel beams, girders)."""
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    sil = (10, 8, 16, 235) if level == 1 else (8, 14, 20, 235)
    rim = (64, 48, 86, 170) if level == 1 else (38, 120, 148, 175)

    # Foreground dark streetlamp / dock stanchion near x=110
    px = 110
    draw.rectangle([px - 9, 90, px + 9, h], fill=sil)
    draw.line([px + 9, 90, px + 9, h], fill=rim, width=2)
    draw.rectangle([px - 18, h - 90, px + 18, h], fill=sil)
    # Lamp arm + hooded fixture
    draw.polygon([(px - 6, 95), (px + 95, 76), (px + 95, 88), (px - 6, 112)], fill=sil)
    draw.polygon([(px + 72, 86), (px + 114, 86), (px + 106, 106), (px + 80, 106)], fill=sil)
    glow = (255, 205, 110, 220) if level == 1 else (90, 240, 255, 220)
    draw.ellipse([px + 82, 100, px + 104, 110], fill=glow)

    # Foreground low chain-link / steel barrier girder near bottom-right (x=980..1240)
    draw.rectangle([1040, h - 105, 1062, h], fill=sil)
    draw.rectangle([1028, h - 112, 1270, h - 96], fill=sil)
    draw.line([1028, h - 112, 1270, h - 112], fill=rim, width=2)
    # Diagonal girder struts
    for gx in range(1062, 1260, 44):
        draw.line([gx, h - 96, gx + 38, h], fill=sil, width=5)
        draw.line([gx + 38, h - 96, gx, h], fill=sil, width=5)

    # Overhead silhouette powerline / cable arc
    pts = [(x, int(22 + 28 * math.sin(math.pi * x / w))) for x in range(0, w + 1, 32)]
    draw.line(pts, fill=(14, 10, 20, 175), width=3)

    return img


def build_environments():
    l1_dir = ASSETS_DIR / "environments" / "level1"
    l2_dir = ASSETS_DIR / "environments" / "level2"
    l1_dir.mkdir(parents=True, exist_ok=True)
    l2_dir.mkdir(parents=True, exist_ok=True)

    # Level 1: Neon Backstreet Alley
    sky1_src = Image.open(RAW_SOURCES["level1_sky"])
    sky1 = make_seamless_sky(sky1_src, 1280, 420)
    sky1.save(l1_dir / "sky.png", "PNG", optimize=True)

    far1 = bake_far_skyline(1, 1280, 420)
    far1.save(l1_dir / "far_skyline.png", "PNG", optimize=True)

    mid1_raw = Image.open(RAW_SOURCES["level1_midground"]).resize((1280, 460), Image.Resampling.LANCZOS)
    mid1 = chroma_key_green(mid1_raw)
    mid1.save(l1_dir / "midground_buildings.png", "PNG", optimize=True)

    street1 = bake_street_playfield(1, 1280, 340)
    street1.save(l1_dir / "street_playfield.png", "PNG", optimize=True)

    fg1 = bake_foreground_occluders(1, 1280, 720)
    fg1.save(l1_dir / "foreground_occluders.png", "PNG", optimize=True)

    # Level 2: Chrome Docks (Cyber-Industrial Teal & Crimson grade)
    sky2_arr = np.array(sky1, dtype=np.float32)
    # Shift twilight magenta/amber into stormy cyber-teal & slate
    sky2_out = np.zeros_like(sky2_arr)
    sky2_out[:, :, 0] = np.clip(sky2_arr[:, :, 0] * 0.42 + 12, 0, 255)
    sky2_out[:, :, 1] = np.clip(sky2_arr[:, :, 1] * 0.95 + 24, 0, 255)
    sky2_out[:, :, 2] = np.clip(sky2_arr[:, :, 2] * 1.15 + 32, 0, 255)
    sky2 = Image.fromarray(sky2_out.astype(np.uint8), "RGB")
    sky2.save(l2_dir / "sky.png", "PNG", optimize=True)

    far2 = bake_far_skyline(2, 1280, 420)
    far2.save(l2_dir / "far_skyline.png", "PNG", optimize=True)

    # Color-grade Level 2 industrial buildings (cool steel-cyan shadows + crimson neon highlights)
    mid2_arr = np.array(mid1, dtype=np.float32)
    m_a = mid2_arr[:, :, 3]
    mid2_out = np.zeros_like(mid2_arr)
    mid2_out[:, :, 0] = np.clip(mid2_arr[:, :, 0] * 0.68, 0, 255)
    mid2_out[:, :, 1] = np.clip(mid2_arr[:, :, 1] * 0.94 + 8, 0, 255)
    mid2_out[:, :, 2] = np.clip(mid2_arr[:, :, 2] * 1.18 + 14, 0, 255)
    mid2_out[:, :, 3] = m_a
    mid2 = Image.fromarray(mid2_out.astype(np.uint8), "RGBA")
    mid2.save(l2_dir / "midground_buildings.png", "PNG", optimize=True)

    street2 = bake_street_playfield(2, 1280, 340)
    street2.save(l2_dir / "street_playfield.png", "PNG", optimize=True)

    fg2 = bake_foreground_occluders(2, 1280, 720)
    fg2.save(l2_dir / "foreground_occluders.png", "PNG", optimize=True)

    print("[ENVIRONMENTS] Saved 5-layer parallax PNGs for Level 1 & Level 2")


def main():
    build_ruckus_atlas()
    build_portraits()
    build_enemies_atlas()
    build_props_vfx_atlas()
    build_environments()
    print("=== ALL RASTER ASSETS BUILT SUCCESSFULLY ===")


if __name__ == "__main__":
    main()
