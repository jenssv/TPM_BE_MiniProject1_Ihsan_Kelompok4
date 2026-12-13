// server.js
// Entry point: menghubungkan database lalu menjalankan server HTTP.

import app from './app.js';
import appConfig from './src/config/app.config.js';
import prisma from './src/utils/prismaClient.js';

const start = async () => {
  try {
    await prisma.$connect();
    console.log('Terhubung ke database MySQL.');
  } catch (error) {
    console.warn('Peringatan: belum bisa terhubung ke database. Periksa DATABASE_URL di .env dan pastikan MySQL berjalan.');
    console.warn(`Detail: ${error.message.split('\n').find(Boolean)}`);
  }

  const server = app.listen(appConfig.port, () => {
    console.log(`Server berjalan di http://localhost:${appConfig.port}`);
    console.log(`REST API      : http://localhost:${appConfig.port}/api`);
  });

  const shutdown = async (signal) => {
    console.log(`\n${signal} diterima, mematikan server...`);
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
};

start();
