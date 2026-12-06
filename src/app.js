// app.js
// Entry point: menghubungkan event handler (UI) dengan data
// manager (state.js), simulasi server (asyncSim.js), dan
// fungsi tampilan (render.js).

import {
  CATEGORIES,
  PRIORITIES,
  getTrips,
  getTripById,
  setTrips,
  addTrip,
  updateTrip,
  addSaving,
  deleteTrip,
  queryTrips,
  getStats,
} from './data/state.js';
import {
  NETWORK_MODES,
  getNetworkMode,
  setNetworkMode,
  fetchInitialTrips,
  saveTripRemote,
  deleteTripRemote,
  depositRemote,
} from './utils/asyncSim.js';
import {
  validateTrip,
  validateDeposit,
  formatRupiah,
  addDaysFromToday,
  daysUntil,
  calcMonthlyNeeded,
} from './utils/helpers.js';
import {
  renderTripList,
  renderResultCount,
  renderStats,
  showLoadingState,
  showErrorState,
  renderNetworkOptions,
  renderSelectOptions,
  showFieldErrors,
  clearFieldError,
  fillTripForm,
  setFormMode,
  setButtonLoading,
  renderFormPreview,
  renderThemeToggle,
  showToast,
} from './ui/render.js';

// Referensi elemen DOM

const tripForm = document.querySelector('#trip-form');
const formFieldset = document.querySelector('#trip-fieldset');
const formTitle = document.querySelector('#form-title');
const submitButton = document.querySelector('#submit-button');
const cancelButton = document.querySelector('#cancel-button');
const formPreview = document.querySelector('#form-preview');
const tripList = document.querySelector('#trip-list');
const statsContainer = document.querySelector('#stats');
const resultCount = document.querySelector('#result-count');
const searchInput = document.querySelector('#search-input');
const statusFilter = document.querySelector('#status-filter');
const sortSelect = document.querySelector('#sort-select');
const networkSelect = document.querySelector('#network-select');
const reloadButton = document.querySelector('#reload-button');
const themeButton = document.querySelector('#theme-button');

const formElements = { title: formTitle, submitButton, cancelButton, form: tripForm };

// State khusus UI

const uiState = {
  isLoaded: false,
  editingId: null,
  busyIds: new Set(),
  filters: { search: '', status: 'semua', sortBy: 'deadline' },
};

// Helper 

const toNumber = (value, fallback = NaN) => (value === '' || value === undefined ? fallback : Number(value));

const readTripForm = (form) => {
  const {
    destination = '',
    location = '',
    category = '',
    targetCost = '',
    saved = '',
    targetDate = '',
    priority = '',
    email = '',
  } = Object.fromEntries(new FormData(form));

  return {
    destination: destination.trim(),
    location: location.trim(),
    category,
    targetCost: toNumber(targetCost),
    saved: toNumber(saved, 0),
    targetDate,
    priority,
    email: email.trim(),
  };
};

const refreshView = () => {
  if (!uiState.isLoaded) return;

  const visibleTrips = queryTrips(uiState.filters);
  const totalTrips = getTrips().length;

  renderTripList(tripList, visibleTrips, { busyIds: uiState.busyIds, hasAnyData: totalTrips > 0 });
  renderResultCount(resultCount, visibleTrips.length, totalTrips);
  renderStats(statsContainer, getStats());
};

const setBusy = (id, isBusy) => {
  if (isBusy) uiState.busyIds.add(id);
  else uiState.busyIds.delete(id);
  refreshView();
};

const setAppLocked = (isLocked) => {
  formFieldset.disabled = isLocked;
  reloadButton.disabled = isLocked;
  [searchInput, statusFilter, sortSelect].forEach((control) => {
    control.disabled = isLocked;
  });
};

// Mode form (tambah / edit)

const resetForm = () => {
  tripForm.reset();
  showFieldErrors(tripForm, {});
  renderFormPreview(formPreview, '');
};

