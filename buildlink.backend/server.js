'use strict';

const http = require('node:http');
const path = require('node:path');
const { promisify } = require('node:util');
const { DatabaseSync } = require('node:sqlite');
const { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } = require('node:crypto');
const {
  chmod,
  cp,
  mkdir,
  readFile: readFileFromDisk,
  readdir,
  rm,
  stat,
  unlink,
  writeFile,
} = require('node:fs/promises');

if (process.platform !== 'win32') process.umask(0o077);

const HOST = process.env.HOST || (process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1');
const PORT = Number(process.env.PORT || 3000);
const FRONTEND_DIR = path.resolve(process.env.FRONTEND_DIR || path.join(__dirname, '..', 'buildlink.frontend'));
const PUBLIC_API_ORIGIN = String(process.env.PUBLIC_API_ORIGIN || '')
  .trim()
  .replace(/\/$/, '');
const FRONTEND_ORIGINS = new Set(String(process.env.FRONTEND_ORIGINS || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean));
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, 'data'));
const REQUESTS_FILE = path.join(DATA_DIR, 'requests.json');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const RATINGS_FILE = path.join(DATA_DIR, 'ratings.json');
const FEEDBACK_MEDIA_FILE = path.join(DATA_DIR, 'feedback-media.json');
const DATABASE_FILE = path.join(DATA_DIR, 'buildlink.sqlite');
const BACKUPS_DIR = path.join(DATA_DIR, 'backups');
const DOCUMENTS_DIR = path.join(DATA_DIR, 'verification-documents');
const MEDIA_DIR = path.join(DATA_DIR, 'media');
const LOCATIONS_FILE = path.join(__dirname, 'data', 'kenya-locations.json');
const MAX_BODY_BYTES = 16 * 1024;
const MAX_DOCUMENT_BYTES = 5 * 1024 * 1024;
const MAX_PROFILE_PHOTO_BYTES = 5 * 1024 * 1024;
const MAX_FEEDBACK_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_FEEDBACK_VIDEO_BYTES = 50 * 1024 * 1024;
const MAX_FEEDBACK_MEDIA_COUNT = 5;
const MAX_PORTFOLIO_ITEMS = 6;
const PORTFOLIO_STORAGE_NAME = /^[\da-f-]{36}\.(jpg|png|webp|mp4|webm)$/;
const NOTIFICATION_CHANNELS = new Set(['email', 'sms', 'whatsapp']);
const SESSION_COOKIE = process.env.NODE_ENV === 'production'
  ? '__Host-buildlink_session'
  : 'buildlink_session';
const SESSION_MAX_AGE_SECONDS = 8 * 60 * 60;
const SESSION_MAX_AGE_MS = SESSION_MAX_AGE_SECONDS * 1000;
const LOGIN_RATE_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_EMAIL_IP_LIMIT = 8;
const LOGIN_IP_LIMIT = 40;
const REGISTRATION_RATE_WINDOW_MS = 60 * 60 * 1000;
const REGISTRATION_IP_LIMIT = 5;
const PROJECT_REQUEST_RATE_WINDOW_MS = 60 * 60 * 1000;
const PROJECT_REQUEST_IP_LIMIT = 12;
const BACKUP_INTERVAL_MS = 24 * 60 * 60 * 1000;
const BACKUP_RETENTION_COUNT = 14;
const scryptAsync = promisify(scrypt);
const sessions = new Map();
const sessionTokensByUserId = new Map();
const requestRateLimits = new Map();
const DUMMY_PASSWORD_USER = {
  salt: '00112233445566778899aabbccddeeff',
  passwordHash: '0'.repeat(128),
};
const dataCollections = new Map([
  [USERS_FILE, 'users'],
  [REQUESTS_FILE, 'requests'],
  [RATINGS_FILE, 'ratings'],
  [FEEDBACK_MEDIA_FILE, 'feedback_media'],
]);

let locations = {};
let regions = [];
let database;

const trades = [
  { id: 'architect', name: 'Architect' },
  { id: 'structural-engineer', name: 'Structural Engineer' },
  { id: 'quantity-surveyor', name: 'Quantity Surveyor' },
  { id: 'land-surveyor', name: 'Land Surveyor' },
  { id: 'main-contractor', name: 'Main Contractor' },
  { id: 'mason', name: 'Mason' },
  { id: 'electrician', name: 'Electrician' },
  { id: 'plumber', name: 'Plumber' },
  { id: 'roofer', name: 'Roofer' },
  { id: 'carpenter', name: 'Carpenter' },
  { id: 'tiler', name: 'Tiler' },
  { id: 'cabinet-maker', name: 'Cabinet Maker' },
];

const projectTypes = [
  { id: 'residential', label: 'Residential construction' },
  { id: 'commercial', label: 'Commercial construction' },
  { id: 'renovation', label: 'Renovation or extension' },
  { id: 'other', label: 'Other' },
];

function projectTypeLabel(id) {
  return projectTypes.find((type) => type.id === id)?.label || 'Construction project';
}

const supplierCategories = [
  { id: 'cement', name: 'Cement and concrete' },
  { id: 'steel', name: 'Steel and reinforcement' },
  { id: 'timber', name: 'Timber and wood products' },
  { id: 'roofing', name: 'Roofing materials' },
  { id: 'electrical', name: 'Electrical supplies' },
  { id: 'plumbing', name: 'Plumbing supplies' },
  { id: 'tiles-finishes', name: 'Tiles and finishes' },
  { id: 'paint', name: 'Paint and coatings' },
  { id: 'aggregates', name: 'Sand, stone, and aggregates' },
  { id: 'hardware', name: 'Hardware and general building materials' },
  { id: 'equipment-hire', name: 'Equipment and machinery hire' },
];

let writeQueue = Promise.resolve();
let dataRevision = 0;
const dataUpdateListeners = new Set();

function publishDataChange(collection) {
  dataRevision += 1;
  const payload = { revision: dataRevision, collection };
  for (const listener of dataUpdateListeners) {
    try {
      listener(payload);
    } catch {
      dataUpdateListeners.delete(listener);
    }
  }
}

function publicPath(resourcePath) {
  return PUBLIC_API_ORIGIN ? `${PUBLIC_API_ORIGIN}${resourcePath}` : resourcePath;
}

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  response.end(JSON.stringify(payload));
}

function setSecurityHeaders(request, response) {
  const csp = [
    "default-src 'self'",
    "base-uri 'self'",
    "object-src 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "script-src 'self'",
    "style-src 'self'",
    "font-src 'self'",
    "img-src 'self' blob:",
    "media-src 'self' blob:",
    "connect-src 'self'",
  ];
  if (process.env.NODE_ENV === 'production') csp.push('upgrade-insecure-requests');

  response.setHeader('Content-Security-Policy', csp.join('; '));
  response.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  let apiRequest = false;
  try {
    apiRequest = new URL(request.url || '/', 'http://localhost').pathname.startsWith('/api/');
  } catch {
    apiRequest = false;
  }
  response.setHeader(
    'Cross-Origin-Resource-Policy',
    apiRequest && FRONTEND_ORIGINS.size ? 'cross-origin' : 'same-origin',
  );
  response.setHeader('Origin-Agent-Cluster', '?1');
  response.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
  response.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('X-Frame-Options', 'DENY');
  response.setHeader('X-DNS-Prefetch-Control', 'off');
  response.setHeader('X-Permitted-Cross-Domain-Policies', 'none');
  if (process.env.NODE_ENV === 'production') {
    response.setHeader('Strict-Transport-Security', 'max-age=31536000');
  }
}

function applyCors(request, response) {
  const origin = request.headers.origin;
  if (typeof origin !== 'string' || !FRONTEND_ORIGINS.has(origin)) return;
  response.setHeader('Access-Control-Allow-Origin', origin);
  response.setHeader('Access-Control-Allow-Credentials', 'true');
  response.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, DELETE, OPTIONS');
  response.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, X-Document-Name, X-Media-Name, X-Client-Token, X-Media-Target-Type, X-Media-Target-Id',
  );
  response.setHeader('Access-Control-Expose-Headers', 'Retry-After');
  response.setHeader('Access-Control-Max-Age', '600');
  response.setHeader('Vary', 'Origin');
}

function isSameOriginMutation(request) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) return true;
  const origin = request.headers.origin;
  if (typeof origin === 'string' && FRONTEND_ORIGINS.has(origin)) return true;
  const fetchSite = request.headers['sec-fetch-site'];
  if (fetchSite && !['same-origin', 'none'].includes(fetchSite)) return false;
  if (!origin) return true;
  try {
    const originUrl = new URL(origin);
    return ['http:', 'https:'].includes(originUrl.protocol)
      && originUrl.host.toLowerCase() === (request.headers.host || '').toLowerCase();
  } catch {
    return false;
  }
}

function rateLimitKey(request, scope, identity = '') {
  const forwardedFor = request.headers['x-forwarded-for'];
  const forwardedAddress = process.env.TRUST_PROXY === 'true' && typeof forwardedFor === 'string'
    ? forwardedFor.split(',')[0].trim()
    : '';
  const address = forwardedAddress || request.socket.remoteAddress || 'unknown';
  const digest = createHash('sha256').update(identity).digest('hex');
  return `${scope}:${address}:${digest}`;
}

function getRateLimitEntry(key, windowMs) {
  const now = Date.now();
  let entry = requestRateLimits.get(key);
  if (!entry || entry.resetAt <= now) {
    if (requestRateLimits.size >= 8192) {
      for (const [entryKey, candidate] of requestRateLimits) {
        if (candidate.resetAt <= now) requestRateLimits.delete(entryKey);
        if (requestRateLimits.size < 6144) break;
      }
      while (requestRateLimits.size >= 8192) {
        requestRateLimits.delete(requestRateLimits.keys().next().value);
      }
    }
    entry = { count: 0, resetAt: now + windowMs };
    requestRateLimits.set(key, entry);
  }
  return entry;
}

function rateLimitWait(key, limit, windowMs) {
  const entry = requestRateLimits.get(key);
  if (!entry || entry.resetAt <= Date.now() || entry.count < limit) return 0;
  return Math.max(1, Math.ceil((entry.resetAt - Date.now()) / 1000));
}

function recordRateLimitFailure(key, windowMs) {
  getRateLimitEntry(key, windowMs).count += 1;
}

function consumeRateLimit(request, response, scope, identity, limit, windowMs, message) {
  const key = rateLimitKey(request, scope, identity);
  const retryAfter = rateLimitWait(key, limit, windowMs);
  if (retryAfter) {
    response.setHeader('Retry-After', String(retryAfter));
    sendJson(response, 429, { error: message });
    return false;
  }
  recordRateLimitFailure(key, windowMs);
  return true;
}

async function readJsonInput(request, response) {
  if (!request.headers['content-type']?.startsWith('application/json')) {
    sendJson(response, 415, { error: 'Content-Type must be application/json.' });
    return null;
  }

  try {
    const input = await readJsonBody(request);
    if (!input || typeof input !== 'object' || Array.isArray(input)) {
      sendJson(response, 400, { error: 'Request must be a JSON object.' });
      return null;
    }
    return input;
  } catch (error) {
    sendJson(response, error.statusCode || 400, { error: error.message });
    return null;
  }
}

function databaseCollection(filePath) {
  const collection = dataCollections.get(path.resolve(filePath));
  if (!collection) throw new Error('Unknown JengaLink data collection.');
  return collection;
}

function readCollection(collection) {
  return database.prepare(
    'SELECT payload FROM records WHERE collection = ? ORDER BY ordinal',
  ).all(collection).map((row) => JSON.parse(row.payload));
}

async function readFile(filePath, encoding) {
  const collection = dataCollections.get(path.resolve(filePath));
  if (!collection) return readFileFromDisk(filePath, encoding);
  const contents = JSON.stringify(readCollection(collection));
  return encoding ? contents : Buffer.from(contents);
}

async function securePrivateDataPermissions(directory = DATA_DIR) {
  if (process.platform === 'win32') return;
  await chmod(directory, 0o700);
  const entries = await readdir(directory, { withFileTypes: true });
  for (const entry of entries) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isSymbolicLink()) continue;
    if (entry.isDirectory()) {
      await securePrivateDataPermissions(entryPath);
    } else if (entry.isFile()) {
      await chmod(entryPath, 0o600);
    }
  }
}

async function updateJsonFile(filePath, update) {
  const operation = writeQueue.then(async () => {
    const collection = databaseCollection(filePath);
    const records = readCollection(collection);
    const before = JSON.stringify(records);
    const result = await update(records);
    const changed = JSON.stringify(records) !== before;
    database.exec('BEGIN IMMEDIATE');
    try {
      database.prepare('DELETE FROM records WHERE collection = ?').run(collection);
      const insert = database.prepare(
        'INSERT INTO records (collection, record_id, ordinal, payload) VALUES (?, ?, ?, ?)',
      );
      records.forEach((record, ordinal) => {
        insert.run(collection, String(record.id || ordinal), ordinal, JSON.stringify(record));
      });
      database.exec('COMMIT');
    } catch (error) {
      database.exec('ROLLBACK');
      throw error;
    }
    if (changed) publishDataChange(collection);
    return result;
  });
  writeQueue = operation.catch(() => {});
  return operation;
}

