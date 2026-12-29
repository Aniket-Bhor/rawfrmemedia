import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SERVICE_ACCOUNT_PATH = path.join(__dirname, 'rawfrmemedia-firebase-adminsdk-fbsvc-cdc960c06d.json');

export const ADMIN_EMAIL = 'admin@rawfrmemedia.com';
export const ADMIN_PASSWORD = 'rawfrmemedia@2026';
export const PORT = 3001;
export const SESSION_SECRET = 'rawfrmemedia-session-secret-2026';
export const STORAGE_BUCKET = '';
export const FIREBASE_DATABASE_URL = 'https://rawfrmemedia-default-rtdb.firebaseio.com';
export const IS_PROD = false;
export const IS_VERCEL = false;

let serviceAccount = null;
if (fs.existsSync(SERVICE_ACCOUNT_PATH)) {
  serviceAccount = JSON.parse(fs.readFileSync(SERVICE_ACCOUNT_PATH, 'utf-8'));
}

export const FIREBASE_SERVICE_ACCOUNT = serviceAccount;
