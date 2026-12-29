import express from 'express';
import cookieParser from 'cookie-parser';
import multer from 'multer';
import sharp from 'sharp';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  ADMIN_EMAIL,
  ADMIN_PASSWORD,
  PORT,
  SESSION_SECRET,
  IS_VERCEL,
  IS_PROD,
} from './config.js';
import {
  UPLOADS_DIR,
  getDefaultContent,
  getContentVersion,
  readContent,
  writeContent,
  writeSection,
  readEnquiries,
  addEnquiry,
  updateEnquiryRead,
  deleteEnquiry,
  saveUploadedWebp,
} from './storage.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

const COOKIE_NAME = 'rawfrmemedia_session';

const sseClients = new Set();
const enquiryRateLimit = new Map();

function signSession(email) {
  const payload = Buffer.from(
    JSON.stringify({ email, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySession(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) {
    return { valid: false, expired: false };
  }
  const [payload, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false, expired: true };
  }
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8'));
    if (!data.exp || Date.now() > data.exp) return { valid: false, expired: true };
    return { valid: true, data };
  } catch {
    return { valid: false, expired: true };
  }
}

function broadcastReload(version) {
  for (const res of sseClients) {
    res.write(`data: ${JSON.stringify({ type: 'reload', version })}\n\n`);
  }
}

function requireAuth(req, res, next) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) {
    return res.status(401).json({ error: 'Not logged in. Please log in.', code: 'NOT_LOGGED_IN' });
  }
  const result = verifySession(token);
  if (!result.valid) {
    res.clearCookie(COOKIE_NAME, { path: '/' });
    return res.status(401).json({ error: 'Session expired, please log in again.', code: 'SESSION_EXPIRED' });
  }
  req.user = result.data;
  next();
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/x-icon', 'image/vnd.microsoft.icon'];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Only JPG, PNG, and WebP images are allowed.'));
  },
});

const app = express();
app.use(express.json({ limit: '4mb' }));
app.use(cookieParser());

app.use(['/server', '/data'], (_req, res) => res.status(404).end());

app.use('/uploads', express.static(UPLOADS_DIR));

app.get('/api/content', async (_req, res) => {
  try {
    res.setHeader('Cache-Control', 'no-store');
    const [content, version] = await Promise.all([readContent(), getContentVersion()]);
    res.setHeader('X-Content-Version', version);
    res.json({ ...content, _version: version });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to load content.' });
  }
});

app.get('/api/events', (req, res) => {
  if (IS_VERCEL) {
    return res.status(204).end();
  }
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();
  res.write(`data: ${JSON.stringify({ type: 'connected' })}\n\n`);
  sseClients.add(res);
  req.on('close', () => sseClients.delete(res));
});

app.get('/api/auth/me', (req, res) => {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) return res.status(401).json({ authenticated: false, code: 'NOT_LOGGED_IN' });
  const result = verifySession(token);
  if (!result.valid) {
    res.clearCookie(COOKIE_NAME, { path: '/' });
    return res.status(401).json({
      authenticated: false,
      code: 'SESSION_EXPIRED',
      error: 'Session expired, please log in again.',
    });
  }
  res.json({ authenticated: true, email: result.data.email });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  if (
    !ADMIN_EMAIL ||
    !ADMIN_PASSWORD ||
    typeof email !== 'string' ||
    typeof password !== 'string' ||
    email.trim().toLowerCase() !== ADMIN_EMAIL.trim().toLowerCase() ||
    password !== ADMIN_PASSWORD
  ) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  const token = signSession(ADMIN_EMAIL);
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: IS_PROD,
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  res.json({ ok: true, email: ADMIN_EMAIL });
});

app.post('/api/auth/logout', (_req, res) => {
  res.clearCookie(COOKIE_NAME, { path: '/' });
  res.json({ ok: true });
});

app.put('/api/content', requireAuth, async (req, res) => {
  try {
    const payload = req.body;
    if (!payload || typeof payload !== 'object') {
      return res.status(400).json({ error: 'Invalid content payload.' });
    }
    const version = await writeContent(payload);
    broadcastReload(version);
    res.json({ ok: true, version, data: payload });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to save changes.' });
  }
});

app.put('/api/content/:section', requireAuth, async (req, res) => {
  try {
    const { section } = req.params;
    const allowedSections = [
      'sectionOrder', 'settings', 'navbar', 'hero', 'about', 'services',
      'whyChooseUs', 'portfolio', 'process', 'reviews', 'stats', 'faq',
      'cta', 'footer', 'legal', 'theme', 'effects',
    ];
    if (!allowedSections.includes(section)) {
      return res.status(400).json({ error: 'Invalid section.' });
    }
    const version = await writeSection(section, req.body);
    broadcastReload(version);
    res.json({ ok: true, version, data: req.body });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to save changes.' });
  }
});

app.post('/api/content/:section/reset', requireAuth, async (req, res) => {
  try {
    const { section } = req.params;
    const defContent = await getDefaultContent();
    if (!(section in defContent)) {
      return res.status(400).json({ error: 'Invalid section.' });
    }
    const version = await writeSection(section, defContent[section]);
    broadcastReload(version);
    res.json({ ok: true, version, data: defContent[section] });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to reset section.' });
  }
});

