"""Download real project screenshots and draw the exhibition artwork.

Screenshots come from the public project sites and are saved locally.
Artwork is a single geometric series, drawn at 2x and downscaled.
"""

from __future__ import annotations

import io
import math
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

INK = (37, 37, 37, 230)
SOFT = (116, 112, 104, 210)
HAIR = (186, 181, 172, 255)
BRONZE = (166, 140, 101, 255)
BRONZE_SOFT = (166, 140, 101, 70)
SLATE = (62, 76, 89, 220)
DUST = (122, 78, 64, 200)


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


def paper(tint: tuple[int, int, int], seed: int) -> Image.Image:
    width, height = 3600, 2400
    base = Image.new("RGBA", (width, height), tint + (255,))
    rng = random.Random(seed)
    grain = Image.frombytes(
        "L",
        (480, 320),
        bytes(rng.randrange(96, 168) for _ in range(480 * 320)),
    )
    grain = grain.resize((width, height), Image.Resampling.BILINEAR)
    grain_rgba = Image.merge("RGBA", (grain, grain, grain, Image.new("L", grain.size, 28)))
    return Image.alpha_composite(base, grain_rgba)


def finish(base: Image.Image, layer: Image.Image, filename: str) -> None:
    ART.mkdir(parents=True, exist_ok=True)
    merged = Image.alpha_composite(base, layer).convert("RGB")
    merged = merged.resize((1800, 1200), Image.Resampling.LANCZOS)
    target = ART / filename
    merged.save(target, "WEBP", quality=80, method=6)
    print(f"art {filename:24} {target.stat().st_size // 1024}KB")


def new_layer() -> tuple[Image.Image, ImageDraw.ImageDraw]:
    layer = Image.new("RGBA", (3600, 2400), (0, 0, 0, 0))
    return layer, ImageDraw.Draw(layer)


def s(n: float) -> float:
    return n * 2


def corners(draw: ImageDraw.ImageDraw) -> None:
    margin, size = s(78), s(16)
    width, height = 3600, 2400
    for x, y in (
        (margin, margin),
        (width - margin, margin),
        (margin, height - margin),
        (width - margin, height - margin),
    ):
        draw.line([(x - size, y), (x + size, y)], fill=HAIR, width=2)
        draw.line([(x, y - size), (x, y + size)], fill=HAIR, width=2)
    draw.rectangle([s(58), s(58), width - s(58), height - s(58)], outline=HAIR, width=2)


def polyline(draw: ImageDraw.ImageDraw, pts: list[tuple[float, float]], fill, width: int = 3) -> None:
    scaled = [(s(x), s(y)) for x, y in pts]
    draw.line(scaled, fill=fill, width=width, joint="curve")


def rect(draw: ImageDraw.ImageDraw, box, outline=INK, width: int = 3, fill=None) -> None:
    x, y, w, h = box
    draw.rectangle([s(x), s(y), s(x + w), s(y + h)], outline=outline, fill=fill, width=width)


def draw_fig(draw: ImageDraw.ImageDraw) -> None:
    center = (900, 600)
    nodes = [
        (300, 250, 170, 96),
        (1240, 210, 210, 78),
        (250, 860, 180, 120),
        (1320, 900, 190, 130),
        (620, 180, 120, 72),
        (1080, 980, 150, 86),
        (470, 1040, 100, 70),
        (1500, 520, 86, 170),
        (180, 520, 70, 150),
    ]
    for x, y, w, h in nodes:
        polyline(draw, [center, (x + w / 2, y + h / 2)], SOFT, 2)
    rect(draw, (790, 450, 220, 300), outline=INK, width=5, fill=BRONZE_SOFT)
    for x, y, w, h in nodes:
        rect(draw, (x, y, w, h), outline=INK, width=3)
        draw.ellipse([s(x + w / 2 - 5), s(y + h / 2 - 5), s(x + w / 2 + 5), s(y + h / 2 + 5)], fill=BRONZE)
    # A quiet structural grid behind the central block.
    for i in range(6):
        y = 470 + i * 48
        polyline(draw, [(810, y), (990, y)], HAIR, 2)


