// src/config/app.config.js
// Konfigurasi aplikasi dibaca dari environment variable (.env).

import 'dotenv/config';

const parseOrigins = (value = '') =>
  value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

const appConfig = {
  port: Number(process.env.PORT) || 3000,
  env: process.env.NODE_ENV ?? 'development',
  corsOrigins: parseOrigins(process.env.CORS_ORIGINS ?? 'http://localhost:5500,http://127.0.0.1:5500'),
};

appConfig.isProduction = appConfig.env === 'production';

export default appConfig;
