const crypto = require('crypto');
const fs = require('fs');
const { Transform } = require('stream');

const JWT_SECRET = process.env.JWT_SECRET || 'unifiles-enterprise-jwt-secret-2026-vku';
const SHARE_SECRET = process.env.SHARE_SECRET || 'unifiles-signed-url-secret-2026';

// Password hashing using scrypt with random salt
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 32).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || !password) return false;
  const parts = String(storedHash).split(':');
  if (parts.length !== 2) return false;
  const [salt, original] = parts;
  const derived = crypto.scryptSync(String(password), salt, 32).toString('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(derived, 'hex'), Buffer.from(original, 'hex'));
  } catch {
    return false;
  }
}

// Base64URL helpers
function base64UrlEncode(input) {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(String(input), 'utf8');
  return buf.toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

function base64UrlDecode(str) {
  const pad = 4 - (str.length % 4);
  const padded = str + (pad < 4 ? '='.repeat(pad) : '');
  return Buffer.from(padded.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
}

// Lightweight HS256 JWT implementation
function signJwt(payload, expiresInSeconds = 86400 * 7) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const now = Math.floor(Date.now() / 1000);
  const fullPayload = {
    ...payload,
    iat: now,
    exp: now + expiresInSeconds
  };
  const headerEnc = base64UrlEncode(JSON.stringify(header));
  const payloadEnc = base64UrlEncode(JSON.stringify(fullPayload));
  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${headerEnc}.${payloadEnc}`)
    .digest();
  return `${headerEnc}.${payloadEnc}.${base64UrlEncode(signature)}`;
}

function verifyJwt(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [headerEnc, payloadEnc, sigEnc] = parts;
  const expectedSig = base64UrlEncode(
    crypto.createHmac('sha256', JWT_SECRET).update(`${headerEnc}.${payloadEnc}`).digest()
  );
  try {
    if (!crypto.timingSafeEqual(Buffer.from(sigEnc), Buffer.from(expectedSig))) {
      return null;
    }
    const payload = JSON.parse(base64UrlDecode(payloadEnc));
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

// Signed URL tokens for Share Links
function createShareSignature(token, expiresUnix) {
  return crypto
    .createHmac('sha256', SHARE_SECRET)
    .update(`${token}:${expiresUnix}`)
    .digest('hex')
    .slice(0, 24);
}

function verifyShareSignature(token, expiresUnix, sig) {
  if (!token || !expiresUnix || !sig) return false;
  const expNum = Number(expiresUnix);
  if (!Number.isFinite(expNum) || expNum < Math.floor(Date.now() / 1000)) {
    return false;
  }
  const expected = createShareSignature(token, expNum);
  try {
    return crypto.timingSafeEqual(Buffer.from(String(sig)), Buffer.from(expected));
  } catch {
    return false;
  }
}

// Compute SHA-256 hash of a file using streaming (memory-safe for large files)
function computeFileSha256(filePath) {
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash('sha256');
    const stream = fs.createReadStream(filePath);
    stream.on('data', (chunk) => hash.update(chunk));
    stream.on('end', () => resolve(hash.digest('hex')));
    stream.on('error', reject);
  });
}

// Bandwidth Throttling Transform Stream
function createThrottleStream(bytesPerSecond, onBytesTransferred) {
  if (!bytesPerSecond || bytesPerSecond <= 0) {
    return new Transform({
      transform(chunk, encoding, callback) {
        if (onBytesTransferred) onBytesTransferred(chunk.length);
        callback(null, chunk);
      }
    });
  }

  const chunkSize = Math.max(4096, Math.min(65536, Math.floor(bytesPerSecond / 10)));
  let bytesInWindow = 0;
  let windowStart = Date.now();

  return new Transform({
    transform(chunk, encoding, callback) {
      let offset = 0;

      const pushNext = () => {
        if (offset >= chunk.length) {
          callback();
          return;
        }
        const slice = chunk.subarray(offset, offset + chunkSize);
        offset += slice.length;
        bytesInWindow += slice.length;
        if (onBytesTransferred) onBytesTransferred(slice.length);

        const elapsedMs = Date.now() - windowStart;
        const expectedMs = (bytesInWindow / bytesPerSecond) * 1000;

        this.push(slice);

        if (expectedMs > elapsedMs) {
          const delay = Math.min(1000, Math.ceil(expectedMs - elapsedMs));
          setTimeout(pushNext, delay);
        } else {
          if (elapsedMs > 1000) {
            windowStart = Date.now();
            bytesInWindow = 0;
          }
          pushNext();
        }
      };

      pushNext();
    }
  });
}

module.exports = {
  hashPassword,
  verifyPassword,
  signJwt,
  verifyJwt,
  createShareSignature,
  verifyShareSignature,
  computeFileSha256,
  createThrottleStream
};

