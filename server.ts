import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express, { type Request, type Response, type NextFunction } from 'express';
import type { Pool, RowDataPacket } from 'mysql2/promise';
import { ensureSchema, getPool, isDatabaseConfigured, testConnection } from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'ghhffoundation@gmail.com').trim().toLowerCase();
const SESSION_COOKIE = 'ghhf_admin_session';
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const VALID_PURPOSES = new Set([
  'General Fund',
  'Education & Computer Lab',
  'Healthcare',
  'Food Distribution',
  'Vriddhashram',
  'Skill Development',
]);

const VALID_INTERESTS = new Set([
  'Education',
  'Healthcare',
  'Food Distribution',
  'Vriddhashram',
  'Community Events',
  'Fundraising',
]);

const VALID_PAGE_SLUGS = new Set(['home', 'about', 'causes', 'transparency', 'contact']);
const VALID_PAYMENT_METHODS = new Set(['upi', 'card_handoff', 'netbanking_handoff']);

// Simple in-memory login rate limiter
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || entry.resetAt < now) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 12) return false;
  entry.count += 1;
  return true;
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasswordHash(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function timingSafeTextEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function hashSessionToken(token: string): string {
  return crypto.createHmac('sha256', SESSION_SECRET).update(token).digest('hex');
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  cookieHeader.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const key = part.slice(0, idx).trim();
      const val = decodeURIComponent(part.slice(idx + 1).trim());
      out[key] = val;
    }
  });
  return out;
}

function isHttpsRequest(req: Request): boolean {
  const proto = String(req.headers['x-forwarded-proto'] || '').toLowerCase();
  return req.secure || proto.includes('https');
}

function setSessionCookie(req: Request, res: Response, rawToken: string) {
  const attrs = [
    `${SESSION_COOKIE}=${encodeURIComponent(rawToken)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`,
  ];
  if (isHttpsRequest(req)) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function clearSessionCookie(req: Request, res: Response) {
  const attrs = [`${SESSION_COOKIE}=`, 'Path=/', 'HttpOnly', 'Max-Age=0'];
  if (isHttpsRequest(req)) {
    attrs.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    attrs.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', attrs.join('; '));
}

function verifyCsrfHeader(req: Request, res: Response): boolean {
  if (req.headers['x-requested-with'] === 'GHHF-Admin') return true;
  const origin = String(req.headers.origin || '');
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '');
  if (origin && host) {
    try {
      if (new URL(origin).host === host) return true;
    } catch {
      // Invalid origin
    }
  }
  res.status(403).json({ error: 'Invalid request origin.' });
  return false;
}

function formatDate(val: unknown): string {
  if (!val) return 'Recent';
  const d = val instanceof Date ? val : new Date(String(val));
  if (Number.isNaN(d.getTime())) return 'Recent';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function makeReceiptNo(): string {
  const year = new Date().getFullYear();
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  const bytes = crypto.randomBytes(6);
  for (let i = 0; i < 6; i++) {
    suffix += chars[bytes[i] % chars.length];
  }
  return `GHHF-${year}-${suffix}`;
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
}

function isValidEmail(val: string): boolean {
  return val.length >= 5 && val.length <= 160 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(val);
}

function isValidMobile(val: string): boolean {
  return val.length >= 7 && val.length <= 20 && /^[0-9+\-\s()]+$/.test(val);
}

function isSafeImageDataUrl(val: string): boolean {
  return val.length >= 10 && val.length <= 260000 && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(val);
}

function isSafeMediaUrl(val: string, mediaType: 'photo' | 'video'): boolean {
  if (!val) return false;
  if (mediaType === 'video' && /^[a-zA-Z0-9_-]{11}$/.test(val)) return true;
  return val.startsWith('https://') || val.startsWith('http://') || val.startsWith('/');
}

function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<void>) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch((err) => {
      console.error('Route error:', err);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Internal server error.' });
      }
    });
  };
}

function mapDbError(err: unknown, fallback: string): string {
  const code = (err as { code?: string })?.code || '';
  if (code === 'ECONNREFUSED' || code === 'ETIMEDOUT' || code === 'ENOTFOUND' || code === 'EAI_AGAIN') {
    return 'Cannot reach the MySQL database server. Verify DATABASE_URL (or DB_HOST and DB_PORT) on Hostinger.';
  }
  if (code === 'ER_ACCESS_DENIED_ERROR') {
    return 'MySQL login failed. Check your database username and password in DATABASE_URL / environment variables.';
  }
  if (code === 'ER_BAD_DB_ERROR') {
    return 'MySQL database was not found. Check the database name in DATABASE_URL / DB_NAME.';
  }
  if (code === 'ER_NO_SUCH_TABLE') {
    return 'Database table is missing. Run the setup SQL in phpMyAdmin or restart the server.';
  }
  return fallback;
}

async function getDbReady(): Promise<Pool | null> {
  if (!isDatabaseConfigured()) return null;
  await ensureSchema();
  return getPool() as Pool | null;
}

