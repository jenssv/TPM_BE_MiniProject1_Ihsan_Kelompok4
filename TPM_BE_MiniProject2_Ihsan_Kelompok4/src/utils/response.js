// src/utils/response.js
// Format response JSON yang seragam untuk seluruh endpoint.
//
// Sukses : { success: true,  message, data }
// Gagal  : { success: false, message, errors? }

export const HTTP_STATUS = {
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  NOT_FOUND: 404,
  INTERNAL_SERVER_ERROR: 500,
};

export const sendSuccess = (res, { status = HTTP_STATUS.OK, message = 'Berhasil.', data = null } = {}) =>
  res.status(status).json({ success: true, message, data });

export const sendCreated = (res, { message = 'Data berhasil dibuat.', data = null } = {}) =>
  sendSuccess(res, { status: HTTP_STATUS.CREATED, message, data });

export const sendNoContent = (res) => res.status(HTTP_STATUS.NO_CONTENT).end();

export const sendError = (res, { status = HTTP_STATUS.INTERNAL_SERVER_ERROR, message, errors } = {}) =>
  res.status(status).json({
    success: false,
    message,
    ...(errors && Object.keys(errors).length > 0 ? { errors } : {}),
  });

// Error dengan status HTTP. Dilempar dari controller/validator,
// lalu ditangkap oleh middleware errorHandler.
export class AppError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.errors = errors;
  }

  static badRequest(message = 'Input tidak valid.', errors) {
    return new AppError(HTTP_STATUS.BAD_REQUEST, message, errors);
  }

  static notFound(message = 'Data tidak ditemukan.') {
    return new AppError(HTTP_STATUS.NOT_FOUND, message);
  }
}
