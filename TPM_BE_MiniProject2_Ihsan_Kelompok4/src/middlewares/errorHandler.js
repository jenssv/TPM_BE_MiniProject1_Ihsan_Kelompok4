// src/middlewares/errorHandler.js
// Middleware error global. Semua error yang diteruskan dengan next(error)
// (dari try...catch di controller/validator) berakhir di sini dan diubah
// menjadi response JSON dengan status HTTP yang sesuai.

import { Prisma } from '@prisma/client';
import appConfig from '../config/app.config.js';
import { AppError, HTTP_STATUS, sendError } from '../utils/response.js';

// 404 untuk endpoint yang tidak terdaftar
export const notFoundHandler = (req, res, next) => {
  next(AppError.notFound(`Endpoint ${req.method} ${req.originalUrl} tidak ditemukan.`));
};

const handlePrismaKnownError = (error) => {
  switch (error.code) {
    // Record yang mau di-update/delete tidak ada
    case 'P2025':
      return AppError.notFound('Data tidak ditemukan.');
    // Pelanggaran unique constraint (mis. nama kategori kembar)
    case 'P2002': {
      const target = error.meta?.target;
      const field = Array.isArray(target) ? target[0] : String(target ?? 'field').replace(/^.*_(\w+)_key$/, '$1');
      return AppError.badRequest('Data sudah ada.', { [field]: `Nilai ${field} sudah dipakai.` });
    }
    // Pelanggaran foreign key (relasi tidak valid / masih dipakai)
    case 'P2003':
      return AppError.badRequest('Relasi data tidak valid atau data masih dipakai oleh data lain.');
    default:
      return null;
  }
};

// eslint-disable-next-line no-unused-vars
export const errorHandler = (error, req, res, next) => {
  if (error instanceof AppError) {
    return sendError(res, { status: error.status, message: error.message, errors: error.errors });
  }

  // JSON rusak dari express.json()
  if (error.type === 'entity.parse.failed') {
    return sendError(res, { status: HTTP_STATUS.BAD_REQUEST, message: 'Format JSON pada body request tidak valid.' });
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    const mapped = handlePrismaKnownError(error);
    if (mapped) return sendError(res, { status: mapped.status, message: mapped.message, errors: mapped.errors });
  }

  if (error instanceof Prisma.PrismaClientValidationError) {
    return sendError(res, { status: HTTP_STATUS.BAD_REQUEST, message: 'Data tidak sesuai dengan skema database.' });
  }

  // Error 4xx lain dari Express (mis. body terlalu besar)
  if (error.status >= 400 && error.status < 500) {
    return sendError(res, { status: error.status, message: error.message });
  }

  console.error('[ERROR]', error);

  const isDatabaseDown = error instanceof Prisma.PrismaClientInitializationError;
  return sendError(res, {
    status: HTTP_STATUS.INTERNAL_SERVER_ERROR,
    message: isDatabaseDown
      ? 'Server tidak dapat terhubung ke database. Coba lagi nanti.'
      : 'Terjadi kesalahan pada server.',
    errors: appConfig.isProduction ? undefined : { detail: error.message },
  });
};