async function isSessionAuthenticated(req: Request): Promise<boolean> {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[SESSION_COOKIE];
  if (!token || token.length < 32) return false;

  const pool = await getDbReady();
  if (!pool) return false;

  const tokenHash = hashSessionToken(token);
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT email, expires_at FROM admin_sessions WHERE token_hash = ? LIMIT 1',
    [tokenHash]
  );
  if (rows.length === 0) return false;
  const row = rows[0];
  if (Number(row.expires_at) < Date.now()) {
    await pool.query('DELETE FROM admin_sessions WHERE token_hash = ?', [tokenHash]);
    return false;
  }
  return String(row.email).toLowerCase() === ADMIN_EMAIL;
}

async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  try {
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
      if (!verifyCsrfHeader(req, res)) return;
    }
    const ok = await isSessionAuthenticated(req);
    if (!ok) {
      res.status(401).json({ error: 'Admin sign-in required.' });
      return;
    }
    next();
  } catch (err) {
    console.error('Auth middleware error:', err);
    res.status(500).json({ error: 'Database authentication error.' });
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '512kb' }));

  // Health check
  app.get('/api/health', async (_req, res) => {
    const configured = isDatabaseConfigured();
    if (!configured) {
      res.json({ configured: false, dbConnected: false });
      return;
    }
    try {
      await ensureSchema();
      res.json({ configured: true, dbConnected: true });
    } catch (err) {
      console.error('MySQL health check failed:', err);
      res.json({ configured: true, dbConnected: false });
    }
  });

  // Public bootstrap (counters, logo/QR, news, projects, gallery, page copy)
  app.get('/api/public/bootstrap', async (_req, res) => {
    const configured = isDatabaseConfigured();
    if (!configured) {
      res.json({ dbConnected: false, configured: false });
      return;
    }
    try {
      const pool = await getDbReady();
      if (!pool) {
        res.json({ dbConnected: false, configured: false });
        return;
      }

      const [settingsRows] = await pool.query<RowDataPacket[]>(
        'SELECT lives_touched, families_supported, volunteers_connected, social_initiatives, youtube_video_id FROM site_settings WHERE id = ? LIMIT 1',
        ['site']
      );
      const [mediaRows] = await pool.query<RowDataPacket[]>(
        'SELECT asset_key, data_url FROM media_assets WHERE asset_key IN (?, ?)',
        ['logo', 'upi_qr']
      );
      const [newsRows] = await pool.query<RowDataPacket[]>(
        'SELECT id, title, date_label, category, summary, is_published FROM news_items WHERE is_published = 1 ORDER BY created_at DESC LIMIT 30'
      );
      const [projectRows] = await pool.query<RowDataPacket[]>(
        'SELECT slug, title, summary, description, location, launch_year, featured, sort_order, image_url FROM projects ORDER BY sort_order ASC LIMIT 30'
      );
      const [galleryRows] = await pool.query<RowDataPacket[]>(
        'SELECT id, title, media_type, category, media_url, caption FROM gallery_items ORDER BY created_at DESC LIMIT 60'
      );
      const [pageRows] = await pool.query<RowDataPacket[]>(
        'SELECT slug, heading, subheading, body FROM page_content LIMIT 10'
      );

      let logoDataUrl: string | null = null;
      let upiQrDataUrl: string | null = null;
      mediaRows.forEach((m) => {
        if (m.asset_key === 'logo' && typeof m.data_url === 'string') logoDataUrl = m.data_url;
        if (m.asset_key === 'upi_qr' && typeof m.data_url === 'string') upiQrDataUrl = m.data_url;
      });

      const pageContent: Record<string, { slug: string; heading: string; subheading: string; body: string }> = {};
      pageRows.forEach((p) => {
        pageContent[String(p.slug)] = {
          slug: String(p.slug),
          heading: String(p.heading || ''),
          subheading: String(p.subheading || ''),
          body: String(p.body || ''),
        };
      });

      res.json({
        configured: true,
        dbConnected: true,
        settings: settingsRows[0]
          ? {
              livesTouched: String(settingsRows[0].lives_touched || '[ADD NUMBER]'),
              familiesSupported: String(settingsRows[0].families_supported || '[ADD NUMBER]'),
              volunteersConnected: String(settingsRows[0].volunteers_connected || '[ADD NUMBER]'),
              socialInitiatives: String(settingsRows[0].social_initiatives || '[ADD NUMBER]'),
              youtubeVideoId: String(settingsRows[0].youtube_video_id || ''),
            }
          : null,
        logoDataUrl,
        upiQrDataUrl,
        news: newsRows.map((n) => ({
          id: String(n.id),
          title: String(n.title),
          date: String(n.date_label),
          category: n.category === 'event' || n.category === 'update' ? n.category : 'news',
          summary: String(n.summary || ''),
          isPublished: Boolean(n.is_published),
        })),
        projects: projectRows.map((p) => ({
          id: String(p.slug),
          slug: String(p.slug),
          title: String(p.title),
          summary: String(p.summary),
          description: String(p.description || ''),
          location: String(p.location || ''),
          launchYear: String(p.launch_year || ''),
          featured: Boolean(p.featured),
          order: Number(p.sort_order || 1),
          imageUrl: String(p.image_url || ''),
        })),
        gallery: galleryRows.map((g) => ({
          id: String(g.id),
          title: String(g.title),
          mediaType: g.media_type === 'video' ? 'video' : 'photo',
          category: String(g.category || 'Community'),
          mediaUrl: String(g.media_url || ''),
          caption: String(g.caption || ''),
        })),
        pageContent,
      });
    } catch (err) {
      console.error('Public bootstrap error:', err);
      res.status(503).json({ configured: true, dbConnected: false, error: 'Database unavailable.' });
    }
  });

  // Public contact enquiry submission
  app.post('/api/enquiries', async (req, res) => {
    const name = String(req.body?.name || '').trim();
    const mobile = String(req.body?.mobile || '').trim();
    const email = String(req.body?.email || '').trim();
    const subject = String(req.body?.subject || '').trim();
    const message = String(req.body?.message || '').trim();

    if (name.length < 2 || name.length > 120) {
      res.status(400).json({ error: 'Please enter a valid name.' });
      return;
    }
    if (!isValidMobile(mobile)) {
      res.status(400).json({ error: 'Please enter a valid mobile number.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (subject.length < 2 || subject.length > 160) {
      res.status(400).json({ error: 'Please enter a valid subject.' });
      return;
    }
    if (message.length < 5 || message.length > 2000) {
      res.status(400).json({ error: 'Please enter a message (at least 5 characters).' });
      return;
    }

    try {
      const pool = await getDbReady();
      if (!pool) {
        res.status(503).json({ error: 'MySQL database is not connected yet. Set DATABASE_URL (or DB_HOST, DB_USER, DB_PASSWORD, and DB_NAME) on Hostinger.' });
        return;
      }
      const id = makeId('enq');
      await pool.query(
        'INSERT INTO enquiries (id, name, mobile, email, subject, message, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [id, name, mobile, email, subject, message, 'new']
      );
      res.status(201).json({ id, status: 'new' });
    } catch (err) {
      console.error('Create enquiry error:', err);
      res.status(500).json({ error: mapDbError(err, 'Could not save enquiry.') });
    }
  });

  // Public volunteer registration
  app.post('/api/volunteers', async (req, res) => {
    const name = String(req.body?.name || '').trim();
    const mobile = String(req.body?.mobile || '').trim();
    const email = String(req.body?.email || '').trim();
    const city = String(req.body?.city || '').trim();
    const profession = String(req.body?.profession || '').trim().slice(0, 120);
    const interest = String(req.body?.interest || '').trim();

    if (name.length < 2 || name.length > 120) {
      res.status(400).json({ error: 'Please enter a valid name.' });
      return;
    }
    if (!isValidMobile(mobile)) {
      res.status(400).json({ error: 'Please enter a valid mobile number.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (city.length < 2 || city.length > 100) {
      res.status(400).json({ error: 'Please enter your city.' });
      return;
    }
    if (!VALID_INTERESTS.has(interest)) {
      res.status(400).json({ error: 'Invalid area of interest.' });
      return;
    }

    try {
      const pool = await getDbReady();
      if (!pool) {
        res.status(503).json({ error: 'MySQL database is not connected yet. Set DATABASE_URL (or DB_HOST, DB_USER, DB_PASSWORD, and DB_NAME) on Hostinger.' });
        return;
      }
      const id = makeId('vol');
      await pool.query(
        'INSERT INTO volunteers (id, name, mobile, email, city, profession, interest, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [id, name, mobile, email, city, profession, interest, 'new']
      );
      res.status(201).json({ id, status: 'new' });
    } catch (err) {
      console.error('Create volunteer error:', err);
      res.status(500).json({ error: mapDbError(err, 'Could not save volunteer registration.') });
    }
  });

  // Public donation pledge (always pending_verification & sample)
  app.post('/api/donations', async (req, res) => {
    const donorName = String(req.body?.donorName || '').trim();
    const mobile = String(req.body?.mobile || '').trim();
    const email = String(req.body?.email || '').trim();
    const amount = Math.round(Number(req.body?.amount));
    const purpose = String(req.body?.purpose || '').trim();
    const paymentMethod = String(req.body?.paymentMethod || 'upi').trim();
    const utrReference = String(req.body?.utrReference || '').trim().slice(0, 64);

    if (donorName.length < 2 || donorName.length > 120) {
      res.status(400).json({ error: 'Please enter a valid donor name.' });
      return;
    }
    if (!isValidMobile(mobile)) {
      res.status(400).json({ error: 'Please enter a valid mobile number.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (!Number.isFinite(amount) || amount < 1 || amount > 10000000) {
      res.status(400).json({ error: 'Please enter an amount between ₹1 and ₹1,00,00,000.' });
      return;
    }
    if (!VALID_PURPOSES.has(purpose)) {
      res.status(400).json({ error: 'Invalid donation purpose.' });
      return;
    }
    if (!VALID_PAYMENT_METHODS.has(paymentMethod)) {
      res.status(400).json({ error: 'Invalid payment method.' });
      return;
    }

    try {
      const pool = await getDbReady();
      if (!pool) {
        res.status(503).json({ error: 'MySQL database is not connected yet. Set DATABASE_URL (or DB_HOST, DB_USER, DB_PASSWORD, and DB_NAME) on Hostinger.' });
        return;
      }
      const receiptNo = makeReceiptNo();
      await pool.query(
        `INSERT INTO donations
          (id, receipt_no, donor_name, mobile, email, amount, purpose, payment_method, utr_reference, status, is_sample)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending_verification', 1)`,
        [receiptNo, receiptNo, donorName, mobile, email, amount, purpose, paymentMethod, utrReference]
      );
      res.status(201).json({
        receiptNo,
        donorName,
        purpose,
        amount,
        status: 'pending_verification',
        paymentMethod,
        dateLabel: formatDate(new Date()),
      });
    } catch (err) {
      console.error('Create donation error:', err);
      res.status(500).json({ error: mapDbError(err, 'Could not save donation pledge.') });
    }
  });

  // Public privacy-safe receipt lookup (NO email/phone/full name exposed!)
  app.get('/api/receipts/:receiptNo', async (req, res) => {
    const code = String(req.params.receiptNo || '').trim().toUpperCase();
    if (!/^[A-Z0-9\-]{6,40}$/.test(code)) {
      res.status(400).json({ error: 'Invalid receipt number format.' });
      return;
    }
    try {
      const pool = await getDbReady();
      if (!pool) {
        res.status(503).json({ error: 'MySQL database is not connected yet.' });
        return;
      }
      const [rows] = await pool.query<RowDataPacket[]>(
        'SELECT receipt_no, donor_name, purpose, amount, status, created_at FROM donations WHERE receipt_no = ? LIMIT 1',
        [code]
      );
      if (rows.length === 0) {
        res.status(404).json({ error: 'Receipt not found.' });
        return;
      }
      const r = rows[0];
      const firstName = String(r.donor_name || 'Donor').split(/\s+/)[0].slice(0, 60);
      res.json({
        receiptNo: String(r.receipt_no),
        donorFirstName: firstName,
        purpose: String(r.purpose),
        amount: Number(r.amount),
        status: String(r.status),
        dateLabel: formatDate(r.created_at),
      });
    } catch (err) {
      console.error('Receipt lookup error:', err);
      res.status(500).json({ error: mapDbError(err, 'Could not look up receipt.') });
    }
  });

  // ------------------------------------------------------------------
  // Single-Admin Authentication Routes (ghhffoundation@gmail.com only)
  // ------------------------------------------------------------------
  app.get('/api/admin/status', async (req, res) => {
    const configured = isDatabaseConfigured();
    if (!configured) {
      res.json({
        configured: false,
        dbConnected: false,
        needsSetup: false,
        authenticated: false,
        adminEmail: ADMIN_EMAIL,
      });
      return;
    }
    try {
      const pool = await getDbReady();
      if (!pool) {
        res.json({ configured: false, dbConnected: false, needsSetup: false, authenticated: false, adminEmail: ADMIN_EMAIL });
        return;
      }
      const envPasswordSet = Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length > 0);
      let hasDbCredential = false;
      if (!envPasswordSet) {
        const [credRows] = await pool.query<RowDataPacket[]>(
          'SELECT email FROM admin_credentials WHERE email = ? LIMIT 1',
          [ADMIN_EMAIL]
        );
        hasDbCredential = credRows.length > 0;
      }
      const authenticated = await isSessionAuthenticated(req);
      res.json({
        configured: true,
        dbConnected: true,
        needsSetup: !envPasswordSet && !hasDbCredential,
        authenticated,
        adminEmail: ADMIN_EMAIL,
      });
    } catch (err) {
      console.error('Admin status error:', err);
      res.json({
        configured: true,
        dbConnected: false,
        needsSetup: false,
        authenticated: false,
        adminEmail: ADMIN_EMAIL,
      });
    }
  });

  // One-time first-run password setup (locked permanently once claimed or when ADMIN_PASSWORD env is set)
  app.post('/api/admin/setup', async (req, res) => {
    if (!verifyCsrfHeader(req, res)) return;
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (email !== ADMIN_EMAIL) {
      res.status(403).json({ error: `Only ${ADMIN_EMAIL} can be set up as Admin.` });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
      return;
    }
    if (process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length > 0) {
      res.status(403).json({ error: 'Admin password is already managed by environment configuration.' });
      return;
    }

    try {
      const pool = await getDbReady();
      if (!pool) {
        res.status(503).json({ error: 'MySQL database is not connected yet.' });
        return;
      }
      const [existing] = await pool.query<RowDataPacket[]>(
        'SELECT email FROM admin_credentials WHERE email = ? LIMIT 1',
        [ADMIN_EMAIL]
      );
      if (existing.length > 0) {
        res.status(403).json({ error: 'Admin password has already been claimed. Please sign in.' });
        return;
      }
      const passwordHash = hashPassword(password);
      await pool.query(
        'INSERT INTO admin_credentials (email, password_hash) VALUES (?, ?)',
        [ADMIN_EMAIL, passwordHash]
      );

      const rawToken = crypto.randomBytes(32).toString('hex');
      await pool.query(
        'INSERT INTO admin_sessions (token_hash, email, expires_at) VALUES (?, ?, ?)',
        [hashSessionToken(rawToken), ADMIN_EMAIL, Date.now() + SESSION_TTL_MS]
      );
      setSessionCookie(req, res, rawToken);
      res.status(201).json({ authenticated: true, adminEmail: ADMIN_EMAIL });
    } catch (err) {
      console.error('Admin setup error:', err);
      res.status(500).json({ error: 'Could not complete admin setup.' });
    }
  });

  app.post('/api/admin/login', async (req, res) => {
    if (!verifyCsrfHeader(req, res)) return;
    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown');
    if (!checkRateLimit(ip)) {
      res.status(429).json({ error: 'Too many login attempts. Please wait 15 minutes.' });
      return;
    }

    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (email !== ADMIN_EMAIL) {
      res.status(403).json({ error: `Access denied. Only ${ADMIN_EMAIL} is permitted.` });
      return;
    }
    if (!password) {
      res.status(400).json({ error: 'Please enter your admin password.' });
      return;
    }

    try {
      const pool = await getDbReady();
      if (!pool) {
        res.status(503).json({ error: 'MySQL database is not connected yet. Set DATABASE_URL (or DB_HOST, DB_USER, DB_PASSWORD, and DB_NAME) on Hostinger.' });
        return;
      }

      let valid = false;
      const envPassword = process.env.ADMIN_PASSWORD?.trim();
      if (envPassword) {
        valid = timingSafeTextEqual(password, envPassword);
      } else {
        const [rows] = await pool.query<RowDataPacket[]>(
          'SELECT password_hash FROM admin_credentials WHERE email = ? LIMIT 1',
          [ADMIN_EMAIL]
        );
        if (rows.length > 0) {
          valid = verifyPasswordHash(password, String(rows[0].password_hash));
        }
      }

      if (!valid) {
        res.status(401).json({ error: 'Invalid admin email or password.' });
        return;
      }

      // Clean expired sessions opportunistically
      await pool.query('DELETE FROM admin_sessions WHERE expires_at < ?', [Date.now()]);

      const rawToken = crypto.randomBytes(32).toString('hex');
      await pool.query(
        'INSERT INTO admin_sessions (token_hash, email, expires_at) VALUES (?, ?, ?)',
        [hashSessionToken(rawToken), ADMIN_EMAIL, Date.now() + SESSION_TTL_MS]
      );
      setSessionCookie(req, res, rawToken);
      res.json({ authenticated: true, adminEmail: ADMIN_EMAIL });
    } catch (err) {
      console.error('Admin login error:', err);
      res.status(500).json({ error: 'Could not verify admin login.' });
    }
  });

  app.post('/api/admin/logout', async (req, res) => {
    if (!verifyCsrfHeader(req, res)) return;
    try {
      const cookies = parseCookies(req.headers.cookie);
      const token = cookies[SESSION_COOKIE];
      if (token) {
        const pool = await getDbReady();
        if (pool) {
          await pool.query('DELETE FROM admin_sessions WHERE token_hash = ?', [hashSessionToken(token)]);
        }
      }
    } catch (err) {
      console.error('Logout cleanup error:', err);
    }
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  // ------------------------------------------------------------------
  // Protected Admin CRUD Routes
  // ------------------------------------------------------------------
  app.get('/api/admin/records', requireAdmin, async (_req, res) => {
    try {
      const pool = await getDbReady();
      if (!pool) {
        res.status(503).json({ error: 'Database unavailable.' });
        return;
      }
      const [enqRows] = await pool.query<RowDataPacket[]>(
        'SELECT id, name, mobile, email, subject, message, status, created_at FROM enquiries ORDER BY created_at DESC LIMIT 200'
      );
      const [volRows] = await pool.query<RowDataPacket[]>(
        'SELECT id, name, mobile, email, city, profession, interest, status, created_at FROM volunteers ORDER BY created_at DESC LIMIT 200'
      );
      const [donRows] = await pool.query<RowDataPacket[]>(
        'SELECT id, receipt_no, donor_name, mobile, email, amount, purpose, payment_method, utr_reference, status, is_sample, created_at FROM donations ORDER BY created_at DESC LIMIT 200'
      );

      res.json({
        enquiries: enqRows.map((r) => ({
          id: String(r.id),
          name: String(r.name),
          mobile: String(r.mobile),
          email: String(r.email),
          subject: String(r.subject),
          message: String(r.message),
          status: r.status === 'contacted' || r.status === 'resolved' ? r.status : 'new',
          dateLabel: formatDate(r.created_at),
        })),
        volunteers: volRows.map((r) => ({
          id: String(r.id),
          name: String(r.name),
          mobile: String(r.mobile),
          email: String(r.email),
          city: String(r.city),
          profession: String(r.profession || ''),
          interest: String(r.interest),
          status:
            r.status === 'contacted' || r.status === 'active' || r.status === 'archived'
              ? r.status
              : 'new',
          dateLabel: formatDate(r.created_at),
        })),
        donations: donRows.map((r) => ({
          id: String(r.id),
          receiptNo: String(r.receipt_no),
          donorName: String(r.donor_name),
          mobile: String(r.mobile),
          email: String(r.email),
          amount: Number(r.amount),
          purpose: String(r.purpose),
          paymentMethod: String(r.payment_method),
          utrReference: String(r.utr_reference || ''),
          status:
            r.status === 'verified' || r.status === 'rejected'
              ? r.status
              : 'pending_verification',
          isSample: Boolean(r.is_sample),
          dateLabel: formatDate(r.created_at),
        })),
      });
    } catch (err) {
      console.error('Admin records error:', err);
      res.status(500).json({ error: 'Could not load admin records.' });
    }
  });

  app.patch('/api/admin/enquiries/:id', requireAdmin, asyncHandler(async (req, res) => {
    const status = String(req.body?.status || '');
    if (!['new', 'contacted', 'resolved'].includes(status)) {
      res.status(400).json({ error: 'Invalid status.' });
      return;
    }
    const pool = await getDbReady();
    if (!pool) return void res.status(503).json({ error: 'Database unavailable.' });
    await pool.query('UPDATE enquiries SET status = ? WHERE id = ?', [status, String(req.params.id)]);
    res.json({ ok: true });
  }));

  app.delete('/api/admin/enquiries/:id', requireAdmin, asyncHandler(async (req, res) => {
    const pool = await getDbReady();
    if (!pool) return void res.status(503).json({ error: 'Database unavailable.' });
    await pool.query('DELETE FROM enquiries WHERE id = ?', [String(req.params.id)]);
    res.json({ ok: true });
  }));

  app.patch('/api/admin/volunteers/:id', requireAdmin, asyncHandler(async (req, res) => {
    const status = String(req.body?.status || '');
    if (!['new', 'contacted', 'active', 'archived'].includes(status)) {
      res.status(400).json({ error: 'Invalid status.' });
      return;
    }
    const pool = await getDbReady();
    if (!pool) return void res.status(503).json({ error: 'Database unavailable.' });
    await pool.query('UPDATE volunteers SET status = ? WHERE id = ?', [status, String(req.params.id)]);
    res.json({ ok: true });
  }));

  app.delete('/api/admin/volunteers/:id', requireAdmin, asyncHandler(async (req, res) => {
    const pool = await getDbReady();
    if (!pool) return void res.status(503).json({ error: 'Database unavailable.' });
    await pool.query('DELETE FROM volunteers WHERE id = ?', [String(req.params.id)]);
    res.json({ ok: true });
  }));

  app.patch('/api/admin/donations/:id', requireAdmin, asyncHandler(async (req, res) => {
    const status = String(req.body?.status || '');
    if (!['pending_verification', 'verified', 'rejected'].includes(status)) {
      res.status(400).json({ error: 'Invalid status.' });
      return;
    }
    const isSample = status !== 'verified' ? 1 : 0;
    const pool = await getDbReady();
    if (!pool) return void res.status(503).json({ error: 'Database unavailable.' });
    await pool.query('UPDATE donations SET status = ?, is_sample = ? WHERE id = ?', [
      status,
      isSample,
      String(req.params.id),
    ]);
    res.json({ ok: true, isSample: Boolean(isSample) });
  }));

  app.delete('/api/admin/donations/:id', requireAdmin, asyncHandler(async (req, res) => {
    const pool = await getDbReady();
    if (!pool) return void res.status(503).json({ error: 'Database unavailable.' });
    await pool.query('DELETE FROM donations WHERE id = ?', [String(req.params.id)]);
    res.json({ ok: true });
  }));

  // News
  app.post('/api/admin/news', requireAdmin, asyncHandler(async (req, res) => {
    const title = String(req.body?.title || '').trim().slice(0, 180);
    const dateLabel = String(req.body?.date || 'Update').trim().slice(0, 32);
    const category = ['news', 'event', 'update'].includes(req.body?.category) ? req.body.category : 'news';
    const summary = String(req.body?.summary || '').trim().slice(0, 600);
    if (title.length < 3) return void res.status(400).json({ error: 'Headline too short.' });
    const pool = await getDbReady();
    if (!pool) return void res.status(503).json({ error: 'Database unavailable.' });
    const id = makeId('news');
    await pool.query(
      'INSERT INTO news_items (id, title, date_label, category, summary, is_published) VALUES (?, ?, ?, ?, ?, 1)',
      [id, title, dateLabel, category, summary]
    );
    res.status(201).json({ id });
  }));

  app.post('/api/admin/news/seed', requireAdmin, asyncHandler(async (req, res) => {
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    const pool = await getDbReady();
    if (!pool) return void res.status(503).json({ error: 'Database unavailable.' });
    for (const item of items.slice(0, 20)) {
      await pool.query(
        `INSERT INTO news_items (id, title, date_label, category, summary, is_published)
         VALUES (?, ?, ?, ?, ?, 1)
         ON DUPLICATE KEY UPDATE title = VALUES(title), date_label = VALUES(date_label), category = VALUES(category), summary = VALUES(summary)`,
        [
          String(item.id || makeId('news')).slice(0, 64),
          String(item.title || '').slice(0, 180),
          String(item.date || 'Update').slice(0, 32),
          ['news', 'event', 'update'].includes(item.category) ? item.category : 'news',
          String(item.summary || '').slice(0, 600),
        ]
      );
    }
    res.json({ ok: true });
  }));

  app.delete('/api/admin/news/:id', requireAdmin, asyncHandler(async (req, res) => {
    const pool = await getDbReady();
    if (!pool) return void res.status(503).json({ error: 'Database unavailable.' });
    await pool.query('DELETE FROM news_items WHERE id = ?', [String(req.params.id)]);
    res.json({ ok: true });
  }));

  // Gallery
  app.post('/api/admin/gallery', requireAdmin, asyncHandler(async (req, res) => {
    const title = String(req.body?.title || '').trim().slice(0, 140);
    const mediaType = req.body?.mediaType === 'video' ? 'video' : 'photo';
    const category = String(req.body?.category || 'Community').trim().slice(0, 60);
    const mediaUrl = String(req.body?.mediaUrl || '').trim().slice(0, 2000);
    const caption = String(req.body?.caption || '').trim().slice(0, 500);
    if (!title || !isSafeMediaUrl(mediaUrl, mediaType)) {
      return void res.status(400).json({ error: 'Title and a valid http(s)/relative media URL (or YouTube ID) are required.' });
    }
    const pool = await getDbReady();
    if (!pool) return void res.status(503).json({ error: 'Database unavailable.' });
    const id = makeId('gal');
    await pool.query(
      'INSERT INTO gallery_items (id, title, media_type, category, media_url, caption) VALUES (?, ?, ?, ?, ?, ?)',
      [id, title, mediaType, category, mediaUrl, caption]
    );
    res.status(201).json({ id });
  }));

  app.delete('/api/admin/gallery/:id', requireAdmin, asyncHandler(async (req, res) => {
    const pool = await getDbReady();
    if (!pool) return void res.status(503).json({ error: 'Database unavailable.' });
    await pool.query('DELETE FROM gallery_items WHERE id = ?', [String(req.params.id)]);
    res.json({ ok: true });
  }));

  // Projects
  app.put('/api/admin/projects/:slug', requireAdmin, asyncHandler(async (req, res) => {
    const slug = String(req.params.slug || '').trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-');
    const title = String(req.body?.title || '').trim().slice(0, 140);
    const summary = String(req.body?.summary || '').trim().slice(0, 400);
    const description = String(req.body?.description || '').trim().slice(0, 2500);
    const location = String(req.body?.location || '').trim().slice(0, 160);
    const launchYear = String(req.body?.launchYear || '').trim().slice(0, 20);
    const featured = req.body?.featured ? 1 : 0;
    const sortOrder = Math.max(0, Math.min(999, Number(req.body?.order) || 1));
    const rawImageUrl = String(req.body?.imageUrl || '').trim().slice(0, 2000);
    const imageUrl = !rawImageUrl || isSafeMediaUrl(rawImageUrl, 'photo') ? rawImageUrl : '';
    if (!slug || !title || !summary) return void res.status(400).json({ error: 'Slug, title, and summary are required.' });
    const pool = await getDbReady();
    if (!pool) return void res.status(503).json({ error: 'Database unavailable.' });
    await pool.query(
      `INSERT INTO projects (slug, title, summary, description, location, launch_year, featured, sort_order, image_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         title = VALUES(title), summary = VALUES(summary), description = VALUES(description),
         location = VALUES(location), launch_year = VALUES(launch_year), featured = VALUES(featured),
         sort_order = VALUES(sort_order), image_url = VALUES(image_url)`,
      [slug, title, summary, description, location, launchYear, featured, sortOrder, imageUrl]
    );
    res.json({ ok: true });
  }));

  app.post('/api/admin/projects/seed', requireAdmin, asyncHandler(async (req, res) => {
    const items = Array.isArray(req.body?.items) ? req.body.items : [];
    const pool = await getDbReady();
    if (!pool) return void res.status(503).json({ error: 'Database unavailable.' });
    for (const p of items.slice(0, 20)) {
      const slug = String(p.slug || '').toLowerCase().replace(/[^a-z0-9-]+/g, '-');
      if (!slug) continue;
      const rawImageUrl = String(p.imageUrl || '').trim().slice(0, 2000);
      const imageUrl = !rawImageUrl || isSafeMediaUrl(rawImageUrl, 'photo') ? rawImageUrl : '';
      await pool.query(
        `INSERT INTO projects (slug, title, summary, description, location, launch_year, featured, sort_order, image_url)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           title = VALUES(title), summary = VALUES(summary), description = VALUES(description),
           location = VALUES(location), launch_year = VALUES(launch_year), featured = VALUES(featured),
           sort_order = VALUES(sort_order), image_url = VALUES(image_url)`,
        [
          slug,
          String(p.title || '').slice(0, 140),
          String(p.summary || '').slice(0, 400),
          String(p.description || '').slice(0, 2500),
          String(p.location || '').slice(0, 160),
          String(p.launchYear || '').slice(0, 20),
          p.featured ? 1 : 0,
          Number(p.order) || 1,
          imageUrl,
        ]
      );
    }
    res.json({ ok: true });
  }));

  // Page content
  app.put('/api/admin/pages/:slug', requireAdmin, asyncHandler(async (req, res) => {
    const slug = String(req.params.slug || '');
    if (!VALID_PAGE_SLUGS.has(slug)) return void res.status(400).json({ error: 'Invalid page slug.' });
    const heading = String(req.body?.heading || '').trim().slice(0, 160);
    const subheading = String(req.body?.subheading || '').trim().slice(0, 400);
    const body = String(req.body?.body || '').trim().slice(0, 3000);
    if (!heading) return void res.status(400).json({ error: 'Heading is required.' });
    const pool = await getDbReady();
    if (!pool) return void res.status(503).json({ error: 'Database unavailable.' });
    await pool.query(
      `INSERT INTO page_content (slug, heading, subheading, body)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE heading = VALUES(heading), subheading = VALUES(subheading), body = VALUES(body)`,
      [slug, heading, subheading, body]
    );
    res.json({ ok: true });
  }));

  // Settings / counters
  app.put('/api/admin/settings', requireAdmin, asyncHandler(async (req, res) => {
    const livesTouched = String(req.body?.livesTouched || '[ADD NUMBER]').trim().slice(0, 40);
    const familiesSupported = String(req.body?.familiesSupported || '[ADD NUMBER]').trim().slice(0, 40);
    const volunteersConnected = String(req.body?.volunteersConnected || '[ADD NUMBER]').trim().slice(0, 40);
    const socialInitiatives = String(req.body?.socialInitiatives || '[ADD NUMBER]').trim().slice(0, 40);
    const ytRaw = String(req.body?.youtubeVideoId || '').trim().slice(0, 32);
    const youtubeVideoId = /^[a-zA-Z0-9_\-]*$/.test(ytRaw) ? ytRaw : '';
    const pool = await getDbReady();
    if (!pool) return void res.status(503).json({ error: 'Database unavailable.' });
    await pool.query(
      `INSERT INTO site_settings (id, lives_touched, families_supported, volunteers_connected, social_initiatives, youtube_video_id)
       VALUES ('site', ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         lives_touched = VALUES(lives_touched),
         families_supported = VALUES(families_supported),
         volunteers_connected = VALUES(volunteers_connected),
         social_initiatives = VALUES(social_initiatives),
         youtube_video_id = VALUES(youtube_video_id)`,
      [livesTouched, familiesSupported, volunteersConnected, socialInitiatives, youtubeVideoId]
    );
    res.json({ ok: true });
  }));

  // Logo & Official UPI QR uploads
  app.put('/api/admin/media/:key', requireAdmin, asyncHandler(async (req, res) => {
    const key = String(req.params.key || '');
    if (key !== 'logo' && key !== 'upi_qr') return void res.status(400).json({ error: 'Invalid asset key.' });
    const mimeType = String(req.body?.mimeType || '');
    const dataUrl = String(req.body?.dataUrl || '');
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(mimeType) || !isSafeImageDataUrl(dataUrl)) {
      res.status(400).json({ error: 'Invalid image payload.' });
      return;
    }
    const pool = await getDbReady();
    if (!pool) return void res.status(503).json({ error: 'Database unavailable.' });
    await pool.query(
      `INSERT INTO media_assets (asset_key, mime_type, data_url)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE mime_type = VALUES(mime_type), data_url = VALUES(data_url)`,
      [key, mimeType, dataUrl]
    );
    res.json({ ok: true });
  }));

  // Frontend serving (Vite dev middleware vs production dist/)
  const distDir = path.resolve(__dirname, 'dist');
  const isBundledEntry = Boolean(process.argv[1] && process.argv[1].endsWith('server.js'));
  const isProd = (process.env.NODE_ENV === 'production' || isBundledEntry) && fs.existsSync(distDir);
  if (isProd) {
    app.use(express.static(distDir));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'Not found' });
        return;
      }
      const cleanName = path.basename(req.path || 'index.html');
      const candidate = path.resolve(distDir, cleanName.endsWith('.html') ? cleanName : 'index.html');
      if (candidate.startsWith(distDir + path.sep) && fs.existsSync(candidate)) {
        res.sendFile(candidate);
      } else {
        res.sendFile(path.join(distDir, 'index.html'));
      }
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'mpa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GHHF server listening on http://localhost:${PORT}`);
    if (!isDatabaseConfigured()) {
      console.log('MySQL not configured yet. Set DATABASE_URL (or DB_HOST, DB_USER, DB_PASSWORD, and DB_NAME) to enable live database storage.');
    } else {
      testConnection()
        .then(async () => {
          console.log('Connected to MySQL');
          await ensureSchema();
        })
        .catch((err) => {
          console.error('Connection error:', err);
        });
    }
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
