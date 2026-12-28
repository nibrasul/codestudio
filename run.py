"""One-command pipeline runner for LoveCodeStudio (desktop 16:9 + mobile 9:16)."""

import json
from pathlib import Path
import shutil
import subprocess
import sys

from src.animation import DEFAULT_INPUT, OUTPUT_DIR, PROFILES, generate_video
from src.video_renderer import (
    DESKTOP_OUT,
    MOBILE_OUT,
    PUBLIC_DESKTOP,
    PUBLIC_DESKTOP_POSTER,
    PUBLIC_MOBILE,
    PUBLIC_MOBILE_POSTER,
    build_all_outputs,
)


def verify_dependencies() -> None:
    for module_name in ("cv2", "numpy", "PIL"):
        try:
            __import__(module_name)
        except ImportError as exc:
            raise RuntimeError(
                f"Missing Python dependency '{module_name}'. "
                f"Install with: {sys.executable} -m pip install -r requirements.txt"
            ) from exc

    for binary in ("ffmpeg", "ffprobe"):
        if not shutil.which(binary):
            raise RuntimeError(
                f"Missing system binary '{binary}'. Please install FFmpeg (e.g., brew install ffmpeg)."
            )


def validate_video(video_path: Path) -> dict:
    ffprobe = shutil.which("ffprobe")
    ffmpeg = shutil.which("ffmpeg")

    probe = subprocess.run(
        [
            ffprobe,
            "-v", "error",
            "-show_entries", "stream=codec_type,codec_name,width,height,r_frame_rate,pix_fmt,nb_frames",
            "-show_entries", "format=duration,size",
            "-of", "json",
            str(video_path),
        ],
        capture_output=True,
        text=True,
        check=True,
    )
    info = json.loads(probe.stdout)
    video_streams = [s for s in info.get("streams", []) if s.get("codec_type") == "video"]
    if not video_streams:
        raise RuntimeError(f"No video stream found in {video_path}")

    subprocess.run(
        [ffmpeg, "-v", "error", "-i", str(video_path), "-f", "null", "-"],
        check=True,
    )

    v = video_streams[0]
    fmt = info.get("format", {})
    return {
        "codec": v.get("codec_name"),
        "width": v.get("width"),
        "height": v.get("height"),
        "fps": v.get("r_frame_rate"),
        "pix_fmt": v.get("pix_fmt"),
        "frames": v.get("nb_frames"),
        "duration": float(fmt.get("duration", 0.0)),
        "size_mb": int(fmt.get("size", 0)) / (1024 * 1024),
    }


def main() -> int:
    print("LoveCodeStudio — Fullscreen Hero Pipeline")
    print("─────────────────────────────────────────")

    verify_dependencies()
    print("✓ Dependencies verified")

    if not DEFAULT_INPUT.is_file():
        raise FileNotFoundError(f"Required input asset not found: {DEFAULT_INPUT}")
    print(f"✓ Source portrait verified ({DEFAULT_INPUT.name})")

    for name in ("desktop", "mobile"):
        generate_video(DEFAULT_INPUT, OUTPUT_DIR / PROFILES[name].output_filename, profile_name=name)
        print(f"✓ Rendered {name} raw composition")

    build_all_outputs()
    print("✓ Encoded master, scrub-ready MP4s, and WebP posters")

    for label, path in (
        ("desktop", PUBLIC_DESKTOP),
        ("mobile", PUBLIC_MOBILE),
    ):
        meta = validate_video(path)
        print(
            f"✓ Verified {label}: {meta['width']}x{meta['height']}, "
            f"{meta['fps']} fps, {meta['duration']:.2f}s, {meta['codec']}, {meta['size_mb']:.2f} MB"
        )

    for poster in (PUBLIC_DESKTOP_POSTER, PUBLIC_MOBILE_POSTER):
        if not poster.is_file() or poster.stat().st_size == 0:
            raise RuntimeError(f"Missing poster: {poster}")

    print("\nOutputs:")
    print(f"  Desktop: {DESKTOP_OUT} -> {PUBLIC_DESKTOP}")
    print(f"  Mobile:  {MOBILE_OUT} -> {PUBLIC_MOBILE}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
