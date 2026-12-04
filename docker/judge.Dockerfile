# Judge image: runs an agent's patched repo (worker + tests) with no network and no keys.
# Build: make docker-image     Use: python -m factory.cli evaluate --executor docker
FROM python:3.13-slim

ENV PIP_NO_CACHE_DIR=1 PYTHONDONTWRITEBYTECODE=1 MPLBACKEND=Agg
# Same versions as requirements.txt, judge-side packages only (no model SDKs).
RUN pip install \
    numpy==2.5.5 pandas==3.1.1 pyarrow==26.0.1 matplotlib==3.11.2 pytest==9.2.0 tzdata==2026.6

# Only what the worker imports: the factory package (extractor) and nothing with secrets.
COPY factory /app/factory
RUN useradd --uid 10001 --create-home judge
USER judge
WORKDIR /work
