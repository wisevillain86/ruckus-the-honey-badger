"""
RUCKUS THE HONEY BADGER — Dedicated Weapon-Wielding Sprite Atlas Builder (320x320 unclipped cells)
Steel Bat: cocked cleanly over Ruckus's shoulder on idle/walk + wide golden home-run swing on attack.
Lead Pipe: held forward-up in street-brawler iron guard on idle/walk + cyan heavy horizontal/upper crack.
"""
import json
from pathlib import Path

from PIL import Image, ImageDraw

PROJECT_DIR = Path(r"C:\Users\wise_villain_777\.gemini\antigravity\scratch\ruckus-the-honey-badger")
ASSETS_DIR = PROJECT_DIR / "assets"
RUCKUS_DIR = ASSETS_DIR / "sprites" / "ruckus"
CELL = 320


def draw_cel_bat(angle_deg=30, swing_arc=False):
    canvas = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
    d = ImageDraw.Draw(canvas)
    cx, cy = 160, 175

    bat_pts = [
        (cx - 5, cy + 10),
        (cx + 5, cy + 10),
        (cx + 11, cy - 82),
        (cx + 7, cy - 96),
        (cx - 7, cy - 96),
        (cx - 11, cy - 82),
    ]
    d.polygon(bat_pts, fill=(16, 14, 20, 255))
    inner_pts = [
        (cx - 3, cy + 8),
        (cx + 3, cy + 8),
        (cx + 8, cy - 80),
        (cx + 5, cy - 92),
        (cx - 5, cy - 92),
        (cx - 8, cy - 80),
    ]
    d.polygon(inner_pts, fill=(208, 220, 234, 255))
    shadow_pts = [(cx + 1, cy + 8), (cx + 3, cy + 8), (cx + 8, cy - 80), (cx + 5, cy - 92), (cx + 1, cy - 92)]
    d.polygon(shadow_pts, fill=(126, 140, 160, 255))
    d.line([(cx - 4, cy - 24), (cx - 5, cy - 88)], fill=(255, 255, 255, 245), width=3)
    d.polygon([(cx - 5, cy + 9), (cx + 5, cy + 9), (cx + 6, cy - 22), (cx - 6, cy - 22)], fill=(218, 36, 62, 255), outline=(16, 12, 18, 255))
    d.ellipse([cx - 7, cy + 6, cx + 7, cy + 18], fill=(255, 206, 64, 255), outline=(16, 12, 18, 255), width=2)
    d.rectangle([cx - 9, cy - 68, cx + 9, cy - 60], fill=(232, 42, 68, 255))

    if swing_arc:
        d.arc([cx - 102, cy - 106, cx + 102, cy + 98], start=195, end=272, fill=(255, 214, 68, 185), width=16)
        d.arc([cx - 94, cy - 98, cx + 94, cy + 90], start=212, end=272, fill=(255, 62, 92, 140), width=10)

    return canvas.rotate(angle_deg, resample=Image.Resampling.BICUBIC, center=(cx, cy))


def draw_cel_pipe(angle_deg=-24, swing_arc=False):
    canvas = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))
    d = ImageDraw.Draw(canvas)
    cx, cy = 160, 175

    d.rectangle([cx - 9, cy - 84, cx + 9, cy + 12], fill=(16, 16, 22, 255))
    d.rectangle([cx - 9, cy - 90, cx + 26, cy - 70], fill=(16, 16, 22, 255))
    d.rectangle([cx - 6, cy - 81, cx + 6, cy + 9], fill=(132, 146, 162, 255))
    d.rectangle([cx - 6, cy - 87, cx + 23, cy - 73], fill=(132, 146, 162, 255))
    d.rectangle([cx + 1, cy - 81, cx + 6, cy + 9], fill=(74, 86, 102, 255))
    d.line([(cx - 3, cy - 78), (cx - 3, cy - 16)], fill=(224, 240, 252, 240), width=3)
    d.rectangle([cx - 9, cy - 70, cx + 9, cy - 63], fill=(92, 102, 116, 255), outline=(16, 16, 22, 255), width=2)
    d.rectangle([cx + 18, cy - 89, cx + 26, cy - 71], fill=(92, 102, 116, 255), outline=(16, 16, 22, 255), width=2)
    d.rectangle([cx - 7, cy - 20, cx + 7, cy + 10], fill=(196, 36, 56, 255), outline=(16, 16, 22, 255), width=2)

    if swing_arc:
        d.arc([cx - 96, cy - 100, cx + 96, cy + 92], start=200, end=272, fill=(76, 236, 255, 190), width=15)
        d.arc([cx - 88, cy - 92, cx + 88, cy + 84], start=216, end=272, fill=(255, 255, 255, 145), width=9)

    return canvas.rotate(angle_deg, resample=Image.Resampling.BICUBIC, center=(cx, cy))


def draw_fist_overwrap(canvas: Image.Image, fx: int, fy: int):
    d = ImageDraw.Draw(canvas)
    d.rounded_rectangle([fx - 10, fy - 8, fx + 10, fy + 8], radius=4, fill=(76, 52, 42, 255), outline=(16, 12, 14, 255), width=2)
    d.line([(fx - 5, fy - 3), (fx + 5, fy - 3)], fill=(118, 86, 70, 255), width=2)


