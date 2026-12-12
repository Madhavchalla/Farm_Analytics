import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const SESSION_COOKIE_NAME = 'dhanyatrack_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export function loadLocalEnvFile(envPath = path.resolve(__dirname, '../.env')) {
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = val;
    }
  }
}

function safeEqualText(a, b) {
  const hashA = crypto.createHash('sha256').update(String(a ?? '')).digest();
  const hashB = crypto.createHash('sha256').update(String(b ?? '')).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function getAuthConfig(overrides = {}) {
  const username = String(overrides.username ?? process.env.OWNER_USERNAME ?? '').trim();
  const password = String(overrides.password ?? process.env.OWNER_PASSWORD ?? '');
  const deletePassword = String(
    overrides.deletePassword ?? process.env.DELETE_PASSWORD ?? password
  );
  const secret = String(overrides.secret ?? process.env.AUTH_SECRET ?? '');
  return { username, password, deletePassword, secret };
}

export function createSessionToken(username, secret) {
  const payload = {
    u: username,
    exp: Date.now() + SESSION_TTL_MS,
    nonce: crypto.randomBytes(8).toString('hex'),
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function verifySessionToken(token, secret) {
  if (!token || !secret) return null;
  const parts = String(token).split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
  if (!safeEqualText(sig, expectedSig)) return null;
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (!payload?.u || !payload?.exp || Date.now() > Number(payload.exp)) {
      return null;
    }
    return { username: payload.u, exp: payload.exp };
  } catch {
    return null;
  }
}

export function parseCookies(cookieHeader) {
  const map = {};
  if (!cookieHeader) return map;
  for (const part of String(cookieHeader).split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      map[key] = decodeURIComponent(val);
    } catch {
      map[key] = val;
    }
  }
  return map;
}

export function buildSessionCookie(token, req, maxAgeSeconds = Math.floor(SESSION_TTL_MS / 1000)) {
  const isHttps =
    Boolean(req.secure) || req.headers['x-forwarded-proto'] === 'https';
  const attrs = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (isHttps) attrs.push('Secure');
  return attrs.join('; ');
}

export function createAuthMiddleware(authOverrides = {}) {
  const attempts = new Map();
  const MAX_FAILURES = 10;
  const WINDOW_MS = 15 * 60 * 1000;

  const getSession = (req) => {
    const { secret } = getAuthConfig(authOverrides);
    const cookies = parseCookies(req.headers.cookie);
    return verifySessionToken(cookies[SESSION_COOKIE_NAME], secret);
  };

  const requireAuth = (req, res, next) => {
    const session = getSession(req);
    if (!session) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    req.user = session;
    next();
  };

  const handleMe = (req, res) => {
    const { username, password, secret } = getAuthConfig(authOverrides);
    const configured = Boolean(username && password && secret);
    const session = getSession(req);
    if (!session) {
      return res.status(401).json({ authenticated: false, configured });
    }
    return res.json({ authenticated: true, username: session.username, configured });
  };

  const handleLogin = (req, res) => {
    const { username, password, secret } = getAuthConfig(authOverrides);
    if (!username || !password || !secret) {
      return res.status(503).json({
        error: 'Server login credentials are not configured. Set OWNER_USERNAME, OWNER_PASSWORD, and AUTH_SECRET.',
      });
    }

    const ip = req.ip || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    const record = attempts.get(ip);
    if (record && now - record.firstAt < WINDOW_MS && record.count >= MAX_FAILURES) {
      return res.status(429).json({
        error: 'Too many failed login attempts. Please wait 15 minutes and try again.',
      });
    }

    const inputUser = String(req.body?.username ?? '').trim();
    const inputPass = String(req.body?.password ?? '');
    const validUser = safeEqualText(inputUser.toLowerCase(), username.toLowerCase());
    const validPass = safeEqualText(inputPass, password);

    if (!validUser || !validPass) {
      if (!record || now - record.firstAt >= WINDOW_MS) {
        attempts.set(ip, { count: 1, firstAt: now });
      } else {
        record.count += 1;
      }
      return res.status(401).json({ error: 'Invalid username or password' });
    }

    attempts.delete(ip);
    const token = createSessionToken(username, secret);
    res.setHeader('Set-Cookie', buildSessionCookie(token, req));
    return res.json({ authenticated: true, username });
  };

  const handleLogout = (req, res) => {
    res.setHeader('Set-Cookie', buildSessionCookie('', req, 0));
    return res.json({ authenticated: false });
  };

  const requireDeletePassword = (req, res, next) => {
    const { deletePassword } = getAuthConfig(authOverrides);
    const provided = String(
      req.body?.password ?? req.headers['x-confirm-password'] ?? ''
    );
    if (!provided) {
      return res.status(403).json({ error: 'Password is required to delete records.' });
    }
    if (!deletePassword || !safeEqualText(provided, deletePassword)) {
      return res.status(403).json({ error: 'Incorrect password. Deletion cancelled.' });
    }
    next();
  };

  return {
    getSession,
    requireAuth,
    requireDeletePassword,
    handleMe,
    handleLogin,
    handleLogout,
  };
}
