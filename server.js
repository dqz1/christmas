'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const PORT = process.env.PORT || 3000;
const ADMIN_KEY = process.env.ADMIN_KEY || '123456';
const ROOT = __dirname;
const DATA = path.join(ROOT, 'wishes.json');

const UPSTASH_URL = (process.env.UPSTASH_REDIS_REST_URL || '').replace(/\/+$/, '');
const UPSTASH_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || '';
const useCloudStore = Boolean(UPSTASH_URL && UPSTASH_TOKEN);
const WISHES_KEY = 'xmas:wishes';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.wav': 'audio/wav',
  '.mp3': 'audio/mpeg'
};

function readWishesFile() {
  try {
    const arr = JSON.parse(fs.readFileSync(DATA, 'utf8'));
    return Array.isArray(arr) ? arr : [];
  } catch (e) {
    return [];
  }
}

function writeWishesFile(arr) {
  try {
    fs.writeFileSync(DATA, JSON.stringify(arr, null, 2), 'utf8');
  } catch (e) {
    console.error('写入本地文件失败:', e.message);
  }
}

async function cloudCommand(command) {
  const res = await fetch(UPSTASH_URL, {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + UPSTASH_TOKEN,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(command)
  });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const data = await res.json();
  if (data.error) throw new Error(data.error);
  return data.result;
}

async function loadWishes() {
  if (useCloudStore) {
    try {
      const raw = await cloudCommand(['GET', WISHES_KEY]);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) return arr;
    } catch (e) {
      console.error('读取云端愿望失败，改用本地文件:', e.message);
    }
  }
  return readWishesFile();
}

async function saveWishes(arr) {
  if (useCloudStore) {
    try {
      await cloudCommand(['SET', WISHES_KEY, JSON.stringify(arr)]);
      return;
    } catch (e) {
      console.error('写入云端愿望失败，改用本地文件:', e.message);
    }
  }
  writeWishesFile(arr);
}

function sendJSON(res, code, obj) {
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(obj));
}

function readBody(req, limit) {
  return new Promise((resolve) => {
    let body = '';
    let done = false;
    req.on('data', (chunk) => {
      if (done) return;
      body += chunk;
      if (body.length > limit) {
        done = true;
        try { req.destroy(); } catch (e) {}
        resolve('');
      }
    });
    req.on('end', () => {
      if (!done) resolve(body);
    });
    req.on('error', () => {
      if (!done) {
        done = true;
        resolve('');
      }
    });
  });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    let pathname;
    try {
      pathname = decodeURIComponent(url.pathname);
    } catch (e) {
      return sendJSON(res, 400, { ok: false });
    }

    if (pathname === '/api/ping') return sendJSON(res, 200, { ok: true });

    if (pathname === '/api/wishes') {
      if (url.searchParams.get('key') !== ADMIN_KEY) return sendJSON(res, 403, { ok: false });
      if (req.method === 'DELETE') {
        await saveWishes([]);
        return sendJSON(res, 200, { ok: true });
      }
      const wishes = await loadWishes();
      return sendJSON(res, 200, { ok: true, wishes: wishes });
    }

    if (pathname === '/api/wish' && req.method === 'POST') {
      const body = await readBody(req, 20000);
      let text = '';
      try {
        text = String(JSON.parse(body).text || '').trim();
      } catch (e) {}
      text = text.slice(0, 300);
      if (!text) return sendJSON(res, 400, { ok: false });
      const arr = await loadWishes();
      arr.push({ text: text, time: Date.now() });
      await saveWishes(arr);
      return sendJSON(res, 200, { ok: true });
    }

    const rel = pathname === '/' ? '/index.html' : pathname;
    const file = path.normalize(path.join(ROOT, rel));
    if (file !== ROOT && !file.startsWith(ROOT + path.sep)) {
      res.writeHead(403);
      return res.end('Forbidden');
    }
    fs.readFile(file, (err, buf) => {
      if (err) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('Not found');
      }
      res.writeHead(200, {
        'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
        'Cache-Control': 'no-cache'
      });
      res.end(buf);
    });
  } catch (e) {
    console.error(e);
    if (!res.headersSent) sendJSON(res, 500, { ok: false });
  }
});

server.listen(PORT, () => {
  const lines = [];
  const ifaces = os.networkInterfaces();
  for (const name of Object.keys(ifaces)) {
    for (const net of ifaces[name] || []) {
      if (net.family === 'IPv4' && !net.internal) lines.push(net.address);
    }
  }
  console.log('');
  console.log('圣诞树网页已启动');
  console.log('  本机访问:   http://localhost:' + PORT);
  lines.forEach((ip) => console.log('  局域网访问: http://' + ip + ':' + PORT));
  console.log('  愿望存储:   ' + (useCloudStore ? '云端数据库 (Upstash)' : '本地文件 wishes.json'));
  console.log('  管理员入口: 页面左下角的小星星，或按 Ctrl+Shift+A');
  console.log('');
});