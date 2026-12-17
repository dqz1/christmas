import { getStore } from '@netlify/blobs';

const ADMIN_KEY = process.env.ADMIN_KEY || '123456';
const DATA_KEY = 'wishes';

function json(status, payload) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}

function makeStore() {
  const siteID = process.env.BLOBS_SITE_ID || process.env.NETLIFY_SITE_ID || process.env.SITE_ID || '';
  const token = process.env.BLOBS_TOKEN || '';
  if (siteID && token) {
    return getStore({ name: 'xmas', consistency: 'strong', siteID, token });
  }
  return getStore({ name: 'xmas', consistency: 'strong' });
}

export default async function handler(req) {
  const url = new URL(req.url);
  const seg = url.pathname.split('/').filter(Boolean).pop() || '';

  if (seg === 'ping') return json(200, { ok: true });

  if (seg === 'diag') {
    const key = url.searchParams.get('key') || '';
    if (key !== ADMIN_KEY) return json(403, { ok: false });
    const names = Object.keys(process.env)
      .filter((k) => /BLOBS|NETLIFY_SITE|SITE_ID|LAMBDA/.test(k))
      .sort();
    return json(200, { ok: true, keys: names });
  }

  let store;
  try {
    store = makeStore();
  } catch (e) {
    return json(500, { ok: false, error: 'storage_unavailable' });
  }

  if (seg === 'wishes') {
    const key = url.searchParams.get('key') || '';
    if (key !== ADMIN_KEY) return json(403, { ok: false });
    try {
      if (req.method === 'DELETE') {
        await store.setJSON(DATA_KEY, []);
        return json(200, { ok: true });
      }
      const wishes = (await store.get(DATA_KEY, { type: 'json' })) || [];
      return json(200, { ok: true, wishes: Array.isArray(wishes) ? wishes : [] });
    } catch (e) {
      return json(500, { ok: false, error: 'storage_error' });
    }
  }

  if (seg === 'wish') {
    if (req.method !== 'POST') return json(405, { ok: false });
    let body = {};
    try {
      body = await req.json();
    } catch (e) {
      body = {};
    }
    const text = String(body.text || '').trim().slice(0, 300);
    if (!text) return json(400, { ok: false });
    try {
      const wishes = (await store.get(DATA_KEY, { type: 'json' })) || [];
      const arr = Array.isArray(wishes) ? wishes : [];
      arr.push({ text: text, time: Date.now() });
      await store.setJSON(DATA_KEY, arr);
      return json(200, { ok: true });
    } catch (e) {
      return json(500, { ok: false, error: 'storage_error' });
    }
  }

  return json(404, { ok: false });
}

export const config = {
  path: '/api/*'
};