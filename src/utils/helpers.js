// =============================================================
// helpers.js
// Fungsi utilitas murni (tanpa DOM): format, tanggal, kalkulasi
// tabungan, dan validasi input.
// =============================================================

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const MIN_TARGET_COST = 100_000;
export const MAX_AMOUNT = 1_000_000_000;

// ---------- ID & format ----------

export const generateId = () =>
  `trip-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

const rupiahFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

export const formatRupiah = (amount) => rupiahFormatter.format(amount);

// ---------- Tanggal ----------

// "2027-03-15" -> Date lokal (menghindari pergeseran zona waktu UTC)
export const parseLocalDate = (dateString) => {
  const [year, month, day] = dateString.split('-').map(Number);
  return new Date(year, month - 1, day);
};

export const toDateInputValue = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const addDaysFromToday = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toDateInputValue(date);
};

export const addMonthsFromToday = (months) => {
  const date = new Date();
  date.setMonth(date.getMonth() + months);
  return toDateInputValue(date);
};

export const formatDate = (dateString) =>
  parseLocalDate(dateString).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

export const daysUntil = (dateString) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Math.round((parseLocalDate(dateString) - today) / MS_PER_DAY);
};

export const describeDaysLeft = (dateString) => {
  const days = daysUntil(dateString);
  if (days > 0) return `${days} hari lagi`;
  if (days === 0) return 'Hari ini!';
  return `Lewat ${Math.abs(days)} hari`;
};

// ---------- Kalkulasi tabungan ----------

export const calcProgress = ({ targetCost, saved }) =>
  targetCost > 0 ? Math.min(100, Math.floor((saved / targetCost) * 100)) : 0;

export const calcRemaining = ({ targetCost, saved }) => Math.max(0, targetCost - saved);

export const calcMonthlyNeeded = (trip) => {
  const remaining = calcRemaining(trip);
  if (remaining === 0) return 0;

  const days = daysUntil(trip.targetDate);
  if (days <= 0) return remaining;

  const monthsLeft = Math.max(1, Math.ceil(days / 30));
  return Math.ceil(remaining / monthsLeft);
};

export const getTripStatus = (trip) => {
  if (trip.saved >= trip.targetCost) return 'tercapai';
  if (daysUntil(trip.targetDate) < 0) return 'terlambat';
  return 'berjalan';
};

// ---------- Validasi ----------

// Mengembalikan object { namaField: 'pesan error' }. Kosong = valid.
export const validateTrip = ({
  destination,
  location,
  category,
  targetCost,
  saved,
  targetDate,
  priority,
  email,
}) => {
  const errors = {};

  if (!destination) errors.destination = 'Nama destinasi wajib diisi.';
  else if (destination.length < 3) errors.destination = 'Nama destinasi minimal 3 karakter.';
  else if (destination.length > 50) errors.destination = 'Nama destinasi maksimal 50 karakter.';

  if (!location) errors.location = 'Lokasi wajib diisi.';
  else if (location.length > 60) errors.location = 'Lokasi maksimal 60 karakter.';

  if (!category) errors.category = 'Pilih kategori liburan.';

  if (Number.isNaN(targetCost)) errors.targetCost = 'Estimasi biaya wajib diisi.';
  else if (targetCost < MIN_TARGET_COST) errors.targetCost = `Estimasi biaya minimal ${formatRupiah(MIN_TARGET_COST)}.`;
  else if (targetCost > MAX_AMOUNT) errors.targetCost = `Estimasi biaya maksimal ${formatRupiah(MAX_AMOUNT)}.`;

  if (Number.isNaN(saved)) errors.saved = 'Isi dengan angka (0 jika belum menabung).';
  else if (saved < 0) errors.saved = 'Tabungan tidak boleh negatif.';
  else if (!errors.targetCost && saved > targetCost) errors.saved = 'Tabungan awal tidak boleh melebihi estimasi biaya.';

  if (!targetDate) errors.targetDate = 'Tanggal target wajib diisi.';
  else if (daysUntil(targetDate) <= 0) errors.targetDate = 'Tanggal target harus setelah hari ini.';

  if (!priority) errors.priority = 'Pilih tingkat prioritas.';

  if (email && !EMAIL_PATTERN.test(email)) errors.email = 'Format email tidak valid (contoh: nama@mail.com).';

  return errors;
};

// Mengembalikan pesan error atau null jika valid.
export const validateDeposit = (amount) => {
  if (Number.isNaN(amount) || amount <= 0) return 'Jumlah setoran harus lebih dari 0.';
  if (amount > MAX_AMOUNT) return `Setoran maksimal ${formatRupiah(MAX_AMOUNT)}.`;
  return null;
};
