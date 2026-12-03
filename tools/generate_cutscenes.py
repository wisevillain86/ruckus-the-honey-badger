"""
RUCKUS THE HONEY BADGER — 3D CGI Story Cutscene Generator (Gemini Omni 1.2 Flash v1beta)
Generates 3 character-locked 720p CGI cutscenes conditioned on reference frames from intro.mp4,
then web-optimizes them with FFmpeg (-movflags +faststart) for instant GitHub Pages streaming.
Requires GEMINI_API_KEY in the process environment.
"""
import os
import subprocess
import time
from pathlib import Path

from google import genai

PROJECT_DIR = Path(r"C:\Users\wise_villain_777\.gemini\antigravity\scratch\ruckus-the-honey-badger")
RAW_DIR = PROJECT_DIR / "assets" / "raw"
VID_DIR = PROJECT_DIR / "assets" / "video"

REFS = {
    "front": RAW_DIR / "refs" / "ref_42s.jpg",
    "back": VID_DIR / "intro_poster.jpg",
    "hood": RAW_DIR / "refs" / "ref_08s.jpg",
}

CUTSCENES = [
    {
        "name": "cutscene_stage2",
        "refs": ["front", "back"],
        "prompt": (
            "Photorealistic 3D CGI video game cutscene matching the exact compact 3D honey badger character, "
            "dark fur, white mohawk stripe, open black zip hoodie with vivid red lining and twin red sleeve straps, "
            "white tee, pocket chain, red-white-black high-top sneakers, and gritty rain-slicked neon aesthetic of the reference images. "
            "Low-angle cinematic tracking shot: Ruckus walks out of the neon backstreet alley onto a misty industrial waterfront pier at night, "
            "towering harbor gantry cranes, glowing cyan and crimson neon dock signs, and stacked shipping containers reflecting in wet puddles. "
            "He grips a gleaming silver aluminum baseball bat over his shoulder and looks toward the foggy Pier 09 warehouse with a fierce confident smirk. "
            "Cinematic rain, steam, deep urban hip-hop bass and distant harbor foghorn audio."
        ),
    },
    {
        "name": "cutscene_stage3",
        "refs": ["front", "hood"],
        "prompt": (
            "Photorealistic 3D CGI video game cutscene matching the exact compact 3D honey badger character, "
            "dark fur, white mohawk stripe, black zip hoodie with vivid red lining, white tee, pocket chain, red-white-black high-top sneakers, "
            "and gritty rain-soaked neon lighting of the reference images. "
            "Dramatic sweeping shot at the rainy neon industrial docks: Ruckus looks up furiously as a sleek black Syndicate helicopter "
            "with blinding white searchlights lifts off through the rain, ascending toward a towering crimson-and-gold neon penthouse skyscraper in the stormy skyline. "
            "Ruckus clenches his fists as glowing crimson lightning sparks surge around his knuckles, then sprints forward toward the skyscraper. "
            "Loud helicopter rotor wash, thunderclap, and intense cinematic bass swell."
        ),
    },
    {
        "name": "cutscene_ending",
        "refs": ["front", "back"],
        "prompt": (
            "Photorealistic 3D CGI video game victory finale cutscene matching the exact compact 3D honey badger character, "
            "dark fur, white mohawk stripe, open black zip hoodie with vivid red lining, white tee, pocket chain, red-white-black high-top sneakers, "
            "and gritty rain-slicked neon aesthetic of the reference images. "
            "Epic heroic circling crane shot around Ruckus standing victorious in the center of a rain-wet luxury skyscraper rooftop helipad "
            "overlooking the sprawling glowing neon city skyline at night. Ruckus hoists a radiant glowing golden honeycomb crystal relic high into the air "
            "with a triumphant grin as golden and crimson spotlights sweep across the stormy clouds and rain sparkles in the light. "
            "Triumphant cinematic urban hip-hop brass finale."
        ),
    },
]


def upload_ref(client, path: Path):
    print(f"[UPLOAD] {path.name}...", flush=True)
    f = client.files.upload(file=str(path))
    while getattr(f, "state", None) and str(f.state).endswith("PROCESSING"):
        time.sleep(2)
        f = client.files.get(name=f.name)
    print(f"[UPLOAD] Ready: {f.uri}", flush=True)
    return f.uri


