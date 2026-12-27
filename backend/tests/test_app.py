import pytest
from fastapi.testclient import TestClient
from helpers import png
from PIL import Image

from spectropainter.app import MAX_BYTES, app

client = TestClient(app)
PICTURE = png(Image.new("L", (40, 40), 200))


def post(picture: bytes = PICTURE, **settings: float):
    return client.post("/api/sound", files={"picture": ("a.png", picture)}, data=settings)


def test_returns_a_wav():
    response = post(seconds=2)
    assert response.status_code == 200
    assert response.headers["content-type"] == "audio/wav"
    assert response.content.startswith(b"RIFF")


@pytest.mark.parametrize("picture", [b"", b"not a picture", PICTURE[:60]])
def test_broken_picture(picture):
    assert post(picture).status_code == 422


def test_picture_too_large():
    assert post(b"0" * (MAX_BYTES + 1)).status_code == 413


def test_bad_settings_explain_themselves():
    response = post(seconds=500)
    assert response.status_code == 422
    assert "30 seconds" in response.json()["detail"]
