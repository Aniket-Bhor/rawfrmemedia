import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  FIREBASE_SERVICE_ACCOUNT,
  FIREBASE_DATABASE_URL,
  STORAGE_BUCKET,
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

let db = null;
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
  db = getFirestore();
  if (STORAGE_BUCKET) {
    bucket = getStorage().bucket(STORAGE_BUCKET);
  }
}

export function isFirebaseReady() {
  return Boolean(db);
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

function unwrapSectionDoc(key, data) {
  if (!data) return undefined;
  if (key === 'sectionOrder') return Array.isArray(data.order) ? data.order : data;
  return data;
}

function wrapSectionDoc(key, value) {
  if (key === 'sectionOrder') return { order: Array.isArray(value) ? value : [] };
  return value && typeof value === 'object' ? value : {};
}

async function initStorage() {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    const defJson = await getDefaultContent();

    if (!db) {
      // Fallback read-only seed in memory if service account key is not yet placed
      cachedContent = await getSeedContent();
      cachedVersion = 1;
      return;
    }

    const contentSnap = await db.collection('content').get();
    if (contentSnap.empty) {
      const seed = await getSeedContent();
      const batch = db.batch();
      for (const key of CONTENT_KEYS) {
        const val = seed[key] !== undefined ? seed[key] : defJson[key];
        batch.set(db.collection('content').doc(key), wrapSectionDoc(key, val));
      }
      batch.set(db.doc('meta/version'), { value: 1 });
      await batch.commit();
      cachedContent = { ...defJson, ...seed };
      cachedVersion = 1;
    } else {
      const loaded = { ...defJson };
      contentSnap.forEach((doc) => {
        loaded[doc.id] = unwrapSectionDoc(doc.id, doc.data());
      });
      cachedContent = loaded;

      const verDoc = await db.doc('meta/version').get();
      cachedVersion = verDoc.exists ? Number(verDoc.data()?.value || 1) : 1;
      if (!verDoc.exists) {
        await db.doc('meta/version').set({ value: cachedVersion });
      }
    }

    // Keep in-memory cache synced with Firestore changes
    db.collection('content').onSnapshot(
      (snap) => {
        if (!cachedContent) return;
        snap.docChanges().forEach((change) => {
          if (change.type !== 'removed') {
            cachedContent[change.doc.id] = unwrapSectionDoc(change.doc.id, change.doc.data());
          }
        });
      },
      (err) => console.error('Firestore content listener error:', err.message)
    );

    db.doc('meta/version').onSnapshot(
      (doc) => {
        if (doc.exists) {
          cachedVersion = Number(doc.data()?.value || cachedVersion);
        }
      },
      (err) => console.error('Firestore version listener error:', err.message)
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
  if (!db) {
    throw new Error('Firestore write failed: missing server/firebase-service-account.json');
  }
  try {
    const batch = db.batch();
    for (const key of CONTENT_KEYS) {
      if (data[key] !== undefined && JSON.stringify(data[key]) !== JSON.stringify(cachedContent?.[key])) {
        batch.set(db.collection('content').doc(key), wrapSectionDoc(key, data[key]));
      }
    }
    const nextVersion = cachedVersion + 1;
    batch.set(db.doc('meta/version'), { value: nextVersion }, { merge: true });
    await batch.commit();

    cachedContent = { ...cachedContent, ...data };
    cachedVersion = nextVersion;
    return String(cachedVersion);
  } catch (err) {
    throw new Error(`Firestore write failed: ${err.message}`);
  }
}

export async function writeSection(section, value) {
  await initStorage();
  if (!db) {
    throw new Error('Firestore write failed: missing server/firebase-service-account.json');
  }
  try {
    const batch = db.batch();
    batch.set(db.collection('content').doc(section), wrapSectionDoc(section, value));
    const nextVersion = cachedVersion + 1;
    batch.set(db.doc('meta/version'), { value: nextVersion }, { merge: true });
    await batch.commit();

    if (cachedContent) cachedContent[section] = value;
    cachedVersion = nextVersion;
    return String(cachedVersion);
  } catch (err) {
    throw new Error(`Firestore write failed: ${err.message}`);
  }
}

export async function readEnquiries() {
  await initStorage();
  if (!db) return [];
  try {
    const snap = await db.collection('enquiries').orderBy('createdAt', 'desc').get();
    return snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  } catch (err) {
    throw new Error(`Firestore read failed: ${err.message}`);
  }
}

export async function addEnquiry(entry) {
  await initStorage();
  if (!db) {
    throw new Error('Firestore write failed: missing server/firebase-service-account.json');
  }
  try {
    const { id, ...rest } = entry;
    await db.collection('enquiries').doc(id).set(rest);
  } catch (err) {
    throw new Error(`Firestore write failed: ${err.message}`);
  }
}

export async function updateEnquiryRead(id, read) {
  await initStorage();
  if (!db) {
    throw new Error('Firestore write failed: missing server/firebase-service-account.json');
  }
  const ref = db.collection('enquiries').doc(id);
  const doc = await ref.get();
  if (!doc.exists) return null;
  await ref.update({ read: Boolean(read) });
  return { id: doc.id, ...doc.data(), read: Boolean(read) };
}

export async function deleteEnquiry(id) {
  await initStorage();
  if (!db) {
    throw new Error('Firestore write failed: missing server/firebase-service-account.json');
  }
  await db.collection('enquiries').doc(id).delete();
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

  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOADS_DIR, filename), webpBuffer);
  return `/uploads/${filename}`;
}
