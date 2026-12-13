// src/middlewares/validator.js
// Middleware validasi input. Data yang lolos validasi (sudah dibersihkan
// dan dikonversi tipenya) disimpan di req.validated, sehingga controller
// tidak perlu membaca req.body mentah.

import { AppError } from '../utils/response.js';

const PRIORITIES = ['tinggi', 'sedang', 'rendah'];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const MIN_TARGET_COST = 100_000;
const MAX_AMOUNT = 1_000_000_000;

// ---------- Helper ----------

const has = (body, key) => Object.prototype.hasOwnProperty.call(body, key);

const toInteger = (value) => {
  if (typeof value === 'number') return Number.isInteger(value) ? value : NaN;
  if (typeof value === 'string' && /^-?\d+$/.test(value.trim())) return Number(value.trim());
  return NaN;
};

const todayString = () => {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
};

const isValidCalendarDate = (value) => {
  if (!DATE_PATTERN.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

const requireJsonBody = (req) => {
  if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
    throw AppError.badRequest('Body request harus berupa objek JSON (Content-Type: application/json).');
  }
  return req.body;
};

const formatRupiah = (amount) => `Rp${amount.toLocaleString('id-ID')}`;

// ---------- Aturan per field ----------
// Setiap aturan mengembalikan { value } jika valid atau { error } jika tidak.

const tripRules = {
  destination: (raw) => {
    const value = typeof raw === 'string' ? raw.trim() : '';
    if (!value) return { error: 'Nama destinasi wajib diisi.' };
    if (value.length < 3) return { error: 'Nama destinasi minimal 3 karakter.' };
    if (value.length > 50) return { error: 'Nama destinasi maksimal 50 karakter.' };
    return { value };
  },
  location: (raw) => {
    const value = typeof raw === 'string' ? raw.trim() : '';
    if (!value) return { error: 'Lokasi wajib diisi.' };
    if (value.length > 60) return { error: 'Lokasi maksimal 60 karakter.' };
    return { value };
  },
  categoryId: (raw) => {
    const value = toInteger(raw);
    if (Number.isNaN(value) || value < 1) return { error: 'Pilih kategori yang valid.' };
    return { value };
  },
  targetCost: (raw) => {
    const value = toInteger(raw);
    if (Number.isNaN(value)) return { error: 'Estimasi biaya wajib berupa bilangan bulat.' };
    if (value < MIN_TARGET_COST) return { error: `Estimasi biaya minimal ${formatRupiah(MIN_TARGET_COST)}.` };
    if (value > MAX_AMOUNT) return { error: `Estimasi biaya maksimal ${formatRupiah(MAX_AMOUNT)}.` };
    return { value };
  },
  saved: (raw) => {
    const value = toInteger(raw);
    if (Number.isNaN(value)) return { error: 'Tabungan wajib berupa bilangan bulat.' };
    if (value < 0) return { error: 'Tabungan tidak boleh negatif.' };
    if (value > MAX_AMOUNT) return { error: `Tabungan maksimal ${formatRupiah(MAX_AMOUNT)}.` };
    return { value };
  },
  targetDate: (raw) => {
    const value = typeof raw === 'string' ? raw.trim().slice(0, 10) : '';
    if (!value) return { error: 'Tanggal target wajib diisi (format YYYY-MM-DD).' };
    if (!isValidCalendarDate(value)) return { error: 'Tanggal target tidak valid (format YYYY-MM-DD).' };
    if (value <= todayString()) return { error: 'Tanggal target harus setelah hari ini.' };
    return { value: new Date(`${value}T00:00:00.000Z`) };
  },
  priority: (raw) => {
    if (!PRIORITIES.includes(raw)) return { error: `Prioritas harus salah satu dari: ${PRIORITIES.join(', ')}.` };
    return { value: raw };
  },
  email: (raw) => {
    if (raw === null || raw === undefined || (typeof raw === 'string' && raw.trim() === '')) {
      return { value: null };
    }
    const value = typeof raw === 'string' ? raw.trim() : '';
    if (!EMAIL_PATTERN.test(value)) return { error: 'Format email tidak valid (contoh: nama@mail.com).' };
    if (value.length > 120) return { error: 'Email maksimal 120 karakter.' };
    return { value };
  },
};

const TRIP_REQUIRED = ['destination', 'location', 'categoryId', 'targetCost', 'targetDate', 'priority'];

const categoryRules = {
  name: (raw) => {
    const value = typeof raw === 'string' ? raw.trim() : '';
    if (!value) return { error: 'Nama kategori wajib diisi.' };
    if (value.length < 2) return { error: 'Nama kategori minimal 2 karakter.' };
    if (value.length > 40) return { error: 'Nama kategori maksimal 40 karakter.' };
    return { value };
  },
  description: (raw) => {
    if (raw === null || raw === undefined || (typeof raw === 'string' && raw.trim() === '')) {
      return { value: null };
    }
    if (typeof raw !== 'string') return { error: 'Deskripsi harus berupa teks.' };
    const value = raw.trim();
    if (value.length > 160) return { error: 'Deskripsi maksimal 160 karakter.' };
    return { value };
  },
};

const CATEGORY_REQUIRED = ['name'];

// Menjalankan aturan pada body. partial = true untuk PATCH (field opsional).
const runRules = (body, rules, required, { partial }) => {
  const data = {};
  const errors = {};

  Object.entries(rules).forEach(([field, rule]) => {
    const isPresent = has(body, field);
    if (!isPresent && (partial || !required.includes(field))) return;

    const { value, error } = rule(body[field]);
    if (error) errors[field] = error;
    else data[field] = value;
  });

  if (partial && Object.keys(data).length === 0 && Object.keys(errors).length === 0) {
    errors.body = `Kirim minimal satu field: ${Object.keys(rules).join(', ')}.`;
  }

  return { data, errors };
};

// ---------- Middleware ----------

export const validateIdParam = (req, res, next) => {
  const id = toInteger(req.params.id);
  if (Number.isNaN(id) || id < 1) {
    return next(AppError.badRequest('Parameter id harus berupa bilangan bulat positif.', { id: 'ID tidak valid.' }));
  }
  req.validatedId = id;
  return next();
};

export const validateTrip = ({ partial = false } = {}) => (req, res, next) => {
  try {
    const body = requireJsonBody(req);
    const { data, errors } = runRules(body, tripRules, TRIP_REQUIRED, { partial });

    // POST & PUT mengirim data lengkap: field opsional yang tidak dikirim diberi nilai default
    if (!partial && !has(body, 'saved')) data.saved = 0;
    if (!partial && !has(body, 'email')) data.email = null;
    if (!errors.saved && !errors.targetCost && data.saved !== undefined && data.targetCost !== undefined
      && data.saved > data.targetCost) {
      errors.saved = 'Tabungan tidak boleh melebihi estimasi biaya.';
    }

    if (Object.keys(errors).length > 0) throw AppError.badRequest('Validasi data destinasi gagal.', errors);

    req.validated = data;
    return next();
  } catch (error) {
    return next(error);
  }
};

export const validateCategory = ({ partial = false } = {}) => (req, res, next) => {
  try {
    const body = requireJsonBody(req);
    const { data, errors } = runRules(body, categoryRules, CATEGORY_REQUIRED, { partial });

    if (Object.keys(errors).length > 0) throw AppError.badRequest('Validasi data kategori gagal.', errors);

    req.validated = data;
    return next();
  } catch (error) {
    return next(error);
  }
};

export const validateDeposit = (req, res, next) => {
  try {
    const body = requireJsonBody(req);
    const amount = toInteger(body.amount);

    if (Number.isNaN(amount) || amount < 1) {
      throw AppError.badRequest('Validasi setoran gagal.', { amount: 'Jumlah setoran harus bilangan bulat lebih dari 0.' });
    }
    if (amount > MAX_AMOUNT) {
      throw AppError.badRequest('Validasi setoran gagal.', { amount: `Setoran maksimal ${formatRupiah(MAX_AMOUNT)}.` });
    }

    req.validated = { amount };
    return next();
  } catch (error) {
    return next(error);
  }
};
