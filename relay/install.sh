#!/usr/bin/env bash
# Installiert den MC-Tunnel-Relay als Dienst: startet automatisch beim Hochfahren und nach Abstürzen.
# Benutzung:  sudo bash relay/install.sh [TOKEN]
set -e
[ "$EUID" -eq 0 ] || { echo "Bitte mit sudo ausführen."; exit 1; }
command -v python3 >/dev/null || { echo "python3 fehlt (apt install python3)"; exit 1; }
DIR="$(cd "$(dirname "$0")" && pwd)"
TOKEN="${1:-$(python3 -c 'import secrets;print(secrets.token_hex(16))')}"
mkdir -p /opt/mc-tunnel /etc/mc-tunnel
cp "$DIR/relay.py" /opt/mc-tunnel/relay.py
cat > /etc/mc-tunnel/relay.json <<JSON
{ "controlPort": 7000, "token": "$TOKEN", "portMin": 25565, "portMax": 25575 }
JSON
chmod 644 /etc/mc-tunnel/relay.json
cat > /etc/systemd/system/mc-tunnel.service <<UNIT
[Unit]
Description=MC Tunnel Relay
After=network-online.target
Wants=network-online.target
[Service]
ExecStart=/usr/bin/env python3 -u /opt/mc-tunnel/relay.py
Restart=always
RestartSec=3
DynamicUser=yes
[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable --now mc-tunnel
if command -v ufw >/dev/null && ufw status | grep -q "Status: active"; then
  ufw allow 7000/tcp; ufw allow 25565:25575/tcp
fi
echo
echo "✅ Relay läuft und startet ab jetzt automatisch."
echo "   Dein Token (im Dashboard eintragen): $TOKEN"
echo "   Status: systemctl status mc-tunnel   Logs: journalctl -u mc-tunnel -f"
echo "   Falls du eine Cloud-Firewall hast: TCP 7000 und 25565-25575 freigeben."
