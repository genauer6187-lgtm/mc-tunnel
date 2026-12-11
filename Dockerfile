FROM node:20-alpine
WORKDIR /app
COPY package.json ./
COPY relay ./relay
ENV TUNNEL_TOKEN=change-me
EXPOSE 7000 25565-25575
CMD ["node", "relay/relay.js"]
