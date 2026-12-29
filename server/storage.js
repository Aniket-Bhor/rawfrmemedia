import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getDatabase } from 'firebase-admin/database';
import { getStorage } from 'firebase-admin/storage';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  FIREBASE_SERVICE_ACCOUNT,
  FIREBASE_DATABASE_URL,
  STORAGE_BUCKET,
  IS_VERCEL,
} from './config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const SEED_CONTENT_PATH = path.join(ROOT_DIR, 'data', 'content.json');
const DEFAULT_CONTENT_PATH = path.join(ROOT_DIR, 'data', 'defaultContent.json');
const UPLOADS_DIR = path.join(ROOT_DIR, 'uploads');

export { UPLOADS_DIR };

const CONTENT_KEYS = [
  'sectionOrder',
  'settings',
  'theme',
  'effects',
  'navbar',
  'hero',
  'about',
  'services',
  'whyChooseUs',
  'portfolio',
  'process',
  'reviews',
  'stats',
  'faq',
  'cta',
  'footer',
  'legal',
];

let rtdb = null;
let bucket = null;
let cachedContent = null;
let cachedVersion = 1;
let initPromise = null;

if (FIREBASE_SERVICE_ACCOUNT) {
  if (getApps().length === 0) {
    initializeApp({
      credential: cert(FIREBASE_SERVICE_ACCOUNT),
      databaseURL: FIREBASE_DATABASE_URL,
      ...(STORAGE_BUCKET ? { storageBucket: STORAGE_BUCKET } : {}),
    });
  }
  rtdb = getDatabase();
  if (STORAGE_BUCKET) {
    bucket = getStorage().bucket(STORAGE_BUCKET);
  }
}

export function isFirebaseReady() {
  return Boolean(rtdb);
}

export async function getDefaultContent() {
  const raw = await fs.readFile(DEFAULT_CONTENT_PATH, 'utf-8');
  return JSON.parse(raw);
}

async function getSeedContent() {
  try {
    const raw = await fs.readFile(SEED_CONTENT_PATH, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return getDefaultContent();
  }
}

async function initStorage() {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    const defJson = await getDefaultContent();

    if (!rtdb) {
      cachedContent = await getSeedContent();
      cachedVersion = 1;
      return;
    }

    const contentSnap = await rtdb.ref('content').once('value');
    if (!contentSnap.exists()) {
      const seed = await getSeedContent();
      const initialContent = {};
      for (const key of CONTENT_KEYS) {
        initialContent[key] = seed[key] !== undefined ? seed[key] : defJson[key];
      }
      await rtdb.ref('content').set(initialContent);
      await rtdb.ref('meta/version').set(1);
      cachedContent = { ...defJson, ...initialContent };
      cachedVersion = 1;
    } else {
      cachedContent = { ...defJson, ...(contentSnap.val() || {}) };
      const verSnap = await rtdb.ref('meta/version').once('value');
      cachedVersion = verSnap.exists() ? Number(verSnap.val() || 1) : 1;
      if (!verSnap.exists()) {
        await rtdb.ref('meta/version').set(cachedVersion);
      }
    }

    // Keep in-memory cache synced with Realtime Database changes
    rtdb.ref('content').on(
      'value',
      (snap) => {
        if (snap.exists()) {
          cachedContent = { ...defJson, ...(snap.val() || {}) };
        }
      },
      (err) => console.error('RTDB content listener error:', err.message)
    );

    rtdb.ref('meta/version').on(
      'value',
      (snap) => {
        if (snap.exists()) {
          cachedVersion = Number(snap.val() || cachedVersion);
        }
      },
      (err) => console.error('RTDB version listener error:', err.message)
    );
  })().catch((err) => {
    initPromise = null;
    throw err;
  });

  return initPromise;
}

export async function getContentVersion() {
  await initStorage();
  return String(cachedVersion);
}

export async function readContent() {
  await initStorage();
  return cachedContent;
}

export async function writeContent(data) {
  await initStorage();
  if (!rtdb) {
    throw new Error('Realtime DB write failed: missing Firebase service account');
  }
  try {
    const updates = {};
    for (const key of CONTENT_KEYS) {
      if (data[key] !== undefined && JSON.stringify(data[key]) !== JSON.stringify(cachedContent?.[key])) {
        updates[`content/${key}`] = data[key];
      }
    }
    const nextVersion = cachedVersion + 1;
    updates['meta/version'] = nextVersion;
    await rtdb.ref().update(updates);

    cachedContent = { ...cachedContent, ...data };
    cachedVersion = nextVersion;
    return String(cachedVersion);
  } catch (err) {
    throw new Error(`Realtime DB write failed: ${err.message}`);
  }
}

export async function writeSection(section, value) {
  await initStorage();
  if (!rtdb) {
    throw new Error('Realtime DB write failed: missing Firebase service account');
  }
  try {
    const nextVersion = cachedVersion + 1;
    await rtdb.ref().update({
      [`content/${section}`]: value,
      'meta/version': nextVersion,
    });

    if (cachedContent) cachedContent[section] = value;
    cachedVersion = nextVersion;
    return String(cachedVersion);
  } catch (err) {
    throw new Error(`Realtime DB write failed: ${err.message}`);
  }
}

export async function readEnquiries() {
  await initStorage();
  if (!rtdb) return [];
  try {
    const snap = await rtdb.ref('enquiries').once('value');
    if (!snap.exists()) return [];
    const obj = snap.val() || {};
    return Object.entries(obj)
      .map(([id, val]) => ({ id, ...val }))
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  } catch (err) {
    throw new Error(`Realtime DB read failed: ${err.message}`);
  }
}

export async function addEnquiry(entry) {
  await initStorage();
  if (!rtdb) {
    throw new Error('Realtime DB write failed: missing Firebase service account');
  }
  try {
    const { id, ...rest } = entry;
    await rtdb.ref(`enquiries/${id}`).set(rest);
  } catch (err) {
    throw new Error(`Realtime DB write failed: ${err.message}`);
  }
}

export async function updateEnquiryRead(id, read) {
  await initStorage();
  if (!rtdb) {
    throw new Error('Realtime DB write failed: missing Firebase service account');
  }
  const ref = rtdb.ref(`enquiries/${id}`);
  const snap = await ref.once('value');
  if (!snap.exists()) return null;
  await ref.update({ read: Boolean(read) });
  return { id, ...snap.val(), read: Boolean(read) };
}

export async function deleteEnquiry(id) {
  await initStorage();
  if (!rtdb) {
    throw new Error('Realtime DB write failed: missing Firebase service account');
  }
  await rtdb.ref(`enquiries/${id}`).remove();
}

export async function saveUploadedWebp(webpBuffer) {
  const filename = `img-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.webp`;

  if (bucket) {
    const file = bucket.file(`uploads/${filename}`);
    await file.save(webpBuffer, {
      metadata: { contentType: 'image/webp' },
      resumable: false,
    });
    await file.makePublic();
    return `https://storage.googleapis.com/${STORAGE_BUCKET}/uploads/${filename}`;
  }

  if (IS_VERCEL) {
    return `data:image/webp;base64,${webpBuffer.toString('base64')}`;
  }

  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOADS_DIR, filename), webpBuffer);
  return `/uploads/${filename}`;
}
