FROM python:3.12-alpine
WORKDIR /app
COPY relay/relay.py .
ENV TUNNEL_TOKEN=change-me
EXPOSE 7000 25565-25575
CMD ["python", "-u", "relay.py"]
