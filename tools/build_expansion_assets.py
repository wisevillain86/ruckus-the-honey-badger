import json
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageOps

PROJECT_DIR = Path(r"C:\Users\wise_villain_777\.gemini\antigravity\scratch\ruckus-the-honey-badger")
ASSETS_DIR = PROJECT_DIR / "assets"


def bake_level2_dockyard_midground(w: int = 1280, h: int = 460) -> Image.Image:
    """Bake dedicated Stage 2 Chrome Docks midground: steel warehouses, shipping containers, cranes, neon dock signs."""
    rng = np.random.default_rng(2026)
    img = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # Background steel gantry crane silhouettes behind warehouses
    for cx in [190, 740, 1140]:
        draw.rectangle([cx - 12, 42, cx + 12, h], fill=(18, 28, 40, 255))
        draw.rectangle([cx - 95, 58, cx + 135, 76], fill=(22, 34, 48, 255))
        draw.line([cx - 95, 66, cx, 18], fill=(32, 48, 66, 255), width=4)
        draw.line([cx + 135, 66, cx, 18], fill=(32, 48, 66, 255), width=4)
        # Hanging cargo cable & red beacon
        draw.line([cx + 92, 76, cx + 92, 180], fill=(14, 20, 28, 255), width=3)
        draw.ellipse([cx - 5, 12, cx + 5, 22], fill=(255, 52, 72, 255))

    # Corrugated Industrial Warehouses (left & right blocks)
    warehouses = [
        (0, 130, 390, h, (26, 38, 52, 255), (42, 62, 82, 255), "PIER 09 CARGO", (54, 236, 255, 255)),
        (430, 165, 860, h, (30, 32, 44, 255), (52, 56, 74, 255), "CHROME DOCKS", (255, 58, 96, 255)),
        (900, 120, 1280, h, (24, 40, 50, 255), (40, 66, 80, 255), "APEX FREIGHT", (255, 198, 54, 255)),
    ]
    for x0, y0, x1, y1, body, trim, sign_text, neon in warehouses:
        draw.rectangle([x0, y0, x1, y1], fill=body, outline=(10, 14, 20, 255), width=3)
        # Corrugated vertical ribs
        for rx in range(x0 + 12, x1 - 8, 16):
            draw.line([rx, y0 + 8, rx, y1], fill=trim, width=2)
            draw.line([rx + 3, y0 + 8, rx + 3, y1], fill=(14, 20, 28, 200), width=1)
        # Roof overhang + hazard trim
        draw.rectangle([x0 - 4, y0 - 10, x1 + 4, y0 + 8], fill=(16, 22, 32, 255), outline=(64, 92, 114, 255), width=2)

        # Clerestory glowing industrial windows
        for wx in range(x0 + 26, x1 - 54, 62):
            draw.rectangle([wx, y0 + 28, wx + 44, y0 + 62], fill=(18, 26, 36, 255), outline=(72, 100, 122, 255), width=2)
            if rng.random() < 0.72:
                wcol = (120, 240, 255, 225) if rng.random() < 0.6 else (255, 188, 92, 225)
                draw.rectangle([wx + 4, y0 + 32, wx + 40, y0 + 58], fill=wcol)
                draw.line([wx + 22, y0 + 32, wx + 22, y0 + 58], fill=(18, 26, 36, 255), width=2)

        # Neon industrial signboard
        sx0, sx1 = x0 + 32, x1 - 32
        sy0, sy1 = y0 + 86, y0 + 122
        draw.rectangle([sx0, sy0, sx1, sy1], fill=(10, 12, 20, 245), outline=neon, width=3)
        # Stylized neon bars inside sign
        draw.line([sx0 + 14, sy0 + 18, sx1 - 14, sy0 + 18], fill=neon, width=4)
        draw.line([sx0 + 28, sy0 + 27, sx1 - 28, sy0 + 27], fill=(255, 255, 255, 200), width=2)

        # Heavy rolling bay shutter door
        bx0, bx1 = x0 + 48, x1 - 48
        by0 = y0 + 150
        draw.rectangle([bx0, by0, bx1, y1], fill=(20, 24, 32, 255), outline=(66, 78, 94, 255), width=3)
        for slat in range(by0 + 14, y1, 14):
            draw.line([bx0 + 3, slat, bx1 - 3, slat], fill=(38, 46, 58, 255), width=2)

    # Stacked colorful ribbed shipping containers in front of alleys
    containers = [
        (320, 285, 515, h, (132, 34, 44, 255), (176, 54, 66, 255)),
        (345, 210, 500, 285, (28, 86, 118, 255), (48, 128, 166, 255)),
        (815, 290, 995, h, (164, 108, 26, 255), (214, 152, 48, 255)),
    ]
    for x0, y0, x1, y1, base_c, hi_c in containers:
        draw.rectangle([x0, y0, x1, y1], fill=base_c, outline=(12, 12, 18, 255), width=3)
        for rx in range(x0 + 12, x1 - 8, 14):
            draw.line([rx, y0 + 6, rx, y1 - 4], fill=hi_c, width=3)
            draw.line([rx + 4, y0 + 6, rx + 4, y1 - 4], fill=(16, 14, 22, 170), width=2)
        draw.rectangle([x0 + 6, y0 + 6, x1 - 6, y0 + 14], fill=hi_c)

    # Subtle steel grain
    arr = np.array(img, dtype=np.int16)
    noise = rng.integers(-6, 7, size=(h, w, 1))
    mask = arr[:, :, 3:4] > 0
    arr[:, :, :3] = np.where(mask, np.clip(arr[:, :, :3] + noise, 0, 255), 0)
    return Image.fromarray(arr.astype(np.uint8), "RGBA")