const exitEditMode = () => {
  uiState.editingId = null;
  setFormMode(formElements);
  resetForm();
};

const enterEditMode = (id) => {
  const trip = getTripById(id);
  if (!trip) {
    showToast('Destinasi tidak ditemukan.', 'error');
    return;
  }

  uiState.editingId = id;
  resetForm();
  fillTripForm(tripForm, trip);
  setFormMode(formElements, trip.destination);
  updateFormPreview();
  tripForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
  tripForm.elements.destination.focus({ preventScroll: true });
};

const updateFormPreview = () => {
  const { targetCost, saved, targetDate } = readTripForm(tripForm);
  const isComputable = targetCost > 0 && saved >= 0 && targetDate && daysUntil(targetDate) > 0;

  if (!isComputable) {
    renderFormPreview(formPreview, '');
    return;
  }

  const monthly = calcMonthlyNeeded({ targetCost, saved, targetDate });
  renderFormPreview(
    formPreview,
    monthly === 0
      ? 'Tabungan awal sudah memenuhi target.'
      : `Perlu menabung sekitar ${formatRupiah(monthly)} per bulan.`,
  );
};

// Async: muat data awal

const loadData = async () => {
  uiState.isLoaded = false;
  setAppLocked(true);
  showLoadingState(tripList, 'Memuat daftar destinasi impian dari server...');
  resultCount.textContent = 'Memuat...';

  try {
    const trips = await fetchInitialTrips();
    setTrips(trips);
    uiState.isLoaded = true;
    refreshView();
    showToast(`${trips.length} destinasi berhasil dimuat.`, 'info');
  } catch (error) {
    showErrorState(tripList, error.message, loadData);
    resultCount.textContent = 'Gagal memuat';
    showToast(error.message, 'error');
  } finally {
    setAppLocked(false);
  }
};


const handleTripSubmit = async (event) => {
  event.preventDefault();
  if (!uiState.isLoaded) {
    showToast('Tunggu sampai data selesai dimuat.', 'error');
    return;
  }

  const data = readTripForm(tripForm);
  const errors = validateTrip(data);
  showFieldErrors(tripForm, errors);

  const [firstInvalidField] = Object.keys(errors);
  if (firstInvalidField) {
    tripForm.elements[firstInvalidField].focus();
    showToast('Periksa kembali isian form yang ditandai merah.', 'error');
    return;
  }

  const { editingId } = uiState;
  const isEditing = editingId !== null;

  setButtonLoading(submitButton, true, isEditing ? 'Menyimpan perubahan...' : 'Menyimpan...');
  formFieldset.disabled = true;

  try {
    const savedTrip = await saveTripRemote(data);

    if (isEditing) {
      updateTrip(editingId, savedTrip);
      showToast(`Destinasi "${savedTrip.destination}" berhasil diperbarui.`);
    } else {
      addTrip(savedTrip);
      showToast(`Destinasi "${savedTrip.destination}" berhasil ditambahkan.`);
    }

    exitEditMode();
    refreshView();
  } catch (error) {
    showToast(error.message, 'error');
  } finally {
    formFieldset.disabled = false;
    setButtonLoading(submitButton, false);
  }
};


const handleDelete = async (id) => {
  const trip = getTripById(id);
  if (!trip) return;

  const isConfirmed = window.confirm(`Hapus destinasi "${trip.destination}"? Tabungan yang tercatat ikut terhapus.`);
  if (!isConfirmed) return;

  setBusy(id, true);
  try {
    await deleteTripRemote(id);
    deleteTrip(id);
    if (uiState.editingId === id) exitEditMode();
    showToast(`Destinasi "${trip.destination}" dihapus.`, 'info');
  } catch (error) {
    showToast(error.message, 'error');
  } finally {
    setBusy(id, false);
  }
};

