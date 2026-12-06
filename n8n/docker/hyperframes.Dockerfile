ARG NODE_VERSION=22.23.5
FROM node:${NODE_VERSION}-bookworm-slim
ENV DEBIAN_FRONTEND=noninteractive
RUN apt-get update && apt-get install -y --no-install-recommends \
      chromium ffmpeg fonts-noto-core fonts-noto-color-emoji ca-certificates git \
    && rm -rf /var/lib/apt/lists/*
ENV CHROME_PATH=/usr/bin/chromium PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium DO_NOT_TRACK=1
RUN npm install -g hyperframes && npm cache clean --force
WORKDIR /work
EXPOSE 3002
CMD ["sleep", "infinity"]