def save_video_from_interaction(client, interaction, out_path: Path) -> bool:
    outputs = getattr(interaction, "outputs", None) or []
    for out in outputs:
        if getattr(out, "type", None) == "video":
            data = getattr(out, "data", None)
            if data:
                import base64
                raw_bytes = base64.b64decode(data) if isinstance(data, str) else data
                out_path.write_bytes(raw_bytes)
                return True
            uri = getattr(out, "uri", None)
            if uri:
                content = client.files.download(file=uri)
                out_path.write_bytes(content)
                return True
    # Try helper attribute if SDK exposes output_video
    ov = getattr(interaction, "output_video", None)
    if ov:
        if hasattr(ov, "save"):
            ov.save(str(out_path))
            return True
    return False


def web_optimize(raw_mp4: Path, dest_mp4: Path):
    cmd = [
        "ffmpeg", "-y", "-i", str(raw_mp4),
        "-vf", "scale=1280:720:flags=lanczos",
        "-r", "30",
        "-c:v", "libx264", "-profile:v", "high", "-level", "4.1",
        "-pix_fmt", "yuv420p", "-crf", "24", "-preset", "fast",
        "-c:a", "aac", "-b:a", "128k",
        "-movflags", "+faststart",
        str(dest_mp4),
    ]
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    mb = dest_mp4.stat().st_size / (1024 * 1024)
    print(f"[FFMPEG] Saved web-optimized {dest_mp4.name} ({mb:.2f} MB)", flush=True)


def main():
    if not os.environ.get("GEMINI_API_KEY"):
        raise SystemExit("GEMINI_API_KEY not set in environment.")

    client = genai.Client(http_options={"api_version": "v1beta"})
    uploaded = {k: upload_ref(client, p) for k, p in REFS.items()}

    jobs = []
    for spec in CUTSCENES:
        inp = [{"type": "text", "text": spec["prompt"]}]
        for rk in spec["refs"]:
            inp.append({"type": "image", "uri": uploaded[rk], "mime_type": "image/jpeg"})

        print(f"[GEN] Launching {spec['name']} (gemini-omni-1.2-flash, 16:9 720p)...", flush=True)
        inter = client.interactions.create(
            model="gemini-omni-1.2-flash",
            input=inp,
            response_modalities=["video"],
            background=True,
        )
        print(f"[GEN] Started {spec['name']} -> {inter.id} ({inter.status})", flush=True)
        jobs.append({"spec": spec, "id": inter.id, "done": False})

    # Poll all 3 background interactions concurrently
    start = time.time()
    while any(not j["done"] for j in jobs):
        time.sleep(10)
        elapsed = int(time.time() - start)
        for j in jobs:
            if j["done"]:
                continue
            inter = client.interactions.get(id=j["id"])
            status = str(getattr(inter, "status", "unknown"))
            print(f"[POLL {elapsed}s] {j['spec']['name']}: {status}", flush=True)
            if status in ("completed", "failed", "cancelled"):
                j["done"] = True
                if status == "completed":
                    raw_out = RAW_DIR / f"{j['spec']['name']}_raw.mp4"
                    final_out = VID_DIR / f"{j['spec']['name']}.mp4"
                    ok = save_video_from_interaction(client, inter, raw_out)
                    if ok and raw_out.exists() and raw_out.stat().st_size > 10000:
                        print(f"[SAVED] {raw_out.name} ({raw_out.stat().st_size // 1024} KB)", flush=True)
                        web_optimize(raw_out, final_out)
                    else:
                        print(f"[WARN] Completed but no video payload found for {j['spec']['name']}: {inter}", flush=True)
                else:
                    print(f"[ERROR] {j['spec']['name']} ended with status={status}: {getattr(inter, 'error', '')}", flush=True)
        if elapsed > 600:
            print("[TIMEOUT] Exceeded 600s waiting for video generation.", flush=True)
            break

    print("=== CUTSCENE GENERATION PIPELINE COMPLETE ===", flush=True)


if __name__ == "__main__":
    main()
