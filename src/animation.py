"""Resolution-independent kinetic text-portrait animation renderer.

Supports intentionally art-directed fullscreen compositions:
- `desktop`: 1920x1080 (16:9) landscape composition with subtle left editorial space
- `mobile`:  1080x1920 (9:16) portrait composition centered on both faces
"""

import argparse
from dataclasses import dataclass
from pathlib import Path
import sys
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

if __package__ in (None, ""):
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from messages import LOVE_MESSAGES
else:
    from .messages import LOVE_MESSAGES


PROJECT_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_INPUT = PROJECT_ROOT / "input" / "her.jpg"
OUTPUT_DIR = PROJECT_ROOT / "output"

FPS = 30
DURATION = 15
SEED = 42

# Deep midnight navy base that melts into the hero surround (#05070e)
BG_COLOR = np.array([1.8, 4.2, 11.5], dtype=np.float32)


@dataclass(frozen=True)
class CompositionProfile:
    name: str
    width: int
    height: int
    fps: int
    duration: int
    crop_center_x: float
    crop_center_y: float
    # Normalized atmospheric subject spotlight
    spot_cx: float
    spot_cy: float
    spot_rx: float
    spot_ry: float
    spot_strength: float
    top_fade_end: float
    left_fade_end: float
    left_fade_floor: float
    # Camera push-in anchor (normalized)
    zoom_anchor_x: float
    zoom_anchor_y: float
    zoom_peak: float
    zoom_settle: float
    # Typography grid
    font_size: int
    line_height: int
    word_gap: int
    base_scroll_speed: float
    # Visual polish
    bloom_tight_sigma: float
    bloom_wide_sigma: float
    bloom_tight_weight: float
    bloom_wide_weight: float
    scanline_strength: float
    vignette_strength: float
    grain_std: float
    output_filename: str


PROFILES: dict[str, CompositionProfile] = {
    "desktop": CompositionProfile(
        name="desktop",
        width=1920,
        height=1080,
        fps=FPS,
        duration=DURATION,
        crop_center_x=0.50,
        crop_center_y=0.60,
        spot_cx=0.56,
        spot_cy=0.56,
        spot_rx=0.44,
        spot_ry=0.60,
        spot_strength=0.48,
        top_fade_end=0.22,
        left_fade_end=0.26,
        left_fade_floor=0.46,
        zoom_anchor_x=0.56,
        zoom_anchor_y=0.56,
        zoom_peak=0.11,
        zoom_settle=0.06,
        font_size=10,
        line_height=13,
        word_gap=7,
        base_scroll_speed=22.0,
        bloom_tight_sigma=2.2,
        bloom_wide_sigma=3.6,
        bloom_tight_weight=0.40,
        bloom_wide_weight=0.18,
        scanline_strength=0.06,
        vignette_strength=0.34,
        grain_std=0.8,  # Kept subtle so scroll-scrub H.264 stays crisp and compact
        output_filename="love_hero_desktop_raw.mp4",
    ),
    "mobile": CompositionProfile(
        name="mobile",
        width=1080,
        height=1920,
        fps=FPS,
        duration=DURATION,
        crop_center_x=0.565,
        crop_center_y=0.50,
        spot_cx=0.50,
        spot_cy=0.58,
        spot_rx=0.58,
        spot_ry=0.50,
        spot_strength=0.44,
        top_fade_end=0.32,
        left_fade_end=0.0,
        left_fade_floor=1.0,
        zoom_anchor_x=0.50,
        zoom_anchor_y=0.56,
        zoom_peak=0.12,
        zoom_settle=0.07,
        font_size=9,
        line_height=12,
        word_gap=6,
        base_scroll_speed=18.0,
        bloom_tight_sigma=2.0,
        bloom_wide_sigma=3.2,
        bloom_tight_weight=0.40,
        bloom_wide_weight=0.18,
        scanline_strength=0.07,
        vignette_strength=0.32,
        grain_std=0.8,
        output_filename="love_hero_mobile_raw.mp4",
    ),
}


