# ML runtime: Python + PyTorch (CUDA, from the PyPI wheels) + transformers + WhisperX. Models are NOT in
# the image: they stay in the Hugging Face cache on the PC and are mounted at /models/hf.
FROM python:3.11-slim-bookworm
ENV DEBIAN_FRONTEND=noninteractive PIP_NO_INPUT=1
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg git ca-certificates \
    && rm -rf /var/lib/apt/lists/*
RUN pip install --no-cache-dir whisperx \
    && pip install --no-cache-dir "transformers>=4.51" "sentence-transformers>=2.7" huggingface_hub \
       trafilatura yt-dlp
ENV HF_HOME=/models/hf PYTHONUNBUFFERED=1 HF_HUB_DISABLE_TELEMETRY=1
WORKDIR /work
