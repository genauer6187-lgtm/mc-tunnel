#!/usr/bin/env node
// Interaktives Setup: erzeugt relay.config.json oder client.config.json
const rl = require('readline').createInterface({ input: process.stdin, output: process.stdout });
const fs = require('fs'), crypto = require('crypto');
const ask = (q, d = '') => new Promise(r => rl.question(`${q}${d ? ` [${d}]` : ''}: `, a => r(a.trim() || d)));
(async () => {
  console.log('\n⛏️  MC Tunnel Setup\n');
  const mode = await ask('Was richtest du ein? (relay = öffentlicher Server, client = bei dir zuhause)', 'client');
  if (mode === 'relay') {
    const token = await ask('Token (leer = zufällig erzeugen)', crypto.randomBytes(16).toString('hex'));
    const controlPort = +await ask('Control-Port', '7000');
    const portMin = +await ask('Spielerports von', '25565'), portMax = +await ask('Spielerports bis', '25575');
    fs.writeFileSync('relay.config.json', JSON.stringify({ controlPort, token, portMin, portMax }, null, 2));
    console.log(`\n✅ relay.config.json erstellt.\n   Dein Token: ${token}\n   Starten: npm run relay\n   Firewall: Ports ${controlPort} und ${portMin}-${portMax} (TCP) freigeben.`);
  } else {
    const relayHost = await ask('Adresse des Relay-Servers (IP/Domain)');
    const relayPort = +await ask('Relay-Port', '7000');
    const token = await ask('Token');
    const localPort = +await ask('Port deines Minecraft-Servers', '25565');
    const remotePort = +await ask('Öffentlicher Port', '25565');
    fs.writeFileSync('client.config.json', JSON.stringify({ relayHost, relayPort, token, localHost: '127.0.0.1', localPort, remotePort, dashboardPort: 8080, autoStart: true }, null, 2));
    console.log('\n✅ client.config.json erstellt.\n   Starten: npm run client  →  http://localhost:8080');
  }
  rl.close();
})();
