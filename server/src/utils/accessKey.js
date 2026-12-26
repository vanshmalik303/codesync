import crypto from 'node:crypto';

export function generateAccessKey() {
  return crypto.randomBytes(24).toString('hex');
}

export function hashAccessKey(rawKey) {
  return crypto.createHash('sha256').update(String(rawKey)).digest('hex');
}

export function verifyAccessKey(rawKey, expectedHash) {
  if (typeof rawKey !== 'string' || !rawKey.trim() || !expectedHash) {
    return false;
  }
  const actualBuf = Buffer.from(hashAccessKey(rawKey.trim()), 'utf8');
  const expectedBuf = Buffer.from(expectedHash, 'utf8');
  if (actualBuf.length !== expectedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}
