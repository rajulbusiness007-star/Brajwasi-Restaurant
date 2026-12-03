import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { Request, Response, NextFunction } from 'express';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { DEFAULT_PUBLIC_SITE_DATA } from './src/data/defaultStore.js';
import { buildSitemapXml } from './src/lib/sitemap.js';
import {
  ContactEnquiry,
  OrderRecord,
  PublicSiteData,
  ReservationRecord,
  SlotAvailability,
} from './src/types/restaurant.js';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const ROOT_DIR = process.cwd();
const DATA_DIR = path.resolve(ROOT_DIR, 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'restaurant-store.json');

// Session signing secret: uses env var when configured, otherwise secure random in-memory key per boot
const SESSION_SECRET = process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

interface AdminAuthRecord {
  passwordHash: string;
  salt: string;
  createdAt: string;
}

interface PersistedStore {
  publicData: PublicSiteData;
  reservations: ReservationRecord[];
  orders: OrderRecord[];
  enquiries: ContactEnquiry[];
  adminAuth: AdminAuthRecord | null;
}

function createInitialStore(): PersistedStore {
  return {
    publicData: JSON.parse(JSON.stringify(DEFAULT_PUBLIC_SITE_DATA)) as PublicSiteData,
    reservations: [],
    orders: [],
    enquiries: [],
    adminAuth: null,
  };
}

function ensureStoreFile(): PersistedStore {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(STORE_PATH)) {
    const initial = createInitialStore();
    fs.writeFileSync(STORE_PATH, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PersistedStore>;
    const fallback = createInitialStore();
    return {
      publicData: parsed.publicData ?? fallback.publicData,
      reservations: Array.isArray(parsed.reservations) ? parsed.reservations : [],
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      enquiries: Array.isArray(parsed.enquiries) ? parsed.enquiries : [],
      adminAuth: parsed.adminAuth ?? null,
    };
  } catch {
    return createInitialStore();
  }
}

let store: PersistedStore = ensureStoreFile();

