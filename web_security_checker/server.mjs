import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { scan } from './src/scan.js';
import { UserError } from './src/guard.js';

const PORT = 3000;
const files = {
  '/': ['index.html', 'text/html'],
  '/app.js': ['app.js', 'text/javascript'],
  '/style.css': ['style.css', 'text/css'],
};
const hosts = new Set([`localhost:${PORT}`, `127.0.0.1:${PORT}`]);

createServer(async (req, res) => {
  const send = (status, type, body) => {
    res.writeHead(status, {
      'Content-Type': `${type}; charset=utf-8`,
      'Content-Security-Policy': "default-src 'self'; frame-ancestors 'none'",
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
    });
    res.end(body);
  };
  const json = (status, data) => send(status, 'application/json', JSON.stringify(data));

  // Rejects DNS rebinding against this local server.
  if (!hosts.has(req.headers.host)) return send(403, 'text/plain', 'Forbidden');

  if (req.method === 'POST' && req.url === '/api/scan') {
    // A JSON content type forces a CORS preflight for other sites.
    if (!req.headers['content-type']?.startsWith('application/json')) return json(415, { error: 'Send JSON.' });
    try {
      let body = '';
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 4096) return json(413, { error: 'Request too large.' });
      }
      let data;
      try { data = JSON.parse(body); } catch { return json(400, { error: 'Invalid JSON.' }); }
      return json(200, await scan(data?.url));
    } catch (error) {
      const known = error instanceof UserError;
      return json(known ? 400 : 500, { error: known ? error.message : 'The scan failed.' });
    }
  }

  const file = req.method === 'GET' && Object.hasOwn(files, req.url) && files[req.url];
  if (!file) return send(404, 'text/plain', 'Not found');
  send(200, file[1], await readFile(new URL(`./public/${file[0]}`, import.meta.url)));
}).listen(PORT, '127.0.0.1', () => console.log(`http://localhost:${PORT}`));
