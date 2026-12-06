// =============================================================
// asyncSim.js
// Simulasi "server" dengan Promise + setTimeout.
// Setiap request memiliki delay dan peluang gagal sesuai mode
// jaringan, sehingga alur async/await + try...catch bisa diuji.
// Di Week 2, fungsi-fungsi ini bisa diganti dengan fetch() ke REST API.
// =============================================================

import { addMonthsFromToday } from './helpers.js';

export const NETWORK_MODES = {
  stabil: { label: 'Stabil (selalu berhasil)', loadFailRate: 0, saveFailRate: 0 },
  normal: { label: 'Normal (20% gagal simpan)', loadFailRate: 0, saveFailRate: 0.2 },
  buruk: { label: 'Buruk (50% gagal)', loadFailRate: 0.5, saveFailRate: 0.5 },
};

let currentMode = 'normal';

export const getNetworkMode = () => currentMode;

export const setNetworkMode = (mode) => {
  if (!NETWORK_MODES[mode]) throw new Error(`Mode jaringan "${mode}" tidak dikenal.`);
  currentMode = mode;
};

// Promise yang selesai setelah `ms` milidetik (non-blocking).
export const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const simulateRequest = async (payload, { ms, failRate, errorMessage }) => {
  await delay(ms);
  if (Math.random() < failRate) {
    throw new Error(errorMessage);
  }
  // Salinan data, seolah-olah respons JSON baru dari server
  return structuredClone(payload);
};

// Data contoh "dari server". Tanggal dibuat relatif agar selalu di masa depan.
const createSeedTrips = () => [
  {
    id: 'seed-1',
    destination: 'Bali: Ubud & Pantai Melasti',
    location: 'Bali, Indonesia',
    category: 'pantai',
    targetCost: 7_500_000,
    saved: 4_200_000,
    targetDate: addMonthsFromToday(5),
    priority: 'tinggi',
    email: '',
  },
  {
    id: 'seed-2',
    destination: 'Sailing Labuan Bajo',
    location: 'Nusa Tenggara Timur',
    category: 'pantai',
    targetCost: 12_000_000,
    saved: 3_000_000,
    targetDate: addMonthsFromToday(10),
    priority: 'sedang',
    email: '',
  },
  {
    id: 'seed-3',
    destination: 'Musim Semi di Tokyo',
    location: 'Tokyo, Jepang',
    category: 'luar-negeri',
    targetCost: 25_000_000,
    saved: 25_000_000,
    targetDate: addMonthsFromToday(3),
    priority: 'tinggi',
    email: '',
  },
  {
    id: 'seed-4',
    destination: 'Sunrise Gunung Bromo',
    location: 'Jawa Timur, Indonesia',
    category: 'gunung',
    targetCost: 2_500_000,
    saved: 600_000,
    targetDate: addMonthsFromToday(2),
    priority: 'rendah',
    email: '',
  },
  {
    id: 'seed-5',
    destination: 'Jelajah Budaya Yogyakarta',
    location: 'DI Yogyakarta, Indonesia',
    category: 'budaya',
    targetCost: 3_000_000,
    saved: 1_900_000,
    targetDate: addMonthsFromToday(1),
    priority: 'sedang',
    email: '',
  },
];

export const fetchInitialTrips = () =>
  simulateRequest(createSeedTrips(), {
    ms: 1500,
    failRate: NETWORK_MODES[currentMode].loadFailRate,
    errorMessage: 'Gagal memuat data dari server. Periksa koneksi lalu coba lagi.',
  });

export const saveTripRemote = (trip) =>
  simulateRequest(trip, {
    ms: 900,
    failRate: NETWORK_MODES[currentMode].saveFailRate,
    errorMessage: 'Koneksi terputus saat menyimpan. Data belum tersimpan, silakan coba lagi.',
  });

export const deleteTripRemote = (id) =>
  simulateRequest({ id }, {
    ms: 700,
    failRate: NETWORK_MODES[currentMode].saveFailRate,
    errorMessage: 'Gagal menghapus destinasi. Silakan coba lagi.',
  });

export const depositRemote = (id, amount) =>
  simulateRequest({ id, amount }, {
    ms: 700,
    failRate: NETWORK_MODES[currentMode].saveFailRate,
    errorMessage: 'Setoran gagal diproses server. Saldo tidak berubah, silakan coba lagi.',
  });
