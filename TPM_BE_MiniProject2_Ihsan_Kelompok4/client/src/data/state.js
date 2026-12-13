// state.js
// Cache data dari server. Sumber data utama sekarang database (lewat
// REST API); modul ini hanya menyimpan salinan terakhir hasil fetch()
// agar UI bisa mencari, memfilter, dan mengurutkan tanpa request ulang.
// Tidak menyentuh DOM. Setiap fungsi mengembalikan salinan data.

import { calcProgress, getTripStatus } from '../utils/helpers.js';

export const PRIORITIES = {
  tinggi: { label: 'Tinggi', weight: 3 },
  sedang: { label: 'Sedang', weight: 2 },
  rendah: { label: 'Rendah', weight: 1 },
};

let categories = [];
let trips = [];

// ---------- Category ----------

export const setCategories = (list) => {
  categories = list.map((category) => ({ ...category }));
};

export const getCategories = () => categories.map((category) => ({ ...category }));

// ---------- Trip ----------

export const setTrips = (list) => {
  trips = list.map((trip) => ({ ...trip }));
};

export const getTrips = () => trips.map((trip) => ({ ...trip }));

export const getTripById = (id) => {
  const trip = trips.find((item) => item.id === id);
  return trip ? { ...trip } : null;
};

// Menyimpan trip hasil response server: ganti jika id sudah ada, tambah jika baru.
export const upsertTrip = (trip) => {
  const index = trips.findIndex((item) => item.id === trip.id);
  if (index === -1) trips.push({ ...trip });
  else trips[index] = { ...trips[index], ...trip };
  return { ...trip };
};

export const removeTrip = (id) => {
  const previousLength = trips.length;
  trips = trips.filter((trip) => trip.id !== id);
  return trips.length < previousLength;
};

// ---------- Query & statistik ----------

const SORTERS = {
  deadline: (a, b) => a.targetDate.localeCompare(b.targetDate),
  progress: (a, b) => calcProgress(b) - calcProgress(a),
  priority: (a, b) => PRIORITIES[b.priority].weight - PRIORITIES[a.priority].weight,
  cost: (a, b) => b.targetCost - a.targetCost,
};

export const queryTrips = ({ search = '', status = 'semua', sortBy = 'deadline' } = {}) => {
  const keyword = search.trim().toLowerCase();

  const filtered = trips.filter((trip) => {
    const matchesKeyword =
      !keyword ||
      [trip.destination, trip.location, trip.category?.name ?? '']
        .some((text) => text.toLowerCase().includes(keyword));
    const matchesStatus = status === 'semua' || getTripStatus(trip) === status;
    return matchesKeyword && matchesStatus;
  });

  return [...filtered].sort(SORTERS[sortBy] ?? SORTERS.deadline).map((trip) => ({ ...trip }));
};

export const getStats = () => {
  let totalTarget = 0;
  let totalSaved = 0;
  let achieved = 0;

  trips.forEach((trip) => {
    totalTarget += trip.targetCost;
    totalSaved += Math.min(trip.saved, trip.targetCost);
    if (getTripStatus(trip) === 'tercapai') achieved += 1;
  });

  return {
    count: trips.length,
    totalTarget,
    totalSaved,
    achieved,
    progress: totalTarget > 0 ? Math.floor((totalSaved / totalTarget) * 100) : 0,
  };
};
