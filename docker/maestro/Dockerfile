FROM eclipse-temurin:17-jdk-jammy

ARG MAESTRO_VERSION=2.13.0

RUN apt-get update \
 && apt-get install -y --no-install-recommends \
      curl unzip ca-certificates adb imagemagick \
 && rm -rf /var/lib/apt/lists/*

# Pin the CLI version so CI runs are reproducible
RUN export MAESTRO_VERSION="${MAESTRO_VERSION}" \
 && curl -fsSL "https://get.maestro.mobile.dev" | bash

ENV PATH="/root/.maestro/bin:${PATH}"
WORKDIR /work
