import cv2
import numpy as np

from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
from messages import LOVE_MESSAGES


def load_font(paths, size):
    for path in paths:
        try:
            return ImageFont.truetype(path, size)
        except OSError:
            continue

    return None


def load_fonts(size):
    latin = load_font([
        "/System/Library/Fonts/Menlo.ttc",
        "/System/Library/Fonts/Monaco.ttf",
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


def prepare_image(image_path, width, height):
    original = cv2.imread(image_path)

    if original is None:
        raise FileNotFoundError(image_path)

    source_h, source_w = original.shape[:2]

    scale = max(
        width / source_w,
        height / source_h
    )

    resized = cv2.resize(
        original,
        (
            int(source_w * scale),
            int(source_h * scale)
        ),
        interpolation=cv2.INTER_LANCZOS4
    )

    rh, rw = resized.shape[:2]

    x = (rw - width) // 2
    y = (rh - height) // 2

    cropped = resized[y:y + height, x:x + width]

    gray = cv2.cvtColor(
        cropped,
        cv2.COLOR_BGR2GRAY
    )

    # Strong local facial contrast
    gray = cv2.createCLAHE(
        clipLimit=3.0,
        tileGridSize=(12, 12)
    ).apply(gray)

    # Deep shadows, bright highlights
    normalized = gray.astype(np.float32) / 255.0

    normalized = np.clip(
        (normalized - 0.10) / 0.75,
        0,
        1
    )

    normalized = normalized ** 0.75

    return normalized


def create_text_portrait(
    image_path,
    output_path,
    width=1080,
    height=1920
):
    gray = prepare_image(
        image_path,
        width,
        height
    )

    font_size = 8
    line_height = 10
    word_gap = 5

    fonts = load_fonts(font_size)

    messages = [
        (message, fonts[language])
        for message, language in LOVE_MESSAGES
        if fonts.get(language) is not None
    ]

    if not messages:
        raise RuntimeError("No usable fonts found")

    missing = [
        language
        for language in ("malayalam", "devanagari")
        if fonts[language] is None
    ]

    if missing:
        print(
            "Font fallback: skipped unsupported scripts:",
            ", ".join(missing)
        )

    canvas = Image.new(
        "RGB",
        (width, height),
        (1, 3, 8)
    )

    draw = ImageDraw.Draw(canvas)

    for row, y in enumerate(
        range(0, height, line_height)
    ):
        x = -(row * 13 % 80)
        index = row * 3

        while x < width:
            message, font = messages[
                index % len(messages)
            ]

            word_width = max(
                1,
                int(draw.textlength(
                    message,
                    font=font
                ))
            )

            x1 = max(0, x)
            x2 = min(width, x + word_width)

            if x2 > x1:
                y2 = min(height, y + line_height)

                patch = gray[y:y2, x1:x2]

                brightness = float(
                    np.mean(patch)
                )

                if brightness > 0.06:
                    # More luminous icy-blue palette
                    red = int(
                        155 * brightness
                        + 65 * brightness ** 3
                    )

                    green = int(
                        205 * brightness
                        + 45 * brightness ** 3
                    )

                    blue = int(
                        255 * brightness
                    )

                    draw.text(
                        (x, y),
                        message,
                        font=font,
                        fill=(
                            min(255, red),
                            min(255, green),
                            min(255, blue)
                        )
                    )

            x += word_width + word_gap
            index += 1

    # Controlled bloom
    soft_glow = canvas.filter(
        ImageFilter.GaussianBlur(3)
    )

    wide_glow = canvas.filter(
        ImageFilter.GaussianBlur(12)
    )

    canvas = ImageChops.add(
        canvas,
        soft_glow.point(
            lambda p: int(p * 0.35)
        )
    )

    canvas = ImageChops.add(
        canvas,
        wide_glow.point(
            lambda p: int(p * 0.12)
        )
    )

    # Fine horizontal scanlines
    scanlines = ImageDraw.Draw(
        canvas,
        "RGBA"
    )

    for y in range(0, height, 3):
        scanlines.line(
            [(0, y), (width, y)],
            fill=(0, 2, 10, 35),
            width=1
        )

    # Cinematic edge vignette
    yy, xx = np.mgrid[0:height, 0:width]

    distance = np.sqrt(
        ((xx - width / 2) / (width / 2)) ** 2
        +
        ((yy - height / 2) / (height / 2)) ** 2
    )

    vignette = np.clip(
        1 - 0.32 * distance ** 2,
        0.65,
        1
    )

    pixels = np.asarray(
        canvas
    ).astype(np.float32)

    pixels *= vignette[..., None]

    canvas = Image.fromarray(
        np.clip(
            pixels,
            0,
            255
        ).astype(np.uint8)
    )

    canvas.save(
        output_path,
        quality=98
    )

    print(f"Saved: {output_path}")