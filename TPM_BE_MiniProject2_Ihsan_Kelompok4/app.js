// app.js
// Membuat dan mengonfigurasi aplikasi Express (tanpa menjalankan server).

import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import appConfig from './src/config/app.config.js';
import apiRoutes from './src/routes/index.js';
import { notFoundHandler, errorHandler } from './src/middlewares/errorHandler.js';

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const app = express();

// CORS: hanya origin di CORS_ORIGINS yang boleh memanggil API dari browser.
// Request tanpa header Origin (Postman, curl, same-origin) tetap diizinkan.
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || appConfig.corsOrigins.includes(origin)) return callback(null, true);
      return callback(null, false);
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type'],
  }),
);

app.use(express.json({ limit: '100kb' }));

// Log request sederhana saat development
if (!appConfig.isProduction) {
  app.use((req, res, next) => {
    const startedAt = Date.now();
    res.on('finish', () => {
      if (req.originalUrl.startsWith('/api')) {
        console.log(`${req.method} ${req.originalUrl} -> ${res.statusCode} (${Date.now() - startedAt}ms)`);
      }
    });
    next();
  });
}

// REST API
app.use('/api', apiRoutes);

// Frontend (folder client) juga disajikan oleh Express: http://localhost:PORT
app.use(express.static(path.join(rootDir, 'client')));

// 404 & error handler global (harus paling akhir)
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