def build_level3_rooftop_environment():
    """Build all 5 parallax layers for Stage 3: NEON PENTHOUSE ROOFTOP."""
    l3_dir = ASSETS_DIR / "environments" / "level3"
    l3_dir.mkdir(parents=True, exist_ok=True)
    rng = np.random.default_rng(3030)

    # 1. Sky: Blazing crimson-violet penthouse storm sky derived from level1 sky
    sky1 = Image.open(ASSETS_DIR / "environments" / "level1" / "sky.png").convert("RGB")
    s_arr = np.array(sky1, dtype=np.float32)
    s3 = np.zeros_like(s_arr)
    s3[:, :, 0] = np.clip(s_arr[:, :, 0] * 1.38 + 26, 0, 255)
    s3[:, :, 1] = np.clip(s_arr[:, :, 1] * 0.62 + 6, 0, 255)
    s3[:, :, 2] = np.clip(s_arr[:, :, 2] * 0.88 + 18, 0, 255)
    Image.fromarray(s3.astype(np.uint8), "RGB").save(l3_dir / "sky.png", "PNG", optimize=True)

    # 2. Far Skyline: Towering high-altitude megacity skyscrapers below rooftop level
    w, h = 1280, 420
    far = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    fd = ImageDraw.Draw(far)
    x = 0
    while x < w:
        bw = int(rng.integers(68, 140))
        bh = int(rng.integers(140, 310))
        y0 = h - bh
        fd.rectangle([x, y0, x + bw, h], fill=(24, 10, 28, 250))
        fd.line([x, y0, x + bw, y0], fill=(255, 76, 118, 220), width=2)
        # Spire
        if rng.random() < 0.55:
            ax = x + bw // 2
            fd.line([ax, y0, ax, y0 - 52], fill=(42, 16, 46, 255), width=3)
            fd.ellipse([ax - 4, y0 - 56, ax + 4, y0 - 48], fill=(255, 60, 88, 255))
        for wy in range(y0 + 16, h - 18, 14):
            for wx in range(x + 10, x + bw - 12, 14):
                if rng.random() < 0.42:
                    wc = (255, 214, 118, 230) if rng.random() < 0.65 else (255, 74, 134, 210)
                    fd.rectangle([wx, wy, wx + 7, wy + 7], fill=wc)
        x += bw + int(rng.integers(-8, 12))
    far.save(l3_dir / "far_skyline.png", "PNG", optimize=True)

    # 3. Midground: Luxury neon penthouse glass towers, helipad floodlights & rooftop HVAC units
    mid = Image.new("RGBA", (w, 460), (0, 0, 0, 0))
    md = ImageDraw.Draw(mid)
    # Glass penthouse tower sections
    for tx0, tx1, ty0, neon in [(20, 380, 90, (255, 56, 108, 255)), (440, 820, 140, (255, 206, 68, 255)), (880, 1250, 80, (74, 236, 255, 255))]:
        md.rectangle([tx0, ty0, tx1, 460], fill=(20, 14, 30, 255), outline=(72, 46, 94, 255), width=3)
        # Curtain-wall glass reflection grid
        for gy in range(ty0 + 24, 420, 38):
            md.line([tx0 + 6, gy, tx1 - 6, gy], fill=(48, 30, 68, 255), width=2)
            for gx in range(tx0 + 16, tx1 - 24, 42):
                glow = (86, 48, 114, 200) if rng.random() < 0.5 else (255, 194, 96, 180)
                md.rectangle([gx, gy + 4, gx + 30, gy + 30], fill=glow)
        # Neon crown light strip
        md.rectangle([tx0, ty0, tx1, ty0 + 10], fill=neon)
        # Rooftop parapet glass rail
        md.rectangle([tx0 - 16, 392, tx1 + 16, 460], fill=(32, 22, 44, 255), outline=neon, width=2)
    mid.save(l3_dir / "midground_buildings.png", "PNG", optimize=True)

    # 4. Street Playfield: Luxury Rooftop Helipad & Marble/Concrete Deck with Gold-Crimson Trim
    st = Image.new("RGBA", (w, 340), (0, 0, 0, 0))
    sd = ImageDraw.Draw(st)
    # Upper terrace balustrade + marble tiles
    for y in range(40, 136):
        t = (y - 40) / 96
        v = int(68 - t * 18)
        sd.line([0, y, w, y], fill=(v + 12, v, v + 18, 255))
    for sx in range(0, w, 96):
        sd.line([sx, 40, sx - 14, 136], fill=(32, 20, 42, 220), width=2)
    # Crimson-gold neon terrace edge strip
    sd.rectangle([0, 136, w, 148], fill=(255, 52, 92, 255))
    sd.rectangle([0, 148, w, 156], fill=(255, 212, 82, 255))
    # Dark slate rooftop helipad deck
    for y in range(156, 340):
        t = (y - 156) / 184
        sd.line([0, y, w, y], fill=(int(30 - t * 10), int(22 - t * 8), int(38 - t * 10), 255))
    # Helipad H-ring markings
    sd.ellipse([480, 182, 800, 310], outline=(255, 206, 72, 185), width=6)
    sd.rectangle([590, 208, 608, 284], fill=(255, 206, 72, 175))
    sd.rectangle([672, 208, 690, 284], fill=(255, 206, 72, 175))
    sd.rectangle([608, 238, 672, 254], fill=(255, 206, 72, 175))
    st.save(l3_dir / "street_playfield.png", "PNG", optimize=True)

    # 5. Foreground Occluders: Silhouetted rooftop spotlight towers & steel railing
    fg = Image.new("RGBA", (w, 720), (0, 0, 0, 0))
    fgd = ImageDraw.Draw(fg)
    sil = (12, 6, 18, 235)
    fgd.rectangle([90, 60, 114, 720], fill=sil)
    fgd.polygon([(70, 80), (144, 62), (144, 96), (70, 110)], fill=sil)
    fgd.ellipse([130, 68, 152, 92], fill=(255, 212, 120, 225))
    fgd.rectangle([1010, 606, 1265, 622], fill=sil)
    for gx in range(1025, 1260, 48):
        fgd.rectangle([gx, 622, gx + 12, 720], fill=sil)
    fg.save(l3_dir / "foreground_occluders.png", "PNG", optimize=True)
    print("[LEVEL 3] Saved 5-layer Neon Penthouse Rooftop PNGs")