function persistStore(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tempPath = `${STORE_PATH}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tempPath, STORE_PATH);
}

// ---------- Password Hashing & Token Auth ----------

function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { hash: derived, salt: actualSalt };
}

function verifyPasswordHash(password: string, expectedHash: string, salt: string): boolean {
  const actual = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHash, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

function verifyPlainPasscodeTimingSafe(input: string, envPasscode: string): boolean {
  const inputDigest = crypto.createHash('sha256').update(input).digest();
  const expectedDigest = crypto.createHash('sha256').update(envPasscode).digest();
  return crypto.timingSafeEqual(inputDigest, expectedDigest);
}

function signAdminToken(): string {
  const payload = {
    role: 'admin',
    iat: Date.now(),
    exp: Date.now() + 8 * 60 * 60 * 1000, // 8 hours
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

function verifyAdminToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [encodedPayload, signature] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  const sigBuf = Buffer.from(signature, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return false;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return parsed.role === 'admin' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Admin authentication required.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  if (!verifyAdminToken(token)) {
    res.status(401).json({ error: 'Invalid or expired admin session.' });
    return;
  }
  next();
}

// ---------- Rate Limiting & Validation Helpers ----------

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function createRateLimiter(bucketKey: string, maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const ip =
      (typeof req.headers['x-forwarded-for'] === 'string'
        ? req.headers['x-forwarded-for'].split(',')[0]?.trim()
        : undefined) ||
      req.ip ||
      'unknown';
    const key = `${bucketKey}:${ip}`;
    const now = Date.now();
    const existing = rateBuckets.get(key);
    if (!existing || existing.resetAt <= now) {
      rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (existing.count >= maxRequests) {
      res.status(429).json({
        error: 'Too many requests. Please wait a few minutes before trying again.',
      });
      return;
    }
    existing.count += 1;
    next();
  };
}

function sanitizeText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 160;
}

function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/[^\d]/g, '');
  return digits.length >= 7 && digits.length <= 18;
}

function isSafeHttpUrl(url: string): boolean {
  if (!url) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function parseMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return -1;
  return h * 60 + m;
}

function formatTimeLabel(hhmm: string): string {
  const [hRaw, mRaw] = hhmm.split(':').map(Number);
  if (Number.isNaN(hRaw) || Number.isNaN(mRaw)) return hhmm;
  const period = hRaw >= 12 ? 'PM' : 'AM';
  const h12 = hRaw % 12 === 0 ? 12 : hRaw % 12;
  return `${h12}:${String(mRaw).padStart(2, '0')} ${period}`;
}

function getDayKeyFromDateString(dateStr: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (Number.isNaN(dt.getTime())) return null;
  const keys = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  return keys[dt.getUTCDay()] ?? null;
}

function computeSlotsForDate(dateStr: string, guests: number): {
  isOpen: boolean;
  reason?: string;
  slots: SlotAvailability[];
} {
  const dayKey = getDayKeyFromDateString(dateStr);
  if (!dayKey) {
    return { isOpen: false, reason: 'Invalid date format.', slots: [] };
  }
  const todayStr = new Date().toISOString().slice(0, 10);
  if (dateStr < todayStr) {
    return { isOpen: false, reason: 'Past dates cannot be booked.', slots: [] };
  }

  const settings = store.publicData.reservationSettings;
  if (guests < 1 || guests > settings.maxGuestsPerBooking) {
    return {
      isOpen: false,
      reason: `Online requests support 1 to ${settings.maxGuestsPerBooking} guests. For larger parties, please contact us directly.`,
      slots: [],
    };
  }

  const daySchedule = settings.openingHours.find((d) => d.day === dayKey);
  if (!daySchedule || !daySchedule.isOpen) {
    return { isOpen: false, reason: 'The restaurant is closed on this day.', slots: [] };
  }

  const openMin = parseMinutes(daySchedule.openTime);
  const closeMin = parseMinutes(daySchedule.closeTime);
  const lastSeatingMin = closeMin - 45; // Last seating 45m before closing
  if (openMin < 0 || closeMin <= openMin) {
    return { isOpen: false, reason: 'Service hours are not configured for this day.', slots: [] };
  }

  const interval = Math.max(15, Math.min(60, settings.slotIntervalMinutes || 30));
  const now = new Date();
  const isToday = dateStr === todayStr;
  const currentMin = now.getHours() * 60 + now.getMinutes() + (settings.minLeadMinutes || 60);

  const slots: SlotAvailability[] = [];
  for (let t = openMin; t <= lastSeatingMin; t += interval) {
    const hh = String(Math.floor(t / 60)).padStart(2, '0');
    const mm = String(t % 60).padStart(2, '0');
    const timeStr = `${hh}:${mm}`;

    const bookedCovers = store.reservations
      .filter(
        (r) =>
          r.date === dateStr &&
          r.time === timeStr &&
          r.status !== 'cancelled' &&
          r.status !== 'declined'
      )
      .reduce((acc, r) => acc + r.guests, 0);

    const remainingCovers = Math.max(0, settings.maxCoversPerSlot - bookedCovers);
    const passesLeadTime = !isToday || t >= currentMin;
    const available = passesLeadTime && remainingCovers >= guests;

    slots.push({
      time: timeStr,
      label: formatTimeLabel(timeStr),
      bookedCovers,
      remainingCovers,
      available,
    });
  }

  return { isOpen: true, slots };
}

async function forwardWebhook(envVarName: string, payload: Record<string, unknown>): Promise<void> {
  const targetUrl = process.env[envVarName]?.trim();
  if (!targetUrl || !isSafeHttpUrl(targetUrl)) return;
  try {
    const parsed = new URL(targetUrl);
    if (
      parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1' ||
      parsed.hostname === '169.254.169.254'
    ) {
      return;
    }
    await fetch(targetUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    // Do not fail primary guest transaction if optional external notification webhook fails
  }
}

// ---------- Express Server Setup ----------

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);

  // Security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Strict CORS handling if configured
  const allowedOrigins = (process.env.CORS_ALLOWED_ORIGIN || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && allowedOrigins.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    }
    if (req.method === 'OPTIONS') {
      res.sendStatus(204);
      return;
    }
    next();
  });

  app.use(express.json({ limit: '1mb' }));

  // ---------- SEO Routes: robots.txt & sitemap.xml ----------
  app.get('/robots.txt', (req, res) => {
    const baseUrl =
      process.env.APP_URL?.trim().replace(/\/+$/, '') || `${req.protocol}://${req.get('host')}`;
    res.type('text/plain').send(
      `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${baseUrl}/sitemap.xml\n`
    );
  });

  app.get('/sitemap.xml', (req, res) => {
    const envUrl = process.env.APP_URL?.trim();
    const baseUrl =
      envUrl && envUrl !== 'MY_APP_URL'
        ? envUrl.replace(/\/+$/, '')
        : `${req.protocol}://${req.get('host')}`;
    const includeOrderRoute = store.publicData.orderingSettings.mode !== 'disabled';
    res.type('application/xml').send(buildSitemapXml(baseUrl, { includeOrderRoute }));
  });

  // ---------- Public API ----------
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/public/site-data', (_req, res) => {
    res.json(store.publicData);
  });

  app.get('/api/reservations/availability', (req, res) => {
    const dateStr = sanitizeText(req.query.date, 10);
    const guests = Number(req.query.guests) || 2;
    const result = computeSlotsForDate(dateStr, guests);
    res.json(result);
  });

  const bookingLimiter = createRateLimiter('reservations', 8, 15 * 60 * 1000);
  app.post('/api/reservations', bookingLimiter, async (req, res) => {
    const body = req.body as Record<string, unknown>;

    // Honeypot anti-spam check
    if (typeof body.website === 'string' && body.website.trim().length > 0) {
      res.status(400).json({ error: 'Submission rejected.' });
      return;
    }

    const customerName = sanitizeText(body.customerName, 120);
    const email = sanitizeText(body.email, 160).toLowerCase();
    const phone = sanitizeText(body.phone, 40);
    const guests = Number(body.guests);
    const date = sanitizeText(body.date, 10);
    const time = sanitizeText(body.time, 5);
    const occasion = sanitizeText(body.occasion, 80);
    const specialRequests = sanitizeText(body.specialRequests, 500);
    const consent = Boolean(body.consent);

    if (!customerName || customerName.length < 2) {
      res.status(400).json({ error: 'Please enter your full name.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (!isValidPhone(phone)) {
      res.status(400).json({ error: 'Please provide a valid phone number.' });
      return;
    }
    if (!consent) {
      res.status(400).json({ error: 'Please confirm consent so we can process your booking request.' });
      return;
    }
    if (!Number.isInteger(guests) || guests < 1) {
      res.status(400).json({ error: 'Please select a valid party size.' });
      return;
    }

    const availability = computeSlotsForDate(date, guests);
    if (!availability.isOpen) {
      res.status(400).json({ error: availability.reason || 'Selected date is unavailable.' });
      return;
    }

    const chosenSlot = availability.slots.find((s) => s.time === time);
    if (!chosenSlot || !chosenSlot.available) {
      res.status(409).json({
        error: 'The selected time slot is no longer available for this party size. Please choose another time.',
      });
      return;
    }

    const settings = store.publicData.reservationSettings;
    const status: ReservationRecord['status'] =
      settings.mode === 'auto_confirm_capacity' ? 'confirmed' : 'pending_confirmation';

    const nowIso = new Date().toISOString();
    const referenceCode = `RES-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const record: ReservationRecord = {
      id: crypto.randomUUID(),
      referenceCode,
      customerName,
      email,
      phone,
      guests,
      date,
      time,
      occasion,
      specialRequests,
      status,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    store.reservations.unshift(record);
    persistStore();
    void forwardWebhook('BOOKING_WEBHOOK_URL', { type: 'reservation_created', record });

    res.status(201).json({
      reservation: record,
      message:
        status === 'confirmed'
          ? 'Your table reservation is confirmed.'
          : 'Your reservation enquiry has been received and is pending restaurant confirmation.',
    });
  });

  const lookupLimiter = createRateLimiter('lookup', 15, 15 * 60 * 1000);
  app.post('/api/reservations/lookup', lookupLimiter, (req, res) => {
    const body = req.body as Record<string, unknown>;
    const referenceCode = sanitizeText(body.referenceCode, 20).toUpperCase();
    const email = sanitizeText(body.email, 160).toLowerCase();

    if (!referenceCode || !isValidEmail(email)) {
      res.status(400).json({ error: 'Enter both your booking reference code and email address.' });
      return;
    }

    const found = store.reservations.find(
      (r) => r.referenceCode === referenceCode && r.email === email
    );
    if (!found) {
      res.status(404).json({ error: 'No reservation found matching that reference code and email.' });
      return;
    }
    res.json({ reservation: found });
  });

  app.post('/api/reservations/cancel', lookupLimiter, (req, res) => {
    const body = req.body as Record<string, unknown>;
    const referenceCode = sanitizeText(body.referenceCode, 20).toUpperCase();
    const email = sanitizeText(body.email, 160).toLowerCase();

    if (!referenceCode || !isValidEmail(email)) {
      res.status(400).json({ error: 'Reference code and email are required to cancel.' });
      return;
    }

    const found = store.reservations.find(
      (r) => r.referenceCode === referenceCode && r.email === email
    );
    if (!found) {
      res.status(404).json({ error: 'No matching reservation found.' });
      return;
    }
    if (found.status === 'cancelled') {
      res.json({ reservation: found, message: 'This reservation was already cancelled.' });
      return;
    }
    found.status = 'cancelled';
    found.updatedAt = new Date().toISOString();
    persistStore();
    void forwardWebhook('BOOKING_WEBHOOK_URL', { type: 'reservation_cancelled', record: found });

    res.json({ reservation: found, message: 'Your reservation has been cancelled.' });
  });

  const orderLimiter = createRateLimiter('orders', 8, 15 * 60 * 1000);
  app.post('/api/orders', orderLimiter, async (req, res) => {
    const orderingSettings = store.publicData.orderingSettings;
    if (orderingSettings.mode !== 'request') {
      res.status(400).json({
        error: 'Direct online order requests are currently disabled by the restaurant.',
      });
      return;
    }

    const body = req.body as Record<string, unknown>;
    if (typeof body.website === 'string' && body.website.trim().length > 0) {
      res.status(400).json({ error: 'Submission rejected.' });
      return;
    }

    const fulfillmentType = body.fulfillmentType === 'delivery' ? 'delivery' : 'pickup';
    if (fulfillmentType === 'delivery' && !orderingSettings.supportsDelivery) {
      res.status(400).json({ error: 'Delivery is not currently available.' });
      return;
    }
    if (fulfillmentType === 'pickup' && !orderingSettings.supportsPickup) {
      res.status(400).json({ error: 'Pickup is not currently available.' });
      return;
    }

    const customerName = sanitizeText(body.customerName, 120);
    const email = sanitizeText(body.email, 160).toLowerCase();
    const phone = sanitizeText(body.phone, 40);
    const deliveryAddress = sanitizeText(body.deliveryAddress, 300);
    const notes = sanitizeText(body.notes, 400);
    const consent = Boolean(body.consent);
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (!customerName || !isValidEmail(email) || !isValidPhone(phone) || !consent) {
      res.status(400).json({
        error: 'Valid customer name, email, phone number, and consent are required.',
      });
      return;
    }
    if (fulfillmentType === 'delivery' && deliveryAddress.length < 8) {
      res.status(400).json({ error: 'Please provide a complete delivery address.' });
      return;
    }
    if (rawItems.length === 0 || rawItems.length > 40) {
      res.status(400).json({ error: 'Your order must include at least one menu item.' });
      return;
    }

    // Reconstruct every item strictly from authoritative server menu prices
    const resolvedItems: OrderRecord['items'] = [];
    let subtotal = 0;
    let hasUnpricedItems = false;

    for (const raw of rawItems) {
      if (!raw || typeof raw !== 'object') continue;
      const entry = raw as Record<string, unknown>;
      const menuItemId = sanitizeText(entry.menuItemId, 80);
      const quantity = Number(entry.quantity);
      if (!menuItemId || !Number.isInteger(quantity) || quantity < 1 || quantity > 25) {
        res.status(400).json({ error: 'Invalid item quantity in order.' });
        return;
      }
      const catalogItem = store.publicData.menuItems.find(
        (m) => m.id === menuItemId && m.isAvailable
      );
      if (!catalogItem) {
        res.status(400).json({ error: 'One or more selected items are no longer available.' });
        return;
      }
      if (catalogItem.price === null || typeof catalogItem.price !== 'number') {
        hasUnpricedItems = true;
      } else {
        subtotal += catalogItem.price * quantity;
      }
      resolvedItems.push({
        menuItemId: catalogItem.id,
        name: catalogItem.name,
        unitPrice: catalogItem.price,
        quantity,
        selectedOption: sanitizeText(entry.selectedOption, 80) || undefined,
        notes: sanitizeText(entry.notes, 160) || undefined,
      });
    }

    const taxAmount = Number(((subtotal * (orderingSettings.taxRatePercent || 0)) / 100).toFixed(2));
    const deliveryFee =
      fulfillmentType === 'delivery' ? Number((orderingSettings.deliveryFee || 0).toFixed(2)) : 0;
    const total = Number((subtotal + taxAmount + deliveryFee).toFixed(2));

    const orderRecord: OrderRecord = {
      id: crypto.randomUUID(),
      orderNumber: `ORD-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      fulfillmentType,
      customerName,
      email,
      phone,
      deliveryAddress: fulfillmentType === 'delivery' ? deliveryAddress : '',
      notes,
      items: resolvedItems,
      subtotal: Number(subtotal.toFixed(2)),
      taxAmount,
      deliveryFee,
      total,
      hasUnpricedItems,
      status: 'pending_confirmation',
      createdAt: new Date().toISOString(),
    };

    store.orders.unshift(orderRecord);
    persistStore();
    void forwardWebhook('ORDER_WEBHOOK_URL', { type: 'order_requested', order: orderRecord });

    res.status(201).json({
      order: orderRecord,
      message:
        'Order request received. Payment is settled in person or once the restaurant confirms your order.',
    });
  });

  const contactLimiter = createRateLimiter('contact', 6, 15 * 60 * 1000);
  app.post('/api/contact', contactLimiter, async (req, res) => {
    const body = req.body as Record<string, unknown>;
    if (typeof body.website === 'string' && body.website.trim().length > 0) {
      res.status(400).json({ error: 'Submission rejected.' });
      return;
    }

    const name = sanitizeText(body.name, 120);
    const email = sanitizeText(body.email, 160).toLowerCase();
    const phone = sanitizeText(body.phone, 40);
    const subject = sanitizeText(body.subject, 120);
    const message = sanitizeText(body.message, 2000);
    const consent = Boolean(body.consent);

    if (!name || !isValidEmail(email) || !subject || message.length < 10 || !consent) {
      res.status(400).json({
        error: 'Please fill in your name, a valid email, subject, message (min 10 chars), and consent.',
      });
      return;
    }

    const enquiry: ContactEnquiry = {
      id: crypto.randomUUID(),
      name,
      email,
      phone,
      subject,
      message,
      status: 'new',
      createdAt: new Date().toISOString(),
    };

    store.enquiries.unshift(enquiry);
    persistStore();
    void forwardWebhook('CONTACT_WEBHOOK_URL', { type: 'contact_enquiry', enquiry });

    res.status(201).json({
      enquiry,
      message: 'Thank you. Your message has been sent to the restaurant team.',
    });
  });

  // ---------- Admin Authentication & Protected CMS Routes ----------

  app.get('/api/admin/status', (_req, res) => {
    const hasEnvPasscode = Boolean(process.env.ADMIN_PASSCODE?.trim());
    const hasClaimedHash = Boolean(store.adminAuth?.passwordHash);
    res.json({
      configured: hasEnvPasscode || hasClaimedHash,
      usingEnv: hasEnvPasscode,
    });
  });

  const authLimiter = createRateLimiter('admin_auth', 10, 15 * 60 * 1000);
  app.post('/api/admin/bootstrap', authLimiter, (req, res) => {
    if (process.env.ADMIN_PASSCODE?.trim() || store.adminAuth?.passwordHash) {
      res.status(409).json({ error: 'Admin access is already configured.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const password = typeof body.password === 'string' ? body.password : '';
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Choose an admin password between 8 and 128 characters.' });
      return;
    }
    const { hash, salt } = hashPassword(password);
    store.adminAuth = {
      passwordHash: hash,
      salt,
      createdAt: new Date().toISOString(),
    };
    persistStore();
    res.status(201).json({ token: signAdminToken() });
  });

  app.post('/api/admin/login', authLimiter, (req, res) => {
    const body = req.body as Record<string, unknown>;
    const password = typeof body.password === 'string' ? body.password : '';
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();

    if (envPasscode) {
      if (!verifyPlainPasscodeTimingSafe(password, envPasscode)) {
        res.status(401).json({ error: 'Invalid admin passcode.' });
        return;
      }
      res.json({ token: signAdminToken() });
      return;
    }

    if (!store.adminAuth) {
      res.status(400).json({ error: 'Admin password has not been set up yet.' });
      return;
    }

    if (!verifyPasswordHash(password, store.adminAuth.passwordHash, store.adminAuth.salt)) {
      res.status(401).json({ error: 'Invalid admin password.' });
      return;
    }

    res.json({ token: signAdminToken() });
  });

  app.get('/api/admin/dashboard', requireAdmin, (_req, res) => {
    res.json({
      publicData: store.publicData,
      reservations: store.reservations,
      orders: store.orders,
      enquiries: store.enquiries,
    });
  });

  app.put('/api/admin/site-data', requireAdmin, (req, res) => {
    const incoming = req.body as Partial<PublicSiteData>;
    if (!incoming || typeof incoming !== 'object') {
      res.status(400).json({ error: 'Invalid site data payload.' });
      return;
    }
    // Validate external URLs if provided
    if (incoming.profile) {
      const urlsToCheck = [
        incoming.profile.directionsUrl,
        incoming.profile.menuPdfUrl,
        incoming.profile.googleReviewsUrl,
        incoming.profile.instagramUrl,
        incoming.profile.facebookUrl,
      ];
      if (urlsToCheck.some((u) => u && !isSafeHttpUrl(u))) {
        res.status(400).json({ error: 'All external links must use http:// or https://.' });
        return;
      }
      store.publicData.profile = incoming.profile;
    }
    if (incoming.reservationSettings) {
      if (
        incoming.reservationSettings.externalBookingUrl &&
        !isSafeHttpUrl(incoming.reservationSettings.externalBookingUrl)
      ) {
        res.status(400).json({ error: 'External booking URL must use http:// or https://.' });
        return;
      }
      store.publicData.reservationSettings = incoming.reservationSettings;
    }
    if (incoming.orderingSettings) {
      if (
        incoming.orderingSettings.externalOrderingUrl &&
        !isSafeHttpUrl(incoming.orderingSettings.externalOrderingUrl)
      ) {
        res.status(400).json({ error: 'External ordering URL must use http:// or https://.' });
        return;
      }
      store.publicData.orderingSettings = incoming.orderingSettings;
    }
    if (Array.isArray(incoming.categories)) {
      store.publicData.categories = incoming.categories
        .map((c) => sanitizeText(c, 50))
        .filter(Boolean);
    }
    if (Array.isArray(incoming.menuItems)) {
      store.publicData.menuItems = incoming.menuItems;
    }
    if (Array.isArray(incoming.gallery)) {
      store.publicData.gallery = incoming.gallery;
    }
    if (Array.isArray(incoming.reviews)) {
      store.publicData.reviews = incoming.reviews;
    }
    if (Array.isArray(incoming.offers)) {
      store.publicData.offers = incoming.offers;
    }
    if (Array.isArray(incoming.faqs)) {
      store.publicData.faqs = incoming.faqs;
    }

    persistStore();
    res.json({ publicData: store.publicData });
  });

  app.patch('/api/admin/reservations/:id', requireAdmin, (req, res) => {
    const { id } = req.params;
    const status = (req.body as { status?: ReservationRecord['status'] })?.status;
    if (!status || !['pending_confirmation', 'confirmed', 'cancelled', 'declined'].includes(status)) {
      res.status(400).json({ error: 'Invalid reservation status.' });
      return;
    }
    const target = store.reservations.find((r) => r.id === id);
    if (!target) {
      res.status(404).json({ error: 'Reservation not found.' });
      return;
    }
    target.status = status;
    target.updatedAt = new Date().toISOString();
    persistStore();
    res.json({ reservation: target });
  });

  app.patch('/api/admin/orders/:id', requireAdmin, (req, res) => {
    const { id } = req.params;
    const status = (req.body as { status?: OrderRecord['status'] })?.status;
    if (
      !status ||
      !['pending_confirmation', 'accepted', 'preparing', 'ready', 'completed', 'cancelled'].includes(
        status
      )
    ) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }
    const target = store.orders.find((o) => o.id === id);
    if (!target) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    target.status = status;
    persistStore();
    res.json({ order: target });
  });

  app.patch('/api/admin/enquiries/:id', requireAdmin, (req, res) => {
    const { id } = req.params;
    const status = (req.body as { status?: ContactEnquiry['status'] })?.status;
    if (!status || !['new', 'replied', 'archived'].includes(status)) {
      res.status(400).json({ error: 'Invalid enquiry status.' });
      return;
    }
    const target = store.enquiries.find((e) => e.id === id);
    if (!target) {
      res.status(404).json({ error: 'Enquiry not found.' });
      return;
    }
    target.status = status;
    persistStore();
    res.json({ enquiry: target });
  });

  // Return 404 JSON for unknown /api routes
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // ---------- Vite / Static SPA Middleware ----------
  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Restaurant server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
