import argparse
from pathlib import Path

from effects import create_text_portrait


ROOT = Path(__file__).resolve().parent.parent


def main():
    parser = argparse.ArgumentParser(
        description="LoveCode Studio"
    )

    parser.add_argument(
        "--input",
        required=True,
        help="Input image filename"
    )

    parser.add_argument(
        "--output",
        default="love_portrait.jpg",
        help="Output image filename"
    )

    args = parser.parse_args()

    input_path = ROOT / "input" / args.input
    output_path = ROOT / "output" / args.output

    output_path.parent.mkdir(
        parents=True,
        exist_ok=True
    )

    print("LoveCode Studio")
    print("Creating romantic text portrait...")
    print(f"Input: {input_path}")

    create_text_portrait(
        str(input_path),
        str(output_path)
    )

    print("Done!")


if __name__ == "__main__":
    main()