def add_weapon_sprites_to_props_atlas():
    """Extend props_vfx_master.png & .json with cel-shaded lead_pipe and steel_bat weapon pickups."""
    props_dir = ASSETS_DIR / "sprites" / "props"
    atlas_png = props_dir / "props_vfx_master.png"
    atlas_json = props_dir / "props_vfx_master.json"

    old_img = Image.open(atlas_png).convert("RGBA")
    meta = json.loads(atlas_json.read_text(encoding="utf-8"))
    cell = 256

    # Expand atlas from 768x768 (3x3) to 768x1024 (3x4) so row 4 holds weapon pickups cleanly
    new_img = Image.new("RGBA", (768, 1024), (0, 0, 0, 0))
    new_img.paste(old_img, (0, 0))

    # Draw crisp cel-shaded LEAD PIPE in (col=0, row=3)
    pipe = Image.new("RGBA", (cell, cell), (0, 0, 0, 0))
    pd = ImageDraw.Draw(pipe)
    # Thick black ink outline + steel cylinder + specular shine + elbow joint
    pd.line([(42, 198), (192, 64)], fill=(14, 14, 20, 255), width=34)
    pd.line([(192, 64), (218, 94)], fill=(14, 14, 20, 255), width=34)
    pd.line([(42, 198), (192, 64)], fill=(122, 134, 148, 255), width=24)
    pd.line([(192, 64), (218, 94)], fill=(122, 134, 148, 255), width=24)
    pd.line([(48, 190), (186, 66)], fill=(214, 226, 238, 255), width=8)
    # Grip tape wrap near handle
    for t in [0.12, 0.20, 0.28]:
        gx = int(42 + (192 - 42) * t)
        gy = int(198 + (64 - 198) * t)
        pd.ellipse([gx - 13, gy - 13, gx + 13, gy + 13], fill=(180, 34, 52, 255), outline=(14, 14, 20, 255), width=3)
    new_img.paste(pipe, (0, 768), pipe)

    # Draw crisp cel-shaded STEEL BAT in (col=1, row=3)
    bat = Image.new("RGBA", (cell, cell), (0, 0, 0, 0))
    bd = ImageDraw.Draw(bat)
    # Tapered aluminum bat polygon (handle bottom-left to thick barrel top-right)
    poly_out = [(42, 212), (56, 224), (216, 78), (188, 46)]
    bd.polygon(poly_out, fill=(210, 222, 236, 255), outline=(14, 14, 20, 255), width=6)
    # Gold/red grip wrap
    bd.polygon([(42, 212), (56, 224), (104, 178), (90, 164)], fill=(224, 44, 68, 255), outline=(14, 14, 20, 255), width=4)
    # Specular highlight streak
    bd.line([(98, 162), (194, 72)], fill=(255, 255, 255, 230), width=7)
    # Knob
    bd.ellipse([32, 204, 58, 230], fill=(255, 204, 68, 255), outline=(14, 14, 20, 255), width=4)
    new_img.paste(bat, (256, 768), bat)

    new_img.save(atlas_png, "PNG", optimize=True)
    meta["meta"]["size"] = {"w": 768, "h": 1024}
    meta["meta"]["frameCount"] = 11
    meta["frames"]["lead_pipe"] = {"x": 0, "y": 768, "w": 256, "h": 256, "trimX": 30, "trimY": 44, "trimW": 200, "trimH": 170, "anchorX": 0.5, "anchorY": 0.85}
    meta["frames"]["steel_bat"] = {"x": 256, "y": 768, "w": 256, "h": 256, "trimX": 30, "trimY": 44, "trimW": 196, "trimH": 190, "anchorX": 0.5, "anchorY": 0.85}
    atlas_json.write_text(json.dumps(meta, indent=2), encoding="utf-8")
    print("[WEAPONS] Added lead_pipe & steel_bat to props_vfx_master.png/.json")


def rebuild_metadata_js():
    meta = {
        "ruckus": json.loads((ASSETS_DIR / "sprites/ruckus/ruckus_master.json").read_text(encoding="utf-8")),
        "enemies": json.loads((ASSETS_DIR / "sprites/enemies/enemies_master.json").read_text(encoding="utf-8")),
        "props_vfx": json.loads((ASSETS_DIR / "sprites/props/props_vfx_master.json").read_text(encoding="utf-8")),
    }
    (ASSETS_DIR / "atlas_metadata.js").write_text(
        "window.RUCKUS_ATLAS_META = " + json.dumps(meta) + ";\n", encoding="utf-8"
    )
    print("[META] Rebuilt assets/atlas_metadata.js")


def main():
    l2_mid = bake_level2_dockyard_midground()
    l2_mid.save(ASSETS_DIR / "environments/level2/midground_buildings.png", "PNG", optimize=True)
    print("[LEVEL 2] Saved dedicated Chrome Docks warehouse/container midground_buildings.png")
    build_level3_rooftop_environment()
    add_weapon_sprites_to_props_atlas()
    rebuild_metadata_js()


if __name__ == "__main__":
    main()
