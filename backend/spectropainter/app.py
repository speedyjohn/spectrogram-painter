from pathlib import Path
from typing import Annotated

from fastapi import FastAPI, File, Form, HTTPException, Response, UploadFile
from fastapi.responses import FileResponse

from .picture import BadPicture, load_picture
from .synth import Settings, paint, to_wav

FRONTEND = Path(__file__).parents[2] / "frontend" / "dist"
# Vercel rejects bodies over 4.5 MB before they get here.
MAX_BYTES = 4_000_000

app = FastAPI(title="Spectrogram Painter", docs_url=None, redoc_url=None, openapi_url=None)


@app.post("/api/sound")
def create_sound(
    picture: Annotated[UploadFile, File()],
    seconds: Annotated[float, Form()] = Settings.seconds,
    low: Annotated[float, Form()] = Settings.low,
    high: Annotated[float, Form()] = Settings.high,
) -> Response:
    data = picture.file.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "The picture is larger than 4 MB.")
    try:
        settings = Settings(seconds, low, high)
        image = load_picture(data)
    except (BadPicture, ValueError) as error:
        raise HTTPException(422, str(error)) from error
    return Response(to_wav(paint(image, settings)), media_type="audio/wav")


if FRONTEND.is_dir():
    # Locally the server hosts the frontend itself, on Vercel the CDN does it.
    @app.get("/{path:path}", include_in_schema=False)
    async def frontend(path: str) -> FileResponse:
        file = (FRONTEND / path).resolve()
        is_asset = file.is_relative_to(FRONTEND.resolve()) and file.is_file()
        return FileResponse(file if is_asset else FRONTEND / "index.html")
