import dotenv from 'dotenv';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

// Use a deterministic dev secret only if none is provided, or generate one in env
const DEFAULT_DEV_SECRET = crypto
  .createHash('sha256')
  .update(`skillnova-dev-secret-${ROOT_DIR}`)
  .digest('hex');

export const config = {
  port: Number(process.env.PORT || 5050),
  jwtSecret: process.env.JWT_SECRET || DEFAULT_DEV_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  mongodbUri: process.env.MONGODB_URI || '',
  mongodbDbName: process.env.MONGODB_DB_NAME || 'skillnova_ai',
  dbFilePath: process.env.DB_FILE_PATH || path.join(ROOT_DIR, 'data', 'skillnova-db.json'),
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
  openaiApiKey: process.env.OPENAI_API_KEY || '',
  openaiModel: process.env.OPENAI_MODEL || 'gpt-4o-mini',
  corsOrigin: process.env.CORS_ORIGIN || '*',
  maxUploadBytes: 10 * 1024 * 1024, // 10 MB
};