const toggleDepositForm = (card) => {
  const depositForm = card.querySelector('.deposit-form');
  if (!depositForm) return;

  depositForm.hidden = !depositForm.hidden;
  if (!depositForm.hidden) depositForm.elements.amount.focus();
};

const handleListClick = (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;

  const card = button.closest('.trip-card');
  const { id } = card.dataset;

  const actions = {
    'toggle-deposit': () => toggleDepositForm(card),
    edit: () => enterEditMode(id),
    delete: () => handleDelete(id),
  };

  actions[button.dataset.action]?.();
};

const handleDepositSubmit = async (event) => {
  const depositForm = event.target.closest('.deposit-form');
  if (!depositForm) return;
  event.preventDefault();

  const { id } = depositForm.dataset;
  const amountInput = depositForm.elements.amount;
  const errorElement = depositForm.querySelector('.field-error');
  const amount = toNumber(amountInput.value);

  const errorMessage = validateDeposit(amount);
  errorElement.textContent = errorMessage ?? '';
  amountInput.classList.toggle('is-invalid', Boolean(errorMessage));
  if (errorMessage) {
    amountInput.focus();
    return;
  }

  setBusy(id, true);
  try {
    await depositRemote(id, amount);
    const updatedTrip = addSaving(id, amount);
    const reachedTarget = updatedTrip.saved >= updatedTrip.targetCost;

    showToast(
      reachedTarget
        ? `Target "${updatedTrip.destination}" tercapai. Siap berangkat.`
        : `Setoran ${formatRupiah(amount)} ke "${updatedTrip.destination}" berhasil.`,
    );
  } catch (error) {
    showToast(error.message, 'error');
  } finally {
    setBusy(id, false);
  }
};


const updateFilters = (changes) => {
  uiState.filters = { ...uiState.filters, ...changes };
  refreshView();
};

const handleNetworkChange = () => {
  setNetworkMode(networkSelect.value);
  showToast(`Mode koneksi: ${NETWORK_MODES[networkSelect.value].label}`, 'info');
};

const handleReload = () => {
  const isConfirmed = window.confirm(
    'Muat ulang akan mengganti semua data dengan data contoh dari server. Lanjutkan?',
  );
  if (!isConfirmed) return;

  exitEditMode();
  uiState.busyIds.clear();
  loadData();
};

// Tema terang / gelap (Kernel design system). Default mengikuti setelan OS.
const getInitialTheme = () =>
  window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';

const applyTheme = (theme) => {
  document.documentElement.dataset.theme = theme;
  renderThemeToggle(themeButton, theme);
};

const handleThemeToggle = () => {
  const nextTheme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(nextTheme);
};


const init = () => {
  applyTheme(getInitialTheme());
  renderSelectOptions(tripForm.elements.category, CATEGORIES, 'Pilih kategori');
  renderSelectOptions(tripForm.elements.priority, PRIORITIES, 'Pilih prioritas');
  renderNetworkOptions(networkSelect, NETWORK_MODES, getNetworkMode());
  tripForm.elements.targetDate.min = addDaysFromToday(1);
  setFormMode(formElements);

  tripForm.addEventListener('submit', handleTripSubmit);
  tripForm.addEventListener('input', ({ target }) => {
    clearFieldError(tripForm, target.name);
    updateFormPreview();
  });
  cancelButton.addEventListener('click', exitEditMode);

  tripList.addEventListener('click', handleListClick);
  tripList.addEventListener('submit', handleDepositSubmit);

  searchInput.addEventListener('input', () => updateFilters({ search: searchInput.value }));
  statusFilter.addEventListener('change', ({ target }) => updateFilters({ status: target.value }));
  sortSelect.addEventListener('change', () => updateFilters({ sortBy: sortSelect.value }));

  networkSelect.addEventListener('change', handleNetworkChange);
  reloadButton.addEventListener('click', handleReload);
  themeButton.addEventListener('click', handleThemeToggle);

  loadData();
};

init();