def arc(draw: ImageDraw.ImageDraw, cx: float, cy: float, radius: float, start: float, end: float, fill, width: int) -> None:
    box = [s(cx - radius), s(cy - radius), s(cx + radius), s(cy + radius)]
    draw.arc(box, start=start, end=end, fill=fill, width=width)


def draw_time(draw: ImageDraw.ImageDraw) -> None:
    for index, radius in enumerate((70, 150, 250, 370, 510)):
        arc(draw, 690, 600, radius, 200 + index * 12, 430 + index * 8, INK if index % 2 == 0 else SOFT, 4 if index == 2 else 3)
    for index, radius in enumerate((48, 110, 190, 280)):
        arc(draw, 1210, 470, radius, 20 + index * 18, 210 + index * 10, SLATE, 3)
    draw.ellipse([s(1210 - 8), s(470 - 8), s(1210 + 8), s(470 + 8)], fill=BRONZE)
    polyline(draw, [(160, 980), (1640, 980)], INK, 3)
    for i, x in enumerate(range(180, 1640, 46)):
        height = 28 if i % 5 == 0 else 14
        polyline(draw, [(x, 980), (x, 980 - height)], SOFT, 2)
    draw.rectangle([s(860), s(968), s(900), s(992)], fill=BRONZE)


def bezier(p0, p1, p2, p3, steps: int = 28) -> list[tuple[float, float]]:
    points = []
    for i in range(steps + 1):
        t = i / steps
        u = 1 - t
        x = u**3 * p0[0] + 3 * u**2 * t * p1[0] + 3 * u * t**2 * p2[0] + t**3 * p3[0]
        y = u**3 * p0[1] + 3 * u**2 * t * p1[1] + 3 * u * t**2 * p2[1] + t**3 * p3[1]
        points.append((x, y))
    return points


def draw_delta(draw: ImageDraw.ImageDraw) -> None:
    bands = [(250, 150, BRONZE_SOFT), (430, 120, (62, 76, 89, 36)), (860, 180, (122, 78, 64, 28))]
    for y, h, fill in bands:
        draw.rectangle([s(140), s(y), s(1660), s(y + h)], fill=fill)
    paths = [
        bezier((150, 620), (520, 620), (700, 340), (1100, 340))
        + bezier((1100, 340), (1320, 340), (1400, 260), (1660, 250))[1:],
        bezier((150, 620), (520, 620), (760, 700), (1120, 760))
        + bezier((1120, 760), (1360, 800), (1480, 920), (1660, 980))[1:],
        bezier((150, 620), (480, 600), (640, 900), (980, 900)),
        bezier((980, 900), (1240, 900), (1400, 760), (1660, 700)),
    ]
    colors = [INK, DUST, SLATE, BRONZE]
    for pts, color in zip(paths, colors):
        polyline(draw, pts, color, 4)
    for x, y in ((150, 620), (1100, 340), (1120, 760), (980, 900)):
        draw.ellipse([s(x - 7), s(y - 7), s(x + 7), s(y + 7)], fill=BRONZE)


def draw_actions(draw: ImageDraw.ImageDraw) -> None:
    cols, rows = 16, 9
    origin_x, origin_y, step = 220, 240, 86
    points = []
    for row in range(rows):
        for col in range(cols):
            if (col + row) % 7 == 0:
                continue
            x = origin_x + col * step
            y = origin_y + row * step
            points.append((x, y, col, row))
            radius = 7 if (col * 3 + row) % 5 == 0 else 3.5
            fill = BRONZE if (col + row * 2) % 9 == 0 else INK
            draw.ellipse([s(x - radius), s(y - radius), s(x + radius), s(y + radius)], fill=fill)
    for x, y, col, row in points:
        if (col + row) % 4 != 0:
            continue
        nx, ny = x + step, y + step * 0.35
        if nx < origin_x + cols * step and ny < origin_y + rows * step:
            polyline(draw, [(x, y), (nx, ny)], HAIR, 2)
    baseline = 1040
    polyline(draw, [(1180, baseline), (1620, baseline)], SOFT, 2)
    for index, height in enumerate((70, 140, 96, 190, 120)):
        x = 1220 + index * 78
        rect(draw, (x, baseline - height, 36, height), outline=SLATE, width=3)


