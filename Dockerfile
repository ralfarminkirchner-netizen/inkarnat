# INKARNAT — Python stdlib only
FROM python:3.12-slim

WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    INKARNAT_HOST=0.0.0.0 \
    PORT=8080

# Copy app (videos included — ~50MB pantheon assets)
COPY server.py ./
COPY flagship ./flagship
COPY README.md PRODUCT.md DESIGN.md ./

EXPOSE 8080
# Cloud injects PORT; shell expands it
CMD ["sh", "-c", "exec python3 server.py"]
