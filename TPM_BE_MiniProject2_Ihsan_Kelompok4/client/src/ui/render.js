// render.js
// Semua fungsi tampilan (DOM rendering). Hanya menerima data dan
// menggambarnya ke layar - tidak mengubah state.
// Seluruh teks dari user dimasukkan via textContent / setAttribute,
// TIDAK memakai innerHTML, untuk mencegah DOM-based XSS.

import { PRIORITIES } from '../data/state.js';
import {
  formatRupiah,
  formatDate,
  describeDaysLeft,
  calcProgress,
  calcRemaining,
  calcMonthlyNeeded,
  getTripStatus,
} from '../utils/helpers.js';

const STATUS_LABELS = {
  berjalan: 'Sedang menabung',
  tercapai: 'Target tercapai · siap berangkat',
  terlambat: 'Lewat tanggal target',
};

const el = (tag, { className, text, attrs = {} } = {}, children = []) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
  children.forEach((child) => child && node.append(child));
  return node;
};


const SVG_NS = 'http://www.w3.org/2000/svg';
const RING_RADIUS = 26;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const svgEl = (tag, attrs = {}) => {
  const node = document.createElementNS(SVG_NS, tag);
  Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, String(value)));
  return node;
};

const createProgressRing = (progress, status) => {
  const svg = svgEl('svg', { viewBox: '0 0 64 64', class: 'ring__svg', 'aria-hidden': 'true' });
  svg.append(svgEl('circle', { cx: 32, cy: 32, r: RING_RADIUS, class: 'ring__track' }));

  if (progress > 0) {
    svg.append(
      svgEl('circle', {
        cx: 32,
        cy: 32,
        r: RING_RADIUS,
        class: `ring__fill ring__fill--${status}`,
        'stroke-dasharray': RING_CIRCUMFERENCE.toFixed(2),
        'stroke-dashoffset': (RING_CIRCUMFERENCE * (1 - progress / 100)).toFixed(2),
      }),
    );
  }

  return el(
    'div',
    {
      className: 'ring',
      attrs: {
        role: 'progressbar',
        'aria-valuemin': '0',
        'aria-valuemax': '100',
        'aria-valuenow': String(progress),
        'aria-label': 'Progres tabungan',
      },
    },
    [svg, el('span', { className: 'ring__label', text: `${progress}%` })],
  );
};

const createMetaItem = (label, value, modifier = '') =>
  el('div', { className: `trip-meta__item ${modifier}`.trim() }, [
    el('dt', { text: label }),
    el('dd', { text: value }),
  ]);

const createDepositForm = (id, isBusy) => {
  const inputId = `deposit-${id}`;
  const input = el('input', {
    className: 'input input--sm',
    attrs: {
      id: inputId,
      name: 'amount',
      type: 'number',
      min: '1',
      step: '1000',
      placeholder: 'Contoh: 250000',
      'aria-describedby': `${inputId}-error`,
    },
  });
  if (isBusy) input.disabled = true;

  const submitButton = el('button', {
    className: 'btn btn--secondary btn--sm',
    text: isBusy ? 'Memproses...' : 'Setor',
    attrs: { type: 'submit' },
  });
  if (isBusy) submitButton.disabled = true;

  const form = el('form', { className: 'deposit-form', attrs: { 'data-id': id, novalidate: '' } }, [
    el('label', { className: 'deposit-form__label', text: 'Jumlah setoran (Rp)', attrs: { for: inputId } }),
    el('div', { className: 'deposit-form__row' }, [input, submitButton]),
    el('p', { className: 'field-error', attrs: { id: `${inputId}-error`, 'aria-live': 'polite' } }),
  ]);
  form.hidden = true;
  return form;
};

const createActionButton = (action, label, variant, isBusy) => {
  const button = el('button', {
    className: `btn btn--${variant} btn--sm`,
    text: label,
    attrs: { type: 'button', 'data-action': action },
  });
  if (isBusy) button.disabled = true;
  return button;
};

