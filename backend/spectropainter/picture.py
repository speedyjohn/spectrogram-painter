from io import BytesIO

import numpy as np
from PIL import Image, ImageOps, UnidentifiedImageError

MAX_PIXELS = 25_000_000


class BadPicture(ValueError):
    """The file is not a picture we can read."""


def load_picture(data: bytes) -> Image.Image:
    """A greyscale picture. Transparent areas become black, which is silence."""
    try:
        image = Image.open(BytesIO(data))
        if image.width * image.height > MAX_PIXELS:
            raise BadPicture("The picture is larger than 25 megapixels.")
        image = ImageOps.exif_transpose(image).convert("RGBA")
    except (UnidentifiedImageError, Image.DecompressionBombError, OSError, SyntaxError) as error:
        raise BadPicture("This file is not a picture, or it is damaged.") from error
    black = Image.new("RGBA", image.size, "black")
    return Image.alpha_composite(black, image).convert("L")


def brightness(image: Image.Image, rows: int, columns: int) -> np.ndarray:
    """Brightness from 0 to 1 as (rows, columns), with the bottom of the picture in row 0."""
    resized = image.resize((columns, rows), Image.Resampling.LANCZOS)
    return np.flipud(np.asarray(resized, dtype=np.float64) / 255)