async function initializeDatabase() {
  await mkdir(BACKUPS_DIR, { recursive: true });
  database = new DatabaseSync(DATABASE_FILE);
  database.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    PRAGMA secure_delete = ON;
    CREATE TABLE IF NOT EXISTS records (
      collection TEXT NOT NULL,
      record_id TEXT NOT NULL,
      ordinal INTEGER NOT NULL,
      payload TEXT NOT NULL CHECK (json_valid(payload)),
      PRIMARY KEY (collection, record_id),
      UNIQUE (collection, ordinal)
    );
    CREATE TABLE IF NOT EXISTS metadata (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS daily_visitors (
      day TEXT NOT NULL,
      visitor_id TEXT NOT NULL,
      PRIMARY KEY (day, visitor_id)
    );
    CREATE TABLE IF NOT EXISTS sign_ins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      day TEXT NOT NULL,
      user_id TEXT NOT NULL,
      signed_in_at TEXT NOT NULL
    );
  `);

  if (database.prepare('SELECT value FROM metadata WHERE key = ?').get('json_migration_v1')) return;

  const legacyCollections = [
    [USERS_FILE, 'users'],
    [REQUESTS_FILE, 'requests'],
    [RATINGS_FILE, 'ratings'],
    [FEEDBACK_MEDIA_FILE, 'feedback_media'],
  ];
  const imported = [];
  for (const [legacyFile, collection] of legacyCollections) {
    let records;
    try {
      records = JSON.parse(await readFileFromDisk(legacyFile, 'utf8'));
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      records = [];
    }
    if (!Array.isArray(records)) throw new Error(`Legacy ${collection} data must be a JSON array.`);
    imported.push([collection, records]);
  }

  database.exec('BEGIN IMMEDIATE');
  try {
    const insert = database.prepare(
      'INSERT INTO records (collection, record_id, ordinal, payload) VALUES (?, ?, ?, ?)',
    );
    imported.forEach(([collection, records]) => {
      records.forEach((record, ordinal) => {
        insert.run(collection, String(record.id || ordinal), ordinal, JSON.stringify(record));
      });
    });
    database.prepare('INSERT INTO metadata (key, value) VALUES (?, ?)').run(
      'json_migration_v1',
      new Date().toISOString(),
    );
    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }

  console.log('Imported existing JSON data into the JengaLink SQLite database.');
}

async function createDatabaseBackup() {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupName = `buildlink-${timestamp}.sqlite`;
  const backupFile = path.join(BACKUPS_DIR, backupName);
  const assetsDirectory = path.join(BACKUPS_DIR, backupName.slice(0, -'.sqlite'.length) + '.assets');
  const escapedPath = backupFile.replace(/'/g, "''");
  try {
    database.exec(`VACUUM INTO '${escapedPath}'`);
    await mkdir(assetsDirectory);
    await cp(MEDIA_DIR, path.join(assetsDirectory, 'media'), { recursive: true });
    await cp(DOCUMENTS_DIR, path.join(assetsDirectory, 'verification-documents'), { recursive: true });
  } catch (error) {
    await unlink(backupFile).catch((cleanupError) => {
      if (cleanupError.code !== 'ENOENT') throw cleanupError;
    });
    await rm(assetsDirectory, { recursive: true, force: true });
    throw error;
  }

  const backupFiles = (await readdir(BACKUPS_DIR))
    .filter((name) => /^buildlink-\d{4}-\d{2}-\d{2}T.*\.sqlite$/.test(name))
    .sort()
    .reverse();
  await Promise.all(backupFiles.slice(BACKUP_RETENTION_COUNT).flatMap((name) => ([
    unlink(path.join(BACKUPS_DIR, name)),
    rm(path.join(BACKUPS_DIR, name.slice(0, -'.sqlite'.length) + '.assets'), { recursive: true, force: true }),
  ])));
  return {
    name: backupName,
    createdAt: new Date().toISOString(),
    size: (await stat(backupFile)).size,
    assetsIncluded: true,
  };
}

async function listDatabaseBackups() {
  const names = (await readdir(BACKUPS_DIR))
    .filter((name) => /^buildlink-\d{4}-\d{2}-\d{2}T.*\.sqlite$/.test(name))
    .sort()
    .reverse();
  return Promise.all(names.map(async (name) => {
    const createdAt = name.slice('buildlink-'.length, -'.sqlite'.length).replace(
      /^(\d{4}-\d{2}-\d{2})T(\d{2})-(\d{2})-(\d{2})-(\d{3})Z$/,
      '$1T$2:$3:$4.$5Z',
    );
    return {
      name,
      createdAt,
      size: (await stat(path.join(BACKUPS_DIR, name))).size,
      assetsIncluded: await stat(path.join(BACKUPS_DIR, name.slice(0, -'.sqlite'.length) + '.assets'))
        .then((info) => info.isDirectory())
        .catch((error) => {
          if (error.code === 'ENOENT') return false;
          throw error;
        }),
    };
  }));
}

function findLocation(region, district, ward) {
  if (typeof region !== 'string' || typeof district !== 'string' || typeof ward !== 'string') {
    return null;
  }
  const regionName = regions.find((name) => name.toLowerCase() === region.trim().toLowerCase());
  const districtName = regionName && Object.keys(locations[regionName].districts)
    .find((name) => name.toLowerCase() === district.trim().toLowerCase());
  const wardNames = districtName && locations[regionName].districts[districtName].wards;
  const wardName = wardNames && wardNames.find((name) => name.toLowerCase() === ward.trim().toLowerCase());
  if (!regionName || !districtName || !wardName) return null;
  return { region: regionName, district: districtName, ward: wardName };
}

function ratingIsPublic(rating) {
  if (!rating || rating.raterRole === 'admin') return false;
  if (rating.moderatedAt && rating.published !== true) return false;
  return true;
}

function publicProfessional(user, ratings) {
  const reviews = ratings.filter((rating) => rating.professionalId === user.id
    && ratingIsPublic(rating) && Number.isInteger(rating.rating));
  const averageRating = reviews.length
    ? Number((reviews.reduce((total, review) => total + review.rating, 0) / reviews.length).toFixed(1))
    : null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    profession: user.profession,
    phone: user.phone || '',
    yearsExperience: Number.isInteger(user.yearsExperience) ? user.yearsExperience : null,
    region: user.region,
    district: user.district,
    ward: user.ward,
    averageRating,
    ratingCount: reviews.length,
    verified: Boolean(user.verified),
    ncaNumber: user.ncaNumber || '',
    profile: user.profile || '',
    photoUrl: user.photo
      ? publicPath(`/api/professionals/${encodeURIComponent(user.id)}/photo?v=${encodeURIComponent(user.photo.uploadedAt)}`)
      : null,
    portfolio: portfolioItems(user, 'professionals'),
  };
}

function publicSupplier(supplier, ratings = []) {
  const reviews = ratings.filter((rating) => rating.supplierId === supplier.id
    && ratingIsPublic(rating) && Number.isInteger(rating.rating));
  const averageRating = reviews.length
    ? Number((reviews.reduce((total, review) => total + review.rating, 0) / reviews.length).toFixed(1))
    : null;
  return {
    id: supplier.id,
    businessName: supplier.businessName,
    contactName: supplier.contactName || supplier.name || '',
    email: supplier.email,
    phone: supplier.phone || '',
    businessType: supplier.businessType,
    description: supplier.description || '',
    region: supplier.region,
    district: supplier.district,
    ward: supplier.ward,
    verified: Boolean(supplier.verified),
    averageRating,
    ratingCount: reviews.length,
    photoUrl: supplier.photo
      ? publicPath(`/api/suppliers/${encodeURIComponent(supplier.id)}/photo?v=${encodeURIComponent(supplier.photo.uploadedAt)}`)
      : null,
    portfolio: portfolioItems(supplier, 'suppliers'),
  };
}

function portfolioItems(user, collection) {
  return (Array.isArray(user.portfolio) ? user.portfolio : [])
    .filter((item) => item && typeof item.id === 'string' && (item.kind === 'image' || item.kind === 'video'))
    .map((item) => ({
      id: item.id,
      kind: item.kind,
      url: publicPath(`/api/${collection}/${encodeURIComponent(user.id)}/portfolio/${encodeURIComponent(item.id)}?v=${encodeURIComponent(item.uploadedAt || '')}`),
    }));
}

function compareLocation(professional, target) {
  if (professional.region !== target.region) return 3;
  if (professional.district !== target.district) return 2;
  if (professional.ward !== target.ward) return 1;
  return 0;
}

function rankSuppliers(category, target, users, ratings, limit = 5) {
  const ranks = ['Same ward', 'Same sub-county', 'Same county', 'Other county'];
  return users
    .filter((user) => user.role === 'supplier' && user.active && user.verified
      && user.businessType === category && user.region && user.district && user.ward)
    .map((supplier) => ({
      ...publicSupplier(supplier, ratings),
      proximityRank: compareLocation(supplier, target),
      proximity: ranks[compareLocation(supplier, target)],
    }))
    .sort((left, right) => left.proximityRank - right.proximityRank
      || (right.averageRating || 0) - (left.averageRating || 0)
      || right.ratingCount - left.ratingCount
      || left.businessName.localeCompare(right.businessName))
    .slice(0, limit);
}

function clientTokenHash(token) {
  return createHash('sha256').update(token).digest();
}

function clientTokenMatches(providedToken, storedHash) {
  if (typeof providedToken !== 'string' || typeof storedHash !== 'string') return false;
  const expected = Buffer.from(storedHash, 'hex');
  const actual = clientTokenHash(providedToken);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

async function canAccessClientRequest(request, projectRequest, token) {
  if (clientTokenMatches(token, projectRequest.clientTokenHash)) return true;
  const user = await getAuthenticatedUser(request);
  return user?.role === 'client' && user.id === projectRequest.clientUserId;
}

async function getProjectConversationActor(request, projectRequest) {
  const user = await getAuthenticatedUser(request);
  if (user) {
    if (user.role === 'client' && user.id === projectRequest.clientUserId) {
      return { id: user.id, name: user.name, role: 'client' };
    }
    if (user.role === 'professional' && (projectRequest.professionalIds || []).includes(user.id)
        && projectRequest.professionalResponses?.[user.id] !== 'declined') {
      return { id: user.id, name: user.name, role: 'professional' };
    }
    if (user.role === 'supplier' && (projectRequest.supplierIds || []).includes(user.id)
        && projectRequest.supplierResponses?.[user.id] !== 'declined') {
      return { id: user.id, name: user.businessName || user.name, role: 'supplier' };
    }
    return null;
  }

  const token = request.headers['x-client-token'];
  if (clientTokenMatches(token, projectRequest.clientTokenHash)) {
    return { id: `guest:${projectRequest.id}`, name: projectRequest.name, role: 'client' };
  }
  return null;
}

function unreadProjectMessages(projectRequest, userId) {
  return (projectRequest.messages || []).filter((message) => (
    message.senderId !== userId
      && (message.recipientId == null || message.recipientId === userId)
      && !(message.readBy || []).includes(userId)
  )).length;
}

function unreadClientProjectMessages(projectRequest, clientIds) {
  const ids = new Set(clientIds.filter(Boolean));
  return (projectRequest.messages || []).filter((message) => (
    !ids.has(message.senderId)
    && !(message.readBy || []).some((readerId) => ids.has(readerId))
  )).length;
}

function rankProfessionals(profession, target, users, ratings, limit = 5) {
  return users
    .filter((user) => user.role === 'professional' && user.active && user.verified
      && user.profession === profession && user.region && user.district && user.ward)
    .map((user) => ({
      ...publicProfessional(user, ratings),
      proximityRank: compareLocation(user, target),
      proximity: ['Same ward', 'Same sub-county', 'Same county', 'Other county'][compareLocation(user, target)],
    }))
    .sort((left, right) => left.proximityRank - right.proximityRank
      || (right.averageRating || 0) - (left.averageRating || 0)
      || right.ratingCount - left.ratingCount
      || left.name.localeCompare(right.name))
    .slice(0, limit);
}

function projectRecommendations(projectRequest, users, ratings) {
  const target = findLocation(projectRequest.region, projectRequest.district, projectRequest.ward);
  if (!target) return [];
  return projectRequest.trades.map((profession) => ({
    profession,
    professionals: rankProfessionals(profession, target, users, ratings),
  }));
}

async function hashPassword(password, salt = randomBytes(16).toString('hex')) {
  const derivedKey = await scryptAsync(password, salt, 64);
  return { salt, passwordHash: derivedKey.toString('hex') };
}

function isStrongPassword(password) {
  if (typeof password !== 'string' || password.length < 8 || password.length > 128) return false;
  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasDigit = /\d/.test(password);
  const hasSymbol = /[^A-Za-z0-9\s]/.test(password);
  if (!hasLower || !hasUpper || !hasDigit) return false;
  return hasSymbol || password.length >= 12;
}

async function passwordMatches(password, user) {
  const derivedKey = await scryptAsync(password, user.salt, 64);
  const expected = Buffer.from(user.passwordHash, 'hex');
  return expected.length === derivedKey.length && timingSafeEqual(expected, derivedKey);
}

function nairobiDay(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Nairobi',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

function isLikelyBot(request) {
  const userAgent = String(request.headers['user-agent'] || '');
  if (userAgent.length < 12) return true;
  return /bot|crawl|spider|slurp|preview|headless|lighthouse|pingdom|uptimerobot|curl|wget|python-requests|go-http/i.test(userAgent);
}

function rememberVisitor(request, response) {
  if (request.method !== 'GET') return;
  const purpose = `${request.headers['sec-purpose'] || ''} ${request.headers.purpose || ''}`;
  if (purpose.includes('prefetch')) return;
  const destination = request.headers['sec-fetch-dest'];
  if (destination && destination !== 'document') return;
  if (isLikelyBot(request)) return;

  let visitorId = cookieValue(request, 'jl_visitor');
  const validVisitor = typeof visitorId === 'string'
    && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(visitorId);
  if (!validVisitor) {
    visitorId = randomUUID();
    const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
    response.appendHeader(
      'Set-Cookie',
      `jl_visitor=${visitorId}; Path=/; Max-Age=34560000; HttpOnly; SameSite=Lax${secure}`,
    );
  }
  const day = nairobiDay();
  database.prepare('INSERT OR IGNORE INTO daily_visitors (day, visitor_id) VALUES (?, ?)').run(day, visitorId);
  const oldestKept = nairobiDay(new Date(Date.now() - 14 * 24 * 60 * 60 * 1000));
  database.prepare('DELETE FROM daily_visitors WHERE day < ?').run(oldestKept);
}

function visitorsToday() {
  const day = nairobiDay();
  const row = database.prepare('SELECT COUNT(*) AS people FROM daily_visitors WHERE day = ?').get(day);
  return { day, people: Number(row?.people || 0) };
}

function kenyaClock(iso) {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Nairobi',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(iso));
}

function recordSignIn(userId) {
  const now = new Date();
  database.prepare('INSERT INTO sign_ins (day, user_id, signed_in_at) VALUES (?, ?, ?)').run(
    nairobiDay(now),
    userId,
    now.toISOString(),
  );
  const oldestKept = nairobiDay(new Date(Date.now() - 14 * 24 * 60 * 60 * 1000));
  database.prepare('DELETE FROM sign_ins WHERE day < ?').run(oldestKept);
}

function accountSignInName(user) {
  if (!user) return 'Removed account';
  if (user.role === 'supplier') return user.businessName || user.contactName || user.name || 'Supplier';
  return user.name || 'Account';
}

async function signInsToday() {
  const day = nairobiDay();
  const rows = database.prepare(`
    SELECT user_id, signed_in_at
    FROM sign_ins
    WHERE day = ?
    ORDER BY signed_in_at DESC
    LIMIT 100
  `).all(day);
  const users = JSON.parse(await readFile(USERS_FILE, 'utf8'));
  const byId = new Map(users.map((user) => [user.id, user]));
  return rows.map((row) => {
    const account = byId.get(row.user_id);
    return {
      name: accountSignInName(account),
      role: account?.role || 'account',
      time: kenyaClock(row.signed_in_at),
    };
  });
}

function cookieValue(request, name) {
  const cookies = request.headers.cookie || '';
  const pair = cookies.split(';').map((cookie) => cookie.trim())
    .find((cookie) => cookie.startsWith(`${name}=`));
  if (!pair) return null;
  try {
    return decodeURIComponent(pair.slice(name.length + 1));
  } catch {
    return null;
  }
}

async function getAuthenticatedUser(request) {
  const token = cookieValue(request, SESSION_COOKIE);
  const session = token && sessions.get(token);
  if (!session) return null;
  if (session.expiresAt <= Date.now()) {
    sessions.delete(token);
    if (sessionTokensByUserId.get(session.userId) === token) {
      sessionTokensByUserId.delete(session.userId);
    }
    return null;
  }

  const users = JSON.parse(await readFile(USERS_FILE, 'utf8'));
  const user = users.find((candidate) => candidate.id === session.userId && candidate.active);
  if (!user) deleteSession(token);
  return user || null;
}

function createSession(userId) {
  const previousToken = sessionTokensByUserId.get(userId);
  if (previousToken) sessions.delete(previousToken);

  const token = randomBytes(32).toString('hex');
  sessions.set(token, { userId, expiresAt: Date.now() + SESSION_MAX_AGE_MS });
  sessionTokensByUserId.set(userId, token);
  recordSignIn(userId);
  return token;
}

function deleteSession(token) {
  const session = sessions.get(token);
  if (!session) return;
  sessions.delete(token);
  if (sessionTokensByUserId.get(session.userId) === token) {
    sessionTokensByUserId.delete(session.userId);
  }
}

function publicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    ...(user.role === 'professional' ? {
      profession: user.profession,
      yearsExperience: Number.isInteger(user.yearsExperience) ? user.yearsExperience : null,
    } : {}),
    ...(user.role === 'professional' ? {
      region: user.region,
      district: user.district,
      ward: user.ward,
      phone: user.phone || '',
      profile: user.profile || '',
      ncaNumber: user.ncaNumber || '',
      verified: Boolean(user.verified),
    } : {}),
    ...(user.role === 'supplier' ? {
      businessName: user.businessName,
      contactName: user.contactName,
      phone: user.phone || '',
      businessType: user.businessType,
      description: user.description || '',
      region: user.region,
      district: user.district,
      ward: user.ward,
      verified: Boolean(user.verified),
      photoUrl: user.photo
        ? publicPath(`/api/suppliers/${encodeURIComponent(user.id)}/photo?v=${encodeURIComponent(user.photo.uploadedAt)}`)
        : null,
      portfolio: portfolioItems(user, 'suppliers'),
    } : {}),
    ...(['professional', 'supplier'].includes(user.role) ? {
      notificationChannels: Array.isArray(user.notificationChannels) ? user.notificationChannels : [],
    } : {}),
  };
}

function validateNotificationChannels(input, email, phone) {
  if (input === undefined) return { value: [] };
  if (!Array.isArray(input)
      || input.some((channel) => typeof channel !== 'string' || !NOTIFICATION_CHANNELS.has(channel))
      || new Set(input).size !== input.length) {
    return { error: 'Choose valid notification channels.' };
  }
  if (input.includes('email') && !email) {
    return { error: 'A valid email address is required for email notifications.' };
  }
  if (input.some((channel) => channel === 'sms' || channel === 'whatsapp')
      && !/^\+[1-9]\d{7,14}$/.test(phone)) {
    return { error: 'Enter a phone number in international format, such as +254712345678, for SMS or WhatsApp notifications.' };
  }
  return { value: input };
}

async function sendConfiguredNotification(channel, recipient, message) {
  if (channel === 'email') {
    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.MAIL_FROM;
    if (!apiKey || !from) {
      console.warn('Email notification skipped: configure RESEND_API_KEY and MAIL_FROM.');
      return;
    }
    const result = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [recipient.email],
        subject: message.subject,
        text: message.emailText,
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!result.ok) throw new Error(`Email provider returned HTTP ${result.status}.`);
    return;
  }

  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const from = channel === 'sms' ? process.env.TWILIO_SMS_FROM : process.env.TWILIO_WHATSAPP_FROM;
  const whatsappContentSid = process.env.TWILIO_WHATSAPP_CONTENT_SID;
  if (!accountSid || !authToken || !from) {
    console.warn(`${channel} notification skipped: configure Twilio credentials and the ${channel} sender.`);
    return;
  }
  if (channel === 'whatsapp' && !whatsappContentSid) {
    console.warn('WhatsApp notification skipped: configure an approved TWILIO_WHATSAPP_CONTENT_SID template.');
    return;
  }
  const to = channel === 'whatsapp' ? `whatsapp:${recipient.phone}` : recipient.phone;
  const parameters = new URLSearchParams({ From: from, To: to });
  if (channel === 'whatsapp') {
    parameters.set('ContentSid', whatsappContentSid);
    parameters.set('ContentVariables', JSON.stringify(message.whatsappVariables));
  } else {
    parameters.set('Body', message.text);
  }
  const result = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: parameters,
    signal: AbortSignal.timeout(10000),
  });
  if (!result.ok) throw new Error(`${channel} provider returned HTTP ${result.status}.`);
}

async function notifyProjectRecipient(recipient, message) {
  const channels = Array.isArray(recipient.notificationChannels) ? recipient.notificationChannels : [];
  await Promise.all(channels.map(async (channel) => {
    try {
      await sendConfiguredNotification(channel, recipient, message);
    } catch (error) {
      console.error(`Failed to send ${channel} project notification to ${recipient.role} account ${recipient.id}:`, error.message);
    }
  }));
}

function projectNotification(projectRequest, role, professionName = '') {
  const roleDescription = role === 'professional' ? `professional request for ${professionName}` : 'supplier request';
  return {
    subject: `JengaLink: new ${roleDescription} (${projectRequest.id})`,
    text: `New JengaLink ${roleDescription}: ${projectRequest.id}. Project: ${projectRequest.projectType}, ${projectRequest.ward}, ${projectRequest.district}. Sign in to your JengaLink workspace to review.`,
    whatsappVariables: {
      1: roleDescription,
      2: projectRequest.id,
      3: projectRequest.projectType,
      4: `${projectRequest.ward}, ${projectRequest.district}, ${projectRequest.region}`,
    },
    emailText: [
      `You have a new ${roleDescription} on JengaLink.`,
      `Project reference: ${projectRequest.id}`,
      `Project type: ${projectRequest.projectType}`,
      `Location: ${projectRequest.ward}, ${projectRequest.district}, ${projectRequest.region}`,
      projectRequest.budgetKsh ? `Estimated budget: KES ${projectRequest.budgetKsh}` : '',
      projectRequest.budgetTzs ? `Estimated budget: TZS ${projectRequest.budgetTzs}` : '',
      `Client: ${projectRequest.name}`,
      `Client email: ${projectRequest.email}`,
      projectRequest.phone ? `Client phone: ${projectRequest.phone}` : '',
      `Details: ${projectRequest.details}`,
      'Sign in to your JengaLink workspace to review and respond.',
    ].filter(Boolean).join('\n'),
  };
}

function dispatchProjectNotification(recipient, projectRequest, role, professionName = '') {
  void notifyProjectRecipient(
    recipient,
    projectNotification(projectRequest, role, professionName),
  ).catch((error) => {
    console.error(`Could not process project notification for ${recipient.role} account ${recipient.id}:`, error.message);
  });
}

const DOCUMENT_MIME_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png']);

function detectedDocumentType(buffer) {
  if (buffer.subarray(0, 5).toString('ascii') === '%PDF-') return 'application/pdf';
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  if (buffer.length >= 8
      && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) {
    return 'image/png';
  }
  return null;
}

function readDocumentBody(request) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let tooLarge = false;
    request.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_DOCUMENT_BYTES) {
        tooLarge = true;
        chunks.length = 0;
        return;
      }
      if (!tooLarge) chunks.push(chunk);
    });
    request.on('end', () => {
      if (tooLarge) {
        reject(Object.assign(new Error('Documents must be 5 MB or smaller.'), { statusCode: 413 }));
        return;
      }
      if (!size) {
        reject(Object.assign(new Error('Choose a document to upload.'), { statusCode: 400 }));
        return;
      }
      resolve(Buffer.concat(chunks, size));
    });
    request.on('error', reject);
  });
}

function readBinaryBody(request, maxBytes, label) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let tooLarge = false;
    request.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        tooLarge = true;
        chunks.length = 0;
        return;
      }
      if (!tooLarge) chunks.push(chunk);
    });
    request.on('end', () => {
      if (tooLarge) {
        reject(Object.assign(new Error(`${label} exceeds the ${Math.ceil(maxBytes / (1024 * 1024))} MB limit.`), { statusCode: 413 }));
        return;
      }
      if (!size) {
        reject(Object.assign(new Error(`Choose a ${label.toLowerCase()} to upload.`), { statusCode: 400 }));
        return;
      }
      resolve(Buffer.concat(chunks, size));
    });
    request.on('error', reject);
  });
}

const MEDIA_TYPES = {
  'image/jpeg': { extension: 'jpg', kind: 'image' },
  'image/png': { extension: 'png', kind: 'image' },
  'image/webp': { extension: 'webp', kind: 'image' },
  'video/mp4': { extension: 'mp4', kind: 'video' },
  'video/webm': { extension: 'webm', kind: 'video' },
};

function detectedMediaType(buffer) {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  if (buffer.length >= 8
      && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) {
    return 'image/png';
  }
  if (buffer.length >= 12 && buffer.subarray(0, 4).toString('ascii') === 'RIFF'
      && buffer.subarray(8, 12).toString('ascii') === 'WEBP') {
    return 'image/webp';
  }
  if (buffer.length >= 12 && buffer.subarray(4, 8).toString('ascii') === 'ftyp') {
    return 'video/mp4';
  }
  if (buffer.length >= 4 && buffer.subarray(0, 4).equals(Buffer.from([0x1a, 0x45, 0xdf, 0xa3]))) {
    return 'video/webm';
  }
  return null;
}

function safeDocumentName(name) {
  let decodedName;
  try {
    decodedName = decodeURIComponent(name || '');
  } catch {
    return null;
  }
  const normalized = path.basename(decodedName).replace(/[\u0000-\u001f\u007f]/g, '').trim();
  return normalized && normalized.length <= 120 ? normalized : null;
}

async function uploadProviderPhoto(request, response, user, role) {
  const contentType = request.headers['content-type'];
  const mediaType = MEDIA_TYPES[contentType];
  const originalName = safeDocumentName(request.headers['x-media-name']);
  if (!mediaType || mediaType.kind !== 'image' || !originalName) {
    sendJson(response, 415, { error: 'Upload a JPEG, PNG, or WebP profile photo with a valid filename.' });
    return;
  }

  let contents;
  try {
    contents = await readBinaryBody(request, MAX_PROFILE_PHOTO_BYTES, 'Profile photo');
  } catch (error) {
    sendJson(response, error.statusCode || 400, { error: error.message });
    return;
  }
  if (detectedMediaType(contents) !== contentType) {
    sendJson(response, 415, { error: 'The uploaded file content does not match its JPEG, PNG, or WebP type.' });
    return;
  }

  const photo = {
    storageName: `${randomUUID()}.${mediaType.extension}`,
    contentType,
    uploadedAt: new Date().toISOString(),
  };
  const photoPath = path.join(MEDIA_DIR, photo.storageName);
  await writeFile(photoPath, contents, { flag: 'wx', mode: 0o600 });
  let previousPhoto;
  try {
    const updated = await updateJsonFile(USERS_FILE, (users) => {
      const account = users.find((candidate) => candidate.id === user.id && candidate.role === role);
      if (!account) return false;
      previousPhoto = account.photo;
      account.photo = photo;
      return true;
    });
    if (!updated) {
      await unlink(photoPath);
      sendJson(response, 404, { error: `Your ${role} account could not be found.` });
      return;
    }
  } catch (error) {
    await unlink(photoPath);
    throw error;
  }

  if (previousPhoto?.storageName && /^[\da-f-]{36}\.(jpg|png|webp)$/.test(previousPhoto.storageName)) {
    try {
      await unlink(path.join(MEDIA_DIR, previousPhoto.storageName));
    } catch (error) {
      if (error.code !== 'ENOENT') console.error('Failed to remove replaced profile photo:', error);
    }
  }
  const collection = role === 'professional' ? 'professionals' : 'suppliers';
  sendJson(response, 201, {
    photoUrl: publicPath(`/api/${collection}/${encodeURIComponent(user.id)}/photo?v=${encodeURIComponent(photo.uploadedAt)}`),
  });
}

async function serveProviderPhoto(request, response, providerId, role) {
  const users = JSON.parse(await readFile(USERS_FILE, 'utf8'));
  const viewer = await getAuthenticatedUser(request);
  const provider = users.find((candidate) => candidate.id === providerId
    && candidate.role === role && candidate.active
    && (candidate.verified || viewer?.id === candidate.id)
    && candidate.photo?.storageName && /^[\da-f-]{36}\.(jpg|png|webp)$/.test(candidate.photo.storageName));
  if (!provider) {
    sendJson(response, 404, { error: `Verified ${role} photo not found.` });
    return;
  }
  const photo = provider.photo;
  const contents = await readFile(path.join(MEDIA_DIR, photo.storageName));
  response.writeHead(200, {
    'Content-Type': photo.contentType,
    'Content-Length': contents.length,
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
  });
  response.end(contents);
}

async function uploadProviderPortfolio(request, response, user, role) {
  const contentType = request.headers['content-type'];
  const mediaType = MEDIA_TYPES[contentType];
  const originalName = safeDocumentName(request.headers['x-media-name']);
  if (!mediaType || !originalName) {
    sendJson(response, 415, {
      error: 'Upload a JPEG, PNG, or WebP photo, or an MP4 or WebM video, with a valid filename.',
    });
    return;
  }
  const maxBytes = mediaType.kind === 'video' ? MAX_FEEDBACK_VIDEO_BYTES : MAX_FEEDBACK_IMAGE_BYTES;
  let contents;
  try {
    contents = await readBinaryBody(request, maxBytes, mediaType.kind === 'video' ? 'Video' : 'Photo');
  } catch (error) {
    sendJson(response, error.statusCode || 400, { error: error.message });
    return;
  }
  if (detectedMediaType(contents) !== contentType) {
    sendJson(response, 415, { error: 'The uploaded file content does not match its photo or video type.' });
    return;
  }
  const item = {
    id: randomUUID(),
    storageName: `${randomUUID()}.${mediaType.extension}`,
    contentType,
    kind: mediaType.kind,
    uploadedAt: new Date().toISOString(),
  };
  const mediaPath = path.join(MEDIA_DIR, item.storageName);
  await writeFile(mediaPath, contents, { flag: 'wx', mode: 0o600 });
  try {
    const saved = await updateJsonFile(USERS_FILE, (users) => {
      const account = users.find((candidate) => candidate.id === user.id && candidate.role === role);
      if (!account) return 'missing';
      const portfolio = Array.isArray(account.portfolio) ? account.portfolio : [];
      if (portfolio.length >= MAX_PORTFOLIO_ITEMS) return 'full';
      if (item.kind === 'video' && portfolio.some((entry) => entry.kind === 'video')) return 'video';
      account.portfolio = portfolio.concat(item);
      return account.portfolio;
    });
    if (!Array.isArray(saved)) {
      await unlink(mediaPath);
      const errors = {
        missing: [404, `Your ${role} account could not be found.`],
        full: [422, 'You can add up to 6 past work files.'],
        video: [422, 'You can add one video. Remove the current video before uploading another.'],
      };
      const [statusCode, error] = errors[saved] || [422, 'Past work could not be saved.'];
      sendJson(response, statusCode, { error });
      return;
    }
    const collection = role === 'professional' ? 'professionals' : 'suppliers';
    sendJson(response, 201, { portfolio: portfolioItems({ id: user.id, portfolio: saved }, collection) });
  } catch (error) {
    await unlink(mediaPath).catch(() => {});
    throw error;
  }
}

async function deleteProviderPortfolio(request, response, user, role, mediaId) {
  if (!/^[\da-f-]{36}$/i.test(mediaId)) {
    sendJson(response, 404, { error: 'That past work file could not be found.' });
    return;
  }
  let removed;
  const saved = await updateJsonFile(USERS_FILE, (users) => {
    const account = users.find((candidate) => candidate.id === user.id && candidate.role === role);
    if (!account) return 'missing';
    const portfolio = Array.isArray(account.portfolio) ? account.portfolio : [];
    removed = portfolio.find((item) => item.id === mediaId);
    if (!removed) return 'missing';
    account.portfolio = portfolio.filter((item) => item.id !== mediaId);
    return true;
  });
  if (saved !== true) {
    sendJson(response, 404, { error: 'That past work file could not be found.' });
    return;
  }
  if (removed?.storageName && PORTFOLIO_STORAGE_NAME.test(removed.storageName)) {
    try {
      await unlink(path.join(MEDIA_DIR, removed.storageName));
    } catch (error) {
      if (error.code !== 'ENOENT') console.error('Failed to remove past work file:', error);
    }
  }
  sendJson(response, 200, { success: true });
}

async function serveProviderPortfolio(request, response, providerId, mediaId, role) {
  if (!/^[\da-f-]{36}$/i.test(mediaId)) {
    sendJson(response, 404, { error: 'Past work file not found.' });
    return;
  }
  const users = JSON.parse(await readFile(USERS_FILE, 'utf8'));
  const viewer = await getAuthenticatedUser(request);
  const provider = users.find((candidate) => candidate.id === providerId
    && candidate.role === role && candidate.active
    && (candidate.verified || viewer?.id === candidate.id));
  const item = provider && (Array.isArray(provider.portfolio) ? provider.portfolio : [])
    .find((entry) => entry.id === mediaId && PORTFOLIO_STORAGE_NAME.test(entry.storageName || ''));
  if (!item) {
    sendJson(response, 404, { error: 'Past work file not found.' });
    return;
  }
  const contents = await readFile(path.join(MEDIA_DIR, item.storageName));
  response.writeHead(200, {
    'Content-Type': item.contentType,
    'Content-Length': contents.length,
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
    'Content-Disposition': 'inline',
  });
  response.end(contents);
}

function publicDocument(document) {
  return {
    id: document.id,
    category: document.category,
    originalName: document.originalName,
    contentType: document.contentType,
    size: document.size,
    uploadedAt: document.uploadedAt,
    status: document.status,
    reviewedAt: document.reviewedAt || null,
  };
}

async function uploadVerificationDocument(request, response, user, category) {
  const contentType = request.headers['content-type'];
  if (!DOCUMENT_MIME_TYPES.has(contentType)) {
    sendJson(response, 415, { error: 'Upload a PDF, JPEG, or PNG document.' });
    return;
  }
  const originalName = safeDocumentName(request.headers['x-document-name']);
  if (!originalName) {
    sendJson(response, 422, { error: 'Provide a valid document filename.' });
    return;
  }

  let contents;
  try {
    contents = await readDocumentBody(request);
  } catch (error) {
    sendJson(response, error.statusCode || 400, { error: error.message });
    return;
  }
  if (detectedDocumentType(contents) !== contentType) {
    sendJson(response, 415, { error: 'The uploaded file content does not match its PDF, JPEG, or PNG type.' });
    return;
  }

  const document = {
    id: randomUUID(),
    category,
    originalName,
    storageName: `${randomUUID()}.${contentType === 'application/pdf' ? 'pdf' : contentType === 'image/jpeg' ? 'jpg' : 'png'}`,
    contentType,
    size: contents.length,
    uploadedAt: new Date().toISOString(),
    status: 'pending',
  };
  const filePath = path.join(DOCUMENTS_DIR, document.storageName);
  await writeFile(filePath, contents, { flag: 'wx', mode: 0o600 });
  let replacedDocument;
  try {
    const updated = await updateJsonFile(USERS_FILE, (users) => {
      const account = users.find((candidate) => candidate.id === user.id
        && candidate.role === user.role);
      if (!account) return false;
      account.documents ||= [];
      if (category === 'supplier-trading-license') {
        replacedDocument = account.documents.find((entry) => entry.category === category);
        account.documents = account.documents.filter((entry) => entry.category !== category);
        account.verified = false;
      } else if (account.documents.length >= 10) {
        const error = new Error('You can keep up to 10 professional verification documents.');
        error.statusCode = 422;
        throw error;
      }
      account.documents.push(document);
      return true;
    });
    if (!updated) {
      await unlink(filePath);
      sendJson(response, 404, { error: 'Your account could not be found.' });
      return;
    }
  } catch (error) {
    await unlink(filePath);
    if (error.statusCode) {
      sendJson(response, error.statusCode, { error: error.message });
      return;
    }
    throw error;
  }
  if (replacedDocument && /^[\da-f-]{36}\.(pdf|jpg|png)$/.test(replacedDocument.storageName)) {
    try {
      await unlink(path.join(DOCUMENTS_DIR, replacedDocument.storageName));
    } catch (error) {
      if (error.code !== 'ENOENT') console.error('Failed to remove replaced verification document:', error);
    }
  }
  sendJson(response, 201, { document: publicDocument(document) });
}

function requireRole(user, role, response) {
  if (!user) {
    sendJson(response, 401, { error: 'Please sign in to continue.' });
    return false;
  }
  if (user.role !== role) {
    sendJson(response, 403, { error: 'You do not have permission to access this resource.' });
    return false;
  }
  return true;
}

function setSessionCookie(response, token) {
  const secureAttribute = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  response.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_MAX_AGE_SECONDS}${secureAttribute}`,
  );
}