export const createTripCard = (trip, isBusy = false) => {
  const { id, destination, location, category, targetCost, saved, targetDate, priority, email } = trip;
  // category berasal dari relasi Prisma (include): { id, name }
  const categoryLabel = category?.name ?? 'Tanpa kategori';
  const status = getTripStatus(trip);
  const progress = calcProgress(trip);

  const header = el('header', { className: 'trip-card__header' }, [
    el('div', { className: 'trip-card__heading' }, [
      el('div', { className: 'trip-card__badges' }, [
        el('span', { className: 'badge badge--category', text: categoryLabel }),
        el('span', {
          className: `badge badge--priority-${priority}`,
          text: `Prioritas ${PRIORITIES[priority]?.label ?? priority}`,
        }),
      ]),
      el('h3', { className: 'trip-card__title', text: destination }),
      el('p', { className: 'trip-card__location', text: location }),
    ]),
    createProgressRing(progress, status),
  ]);

  const amountRow = el('div', { className: 'trip-card__amount' }, [
    el('span', { className: 'trip-card__saved', text: formatRupiah(saved) }),
    el('span', { className: 'trip-card__target', text: `dari ${formatRupiah(targetCost)}` }),
  ]);

  const meta = el('dl', { className: 'trip-meta' }, [
    createMetaItem('Target berangkat', `${formatDate(targetDate)} · ${describeDaysLeft(targetDate)}`,
      status === 'terlambat' ? 'trip-meta__item--warning' : ''),
    createMetaItem('Sisa kebutuhan', formatRupiah(calcRemaining(trip))),
    createMetaItem(
      status === 'terlambat' ? 'Kekurangan' : 'Perlu ditabung',
      status === 'tercapai' ? '—' : status === 'terlambat'
        ? formatRupiah(calcMonthlyNeeded(trip))
        : `${formatRupiah(calcMonthlyNeeded(trip))} / bulan`,
    ),
  ]);
  if (email) meta.append(createMetaItem('Email pengingat', email));

  const statusBanner = el('p', {
    className: `trip-card__status trip-card__status--${status}`,
    text: STATUS_LABELS[status],
  });

  const actions = el('div', { className: 'trip-card__actions' }, [
    status !== 'tercapai' ? createActionButton('toggle-deposit', 'Setor', 'secondary', isBusy) : null,
    createActionButton('edit', 'Edit', 'ghost', isBusy),
    createActionButton('delete', 'Hapus', 'danger', isBusy),
  ]);

  const card = el(
    'article',
    { className: `trip-card trip-card--${status}${isBusy ? ' is-busy' : ''}`, attrs: { 'data-id': id } },
    [header, amountRow, statusBanner, meta, actions],
  );

  if (status !== 'tercapai') card.append(createDepositForm(id, isBusy));
  if (isBusy) card.setAttribute('aria-busy', 'true');

  return card;
};


export const renderTripList = (container, trips, { busyIds = new Set(), hasAnyData = true } = {}) => {
  if (trips.length === 0) {
    const message = hasAnyData
      ? 'Tidak ada destinasi yang cocok dengan pencarian / filter.'
      : 'Belum ada destinasi impian. Tambahkan lewat form di samping.';
    container.replaceChildren(
      el('div', { className: 'empty-state' }, [
        el('p', { text: message }),
      ]),
    );
    return;
  }

  container.replaceChildren(...trips.map((trip) => createTripCard(trip, busyIds.has(trip.id))));
};

export const renderResultCount = (element, shown, total) => {
  element.textContent = shown === total ? `${total} destinasi` : `Menampilkan ${shown} dari ${total} destinasi`;
};

export const renderStats = (container, { count, totalTarget, totalSaved, achieved, progress }) => {
  const createStat = (label, value, modifier = '') =>
    el('div', { className: `stat ${modifier}`.trim() }, [
      el('p', { className: 'stat__label', text: label }),
      el('p', { className: 'stat__value', text: value }),
    ]);

  container.replaceChildren(
    createStat('Destinasi impian', String(count)),
    createStat('Total target', formatRupiah(totalTarget)),
    createStat('Total terkumpul', formatRupiah(totalSaved), 'stat--accent'),
    createStat('Progres keseluruhan', `${progress}%`),
    createStat('Target tercapai', `${achieved} / ${count}`),
  );
};