def composite_weapon_pose(base_frame_name: str, weapon_img: Image.Image, hand_x_256: int, hand_y_256: int, behind_body: bool = False) -> Image.Image:
    base = Image.open(RUCKUS_DIR / f"{base_frame_name}.png").convert("RGBA")
    out = Image.new("RGBA", (CELL, CELL), (0, 0, 0, 0))

    # Place 256x256 Ruckus centered horizontally (x=32) and bottom-aligned (y=64) inside 320x320 cell
    ox, oy = 32, 64
    hx = ox + hand_x_256
    hy = oy + hand_y_256

    paste_x = hx - 160
    paste_y = hy - 175

    if behind_body:
        out.alpha_composite(weapon_img, (paste_x, paste_y))
        out.alpha_composite(base, (ox, oy))
    else:
        out.alpha_composite(base, (ox, oy))
        out.alpha_composite(weapon_img, (paste_x, paste_y))
        draw_fist_overwrap(out, hx, hy)

    return out


def build_ruckus_weapons_atlas():
    # Full 4-frame animated walk cycles + idle + swing + uppercut for both Steel Bat & Lead Pipe
    # Front-fist coordinates per Ruckus master frame:
    # idle_1:(192,86), walk_1:(198,96), walk_2:(192,114), walk_3:(196,94), walk_4:(196,112), cross:(210,74), uppercut:(200,48)
    frames_spec = [
        # Row 1: STEEL BAT idle + 4-frame animated walk + swing + uppercut
        ("bat_idle",   composite_weapon_pose("idle_1",   draw_cel_bat(angle_deg=-18, swing_arc=False), 192, 86, behind_body=False)),
        ("bat_walk_1", composite_weapon_pose("walk_1",   draw_cel_bat(angle_deg=-22, swing_arc=False), 198, 96, behind_body=False)),
        ("bat_walk_2", composite_weapon_pose("walk_2",   draw_cel_bat(angle_deg=-28, swing_arc=False), 192, 114, behind_body=False)),
        ("bat_walk_3", composite_weapon_pose("walk_3",   draw_cel_bat(angle_deg=-18, swing_arc=False), 196, 94, behind_body=False)),
        ("bat_walk_4", composite_weapon_pose("walk_4",   draw_cel_bat(angle_deg=-26, swing_arc=False), 196, 112, behind_body=False)),
        ("bat_swing",  composite_weapon_pose("cross",    draw_cel_bat(angle_deg=-58, swing_arc=True),  210, 74, behind_body=False)),
        ("bat_upper",  composite_weapon_pose("uppercut", draw_cel_bat(angle_deg=-24, swing_arc=True),  200, 48, behind_body=False)),
        # Row 2: LEAD PIPE idle + 4-frame animated walk + swing + uppercut
        ("pipe_idle",   composite_weapon_pose("idle_1",   draw_cel_pipe(angle_deg=-32, swing_arc=False), 192, 86, behind_body=False)),
        ("pipe_walk_1", composite_weapon_pose("walk_1",   draw_cel_pipe(angle_deg=-36, swing_arc=False), 198, 96, behind_body=False)),
        ("pipe_walk_2", composite_weapon_pose("walk_2",   draw_cel_pipe(angle_deg=-42, swing_arc=False), 192, 114, behind_body=False)),
        ("pipe_walk_3", composite_weapon_pose("walk_3",   draw_cel_pipe(angle_deg=-32, swing_arc=False), 196, 94, behind_body=False)),
        ("pipe_walk_4", composite_weapon_pose("walk_4",   draw_cel_pipe(angle_deg=-40, swing_arc=False), 196, 112, behind_body=False)),
        ("pipe_swing",  composite_weapon_pose("cross",    draw_cel_pipe(angle_deg=-60, swing_arc=True),  210, 74, behind_body=False)),
        ("pipe_upper",  composite_weapon_pose("uppercut", draw_cel_pipe(angle_deg=-22, swing_arc=True),  202, 46, behind_body=False)),
    ]

    cols, rows = 7, 2
    atlas = Image.new("RGBA", (cols * CELL, rows * CELL), (0, 0, 0, 0))
    meta_frames = {}

    for idx, (name, img) in enumerate(frames_spec):
        x = (idx % cols) * CELL
        y = (idx // cols) * CELL
        atlas.paste(img, (x, y), img)
        # Feet are at y = 64 + 250 = 314 out of 320 -> anchorY = 314/320 = 0.98125
        meta_frames[name] = {
            "x": x, "y": y, "w": CELL, "h": CELL,
            "trimX": 12, "trimY": 12, "trimW": CELL - 24, "trimH": CELL - 24,
            "anchorX": 0.5, "anchorY": 0.98125,
        }

    out_png = RUCKUS_DIR / "ruckus_weapons_master.png"
    out_json = RUCKUS_DIR / "ruckus_weapons_master.json"
    atlas.save(out_png, "PNG", optimize=True)
    payload = {
        "meta": {"image": out_png.name, "size": {"w": atlas.width, "h": atlas.height}, "cellSize": CELL, "frameCount": len(frames_spec)},
        "frames": meta_frames,
    }
    out_json.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    print(f"[WEAPON SPRITES] Saved {out_png.name} ({atlas.width}x{atlas.height}, 320x320 unclipped cells)")

    meta = {
        "ruckus": json.loads((RUCKUS_DIR / "ruckus_master.json").read_text(encoding="utf-8")),
        "ruckus_weapons": payload,
        "enemies": json.loads((ASSETS_DIR / "sprites/enemies/enemies_master.json").read_text(encoding="utf-8")),
        "props_vfx": json.loads((ASSETS_DIR / "sprites/props/props_vfx_master.json").read_text(encoding="utf-8")),
    }
    (ASSETS_DIR / "atlas_metadata.js").write_text(
        "window.RUCKUS_ATLAS_META = " + json.dumps(meta) + ";\n", encoding="utf-8"
    )
    print("[META] Updated assets/atlas_metadata.js")


if __name__ == "__main__":
    build_ruckus_weapons_atlas()
