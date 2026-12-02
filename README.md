# RUCKUS THE HONEY BADGER — 2D Raster Sprite & Parallax Arcade Edition

A commercial-grade 2.5D arcade beat-'em-up built with a JSON-driven PNG Sprite Atlas pipeline, 5-layer parallax raster environments, additive streetlamp/neon lighting, dynamic ground shadows, hit-stop freeze frames, Zero Fear RGB chromatic aberration, and high-resolution illustrated HUD portraits.

## Quick Start (Windows)

Double-click **`PLAY_RUCKUS.bat`** to start the local CORS-free server (auto-selects Python, Node.js, or built-in Windows PowerShell) and open the game at `http://127.0.0.1:8765`.

## Controls

| Action | Keys |
| :--- | :--- |
| Move (2.5D X/Y Lane) | `WASD` or `Arrow Keys` |
| 3-Hit Punch Combo (`Jab -> Cross -> Uppercut`) | `J` or `Z` |
| Heavy Roundhouse / Air Kick | `K` or `X` |
| Dash Shoulder Tackle | `L` or `C` |
| Jump | `Space` |
| Guard Block | `H` or `Ctrl` |
| **ZERO FEAR Overdrive** (at >= 50% Rage) | `Q` or `Shift` |

## Architecture

- **`src/render/atlas_loader.js`**: `SpriteSheetLoader`, `SpriteSheet`, and `Animator` supporting trimmed frames, foot-anchor pivots (`anchorX: 0.5, anchorY: 1.0`), horizontal flipping, offscreen flash-white / overdrive tint shaders, and resilient fallback baking.
- **`src/render/environment_renderer.js`**: 5-layer depth-sorted parallax (`sky`, `far_skyline`, `midground_buildings`, `street_playfield`, `foreground_occluders`) with atmospheric DoF haze, dynamic ground shadows, and warm additive streetlamp/neon light pools.
- **`src/render/vfx.js`**: 50ms heavy hit-stop freeze frames, directional spring camera impulse, RGB chromatic aberration flash on Zero Fear activation, and raster anime slash/impact/shockwave overlays.
- **`src/render/ui.js`**: Dynamic illustrated Ruckus HUD portraits (`smirk`, `snarl`, `hurt`, `overdrive`), beveled metallic HP/Rage/Boss gauges, combo counter, and stage transitions.
- **`src/entities/`**: `player.js` (18-state Ruckus), `enemies.js` (Alley Rat, Slash Weasel, Iron Bull, Bottle Crow, Big Lou "Iron Jaw", Apex Viper "Chrome Fang"), and `props.js` (smashable fire hydrants with animated water geysers, trash cans, crates, and honey jar pickups).
- **`tools/build_assets.py`**: Automated chroma-key, despill, valley-split slicer, atlas packer, and parallax environment raster builder.
