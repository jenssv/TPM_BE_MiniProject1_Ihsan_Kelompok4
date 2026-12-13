// config.js
// Alamat REST API backend.
// - Dibuka lewat Express (http://localhost:3000)  -> API di origin yang sama: /api
// - Dibuka lewat Live Server (http://localhost:5500) -> API di http://localhost:3000/api (butuh CORS)

const BACKEND_PORT = '3000';

export const API_BASE_URL =
  window.location.port === BACKEND_PORT ? '/api' : `http://${window.location.hostname}:${BACKEND_PORT}/api`;

// Batas waktu satu request sebelum dianggap gagal
export const REQUEST_TIMEOUT_MS = 10_000;
