// A tiny stand-in for Supabase Realtime, enough to test src/js/realtime.js end to end:
// WebSocket handshake + frames (RFC 6455), Phoenix join/heartbeat replies, broadcast fan-out.
import http from 'node:http';
import crypto from 'node:crypto';

const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';

function frame(text) {
  const data = Buffer.from(text);
  const len = data.length;
  const head = len < 126 ? Buffer.from([0x81, len]) : len < 65536 ? Buffer.from([0x81, 126, len >> 8, len & 255]) : null;
  if (!head) throw new Error('frame too big for mock');
  return Buffer.concat([head, data]);
}

export function startMockRealtime() {
  const clients = new Set();
  const seen = { urls: [], joins: [], messages: [] };
  const server = http.createServer((req, res) => { res.writeHead(404); res.end(); });

  server.on('upgrade', (req, socket) => {
    seen.urls.push(req.url);
    const accept = crypto.createHash('sha1').update(req.headers['sec-websocket-key'] + GUID).digest('base64');
    socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`);
    const client = { socket, topic: null, buf: Buffer.alloc(0) };
    clients.add(client);
    const send = (obj) => { try { socket.write(frame(JSON.stringify(obj))); } catch { /* closed */ } };

    socket.on('data', (chunk) => {
      client.buf = Buffer.concat([client.buf, chunk]);
      for (;;) {
        const b = client.buf;
        if (b.length < 2) return;
        const opcode = b[0] & 15;
        let len = b[1] & 127;
        let off = 2;
        if (len === 126) { if (b.length < 4) return; len = b.readUInt16BE(2); off = 4; }
        else if (len === 127) { if (b.length < 10) return; len = Number(b.readBigUInt64BE(2)); off = 10; }
        const masked = (b[1] & 128) !== 0;
        const total = off + (masked ? 4 : 0) + len;
        if (b.length < total) return;
        const mask = masked ? b.subarray(off, off + 4) : null;
        const payload = Buffer.from(b.subarray(off + (masked ? 4 : 0), total));
        if (mask) for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i % 4];
        client.buf = b.subarray(total);
        if (opcode === 8) { socket.end(); return; }
        if (opcode !== 1) continue;
        const m = JSON.parse(payload.toString('utf8'));
        seen.messages.push(m);
        if (m.event === 'phx_join') {
          client.topic = m.topic;
          seen.joins.push(m);
          send({ topic: m.topic, event: 'phx_reply', payload: { status: 'ok', response: {} }, ref: m.ref, join_ref: m.join_ref });
        } else if (m.event === 'heartbeat') {
          send({ topic: 'phoenix', event: 'phx_reply', payload: { status: 'ok', response: {} }, ref: m.ref });
        } else if (m.event === 'broadcast') {
          for (const other of clients) {
            if (other !== client && other.topic === m.topic) {
              try { other.socket.write(frame(JSON.stringify({ topic: m.topic, event: 'broadcast', payload: m.payload, ref: null }))); } catch { /* closed */ }
            }
          }
        }
      }
    });
    socket.on('close', () => clients.delete(client));
    socket.on('error', () => clients.delete(client));
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({
        url: `http://127.0.0.1:${port}`,
        seen,
        // Push a raw broadcast to every client, as if a (possibly hostile) peer sent it.
        inject(topic, event, payload) {
          for (const c of clients) if (c.topic === topic) c.socket.write(frame(JSON.stringify({ topic, event: 'broadcast', payload: { type: 'broadcast', event, payload }, ref: null })));
        },
        close: () => new Promise((r) => { for (const c of clients) c.socket.destroy(); server.close(r); }),
      });
    });
  });
}
