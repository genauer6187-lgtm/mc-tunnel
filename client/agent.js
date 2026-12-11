#!/usr/bin/env node
// Client: läuft neben deinem Minecraft-Server, baut den Tunnel zum Relay auf und bringt ein Dashboard mit.
const net = require('net'), http = require('http'), fs = require('fs'), path = require('path');

const os = require('os');
// Als fertige .exe liegt die Config unter %APPDATA%\MC-Tunnel, sonst neben dem Projekt
const CFG = process.pkg
  ? path.join(process.env.APPDATA || path.join(os.homedir(), '.config'), 'MC-Tunnel', 'client.config.json')
  : path.join(__dirname, '..', 'client.config.json');
if (process.pkg) fs.mkdirSync(path.dirname(CFG), { recursive: true });
const defaults = { relayHost: '', relayPort: 7000, token: '', localHost: '127.0.0.1', localPort: 25565,
  remotePort: 25565, dashboardPort: 8080, autoStart: false };
const load = () => { try { return { ...defaults, ...JSON.parse(fs.readFileSync(CFG, 'utf8')) }; } catch { return { ...defaults }; } };
let cfg = load();

const st = { status: 'stopped', message: '', players: 0, total: 0, logs: [] };
const log = m => { st.logs.push({ t: new Date().toLocaleTimeString('de-DE'), m }); if (st.logs.length > 100) st.logs.shift(); console.log(m); };
let ctrl = null, want = false, timer = null;
const line = o => JSON.stringify(o) + '\n';

function start() { stop(true); want = true; log('Tunnel wird gestartet …'); connect(); }
function stop(silent) {
  want = false; clearTimeout(timer);
  if (ctrl) { const c = ctrl; ctrl = null; c.destroy(); }
  st.status = 'stopped'; st.message = '';
  if (!silent) log('Tunnel gestoppt');
}
function connect() {
  if (!cfg.relayHost || !cfg.token) { st.status = 'error'; st.message = 'Relay-Adresse und Token fehlen'; want = false; return; }
  st.status = 'connecting';
  const s = ctrl = net.connect(cfg.relayPort, cfg.relayHost);
  s.setKeepAlive(true, 15000);
  let buf = '';
  s.on('connect', () => s.write(line({ t: 'control', token: cfg.token, port: cfg.remotePort })));
  s.on('data', d => {
    buf += d; let i;
    while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 1); try { handle(JSON.parse(l)); } catch {} }
  });
  s.on('error', e => { st.message = 'Relay nicht erreichbar: ' + (e.code || e.message); });
  s.on('close', () => {
    if (ctrl !== s) return; ctrl = null;
    if (want) { st.status = 'connecting'; timer = setTimeout(connect, 3000); }
  });
}
function handle(m) {
  if (m.t === 'ready') { st.status = 'online'; st.message = ''; log(`Tunnel online: ${cfg.relayHost}:${m.port}`); }
  else if (m.t === 'error') { st.status = 'error'; st.message = m.error; want = false; log('Fehler: ' + m.error); }
  else if (m.t === 'conn') pipeData(m.id);
}
function pipeData(id) {
  const local = net.connect(cfg.localPort, cfg.localHost); let relay, up = false;
  local.on('error', e => { log(`Minecraft-Server nicht erreichbar (${cfg.localHost}:${cfg.localPort}): ${e.code || e.message}`); relay && relay.destroy(); });
  local.on('connect', () => {
    relay = net.connect(cfg.relayPort, cfg.relayHost);
    relay.on('error', () => local.destroy());
    relay.on('connect', () => {
      relay.write(line({ t: 'data', token: cfg.token, id }));
      relay.pipe(local); local.pipe(relay);
      up = true; st.players++; st.total++;
    });
    relay.on('close', () => local.destroy());
  });
  local.on('close', () => { if (up) { up = false; st.players--; } relay && relay.destroy(); });
}

// ---------- Dashboard ----------
const num = (v, d) => { v = parseInt(v, 10); return v > 0 && v < 65536 ? v : d; };
http.createServer((req, res) => {
  const json = (o, c = 200) => { res.writeHead(c, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
  if (req.method === 'GET' && req.url === '/') {
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    return res.end(fs.readFileSync(path.join(__dirname, 'ui.html')));
  }
  if (req.method === 'GET' && req.url === '/api/state') return json({ ...st, cfg, address: cfg.relayHost ? `${cfg.relayHost}:${cfg.remotePort}` : '' });
  if (req.method !== 'POST' || !req.headers['x-tunnel']) return json({ error: 'nope' }, 403);
  let body = ''; req.on('data', d => { body += d; if (body.length > 1e5) req.destroy(); });
  req.on('end', () => {
    if (req.url === '/api/start') start();
    else if (req.url === '/api/stop') stop();
    else if (req.url === '/api/config') {
      let b = {}; try { b = JSON.parse(body); } catch {}
      cfg = { ...cfg, relayHost: String(b.relayHost || '').trim(), token: String(b.token || '').trim(),
        localHost: String(b.localHost || '127.0.0.1').trim(), relayPort: num(b.relayPort, 7000),
        localPort: num(b.localPort, 25565), remotePort: num(b.remotePort, 25565), autoStart: !!b.autoStart };
      fs.writeFileSync(CFG, JSON.stringify(cfg, null, 2)); log('Einstellungen gespeichert');
      if (want) start();
    } else return json({ error: 'nope' }, 404);
    json({ ok: true });
  });
}).listen(cfg.dashboardPort, '127.0.0.1', () => {
  console.log(`\n  ⛏️  Dashboard: http://localhost:${cfg.dashboardPort}\n`);
  if (cfg.autoStart && cfg.relayHost && cfg.token) start();
  if (process.pkg && process.platform === 'win32') require('child_process').exec(`start "" http://localhost:${cfg.dashboardPort}`);
});