app.post('/api/enquiries', async (req, res) => {
  try {
    const {
      name,
      company,
      email,
      phone,
      websiteLink,
      service,
      message,
      budget,
      deliveryDate,
      location,
      referral,
      consent,
      website,
      elapsedMs,
    } = req.body || {};

    if (typeof website === 'string' && website.trim().length > 0) {
      return res.status(400).json({ error: 'Invalid submission.' });
    }
    if (typeof elapsedMs === 'number' && elapsedMs < 1200) {
      return res.status(400).json({ error: 'Please take a moment before submitting.' });
    }

    const ip = req.ip || 'unknown';
    const now = Date.now();
    const recent = (enquiryRateLimit.get(ip) || []).filter((t) => now - t < 60000);
    if (recent.length >= 5) {
      return res.status(429).json({ error: 'Too many requests. Please wait a minute.' });
    }
    recent.push(now);
    enquiryRateLimit.set(ip, recent);

    const clean = (v) => (typeof v === 'string' ? v.trim() : '');
    const cleanName = clean(name);
    const cleanCompany = clean(company);
    const cleanEmail = clean(email);
    const cleanPhone = clean(phone);
    const cleanWebsiteLink = clean(websiteLink);
    const cleanService = clean(service);
    const cleanMsg = clean(message);
    const cleanBudget = clean(budget);
    const cleanDate = clean(deliveryDate);
    const cleanLocation = clean(location);
    const cleanReferral = clean(referral);

    if (cleanName.length < 2) return res.status(400).json({ error: 'Please enter your name.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) return res.status(400).json({ error: 'Please enter a valid work email.' });
    if (cleanPhone.length < 6) return res.status(400).json({ error: 'Please enter a valid phone / WhatsApp number.' });
    if (!cleanService) return res.status(400).json({ error: 'Please select a service.' });
    if (cleanMsg.length < 5) return res.status(400).json({ error: 'Please enter a short project brief.' });
    if (consent !== true) return res.status(400).json({ error: 'Please agree to be contacted about your enquiry.' });

    await addEnquiry({
      id: crypto.randomUUID(),
      name: cleanName,
      company: cleanCompany,
      email: cleanEmail,
      phone: cleanPhone,
      websiteLink: cleanWebsiteLink,
      service: cleanService,
      message: cleanMsg,
      budget: cleanBudget,
      deliveryDate: cleanDate,
      location: cleanLocation,
      referral: cleanReferral,
      consent: true,
      read: false,
      createdAt: new Date().toISOString(),
    });
    res.status(201).json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Could not submit enquiry.' });
  }
});

app.get('/api/enquiries', requireAuth, async (_req, res) => {
  try {
    res.json(await readEnquiries());
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to load enquiries.' });
  }
});

app.patch('/api/enquiries/:id', requireAuth, async (req, res) => {
  try {
    const item = await updateEnquiryRead(req.params.id, req.body?.read);
    if (!item) return res.status(404).json({ error: 'Enquiry not found.' });
    res.json({ ok: true, item });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to update enquiry.' });
  }
});

app.delete('/api/enquiries/:id', requireAuth, async (req, res) => {
  try {
    await deleteEnquiry(req.params.id);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to delete enquiry.' });
  }
});

app.post('/api/upload', requireAuth, (req, res) => {
  upload.single('image')(req, res, async (err) => {
    if (err) return res.status(400).json({ error: err.message || 'Upload failed.' });
    if (!req.file) return res.status(400).json({ error: 'No image file provided.' });
    try {
      const webpBuffer = await sharp(req.file.buffer)
        .rotate()
        .resize({ width: 1600, withoutEnlargement: true })
        .webp({ quality: 84 })
        .toBuffer();
      const url = await saveUploadedWebp(webpBuffer);
      res.json({ ok: true, url });
    } catch (upErr) {
      res.status(500).json({ error: upErr.message || 'Failed to process image.' });
    }
  });
});

app.get('/robots.txt', async (_req, res) => {
  try {
    const content = await readContent();
    const base = String(content.settings?.siteUrl || 'https://rawfrmemedia.com').replace(/\/+$/, '');
    res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${base}/sitemap.xml\n`);
  } catch {
    res.type('text/plain').send('User-agent: *\nAllow: /\nDisallow: /admin\n');
  }
});

app.get('/sitemap.xml', async (_req, res) => {
  try {
    const content = await readContent();
    const base = String(content.settings?.siteUrl || 'https://rawfrmemedia.com').replace(/\/+$/, '');
    const urls = [`${base}/`, `${base}/privacy`, `${base}/terms`];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map((u) => `  <url><loc>${u}</loc></url>`)
      .join('\n')}\n</urlset>`;
    res.type('application/xml').send(xml);
  } catch {
    res.status(500).send('');
  }
});

if (!IS_VERCEL) {
  try {
    await fs.access(DIST_DIR);
    app.use(express.static(DIST_DIR));
    app.get('/admin', (_req, res) => res.sendFile(path.join(DIST_DIR, 'admin.html')));
    app.get('/privacy', (_req, res) => res.sendFile(path.join(DIST_DIR, 'legal.html')));
    app.get('/terms', (_req, res) => res.sendFile(path.join(DIST_DIR, 'legal.html')));
    app.get('/', (_req, res) => res.sendFile(path.join(DIST_DIR, 'index.html')));
    app.use((_req, res) => res.status(404).sendFile(path.join(DIST_DIR, '404.html')));
  } catch {
    // Dev mode uses Vite dev server
  }

  readContent().catch((err) => console.error('Startup Firestore seed error:', err.message));

  app.listen(PORT, () => {
    console.log(`RAWFRMEMEDIA API server listening on http://localhost:${PORT}`);
  });
}

export default app;