def smoothstep(a: float, b: float, value):
    t = np.clip((value - a) / (b - a), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def load_font(paths, size: int):
    for path in paths:
        try:
            return ImageFont.truetype(path, size)
        except OSError:
            continue
    return None


def load_fonts(size: int) -> dict:
    latin = load_font([
        "/System/Library/Fonts/Menlo.ttc",
        "/System/Library/Fonts/Monaco.ttf",
        "/Library/Fonts/NotoSans-Regular.ttf",
    ], size)

    malayalam = load_font([
        "/Library/Fonts/NotoSansMalayalam-Regular.ttf",
        "/System/Library/Fonts/Supplemental/Malayalam MN.ttc",
        "/System/Library/Fonts/Malayalam MN.ttc",
    ], size)

    devanagari = load_font([
        "/Library/Fonts/NotoSansDevanagari-Regular.ttf",
        "/System/Library/Fonts/Supplemental/Devanagari Sangam MN.ttc",
        "/System/Library/Fonts/Devanagari Sangam MN.ttc",
    ], size)

    if latin is None:
        latin = ImageFont.load_default()

    return {
        "latin": latin,
        "malayalam": malayalam,
        "devanagari": devanagari,
    }


def get_active_messages(fonts: dict) -> list:
    active = [
        (msg, fonts[lang])
        for msg, lang in LOVE_MESSAGES
        if fonts.get(lang) is not None
    ]
    if not active:
        raise RuntimeError("No usable fonts found for text rendering.")
    return active


def load_portrait(path: Path, profile: CompositionProfile) -> np.ndarray:
    """Load, proportionally crop, contrast-enhance, and spotlight the portrait."""
    path = Path(path)
    if not path.is_file():
        raise FileNotFoundError(f"Input portrait not found: {path}")

    width, height = profile.width, profile.height
    image = Image.open(path).convert("RGB")
    src_w, src_h = image.size

    scale = max(width / src_w, height / src_h)
    resized_w = max(width, int(round(src_w * scale)))
    resized_h = max(height, int(round(src_h * scale)))

    image = image.resize((resized_w, resized_h), Image.Resampling.LANCZOS)

    left = int(np.clip(resized_w * profile.crop_center_x - width / 2.0, 0, resized_w - width))
    top = int(np.clip(resized_h * profile.crop_center_y - height / 2.0, 0, resized_h - height))
    image = image.crop((left, top, left + width, top + height))

    gray = cv2.cvtColor(np.asarray(image), cv2.COLOR_RGB2GRAY)

    # Strong local facial contrast preserving natural texture
    clahe = cv2.createCLAHE(clipLimit=2.7, tileGridSize=(10, 10))
    gray = clahe.apply(gray).astype(np.float32) / 255.0

    # Deep velvet shadows and luminous facial midtones/highlights
    gray = np.clip((gray - 0.09) / 0.76, 0.0, 1.0) ** 0.78

    yy, xx = np.mgrid[0:height, 0:width].astype(np.float32)
    nx = (xx - width * profile.spot_cx) / (width * profile.spot_rx)
    ny = (yy - height * profile.spot_cy) / (height * profile.spot_ry)
    radial = np.sqrt(nx * nx + ny * ny)
    spotlight = np.clip(1.06 - profile.spot_strength * (radial ** 1.6), 0.28, 1.0)

    # Gentle top falloff to soften bright empty wall space
    top_fade = np.clip((yy / height - 0.02) / max(0.05, profile.top_fade_end), 0.34, 1.0)
    top_fade = top_fade * top_fade * (3.0 - 2.0 * top_fade)

    # On desktop, soften the left side subtly so editable hero copy reads effortlessly
    if profile.left_fade_end > 0.0:
        left_fade = np.clip((xx / width) / profile.left_fade_end, profile.left_fade_floor, 1.0)
        left_fade = profile.left_fade_floor + (1.0 - profile.left_fade_floor) * smoothstep(
            0.0, profile.left_fade_end, xx / width
        )
    else:
        left_fade = 1.0

    gray *= spotlight * (0.48 + 0.52 * top_fade) * left_fade
    return np.clip(gray, 0.0, 1.0)


def camera_transform(
    gray: np.ndarray,
    zoom: float,
    shift_x: float,
    shift_y: float,
    profile: CompositionProfile,
) -> np.ndarray:
    """Apply smooth sub-pixel camera push-in and subtle drift without border gaps."""
    h, w = gray.shape
    zoom = max(1.0, float(zoom))
    max_sx = (w * (zoom - 1.0)) * 0.45
    max_sy = (h * (zoom - 1.0)) * 0.45
    shift_x = float(np.clip(shift_x, -max_sx, max_sx))
    shift_y = float(np.clip(shift_y, -max_sy, max_sy))

    cx = w * profile.zoom_anchor_x
    cy = h * profile.zoom_anchor_y
    matrix = cv2.getRotationMatrix2D((cx, cy), 0.0, zoom)
    matrix[0, 2] += shift_x
    matrix[1, 2] += shift_y

    return cv2.warpAffine(
        gray,
        matrix,
        (w, h),
        flags=cv2.INTER_LINEAR,
        borderMode=cv2.BORDER_REPLICATE,
    )


def build_text_row_tile(
    messages: list,
    row: int,
    line_height: int,
    word_gap: int,
    min_width: int,
) -> np.ndarray:
    """Pre-render a seamless horizontal text strip ending on a clean cycle boundary."""
    scratch = Image.new("L", (1, 1), 0)
    measure_draw = ImageDraw.Draw(scratch)

    items = []
    total_w = 0
    start_mod = (row * 3) % len(messages)
    idx = start_mod
    while total_w < min_width or (idx % len(messages)) != start_mod:
        msg, font = messages[idx % len(messages)]
        w = max(1, int(round(measure_draw.textlength(msg, font=font))))
        items.append((msg, font, w))
        total_w += w + word_gap
        idx += 1

    tile = Image.new("L", (total_w, line_height), 0)
    draw = ImageDraw.Draw(tile)
    x = 0
    for msg, font, w in items:
        draw.text((x, 1), msg, font=font, fill=255)
        x += w + word_gap

    return np.asarray(tile, dtype=np.float32) / 255.0


def build_static_layers(profile: CompositionProfile):
    """Precompute vignette, scanline, diagonal shimmer grid, and row coordinates."""
    width, height = profile.width, profile.height
    yy, xx = np.mgrid[0:height, 0:width].astype(np.float32)

    nx = (xx - width * 0.5) / (width * 0.5)
    ny = (yy - height * 0.5) / (height * 0.5)
    dist_sq = nx * nx + ny * ny
    vignette = np.clip(1.0 - profile.vignette_strength * dist_sq, 0.52, 1.0)[..., None]

    scanline_row = np.ones((height, 1), dtype=np.float32)
    scanline_row[::3, 0] = 1.0 - profile.scanline_strength
    scanlines = scanline_row[..., None]

    sweep_coord = 0.65 * (xx / width) + 0.35 * (yy / height)
    row_ny = np.arange(0, height, profile.line_height, dtype=np.float32) / height
    return vignette, scanlines, sweep_coord, row_ny


def precompute_row_tiles(messages: list, num_rows: int, profile: CompositionProfile) -> list:
    min_width = profile.width + 360
    return [
        build_text_row_tile(messages, row, profile.line_height, profile.word_gap, min_width)
        for row in range(num_rows)
    ]


def compose_text_mask(
    tiles: list,
    row_speeds: np.ndarray,
    t: float,
    row_offsets: np.ndarray,
    profile: CompositionProfile,
) -> np.ndarray:
    width, height = profile.width, profile.height
    lh = profile.line_height
    mask = np.zeros((height, width), dtype=np.float32)
    x_base = np.arange(width)

    for row, tile in enumerate(tiles):
        y = row * lh
        h_eff = min(lh, height - y)
        tile_w = tile.shape[1]

        shift = (row_offsets[row] + t * row_speeds[row]) % tile_w
        int_shift = int(shift)
        frac = shift - int_shift

        idx0 = (x_base + int_shift) % tile_w
        idx1 = (idx0 + 1) % tile_w
        mask[y:y + h_eff, :] = (1.0 - frac) * tile[:h_eff, idx0] + frac * tile[:h_eff, idx1]

    return mask


def render_frame(
    portrait_gray: np.ndarray,
    tiles: list,
    row_speeds: np.ndarray,
    row_offsets: np.ndarray,
    vignette: np.ndarray,
    scanlines: np.ndarray,
    sweep_coord: np.ndarray,
    row_ny: np.ndarray,
    frame_idx: int,
    rng: np.random.Generator,
    profile: CompositionProfile,
) -> np.ndarray:
    t = frame_idx / profile.fps
    width, height = profile.width, profile.height
    lh = profile.line_height

    # --- 15-second scroll-driven narrative arc ---
    # 0.0–4.6s: Pure text streams rush in from BOTH left & right edges (NO photo yet!)
    # 4.0–7.6s: Streams weave together, glow at the seam, and sculpt into the portrait
    # 7.6–12.8s: Gentle cinematic push-in & diagonal moonlight sweep across both faces
    # 12.8–15.0s: Soft atmospheric settle into deep midnight navy
    converge_raw = smoothstep(0.0, 4.6, t)
    num_rows = len(tiles)
    row_idx = np.arange(num_rows, dtype=np.float32)
    row_stagger = 0.14 * np.sin(row_idx * 1.73) + 0.09 * np.cos(row_idx * 0.41)
    # Extra horizontal travel during convergence so words visibly fly inward from both ends
    rush_distance = (1.0 - (1.0 - smoothstep(0.0, 5.2, t)) ** 2.2) * (width * 0.55)

    # Portrait stays 0% visible until t = 4.0s, then crystallizes smoothly out of the words
    portrait_mix = smoothstep(4.0, 7.6, t)
    zoom = (
        1.00
        + profile.zoom_peak * smoothstep(4.2, 10.6, t)
        - profile.zoom_settle * smoothstep(10.8, 14.6, t)
    )
    drift_x = (width * 0.008) * np.sin(t * 0.42) * smoothstep(4.6, 7.6, t)
    drift_y = (height * 0.005) * np.sin(t * 0.31 + 0.8) * smoothstep(4.6, 7.6, t)

    warped_gray = camera_transform(portrait_gray, zoom, drift_x, drift_y, profile)

    sweep_active = smoothstep(6.2, 8.2, t) * (1.0 - smoothstep(11.8, 14.2, t))
    sweep_pos = (t - 6.2) / 6.8
    sweep = 1.0 + 0.18 * sweep_active * np.exp(-((sweep_coord - sweep_pos) / 0.18) ** 2)

    mask = np.zeros((height, width), dtype=np.float32)
    entry_alpha = np.zeros((height, width), dtype=np.float32)
    x_norm = np.linspace(0.0, 1.0, width, dtype=np.float32)
    x_base = np.arange(width)

    for row, tile in enumerate(tiles):
        y = row * lh
        h_eff = min(lh, height - y)
        tile_w = tile.shape[1]
        from_left = (row % 2 == 0)

        # Even rows rush inward from LEFT edge; odd rows rush inward from RIGHT edge
        direction = -1.0 if from_left else 1.0
        extra_shift = direction * rush_distance * (0.85 + 0.30 * ((row * 5) % 9) / 8.0)
        shift = (row_offsets[row] + t * row_speeds[row] + extra_shift) % tile_w
        int_shift = int(shift)
        frac = shift - int_shift

        idx0 = (x_base + int_shift) % tile_w
        idx1 = (idx0 + 1) % tile_w
        mask[y:y + h_eff, :] = (1.0 - frac) * tile[:h_eff, idx0] + frac * tile[:h_eff, idx1]

        # Arrival front advances past 0.5 so left & right curtains overlap & weave together
        front = float(np.clip(converge_raw * 1.18 + row_stagger[row] * (1.0 - converge_raw * 0.55), 0.02, 1.25))
        if from_left:
            edge = np.clip((front - x_norm) / 0.09, 0.0, 1.0)
            tip_glow = np.exp(-((x_norm - (front - 0.015)) / 0.045) ** 2) * (1.0 - portrait_mix)
        else:
            edge = np.clip((x_norm - (1.0 - front)) / 0.09, 0.0, 1.0)
            tip_glow = np.exp(-((x_norm - (1.0 - front + 0.015)) / 0.045) ** 2) * (1.0 - portrait_mix)

        entry_alpha[y:y + h_eff, :] = (edge * (0.82 + 0.90 * tip_glow))[None, :]

    # Soft luminous glow right as the left & right streams collide across the center
    meet_pulse = np.exp(-((t - 4.15) / 0.65) ** 2) * 0.34
    center_band = np.exp(-((x_norm - 0.5) / 0.24) ** 2)[None, :]

    # Pure uniform glowing text ribbons BEFORE t=4.0s (ZERO portrait silhouette visible!)
    stream_lum = np.clip(entry_alpha * (0.86 + meet_pulse * center_band), 0.0, 1.0)
    early_airy = 1.0 - smoothstep(2.2, 4.6, t)
    if early_airy > 0.001:
        row_ribbon_mask = 0.62 + 0.38 * np.sin(row_idx * 0.92 + 0.4)
        for row in range(num_rows):
            y = row * lh
            y2 = min(height, y + lh)
            stream_lum[y:y2, :] *= (1.0 - early_airy) + early_airy * float(row_ribbon_mask[row])

    # Sculpted portrait luminance
    portrait_map = cv2.GaussianBlur(warped_gray, (0, 0), sigmaX=1.3, sigmaY=1.0) * sweep
    row_pulse = 0.96 + 0.04 * np.sin(t * 1.8 + row_idx * 0.14)
    for row in range(num_rows):
        y = row * lh
        y2 = min(height, y + lh)
        portrait_map[y:y2, :] *= row_pulse[row]
    portrait_lum = np.where(portrait_map > 0.04, np.clip(portrait_map * 1.14, 0.0, 1.0), 0.0)

    lum = (1.0 - portrait_mix) * stream_lum + portrait_mix * portrait_lum
    lit = mask * lum

    r = lit * (155.0 + 88.0 * (lum ** 2.0))
    g = lit * (210.0 + 44.0 * (lum ** 1.8))
    b = lit * 255.0

    rgb = np.stack([r, g, b], axis=-1) + BG_COLOR[None, None, :]

    glow_tight = cv2.GaussianBlur(rgb, (0, 0), sigmaX=profile.bloom_tight_sigma, sigmaY=profile.bloom_tight_sigma)
    small = cv2.resize(rgb, (width // 4, height // 4), interpolation=cv2.INTER_AREA)
    glow_wide_small = cv2.GaussianBlur(small, (0, 0), sigmaX=profile.bloom_wide_sigma, sigmaY=profile.bloom_wide_sigma)
    glow_wide = cv2.resize(glow_wide_small, (width, height), interpolation=cv2.INTER_LINEAR)

    rgb = rgb + glow_tight * profile.bloom_tight_weight + glow_wide * profile.bloom_wide_weight

    rgb *= scanlines
    rgb *= vignette

    end_settle = 1.0 - 0.56 * smoothstep(13.0, 15.0, t)
    rgb *= end_settle

    if profile.grain_std > 0:
        grain = rng.normal(0.0, profile.grain_std, (height, width, 1)).astype(np.float32)
        rgb += grain

    rgb_u8 = np.clip(rgb, 0.0, 255.0).astype(np.uint8)
    return cv2.cvtColor(rgb_u8, cv2.COLOR_RGB2BGR)


def generate_video(
    input_path: Path = DEFAULT_INPUT,
    output_path: Path | None = None,
    profile_name: str = "mobile",
) -> Path:
    if profile_name not in PROFILES:
        raise ValueError(f"Unknown profile '{profile_name}'. Choose from: {', '.join(PROFILES)}")

    profile = PROFILES[profile_name]
    input_path = Path(input_path)
    output_path = Path(output_path) if output_path else OUTPUT_DIR / profile.output_filename
    output_path.parent.mkdir(parents=True, exist_ok=True)

    portrait_gray = load_portrait(input_path, profile)
    fonts = load_fonts(profile.font_size)
    messages = get_active_messages(fonts)

    missing = [lang for lang in ("malayalam", "devanagari") if fonts.get(lang) is None]
    if missing:
        print(f"Font fallback: skipped unsupported scripts: {', '.join(missing)}")

    num_rows = (profile.height + profile.line_height - 1) // profile.line_height
    print(
        f"[{profile.name}] Preparing {num_rows} seamless text rows "
        f"at {profile.width}x{profile.height} ({profile.fps} fps, {profile.duration}s)..."
    )
    tiles = precompute_row_tiles(messages, num_rows, profile)

    rng = np.random.default_rng(SEED)
    row_offsets = rng.uniform(0.0, 900.0, size=num_rows).astype(np.float32)
    row_speeds = np.array(
        [
            (1.0 if row % 2 == 0 else -0.78)
            * profile.base_scroll_speed
            * (0.90 + 0.20 * ((row * 7) % 11) / 10.0)
            for row in range(num_rows)
        ],
        dtype=np.float32,
    )

    vignette, scanlines, sweep_coord, row_ny = build_static_layers(profile)

    writer = cv2.VideoWriter(
        str(output_path),
        cv2.VideoWriter_fourcc(*"mp4v"),
        profile.fps,
        (profile.width, profile.height),
    )
    if not writer.isOpened():
        raise RuntimeError(f"Could not initialize OpenCV VideoWriter for: {output_path}")

    total_frames = profile.fps * profile.duration
    try:
        for frame_idx in range(total_frames):
            frame = render_frame(
                portrait_gray=portrait_gray,
                tiles=tiles,
                row_speeds=row_speeds,
                row_offsets=row_offsets,
                vignette=vignette,
                scanlines=scanlines,
                sweep_coord=sweep_coord,
                row_ny=row_ny,
                frame_idx=frame_idx,
                rng=rng,
                profile=profile,
            )
            writer.write(frame)

            if frame_idx % profile.fps == 0:
                print(f"[{profile.name}] Rendering {frame_idx // profile.fps}/{profile.duration}s", flush=True)
    finally:
        writer.release()

    if not output_path.is_file() or output_path.stat().st_size == 0:
        raise RuntimeError(f"Raw video output was not created properly: {output_path}")

    print(f"[{profile.name}] Raw video saved: {output_path}")
    return output_path


def main() -> None:
    parser = argparse.ArgumentParser(description="Render LoveCodeStudio hero animation.")
    parser.add_argument(
        "--profile",
        choices=["desktop", "mobile", "both"],
        default="both",
        help="Composition profile to render.",
    )
    parser.add_argument("--input", type=Path, default=DEFAULT_INPUT, help="Source portrait path.")
    args = parser.parse_args()

    targets = ["desktop", "mobile"] if args.profile == "both" else [args.profile]
    for target in targets:
        generate_video(args.input, OUTPUT_DIR / PROFILES[target].output_filename, profile_name=target)


if __name__ == "__main__":
    main()
