// src/utils/prismaClient.js
// Satu instance PrismaClient dipakai bersama seluruh aplikasi
// (membuat banyak instance akan membuka banyak koneksi database).

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
});

export default prisma;
