import pytest
from helpers import png
from PIL import Image

from spectropainter import picture
from spectropainter.picture import BadPicture, brightness, load_picture


def test_transparent_is_black():
    image = load_picture(png(Image.new("RGBA", (4, 4), (255, 255, 255, 0))))
    assert image.getextrema() == (0, 0)


def test_too_many_pixels(monkeypatch):
    monkeypatch.setattr(picture, "MAX_PIXELS", 10)
    with pytest.raises(BadPicture, match="megapixels"):
        load_picture(png(Image.new("L", (4, 4))))


def test_first_row_is_the_bottom():
    image = Image.new("L", (10, 10))
    image.paste(255, (0, 5, 10, 10))
    rows = brightness(image, 10, 10)
    assert rows[0].min() > 0.9
    assert rows[-1].max() < 0.1
