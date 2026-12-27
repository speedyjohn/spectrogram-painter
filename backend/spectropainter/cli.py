import argparse
from pathlib import Path

from PIL import ImageOps

from .picture import BadPicture, load_picture
from .synth import Settings, paint, to_wav


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Turn a picture into sound whose spectrogram is that picture."
    )
    parser.add_argument("picture", type=Path)
    parser.add_argument("-o", "--output", type=Path, help="defaults to the picture name with .wav")
    parser.add_argument("--seconds", type=float, default=Settings.seconds)
    parser.add_argument("--low", type=float, default=Settings.low, help="bottom of the picture, Hz")
    parser.add_argument("--high", type=float, default=Settings.high, help="top of the picture, Hz")
    parser.add_argument("--invert", action="store_true", help="for dark drawings on white paper")
    args = parser.parse_args()

    try:
        settings = Settings(args.seconds, args.low, args.high)
        image = load_picture(args.picture.read_bytes())
    except (BadPicture, ValueError, OSError) as error:
        parser.error(str(error))
    if args.invert:
        image = ImageOps.invert(image)

    output = args.output or args.picture.with_suffix(".wav")
    output.write_bytes(to_wav(paint(image, settings)))
    print(f"Saved {output}")
