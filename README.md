# ⛏️ MC Tunnel

Mach deinen Minecraft-Server von überall erreichbar – **ohne Portfreigabe im Router**. Keine Abhängigkeiten, nur Node.js ≥ 18.

```
Spieler ──▶ Relay (öffentliche IP) ◀══ Tunnel ══ Client (bei dir) ──▶ Minecraft-Server
```

## Was du brauchst
- Einen kleinen Server mit öffentlicher IP (z. B. günstiger VPS) für den **Relay**
- Deinen PC/Server mit Minecraft für den **Client**

## 1. Relay einrichten (auf dem VPS)
```bash
git clone https://github.com/DEIN-NAME/mc-tunnel && cd mc-tunnel
npm run setup        # "relay" wählen, Token notieren
npm run relay
```
Oder mit Docker: `TUNNEL_TOKEN=meinGeheimesToken docker compose up -d`

Firewall: TCP **7000** und **25565-25575** öffnen.

## 2. Client einrichten (bei dir zuhause)
```bash
npm run client       # öffnet das Dashboard auf http://localhost:8080
```
Windows: Doppelklick auf `start-client.bat`.
Im Dashboard Relay-Adresse, Token und Ports eintragen → **Speichern** → **Tunnel starten**.
Alternativ: `npm run setup` und „client“ wählen.

## 3. Spielen
Im Minecraft-Multiplayer die angezeigte Adresse eintragen, z. B. `mein-server.de:25565`.
Der Minecraft-Server (`server-port=25565`) muss lokal laufen.

## Sicherheit
- Nutze einen langen, zufälligen Token (`npm run setup` erzeugt einen).
- Das Dashboard ist nur lokal erreichbar (127.0.0.1).
- Aktiviere `online-mode=true` und eine Whitelist auf dem Minecraft-Server.
- Für Minecraft Bedrock (UDP) ist dieser Tunnel nicht gedacht – nur Java Edition (TCP).

## Download (ohne Node.js)
Unter **Releases** gibt es fertige Dateien:
- `MC-Tunnel-Setup.exe` – Windows-Installer für den Client (öffnet das Dashboard automatisch)
- `mc-tunnel-relay-linux` – Relay für den VPS (`TUNNEL_TOKEN=geheim ./mc-tunnel-relay-linux`)
