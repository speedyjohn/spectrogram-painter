FROM python:3.13-slim

WORKDIR /app
COPY pyproject.toml ./
COPY spectropainter ./spectropainter
RUN pip install --no-cache-dir .

ENV PORT=80
CMD ["sh", "-c", "exec uvicorn spectropainter.app:app --host 0.0.0.0 --port $PORT"]
