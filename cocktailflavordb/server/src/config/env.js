import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure env variables are loaded (server/.env first, then root/.env as fallback)
const serverEnvPath = path.resolve(__dirname, '../../.env');
const rootEnvPath = path.resolve(__dirname, '../../../.env');
const envPath = fs.existsSync(serverEnvPath) ? serverEnvPath : rootEnvPath;

dotenv.config({ path: envPath });

const baseApiUrl = process.env.COCKTAILDB_API_BASE_URL;

if (!baseApiUrl) {
  if (process.env.NODE_ENV === 'production') {
    console.error('CRITICAL ERROR: COCKTAILDB_API_BASE_URL environment variable is missing in production!');
    process.exit(1);
  } else {
    console.warn(
      'WARNING: COCKTAILDB_API_BASE_URL environment variable is missing. ' +
      'Falling back to local development IP: http://192.168.1.92:7777/cocktaildb'
    );
  }
}

export const env = {
  COCKTAILDB_API_BASE_URL: baseApiUrl || 'http://192.168.1.92:7777/cocktaildb',
  PORT: process.env.PORT || 4000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  ALLOWED_ORIGINS: process.env.ALLOWED_ORIGINS || ''
};

export default env;
