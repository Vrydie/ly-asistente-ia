FROM python:3.12-slim
RUN pip install --no-cache-dir edge-tts==7.2.3
COPY servidor.py /app/servidor.py
USER nobody
CMD ["python", "/app/servidor.py"]
