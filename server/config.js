import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SERVICE_ACCOUNT_PATH = path.join(__dirname, 'rawfrmemedia-firebase-adminsdk-fbsvc-cdc960c06d.json');

export const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@rawfrmemedia.com';
export const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'rawfrmemedia@2026';
export const PORT = Number(process.env.PORT || 3001);
export const SESSION_SECRET = process.env.SESSION_SECRET || 'rawfrmemedia-session-secret-2026';
export const STORAGE_BUCKET = process.env.STORAGE_BUCKET || '';
export const FIREBASE_DATABASE_URL = 'https://rawfrmemedia-default-rtdb.firebaseio.com';
export const IS_VERCEL = Boolean(process.env.VERCEL);
export const IS_PROD = Boolean(process.env.VERCEL || process.env.NODE_ENV === 'production');

let serviceAccount = null;
if (fs.existsSync(SERVICE_ACCOUNT_PATH)) {
  serviceAccount = JSON.parse(fs.readFileSync(SERVICE_ACCOUNT_PATH, 'utf-8'));
} else if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
  try {
    serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON);
  } catch {
    serviceAccount = null;
  }
}

export const FIREBASE_SERVICE_ACCOUNT = serviceAccount;
