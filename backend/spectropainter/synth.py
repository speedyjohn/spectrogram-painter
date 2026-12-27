"""Picture to sound: every row of the picture is a sine wave, every column a moment in time."""

import io
import wave
from dataclasses import dataclass

import numpy as np
from PIL import Image

from .picture import brightness

SAMPLE_RATE = 44_100
WINDOW = 2048
HOP = WINDOW // 4
BIN_WIDTH = SAMPLE_RATE / WINDOW

# Black is silent, white is this much louder than the darkest visible grey.
DYNAMIC_RANGE_DB = 50
BLACK = 0.02
PEAK = 0.6


@dataclass(frozen=True)
class Settings:
    seconds: float = 10
    low: float = 200
    high: float = 14_000

    def __post_init__(self) -> None:
        if not 1 <= self.seconds <= 30:
            raise ValueError("The sound must be 1 to 30 seconds long.")
        if not 20 <= self.low < self.high <= 20_000:
            raise ValueError("Frequencies must go from low to high, between 20 and 20000 Hz.")
        if self.high - self.low < 1000:
            raise ValueError("The frequency range must be at least 1000 Hz wide.")


def paint(image: Image.Image, settings: Settings) -> np.ndarray:
    """Samples from -1 to 1 whose spectrogram looks like the picture."""
    first = round(settings.low / BIN_WIDTH)
    last = round(settings.high / BIN_WIDTH)
    frames = round(settings.seconds * SAMPLE_RATE / HOP)

    loudness = _loudness(brightness(image, last - first + 1, frames))
    samples = _overlap_add(loudness, np.arange(first, last + 1))
    peak = np.abs(samples).max()
    return samples * (PEAK / peak) if peak else samples


def to_wav(samples: np.ndarray) -> bytes:
    buffer = io.BytesIO()
    with wave.open(buffer, "wb") as file:
        file.setnchannels(1)
        file.setsampwidth(2)
        file.setframerate(SAMPLE_RATE)
        file.writeframes((samples * 32_767).astype("<i2").tobytes())
    return buffer.getvalue()


def _loudness(pixels: np.ndarray) -> np.ndarray:
    # Spectrograms are drawn in decibels, so equal steps of grey need equal steps of decibels.
    return np.where(pixels > BLACK, 10 ** ((pixels - 1) * DYNAMIC_RANGE_DB / 20), 0)


def _phases(bins: np.ndarray) -> np.ndarray:
    """Starting phases that keep the picture smooth and the sound free of clicks.

    Neighbouring sine waves interfere. With random phases that covers the picture in speckles.
    A curvature of pi/2 keeps neighbours a quarter turn apart, where they interfere the least,
    and the small extra term spreads their peaks over time.
    """
    count = len(bins)
    index = np.arange(count)
    return (np.pi / 2 + np.pi / count) * index**2


def _overlap_add(loudness: np.ndarray, bins: np.ndarray) -> np.ndarray:
    frames = loudness.shape[1]
    window = np.hanning(WINDOW + 1)[:-1]
    start = np.exp(1j * _phases(bins))
    # How far each sine wave turns from one frame to the next.
    turn = np.exp(2j * np.pi * bins * HOP / WINDOW)

    samples = np.zeros(HOP * (frames - 1) + WINDOW)
    spectrum = np.zeros(WINDOW // 2 + 1, dtype=complex)
    for frame in range(frames):
        spectrum[bins] = loudness[:, frame] * start * turn**frame
        at = frame * HOP
        samples[at : at + WINDOW] += np.fft.irfft(spectrum, WINDOW) * window
    # Drop the half window of run-in on both sides, so column 0 is at second 0.
    return samples[WINDOW // 2 : -WINDOW // 2]
