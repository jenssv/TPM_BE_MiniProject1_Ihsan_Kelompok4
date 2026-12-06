// =============================================================
// state.js
// Data manager: menyimpan state aplikasi (array of objects di
// memori) dan menyediakan operasi CRUD + query. Tidak menyentuh DOM.
// Setiap fungsi mengembalikan salinan agar state tidak diubah
// langsung dari luar modul.
// =============================================================

import { generateId, calcProgress, getTripStatus } from '../utils/helpers.js';

export const CATEGORIES = {
  pantai: { label: 'Pantai & Pulau', icon: '🏖️' },
  gunung: { label: 'Gunung & Alam', icon: '⛰️' },
  kota: { label: 'Kota & Kuliner', icon: '🏙️' },
  budaya: { label: 'Budaya & Sejarah', icon: '🏛️' },
  'luar-negeri': { label: 'Luar Negeri', icon: '✈️' },
};

export const PRIORITIES = {
  tinggi: { label: 'Tinggi', weight: 3 },
  sedang: { label: 'Sedang', weight: 2 },
  rendah: { label: 'Rendah', weight: 1 },
};

let trips = [];

// ---------- Read ----------

export const getTrips = () => trips.map((trip) => ({ ...trip }));

export const getTripById = (id) => {
  const trip = trips.find((item) => item.id === id);
  return trip ? { ...trip } : null;
};

// ---------- Create / Replace ----------

export const setTrips = (list) => {
  trips = list.map((trip) => ({ ...trip }));
};

export const addTrip = (data) => {
  const newTrip = { ...data, id: generateId(), createdAt: new Date().toISOString() };
  trips.push(newTrip);
  return { ...newTrip };
};

// ---------- Update ----------

export const updateTrip = (id, changes) => {
  const index = trips.findIndex((trip) => trip.id === id);
  if (index === -1) throw new Error('Destinasi tidak ditemukan.');

  trips[index] = { ...trips[index], ...changes, id };
  return { ...trips[index] };
};

export const addSaving = (id, amount) => {
  const trip = trips.find((item) => item.id === id);
  if (!trip) throw new Error('Destinasi tidak ditemukan.');

  trip.saved += amount;
  return { ...trip };
};

// ---------- Delete ----------

export const deleteTrip = (id) => {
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
      [trip.destination, trip.location].some((text) => text.toLowerCase().includes(keyword));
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
