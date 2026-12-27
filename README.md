# Spectrogram Painter

Turn a picture into sound. Play it, and the picture comes back in the spectrogram.

![A moon over mountains appears while the sound plays](docs/demo.gif)

You can open a picture, write some text or draw with a brush. The result is a normal WAV file, so any program that shows a spectrogram will reveal the picture too. "Open a sound" works the other way round: it shows the spectrogram of any audio file.

Turn the volume down first. A detailed picture sounds more like a broken radio than music.

## Running it

You need Python 3.12+ and Node 20+.

```bash
cd frontend
npm install
npm run build

cd ../backend
pip install -e .
uvicorn spectropainter.app:app
```

Open http://localhost:8000. For frontend work, run `npm run dev` alongside.

There is also a command line version:

```bash
spectrogram-painter photo.jpg -o photo.wav --seconds 10 --invert
```

`--invert` is for dark drawings on white paper.

Tests: `pip install -e .[dev] && pytest` in `backend`, `npm test` in `frontend`.

## How it works

Every row of the picture is a sine wave, about 640 of them. Every column is a moment in time, and brightness is loudness. The backend adds all the waves together with an inverse FFT.

The hard part is interference. Neighbouring waves add up or cancel out, and with random phases this covers the picture in dark speckles. Here each wave starts a quarter turn away from the average of its neighbours, which is where they disturb each other the least. A flat grey area varies by about 1 dB instead of 5, and the sound has no clicks.

The spectrogram in the browser is computed from the audio itself, not from the original picture.

## Limits

- pictures up to 4 MB and 25 megapixels, in black and white
- 1 to 30 seconds of sound
- fine detail gets lost: sound can't be exact in pitch and in time at once
- MP3 and voice messages cut high pitches, so share the WAV