function clearSessionCookie(response) {
  const secureAttribute = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  response.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secureAttribute}`,
  );
}

async function initializeUsers() {
  let storedUsers;
  try {
    storedUsers = JSON.parse(await readFile(USERS_FILE, 'utf8'));
    if (!Array.isArray(storedUsers)) throw new Error('Stored users must be a JSON array.');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    await writeFile(USERS_FILE, '[]\n', 'utf8');
    storedUsers = [];
  }

  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminEmail && !adminPassword) {
    if (storedUsers.some((user) => user.role === 'admin')) return;
    console.warn('Admin account is not configured. Set ADMIN_EMAIL and ADMIN_PASSWORD before first startup.');
    return;
  }
  if (!adminEmail || !adminPassword || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)) {
    throw new Error('Set both ADMIN_EMAIL (a valid email) and ADMIN_PASSWORD to initialize the admin account.');
  }
  if (!isStrongPassword(adminPassword)) {
    throw new Error('ADMIN_PASSWORD must be 8–128 characters and include uppercase and lowercase letters and a number. Add a symbol, or use a Google suggested password of at least 12 characters.');
  }

  await updateJsonFile(USERS_FILE, async (users) => {
    const admin = users.find((user) => user.role === 'admin');
    if (admin) {
      if (admin.email !== adminEmail) {
        throw new Error(`An admin is already initialized as ${admin.email}; ADMIN_EMAIL is bootstrap-only.`);
      }
      return;
    }
    if (users.some((user) => user.email === adminEmail)) {
      throw new Error('ADMIN_EMAIL is already used by another account.');
    }

    const credentials = await hashPassword(adminPassword);
    users.push({
      id: randomUUID(),
      name: 'JengaLink Admin',
      email: adminEmail,
      role: 'admin',
      active: true,
      ...credentials,
      createdAt: new Date().toISOString(),
    });
  });
  console.log(`Admin account initialized for ${adminEmail}`);
}

function readJsonBody(request) {
  return new Promise((resolve, reject) => {
    let body = '';
    let tooLarge = false;

    request.setEncoding('utf8');
    request.on('data', (chunk) => {
      if (Buffer.byteLength(body) + Buffer.byteLength(chunk) > MAX_BODY_BYTES) {
        tooLarge = true;
        return;
      }
      if (!tooLarge) body += chunk;
    });
    request.on('end', () => {
      if (tooLarge) {
        reject(Object.assign(new Error('Request body exceeds the 16 KB limit.'), { statusCode: 413 }));
        return;
      }

      try {
        resolve(JSON.parse(body));
      } catch {
        reject(Object.assign(new Error('Request body must be valid JSON.'), { statusCode: 400 }));
      }
    });
    request.on('error', reject);
  });
}

function wholeShillingAmount(value) {
  if (value === null || value === '' || value === undefined) return { value: null };
  if (!Number.isSafeInteger(value) || value < 1) return { error: true };
  return { value };
}

function validateProjectRequest(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { error: 'Request must be a JSON object.' };
  }

  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  const phone = typeof input.phone === 'string' ? input.phone.trim() : '';
  const location = findLocation(input.region, input.district, input.ward);
  const projectType = typeof input.projectType === 'string' ? input.projectType : '';
  const details = typeof input.details === 'string' ? input.details.trim() : '';
  const budgetKsh = wholeShillingAmount(input.budgetKsh);
  const budgetTzs = wholeShillingAmount(input.budgetTzs);
  const selectedTrades = input.trades === undefined ? [] : input.trades;
  const selectedSupplierCategories = input.supplierCategories === undefined ? [] : input.supplierCategories;
  const selectedSupplierIds = input.supplierIds === undefined ? [] : input.supplierIds;

  const errors = {};
  if (!name || name.length > 100) errors.name = 'Enter a name of 1 to 100 characters.';
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    errors.email = 'Enter a valid email address.';
  }
  if (phone.length > 30) errors.phone = 'Phone number must be 30 characters or fewer.';
  if (!location) errors.location = 'Choose a valid county, sub-county, and ward.';
  if (!projectTypes.some((type) => type.id === projectType)) {
    errors.projectType = 'Choose a project type from the list.';
  }
  if (!details || details.length > 2000) errors.details = 'Project details must be 1 to 2,000 characters.';
  if (budgetKsh.error) errors.budgetKsh = 'Budget must be a positive whole number of Kenyan shillings.';
  if (budgetTzs.error) errors.budgetTzs = 'Budget must be a positive whole number of Tanzanian shillings.';
  if (!Array.isArray(selectedTrades) || selectedTrades.length < 1 || selectedTrades.length > trades.length
      || selectedTrades.some((id) => !trades.some((trade) => trade.id === id))) {
    errors.trades = 'Choose at least one valid trade from the list.';
  }
  if (!Array.isArray(selectedSupplierCategories) || selectedSupplierCategories.length > supplierCategories.length
      || new Set(selectedSupplierCategories).size !== selectedSupplierCategories.length
      || selectedSupplierCategories.some((id) => !supplierCategories.some((category) => category.id === id))) {
    errors.supplierCategories = 'Choose valid supply categories.';
  }
  if (!Array.isArray(selectedSupplierIds) || selectedSupplierIds.length > 50
      || new Set(selectedSupplierIds).size !== selectedSupplierIds.length
      || selectedSupplierIds.some((id) => typeof id !== 'string' || id.length > 100)) {
    errors.supplierIds = 'Choose valid recommended suppliers.';
  }
  if (!selectedSupplierCategories.length && selectedSupplierIds.length) {
    errors.supplierIds = 'Choose a supply category before selecting suppliers.';
  }

  if (Object.keys(errors).length) return { errors };

  return {
    value: {
      name,
      email,
      phone,
      ...location,
      projectType,
      budgetKsh: budgetKsh.value,
      budgetTzs: budgetTzs.value,
      trades: selectedTrades,
      supplierCategories: selectedSupplierCategories,
      supplierIds: selectedSupplierIds,
      details,
    },
  };
}

async function persistRequest(projectRequest) {
  return updateJsonFile(REQUESTS_FILE, (storedRequests) => {
    storedRequests.push(projectRequest);
  });
}

function positiveKes(value) {
  const amount = wholeShillingAmount(value);
  if (amount.error || amount.value == null || amount.value > 100_000_000) return null;
  return amount.value;
}

function nonNegativeKes(value) {
  const amount = typeof value === 'number' ? value : Number(value);
  if (!Number.isSafeInteger(amount) || amount < 0 || amount > 100_000_000) return null;
  return amount;
}

function structuralTradeNeedsNca(profession) {
  return profession === 'main-contractor' || profession === 'mason' || profession === 'structural-engineer';
}

function releaseBlockedReason(projectRequest, milestone, users) {
  const milestones = projectRequest.milestones || [];
  if (milestones.some((item) => item.id !== milestone.id && (item.status === 'disputed' || item.paidDisputeNote))) {
    return 'Resolve the open problem on another stage before paying this one.';
  }
  if (projectRequest.protectionMode !== 'protected') return '';
  const retentionOpen = milestones.some((item) => item.kind === 'retention' && item.status !== 'released');
  if (milestone.kind === 'retention') {
    const others = milestones.filter((item) => item.id !== milestone.id);
    if (!others.length || others.some((item) => item.status !== 'released' || item.paidDisputeNote)) {
      return 'Finish and pay the work stages, and clear every recorded problem, before you pay the retention.';
    }
    return '';
  }
  if (!retentionOpen) {
    return 'Add a retention stage and leave it unpaid until defects are finished.';
  }
  if (['residential', 'commercial'].includes(projectRequest.projectType)) {
    const reference = typeof projectRequest.permitReference === 'string' ? projectRequest.permitReference.trim() : '';
    if (reference.length < 4) return 'Enter the county approval reference before paying a stage.';
  }
  const missingNca = (projectRequest.professionalIds || []).some((professionalId) => {
    const professional = users.find((candidate) => candidate.id === professionalId && candidate.role === 'professional');
    return professional && structuralTradeNeedsNca(professional.profession) && !professional.ncaNumber;
  });
  if (missingNca) return 'A main contractor, mason, or structural engineer on this build needs an NCA number before a stage can be paid.';
  return '';
}

function positiveQuantity(value) {
  const number = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(number) || number <= 0 || number > 100_000) return null;
  const hundredths = Math.round(number * 100);
  if (Math.abs(hundredths / 100 - number) > 1e-6) return null;
  return hundredths / 100;
}

function shortLabel(value, max) {
  if (typeof value !== 'string') return '';
  const text = value.trim().replace(/\s+/g, ' ');
  if (!text || text.length > max) return '';
  return text;
}

function labourQuoteLines(inputLines) {
  if (!Array.isArray(inputLines) || inputLines.length < 1 || inputLines.length > 30) return null;
  const lines = [];
  for (const line of inputLines) {
    const description = shortLabel(line?.description, 160);
    const amountKsh = positiveKes(line?.amountKsh);
    if (!description || !amountKsh) return null;
    lines.push({ description, amountKsh });
  }
  return lines;
}

function materialQuoteLines(inputLines) {
  if (!Array.isArray(inputLines) || inputLines.length < 1 || inputLines.length > 40) return null;
  const lines = [];
  for (const line of inputLines) {
    const item = shortLabel(line?.item, 160);
    const quantity = positiveQuantity(line?.quantity);
    const unitPriceKsh = positiveKes(line?.unitPriceKsh);
    if (!item || !quantity || !unitPriceKsh) return null;
    lines.push({ item, quantity, unitPriceKsh, lineTotalKsh: Math.round(quantity * unitPriceKsh) });
  }
  return lines;
}

function providerDisplayName(user) {
  if (!user) return 'Assigned provider';
  return user.role === 'supplier' ? (user.businessName || user.name) : user.name;
}

function visibleProjectDeals(projectRequest, users = []) {
  const nameFor = (id, role) => providerDisplayName(users.find((candidate) => candidate.id === id && candidate.role === role));
  return {
    protectionMode: projectRequest.protectionMode === 'protected' ? 'protected' : 'quick',
    permitReference: typeof projectRequest.permitReference === 'string' ? projectRequest.permitReference : '',
    budgetKsh: projectRequest.budgetKsh ?? null,
    milestones: (projectRequest.milestones || []).map((milestone) => ({
      id: milestone.id,
      title: milestone.title,
      amountKsh: milestone.amountKsh,
      kind: milestone.kind === 'retention' ? 'retention' : 'stage',
      readyForPayment: Boolean(milestone.readyForPayment),
      status: milestone.status,
      note: milestone.note || '',
      paymentReference: milestone.paymentReference || '',
      receiptConfirmed: Boolean(milestone.receiptConfirmed),
      paidDisputeNote: milestone.paidDisputeNote || '',
      updatedAt: milestone.updatedAt,
    })),
    labourQuotes: (projectRequest.labourQuotes || []).map((quote) => ({
      id: quote.id,
      professionalId: quote.professionalId,
      professionalName: nameFor(quote.professionalId, 'professional'),
      lines: quote.lines,
      totalKsh: quote.totalKsh,
      note: quote.note || '',
      status: quote.status,
      createdAt: quote.createdAt,
    })),
    materialQuotes: (projectRequest.materialQuotes || []).map((quote) => ({
      id: quote.id,
      supplierId: quote.supplierId,
      supplierName: nameFor(quote.supplierId, 'supplier'),
      lines: quote.lines,
      totalKsh: quote.totalKsh,
      deliveryFeeKsh: Number.isSafeInteger(quote.deliveryFeeKsh) ? quote.deliveryFeeKsh : null,
      deliveryFeeStated: Number.isSafeInteger(quote.deliveryFeeKsh),
      deliveryDays: quote.deliveryDays,
      deliveryStatus: quote.deliveryStatus,
      deliveryLocation: quote.deliveryLocation || '',
      clientReceipt: quote.clientReceipt || '',
      receiptNote: quote.receiptNote || '',
      note: quote.note || '',
      status: quote.status,
      stockCheckRequestedAt: quote.stockCheckRequestedAt || '',
      createdAt: quote.createdAt,
    })),
    changeOrders: (projectRequest.changeOrders || []).map((order) => ({
      id: order.id,
      professionalId: order.professionalId,
      professionalName: nameFor(order.professionalId, 'professional'),
      title: order.title,
      amountKsh: order.amountKsh,
      reason: order.reason,
      status: order.status,
      createdAt: order.createdAt,
    })),
    progressNotes: (projectRequest.progressNotes || []).map((note) => ({
      id: note.id,
      authorName: note.authorName,
      authorRole: note.authorRole,
      note: note.note,
      createdAt: note.createdAt,
    })),
  };
}

function projectIsClosed(projectRequest) {
  return ['completed', 'archived', 'cancelled'].includes(projectRequest.status);
}

async function handleCommerceRoute(request, response, pathname) {
  const milestoneCreate = pathname.match(/^\/api\/client\/requests\/([^/]+)\/milestones$/);
  if (milestoneCreate && request.method === 'POST') {
    const id = decodeURIComponent(milestoneCreate[1]);
    const requests = JSON.parse(await readFile(REQUESTS_FILE, 'utf8'));
    const projectRequest = requests.find((candidate) => candidate.id === id);
    const token = request.headers['x-client-token'];
    if (!projectRequest || !(await canAccessClientRequest(request, projectRequest, token))) {
      sendJson(response, 404, { error: 'Project review link is invalid or has expired.' });
      return true;
    }
    if (projectIsClosed(projectRequest)) {
      sendJson(response, 409, { error: 'This project is closed.' });
      return true;
    }
    const input = await readJsonInput(request, response);
    if (input === null) return true;
    const title = shortLabel(input.title, 120);
    const amountKsh = positiveKes(input.amountKsh);
    const note = typeof input.note === 'string' ? input.note.trim().slice(0, 500) : '';
    const kind = input.kind === 'retention' ? 'retention' : 'stage';
    if (!title || !amountKsh) {
      sendJson(response, 422, { error: 'Enter a milestone title and a positive whole amount in Kenyan shillings.' });
      return true;
    }
    if ((projectRequest.milestones || []).length >= 12) {
      sendJson(response, 422, { error: 'A project can have up to 12 milestones.' });
      return true;
    }
    const milestone = {
      id: randomUUID(),
      title,
      amountKsh,
      kind,
      note,
      paymentReference: '',
      receiptConfirmed: false,
      status: 'planned',
      updatedAt: new Date().toISOString(),
    };
    await updateJsonFile(REQUESTS_FILE, (storedRequests) => {
      const stored = storedRequests.find((candidate) => candidate.id === id);
      if (!stored || projectIsClosed(stored)) return false;
      stored.milestones ||= [];
      stored.milestones.push(milestone);
      stored.updatedAt = milestone.updatedAt;
      return true;
    });
    sendJson(response, 201, { milestone });
    return true;
  }

  const milestoneUpdate = pathname.match(/^\/api\/client\/requests\/([^/]+)\/milestones\/([^/]+)$/);
  if (milestoneUpdate && request.method === 'POST') {
    const id = decodeURIComponent(milestoneUpdate[1]);
    const milestoneId = decodeURIComponent(milestoneUpdate[2]);
    const requests = JSON.parse(await readFile(REQUESTS_FILE, 'utf8'));
    const projectRequest = requests.find((candidate) => candidate.id === id);
    const token = request.headers['x-client-token'];
    if (!projectRequest || !(await canAccessClientRequest(request, projectRequest, token))) {
      sendJson(response, 404, { error: 'Project review link is invalid or has expired.' });
      return true;
    }
    const input = await readJsonInput(request, response);
    if (input === null) return true;
    const action = input.action;
    const allowed = {
      planned: ['hold'],
      held: ['release', 'dispute'],
      disputed: ['hold'],
      released: ['record-problem'],
    };
    const current = (projectRequest.milestones || []).find((milestone) => milestone.id === milestoneId);
    if (!current || !allowed[current.status]?.includes(action)) {
      sendJson(response, 422, { error: 'That milestone update is not available.' });
      return true;
    }
    const paymentReference = shortLabel(String(input.paymentReference || ''), 32);
    if (action === 'release' && !current.readyForPayment) {
      sendJson(response, 409, { error: 'Wait until the professional marks this stage ready. Do not pay it before then.' });
      return true;
    }
    if (action === 'release' && !/^[A-Za-z0-9-]{6,32}$/.test(paymentReference)) {
      sendJson(response, 422, { error: 'Enter the M-Pesa or payment reference, 6 to 32 letters or numbers, before releasing this stage.' });
      return true;
    }
    if (action === 'release' && projectRequest.protectionMode === 'protected'
        && !(projectRequest.labourQuotes || []).some((quote) => quote.status === 'accepted')) {
      sendJson(response, 409, { error: 'Accept an itemized labour quote before paying a stage on a protected build.' });
      return true;
    }
    if (action === 'release' && projectRequest.protectionMode === 'protected' && input.inspected !== true) {
      sendJson(response, 422, { error: 'Confirm that you inspected this stage at the site before you pay. Do not send a deposit first.' });
      return true;
    }
    const releaseUsers = action === 'release' ? JSON.parse(await readFile(USERS_FILE, 'utf8')) : [];
    if (action === 'release') {
      const reason = releaseBlockedReason(projectRequest, current, releaseUsers);
      if (reason) {
        sendJson(response, 409, { error: reason });
        return true;
      }
    }
    if (action === 'record-problem') {
      const problem = typeof input.note === 'string' ? input.note.trim().slice(0, 500) : '';
      if (problem.length < 8) {
        sendJson(response, 422, { error: 'Describe the poor work in a few words. JengaLink cannot refund money already sent.' });
        return true;
      }
      const savedProblem = await updateJsonFile(REQUESTS_FILE, (storedRequests) => {
        const stored = storedRequests.find((candidate) => candidate.id === id);
        const milestone = stored?.milestones?.find((item) => item.id === milestoneId);
        if (!milestone || milestone.status !== 'released') return false;
        milestone.paidDisputeNote = problem;
        milestone.updatedAt = new Date().toISOString();
        stored.updatedAt = milestone.updatedAt;
        return milestone;
      });
      if (!savedProblem) {
        sendJson(response, 409, { error: 'That milestone update is not available.' });
        return true;
      }
      sendJson(response, 200, { milestone: savedProblem });
      return true;
    }
    const note = typeof input.note === 'string' ? input.note.trim().slice(0, 500) : current.note;
    const nextStatus = action === 'hold' ? 'held' : action === 'release' ? 'released' : 'disputed';
    const saved = await updateJsonFile(REQUESTS_FILE, (storedRequests) => {
      const stored = storedRequests.find((candidate) => candidate.id === id);
      const milestone = stored?.milestones?.find((item) => item.id === milestoneId);
      if (!milestone || !allowed[milestone.status]?.includes(action)) return false;
      if (action === 'release' && stored.protectionMode === 'protected'
          && !(stored.labourQuotes || []).some((quote) => quote.status === 'accepted')) return false;
      if (action === 'release' && stored.protectionMode === 'protected' && input.inspected !== true) return false;
      if (action === 'release' && releaseBlockedReason(stored, milestone, releaseUsers)) return false;
      milestone.status = nextStatus;
      milestone.note = note;
      if (action === 'release') {
        milestone.paymentReference = paymentReference;
        milestone.receiptConfirmed = false;
      }
      if (action === 'dispute') milestone.receiptConfirmed = false;
      milestone.updatedAt = new Date().toISOString();
      stored.updatedAt = milestone.updatedAt;
      return milestone;
    });
    if (!saved) {
      sendJson(response, 409, { error: 'That milestone update is not available.' });
      return true;
    }
    sendJson(response, 200, { milestone: saved });
    return true;
  }

  const labourQuoteCreate = pathname.match(/^\/api\/professional\/requests\/([^/]+)\/quotes$/);
  if (labourQuoteCreate && request.method === 'POST') {
    const user = await getAuthenticatedUser(request);
    if (!requireRole(user, 'professional', response)) return true;
    const id = decodeURIComponent(labourQuoteCreate[1]);
    const input = await readJsonInput(request, response);
    if (input === null) return true;
    const lines = labourQuoteLines(input.lines);
    const note = typeof input.note === 'string' ? input.note.trim().slice(0, 500) : '';
    if (!lines) {
      sendJson(response, 422, { error: 'Add 1 to 30 quote lines, each with a description and a positive whole amount in Kenyan shillings.' });
      return true;
    }
    const quote = {
      id: randomUUID(),
      professionalId: user.id,
      lines,
      totalKsh: lines.reduce((sum, line) => sum + line.amountKsh, 0),
      note,
      status: 'submitted',
      createdAt: new Date().toISOString(),
    };
    const saved = await updateJsonFile(REQUESTS_FILE, (storedRequests) => {
      const stored = storedRequests.find((candidate) => candidate.id === id
        && (candidate.professionalIds || []).includes(user.id)
        && candidate.professionalResponses?.[user.id] === 'accepted');
      if (!stored || projectIsClosed(stored)) return false;
      stored.labourQuotes ||= [];
      if (stored.labourQuotes.filter((item) => item.professionalId === user.id).length >= 5) return 'limit';
      stored.labourQuotes.push(quote);
      stored.updatedAt = quote.createdAt;
      return true;
    });
    if (saved === 'limit') {
      sendJson(response, 422, { error: 'You can keep up to 5 quotes on one project. The client can compare the ones already sent.' });
      return true;
    }
    if (!saved) {
      sendJson(response, 409, { error: 'Accept the project before sending an itemized quote.' });
      return true;
    }
    sendJson(response, 201, { quote });
    return true;
  }

  const quoteAccept = pathname.match(/^\/api\/client\/requests\/([^/]+)\/quotes\/([^/]+)\/accept$/);
  if (quoteAccept && request.method === 'POST') {
    const id = decodeURIComponent(quoteAccept[1]);
    const quoteId = decodeURIComponent(quoteAccept[2]);
    const requests = JSON.parse(await readFile(REQUESTS_FILE, 'utf8'));
    const projectRequest = requests.find((candidate) => candidate.id === id);
    const token = request.headers['x-client-token'];
    if (!projectRequest || !(await canAccessClientRequest(request, projectRequest, token))) {
      sendJson(response, 404, { error: 'Project review link is invalid or has expired.' });
      return true;
    }
    if (projectIsClosed(projectRequest)) {
      sendJson(response, 409, { error: 'This project is closed.' });
      return true;
    }
    const saved = await updateJsonFile(REQUESTS_FILE, (storedRequests) => {
      const stored = storedRequests.find((candidate) => candidate.id === id);
      const quote = stored?.labourQuotes?.find((item) => item.id === quoteId && item.status === 'submitted');
      if (!stored || !quote || projectIsClosed(stored)) return false;
      stored.labourQuotes.forEach((item) => {
        if (item.status === 'accepted') item.status = 'submitted';
      });
      quote.status = 'accepted';
      stored.acceptedLabourQuoteId = quote.id;
      stored.updatedAt = new Date().toISOString();
      return true;
    });
    if (!saved) {
      sendJson(response, 409, { error: 'That quote can no longer be accepted.' });
      return true;
    }
    sendJson(response, 200, { success: true });
    return true;
  }

  const materialQuoteCreate = pathname.match(/^\/api\/supplier\/requests\/([^/]+)\/material-quotes$/);
  if (materialQuoteCreate && request.method === 'POST') {
    const user = await getAuthenticatedUser(request);
    if (!requireRole(user, 'supplier', response)) return true;
    const id = decodeURIComponent(materialQuoteCreate[1]);
    const input = await readJsonInput(request, response);
    if (input === null) return true;
    const lines = materialQuoteLines(input.lines);
    const deliveryDays = positiveKes(input.deliveryDays);
    const deliveryFee = nonNegativeKes(input.deliveryFeeKsh);
    const note = typeof input.note === 'string' ? input.note.trim().slice(0, 500) : '';
    if (!lines || !deliveryDays || deliveryDays > 365 || deliveryFee == null) {
      sendJson(response, 422, { error: 'Add each material with a quantity and unit price, the delivery time in days, and the delivery and offloading cost. Use 0 if the client will collect the goods.' });
      return true;
    }
    const quote = {
      id: randomUUID(),
      supplierId: user.id,
      lines,
      deliveryFeeKsh: deliveryFee,
      totalKsh: lines.reduce((sum, line) => sum + line.lineTotalKsh, 0) + deliveryFee,
      deliveryDays,
      deliveryStatus: 'quoted',
      note,
      status: 'submitted',
      createdAt: new Date().toISOString(),
    };
    const saved = await updateJsonFile(REQUESTS_FILE, (storedRequests) => {
      const stored = storedRequests.find((candidate) => candidate.id === id
        && (candidate.supplierIds || []).includes(user.id)
        && candidate.supplierResponses?.[user.id] === 'accepted');
      if (!stored || projectIsClosed(stored)) return false;
      stored.materialQuotes ||= [];
      if (stored.materialQuotes.filter((item) => item.supplierId === user.id).length >= 5) return 'limit';
      stored.materialQuotes.push(quote);
      stored.updatedAt = quote.createdAt;
      return true;
    });
    if (saved === 'limit') {
      sendJson(response, 422, { error: 'You can keep up to 5 material quotes on one project.' });
      return true;
    }
    if (!saved) {
      sendJson(response, 409, { error: 'Accept the supply request before sending a material quote.' });
      return true;
    }
    sendJson(response, 201, { quote });
    return true;
  }

  const materialAccept = pathname.match(/^\/api\/client\/requests\/([^/]+)\/material-quotes\/([^/]+)\/accept$/);
  if (materialAccept && request.method === 'POST') {
    const id = decodeURIComponent(materialAccept[1]);
    const quoteId = decodeURIComponent(materialAccept[2]);
    const requests = JSON.parse(await readFile(REQUESTS_FILE, 'utf8'));
    const projectRequest = requests.find((candidate) => candidate.id === id);
    const token = request.headers['x-client-token'];
    if (!projectRequest || !(await canAccessClientRequest(request, projectRequest, token))) {
      sendJson(response, 404, { error: 'Project review link is invalid or has expired.' });
      return true;
    }
    if (projectIsClosed(projectRequest)) {
      sendJson(response, 409, { error: 'This project is closed.' });
      return true;
    }
    const input = await readJsonInput(request, response);
    if (input === null) return true;
    if (input.stockChecked !== true) {
      sendJson(response, 422, { error: 'Confirm you will ask the supplier whether these goods are still in stock. A quote is not a live stock count.' });
      return true;
    }
    const saved = await updateJsonFile(REQUESTS_FILE, (storedRequests) => {
      const stored = storedRequests.find((candidate) => candidate.id === id);
      const quote = stored?.materialQuotes?.find((item) => item.id === quoteId
        && (item.status === 'submitted' || item.status === 'stock-check'));
      if (!stored || !quote || projectIsClosed(stored)) return false;
      if (quote.status === 'stock-check') {
        const requestedAt = new Date(quote.stockCheckRequestedAt).getTime();
        if (Number.isFinite(requestedAt) && Date.now() - requestedAt <= 48 * 60 * 60 * 1000) return 'waiting';
      }
      if (!Number.isSafeInteger(quote.deliveryFeeKsh)) return 'fee';
      const quotedAt = new Date(quote.createdAt).getTime();
      if (!Number.isFinite(quotedAt) || Date.now() - quotedAt > 7 * 24 * 60 * 60 * 1000) return 'stale';
      quote.status = 'stock-check';
      quote.stockCheckRequestedAt = new Date().toISOString();
      stored.updatedAt = quote.stockCheckRequestedAt;
      return true;
    });
    if (saved === 'fee') {
      sendJson(response, 409, { error: 'Ask the supplier for a new quote that includes delivery and offloading. Use 0 if you will collect the goods.' });
      return true;
    }
    if (saved === 'stale') {
      sendJson(response, 409, { error: 'This quote is more than 7 days old. Ask for a fresh price before you accept. A quote is not a live stock count.' });
      return true;
    }
    if (saved === 'waiting') {
      sendJson(response, 409, { error: 'The supplier has already been asked to confirm stock. Wait for that answer.' });
      return true;
    }
    if (!saved) {
      sendJson(response, 409, { error: 'That material quote can no longer be accepted.' });
      return true;
    }
    sendJson(response, 200, { success: true, status: 'stock-check' });
    return true;
  }

  const stockConfirm = pathname.match(/^\/api\/supplier\/requests\/([^/]+)\/material-quotes\/([^/]+)\/stock$/);
  if (stockConfirm && request.method === 'POST') {
    const user = await getAuthenticatedUser(request);
    if (!requireRole(user, 'supplier', response)) return true;
    const id = decodeURIComponent(stockConfirm[1]);
    const quoteId = decodeURIComponent(stockConfirm[2]);
    const input = await readJsonInput(request, response);
    if (input === null) return true;
    if (typeof input.available !== 'boolean') {
      sendJson(response, 422, { error: 'Say whether these goods are still in stock.' });
      return true;
    }
    const saved = await updateJsonFile(REQUESTS_FILE, (storedRequests) => {
      const stored = storedRequests.find((candidate) => candidate.id === id);
      const quote = stored?.materialQuotes?.find((item) => item.id === quoteId
        && item.supplierId === user.id && item.status === 'stock-check');
      if (!stored || !quote || projectIsClosed(stored)) return false;
      const requestedAt = new Date(quote.stockCheckRequestedAt).getTime();
      if (!Number.isFinite(requestedAt) || Date.now() - requestedAt > 48 * 60 * 60 * 1000) {
        quote.status = 'submitted';
        quote.stockCheckRequestedAt = '';
        stored.updatedAt = new Date().toISOString();
        return 'expired';
      }
      if (!input.available) {
        quote.status = 'unavailable';
        stored.updatedAt = new Date().toISOString();
        return true;
      }
      stored.materialQuotes.forEach((item) => {
        if (item.id === quote.id || item.status !== 'accepted') return;
        if (item.deliveryStatus && !['accepted', 'quoted'].includes(item.deliveryStatus)) return;
        item.status = 'submitted';
        if (item.deliveryStatus === 'accepted') item.deliveryStatus = 'quoted';
      });
      quote.status = 'accepted';
      quote.deliveryStatus = 'accepted';
      quote.stockConfirmedAt = new Date().toISOString();
      stored.acceptedMaterialQuoteId = quote.id;
      stored.updatedAt = quote.stockConfirmedAt;
      return true;
    });
    if (saved === 'expired') {
      sendJson(response, 409, { error: 'This stock check is more than 48 hours old. The client has to ask again.' });
      return true;
    }
    if (!saved) {
      sendJson(response, 409, { error: 'That quote is not waiting for a stock confirmation.' });
      return true;
    }
    sendJson(response, 200, { success: true, available: input.available });
    return true;
  }

  const deliveryUpdate = pathname.match(/^\/api\/supplier\/requests\/([^/]+)\/material-quotes\/([^/]+)\/delivery$/);
  if (deliveryUpdate && request.method === 'POST') {
    const user = await getAuthenticatedUser(request);
    if (!requireRole(user, 'supplier', response)) return true;
    const id = decodeURIComponent(deliveryUpdate[1]);
    const quoteId = decodeURIComponent(deliveryUpdate[2]);
    const input = await readJsonInput(request, response);
    if (input === null) return true;
    const nextStatus = input.deliveryStatus;
    const sequence = ['accepted', 'preparing', 'dispatched', 'delivered'];
    const saved = await updateJsonFile(REQUESTS_FILE, (storedRequests) => {
      const stored = storedRequests.find((candidate) => candidate.id === id);
      const quote = stored?.materialQuotes?.find((item) => item.id === quoteId
        && item.supplierId === user.id && item.status === 'accepted');
      if (!stored || !quote || ['archived', 'cancelled'].includes(stored.status)) return false;
      const currentIndex = sequence.indexOf(quote.deliveryStatus);
      if (sequence[currentIndex + 1] !== nextStatus) return false;
      quote.deliveryStatus = nextStatus;
      quote.deliveryLocation = shortLabel(input.location, 160);
      stored.updatedAt = new Date().toISOString();
      return true;
    });
    if (!saved) {
      sendJson(response, 422, { error: 'Update delivery in order: preparing, dispatched, then delivered.' });
      return true;
    }
    sendJson(response, 200, { success: true, deliveryStatus: nextStatus });
    return true;
  }

  const protectionUpdate = pathname.match(/^\/api\/client\/requests\/([^/]+)\/protection$/);
  if (protectionUpdate && request.method === 'POST') {
    const id = decodeURIComponent(protectionUpdate[1]);
    const requests = JSON.parse(await readFile(REQUESTS_FILE, 'utf8'));
    const projectRequest = requests.find((candidate) => candidate.id === id);
    const token = request.headers['x-client-token'];
    if (!projectRequest || !(await canAccessClientRequest(request, projectRequest, token))) {
      sendJson(response, 404, { error: 'Project review link is invalid or has expired.' });
      return true;
    }
    const input = await readJsonInput(request, response);
    if (input === null) return true;
    if (!['quick', 'protected'].includes(input.mode) || projectIsClosed(projectRequest)) {
      sendJson(response, 422, { error: 'Choose a quick repair or a protected build.' });
      return true;
    }
    await updateJsonFile(REQUESTS_FILE, (storedRequests) => {
      const stored = storedRequests.find((candidate) => candidate.id === id);
      if (!stored || projectIsClosed(stored)) return false;
      stored.protectionMode = input.mode;
      stored.updatedAt = new Date().toISOString();
      return true;
    });
    sendJson(response, 200, { protectionMode: input.mode });
    return true;
  }

  const permitUpdate = pathname.match(/^\/api\/client\/requests\/([^/]+)\/permit$/);
  if (permitUpdate && request.method === 'POST') {
    const id = decodeURIComponent(permitUpdate[1]);
    const requests = JSON.parse(await readFile(REQUESTS_FILE, 'utf8'));
    const projectRequest = requests.find((candidate) => candidate.id === id);
    const token = request.headers['x-client-token'];
    if (!projectRequest || !(await canAccessClientRequest(request, projectRequest, token))) {
      sendJson(response, 404, { error: 'Project review link is invalid or has expired.' });
      return true;
    }
    const input = await readJsonInput(request, response);
    if (input === null) return true;
    const reference = shortLabel(String(input.reference || ''), 80);
    if (!reference || reference.length < 4) {
      sendJson(response, 422, { error: 'Enter the county approval reference, at least 4 characters.' });
      return true;
    }
    const saved = await updateJsonFile(REQUESTS_FILE, (storedRequests) => {
      const stored = storedRequests.find((candidate) => candidate.id === id);
      if (!stored || projectIsClosed(stored)) return false;
      stored.permitReference = reference;
      stored.updatedAt = new Date().toISOString();
      return true;
    });
    if (!saved) {
      sendJson(response, 409, { error: 'This project is closed.' });
      return true;
    }
    sendJson(response, 200, { permitReference: reference });
    return true;
  }

  const receiptConfirm = pathname.match(/^\/api\/professional\/requests\/([^/]+)\/milestones\/([^/]+)\/receipt$/);
  if (receiptConfirm && request.method === 'POST') {
    const user = await getAuthenticatedUser(request);
    if (!requireRole(user, 'professional', response)) return true;
    const id = decodeURIComponent(receiptConfirm[1]);
    const milestoneId = decodeURIComponent(receiptConfirm[2]);
    const saved = await updateJsonFile(REQUESTS_FILE, (storedRequests) => {
      const stored = storedRequests.find((candidate) => candidate.id === id
        && (candidate.professionalIds || []).includes(user.id));
      const milestone = stored?.milestones?.find((item) => item.id === milestoneId && item.status === 'released');
      if (!milestone) return false;
      milestone.receiptConfirmed = true;
      milestone.updatedAt = new Date().toISOString();
      return true;
    });
    if (!saved) {
      sendJson(response, 409, { error: 'That payment is not waiting for your confirmation.' });
      return true;
    }
    sendJson(response, 200, { success: true });
    return true;
  }

  const changeOrderCreate = pathname.match(/^\/api\/professional\/requests\/([^/]+)\/change-orders$/);
  if (changeOrderCreate && request.method === 'POST') {
    const user = await getAuthenticatedUser(request);
    if (!requireRole(user, 'professional', response)) return true;
    const id = decodeURIComponent(changeOrderCreate[1]);
    const input = await readJsonInput(request, response);
    if (input === null) return true;
    const title = shortLabel(input.title, 120);
    const reason = shortLabel(input.reason, 500);
    const amountKsh = positiveKes(input.amountKsh);
    if (!title || !reason || !amountKsh) {
      sendJson(response, 422, { error: 'Describe the extra work, why it changed, and the extra amount in Kenyan shillings.' });
      return true;
    }
    const order = {
      id: randomUUID(),
      professionalId: user.id,
      title,
      reason,
      amountKsh,
      status: 'submitted',
      createdAt: new Date().toISOString(),
    };
    const saved = await updateJsonFile(REQUESTS_FILE, (storedRequests) => {
      const stored = storedRequests.find((candidate) => candidate.id === id
        && (candidate.professionalIds || []).includes(user.id)
        && candidate.professionalResponses?.[user.id] === 'accepted');
      if (!stored || projectIsClosed(stored)) return false;
      stored.changeOrders ||= [];
      if (stored.changeOrders.filter((item) => item.status === 'submitted').length >= 8) return 'limit';
      stored.changeOrders.push(order);
      stored.updatedAt = order.createdAt;
      return true;
    });
    if (saved !== true) {
      sendJson(response, saved === 'limit' ? 422 : 409, {
        error: saved === 'limit'
          ? 'The client still has change requests to answer.'
          : 'Accept the project before proposing a change.',
      });
      return true;
    }
    sendJson(response, 201, { changeOrder: order });
    return true;
  }

  const changeDecision = pathname.match(/^\/api\/client\/requests\/([^/]+)\/change-orders\/([^/]+)\/decision$/);
  if (changeDecision && request.method === 'POST') {
    const id = decodeURIComponent(changeDecision[1]);
    const orderId = decodeURIComponent(changeDecision[2]);
    const requests = JSON.parse(await readFile(REQUESTS_FILE, 'utf8'));
    const projectRequest = requests.find((candidate) => candidate.id === id);
    const token = request.headers['x-client-token'];
    if (!projectRequest || !(await canAccessClientRequest(request, projectRequest, token))) {
      sendJson(response, 404, { error: 'Project review link is invalid or has expired.' });
      return true;
    }
    const input = await readJsonInput(request, response);
    if (input === null) return true;
    if (!['accept', 'reject'].includes(input.decision)) {
      sendJson(response, 422, { error: 'Accept or reject the change.' });
      return true;
    }
    const saved = await updateJsonFile(REQUESTS_FILE, (storedRequests) => {
      const stored = storedRequests.find((candidate) => candidate.id === id);
      const order = stored?.changeOrders?.find((item) => item.id === orderId && item.status === 'submitted');
      if (!order || projectIsClosed(stored)) return false;
      order.status = input.decision === 'accept' ? 'accepted' : 'rejected';
      stored.updatedAt = new Date().toISOString();
      return true;
    });
    if (!saved) {
      sendJson(response, 409, { error: 'That change can no longer be answered.' });
      return true;
    }
    sendJson(response, 200, { success: true });
    return true;
  }

  const materialReceipt = pathname.match(/^\/api\/client\/requests\/([^/]+)\/material-quotes\/([^/]+)\/receipt$/);
  if (materialReceipt && request.method === 'POST') {
    const id = decodeURIComponent(materialReceipt[1]);
    const quoteId = decodeURIComponent(materialReceipt[2]);
    const requests = JSON.parse(await readFile(REQUESTS_FILE, 'utf8'));
    const projectRequest = requests.find((candidate) => candidate.id === id);
    const token = request.headers['x-client-token'];
    if (!projectRequest || !(await canAccessClientRequest(request, projectRequest, token))) {
      sendJson(response, 404, { error: 'Project review link is invalid or has expired.' });
      return true;
    }
    const input = await readJsonInput(request, response);
    if (input === null) return true;
    if (!['received', 'problem'].includes(input.action)) {
      sendJson(response, 422, { error: 'Confirm the delivery or report a problem.' });
      return true;
    }
    const saved = await updateJsonFile(REQUESTS_FILE, (storedRequests) => {
      const stored = storedRequests.find((candidate) => candidate.id === id);
      const quote = stored?.materialQuotes?.find((item) => item.id === quoteId
        && item.status === 'accepted' && item.deliveryStatus === 'delivered');
      if (!quote) return false;
      quote.clientReceipt = input.action;
      quote.receiptNote = shortLabel(input.note, 500);
      stored.updatedAt = new Date().toISOString();
      return true;
    });
    if (!saved) {
      sendJson(response, 409, { error: 'Confirm receipt after the supplier marks the order delivered.' });
      return true;
    }
    sendJson(response, 200, { success: true });
    return true;
  }

  const stageReady = pathname.match(/^\/api\/professional\/requests\/([^/]+)\/milestones\/([^/]+)\/ready$/);
  if (stageReady && request.method === 'POST') {
    const user = await getAuthenticatedUser(request);
    if (!requireRole(user, 'professional', response)) return true;
    const id = decodeURIComponent(stageReady[1]);
    const milestoneId = decodeURIComponent(stageReady[2]);
    const saved = await updateJsonFile(REQUESTS_FILE, (storedRequests) => {
      const stored = storedRequests.find((candidate) => candidate.id === id
        && (candidate.professionalIds || []).includes(user.id)
        && candidate.professionalResponses?.[user.id] === 'accepted');
      const milestone = stored?.milestones?.find((item) => item.id === milestoneId && item.status === 'held');
      if (!milestone || projectIsClosed(stored)) return false;
      milestone.readyForPayment = true;
      milestone.updatedAt = new Date().toISOString();
      return true;
    });
    if (!saved) {
      sendJson(response, 409, { error: 'That stage is not reserved yet, so it cannot be marked ready for payment.' });
      return true;
    }
    sendJson(response, 200, { success: true });
    return true;
  }

  const progressCreate = pathname.match(/^\/api\/projects\/([^/]+)\/progress$/);
  if (progressCreate && request.method === 'POST') {
    const id = decodeURIComponent(progressCreate[1]);
    const requests = JSON.parse(await readFile(REQUESTS_FILE, 'utf8'));
    const projectRequest = requests.find((candidate) => candidate.id === id);
    if (!projectRequest) {
      sendJson(response, 404, { error: 'Project request not found.' });
      return true;
    }
    const actor = await getProjectConversationActor(request, projectRequest);
    if (!actor) {
      sendJson(response, 404, { error: 'Project request not found.' });
      return true;
    }
    const input = await readJsonInput(request, response);
    if (input === null) return true;
    const text = shortLabel(input.note, 500);
    if (!text || projectIsClosed(projectRequest)) {
      sendJson(response, 422, { error: 'Add a progress note of up to 500 characters.' });
      return true;
    }
    const progress = {
      id: randomUUID(),
      authorId: actor.id,
      authorName: actor.name,
      authorRole: actor.role,
      note: text,
      createdAt: new Date().toISOString(),
    };
    await updateJsonFile(REQUESTS_FILE, (storedRequests) => {
      const stored = storedRequests.find((candidate) => candidate.id === id);
      if (!stored || projectIsClosed(stored)) return false;
      stored.progressNotes ||= [];
      stored.progressNotes.push(progress);
      if (stored.progressNotes.length > 40) stored.progressNotes.shift();
      stored.updatedAt = progress.createdAt;
      return true;
    });
    sendJson(response, 201, { progress });
    return true;
  }

  return false;
}

async function serveFrontend(request, response, pathname) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    sendJson(response, 405, { error: 'Method not allowed.' });
    return;
  }

  let decodedPath;
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch {
    sendJson(response, 400, { error: 'Invalid URL path.' });
    return;
  }

  const prettyPages = {
    '/': 'index.html',
    '/app': 'app.html',
    '/workspace': 'app.html',
    '/request': 'request.html',
    '/login': 'login.html',
    '/join': 'join.html',
    '/how-it-works': 'how-it-works.html',
    '/trust': 'trust.html',
    '/professionals': 'professionals.html',
    '/suppliers': 'suppliers.html',
    '/help': 'help.html',
  };
  const relativePath = prettyPages[decodedPath] || decodedPath.slice(1);
  const filePath = path.resolve(FRONTEND_DIR, relativePath);
  const relativeToRoot = path.relative(FRONTEND_DIR, filePath);
  if (relativeToRoot.startsWith('..') || path.isAbsolute(relativeToRoot)) {
    sendJson(response, 403, { error: 'Forbidden.' });
    return;
  }

  let fileInfo;
  try {
    fileInfo = await stat(filePath);
    if (!fileInfo.isFile()) {
      sendJson(response, 404, { error: 'Not found.' });
      return;
    }
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') {
      sendJson(response, 404, { error: 'Not found.' });
      return;
    }
    throw error;
  }

  const extension = path.extname(filePath).toLowerCase();
  const contentTypes = {
    '.css': 'text/css; charset=utf-8',
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.webmanifest': 'application/manifest+json',
  };
  const contentType = contentTypes[extension];
  if (!contentType) {
    sendJson(response, 404, { error: 'Not found.' });
    return;
  }
  if (extension === '.html') rememberVisitor(request, response);
  response.writeHead(200, {
    'Content-Type': contentType,
    'Content-Length': fileInfo.size,
    'Cache-Control': 'no-cache',
  });

  if (request.method === 'HEAD') {
    response.end();
    return;
  }

  response.end(await readFile(filePath));
}

async function handleRequest(request, response) {
  if (typeof request.url !== 'string' || request.url.length > 8192) {
    sendJson(response, 414, { error: 'Request URL is too long.' });
    return;
  }
  applyCors(request, response);
  if (request.method === 'OPTIONS') {
    response.writeHead(204);
    response.end();
    return;
  }
  if (!isSameOriginMutation(request)) {
    sendJson(response, 403, { error: 'Cross-origin requests are not allowed.' });
    return;
  }

  let pathname;
  try {
    pathname = new URL(request.url, `http://${request.headers.host || 'localhost'}`).pathname;
  } catch {
    sendJson(response, 400, { error: 'Invalid request URL.' });
    return;
  }

  if (pathname === '/api/health' && request.method === 'GET') {
    sendJson(response, 200, { status: 'ok' });
    return;
  }

  if (pathname === '/api/updates' && request.method === 'GET') {
    response.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    request.socket?.setTimeout(0);
    const sendUpdate = (payload) => {
      response.write(`event: change\ndata: ${JSON.stringify(payload)}\n\n`);
    };
    sendUpdate({ revision: dataRevision });
    dataUpdateListeners.add(sendUpdate);
    const heartbeat = setInterval(() => {
      response.write(': ping\n\n');
    }, 25000);
    heartbeat.unref();
    const close = () => {
      clearInterval(heartbeat);
      dataUpdateListeners.delete(sendUpdate);
    };
    request.on('close', close);
    response.on('error', close);
    return;
  }

  if (pathname === '/api/auth/me' && request.method === 'GET') {
    const user = await getAuthenticatedUser(request);
    sendJson(response, 200, { user: user ? publicUser(user) : null });
    return;
  }

  if (pathname === '/api/auth/login' && request.method === 'POST') {
    const ipKey = rateLimitKey(request, 'login-ip');
    const ipWait = rateLimitWait(ipKey, LOGIN_IP_LIMIT, LOGIN_RATE_WINDOW_MS);
    if (ipWait) {
      response.setHeader('Retry-After', String(ipWait));
      sendJson(response, 429, { error: 'Too many sign-in attempts. Please try again later.' });
      return;
    }
    const input = await readJsonInput(request, response);
    if (input === null) return;
    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    const password = typeof input.password === 'string' ? input.password : '';
    const accountIpKey = rateLimitKey(request, 'login-account-ip', email);
    const accountWait = rateLimitWait(accountIpKey, LOGIN_EMAIL_IP_LIMIT, LOGIN_RATE_WINDOW_MS);
    if (accountWait) {
      response.setHeader('Retry-After', String(accountWait));
      sendJson(response, 429, { error: 'Too many sign-in attempts. Please try again later.' });
      return;
    }
    const users = JSON.parse(await readFile(USERS_FILE, 'utf8'));
    const user = users.find((candidate) => typeof candidate.email === 'string'
      && candidate.email.trim().toLowerCase() === email && candidate.active);
    const passwordMatchesUser = await passwordMatches(password.slice(0, 128), user || DUMMY_PASSWORD_USER);
    if (!user || password.length > 128 || !passwordMatchesUser) {
      recordRateLimitFailure(ipKey, LOGIN_RATE_WINDOW_MS);
      recordRateLimitFailure(accountIpKey, LOGIN_RATE_WINDOW_MS);
      sendJson(response, 401, { error: 'Email or password is incorrect.' });
      return;
    }

    requestRateLimits.delete(accountIpKey);
    const token = createSession(user.id);
    setSessionCookie(response, token);
    sendJson(response, 200, { user: publicUser(user) });
    return;
  }

  if (pathname === '/api/auth/logout' && request.method === 'POST') {
    const token = cookieValue(request, SESSION_COOKIE);
    if (token) deleteSession(token);
    clearSessionCookie(response);
    sendJson(response, 200, { success: true });
    return;
  }

  if (pathname === '/api/clients' && request.method === 'POST') {
    if (!consumeRateLimit(request, response, 'account-registration-ip', '', REGISTRATION_IP_LIMIT,
      REGISTRATION_RATE_WINDOW_MS, 'Too many account registrations. Please try again later.')) return;
    const input = await readJsonInput(request, response);
    if (input === null) return;
    const name = typeof input.name === 'string' ? input.name.trim() : '';
    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    const password = typeof input.password === 'string' ? input.password : '';
    if (!name || name.length > 100
        || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254
        || !isStrongPassword(password)) {
      sendJson(response, 422, { error: 'Enter your name, a valid email, and a password of 8–128 characters with uppercase and lowercase letters and a number. Add a symbol, or use a Google suggested password of at least 12 characters.' });
      return;
    }
    try {
      const client = await updateJsonFile(USERS_FILE, async (users) => {
        if (users.some((candidate) => candidate.email === email)) {
          const error = new Error('An account with this email already exists.');
          error.statusCode = 409;
          throw error;
        }
        const user = {
          id: randomUUID(),
          name,
          email,
          role: 'client',
          active: true,
          ...(await hashPassword(password)),
          createdAt: new Date().toISOString(),
        };
        users.push(user);
        return publicUser(user);
      });
      const token = createSession(client.id);
      setSessionCookie(response, token);
      sendJson(response, 201, { user: client });
    } catch (error) {
      if (error.statusCode === 409) {
        sendJson(response, 409, { error: error.message });
        return;
      }
      throw error;
    }
    return;
  }

  const claimClientRequestMatch = pathname.match(/^\/api\/client\/requests\/([^/]+)\/claim$/);
  if (claimClientRequestMatch && request.method === 'POST') {
    const client = await getAuthenticatedUser(request);
    if (!requireRole(client, 'client', response)) return;
    const input = await readJsonInput(request, response);
    if (input === null) return;
    const reviewToken = typeof input.reviewToken === 'string' ? input.reviewToken : '';
    const requestId = claimClientRequestMatch[1];
    if (!/^[\da-f-]{36}$/i.test(requestId) || !/^[\da-f]{64}$/i.test(reviewToken)) {
      sendJson(response, 422, { error: 'Project claim details are invalid.' });
      return;
    }
    try {
      const claimedRequest = await updateJsonFile(REQUESTS_FILE, (requests) => {
        const projectRequest = requests.find((entry) => entry.id === requestId);
        if (!projectRequest || !clientTokenMatches(reviewToken, projectRequest.clientTokenHash)) {
          const error = new Error('This project link is invalid or has already been used.');
          error.statusCode = 403;
          throw error;
        }
        if (projectRequest.clientUserId && projectRequest.clientUserId !== client.id) {
          const error = new Error('This project is already linked to another client account.');
          error.statusCode = 409;
          throw error;
        }
        projectRequest.clientUserId = client.id;
        delete projectRequest.clientTokenHash;
        return { id: projectRequest.id };
      });
      sendJson(response, 200, { request: { id: claimedRequest.id } });
    } catch (error) {
      if (error.statusCode === 403 || error.statusCode === 409) {
        sendJson(response, error.statusCode, { error: error.message });
        return;
      }
      throw error;
    }
    return;
  }

  if (pathname === '/api/professional/profile' && request.method === 'GET') {
    const user = await getAuthenticatedUser(request);
    if (!requireRole(user, 'professional', response)) return;
    const ratings = JSON.parse(await readFile(RATINGS_FILE, 'utf8'));
    sendJson(response, 200, {
      profile: {
        ...publicProfessional(user, ratings),
        email: user.email,
        phone: user.phone || '',
        notificationChannels: Array.isArray(user.notificationChannels) ? user.notificationChannels : [],
        active: user.active,
        createdAt: user.createdAt,
        documents: (user.documents || []).map(publicDocument),
      },
    });
    return;
  }

  if (pathname === '/api/professional/documents' && request.method === 'POST') {
    const user = await getAuthenticatedUser(request);
    if (!requireRole(user, 'professional', response)) return;
    await uploadVerificationDocument(request, response, user, 'professional-credential');
    return;
  }

  const providerPhotoUploadMatch = pathname.match(/^\/api\/(professional|supplier)\/photo$/);
  if (providerPhotoUploadMatch && request.method === 'POST') {
    const role = providerPhotoUploadMatch[1];
    const user = await getAuthenticatedUser(request);
    if (!requireRole(user, role, response)) return;
    await uploadProviderPhoto(request, response, user, role);
    return;
  }

  const providerPhotoMatch = pathname.match(/^\/api\/(professionals|suppliers)\/([^/]+)\/photo$/);
  if (providerPhotoMatch && request.method === 'GET') {
    const role = providerPhotoMatch[1] === 'professionals' ? 'professional' : 'supplier';
    await serveProviderPhoto(request, response, decodeURIComponent(providerPhotoMatch[2]), role);
    return;
  }

  const portfolioUploadMatch = pathname.match(/^\/api\/(professional|supplier)\/portfolio$/);
  if (portfolioUploadMatch && request.method === 'POST') {
    const role = portfolioUploadMatch[1];
    const user = await getAuthenticatedUser(request);
    if (!requireRole(user, role, response)) return;
    await uploadProviderPortfolio(request, response, user, role);
    return;
  }

  const portfolioDeleteMatch = pathname.match(/^\/api\/(professional|supplier)\/portfolio\/([^/]+)$/);
  if (portfolioDeleteMatch && request.method === 'DELETE') {
    const role = portfolioDeleteMatch[1];
    const user = await getAuthenticatedUser(request);
    if (!requireRole(user, role, response)) return;
    await deleteProviderPortfolio(request, response, user, role, decodeURIComponent(portfolioDeleteMatch[2]));
    return;
  }

  const portfolioGetMatch = pathname.match(/^\/api\/(professionals|suppliers)\/([^/]+)\/portfolio\/([^/]+)$/);
  if (portfolioGetMatch && request.method === 'GET') {
    const role = portfolioGetMatch[1] === 'professionals' ? 'professional' : 'supplier';
    await serveProviderPortfolio(
      request,
      response,
      decodeURIComponent(portfolioGetMatch[2]),
      decodeURIComponent(portfolioGetMatch[3]),
      role,
    );
    return;
  }

  if (pathname === '/api/professional/profile' && request.method === 'PATCH') {
    const user = await getAuthenticatedUser(request);
    if (!requireRole(user, 'professional', response)) return;
    const input = await readJsonInput(request, response);
    if (input === null) return;
    const location = findLocation(input.region, input.district, input.ward);
    const name = typeof input.name === 'string' ? input.name.trim() : '';
    const phone = typeof input.phone === 'string' ? input.phone.trim() : '';
    const profile = typeof input.profile === 'string' ? input.profile.trim() : '';
    const profession = typeof input.profession === 'string' ? input.profession : '';
    const ncaNumber = typeof input.ncaNumber === 'string'
      ? input.ncaNumber.trim().toUpperCase().replace(/\s+/g, ' ')
      : '';
    const yearsExperience = input.yearsExperience;
    const notificationPreference = validateNotificationChannels(input.notificationChannels, user.email, phone);
    if (!name || name.length > 100 || phone.length > 30 || profile.length > 1000
        || (ncaNumber && !/^[A-Z0-9][A-Z0-9 -]{2,39}$/.test(ncaNumber))
        || !Number.isInteger(yearsExperience) || yearsExperience < 0 || yearsExperience > 60
        || !trades.some((trade) => trade.id === profession) || !location) {
      sendJson(response, 422, { error: 'Provide a valid name, phone, profile summary, profession, NCA number if you enter one, 0 to 60 years of experience, and work location.' });
      return;
    }
    if (notificationPreference.error) {
      sendJson(response, 422, { error: notificationPreference.error });
      return;
    }

    const updatedProfile = await updateJsonFile(USERS_FILE, (users) => {
      const storedUser = users.find((candidate) => candidate.id === user.id
        && candidate.role === 'professional');
      if (!storedUser) return null;
      const identityChanged = storedUser.profession !== profession
        || storedUser.region !== location.region
        || storedUser.district !== location.district
        || storedUser.ward !== location.ward;
      Object.assign(storedUser, {
        name,
        phone,
        notificationChannels: notificationPreference.value,
        profile,
        profession,
        ncaNumber,
        yearsExperience,
        ...location,
      });
      if (identityChanged) storedUser.verified = false;
      return publicUser(storedUser);
    });
    if (!updatedProfile) {
      sendJson(response, 404, { error: 'Professional profile not found.' });
      return;
    }
    sendJson(response, 200, { user: updatedProfile });
    return;
  }

  if (pathname === '/api/professional/requests' && request.method === 'GET') {
    const user = await getAuthenticatedUser(request);
    if (!requireRole(user, 'professional', response)) return;
    const requests = JSON.parse(await readFile(REQUESTS_FILE, 'utf8'));
    sendJson(response, 200, {
      requests: requests
        .filter((projectRequest) => (projectRequest.professionalIds || []).includes(user.id))
        .map((projectRequest) => ({
          id: projectRequest.id,
          name: projectRequest.name,
          email: projectRequest.email,
          phone: projectRequest.phone,
          region: projectRequest.region,
          district: projectRequest.district,
          ward: projectRequest.ward,
          projectType: projectRequest.projectType,
          assignedProfession: Object.entries(projectRequest.professionalByTrade || {})
            .find(([, professionalId]) => professionalId === user.id)?.[0] || user.profession,
          budgetKsh: projectRequest.budgetKsh,
          budgetTzs: projectRequest.budgetTzs,
          details: projectRequest.details,
          status: projectRequest.status || 'received',
          response: projectRequest.professionalResponses?.[user.id] || 'pending',
          unreadMessages: projectRequest.professionalResponses?.[user.id] === 'declined'
            ? 0 : unreadProjectMessages(projectRequest, user.id),
          createdAt: projectRequest.createdAt,
          milestones: visibleProjectDeals(projectRequest).milestones,
          changeOrders: visibleProjectDeals(projectRequest).changeOrders
            .filter((order) => order.professionalId === user.id),
          labourQuotes: visibleProjectDeals(projectRequest).labourQuotes
            .filter((quote) => quote.professionalId === user.id),
        })),
    });
    return;
  }

  const professionalRequestMatch = pathname.match(/^\/api\/professional\/requests\/([^/]+)$/);
  if (professionalRequestMatch && request.method === 'PATCH') {
    const user = await getAuthenticatedUser(request);
    if (!requireRole(user, 'professional', response)) return;
    const input = await readJsonInput(request, response);
    if (input === null) return;
    if (!['accepted', 'declined'].includes(input.response)) {
      sendJson(response, 422, { error: 'Choose to accept or decline this project request.' });
      return;
    }
    const requestId = decodeURIComponent(professionalRequestMatch[1]);
    const updated = await updateJsonFile(REQUESTS_FILE, (requests) => {
      const projectRequest = requests.find((candidate) => candidate.id === requestId
        && (candidate.professionalIds || []).includes(user.id));
      if (!projectRequest) return false;
      if (['completed', 'archived', 'cancelled'].includes(projectRequest.status)) {
        const error = new Error('This project is no longer accepting professional responses.');
        error.statusCode = 409;
        throw error;
      }
      projectRequest.professionalResponses ||= {};
      projectRequest.professionalResponses[user.id] = input.response;
      return true;
    }).catch((error) => {
      if (error.statusCode === 409) {
        sendJson(response, 409, { error: error.message });
        return null;
      }
      throw error;
    });
    if (updated === null) return;
    if (!updated) {
      sendJson(response, 404, { error: 'Assigned project request not found.' });
      return;
    }
    sendJson(response, 200, { success: true, response: input.response });
    return;
  }

  if (pathname === '/api/suppliers' && request.method === 'POST') {
    if (!consumeRateLimit(request, response, 'account-registration-ip', '', REGISTRATION_IP_LIMIT,
      REGISTRATION_RATE_WINDOW_MS, 'Too many account registrations. Please try again later.')) return;
    const input = await readJsonInput(request, response);
    if (input === null) return;
    const name = typeof input.contactName === 'string' ? input.contactName.trim() : '';
    const businessName = typeof input.businessName === 'string' ? input.businessName.trim() : '';
    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    const password = typeof input.password === 'string' ? input.password : '';
    const phone = typeof input.phone === 'string' ? input.phone.trim() : '';
    const businessType = typeof input.businessType === 'string' ? input.businessType.trim() : '';
    const description = typeof input.description === 'string' ? input.description.trim() : '';
    const notificationPreference = validateNotificationChannels(input.notificationChannels, email, phone);
    const location = findLocation(input.region, input.district, input.ward);
    if (!name || name.length > 100 || !businessName || businessName.length > 120
        || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254
        || !isStrongPassword(password) || !phone || phone.length > 30
        || !supplierCategories.some((category) => category.id === businessType)
        || !description || description.length > 1000
        || !location) {
      sendJson(response, 422, {
        error: 'Provide a contact name, business name, valid email, a strong password (8–128 characters with uppercase and lowercase letters and a number, plus a symbol or at least 12 characters), phone, business type, description, and valid work location.',
      });
      return;
    }
    if (notificationPreference.error) {
      sendJson(response, 422, { error: notificationPreference.error });
      return;
    }

    try {
      const supplier = await updateJsonFile(USERS_FILE, async (users) => {
        if (users.some((candidate) => candidate.email === email)) {
          const error = new Error('An account with this email already exists.');
          error.statusCode = 409;
          throw error;
        }
        const account = {
          id: randomUUID(),
          name,
          contactName: name,
          businessName,
          email,
          role: 'supplier',
          phone,
          notificationChannels: notificationPreference.value,
          businessType,
          description,
          ...location,
          verified: false,
          active: true,
          documents: [],
          ...(await hashPassword(password)),
          createdAt: new Date().toISOString(),
        };
        users.push(account);
        return publicUser(account);
      });
      const token = createSession(supplier.id);
      setSessionCookie(response, token);
      sendJson(response, 201, { user: supplier });
    } catch (error) {
      if (error.statusCode === 409) {
        sendJson(response, 409, { error: error.message });
        return;
      }
      throw error;
    }
    return;
  }

  if (pathname === '/api/supplier/profile' && request.method === 'GET') {
    const user = await getAuthenticatedUser(request);
    if (!requireRole(user, 'supplier', response)) return;
    sendJson(response, 200, {
      profile: {
        ...publicUser(user),
        createdAt: user.createdAt,
        documents: (user.documents || []).map(publicDocument),
      },
    });
    return;
  }

  if (pathname === '/api/supplier/profile' && request.method === 'PATCH') {
    const user = await getAuthenticatedUser(request);
    if (!requireRole(user, 'supplier', response)) return;
    const input = await readJsonInput(request, response);
    if (input === null) return;
    const contactName = typeof input.contactName === 'string' ? input.contactName.trim() : '';
    const businessName = typeof input.businessName === 'string' ? input.businessName.trim() : '';
    const phone = typeof input.phone === 'string' ? input.phone.trim() : '';
    const businessType = typeof input.businessType === 'string' ? input.businessType.trim() : '';
    const description = typeof input.description === 'string' ? input.description.trim() : '';
    const notificationPreference = validateNotificationChannels(input.notificationChannels, user.email, phone);
    const location = findLocation(input.region, input.district, input.ward);
    if (!contactName || contactName.length > 100 || !businessName || businessName.length > 120
        || !phone || phone.length > 30 || !supplierCategories.some((category) => category.id === businessType)
        || !description || description.length > 1000 || !location) {
      sendJson(response, 422, {
        error: 'Provide a valid contact name, business name, phone, business type, description, and work location.',
      });
      return;
    }
    if (notificationPreference.error) {
      sendJson(response, 422, { error: notificationPreference.error });
      return;
    }
    const updated = await updateJsonFile(USERS_FILE, (users) => {
      const account = users.find((candidate) => candidate.id === user.id && candidate.role === 'supplier');
      if (!account) return null;
      const identityChanged = account.businessName !== businessName
        || account.businessType !== businessType
        || account.region !== location.region
        || account.district !== location.district
        || account.ward !== location.ward;
      Object.assign(account, {
        name: contactName,
        contactName,
        businessName,
        phone,
        notificationChannels: notificationPreference.value,
        businessType,
        description,
        ...location,
      });
      if (identityChanged) {
        account.verified = false;
        (account.documents || []).forEach((document) => {
          document.status = 'pending';
          delete document.reviewedAt;
        });
      }
      return publicUser(account);
    });
    if (!updated) {
      sendJson(response, 404, { error: 'Supplier profile not found.' });
      return;
    }
    sendJson(response, 200, { user: updated });
    return;
  }

  if (pathname === '/api/supplier/documents' && request.method === 'POST') {
    const user = await getAuthenticatedUser(request);
    if (!requireRole(user, 'supplier', response)) return;
    await uploadVerificationDocument(request, response, user, 'supplier-trading-license');
    return;
  }

  if (pathname === '/api/supplier/requests' && request.method === 'GET') {
    const user = await getAuthenticatedUser(request);
    if (!requireRole(user, 'supplier', response)) return;
    const requests = JSON.parse(await readFile(REQUESTS_FILE, 'utf8'));
    sendJson(response, 200, {
      requests: requests
        .filter((projectRequest) => (projectRequest.supplierIds || []).includes(user.id))
        .map((projectRequest) => ({
          id: projectRequest.id,
          name: projectRequest.name,
          email: projectRequest.email,
          phone: projectRequest.phone,
          region: projectRequest.region,
          district: projectRequest.district,
          ward: projectRequest.ward,
          projectType: projectRequest.projectType,
          assignedCategory: user.businessType,
          budgetKsh: projectRequest.budgetKsh,
          budgetTzs: projectRequest.budgetTzs,
          details: projectRequest.details,
          supplierCategories: projectRequest.supplierCategories || [],
          status: projectRequest.status || 'received',
          response: projectRequest.supplierResponses?.[user.id] || 'pending',
          unreadMessages: projectRequest.supplierResponses?.[user.id] === 'declined'
            ? 0 : unreadProjectMessages(projectRequest, user.id),
          createdAt: projectRequest.createdAt,
          materialQuotes: visibleProjectDeals(projectRequest).materialQuotes
            .filter((quote) => quote.supplierId === user.id),
        })),
    });
    return;
  }

  const supplierRequestMatch = pathname.match(/^\/api\/supplier\/requests\/([^/]+)$/);
  if (supplierRequestMatch && request.method === 'PATCH') {
    const user = await getAuthenticatedUser(request);
    if (!requireRole(user, 'supplier', response)) return;
    const input = await readJsonInput(request, response);
    if (input === null) return;
    if (!['accepted', 'declined'].includes(input.response)) {
      sendJson(response, 422, { error: 'Choose whether to respond to this supply request.' });
      return;
    }
    const requestId = decodeURIComponent(supplierRequestMatch[1]);
    const updated = await updateJsonFile(REQUESTS_FILE, (requests) => {
      const projectRequest = requests.find((candidate) => candidate.id === requestId
        && (candidate.supplierIds || []).includes(user.id));
      if (!projectRequest) return false;
      if (['completed', 'archived', 'cancelled'].includes(projectRequest.status)) {
        const error = new Error('This project is no longer accepting supplier responses.');
        error.statusCode = 409;
        throw error;
      }
      projectRequest.supplierResponses ||= {};
      projectRequest.supplierResponses[user.id] = input.response;
      return true;
    }).catch((error) => {
      if (error.statusCode === 409) {
        sendJson(response, 409, { error: error.message });
        return null;
      }
      throw error;
    });
    if (updated === null) return;
    if (!updated) {
      sendJson(response, 404, { error: 'Supply request not found.' });
      return;
    }
    sendJson(response, 200, { success: true, response: input.response });
    return;
  }

  if (pathname === '/api/professionals' && request.method === 'POST') {
    if (!consumeRateLimit(request, response, 'account-registration-ip', '', REGISTRATION_IP_LIMIT,
      REGISTRATION_RATE_WINDOW_MS, 'Too many account registrations. Please try again later.')) return;
    const input = await readJsonInput(request, response);
    if (input === null) return;

    const name = typeof input.name === 'string' ? input.name.trim() : '';
    const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    const password = typeof input.password === 'string' ? input.password : '';
    const phone = typeof input.phone === 'string' ? input.phone.trim() : '';
    const profession = typeof input.profession === 'string' ? input.profession : '';
    const yearsExperience = input.yearsExperience;
    const notificationPreference = validateNotificationChannels(input.notificationChannels, email, phone);
    const location = findLocation(input.region, input.district, input.ward);
    const professionRecord = trades.find((trade) => trade.id === profession);
    if (!name || name.length > 100
        || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254
        || !isStrongPassword(password) || phone.length > 30 || !professionRecord || !location) {
      sendJson(response, 422, {
        error: 'Enter your name, a valid email, a strong password (8–128 characters with uppercase and lowercase letters and a number, plus a symbol or at least 12 characters), one listed profession, and a valid county, sub-county, and ward.',
      });
      return;
    }
    if (!Number.isInteger(yearsExperience) || yearsExperience < 0 || yearsExperience > 60) {
      sendJson(response, 422, { error: 'Enter your years of experience as a whole number from 0 to 60.' });
      return;
    }
    if (notificationPreference.error) {
      sendJson(response, 422, { error: notificationPreference.error });
      return;
    }

    try {
      const professional = await updateJsonFile(USERS_FILE, async (users) => {
        if (users.some((user) => user.email === email)) {
          const error = new Error('An account with this email already exists.');
          error.statusCode = 409;
          throw error;
        }
        const user = {
          id: randomUUID(),
          name,
          email,
          role: 'professional',
          profession,
          phone,
          notificationChannels: notificationPreference.value,
          yearsExperience,
          ...location,
          verified: false,
          profile: '',
          documents: [],
          active: true,
          ...(await hashPassword(password)),
          createdAt: new Date().toISOString(),
        };
        users.push(user);
        return publicUser(user);
      });
      const token = createSession(professional.id);
      setSessionCookie(response, token);
      sendJson(response, 201, { user: professional });
    } catch (error) {
      if (error.statusCode === 409) {
        sendJson(response, 409, { error: error.message });
        return;
      }
      throw error;
    }
    return;
  }

  if (pathname === '/api/catalog' && request.method === 'GET') {
    sendJson(response, 200, {
      regions,
      locations,
      projectTypes,
      trades,
      supplierCategories,
    });
    return;
  }

  if (pathname === '/api/professionals/search' && request.method === 'GET') {
    const query = new URL(request.url, `http://${request.headers.host || 'localhost'}`).searchParams;
    const profession = query.get('profession');
    const target = findLocation(query.get('region'), query.get('district'), query.get('ward'));
    if (!target || !trades.some((trade) => trade.id === profession)) {
      sendJson(response, 422, { error: 'Choose a valid profession, county, sub-county, and ward.' });
      return;
    }

    const [users, ratings] = await Promise.all([
      readFile(USERS_FILE, 'utf8').then(JSON.parse),
      readFile(RATINGS_FILE, 'utf8').then(JSON.parse),
    ]);
    const professionals = rankProfessionals(profession, target, users, ratings);
    sendJson(response, 200, { professionals });
    return;
  }

  if (pathname === '/api/suppliers/search' && request.method === 'GET') {
    const query = new URL(request.url, `http://${request.headers.host || 'localhost'}`).searchParams;
    const category = query.get('category');
    const target = findLocation(query.get('region'), query.get('district'), query.get('ward'));
    if (!target || !supplierCategories.some((entry) => entry.id === category)) {
      sendJson(response, 422, { error: 'Choose a valid supply category and project location.' });
      return;
    }
    const [users, ratings] = await Promise.all([
      readFile(USERS_FILE, 'utf8').then(JSON.parse),
      readFile(RATINGS_FILE, 'utf8').then(JSON.parse),
    ]);
    sendJson(response, 200, { suppliers: rankSuppliers(category, target, users, ratings) });
    return;
  }

  const clientMatchPath = pathname.match(/^\/api\/client\/requests\/([^/]+)\/confirm$/);
  if (clientMatchPath && request.method === 'POST') {
    const id = decodeURIComponent(clientMatchPath[1]);
    const requests = JSON.parse(await readFile(REQUESTS_FILE, 'utf8'));
    const projectRequest = requests.find((candidate) => candidate.id === id);
    if (!projectRequest
        || !(await canAccessClientRequest(request, projectRequest, request.headers['x-client-token']))) {
      sendJson(response, 404, { error: 'Project review link is invalid or has expired.' });
      return;
    }
    if (['completed', 'archived', 'cancelled'].includes(projectRequest.status)) {
      sendJson(response, 409, { error: 'This project is no longer accepting professional selections.' });
      return;
    }
    const existingProfessionalIds = projectRequest.professionalIds || [];
    const input = await readJsonInput(request, response);
    if (input === null) return;
    const selections = input.selections;
    const [users, ratings] = await Promise.all([
      readFile(USERS_FILE, 'utf8').then(JSON.parse),
      readFile(RATINGS_FILE, 'utf8').then(JSON.parse),
    ]);
    const tradesWithChoices = (projectRequest.trades || []).filter((profession) => users.some((candidate) => (
      candidate.role === 'professional' && candidate.active && candidate.verified
      && candidate.profession === profession && candidate.region && candidate.district && candidate.ward
    )));
    const selectionList = Array.isArray(selections) ? selections : [];
    const knownTrades = new Set(trades.map((trade) => trade.id));
    const selectionShapeIsValid = selectionList.every((selection) => selection && typeof selection.profession === 'string'
      && typeof selection.professionalId === 'string'
      && knownTrades.has(selection.profession))
      && new Set(selectionList.map((selection) => selection.professionalId)).size === selectionList.length;
    if (!selectionShapeIsValid || !selectionList.length) {
      sendJson(response, 422, {
        error: selectionList.length
          ? 'Choose an active, verified professional.'
          : tradesWithChoices.length
            ? 'Select at least one verified professional.'
            : 'No verified professionals are available for the requested trades yet.',
      });
      return;
    }

    const target = findLocation(projectRequest.region, projectRequest.district, projectRequest.ward);
    const invalidSelection = selections.some((selection) => {
      const selected = users.find((candidate) => candidate.id === selection.professionalId);
      return !target || !selected || selected.role !== 'professional' || !selected.active
        || !selected.verified || selected.profession !== selection.profession
        || !selected.region || !selected.district || !selected.ward;
    });
    if (invalidSelection) {
      sendJson(response, 422, { error: 'Choose an active, verified professional.' });
      return;
    }
    const ncaMissing = ['residential', 'commercial', 'renovation'].includes(projectRequest.projectType)
      && selections.some((selection) => {
        const selected = users.find((candidate) => candidate.id === selection.professionalId);
        return selected && structuralTradeNeedsNca(selected.profession) && !selected.ncaNumber;
      });
    if (ncaMissing) {
      sendJson(response, 422, { error: 'A main contractor, mason, or structural engineer needs an NCA number on their profile before they can join this build.' });
      return;
    }

    const selectionByProfession = new Map();
    selections.forEach((selection) => {
      if (!selectionByProfession.has(selection.profession)) {
        selectionByProfession.set(selection.profession, selection.professionalId);
      }
    });
    const confirmationResult = await updateJsonFile(REQUESTS_FILE, (storedRequests) => {
      const storedRequest = storedRequests.find((candidate) => candidate.id === id);
      if (!storedRequest) return 'missing';
      if (['completed', 'archived', 'cancelled'].includes(storedRequest.status)) return 'closed';
      const previousProfessionalIds = storedRequest.professionalIds || [];
      storedRequest.professionalIds = [...new Set(selections.map((selection) => selection.professionalId))];
      storedRequest.trades = [...new Set([
        ...(storedRequest.trades || []),
        ...selections.map((selection) => selection.profession),
      ])];
      storedRequest.professionalByTrade = Object.fromEntries(selectionByProfession);
      storedRequest.professionalResponses = Object.fromEntries(storedRequest.professionalIds.map((professionalId) => [
        professionalId,
        previousProfessionalIds.includes(professionalId)
          ? (storedRequest.professionalResponses?.[professionalId] || 'pending')
          : 'pending',
      ]));
      storedRequest.status = 'matched';
      return {
        status: 'confirmed',
        newlyAssignedIds: storedRequest.professionalIds.filter((professionalId) => (
          !previousProfessionalIds.includes(professionalId)
        )),
      };
    });
    if (confirmationResult === 'missing') {
      sendJson(response, 404, { error: 'Project request not found.' });
      return;
    }
    if (confirmationResult === 'closed' || !confirmationResult?.newlyAssignedIds) {
      sendJson(response, 409, { error: 'This project is no longer accepting professional selections.' });
      return;
    }
    selections.forEach((selection) => {
      if (!confirmationResult.newlyAssignedIds.includes(selection.professionalId)) return;
      const professional = users.find((candidate) => candidate.id === selection.professionalId
        && candidate.role === 'professional' && candidate.active && candidate.verified);
      const professionName = trades.find((trade) => trade.id === selection.profession)?.name
        || selection.profession;
      if (professional) dispatchProjectNotification(professional, projectRequest, 'professional', professionName);
    });
    sendJson(response, 200, { success: true, status: 'matched', updated: existingProfessionalIds.length > 0 });
    return;
  }

  const supplierConfirmPath = pathname.match(/^\/api\/client\/requests\/([^/]+)\/suppliers\/confirm$/);
  if (supplierConfirmPath && request.method === 'POST') {
    const id = decodeURIComponent(supplierConfirmPath[1]);
    const token = request.headers['x-client-token'];
    const requests = JSON.parse(await readFile(REQUESTS_FILE, 'utf8'));
    const projectRequest = requests.find((candidate) => candidate.id === id);
    if (!projectRequest || !(await canAccessClientRequest(request, projectRequest, token))) {
      sendJson(response, 404, { error: 'Project review link is invalid or has expired.' });
      return;
    }
    if (projectRequest.status !== 'matched') {
      sendJson(response, 409, { error: 'Confirm your professional team before choosing suppliers.' });
      return;
    }
    const categories = supplierCategories.map((category) => category.id);
    const existingSupplierIds = projectRequest.supplierIds || [];
    const input = await readJsonInput(request, response);
    if (input === null) return;
    const selections = input.selections;
    if (!Array.isArray(selections) || selections.some((selection) => !selection
      || typeof selection.category !== 'string' || typeof selection.supplierId !== 'string')
      || new Set(selections.map((selection) => selection.supplierId)).size !== selections.length
      || selections.some((selection) => !categories.includes(selection.category))) {
      sendJson(response, 422, { error: 'Choose unique verified suppliers from valid supply categories.' });
      return;
    }
    const users = JSON.parse(await readFile(USERS_FILE, 'utf8'));
    const acceptedSupplierIds = new Set(existingSupplierIds.filter((supplierId) => (
      projectRequest.supplierResponses?.[supplierId] === 'accepted'
    )));
    const invalid = selections.some((selection) => {
      const supplier = users.find((candidate) => candidate.id === selection.supplierId);
      if (acceptedSupplierIds.has(selection.supplierId)) {
        return !supplier || supplier.role !== 'supplier' || supplier.businessType !== selection.category;
      }
      return !supplier || supplier.role !== 'supplier' || !supplier.active || !supplier.verified
        || supplier.businessType !== selection.category || !supplier.region
        || !supplier.district || !supplier.ward;
    });
    if (invalid) {
      sendJson(response, 422, { error: 'Choose active, verified suppliers that match the requested category.' });
      return;
    }
    const saved = await updateJsonFile(REQUESTS_FILE, (storedRequests) => {
      const stored = storedRequests.find((candidate) => candidate.id === id);
      if (!stored) return 'missing';
      if (stored.status !== 'matched') return 'not-ready';
      const previousSupplierIds = stored.supplierIds || [];
      stored.supplierIds = selections.map((selection) => selection.supplierId);
      stored.supplierCategories = [...new Set(selections.map((selection) => selection.category))];
      stored.supplierResponses = Object.fromEntries(stored.supplierIds.map((supplierId) => [
        supplierId,
        previousSupplierIds.includes(supplierId)
          ? (stored.supplierResponses?.[supplierId] || 'pending')
          : 'pending',
      ]));
      stored.supplierSelectionComplete = true;
      stored.supplierSelectionFinalizedAt = new Date().toISOString();
      return {
        status: 'saved',
        newlyAssignedIds: stored.supplierIds.filter((supplierId) => !previousSupplierIds.includes(supplierId)),
      };
    });
    if (!saved || typeof saved !== 'object' || saved.status !== 'saved') {
      sendJson(response, saved === 'missing' ? 404 : 409, { error: 'Supplier choices could not be saved. Refresh and try again.' });
      return;
    }
    selections.forEach((selection) => {
      if (!saved.newlyAssignedIds.includes(selection.supplierId)) return;
      const supplier = users.find((candidate) => candidate.id === selection.supplierId);
      if (supplier) dispatchProjectNotification(supplier, projectRequest, 'supplier');
    });
    sendJson(response, 200, {
      success: true,
      updated: existingSupplierIds.length > 0,
      supplierIds: selections.map((selection) => selection.supplierId),
    });
    return;
  }

  const projectConversationMatch = pathname.match(/^\/api\/projects\/([^/]+)\/messages$/);
  if (projectConversationMatch && ['GET', 'POST', 'PATCH'].includes(request.method)) {
    const requestId = decodeURIComponent(projectConversationMatch[1]);
    const requests = JSON.parse(await readFile(REQUESTS_FILE, 'utf8'));
    const projectRequest = requests.find((candidate) => candidate.id === requestId);
    const actor = projectRequest && await getProjectConversationActor(request, projectRequest);
    if (!projectRequest || !actor) {
      sendJson(response, 404, { error: 'Project conversation not found.' });
      return;
    }
    const visibleToActor = (message) => actor.role === 'client'
      || message.senderId === actor.id
      || message.recipientId == null
      || message.recipientId === actor.id;
    if (request.method === 'GET') {
      sendJson(response, 200, {
        messages: (projectRequest.messages || []).filter(visibleToActor).slice(-200).map((message) => ({
          id: message.id,
          senderName: message.senderName,
          senderRole: message.senderRole,
          recipientName: message.recipientName || null,
          text: message.text,
          createdAt: message.createdAt,
          direct: Boolean(message.recipientId),
          mine: actor.role === 'client'
            ? message.senderRole === 'client'
            : message.senderId === actor.id,
        })),
      });
      return;
    }
    if (request.method === 'PATCH') {
      await updateJsonFile(REQUESTS_FILE, (storedRequests) => {
        const stored = storedRequests.find((candidate) => candidate.id === requestId);
        if (!stored) return false;
        stored.messages ||= [];
        stored.messages.forEach((message) => {
          if (visibleToActor(message) && message.senderId !== actor.id) {
            message.readBy ||= [];
            if (!message.readBy.includes(actor.id)) message.readBy.push(actor.id);
          }
        });
        return true;
      });
      sendJson(response, 200, { success: true });
      return;
    }
    if (['archived', 'cancelled'].includes(projectRequest.status)) {
      sendJson(response, 409, { error: 'This project conversation is closed.' });
      return;
    }
    if (!consumeRateLimit(request, response, 'project-messages', `${requestId}:${actor.id}`,
      40, 15 * 60 * 1000, 'You have sent several messages. Please wait before sending another.')) return;
    const input = await readJsonInput(request, response);
    if (input === null) return;
    const messageText = typeof input.message === 'string' ? input.message.trim() : '';
    if (!messageText || messageText.length > 2000) {
      sendJson(response, 422, { error: 'Enter a message of 1 to 2,000 characters.' });
      return;
    }
    let recipientId = null;
    let recipientName = null;
    let recipientRole = null;
    if (input.recipientId != null && input.recipientId !== '') {
      if (actor.role === 'client') {
        const users = JSON.parse(await readFile(USERS_FILE, 'utf8'));
        const recipient = users.find((candidate) => candidate.id === input.recipientId && candidate.active
          && candidate.verified
          && candidate.role !== 'admin'
          && (candidate.role === 'professional'
            ? (projectRequest.professionalIds || []).includes(candidate.id)
              && projectRequest.professionalResponses?.[candidate.id] !== 'declined'
            : candidate.role === 'supplier'
              && (projectRequest.supplierIds || []).includes(candidate.id)
              && projectRequest.supplierResponses?.[candidate.id] !== 'declined'));
        if (!recipient) {
          sendJson(response, 422, { error: 'Choose an active professional or supplier assigned to this project.' });
          return;
        }
        recipientId = recipient.id;
        recipientName = recipient.role === 'supplier' ? recipient.businessName || recipient.name : recipient.name;
        recipientRole = recipient.role;
      } else if (input.recipientId === 'client') {
        recipientId = projectRequest.clientUserId || `guest:${projectRequest.id}`;
        recipientName = projectRequest.name;
        recipientRole = 'client';
      } else {
        sendJson(response, 422, { error: 'Providers can message the project client directly or message the whole team.' });
        return;
      }
    }
    const message = {
      id: randomUUID(),
      senderId: actor.id,
      senderName: actor.name,
      senderRole: actor.role,
      text: messageText,
      recipientId,
      recipientName,
      recipientRole,
      readBy: [actor.id],
      createdAt: new Date().toISOString(),
    };
    const saved = await updateJsonFile(REQUESTS_FILE, (storedRequests) => {
      const stored = storedRequests.find((candidate) => candidate.id === requestId);
      if (!stored || ['archived', 'cancelled'].includes(stored.status)) return false;
      const stillAssigned = actor.role === 'client'
        ? (actor.id.startsWith('guest:')
          ? clientTokenMatches(request.headers['x-client-token'], stored.clientTokenHash)
          : stored.clientUserId === actor.id)
        : actor.role === 'professional'
          ? (stored.professionalIds || []).includes(actor.id)
            && stored.professionalResponses?.[actor.id] !== 'declined'
          : (stored.supplierIds || []).includes(actor.id)
            && stored.supplierResponses?.[actor.id] !== 'declined';
      if (!stillAssigned) return false;
      stored.messages ||= [];
      stored.messages.push(message);
      stored.updatedAt = message.createdAt;
      return true;
    });
    if (!saved) {
      sendJson(response, 404, { error: 'Project conversation not found.' });
      return;
    }
    sendJson(response, 201, { message: { ...message, mine: true } });
    return;
  }

  const clientFeedbackMediaMatch = pathname.match(/^\/api\/client\/requests\/([^/]+)\/feedback-media$/);
  if (clientFeedbackMediaMatch && request.method === 'POST') {
    const requestId = decodeURIComponent(clientFeedbackMediaMatch[1]);
    const token = request.headers['x-client-token'];
    const [requests, ratings] = await Promise.all([
      readFile(REQUESTS_FILE, 'utf8').then(JSON.parse),
      readFile(RATINGS_FILE, 'utf8').then(JSON.parse),
    ]);
    const projectRequest = requests.find((candidate) => candidate.id === requestId);
    if (!projectRequest || !(await canAccessClientRequest(request, projectRequest, token))) {
      sendJson(response, 404, { error: 'Project review link is invalid or has expired.' });
      return;
    }
    const authenticatedClient = await getAuthenticatedUser(request);
    if (projectRequest.status !== 'completed') {
      sendJson(response, 409, { error: 'You can upload feedback media after the project is marked complete.' });
      return;
    }
    const targetType = request.headers['x-media-target-type'];
    const targetId = request.headers['x-media-target-id'];
    const validTarget = targetType === 'project'
      ? targetId === requestId
      : targetType === 'professional'
        ? (projectRequest.professionalIds || []).includes(targetId)
        : targetType === 'supplier' && (projectRequest.supplierIds || []).includes(targetId);
    if (!validTarget) {
      sendJson(response, 422, { error: 'Choose this project, an assigned professional, or a selected supplier as the feedback target.' });
      return;
    }
    const duplicateRating = ratings.some((entry) => entry.requestId === requestId
      && (targetType === 'project'
        ? entry.targetType === 'project'
        : entry[targetType === 'professional' ? 'professionalId' : 'supplierId'] === targetId));
    if (duplicateRating) {
      sendJson(response, 409, { error: `Feedback for this ${targetType} has already been submitted.` });
      return;
    }

    const contentType = request.headers['content-type'];
    const mediaType = MEDIA_TYPES[contentType];
    const originalName = safeDocumentName(request.headers['x-media-name']);
    if (!mediaType || !originalName) {
      sendJson(response, 415, { error: 'Upload a JPEG, PNG, WebP, MP4, or WebM photo/video with a valid filename.' });
      return;
    }
    let contents;
    try {
      contents = await readBinaryBody(
        request,
        mediaType.kind === 'video' ? MAX_FEEDBACK_VIDEO_BYTES : MAX_FEEDBACK_IMAGE_BYTES,
        mediaType.kind === 'video' ? 'Video' : 'Photo',
      );
    } catch (error) {
      sendJson(response, error.statusCode || 400, { error: error.message });
      return;
    }
    if (detectedMediaType(contents) !== contentType) {
      sendJson(response, 415, { error: 'The uploaded file content does not match its declared photo or video type.' });
      return;
    }
    const feedbackMedia = {
      id: randomUUID(),
      requestId,
      targetType,
      targetId,
      clientTokenHash: projectRequest.clientTokenHash,
      originalName,
      storageName: `${randomUUID()}.${mediaType.extension}`,
      contentType,
      kind: mediaType.kind,
      size: contents.length,
      uploadedAt: new Date().toISOString(),
      ratingId: null,
    };
    const mediaPath = path.join(MEDIA_DIR, feedbackMedia.storageName);
    await writeFile(mediaPath, contents, { flag: 'wx', mode: 0o600 });
    try {
      const accepted = await updateJsonFile(FEEDBACK_MEDIA_FILE, (media) => {
        const targetMedia = media.filter((entry) => entry.requestId === requestId
          && entry.targetType === targetType && entry.targetId === targetId && !entry.ratingId);
        const mediaCount = targetMedia.reduce((count, entry) => count + 1, 0);
        const targetBytes = targetMedia.reduce((total, entry) => total + entry.size, 0);
        if (mediaCount >= MAX_FEEDBACK_MEDIA_COUNT) {
          const error = new Error(`Attach up to ${MAX_FEEDBACK_MEDIA_COUNT} photos or videos to each feedback entry.`);
          error.statusCode = 422;
          throw error;
        }
        if (targetBytes + contents.length > MAX_FEEDBACK_VIDEO_BYTES) {
          const error = new Error('Photos and videos together must be 50 MB or smaller for each feedback entry.');
          error.statusCode = 413;
          throw error;
        }
        media.push(feedbackMedia);
        return true;
      });
      if (!accepted) throw new Error('Feedback media could not be saved.');
    } catch (error) {
      await unlink(mediaPath);
      sendJson(response, error.statusCode || 500, { error: error.message });
      return;
    }
    sendJson(response, 201, {
      media: {
        id: feedbackMedia.id,
        originalName: feedbackMedia.originalName,
        kind: feedbackMedia.kind,
        size: feedbackMedia.size,
      },
    });
    return;
  }

  if (pathname === '/api/client/requests' && request.method === 'GET') {
    const user = await getAuthenticatedUser(request);
    if (!requireRole(user, 'client', response)) return;
    const requests = JSON.parse(await readFile(REQUESTS_FILE, 'utf8'));
    sendJson(response, 200, {
      requests: requests
        .filter((projectRequest) => projectRequest.clientUserId === user.id)
        .map((projectRequest) => ({
          id: projectRequest.id,
          name: projectRequest.name,
          phone: projectRequest.phone || '',
          details: projectRequest.details,
          budgetKsh: projectRequest.budgetKsh ?? null,
          budgetTzs: projectRequest.budgetTzs ?? null,
          projectType: projectRequest.projectType,
          region: projectRequest.region,
          district: projectRequest.district,
          ward: projectRequest.ward,
          status: projectRequest.status || 'received',
          createdAt: projectRequest.createdAt,
          supplierCount: (projectRequest.supplierIds || []).length,
          unreadMessages: unreadClientProjectMessages(projectRequest, [
            user.id,
            `guest:${projectRequest.id}`,
          ]),
        })),
    });
    return;
  }

  const clientManageRequestMatch = pathname.match(/^\/api\/client\/requests\/([^/]+)$/);
  if (clientManageRequestMatch && ['PATCH', 'DELETE'].includes(request.method)) {
    const client = await getAuthenticatedUser(request);
    if (!requireRole(client, 'client', response)) return;
    const requestId = clientManageRequestMatch[1];
    if (!/^[\da-f-]{36}$/i.test(requestId)) {
      sendJson(response, 422, { error: 'Project request ID is invalid.' });
      return;
    }
    let input = {};
    if (request.method === 'PATCH') {
      input = await readJsonInput(request, response);
      if (input === null) return;
      const details = typeof input.details === 'string' ? input.details.trim() : '';
      const phone = typeof input.phone === 'string' ? input.phone.trim() : '';
      const budgetKsh = Object.hasOwn(input, 'budgetKsh') ? wholeShillingAmount(input.budgetKsh) : null;
      const budgetTzs = Object.hasOwn(input, 'budgetTzs') ? wholeShillingAmount(input.budgetTzs) : null;
      const budgetIsValid = (!budgetKsh || !budgetKsh.error) && (!budgetTzs || !budgetTzs.error);
      if (!details || details.length > 2000 || phone.length > 30 || !budgetIsValid) {
        sendJson(response, 422, { error: 'Enter project details up to 2,000 characters, a phone number up to 30 characters, and a positive whole-number budget or leave it blank.' });
        return;
      }
    }
    try {
      const projectRequest = await updateJsonFile(REQUESTS_FILE, (requests) => {
        const entry = requests.find((candidate) => candidate.id === requestId
          && candidate.clientUserId === client.id);
        if (!entry) {
          const error = new Error('Project request not found.');
          error.statusCode = 404;
          throw error;
        }
        if (request.method === 'DELETE') {
          if (entry.status === 'cancelled') return { id: entry.id, status: entry.status };
          if (entry.status === 'completed' || entry.status === 'archived') {
            const error = new Error('Completed or archived projects cannot be cancelled.');
            error.statusCode = 409;
            throw error;
          }
          entry.status = 'cancelled';
          entry.cancelledAt = new Date().toISOString();
          entry.updatedAt = entry.cancelledAt;
        } else {
          if (!['received', 'reviewing'].includes(entry.status || 'received')) {
            const error = new Error('Requests can only be edited while they are awaiting review.');
            error.statusCode = 409;
            throw error;
          }
          entry.details = input.details.trim();
          entry.phone = input.phone.trim();
          if (Object.hasOwn(input, 'budgetKsh')) entry.budgetKsh = wholeShillingAmount(input.budgetKsh).value;
          if (Object.hasOwn(input, 'budgetTzs')) entry.budgetTzs = wholeShillingAmount(input.budgetTzs).value;
          entry.updatedAt = new Date().toISOString();
        }
        return { id: entry.id, status: entry.status, updatedAt: entry.updatedAt };
      });
      sendJson(response, 200, { request: projectRequest });
    } catch (error) {
      if ([404, 409].includes(error.statusCode)) {
        sendJson(response, error.statusCode, { error: error.message });
        return;
      }
      throw error;
    }
    return;
  }

  const clientRequestMatch = pathname.match(/^\/api\/client\/requests\/([^/]+)(?:\/ratings)?$/);
  if (clientRequestMatch
      && ((request.method === 'GET' && !pathname.endsWith('/ratings'))
        || (request.method === 'POST' && pathname.endsWith('/ratings')))) {
    const id = decodeURIComponent(clientRequestMatch[1]);
    const token = request.headers['x-client-token'];
    const requests = JSON.parse(await readFile(REQUESTS_FILE, 'utf8'));
    const projectRequest = requests.find((candidate) => candidate.id === id);
    if (!projectRequest || !(await canAccessClientRequest(request, projectRequest, token))) {
      sendJson(response, 404, { error: 'Project review link is invalid or has expired.' });
      return;
    }
    const authenticatedClient = await getAuthenticatedUser(request);

    if (request.method === 'GET') {
      const [users, ratings, feedbackMedia] = await Promise.all([
        readFile(USERS_FILE, 'utf8').then(JSON.parse),
        readFile(RATINGS_FILE, 'utf8').then(JSON.parse),
        readFile(FEEDBACK_MEDIA_FILE, 'utf8').then(JSON.parse),
      ]);
      const assignedIds = [...new Set(projectRequest.professionalIds || [])];
      const selectedSupplierIds = [...new Set(projectRequest.supplierIds || [])];
      const target = findLocation(projectRequest.region, projectRequest.district, projectRequest.ward);
      const availableProfessionals = target
        ? trades.map((trade) => ({
          profession: trade.id,
          professionals: rankProfessionals(trade.id, target, users, ratings, users.length),
        }))
        : [];
      const supplierRecommendations = target
        ? supplierCategories.map(({ id: category }) => ({
          category,
          suppliers: rankSuppliers(category, target, users, ratings, users.length),
        }))
        : [];
      const requestedSupplierCategories = projectRequest.supplierCategories || [];
      const supplierSelectionComplete = Boolean(projectRequest.supplierSelectionComplete)
        && (requestedSupplierCategories.length > 0 || selectedSupplierIds.length > 0
          || Boolean(projectRequest.supplierSelectionFinalizedAt));
      const assignedProfessionals = projectRequest.status === 'completed'
        ? assignedIds
          .map((professionalId) => users.find((candidate) => candidate.id === professionalId
            && candidate.role === 'professional'))
          .filter(Boolean)
          .map((professional) => ({
            ...publicProfessional(professional, ratings),
            hasRated: ratings.some((rating) => rating.requestId === id
              && rating.professionalId === professional.id),
          }))
        : [];
      sendJson(response, 200, {
        status: projectRequest.status || 'received',
        projectType: projectRequest.projectType || '',
        details: typeof projectRequest.details === 'string' ? projectRequest.details : '',
        createdAt: projectRequest.createdAt || null,
        recommendations: projectRecommendations(projectRequest, users, ratings),
        availableProfessionals,
        selectedProfessionalIds: assignedIds,
        professionalSelectionLocked: assignedIds.some((professionalId) => (
          projectRequest.professionalResponses?.[professionalId] === 'accepted'
        )),
        professionalByTrade: projectRequest.professionalByTrade || {},
        professionalResponses: projectRequest.professionalResponses || {},
        supplierCategories: projectRequest.supplierCategories || [],
        supplierRecommendations,
        supplierSelectionComplete,
        selectedSupplierIds,
        supplierSelectionLocked: selectedSupplierIds.some((supplierId) => (
          projectRequest.supplierResponses?.[supplierId] === 'accepted'
        )),
        supplierResponses: projectRequest.supplierResponses || {},
        selectedSuppliers: selectedSupplierIds
          .map((supplierId) => users.find((candidate) => candidate.id === supplierId
            && candidate.role === 'supplier'))
          .filter(Boolean)
          .map((supplier) => publicSupplier(supplier, ratings)),
        location: {
          region: projectRequest.region,
          district: projectRequest.district,
          ward: projectRequest.ward,
        },
        professionals: assignedProfessionals,
        suppliers: projectRequest.status === 'completed'
          ? (projectRequest.supplierIds || [])
            .map((supplierId) => users.find((candidate) => candidate.id === supplierId
              && candidate.role === 'supplier'))
            .filter(Boolean)
            .map((supplier) => ({
              ...publicSupplier(supplier, ratings),
              hasRated: ratings.some((rating) => rating.requestId === id
                && rating.supplierId === supplier.id),
            }))
          : [],
        projectHasRated: ratings.some((rating) => rating.requestId === id
          && rating.targetType === 'project'),
        unreadMessages: unreadClientProjectMessages(projectRequest, [
          `guest:${projectRequest.id}`,
          authenticatedClient?.role === 'client' && authenticatedClient.id === projectRequest.clientUserId
            ? authenticatedClient.id
            : null,
        ]),
        ...visibleProjectDeals(projectRequest, users),
        feedbackMedia: feedbackMedia
          .filter((entry) => entry.requestId === id && !entry.ratingId
            && (clientTokenMatches(token, entry.clientTokenHash)
              || (authenticatedClient?.role === 'client'
                && authenticatedClient.id === projectRequest.clientUserId)))
          .map((entry) => ({
            id: entry.id,
            targetType: entry.targetType,
            targetId: entry.targetId,
            originalName: entry.originalName,
            kind: entry.kind,
            size: entry.size,
          })),
      });
      return;
    }

    const input = await readJsonInput(request, response);
    if (input === null) return;
    if (projectRequest.status !== 'completed') {
      sendJson(response, 409, { error: 'You can leave feedback after the project is marked complete.' });
      return;
    }

    const score = input.rating;
    const comment = typeof input.comment === 'string' ? input.comment.trim() : '';
    const targetType = input.targetType
      || (input.professionalId ? 'professional' : input.supplierId ? 'supplier' : 'project');
    const targetId = targetType === 'professional' ? input.professionalId
      : targetType === 'supplier' ? input.supplierId : id;
    const validTarget = targetType === 'project'
      ? true
      : targetType === 'professional'
        ? (projectRequest.professionalIds || []).includes(targetId)
        : targetType === 'supplier' && (projectRequest.supplierIds || []).includes(targetId);
    const mediaIds = input.mediaIds === undefined ? [] : input.mediaIds;
    if (!Number.isInteger(score) || score < 1 || score > 5
        || typeof input.comment !== 'string' || !comment || comment.length > 1000
        || !validTarget || !Array.isArray(mediaIds) || mediaIds.length > MAX_FEEDBACK_MEDIA_COUNT
        || new Set(mediaIds).size !== mediaIds.length
        || mediaIds.some((mediaId) => typeof mediaId !== 'string')) {
      sendJson(response, 422, { error: 'Choose a project, assigned professional, or selected supplier and provide a comment with a rating from 1 to 5.' });
      return;
    }

    const ratingId = randomUUID();
    try {
      if (mediaIds.length) {
        const mediaAttached = await updateJsonFile(FEEDBACK_MEDIA_FILE, (storedMedia) => {
          const selectedMedia = mediaIds.map((mediaId) => storedMedia.find((entry) => (
            entry.id === mediaId && entry.requestId === id
              && entry.targetType === targetType && entry.targetId === targetId
              && !entry.ratingId && (clientTokenMatches(token, entry.clientTokenHash)
                || (authenticatedClient?.role === 'client'
                  && authenticatedClient.id === projectRequest.clientUserId))
          )));
          if (selectedMedia.some((entry) => !entry)
              || selectedMedia.reduce((total, entry) => total + entry.size, 0) > MAX_FEEDBACK_VIDEO_BYTES) {
            const error = new Error('One or more uploaded photos or videos are invalid or no longer available.');
            error.statusCode = 422;
            throw error;
          }
          selectedMedia.forEach((entry) => {
            entry.ratingId = ratingId;
          });
          return true;
        });
        if (!mediaAttached) {
          sendJson(response, 422, { error: 'The selected feedback media could not be attached.' });
          return;
        }
      }
      const rating = await updateJsonFile(RATINGS_FILE, (storedRatings) => {
        if (storedRatings.some((entry) => entry.requestId === id
            && (targetType === 'project'
              ? entry.targetType === 'project'
              : entry[targetType === 'professional' ? 'professionalId' : 'supplierId'] === targetId))) {
          const error = new Error(`You have already left feedback for this ${targetType} on this project.`);
          error.statusCode = 409;
          throw error;
        }
        const entry = {
          id: ratingId,
          requestId: id,
          targetType,
          ...(targetType === 'professional' ? { professionalId: targetId } : {}),
          ...(targetType === 'supplier' ? { supplierId: targetId } : {}),
          mediaIds,
          rating: score,
          comment,
          raterRole: 'client',
          published: true,
          createdAt: new Date().toISOString(),
        };
        storedRatings.push(entry);
        return entry;
      });
      sendJson(response, 201, { rating: { rating: rating.rating } });
    } catch (error) {
      if (mediaIds.length) {
        await updateJsonFile(FEEDBACK_MEDIA_FILE, (storedMedia) => {
          storedMedia.forEach((entry) => {
            if (entry.ratingId === ratingId) entry.ratingId = null;
          });
        });
      }
      if (error.statusCode === 409) {
        sendJson(response, 409, { error: error.message });
        return;
      }
      if (error.statusCode === 422) {
        sendJson(response, 422, { error: error.message });
        return;
      }
      throw error;
    }
    return;
  }

  const publicFeedbackMediaMatch = pathname.match(/^\/api\/public\/feedback-media\/([^/]+)$/);
  if (publicFeedbackMediaMatch && request.method === 'GET') {
    const mediaId = decodeURIComponent(publicFeedbackMediaMatch[1]);
    const [media, ratings, requests] = await Promise.all([
      readFile(FEEDBACK_MEDIA_FILE, 'utf8').then(JSON.parse),
      readFile(RATINGS_FILE, 'utf8').then(JSON.parse),
      readFile(REQUESTS_FILE, 'utf8').then(JSON.parse),
    ]);
    const entry = media.find((candidate) => candidate.id === mediaId
      && candidate.storageName && /^[\da-f-]{36}\.(jpg|png|webp|mp4|webm)$/.test(candidate.storageName));
    const rating = entry && ratings.find((candidate) => candidate.id === entry.ratingId
      && ratingIsPublic(candidate) && (candidate.mediaIds || []).includes(mediaId));
    const projectRequest = rating && requests.find((candidate) => candidate.id === rating.requestId
      && candidate.status === 'completed');
    if (!entry || !rating || !projectRequest) {
      sendJson(response, 404, { error: 'Feedback media not found.' });
      return;
    }
    const contents = await readFile(path.join(MEDIA_DIR, entry.storageName));
    response.writeHead(200, {
      'Content-Type': entry.contentType,
      'Content-Length': contents.length,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Content-Security-Policy': "default-src 'none'; sandbox",
    });
    response.end(contents);
    return;
  }

  if (pathname === '/api/public/feedback' && request.method === 'GET') {
    const [ratings, users, requests, media] = await Promise.all([
      readFile(RATINGS_FILE, 'utf8').then(JSON.parse),
      readFile(USERS_FILE, 'utf8').then(JSON.parse),
      readFile(REQUESTS_FILE, 'utf8').then(JSON.parse),
      readFile(FEEDBACK_MEDIA_FILE, 'utf8').then(JSON.parse),
    ]);
    const feedback = ratings
      .filter((rating) => ratingIsPublic(rating)
        && requests.some((candidate) => candidate.id === rating.requestId
          && candidate.status === 'completed'))
      .map((rating) => {
        const projectRequest = requests.find((candidate) => candidate.id === rating.requestId);
        const professional = rating.professionalId
          ? users.find((candidate) => candidate.id === rating.professionalId && candidate.role === 'professional')
          : null;
        const supplier = rating.supplierId
          ? users.find((candidate) => candidate.id === rating.supplierId && candidate.role === 'supplier')
          : null;
        const targetType = rating.targetType || (professional ? 'professional' : supplier ? 'supplier' : 'project');
        const tradeName = professional
          ? trades.find((trade) => trade.id === professional.profession)?.name || ''
          : '';
        const categoryName = supplier
          ? supplierCategories.find((category) => category.id === supplier.businessType)?.name || ''
          : '';
        const place = [projectRequest?.ward, projectRequest?.district, projectRequest?.region].filter(Boolean).join(', ');
        return {
          id: rating.id,
          targetType,
          targetName: professional?.name || supplier?.businessName || projectTypeLabel(projectRequest?.projectType),
          targetDetail: tradeName || categoryName,
          rating: rating.rating,
          comment: typeof rating.comment === 'string' ? rating.comment.trim() : '',
          media: (rating.mediaIds || [])
            .map((mediaId) => media.find((entry) => entry.id === mediaId && entry.ratingId === rating.id))
            .filter(Boolean)
            .map((entry) => ({
              id: entry.id,
              kind: entry.kind,
              contentType: entry.contentType,
              url: publicPath(`/api/public/feedback-media/${encodeURIComponent(entry.id)}`),
            })),
          projectType: projectTypeLabel(projectRequest?.projectType),
          place,
          region: projectRequest?.region || '',
          createdAt: rating.createdAt,
        };
      })
      .sort((left, right) => Date.parse(right.createdAt || 0) - Date.parse(left.createdAt || 0))
      .slice(0, 12);
    sendJson(response, 200, { feedback });
    return;
  }

  if (pathname === '/api/admin/professionals' && request.method === 'GET') {
    const user = await getAuthenticatedUser(request);
    if (!requireRole(user, 'admin', response)) return;
    const [users, ratings] = await Promise.all([
      readFile(USERS_FILE, 'utf8').then(JSON.parse),
      readFile(RATINGS_FILE, 'utf8').then(JSON.parse),
    ]);
    sendJson(response, 200, {
      professionals: users
        .filter((candidate) => candidate.role === 'professional')
        .map((candidate) => ({
          ...publicProfessional(candidate, ratings),
          email: candidate.email,
          active: candidate.active,
          verified: Boolean(candidate.verified),
          profile: candidate.profile || '',
          phone: candidate.phone || '',
          createdAt: candidate.createdAt,
        })),
    });
    return;
  }

  const professionalMatch = pathname.match(/^\/api\/admin\/professionals\/([^/]+)$/);
  if (professionalMatch && request.method === 'PATCH') {
    const user = await getAuthenticatedUser(request);
    if (!requireRole(user, 'admin', response)) return;
    const input = await readJsonInput(request, response);
    if (input === null) return;
    if (typeof input.name !== 'string' || !input.name.trim() || input.name.trim().length > 100
        || (input.phone !== undefined && (typeof input.phone !== 'string' || input.phone.trim().length > 30))
        || (input.profile !== undefined && (typeof input.profile !== 'string' || input.profile.trim().length > 1000))
        || (input.yearsExperience !== undefined
          && (!Number.isInteger(input.yearsExperience) || input.yearsExperience < 0 || input.yearsExperience > 60))
        || !trades.some((trade) => trade.id === input.profession)
        || typeof input.active !== 'boolean'
        || typeof input.verified !== 'boolean'
        || !findLocation(input.region, input.district, input.ward)) {
      sendJson(response, 422, { error: 'Provide valid profile details, 0 to 60 years of experience, active/verified status, and county, sub-county, and ward.' });
      return;
    }

    const id = decodeURIComponent(professionalMatch[1]);
    if (input.verified) {
      const users = JSON.parse(await readFile(USERS_FILE, 'utf8'));
      const professional = users.find((candidate) => candidate.id === id
        && candidate.role === 'professional');
      if (!professional) {
        sendJson(response, 404, { error: 'Professional not found.' });
        return;
      }
      if (!(professional.documents || []).some((document) => document.status === 'approved')) {
        sendJson(response, 422, { error: 'Approve a professional verification document before verifying this profile.' });
        return;
      }
      if (structuralTradeNeedsNca(input.profession) && !professional.ncaNumber) {
        sendJson(response, 422, { error: 'This professional needs an NCA number on the profile before they can be verified for structural work.' });
        return;
      }
    }
    const updated = await updateJsonFile(USERS_FILE, (users) => {
      const professional = users.find((candidate) => candidate.id === id && candidate.role === 'professional');
      if (!professional) return false;
      professional.name = input.name.trim();
      professional.phone = typeof input.phone === 'string' ? input.phone.trim() : professional.phone || '';
      professional.profile = typeof input.profile === 'string' ? input.profile.trim() : professional.profile || '';
      professional.profession = input.profession;
      if (input.yearsExperience !== undefined) professional.yearsExperience = input.yearsExperience;
      professional.active = input.active;
      professional.verified = input.verified;
      Object.assign(professional, findLocation(input.region, input.district, input.ward));
      return true;
    });
    if (!updated) {
      sendJson(response, 404, { error: 'Professional not found.' });
      return;
    }
    sendJson(response, 200, { success: true });
    return;
  }

  if (pathname === '/api/admin/suppliers' && request.method === 'GET') {
    const user = await getAuthenticatedUser(request);
    if (!requireRole(user, 'admin', response)) return;
    const users = JSON.parse(await readFile(USERS_FILE, 'utf8'));
    sendJson(response, 200, {
      suppliers: users.filter((candidate) => candidate.role === 'supplier').map((supplier) => ({
        ...publicUser(supplier),
        active: supplier.active,
        documents: (supplier.documents || []).map(publicDocument),
        createdAt: supplier.createdAt,
      })),
    });
    return;
  }

  const supplierMatch = pathname.match(/^\/api\/admin\/suppliers\/([^/]+)$/);
  if (supplierMatch && request.method === 'PATCH') {
    const user = await getAuthenticatedUser(request);
    if (!requireRole(user, 'admin', response)) return;
    const input = await readJsonInput(request, response);
    if (input === null) return;
    const contactName = typeof input.contactName === 'string' ? input.contactName.trim() : '';
    const businessName = typeof input.businessName === 'string' ? input.businessName.trim() : '';
    const phone = typeof input.phone === 'string' ? input.phone.trim() : '';
    const businessType = typeof input.businessType === 'string' ? input.businessType.trim() : '';
    const description = typeof input.description === 'string' ? input.description.trim() : '';
    const location = findLocation(input.region, input.district, input.ward);
    if (!contactName || contactName.length > 100 || !businessName || businessName.length > 120
        || !phone || phone.length > 30 || !businessType || businessType.length > 100
        || !description || description.length > 1000 || !location
        || typeof input.active !== 'boolean' || typeof input.verified !== 'boolean') {
      sendJson(response, 422, { error: 'Provide valid supplier details, account access, verification status, and work location.' });
      return;
    }
    const id = decodeURIComponent(supplierMatch[1]);
    if (input.verified) {
      const users = JSON.parse(await readFile(USERS_FILE, 'utf8'));
      const supplier = users.find((candidate) => candidate.id === id && candidate.role === 'supplier');
      if (!supplier) {
        sendJson(response, 404, { error: 'Supplier not found.' });
        return;
      }
      if (!(supplier.documents || []).some((document) => document.category === 'supplier-trading-license'
          && document.status === 'approved')) {
        sendJson(response, 422, { error: 'Approve the supplier trading license before verifying this supplier.' });
        return;
      }
    }
    const updated = await updateJsonFile(USERS_FILE, (users) => {
      const supplier = users.find((candidate) => candidate.id === id && candidate.role === 'supplier');
      if (!supplier) return false;
      const identityChanged = supplier.businessName !== businessName
        || supplier.businessType !== businessType
        || supplier.region !== location.region
        || supplier.district !== location.district
        || supplier.ward !== location.ward;
      Object.assign(supplier, {
        name: contactName,
        contactName,
        businessName,
        phone,
        businessType,
        description,
        active: input.active,
        ...location,
      });
      supplier.verified = identityChanged ? false : input.verified;
      if (identityChanged) {
        (supplier.documents || []).forEach((document) => {
          document.status = 'pending';
          delete document.reviewedAt;
        });
      }
      return true;
    });
    if (!updated) {
      sendJson(response, 404, { error: 'Supplier not found.' });
      return;
    }
    sendJson(response, 200, { success: true });
    return;
  }

  if (pathname === '/api/admin/documents' && request.method === 'GET') {
    const user = await getAuthenticatedUser(request);
    if (!requireRole(user, 'admin', response)) return;
    const users = JSON.parse(await readFile(USERS_FILE, 'utf8'));
    sendJson(response, 200, {
      documents: users.flatMap((account) => (account.documents || []).map((document) => ({
        ...publicDocument(document),
        ownerId: account.id,
        ownerName: account.role === 'supplier' ? account.businessName : account.name,
        ownerEmail: account.email,
        ownerRole: account.role,
        downloadUrl: publicPath(`/api/admin/documents/${encodeURIComponent(document.id)}/file`),
      }))),
    });
    return;
  }

  const documentFileMatch = pathname.match(/^\/api\/admin\/documents\/([^/]+)\/file$/);
  if (documentFileMatch && request.method === 'GET') {
    const user = await getAuthenticatedUser(request);
    if (!requireRole(user, 'admin', response)) return;
    const id = decodeURIComponent(documentFileMatch[1]);
    const users = JSON.parse(await readFile(USERS_FILE, 'utf8'));
    const document = users.flatMap((account) => account.documents || [])
      .find((candidate) => candidate.id === id);
    if (!document || !/^[\da-f-]{36}\.(pdf|jpg|png)$/.test(document.storageName)) {
      sendJson(response, 404, { error: 'Verification document not found.' });
      return;
    }
    const contents = await readFile(path.join(DOCUMENTS_DIR, document.storageName));
    const fallbackName = document.originalName.replace(/["\\\r\n]/g, '_');
    response.writeHead(200, {
      'Content-Type': document.contentType,
      'Content-Length': contents.length,
      'Content-Disposition': `attachment; filename="${fallbackName}"; filename*=UTF-8''${encodeURIComponent(document.originalName)}`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
    });
    response.end(contents);
    return;
  }

  const documentMatch = pathname.match(/^\/api\/admin\/documents\/([^/]+)$/);
  if (documentMatch && request.method === 'PATCH') {
    const user = await getAuthenticatedUser(request);
    if (!requireRole(user, 'admin', response)) return;
    const input = await readJsonInput(request, response);
    if (input === null) return;
    if (!['pending', 'approved', 'rejected'].includes(input.status)) {
      sendJson(response, 422, { error: 'Choose pending, approved, or rejected.' });
      return;
    }
    const id = decodeURIComponent(documentMatch[1]);
    const updated = await updateJsonFile(USERS_FILE, (users) => {
      for (const account of users) {
        const document = (account.documents || []).find((candidate) => candidate.id === id);
        if (!document) continue;
        document.status = input.status;
        document.reviewedAt = new Date().toISOString();
        if (input.status !== 'approved') account.verified = false;
        return true;
      }
      return false;
    });
    if (!updated) {
      sendJson(response, 404, { error: 'Verification document not found.' });
      return;
    }
    sendJson(response, 200, { success: true });
    return;
  }

  if (pathname === '/api/admin/users' && request.method === 'GET') {
    const user = await getAuthenticatedUser(request);
    if (!requireRole(user, 'admin', response)) return;
    const users = JSON.parse(await readFile(USERS_FILE, 'utf8'));
    sendJson(response, 200, {
      users: users.map((account) => ({
        id: account.id,
        name: account.name,
        email: account.email,
        role: account.role,
        active: account.active,
        verified: ['professional', 'supplier'].includes(account.role) ? Boolean(account.verified) : true,
        profession: account.profession || null,
      })),
    });
    return;
  }

  const accountMatch = pathname.match(/^\/api\/admin\/users\/([^/]+)$/);
  if (accountMatch && request.method === 'PATCH') {
    const user = await getAuthenticatedUser(request);
    if (!requireRole(user, 'admin', response)) return;
    const input = await readJsonInput(request, response);
    if (input === null) return;
    if (typeof input.active !== 'boolean') {
      sendJson(response, 422, { error: 'Provide an active status.' });
      return;
    }
    const accountId = decodeURIComponent(accountMatch[1]);
    const updated = await updateJsonFile(USERS_FILE, (users) => {
      const account = users.find((candidate) => candidate.id === accountId && candidate.role !== 'admin');
      if (!account) return false;
      account.active = input.active;
      return true;
    });
    if (!updated) {
      sendJson(response, 404, { error: 'Non-administrator account not found.' });
      return;
    }
    sendJson(response, 200, { success: true });
    return;
  }

  if (accountMatch && request.method === 'DELETE') {
    const user = await getAuthenticatedUser(request);
    if (!requireRole(user, 'admin', response)) return;
    const accountId = decodeURIComponent(accountMatch[1]);
    let removedAccount;
    const removed = await updateJsonFile(USERS_FILE, (users) => {
      const index = users.findIndex((candidate) => candidate.id === accountId
        && ['client', 'professional', 'supplier'].includes(candidate.role));
      if (index < 0) return false;
      [removedAccount] = users.splice(index, 1);
      return true;
    });
    if (!removed) {
      sendJson(response, 404, { error: 'Client, professional, or supplier account not found.' });
      return;
    }

    const activeToken = sessionTokensByUserId.get(accountId);
    if (activeToken) deleteSession(activeToken);

    if (removedAccount.role === 'client') {
      const email = String(removedAccount.email || '').trim().toLowerCase();
      const belongsToClient = (projectRequest) => projectRequest.clientUserId === accountId
        || (email && typeof projectRequest.email === 'string'
          && projectRequest.email.trim().toLowerCase() === email);
      const currentRequests = readCollection('requests');
      let legacyRequests = [];
      try {
        const parsedLegacyRequests = JSON.parse(await readFileFromDisk(REQUESTS_FILE, 'utf8'));
        if (Array.isArray(parsedLegacyRequests)) legacyRequests = parsedLegacyRequests;
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
      }
      const deletedRequestIds = new Set([
        ...currentRequests.filter(belongsToClient),
        ...legacyRequests.filter(belongsToClient),
      ].map((entry) => entry.id).filter(Boolean));
      const currentRatings = readCollection('ratings');
      let legacyRatings = [];
      let legacyFeedbackMedia = [];
      for (const [filePath, target] of [
        [RATINGS_FILE, legacyRatings],
        [FEEDBACK_MEDIA_FILE, legacyFeedbackMedia],
      ]) {
        try {
          const parsed = JSON.parse(await readFileFromDisk(filePath, 'utf8'));
          if (Array.isArray(parsed)) target.push(...parsed);
        } catch (error) {
          if (error.code !== 'ENOENT') throw error;
        }
      }
      const deletedRatings = [
        ...currentRatings.filter((rating) => deletedRequestIds.has(rating.requestId)),
        ...legacyRatings.filter((rating) => deletedRequestIds.has(rating.requestId)),
      ];
      const deletedRatingIds = new Set(deletedRatings.map((rating) => rating.id));
      const deletedFeedback = [
        ...readCollection('feedback_media'),
        ...legacyFeedbackMedia,
      ].filter((entry) => (
        deletedRequestIds.has(entry.requestId) || deletedRatingIds.has(entry.ratingId)
      ));

      await updateJsonFile(REQUESTS_FILE, (requests) => {
        for (let index = requests.length - 1; index >= 0; index -= 1) {
          if (belongsToClient(requests[index])) requests.splice(index, 1);
        }
        return true;
      });
      await updateJsonFile(RATINGS_FILE, (ratings) => {
        for (let index = ratings.length - 1; index >= 0; index -= 1) {
          if (deletedRequestIds.has(ratings[index].requestId)) ratings.splice(index, 1);
        }
        return true;
      });
      await updateJsonFile(FEEDBACK_MEDIA_FILE, (media) => {
        for (let index = media.length - 1; index >= 0; index -= 1) {
          if (deletedRequestIds.has(media[index].requestId)
              || deletedRatingIds.has(media[index].ratingId)) media.splice(index, 1);
        }
        return true;
      });

      const removeStoredFiles = async (entries, directory) => {
        for (const entry of entries) {
          const storageName = entry.storageName;
          if (!storageName || !/^[\da-f-]{36}\.(jpg|png|webp|mp4|webm)$/.test(storageName)) continue;
          try {
            await unlink(path.join(directory, storageName));
          } catch (error) {
            if (error.code !== 'ENOENT') throw error;
          }
        }
      };
      await removeStoredFiles(deletedFeedback, MEDIA_DIR);

      // Remove any pre-migration JSON copies so they cannot retain or reintroduce this data.
      const legacyCollections = [
        [USERS_FILE, 'users'],
        [REQUESTS_FILE, 'requests'],
        [RATINGS_FILE, 'ratings'],
        [FEEDBACK_MEDIA_FILE, 'feedback_media'],
      ];
      for (const [filePath, collection] of legacyCollections) {
        let records;
        try {
          records = JSON.parse(await readFileFromDisk(filePath, 'utf8'));
        } catch (error) {
          if (error.code === 'ENOENT') continue;
          throw error;
        }
        if (!Array.isArray(records)) continue;
        let filtered = records;
        if (collection === 'users') filtered = records.filter((entry) => entry.id !== accountId);
        if (collection === 'requests') filtered = records.filter((entry) => !belongsToClient(entry));
        if (collection === 'ratings') filtered = records.filter((entry) => !deletedRequestIds.has(entry.requestId));
        if (collection === 'feedback_media') filtered = records.filter((entry) => (
          !deletedRequestIds.has(entry.requestId) && !deletedRatingIds.has(entry.ratingId)
        ));
        await writeFile(filePath, `${JSON.stringify(filtered, null, 2)}\n`, { mode: 0o600 });
      }

      // Backups are data too: scrub the account and linked project history from each restorable snapshot.
      const backupNames = (await readdir(BACKUPS_DIR))
        .filter((name) => /^buildlink-\d{4}-\d{2}-\d{2}T.*\.sqlite$/.test(name));
      for (const backupName of backupNames) {
        const backupPath = path.join(BACKUPS_DIR, backupName);
        const backupAssets = path.join(BACKUPS_DIR, backupName.slice(0, -'.sqlite'.length) + '.assets');
        const backupDb = new DatabaseSync(backupPath);
        try {
          const rows = (collection) => backupDb.prepare(
            'SELECT record_id, payload FROM records WHERE collection = ?',
          ).all(collection).map((row) => ({ ...row, value: JSON.parse(row.payload) }));
          const backupRequests = rows('requests').filter((row) => belongsToClient(row.value));
          const backupRequestIds = new Set(backupRequests.map((row) => row.value.id));
          const backupRatings = rows('ratings').filter((row) => backupRequestIds.has(row.value.requestId));
          const backupRatingIds = new Set(backupRatings.map((row) => row.value.id));
          const backupMedia = rows('feedback_media').filter((row) => (
            backupRequestIds.has(row.value.requestId) || backupRatingIds.has(row.value.ratingId)
          ));
          const removeRows = backupDb.prepare('DELETE FROM records WHERE collection = ? AND record_id = ?');
          backupDb.exec('BEGIN IMMEDIATE');
          try {
            for (const row of rows('users').filter((entry) => entry.value.id === accountId)) {
              removeRows.run('users', row.record_id);
            }
            for (const row of [...backupRequests, ...backupRatings, ...backupMedia]) {
              const collection = backupRequests.includes(row) ? 'requests'
                : backupRatings.includes(row) ? 'ratings' : 'feedback_media';
              removeRows.run(collection, row.record_id);
            }
            backupDb.exec('COMMIT');
          } catch (error) {
            backupDb.exec('ROLLBACK');
            throw error;
          }
          backupDb.exec('PRAGMA secure_delete = ON; VACUUM;');
          await removeStoredFiles(backupMedia.map((row) => row.value), path.join(backupAssets, 'media'));
        } finally {
          backupDb.close();
        }
      }
    } else {
      const providerField = removedAccount.role === 'professional' ? 'professionalIds' : 'supplierIds';
      const responseField = removedAccount.role === 'professional'
        ? 'professionalResponses' : 'supplierResponses';
      await updateJsonFile(REQUESTS_FILE, (requests) => {
        for (const projectRequest of requests) {
          projectRequest[providerField] = (projectRequest[providerField] || [])
            .filter((providerId) => providerId !== accountId);
          if (projectRequest[responseField]) delete projectRequest[responseField][accountId];
          if (Array.isArray(projectRequest.messages)) {
            projectRequest.messages = projectRequest.messages
              .filter((message) => message.senderId !== accountId && message.recipientId !== accountId);
          }
        }
        return true;
      });

      const removedRatings = await updateJsonFile(RATINGS_FILE, (ratings) => {
        const matching = ratings.filter((rating) => removedAccount.role === 'professional'
          ? rating.professionalId === accountId : rating.supplierId === accountId);
        for (let index = ratings.length - 1; index >= 0; index -= 1) {
          if (matching.includes(ratings[index])) ratings.splice(index, 1);
        }
        return matching;
      });
      if (removedRatings.length) {
        const ratingIds = new Set(removedRatings.map((rating) => rating.id));
        const removedMedia = await updateJsonFile(FEEDBACK_MEDIA_FILE, (media) => {
          const matching = media.filter((entry) => ratingIds.has(entry.ratingId));
          for (let index = media.length - 1; index >= 0; index -= 1) {
            if (ratingIds.has(media[index].ratingId)) media.splice(index, 1);
          }
          return matching;
        });
        for (const entry of removedMedia) {
          if (!entry.storageName || !/^[\da-f-]{36}\.(jpg|png|webp|mp4|webm)$/.test(entry.storageName)) continue;
          try {
            await unlink(path.join(MEDIA_DIR, entry.storageName));
          } catch (error) {
            if (error.code !== 'ENOENT') console.error('Failed to remove deleted account feedback media:', error);
          }
        }
      }
    }

    const photoName = removedAccount.photo?.storageName;
    if (photoName && /^[\da-f-]{36}\.(jpg|png|webp)$/.test(photoName)) {
      try {
        await unlink(path.join(MEDIA_DIR, photoName));
      } catch (error) {
        if (error.code !== 'ENOENT') console.error('Failed to remove deleted account photo:', error);
      }
    }
    for (const document of removedAccount.documents || []) {
      if (!document.storageName || !/^[\da-f-]{36}\.(pdf|jpg|png)$/.test(document.storageName)) continue;
      try {
        await unlink(path.join(DOCUMENTS_DIR, document.storageName));
      } catch (error) {
        if (error.code !== 'ENOENT') console.error('Failed to remove deleted account document:', error);
      }
    }
    database.exec('PRAGMA wal_checkpoint(TRUNCATE); VACUUM;');
    sendJson(response, 200, { success: true });
    return;
  }

  if (pathname === '/api/admin/visits' && request.method === 'GET') {
    const user = await getAuthenticatedUser(request);
    if (!requireRole(user, 'admin', response)) return;
    sendJson(response, 200, { ...visitorsToday(), signIns: await signInsToday() });
    return;
  }

  if (pathname === '/api/admin/ratings' && request.method === 'GET') {
    const user = await getAuthenticatedUser(request);
    if (!requireRole(user, 'admin', response)) return;
    const [ratings, users, requests, media] = await Promise.all([
      readFile(RATINGS_FILE, 'utf8').then(JSON.parse),
      readFile(USERS_FILE, 'utf8').then(JSON.parse),
      readFile(REQUESTS_FILE, 'utf8').then(JSON.parse),
      readFile(FEEDBACK_MEDIA_FILE, 'utf8').then(JSON.parse),
    ]);
    sendJson(response, 200, {
      ratings: ratings.map((rating) => {
        const projectRequest = requests.find((candidate) => candidate.id === rating.requestId);
        const place = [projectRequest?.ward, projectRequest?.district, projectRequest?.region].filter(Boolean).join(', ');
        return {
          id: rating.id,
          rating: rating.rating,
          comment: rating.comment || '',
          raterRole: rating.raterRole || 'client',
          targetType: rating.targetType || (rating.professionalId ? 'professional'
            : rating.supplierId ? 'supplier' : 'project'),
          professionalName: users.find((candidate) => candidate.id === rating.professionalId)?.name
            || (rating.professionalId ? 'Removed professional' : null),
          supplierName: users.find((candidate) => candidate.id === rating.supplierId)?.businessName || null,
          clientName: projectRequest?.name || 'Removed project',
          projectLabel: projectTypeLabel(projectRequest?.projectType),
          place,
          published: ratingIsPublic(rating),
          createdAt: rating.createdAt,
          media: (rating.mediaIds || [])
            .map((mediaId) => media.find((entry) => entry.id === mediaId && entry.ratingId === rating.id))
            .filter(Boolean)
            .map((entry) => ({
              id: entry.id,
              originalName: entry.originalName,
              kind: entry.kind,
              contentType: entry.contentType,
              size: entry.size,
              url: publicPath(`/api/admin/feedback-media/${encodeURIComponent(entry.id)}`),
            })),
        };
      }).sort((left, right) => Date.parse(right.createdAt || 0) - Date.parse(left.createdAt || 0)),
    });
    return;
  }

  const adminFeedbackMediaMatch = pathname.match(/^\/api\/admin\/feedback-media\/([^/]+)$/);
  if (adminFeedbackMediaMatch && request.method === 'GET') {
    const user = await getAuthenticatedUser(request);
    if (!requireRole(user, 'admin', response)) return;
    const mediaId = decodeURIComponent(adminFeedbackMediaMatch[1]);
    const media = JSON.parse(await readFile(FEEDBACK_MEDIA_FILE, 'utf8'));
    const entry = media.find((candidate) => candidate.id === mediaId
      && candidate.ratingId && candidate.storageName
      && /^[\da-f-]{36}\.(jpg|png|webp|mp4|webm)$/.test(candidate.storageName));
    if (!entry) {
      sendJson(response, 404, { error: 'Feedback media not found.' });
      return;
    }
    const contents = await readFile(path.join(MEDIA_DIR, entry.storageName));
    response.writeHead(200, {
      'Content-Type': entry.contentType,
      'Content-Length': contents.length,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Content-Security-Policy': "default-src 'none'; sandbox",
    });
    response.end(contents);
    return;
  }

  const ratingMatch = pathname.match(/^\/api\/admin\/ratings\/([^/]+)$/);
  if (ratingMatch && request.method === 'PATCH') {
    const user = await getAuthenticatedUser(request);
    if (!requireRole(user, 'admin', response)) return;
    const input = await readJsonInput(request, response);
    if (input === null) return;
    if (typeof input.published !== 'boolean') {
      sendJson(response, 422, { error: 'Choose whether to publish this client feedback.' });
      return;
    }
    const ratingId = decodeURIComponent(ratingMatch[1]);
    const existingRatings = JSON.parse(await readFile(RATINGS_FILE, 'utf8'));
    const existingRating = existingRatings.find((entry) => entry.id === ratingId);
    if (!existingRating || existingRating.raterRole === 'admin') {
      sendJson(response, 404, { error: 'Client feedback not found.' });
      return;
    }
    if (input.published) {
      const requests = JSON.parse(await readFile(REQUESTS_FILE, 'utf8'));
      if (!requests.some((projectRequest) => projectRequest.id === existingRating.requestId
          && projectRequest.status === 'completed')) {
        sendJson(response, 409, { error: 'Feedback can only be published for a completed project.' });
        return;
      }
    }
    const updated = await updateJsonFile(RATINGS_FILE, (ratings) => {
      const rating = ratings.find((entry) => entry.id === ratingId);
      if (!rating || rating.raterRole === 'admin') return false;
      rating.published = input.published;
      rating.moderatedAt = new Date().toISOString();
      rating.moderatedBy = user.id;
      return { id: rating.id, published: rating.published };
    });
    if (!updated) {
      sendJson(response, 404, { error: 'Client feedback not found.' });
      return;
    }
    sendJson(response, 200, { feedback: updated });
    return;
  }

  if (pathname === '/api/admin/ratings' && request.method === 'POST') {
    const user = await getAuthenticatedUser(request);
    if (!requireRole(user, 'admin', response)) return;
    const input = await readJsonInput(request, response);
    if (input === null) return;
    const comment = typeof input.comment === 'string' ? input.comment.trim() : '';
    if (typeof input.professionalId !== 'string'
        || !Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5
        || !comment || comment.length > 1000) {
      sendJson(response, 422, { error: 'Select a professional and provide a comment with a rating from 1 to 5.' });
      return;
    }
    const users = JSON.parse(await readFile(USERS_FILE, 'utf8'));
    if (!users.some((candidate) => candidate.id === input.professionalId
        && candidate.role === 'professional')) {
      sendJson(response, 404, { error: 'Professional not found.' });
      return;
    }
    const rating = await updateJsonFile(RATINGS_FILE, (ratings) => {
      const entry = {
        id: randomUUID(),
        targetType: 'professional',
        professionalId: input.professionalId,
        rating: input.rating,
        comment,
        raterRole: 'admin',
        published: false,
        createdAt: new Date().toISOString(),
        createdBy: user.id,
      };
      ratings.push(entry);
      return { id: entry.id, rating: entry.rating };
    });
    sendJson(response, 201, { rating });
    return;
  }

  if (ratingMatch && request.method === 'DELETE') {
    const user = await getAuthenticatedUser(request);
    if (!requireRole(user, 'admin', response)) return;
    const ratingId = decodeURIComponent(ratingMatch[1]);
    const removed = await updateJsonFile(RATINGS_FILE, (ratings) => {
      const index = ratings.findIndex((rating) => rating.id === ratingId);
      if (index < 0) return false;
      return ratings.splice(index, 1)[0];
    });
    if (!removed) {
      sendJson(response, 404, { error: 'Rating not found.' });
      return;
    }
    const removedMedia = await updateJsonFile(FEEDBACK_MEDIA_FILE, (media) => {
      const entries = media.filter((entry) => entry.ratingId === ratingId);
      for (let index = media.length - 1; index >= 0; index -= 1) {
        if (media[index].ratingId === ratingId) media.splice(index, 1);
      }
      return entries;
    });
    for (const entry of removedMedia) {
      if (!entry.storageName || !/^[\da-f-]{36}\.(jpg|png|webp|mp4|webm)$/.test(entry.storageName)) continue;
      try {
        await unlink(path.join(MEDIA_DIR, entry.storageName));
      } catch (error) {
        if (error.code !== 'ENOENT') console.error('Failed to remove deleted feedback media:', error);
      }
    }
    sendJson(response, 200, { success: true });
    return;
  }

  if (pathname === '/api/admin/requests' && request.method === 'GET') {
    const user = await getAuthenticatedUser(request);
    if (!requireRole(user, 'admin', response)) return;
    const requests = JSON.parse(await readFile(REQUESTS_FILE, 'utf8'));
    sendJson(response, 200, {
      requests: requests.map((projectRequest) => {
        const { clientTokenHash: _clientTokenHash, ...visibleRequest } = projectRequest;
        return {
          ...visibleRequest,
          professionalIds: projectRequest.professionalIds || [],
          supplierIds: projectRequest.supplierIds || [],
          supplierResponses: projectRequest.supplierResponses || {},
          status: projectRequest.status || 'received',
        };
      }),
    });
    return;
  }

  const projectRequestMatch = pathname.match(/^\/api\/admin\/requests\/([^/]+)$/);
  if (projectRequestMatch && request.method === 'DELETE') {
    const user = await getAuthenticatedUser(request);
    if (!requireRole(user, 'admin', response)) return;
    const id = decodeURIComponent(projectRequestMatch[1]);
    const [removed, _removedRatings] = await Promise.all([
      updateJsonFile(REQUESTS_FILE, (requests) => {
        const index = requests.findIndex((candidate) => candidate.id === id);
        if (index < 0) return false;
        requests.splice(index, 1);
        return true;
      }),
      updateJsonFile(RATINGS_FILE, (ratings) => {
        for (let index = ratings.length - 1; index >= 0; index -= 1) {
          if (ratings[index].requestId === id) ratings.splice(index, 1);
        }
      }),
    ]);
    if (!removed) {
      sendJson(response, 404, { error: 'Project request not found.' });
      return;
    }
    const removedMedia = await updateJsonFile(FEEDBACK_MEDIA_FILE, (media) => {
      const entries = media.filter((entry) => entry.requestId === id);
      for (let index = media.length - 1; index >= 0; index -= 1) {
        if (media[index].requestId === id) media.splice(index, 1);
      }
      return entries;
    });
    for (const entry of removedMedia) {
      if (!entry.storageName || !/^[\da-f-]{36}\.(jpg|png|webp|mp4|webm)$/.test(entry.storageName)) continue;
      try {
        await unlink(path.join(MEDIA_DIR, entry.storageName));
      } catch (error) {
        if (error.code !== 'ENOENT') console.error('Failed to remove deleted project feedback media:', error);
      }
    }
    sendJson(response, 200, { success: true });
    return;
  }
  if (projectRequestMatch && request.method === 'PATCH') {
    const user = await getAuthenticatedUser(request);
    if (!requireRole(user, 'admin', response)) return;
    const input = await readJsonInput(request, response);
    if (input === null) return;
    const allowedStatuses = ['received', 'reviewing', 'matched', 'completed', 'archived', 'cancelled'];
    const professionalIds = input.professionalIds;
    if (!allowedStatuses.includes(input.status)
        || !Array.isArray(professionalIds)
        || professionalIds.some((id) => typeof id !== 'string')
        || new Set(professionalIds).size !== professionalIds.length) {
      sendJson(response, 422, { error: 'Choose a valid project status and professional assignment list.' });
      return;
    }

    const id = decodeURIComponent(projectRequestMatch[1]);
    const users = JSON.parse(await readFile(USERS_FILE, 'utf8'));
    let updated;
    try {
      updated = await updateJsonFile(REQUESTS_FILE, (requests) => {
        const projectRequest = requests.find((candidate) => candidate.id === id);
        if (!projectRequest) return false;
        const eligibleProfessionals = users.filter((candidate) => candidate.role === 'professional'
          && candidate.active
            && candidate.verified
            && (!projectRequest.trades.length || projectRequest.trades.includes(candidate.profession)));
        if (professionalIds.some((professionalId) => !eligibleProfessionals
          .some((professional) => professional.id === professionalId))) {
          const error = new Error('Assignments must be active professionals in a requested trade.');
          error.statusCode = 422;
          throw error;
        }
        if (input.status === 'completed' && professionalIds.length === 0) {
          const error = new Error('Assign at least one professional before completing this project.');
          error.statusCode = 422;
          throw error;
        }
        projectRequest.status = input.status;
        const previousIds = projectRequest.professionalIds || [];
        if (previousIds.some((professionalId) => !professionalIds.includes(professionalId))) {
          projectRequest.professionalResponses = projectRequest.professionalResponses || {};
          previousIds.forEach((professionalId) => {
            if (!professionalIds.includes(professionalId)) delete projectRequest.professionalResponses[professionalId];
          });
        }
        projectRequest.professionalIds = professionalIds;
        projectRequest.professionalResponses ||= {};
        professionalIds.forEach((professionalId) => {
          projectRequest.professionalResponses[professionalId] ||= 'pending';
        });
        return true;
      });
    } catch (error) {
      if (error.statusCode === 422) {
        sendJson(response, 422, { error: error.message });
        return;
      }
      throw error;
    }
    if (!updated) {
      sendJson(response, 404, { error: 'Project request not found.' });
      return;
    }
    sendJson(response, 200, { success: true });
    return;
  }

  if (pathname === '/api/admin/backups' && ['GET', 'POST'].includes(request.method)) {
    const user = await getAuthenticatedUser(request);
    if (!requireRole(user, 'admin', response)) return;
    if (request.method === 'POST') {
      const backup = await createDatabaseBackup();
      sendJson(response, 201, { backup });
      return;
    }
    sendJson(response, 200, { backups: await listDatabaseBackups() });
    return;
  }

  const backupDownloadMatch = pathname.match(/^\/api\/admin\/backups\/(buildlink-\d{4}-\d{2}-\d{2}T[\dTZ-]+\.sqlite)$/);
  if (backupDownloadMatch && request.method === 'GET') {
    const user = await getAuthenticatedUser(request);
    if (!requireRole(user, 'admin', response)) return;
    const backupPath = path.join(BACKUPS_DIR, backupDownloadMatch[1]);
    const info = await stat(backupPath).catch((error) => {
      if (error.code === 'ENOENT') return null;
      throw error;
    });
    if (!info?.isFile()) {
      sendJson(response, 404, { error: 'Database backup not found.' });
      return;
    }
    const contents = await readFileFromDisk(backupPath);
    response.writeHead(200, {
      'Content-Type': 'application/vnd.sqlite3',
      'Content-Length': contents.length,
      'Content-Disposition': `attachment; filename="${backupDownloadMatch[1]}"`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    });
    response.end(contents);
    return;
  }

  if (pathname === '/api/requests' && request.method === 'POST') {
    if (!consumeRateLimit(request, response, 'project-request-ip', '', PROJECT_REQUEST_IP_LIMIT,
      PROJECT_REQUEST_RATE_WINDOW_MS, 'Too many project requests. Please try again later.')) return;
    const input = await readJsonInput(request, response);
    if (input === null) return;

    const validation = validateProjectRequest(input);
    if (validation.error) {
      sendJson(response, 400, { error: validation.error });
      return;
    }
    if (validation.errors) {
      sendJson(response, 422, { error: 'Please correct the highlighted project details.', fields: validation.errors });
      return;
    }

    const selectedSupplierCategories = validation.value.supplierCategories;
    const selectedSupplierIds = validation.value.supplierIds;
    if (selectedSupplierIds.length) {
      const users = JSON.parse(await readFile(USERS_FILE, 'utf8'));
      const target = findLocation(validation.value.region, validation.value.district, validation.value.ward);
      const eligibleSuppliers = validation.value.supplierCategories.flatMap((category) => (
        rankSuppliers(category, target, users)
      ));
      if (selectedSupplierIds.some((id) => !eligibleSuppliers.some((supplier) => supplier.id === id))) {
        sendJson(response, 422, {
          error: 'Choose suppliers from the verified recommendations for your selected supply categories.',
        });
        return;
      }
    }

    const signedInUser = await getAuthenticatedUser(request);
    const clientToken = signedInUser?.role === 'client'
      ? null
      : randomBytes(32).toString('hex');
    const savedRequest = {
      id: randomUUID(),
      ...validation.value,
      ...(signedInUser?.role === 'client' ? { clientUserId: signedInUser.id } : {}),
      ...(clientToken ? { clientTokenHash: clientTokenHash(clientToken).toString('hex') } : {}),
      professionalIds: [],
      supplierIds: selectedSupplierIds,
      supplierResponses: Object.fromEntries(selectedSupplierIds.map((id) => [id, 'pending'])),
      supplierSelectionComplete: selectedSupplierIds.length > 0,
      status: 'received',
      createdAt: new Date().toISOString(),
    };

    try {
      await persistRequest(savedRequest);
    } catch (error) {
      console.error('Failed to save project request:', error);
      sendJson(response, 500, { error: 'Your request could not be saved. Please try again later.' });
      return;
    }

    if (selectedSupplierIds.length) {
      const users = JSON.parse(await readFile(USERS_FILE, 'utf8'));
      selectedSupplierIds.forEach((supplierId) => {
        const supplier = users.find((candidate) => candidate.id === supplierId
          && candidate.role === 'supplier' && candidate.active && candidate.verified);
        if (supplier) dispatchProjectNotification(supplier, savedRequest, 'supplier');
      });
    }

    sendJson(response, 201, {
      request: { id: savedRequest.id, name: savedRequest.name },
      ...(clientToken ? { reviewToken: clientToken } : {}),
    });
    return;
  }

  if (await handleCommerceRoute(request, response, pathname)) return;

  if (pathname.startsWith('/api/')) {
    sendJson(response, 404, { error: 'API endpoint not found.' });
    return;
  }

  await serveFrontend(request, response, pathname);
}

async function start() {
  if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
    throw new Error('PORT must be a valid port number between 1 and 65535.');
  }

  await mkdir(DATA_DIR, { recursive: true });
  await mkdir(DOCUMENTS_DIR, { recursive: true, mode: 0o700 });
  await mkdir(MEDIA_DIR, { recursive: true, mode: 0o700 });
  await initializeDatabase();
  locations = JSON.parse(await readFile(LOCATIONS_FILE, 'utf8'));
  regions = Object.keys(locations);
  if (regions.length !== 47 || !locations.Nairobi || regions.some((region) => !locations[region]?.districts
      || Object.values(locations[region].districts).some((district) => !Array.isArray(district.wards) || !district.wards.length))) {
    throw new Error('Kenya location data must contain all 47 counties and valid sub-county/ward lists.');
  }

  await initializeUsers();
  await securePrivateDataPermissions();
  const existingBackups = await listDatabaseBackups();
  const latestBackup = existingBackups[0];
  if (!latestBackup || !latestBackup.assetsIncluded
      || Date.now() - Date.parse(latestBackup.createdAt) >= BACKUP_INTERVAL_MS) {
    const initialBackup = await createDatabaseBackup();
    await securePrivateDataPermissions();
    console.log(`Database backup created: ${initialBackup.name}`);
  }
  const backupTimer = setInterval(() => {
    createDatabaseBackup().then((backup) => {
      return securePrivateDataPermissions().then(() => backup);
    }).then((backup) => {
      console.log(`Database backup created: ${backup.name}`);
    }).catch((error) => {
      console.error('Scheduled database backup failed:', error);
    });
  }, BACKUP_INTERVAL_MS);
  backupTimer.unref();

  const server = http.createServer({
    maxHeaderSize: 16 * 1024,
    headersTimeout: 15_000,
    requestTimeout: 180_000,
  }, (request, response) => {
    setSecurityHeaders(request, response);
    handleRequest(request, response).catch((error) => {
      console.error('Request failed:', error);
      if (!response.headersSent) {
        sendJson(response, 500, { error: 'An unexpected server error occurred.' });
      } else {
        response.destroy(error);
      }
    });
  });

  server.on('error', (error) => {
    console.error('Could not start JengaLink:', error);
    process.exitCode = 1;
  });

  server.listen(PORT, HOST, () => {
    console.log(`JengaLink is running at http://${HOST}:${PORT}`);
  });
}

start().catch((error) => {
  console.error('Could not initialize JengaLink:', error);
  process.exitCode = 1;
});
