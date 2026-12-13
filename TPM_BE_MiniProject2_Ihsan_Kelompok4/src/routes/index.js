// src/routes/index.js
// Menggabungkan semua router di bawah prefix /api

import { Router } from 'express';
import categoryRoutes from './categoryRoutes.js';
import tripRoutes from './tripRoutes.js';
import { sendSuccess } from '../utils/response.js';

const router = Router();

// GET /api — info singkat & daftar resource
router.get('/', (req, res) =>
  sendSuccess(res, {
    message: 'TabunganTrip REST API berjalan.',
    data: {
      resources: ['/api/categories', '/api/trips'],
      docs: 'Lihat README.md dan postman_collection.json',
    },
  }),
);

router.use('/categories', categoryRoutes);
router.use('/trips', tripRoutes);

export default router;
