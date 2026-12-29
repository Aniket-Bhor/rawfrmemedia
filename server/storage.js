import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DEFAULT_CONTENT_PATH = path.join(ROOT_DIR, 'data', 'defaultContent.json');

import {
  IS_VERCEL,
  KV_REST_API_URL as KV_URL,
  KV_REST_API_TOKEN as KV_TOKEN,
  BLOB_READ_WRITE_TOKEN as BLOB_TOKEN,
} from './config.js';
const DATA_DIR = IS_VERCEL ? '/tmp/rawfrmemedia-data' : path.join(ROOT_DIR, 'data');
const UPLOADS_DIR = IS_VERCEL ? '/tmp/rawfrmemedia-uploads' : path.join(ROOT_DIR, 'uploads');
const CONTENT_PATH = path.join(DATA_DIR, 'content.json');
const ENQUIRIES_PATH = path.join(DATA_DIR, 'enquiries.json');

const HAS_KV = Boolean(KV_URL && KV_TOKEN);

export { UPLOADS_DIR };

function deepMergeDefaults(target, defaults) {
  if (Array.isArray(defaults)) return Array.isArray(target) ? target : defaults;
  if (defaults && typeof defaults === 'object') {
    const out = { ...(target && typeof target === 'object' ? target : {}) };
    for (const key of Object.keys(defaults)) {
      if (!(key in out)) out[key] = defaults[key];
      else if (defaults[key] && typeof defaults[key] === 'object' && !Array.isArray(defaults[key])) {
        out[key] = deepMergeDefaults(out[key], defaults[key]);
      }
    }
    return out;
  }
  return target !== undefined ? target : defaults;
}

export async function getDefaultContent() {
  const raw = await fs.readFile(DEFAULT_CONTENT_PATH, 'utf-8');
  return JSON.parse(raw);
}

async function kvCommand(args) {
  const res = await fetch(KV_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${KV_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(args),
  });
  if (!res.ok) throw new Error('KV storage error');
  const data = await res.json();
  return data.result;
}

let initializedLocal = false;

async function ensureLocalFilesOnce() {
  if (initializedLocal) return;
  initializedLocal = true;
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  try {
    await fs.access(CONTENT_PATH);
  } catch {
    const defJson = await getDefaultContent();
    await fs.writeFile(CONTENT_PATH, JSON.stringify(defJson, null, 2), 'utf-8');
  }
  try {
    await fs.access(ENQUIRIES_PATH);
  } catch {
    await fs.writeFile(ENQUIRIES_PATH, '[]', 'utf-8');
  }
}

export async function getContentVersion() {
  if (HAS_KV) {
    const v = await kvCommand(['GET', 'rawfrmemedia:version']);
    return String(v || '1');
  }
  await ensureLocalFilesOnce();
  const stat = await fs.stat(CONTENT_PATH);
  return String(Math.floor(stat.mtimeMs));
}

export async function readContent() {
  const defJson = await getDefaultContent();
  if (HAS_KV) {
    const raw = await kvCommand(['GET', 'rawfrmemedia:content']);
    if (!raw) return defJson;
    return deepMergeDefaults(JSON.parse(raw), defJson);
  }
  await ensureLocalFilesOnce();
  const raw = await fs.readFile(CONTENT_PATH, 'utf-8');
  return deepMergeDefaults(JSON.parse(raw), defJson);
}

export async function writeContent(data) {
  const version = String(Date.now());
  if (HAS_KV) {
    await kvCommand(['SET', 'rawfrmemedia:content', JSON.stringify(data)]);
    await kvCommand(['SET', 'rawfrmemedia:version', version]);
    return version;
  }
  await ensureLocalFilesOnce();
  await fs.writeFile(CONTENT_PATH, JSON.stringify(data, null, 2), 'utf-8');
  return getContentVersion();
}

export async function readEnquiries() {
  if (HAS_KV) {
    const raw = await kvCommand(['GET', 'rawfrmemedia:enquiries']);
    return raw ? JSON.parse(raw) : [];
  }
  await ensureLocalFilesOnce();
  const raw = await fs.readFile(ENQUIRIES_PATH, 'utf-8');
  return JSON.parse(raw);
}

export async function writeEnquiries(list) {
  if (HAS_KV) {
    await kvCommand(['SET', 'rawfrmemedia:enquiries', JSON.stringify(list)]);
    return;
  }
  await ensureLocalFilesOnce();
  await fs.writeFile(ENQUIRIES_PATH, JSON.stringify(list, null, 2), 'utf-8');
}

export async function saveUploadedWebp(webpBuffer) {
  const filename = `img-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.webp`;

  if (BLOB_TOKEN) {
    const res = await fetch(`https://blob.vercel-storage.com/${filename}`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${BLOB_TOKEN}`,
        'Content-Type': 'image/webp',
        'x-api-version': '7',
      },
      body: webpBuffer,
    });
    if (!res.ok) throw new Error('Blob upload failed');
    const data = await res.json();
    return data.url;
  }

  if (IS_VERCEL) {
    return `data:image/webp;base64,${webpBuffer.toString('base64')}`;
  }

  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOADS_DIR, filename), webpBuffer);
  return `/uploads/${filename}`;
}
