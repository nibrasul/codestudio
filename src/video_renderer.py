"""Encode high-quality master and short-GOP scroll-scrubbing MP4s + WebP posters."""

from pathlib import Path
import shutil
import subprocess
from PIL import Image


PROJECT_ROOT = Path(__file__).resolve().parent.parent
OUTPUT_DIR = PROJECT_ROOT / "output"
PUBLIC_MEDIA_DIR = PROJECT_ROOT / "public" / "media"

DESKTOP_RAW = OUTPUT_DIR / "love_hero_desktop_raw.mp4"
MOBILE_RAW = OUTPUT_DIR / "love_hero_mobile_raw.mp4"

MASTER_MP4 = OUTPUT_DIR / "love_hero_master.mp4"
DESKTOP_OUT = OUTPUT_DIR / "love_hero_desktop.mp4"
MOBILE_OUT = OUTPUT_DIR / "love_hero_mobile.mp4"

PUBLIC_DESKTOP = PUBLIC_MEDIA_DIR / "love-hero-desktop.mp4"
PUBLIC_MOBILE = PUBLIC_MEDIA_DIR / "love-hero-mobile.mp4"
PUBLIC_DESKTOP_POSTER = PUBLIC_MEDIA_DIR / "love-hero-desktop-poster.webp"
PUBLIC_MOBILE_POSTER = PUBLIC_MEDIA_DIR / "love-hero-mobile-poster.webp"


def require_ffmpeg() -> str:
    ffmpeg = shutil.which("ffmpeg")
    if not ffmpeg:
        raise RuntimeError("FFmpeg is required for video encoding but was not found in PATH.")
    return ffmpeg


def encode_master(source: Path, destination: Path) -> Path:
    ffmpeg = require_ffmpeg()
    if not source.is_file() or source.stat().st_size == 0:
        raise FileNotFoundError(f"Source video missing or empty: {source}")
    destination.parent.mkdir(parents=True, exist_ok=True)

    subprocess.run([
        ffmpeg, "-y", "-hide_banner", "-loglevel", "error",
        "-i", str(source),
        "-an",
        "-vf", "format=yuv420p,eq=contrast=1.05:brightness=0.008:saturation=1.08,unsharp=3:3:0.25:3:3:0.0",
        "-c:v", "libx264",
        "-profile:v", "high",
        "-level", "4.1",
        "-crf", "17",
        "-preset", "medium",
        "-pix_fmt", "yuv420p",
        "-r", "30",
        "-movflags", "+faststart",
        "-metadata", "title=LoveCodeStudio Master",
        str(destination),
    ], check=True)
    print(f"Master saved: {destination}")
    return destination


def encode_scrub_video(source: Path, destination: Path, crf: int = 23, gop: int = 10, maxrate: str = "7500k") -> Path:
    """Encode browser-friendly, silent, short-GOP MP4 tuned for bidirectional scroll scrubbing."""
    ffmpeg = require_ffmpeg()
    if not source.is_file() or source.stat().st_size == 0:
        raise FileNotFoundError(f"Source video missing or empty: {source}")
    destination.parent.mkdir(parents=True, exist_ok=True)

    subprocess.run([
        ffmpeg, "-y", "-hide_banner", "-loglevel", "error",
        "-i", str(source),
        "-an",
        "-vf", "format=yuv420p,eq=contrast=1.05:brightness=0.008:saturation=1.08,unsharp=3:3:0.25:3:3:0.0",
        "-c:v", "libx264",
        "-profile:v", "high",
        "-level", "4.1",
        "-preset", "medium",
        "-crf", str(crf),
        "-maxrate", maxrate,
        "-bufsize", "15000k",
        "-g", str(gop),
        "-keyint_min", str(gop),
        "-sc_threshold", "0",
        "-bf", "0",  # No B-frames: dramatically faster backward/random seeking in browsers
        "-pix_fmt", "yuv420p",
        "-r", "30",
        "-movflags", "+faststart",
        str(destination),
    ], check=True)
    print(f"Scrub-ready video saved: {destination}")
    return destination


def extract_poster(video_path: Path, poster_path: Path, timestamp: float = 6.5) -> Path:
    """Extract a crisp representative WebP poster using FFmpeg + Pillow."""
    ffmpeg = require_ffmpeg()
    poster_path.parent.mkdir(parents=True, exist_ok=True)
    tmp_png = poster_path.with_suffix(".tmp.png")
    try:
        subprocess.run([
            ffmpeg, "-y", "-hide_banner", "-loglevel", "error",
            "-ss", str(timestamp),
            "-i", str(video_path),
            "-frames:v", "1",
            str(tmp_png),
        ], check=True)
        with Image.open(tmp_png) as img:
            img.save(poster_path, "WEBP", quality=86, method=6)
    finally:
        if tmp_png.exists():
            tmp_png.unlink()
    print(f"Poster saved: {poster_path}")
    return poster_path


def build_all_outputs() -> None:
    PUBLIC_MEDIA_DIR.mkdir(parents=True, exist_ok=True)

    # High-quality 16:9 desktop master
    encode_master(DESKTOP_RAW, MASTER_MP4)

    # Short-GOP, zero-B-frame scroll-scrubbable web videos (desktop + mobile)
    encode_scrub_video(DESKTOP_RAW, DESKTOP_OUT, crf=23, gop=10, maxrate="7500k")
    encode_scrub_video(MOBILE_RAW, MOBILE_OUT, crf=23, gop=10, maxrate="7000k")

    shutil.copy2(DESKTOP_OUT, PUBLIC_DESKTOP)
    shutil.copy2(MOBILE_OUT, PUBLIC_MOBILE)

    # Opening posters show glowing text entering from both ends (NO photo yet!)
    extract_poster(DESKTOP_OUT, PUBLIC_DESKTOP_POSTER, timestamp=1.0)
    extract_poster(MOBILE_OUT, PUBLIC_MOBILE_POSTER, timestamp=1.0)

    print("All hero videos and posters ready in public/media/")


if __name__ == "__main__":
    build_all_outputs()
