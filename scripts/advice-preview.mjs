import { Buffer } from 'node:buffer';
import { timingSafeEqual } from 'node:crypto';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const demo = process.env.EXPO_PUBLIC_TASLE_DEMO === 'true';
const port = Number(process.env.PORT || (demo ? 8086 : 8084));
const mentorCode = process.env.TASLE_MENTOR_CODE;
if (!mentorCode || mentorCode.length < 12 || mentorCode.length > 128) {
  throw new Error('Set TASLE_MENTOR_CODE to a private code between 12 and 128 characters.');
}

const root = resolve(demo ? '.expo/demo-dist' : 'dist');
const dataDirectory = resolve('.tasle-data', demo ? 'demo' : '.');
await mkdir(dataDirectory, { recursive: true });
const db = new DatabaseSync(resolve(dataDirectory, 'mentor-advice.sqlite'));
db.exec(`
  CREATE TABLE IF NOT EXISTS advice (
    id INTEGER PRIMARY KEY,
    body TEXT NOT NULL,
    created_at TEXT NOT NULL
  )
`);
const recent = db.prepare('SELECT id, body, created_at AS createdAt FROM advice ORDER BY id DESC LIMIT 50');
const insert = db.prepare('INSERT INTO advice (body, created_at) VALUES (?, ?)');

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.json': 'application/json',
};

function json(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

async function handle(req, res) {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  if (pathname === '/api/advice') {
    if (req.method === 'GET') return json(res, 200, recent.all());
    if (req.method !== 'POST') return json(res, 405, { error: 'Method unavailable.' });

    const supplied = Buffer.from(req.headers['x-mentor-code'] || '');
    const expected = Buffer.from(mentorCode);
    if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
      return json(res, 403, { error: 'That mentor access code did not match.' });
    }

    let input = '';
    req.setEncoding('utf8');
    for await (const chunk of req) {
      input += chunk;
      if (Buffer.byteLength(input) > 16384) {
        return json(res, 413, { error: 'Advice is too long.' });
      }
    }

    let body;
    try {
      const payload = JSON.parse(input);
      body = typeof payload?.body === 'string' ? payload.body.trim() : '';
    } catch {
      return json(res, 400, { error: 'Invalid advice.' });
    }
    if (!body || body.length > 1200) {
      return json(res, 400, { error: 'Enter advice between 1 and 1,200 characters.' });
    }

    const createdAt = new Date().toISOString();
    const result = insert.run(body, createdAt);
    return json(res, 201, { id: Number(result.lastInsertRowid), body, createdAt });
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return json(res, 405, { error: 'Method unavailable.' });
  }
  const file = resolve(root, pathname === '/' ? 'index.html' : `.${pathname}`);
  if (!file.startsWith(root + sep)) return json(res, 404, { error: 'Page unavailable.' });
  let contents;
  try {
    contents = await readFile(file);
  } catch (error) {
    if (error.code !== 'ENOENT' && error.code !== 'EISDIR') throw error;
    return json(res, 404, { error: 'Page unavailable.' });
  }
  res.writeHead(200, { 'Content-Type': mime[extname(file)] || 'application/octet-stream' });
  res.end(req.method === 'HEAD' ? undefined : contents);
}

function listen(host) {
  const server = createServer((req, res) => {
    handle(req, res).catch(error => {
      console.error(error);
      if (!res.headersSent) json(res, 500, { error: 'Tasle could not complete the request.' });
      else res.destroy();
    });
  });
  server.on('error', error => {
    if (host === '::1' && error.code === 'EADDRNOTAVAIL') return;
    throw error;
  });
  server.listen(port, host);
}
listen('127.0.0.1');
listen('::1');
console.log(`Tasle preview at http://localhost:${port}`);
