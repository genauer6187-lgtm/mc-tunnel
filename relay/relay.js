#!/usr/bin/env node
// Relay: läuft auf einem Server mit öffentlicher IP. Nimmt Spieler an und leitet sie durch den Tunnel zum Client.
const net = require('net'), crypto = require('crypto'), fs = require('fs'), path = require('path');

const file = process.pkg ? path.join(process.cwd(), 'relay.config.json') : path.join(__dirname, '..', 'relay.config.json');
const cfg = { controlPort: 7000, token: 'change-me', portMin: 25565, portMax: 25575,
  ...(fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {}) };
if (process.env.TUNNEL_TOKEN) cfg.token = process.env.TUNNEL_TOKEN;
if (cfg.token === 'change-me') console.warn('⚠️  Standard-Token aktiv! Bitte "npm run setup" ausführen oder TUNNEL_TOKEN setzen.');

const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);
const line = o => JSON.stringify(o) + '\n';
const tokenOk = t => typeof t === 'string' && t.length === cfg.token.length &&
  crypto.timingSafeEqual(Buffer.from(t), Buffer.from(cfg.token));
const tunnels = new Map(); // port -> { pending: Map(id -> socket) }

net.createServer(sock => {
  sock.on('error', () => {});
  sock.setTimeout(10000, () => sock.destroy());
  let buf = Buffer.alloc(0);
  const onData = chunk => {
    buf = Buffer.concat([buf, chunk]);
    const i = buf.indexOf(10);
    if (i < 0) return buf.length > 4096 ? sock.destroy() : undefined;
    sock.removeListener('data', onData); sock.pause(); sock.setTimeout(0);
    let msg; try { msg = JSON.parse(buf.subarray(0, i).toString()); } catch { return sock.destroy(); }
    const rest = buf.subarray(i + 1);
    if (!tokenOk(msg.token)) return void sock.end(line({ t: 'error', error: 'Falscher Token' }));
    if (msg.t === 'control') control(sock, msg);
    else if (msg.t === 'data') data(sock, msg, rest);
    else sock.destroy();
  };
  sock.on('data', onData);
}).listen(cfg.controlPort, () => log(`Relay läuft auf Port ${cfg.controlPort} (Spielerports ${cfg.portMin}-${cfg.portMax})`));

function control(sock, { port }) {
  port = Number(port);
  const fail = error => void sock.end(line({ t: 'error', error }));
  if (!(port >= cfg.portMin && port <= cfg.portMax)) return fail(`Port ${port} nicht erlaubt (${cfg.portMin}-${cfg.portMax})`);
  if (tunnels.has(port)) return fail(`Port ${port} ist bereits belegt`);
  sock.setKeepAlive(true, 15000);

  const t = { pending: new Map() };
  t.server = net.createServer(player => {
    player.on('error', () => {}); player.pause();
    const id = crypto.randomBytes(8).toString('hex');
    t.pending.set(id, player);
    sock.write(line({ t: 'conn', id }));
    setTimeout(() => { if (t.pending.delete(id)) player.destroy(); }, 10000);
  });
  t.server.on('error', e => fail(`Port ${port}: ${e.code}`));
  t.server.listen(port, '0.0.0.0', () => {
    tunnels.set(port, t);
    sock.write(line({ t: 'ready', port }));
    log(`Tunnel offen auf Port ${port}`);
    sock.resume();
  });
  sock.on('close', () => {
    if (tunnels.get(port) === t) tunnels.delete(port);
    t.server.close(); t.pending.forEach(p => p.destroy());
    log(`Tunnel geschlossen (Port ${port})`);
  });
}

function data(sock, { id }, rest) {
  for (const t of tunnels.values()) {
    const player = t.pending.get(id);
    if (!player) continue;
    t.pending.delete(id);
    if (rest.length) player.write(rest);
    sock.pipe(player); player.pipe(sock);
    sock.on('close', () => player.destroy()); player.on('close', () => sock.destroy());
    sock.resume(); player.resume();
    return;
  }
  sock.destroy();
}
