from io import BytesIO

import numpy as np
from PIL import Image

from spectropainter.synth import BIN_WIDTH, WINDOW, Settings


def png(image: Image.Image) -> bytes:
    buffer = BytesIO()
    image.save(buffer, "PNG")
    return buffer.getvalue()


def spectrogram(samples: np.ndarray, settings: Settings, columns: int) -> np.ndarray:
    """Decibels below the loudest point as (rows, columns), low frequencies first."""
    padded = np.pad(samples, WINDOW // 2)
    starts = np.linspace(0, len(padded) - WINDOW, columns).astype(int)
    frames = np.stack([padded[start : start + WINDOW] for start in starts]) * np.hanning(WINDOW)
    power = np.abs(np.fft.rfft(frames)).T
    power = power[round(settings.low / BIN_WIDTH) : round(settings.high / BIN_WIDTH) + 1]
    return 20 * np.log10(np.maximum(power / power.max(), 1e-6))
