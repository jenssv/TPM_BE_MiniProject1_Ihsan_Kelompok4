// api/apiClient.js
// Lapisan komunikasi dengan REST API (menggantikan asyncSim.js di Week 1).
// Semua request memakai fetch() + async/await. Response gagal diubah
// menjadi ApiError agar bisa ditangani dengan try...catch di app.js.

import { API_BASE_URL, REQUEST_TIMEOUT_MS } from '../config.js';

export class ApiError extends Error {
  constructor(message, { status = 0, errors = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status; // 0 = tidak ada response (server mati / jaringan)
    this.errors = errors; // error per field dari validator backend
  }
}

const request = async (path, { method = 'GET', body } = {}) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: body !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (error) {
    const message = error.name === 'AbortError'
      ? 'Server terlalu lama merespons. Coba lagi.'
      : 'Tidak dapat terhubung ke server. Pastikan backend sudah berjalan (npm run dev).';
    throw new ApiError(message);
  } finally {
    clearTimeout(timeoutId);
  }

  // 204 No Content tidak memiliki body
  if (response.status === 204) return null;

  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(payload?.message ?? `Request gagal (HTTP ${response.status}).`, {
      status: response.status,
      errors: payload?.errors ?? null,
    });
  }

  return payload?.data ?? null;
};

// Prisma mengirim tanggal sebagai ISO string ("2027-01-06T00:00:00.000Z").
// UI memakai format "YYYY-MM-DD", jadi dinormalkan di sini.
const normalizeTrip = (trip) => ({
  ...trip,
  targetDate: trip.targetDate.slice(0, 10),
  email: trip.email ?? '',
});

// Data form -> body request yang dikirim ke backend
const toTripPayload = ({ destination, location, categoryId, targetCost, saved, targetDate, priority, email }) => ({
  destination,
  location,
  categoryId: Number(categoryId),
  targetCost,
  saved,
  targetDate,
  priority,
  email: email || null,
});

// ---------- Category ----------

export const fetchCategories = () => request('/categories');

// ---------- Trip ----------

export const fetchTrips = async () => {
  const trips = await request('/trips');
  return trips.map(normalizeTrip);
};

export const createTrip = async (data) =>
  normalizeTrip(await request('/trips', { method: 'POST', body: toTripPayload(data) }));

export const updateTrip = async (id, data) =>
  normalizeTrip(await request(`/trips/${id}`, { method: 'PUT', body: toTripPayload(data) }));

export const deleteTrip = (id) => request(`/trips/${id}`, { method: 'DELETE' });

export const addDeposit = async (id, amount) =>
  normalizeTrip(await request(`/trips/${id}/deposits`, { method: 'POST', body: { amount } }));
