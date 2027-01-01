# Candidate only: the production replay remains on the GitHub runner.
ARG NODE_VERSION=24.24.0
FROM node:${NODE_VERSION}-bookworm-slim AS node
FROM python:3.12-bookworm
COPY --from=node /usr/local/bin/node /usr/local/bin/node
ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright \
    REQUIRE_WEBGL=1 \
    PYTHONUNBUFFERED=1
COPY requirements.txt /tmp/requirements.txt
RUN python -m pip install --no-cache-dir -r /tmp/requirements.txt \
    && apt-get update \
    && apt-get install -y --no-install-recommends ffmpeg \
    && python -m playwright install --with-deps chromium \
    && chmod -R a+rX /ms-playwright \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /workspace
