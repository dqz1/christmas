'use strict';

const { getStore } = require('@netlify/blobs');

const ADMIN_KEY = process.env.ADMIN_KEY || '123456';
const DATA_KEY = 'wishes';

function json(statusCode, payload) {
  return {
    statusCode: statusCode,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    },
    body: JSON.stringify(payload)
  };
}

function lastSegment(value) {
  if (!value) return '';
  const clean = String(value).split('?')[0].replace(/\/+$/, '');
  return clean.slice(clean.lastIndexOf('/') + 1);
}

function requestSegment(event) {
  const seg = lastSegment(event.path);
  if (seg) return seg;
  try {
    return lastSegment(new URL(event.rawUrl).pathname);
  } catch (e) {
    return '';
  }
}

async function readWishes(store) {
  let wishes = [];
  try {
    wishes = (await store.get(DATA_KEY, { type: 'json' })) || [];
  } catch (e) {
    wishes = [];
  }
  return Array.isArray(wishes) ? wishes : [];
}

exports.handler = async function (event) {
  let store;
  try {
    store = getStore({ name: 'xmas', consistency: 'strong' });
  } catch (e) {
    store = getStore('xmas');
  }
  const seg = requestSegment(event);
  const method = (event.httpMethod || 'GET').toUpperCase();

  if (seg === 'ping') {
    return json(200, { ok: true });
  }

  if (seg === 'wishes') {
    const key = (event.queryStringParameters && event.queryStringParameters.key) || '';
    if (key !== ADMIN_KEY) return json(403, { ok: false });
    if (method === 'DELETE') {
      await store.setJSON(DATA_KEY, []);
      return json(200, { ok: true });
    }
    const wishes = await readWishes(store);
    return json(200, { ok: true, wishes: wishes });
  }

  if (seg === 'wish') {
    if (method !== 'POST') return json(405, { ok: false });
    let body = {};
    try {
      body = JSON.parse(event.body || '{}');
    } catch (e) {
      body = {};
    }
    const text = String(body.text || '').trim().slice(0, 300);
    if (!text) return json(400, { ok: false });
    const wishes = await readWishes(store);
    wishes.push({ text: text, time: Date.now() });
    await store.setJSON(DATA_KEY, wishes);
    return json(200, { ok: true });
  }

  return json(404, { ok: false });
};