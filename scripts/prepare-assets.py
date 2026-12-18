"""Download real project screenshots and compose them as gallery prints.

Screenshots come from the public project sites and are saved locally.
Each painting is that screenshot, set into a dark mat like a photographic print.
"""

from __future__ import annotations

import io
import random
import urllib.request
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
SHOTS = ROOT / "src" / "assets" / "screenshots"
THUMBS = ROOT / "src" / "assets" / "thumbs"
ART = ROOT / "src" / "assets" / "artwork"

SOURCES = [
    ("https://www.figsettings.com/img/landing-page/app-screenshot.png", "fig-settings.webp"),
    ("https://www.figsettings.com/img/landing-page/setting-editors.png", "fig-editors.webp"),
    ("https://www.figsettings.com/img/landing-page/setting-history.webp", "fig-history.webp"),
    ("https://www.timetrove.dev/img/screenshots/tasks-overview.png", "timetrove-tasks.webp"),
    ("https://www.timetrove.dev/img/screenshots/timesheet-week.png", "timetrove-timesheet.webp"),
    ("https://www.timetrove.dev/img/screenshots/insights-year.png", "timetrove-year.webp"),
    ("https://www.gitdelta.com/img/landing/03-diff-side-by-side.png", "gitdelta-diff.webp"),
    ("https://www.gitdelta.com/img/landing/04-pr-review.png", "gitdelta-review.webp"),
    ("https://www.gitdelta.com/img/landing/05-ai-overview.png", "gitdelta-briefing.webp"),
    ("https://www.ghactionsinsights.com/img/comment.png", "actions-comment.webp"),
    ("https://www.ghactionsinsights.com/img/web-workflow-all-tests.png", "actions-results.webp"),
    ("https://www.ghactionsinsights.com/img/web-repo-summary.png", "actions-dashboard.webp"),
    ("https://www.listpilotapp.com/img/screenshot-list-light.png", "listpilot-list.webp"),
    ("https://www.listpilotapp.com/img/lists-overview.png", "listpilot-lists.webp"),
    ("https://www.listpilotapp.com/img/screenshot-catalog-search.png", "listpilot-search.webp"),
    ("https://www.notey-notes.com/img/notes.png", "notey-editor.webp"),
    ("https://www.notey-notes.com/img/slash-command.png", "notey-slash.webp"),
    ("https://www.notey-notes.com/img/notey-assistant.png", "notey-assistant.webp"),
]

# fig history is png on the site; the tuple above has a mistaken extension in the URL.
SOURCES[2] = (
    "https://www.figsettings.com/img/landing-page/setting-history.png",
    "fig-history.webp",
)

def fetch_screenshots() -> None:
    SHOTS.mkdir(parents=True, exist_ok=True)
    THUMBS.mkdir(parents=True, exist_ok=True)
    for url, name in SOURCES:
        req = urllib.request.Request(url, headers={"User-Agent": "mzbrau-site-asset-fetch"})
        with urllib.request.urlopen(req, timeout=40) as response:
            data = response.read()
        image = Image.open(io.BytesIO(data)).convert("RGB")
        full = image.copy()
        full.thumbnail((1600, 1200), Image.Resampling.LANCZOS)
        full.save(SHOTS / name, "WEBP", quality=76, method=6)
        thumb = image.copy()
        thumb.thumbnail((720, 540), Image.Resampling.LANCZOS)
        thumb.save(THUMBS / name, "WEBP", quality=60, method=6)
        print(
            f"{name:28} src {image.size} full {full.size} { (SHOTS/name).stat().st_size//1024}KB"
            f" thumb {(THUMBS/name).stat().st_size//1024}KB"
        )


PRINTS = [
    ("fig.webp", "fig-settings.webp"),
    ("timetrove.webp", "timetrove-tasks.webp"),
    ("gitdelta.webp", "gitdelta-diff.webp"),
    ("actions-insights.webp", "actions-results.webp"),
    ("listpilot.webp", "listpilot-list.webp"),
    ("notey.webp", "notey-editor.webp"),
    ("study.webp", "notey-slash.webp"),
]


def compose_print(filename: str, shot_name: str, study: bool = False) -> None:
    width, height = 1600, 1060
    plate = Image.new("RGB", (width, height), (18, 17, 16))
    vignette = Image.new("L", (width, height), 0)
    vdraw = ImageDraw.Draw(vignette)
    vdraw.ellipse([-80, -120, width + 80, height + 160], fill=255)
    vignette = vignette.filter(ImageFilter.GaussianBlur(90))
    shade = Image.new("RGB", (width, height), (8, 7, 6))
    plate = Image.composite(plate, shade, vignette)

    shot = Image.open(SHOTS / shot_name).convert("RGB")
    if study:
        crop = shot.crop((0, 0, max(1, shot.width // 3), max(1, shot.height // 3)))
        crop.thumbnail((420, 280), Image.Resampling.LANCZOS)
        plate.paste(crop, (width - crop.width - 120, height - crop.height - 110))
    else:
        frame_w, frame_h = 1280, 780
        scale = max(frame_w / shot.width, frame_h / shot.height)
        shot = shot.resize(
            (max(frame_w, round(shot.width * scale)), max(frame_h, round(shot.height * scale))),
            Image.Resampling.LANCZOS,
        )
        left = (shot.width - frame_w) // 2
        portrait = shot.height > shot.width * 1.15
        top = 0 if portrait else max(0, (shot.height - frame_h) // 2)
        shot = shot.crop((left, top, left + frame_w, top + frame_h))
        x = (width - shot.width) // 2
        y = (height - shot.height) // 2 - 8
        shadow = Image.new("RGBA", (shot.width + 48, shot.height + 48), (0, 0, 0, 0))
        sdraw = ImageDraw.Draw(shadow)
        sdraw.rectangle([18, 22, shot.width + 30, shot.height + 36], fill=(0, 0, 0, 110))
        shadow = shadow.filter(ImageFilter.GaussianBlur(16))
        base = plate.convert("RGBA")
        base.alpha_composite(shadow, (x - 16, y - 8))
        plate = base.convert("RGB")
        plate.paste(shot, (x, y))
        framed = ImageDraw.Draw(plate)
        framed.rectangle([x - 10, y - 10, x + shot.width + 9, y + shot.height + 9], outline=(176, 146, 98), width=2)

    rng = random.Random(filename)
    grain = Image.frombytes("L", (160, 106), bytes(rng.randrange(0, 40) for _ in range(160 * 106)))
    grain = grain.resize((width, height), Image.Resampling.BILINEAR)
    grain_rgb = Image.merge("RGB", (grain, grain, grain))
    plate = Image.blend(plate, grain_rgb, 0.045)
    ART.mkdir(parents=True, exist_ok=True)
    target = ART / filename
    plate.save(target, "WEBP", quality=72, method=6)
    print(f"art {filename:24} {target.stat().st_size // 1024}KB")



def main() -> None:
    if not (SHOTS / PRINTS[0][1]).exists():
        fetch_screenshots()
    for name, shot in PRINTS:
        compose_print(name, shot, study=name.startswith("study"))


if __name__ == "__main__":
    main()
