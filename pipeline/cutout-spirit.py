"""
Chroma-key magenta (#FF00FF) floodfill + edge-defringe cutout tool
for WordSpirit VPet-style transparent PNG sprites.
"""

import collections
import sys
from pathlib import Path
from PIL import Image, ImageFilter


def is_magenta_bg(r: int, g: int, b: int, strict: bool = True) -> bool:
    # Pure magenta has high R, low G, high B.
    # Use color-difference checks so dark ink outlines & warm skin/blush are untouched.
    if strict:
        return r > 175 and b > 175 and g < 115 and (r - g) > 80 and (b - g) > 80
    return r > 130 and b > 130 and g < 135 and (r - g) > 45 and (b - g) > 45


def chroma_cutout(src_path: Path, dst_path: Path, max_size: int = 1024) -> None:
    img = Image.open(src_path).convert("RGBA")
    w, h = img.size
    px = img.load()

    # 1. Flood-fill from all 4 borders to find connected magenta background
    bg = [[False] * w for _ in range(h)]
    q: collections.deque[tuple[int, int]] = collections.deque()

    def try_seed(x: int, y: int) -> None:
        if bg[y][x]:
            return
        r, g, b, _ = px[x, y]
        if is_magenta_bg(r, g, b, strict=True):
            bg[y][x] = True
            q.append((x, y))

    for x in range(w):
        try_seed(x, 0)
        try_seed(x, h - 1)
    for y in range(h):
        try_seed(0, y)
        try_seed(w - 1, y)

    while q:
        cx, cy = q.popleft()
        for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
            if 0 <= nx < w and 0 <= ny < h and not bg[ny][nx]:
                r, g, b, _ = px[nx, ny]
                if is_magenta_bg(r, g, b, strict=False):
                    bg[ny][nx] = True
                    q.append((nx, ny))

    # Also catch isolated enclosed magenta holes (e.g. between arm and body)
    # Only if very strongly pure magenta so we never touch warm blush cheeks!
    for y in range(h):
        for x in range(w):
            if not bg[y][x]:
                r, g, b, _ = px[x, y]
                if r > 215 and b > 215 and g < 75:
                    bg[y][x] = True

    # 2. Clear background pixels
    for y in range(h):
        for x in range(w):
            if bg[y][x]:
                px[x, y] = (0, 0, 0, 0)

    # 3. Edge defringe & soft anti-aliased alpha for pixels adjacent to removed background
    for _pass in range(2):
        to_adjust: list[tuple[int, int, tuple[int, int, int, int]]] = []
        for y in range(1, h - 1):
            for x in range(1, w - 1):
                r, g, b, a = px[x, y]
                if a == 0:
                    continue
                # Check if touching transparent pixel
                touches_bg = (
                    px[x - 1, y][3] == 0
                    or px[x + 1, y][3] == 0
                    or px[x, y - 1][3] == 0
                    or px[x, y + 1][3] == 0
                )
                if not touches_bg:
                    continue
                # Measure magenta spill: excess of min(r, b) over g
                spill = min(r, b) - g
                if spill > 20:
                    if spill > 85:
                        to_adjust.append((x, y, (0, 0, 0, 0)))
                    else:
                        # Despill magenta fringe cleanly & fade edge alpha proportionally
                        new_r = min(r, g + 15)
                        new_b = min(b, g + 15)
                        new_a = max(0, int(a * (1.0 - (spill - 20) / 80.0)))
                        to_adjust.append((x, y, (new_r, g, new_b, new_a)))
        for x, y, val in to_adjust:
            px[x, y] = val

    # 4. Crop tightly around non-transparent silhouette with small balanced padding
    bbox = img.getbbox()
    if bbox:
        pad = 12
        x0 = max(0, bbox[0] - pad)
        y0 = max(0, bbox[1] - pad)
        x1 = min(w, bbox[2] + pad)
        y1 = min(h, bbox[3] + pad)
        # Keep square framing aligned to bottom-center so all sprite states share feet ground line!
        cw = x1 - x0
        ch = y1 - y0
        side = max(cw, ch)
        canvas = Image.new("RGBA", (side, side), (0, 0, 0, 0))
        paste_x = (side - cw) // 2
        paste_y = side - ch  # Grounded at bottom!
        canvas.paste(img.crop((x0, y0, x1, y1)), (paste_x, paste_y))
        img = canvas

    # 5. Subtle crisp lineart sharpening on RGB channels only (keeps alpha edge untouched)
    r_ch, g_ch, b_ch, a_ch = img.split()
    rgb = Image.merge("RGB", (r_ch, g_ch, b_ch)).filter(
        ImageFilter.UnsharpMask(radius=1.0, percent=120, threshold=2)
    )
    sr, sg, sb = rgb.split()
    img = Image.merge("RGBA", (sr, sg, sb, a_ch))

    # 6. Keep full native HD resolution (only downscale if larger than max_size)
    if img.width > max_size or img.height > max_size:
        img = img.resize((max_size, max_size), Image.Resampling.LANCZOS)

    dst_path.parent.mkdir(parents=True, exist_ok=True)
    img.save(dst_path, "PNG", optimize=True)
    print(f"[cutout] {src_path.name} -> {dst_path} ({img.width}x{img.height}, {dst_path.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        print("Usage: python pipeline/cutout-spirit.py <src_jpg> <dst_png>")
        sys.exit(1)
    chroma_cutout(Path(sys.argv[1]), Path(sys.argv[2]))
