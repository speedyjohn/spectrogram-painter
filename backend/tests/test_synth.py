import io
import wave

import numpy as np
import pytest
from helpers import spectrogram
from PIL import Image, ImageDraw, ImageFilter

from spectropainter.picture import brightness
from spectropainter.synth import DYNAMIC_RANGE_DB, SAMPLE_RATE, Settings, paint, to_wav

SETTINGS = Settings(seconds=6)


def test_spectrogram_looks_like_the_picture():
    image = Image.new("L", (600, 400))
    draw = ImageDraw.Draw(image)
    draw.ellipse((60, 60, 260, 260), fill=255)
    draw.polygon([(320, 380), (440, 120), (560, 380)], fill=150)
    image = image.filter(ImageFilter.GaussianBlur(4))

    heard = spectrogram(paint(image, SETTINGS), SETTINGS, 300)
    seen = np.clip(heard / DYNAMIC_RANGE_DB + 1, 0, 1)
    drawn = brightness(image, *seen.shape)
    assert np.corrcoef(seen.ravel(), drawn.ravel())[0, 1] > 0.97


def test_flat_area_has_no_speckles():
    heard = spectrogram(paint(Image.new("L", (64, 64), 255), SETTINGS), SETTINGS, 200)
    assert heard[5:-5, 5:-5].std() < 1.5


def test_top_of_the_picture_is_high_and_left_is_early():
    image = Image.new("L", (100, 100))
    image.paste(255, (10, 10, 20, 20))
    heard = spectrogram(paint(image, SETTINGS), SETTINGS, 100)
    row, column = np.unravel_index(heard.argmax(), heard.shape)
    assert row / heard.shape[0] == pytest.approx(0.85, abs=0.06)
    assert column / heard.shape[1] == pytest.approx(0.15, abs=0.06)


def test_black_picture_is_silence():
    assert not paint(Image.new("L", (10, 10)), SETTINGS).any()


def test_sound_has_no_clicks():
    samples = paint(Image.new("L", (10, 10), 255), SETTINGS)
    assert np.abs(samples).max() / samples.std() < 4


def test_wav_has_the_requested_length():
    with wave.open(io.BytesIO(to_wav(paint(Image.new("L", (10, 10), 200), SETTINGS)))) as file:
        assert file.getframerate() == SAMPLE_RATE
        assert file.getnframes() / SAMPLE_RATE == pytest.approx(SETTINGS.seconds, abs=0.02)


@pytest.mark.parametrize(
    "values",
    [{"seconds": 0}, {"seconds": 31}, {"seconds": float("nan")}, {"low": 0}, {"low": 5000, "high": 5500}],
)
def test_impossible_settings_are_rejected(values):
    with pytest.raises(ValueError):
        Settings(**values)
