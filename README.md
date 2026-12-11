# ⛏️ MC Tunnel

Mach deinen Minecraft-Server von überall erreichbar – **ohne Portfreigabe im Router**.
**Kein Node.js, keine Installation von irgendwelchen Programmen nötig** – nur herunterladen und starten.

```
Spieler ──▶ Relay (VPS, öffentliche IP) ◀══ Tunnel ══ Client (bei dir) ──▶ Minecraft-Server
```

## Download
Auf der Seite **[Releases](../../releases/latest)** unter *Assets*:

| Datei | Wofür |
|---|---|
| `MC-Tunnel-Setup.exe` | Windows-Installer für den **Client** (bei dir zuhause) |
| `mc-tunnel-relay-linux` | **Relay** für deinen Server/VPS (Linux) |

## So geht's
1. **Relay** auf dem VPS starten (einmalig, Firewall: TCP 7000 und 25565-25575 öffnen):
   ```bash
   chmod +x mc-tunnel-relay-linux
   TUNNEL_TOKEN=dein-geheimes-passwort ./mc-tunnel-relay-linux
   ```
2. **`MC-Tunnel-Setup.exe`** bei dir installieren und starten – das Dashboard öffnet sich im Browser.
3. Im Dashboard Relay-Adresse, Token und Ports eintragen → **Speichern** → **Tunnel starten**.
4. In Minecraft die angezeigte Adresse eintragen, z. B. `mein-server.de:25565`.

Windows zeigt evtl. „Unbekannter Herausgeber“: *Weitere Informationen → Trotzdem ausführen*.

## Sicherheit
- Langer, zufälliger Token (Passwort) für den Relay.
- Das Dashboard ist nur lokal erreichbar (127.0.0.1).
- Auf dem Minecraft-Server `online-mode=true` und Whitelist aktivieren.
- Nur Java Edition (TCP), nicht Bedrock.

## Für Entwickler
Aus dem Quellcode (Node.js ≥ 18): `npm run setup`, `npm run relay`, `npm run client`.
Releases baut GitHub Actions automatisch (`.github/workflows/build.yml`).