export const showLoadingState = (container, message) => {
  container.replaceChildren(
    el('div', { className: 'loading-state', attrs: { role: 'status' } }, [
      el('span', { className: 'spinner', attrs: { 'aria-hidden': 'true' } }),
      el('p', { text: message }),
    ]),
  );
};

export const showErrorState = (container, message, onRetry) => {
  const retryButton = el('button', { className: 'btn btn--primary', text: 'Coba lagi', attrs: { type: 'button' } });
  retryButton.addEventListener('click', onRetry);

  container.replaceChildren(
    el('div', { className: 'error-state', attrs: { role: 'alert' } }, [
      el('p', { text: message }),
      retryButton,
    ]),
  );
};

// Indikator koneksi ke backend: 'connecting' | 'online' | 'offline'
const API_STATUS_LABELS = {
  connecting: 'Menghubungkan...',
  online: 'Server terhubung',
  offline: 'Server offline',
};

export const renderApiStatus = (element, status) => {
  element.textContent = API_STATUS_LABELS[status] ?? status;
  element.dataset.status = status;
};

// options: array of { value, label }
export const renderSelectOptions = (select, options, placeholder) => {
  const currentValue = select.value;
  const placeholderOption = el('option', { text: placeholder, attrs: { value: '' } });
  const optionElements = options.map(({ value, label }) =>
    el('option', { text: label, attrs: { value: String(value) } }),
  );
  select.replaceChildren(placeholderOption, ...optionElements);
  select.value = currentValue;
};


export const showFieldErrors = (form, errors) => {
  Array.from(form.elements).forEach((field) => {
    if (!field.name) return;
    const message = errors[field.name] ?? '';
    const errorElement = form.querySelector(`#error-${field.name}`);
    if (errorElement) errorElement.textContent = message;
    field.classList.toggle('is-invalid', Boolean(message));
    field.setAttribute('aria-invalid', String(Boolean(message)));
  });
};

export const clearFieldError = (form, fieldName) => {
  const field = form.elements[fieldName];
  const errorElement = form.querySelector(`#error-${fieldName}`);
  if (errorElement) errorElement.textContent = '';
  if (field) {
    field.classList.remove('is-invalid');
    field.setAttribute('aria-invalid', 'false');
  }
};

export const fillTripForm = (form, trip) => {
  Object.entries(trip).forEach(([key, value]) => {
    const field = form.elements[key];
    if (field) field.value = value;
  });
};

export const setFormMode = ({ title, submitButton, cancelButton, form }, editingName = null) => {
  const isEditing = editingName !== null;
  title.textContent = isEditing ? `Edit: ${editingName}` : 'Tambah destinasi';
  submitButton.textContent = isEditing ? 'Simpan perubahan' : 'Simpan destinasi';
  submitButton.dataset.label = submitButton.textContent;
  cancelButton.hidden = !isEditing;
  form.classList.toggle('is-editing', isEditing);
};

export const setButtonLoading = (button, isLoading, loadingText = 'Memproses...') => {
  if (isLoading) {
    button.dataset.label = button.textContent;
    button.textContent = loadingText;
  } else if (button.dataset.label) {
    button.textContent = button.dataset.label;
  }
  button.disabled = isLoading;
  button.classList.toggle('is-loading', isLoading);
};

export const renderFormPreview = (element, message) => {
  element.textContent = message;
  element.hidden = !message;
};

export const renderThemeToggle = (button, theme) => {
  const isDark = theme === 'dark';
  button.textContent = isDark ? 'Tema terang' : 'Tema gelap';
  button.setAttribute('aria-pressed', String(isDark));
};


export const showToast = (message, type = 'success', duration = 3500) => {
  const container = document.querySelector('#toast-container');
  const toast = el('div', { className: `toast toast--${type}`, text: message, attrs: { role: 'status' } });
  container.append(toast);

  setTimeout(() => {
    toast.classList.add('toast--leaving');
    toast.addEventListener('animationend', () => toast.remove(), { once: true });
  }, duration);
};