def draw_list(draw: ImageDraw.ImageDraw) -> None:
    cols, rows = 7, 8
    left, top, cw, ch, gx, gy = 250, 180, 150, 78, 28, 22
    missing = {(1, 2), (2, 2), (2, 3), (3, 3), (3, 4), (4, 4), (4, 5), (5, 5), (5, 6)}
    for row in range(rows):
        for col in range(cols):
            if (col, row) in missing:
                continue
            x = left + col * (cw + gx)
            y = top + row * (ch + gy)
            draw.rounded_rectangle(
                [s(x), s(y), s(x + cw), s(y + ch)],
                radius=s(8),
                outline=INK,
                width=3,
            )
    path = [(left + cw / 2, top + ch / 2)]
    for col, row in sorted(missing):
        x = left + col * (cw + gx) + cw / 2
        y = top + row * (ch + gy) + ch / 2
        path.append((x, y))
    path.append((left + 6 * (cw + gx) + cw / 2, top + 7 * (ch + gy) + ch / 2))
    polyline(draw, path, BRONZE, 5)


def polygon(draw: ImageDraw.ImageDraw, cx, cy, w, h, angle, outline, width=3) -> None:
    corners_xy = []
    ca, sa = math.cos(angle), math.sin(angle)
    for sx, sy in ((-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)):
        corners_xy.append((s(cx + sx * ca - sy * sa), s(cy + sx * sa + sy * ca)))
    draw.line(corners_xy + [corners_xy[0]], fill=outline, width=width, joint="curve")


def draw_notey(draw: ImageDraw.ImageDraw) -> None:
    sheets = [
        (620, 560, 420, 280, -0.18, SOFT),
        (860, 640, 460, 300, 0.08, INK),
        (1080, 520, 380, 240, 0.22, SLATE),
        (740, 780, 300, 180, -0.05, HAIR),
    ]
    for sheet in sheets:
        polygon(draw, *sheet)
    nodes = [(480, 340), (700, 460), (930, 390), (1180, 520), (1040, 760), (760, 860), (1320, 780), (560, 700)]
    links = [(0, 1), (1, 2), (2, 3), (2, 4), (1, 5), (4, 5), (3, 6), (5, 7), (4, 6)]
    for a, b in links:
        polyline(draw, [nodes[a], nodes[b]], BRONZE, 3)
    for x, y in nodes:
        draw.ellipse([s(x - 6), s(y - 6), s(x + 6), s(y + 6)], fill=INK)


def draw_study(draw: ImageDraw.ImageDraw) -> None:
    polyline(draw, [(180, 860), (180, 1040), (460, 1040)], SOFT, 3)
    polyline(draw, [(180, 860), (390, 860)], HAIR, 2)
    polyline(draw, [(210, 900), (210, 1080)], HAIR, 2)
    rect(draw, (220, 900, 180, 110), outline=SOFT, width=3)
    polyline(draw, [(220, 900), (400, 1010)], HAIR, 2)


def main() -> None:
    fetch_screenshots()
    plates = {
        "fig.webp": (draw_fig, (243, 240, 232)),
        "timetrove.webp": (draw_time, (244, 239, 230)),
        "gitdelta.webp": (draw_delta, (241, 239, 234)),
        "actions-insights.webp": (draw_actions, (240, 241, 236)),
        "listpilot.webp": (draw_list, (243, 240, 233)),
        "notey.webp": (draw_notey, (245, 241, 234)),
        "study.webp": (draw_study, (236, 234, 228)),
    }
    for index, (name, (painter, tint)) in enumerate(plates.items()):
        base = paper(tint, 100 + index)
        layer, draw = new_layer()
        corners(draw)
        painter(draw)
        finish(base, layer, name)


if __name__ == "__main__":
    main()
