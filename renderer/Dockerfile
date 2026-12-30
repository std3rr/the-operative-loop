FROM python:3.12-slim
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg git libgl1 libglib2.0-0 && rm -rf /var/lib/apt/lists/*
RUN useradd -m -u 1000 studio
USER studio
ENV HOME=/home/studio PATH=/home/studio/.local/bin:$PATH OMP_NUM_THREADS=2
WORKDIR /home/studio
COPY --chown=studio requirements.txt portal-requirements.txt prepare.py checksums.txt ./
RUN pip install --no-cache-dir torch --index-url https://download.pytorch.org/whl/cpu && pip install --no-cache-dir -r requirements.txt -r portal-requirements.txt
RUN git clone https://github.com/KlingAIResearch/LivePortrait.git && git -C LivePortrait checkout 9b294b3d0536135442ea73cb01e6cb3ca7029dd3 && python prepare.py
COPY --chown=studio portal.py portal.html render.py landmarks.py ./
EXPOSE 7860
CMD ["python","-m","uvicorn","portal:app","--host","0.0.0.0","--port","7860","--no-access-log"]
