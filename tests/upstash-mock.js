const http = require('node:http');
const counters = new Map();
const cache = new Map();

const server = http.createServer((req, res) => {
  let body = '';
  req.on('data', (c) => (body += c));
  req.on('end', () => {
    res.setHeader('Content-Type', 'application/json');
    try {
      const args = JSON.parse(body);
      const command = String(args[0]).toUpperCase();
      let result = null;
      if (command === 'EVAL') {
        const key = args[3],
          ttl = Number(args[4]),
          now = Date.now();
        let item = counters.get(key);
        if (!item || item.expires < now) {
          item = { count: 0, expires: now + ttl * 1000 };
          counters.set(key, item);
        }
        item.count++;
        result = [item.count, Math.max(0, Math.ceil((item.expires - now) / 1000))];
      } else if (command === 'GET') {
        const item = cache.get(args[1]);
        if (item && (!item.expires || item.expires > Date.now())) result = item.value;
        else {
          cache.delete(args[1]);
          result = null;
        }
      } else if (command === 'SETEX') {
        cache.set(args[1], { value: args[3], expires: Date.now() + Number(args[2]) * 1000 });
        result = 'OK';
      } else if (command === 'DEL') {
        let deleted = 0;
        for (const k of args.slice(1)) {
          if (cache.delete(k)) deleted++;
        }
        result = deleted;
      } else if (command === 'INCR') {
        const key = args[1];
        const existing = cache.get(key);
        const cur = existing ? Number(existing.value || 0) : 0;
        const next = cur + 1;
        cache.set(key, { value: String(next), expires: 0 });
        result = next;
      } else if (command === 'PING') {
        result = 'PONG';
      } else {
        res.writeHead(400);
        res.end(JSON.stringify({ error: 'unsupported command' }));
        return;
      }
      res.end(JSON.stringify({ result }));
    } catch {
      res.writeHead(400);
      res.end(JSON.stringify({ error: 'invalid request' }));
    }
  });
});

server.listen(Number(process.env.UPSTASH_MOCK_PORT || 8079), '127.0.0.1');

