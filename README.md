# ⛏️ MC Tunnel

Mach deinen Minecraft-Server von überall erreichbar – **ohne Portfreigabe im Router**.
Der Server (Relay) läuft in **Python** und startet **automatisch von allein**. Auf deinem PC brauchst du nur den Installer.

```
Spieler ──▶ Relay (Python, VPS) ◀══ Tunnel ══ Client (Windows) ──▶ Minecraft-Server
```

## 1. Server (einmalig, danach läuft er immer)
Auf einem Linux-Server mit öffentlicher IP (VPS):
```bash
git clone https://github.com/genauer6187-lgtm/mc-tunnel && cd mc-tunnel
sudo bash relay/install.sh
```
Das war's: Der Relay läuft als Dienst, startet beim Hochfahren und nach Abstürzen neu.
Am Ende wird dein **Token** angezeigt – den brauchst du im Client.
Alternativ mit Docker: `TUNNEL_TOKEN=geheim docker compose up -d`

## 2. Client (Windows)
`MC-Tunnel-Setup.exe` aus den **[Releases](../../releases/latest)** installieren (kein Node.js nötig).
Im Dashboard Server-Adresse und Token eintragen → **Speichern**. Ab dann verbindet er sich bei jedem Windows-Start automatisch.

## 3. Spielen
In Minecraft die im Dashboard angezeigte Adresse eintragen, z. B. `mein-server.de:25565`.

## Sicherheit
- Langer, zufälliger Token; Dashboard nur lokal (127.0.0.1) erreichbar.
- Auf dem Minecraft-Server `online-mode=true` und Whitelist aktivieren.
- Nur Java Edition (TCP).
