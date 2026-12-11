#!/usr/bin/env python3
"""MC Tunnel Relay – läuft auf dem Server mit öffentlicher IP (nur Python-Standardbibliothek)."""
import asyncio, hmac, json, os, secrets, socket, time

HERE = os.path.dirname(os.path.abspath(__file__))
cfg = {"controlPort": 7000, "token": "change-me", "portMin": 25565, "portMax": 25575}
for p in (os.environ.get("RELAY_CONFIG"), "/etc/mc-tunnel/relay.json",
          os.path.join(os.getcwd(), "relay.config.json"), os.path.join(HERE, "..", "relay.config.json")):
    if p and os.path.isfile(p):
        with open(p, encoding="utf-8") as f:
            cfg.update(json.load(f))
        break
if os.environ.get("TUNNEL_TOKEN"):
    cfg["token"] = os.environ["TUNNEL_TOKEN"]
if cfg["token"] == "change-me":
    print("WARNUNG: Standard-Token aktiv! Bitte TUNNEL_TOKEN setzen.", flush=True)

def log(*a): print(time.strftime("%H:%M:%S"), *a, flush=True)
def line(o): return (json.dumps(o) + "\n").encode()
def token_ok(t): return isinstance(t, str) and hmac.compare_digest(t.encode(), cfg["token"].encode())

tunnels = {}  # port -> pending {id: (player_reader, player_writer, future)}

async def pipe(r, w):
    try:
        while True:
            d = await r.read(65536)
            if not d: break
            w.write(d); await w.drain()
    except Exception:
        pass
    finally:
        try: w.close()
        except Exception: pass

async def handle(reader, writer):
    try:
        msg = json.loads(await asyncio.wait_for(reader.readline(), 10))
    except Exception:
        return writer.close()
    if not token_ok(msg.get("token")):
        writer.write(line({"t": "error", "error": "Falscher Token"}))
        try: await writer.drain()
        except Exception: pass
        return writer.close()
    if msg.get("t") == "control": await control(reader, writer, msg)
    elif msg.get("t") == "data": await data(reader, writer, msg)
    else: writer.close()

async def control(reader, writer, msg):
    async def fail(text):
        writer.write(line({"t": "error", "error": text}))
        try: await writer.drain()
        except Exception: pass
        writer.close()
    try: port = int(msg.get("port"))
    except (TypeError, ValueError): port = 0
    if not cfg["portMin"] <= port <= cfg["portMax"]:
        return await fail(f"Port {port} nicht erlaubt ({cfg['portMin']}-{cfg['portMax']})")
    if port in tunnels:
        return await fail(f"Port {port} ist bereits belegt")
    sock = writer.get_extra_info("socket")
    if sock: sock.setsockopt(socket.SOL_SOCKET, socket.SO_KEEPALIVE, 1)

    pending = {}
    async def on_player(pr, pw):
        pid = secrets.token_hex(8)
        fut = asyncio.get_running_loop().create_future()
        pending[pid] = (pr, pw, fut)
        try:
            writer.write(line({"t": "conn", "id": pid}))
            await asyncio.wait_for(fut, 10)
        except Exception:
            pending.pop(pid, None); pw.close()

    try:
        server = await asyncio.start_server(on_player, "0.0.0.0", port)
    except OSError as e:
        return await fail(f"Port {port}: {e.strerror}")
    tunnels[port] = pending
    writer.write(line({"t": "ready", "port": port}))
    log(f"Tunnel offen auf Port {port}")
    try:
        while True:
            try:
                if not await asyncio.wait_for(reader.read(1024), 20): break
            except asyncio.TimeoutError:
                writer.write(line({"t": "ping"})); await writer.drain()
    except Exception:
        pass
    finally:
        server.close(); tunnels.pop(port, None)
        for _, pw, _ in list(pending.values()): pw.close()
        writer.close()
        log(f"Tunnel geschlossen (Port {port})")

async def data(reader, writer, msg):
    for pending in tunnels.values():
        entry = pending.pop(msg.get("id"), None)
        if entry:
            pr, pw, fut = entry
            if not fut.done(): fut.set_result(True)
            await asyncio.gather(pipe(pr, writer), pipe(reader, pw))
            return
    writer.close()

async def main():
    server = await asyncio.start_server(handle, "0.0.0.0", cfg["controlPort"])
    log(f"Relay läuft auf Port {cfg['controlPort']} (Spielerports {cfg['portMin']}-{cfg['portMax']})")
    async with server:
        await server.serve_forever()

if __name__ == "__main__":
    asyncio.run(main())
