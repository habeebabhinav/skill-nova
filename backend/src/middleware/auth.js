import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { getCollection } from '../db/database.js';

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const keyBuffer = Buffer.from(keyHex, 'hex');
  const derivedBuffer = crypto.scryptSync(password, salt, 64);
  if (keyBuffer.length !== derivedBuffer.length) return false;
  return crypto.timingSafeEqual(keyBuffer, derivedBuffer);
}

export function signToken(user) {
  const jti = crypto.randomUUID();
  return jwt.sign(
    {
      sub: user._id,
      email: user.email,
      jti,
    },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
}

export function sanitizeUser(user) {
  if (!user) return null;
  const { passwordHash, ...safe } = user;
  return {
    id: safe._id,
    ...safe,
  };
}

export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) {
      return res.status(401).json({ error: 'Authentication required. Please sign in.' });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, config.jwtSecret);
    } catch {
      return res.status(401).json({ error: 'Session expired or invalid token. Please sign in again.' });
    }

    if (decoded.jti) {
      const revoked = await getCollection('revoked_tokens').findOne({ jti: decoded.jti });
      if (revoked) {
        return res.status(401).json({ error: 'Session has been logged out. Please sign in again.' });
      }
    }

    const user = await getCollection('users').findOne({ _id: decoded.sub });
    if (!user) {
      return res.status(401).json({ error: 'User account not found.' });
    }

    req.user = user;
    req.tokenClaims = decoded;
    return next();
  } catch (err) {
    return next(err);
  }
}
