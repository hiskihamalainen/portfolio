import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const files = {
  '/': ['index.html', 'text/html'],
  '/app.js': ['app.js', 'text/javascript'],
  '/check.js': ['check.js', 'text/javascript'],
  '/pwned.js': ['pwned.js', 'text/javascript'],
  '/generate.js': ['generate.js', 'text/javascript'],
  '/style.css': ['style.css', 'text/css'],
};

createServer(async (req, res) => {
  const file = files[req.url];
  if (!file) return res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': `${file[1]}; charset=utf-8` });
  res.end(await readFile(new URL(`./src/${file[0]}`, import.meta.url)));
}).listen(3000, '127.0.0.1', () => console.log('http://localhost:3000'));
