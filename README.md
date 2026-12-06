# 🧳 TabunganTrip

**Wujudkan liburan impianmu, satu setoran demi setoran.**

TabunganTrip adalah prototype aplikasi web interaktif untuk mencatat **target tabungan liburan**. Pengguna dapat menyimpan daftar destinasi impian beserta estimasi biaya, tabungan yang sudah terkumpul, dan target tanggal berangkat. Aplikasi lalu menghitung progres, sisa kebutuhan, dan **berapa yang perlu ditabung setiap bulan** agar liburan tercapai tepat waktu.

> Mini Project TPM BNCC Week 1 — **Ihsan, Kelompok 4**
> Dibuat dengan HTML, CSS, dan Vanilla JavaScript (ES Modules), tanpa framework.

---

## ✨ Fitur

| Fitur | Keterangan |
|---|---|
| Tambah destinasi | Form dengan input text, number, select, date, dan email, lengkap dengan label & validasi |
| Edit destinasi | Klik **Edit** pada kartu → form terisi otomatis → **Simpan Perubahan** |
| Hapus destinasi | Klik **Hapus** → konfirmasi → data dihapus |
| Setor tabungan | Klik **+ Setor** pada kartu untuk menambah jumlah tabungan |
| Kalkulasi otomatis | Progres (%), sisa kebutuhan, sisa hari, dan tabungan yang perlu disisihkan per bulan |
| Preview di form | Saat mengisi form, langsung tampil estimasi tabungan per bulan |
| Statistik ringkas | Jumlah destinasi, total target, total terkumpul, progres keseluruhan, target tercapai |
| Cari, filter, urutkan | Cari berdasarkan nama/lokasi, filter status, urutkan berdasarkan deadline/progres/prioritas/biaya |
| Simulasi server async | Loading data awal, delay saat simpan/hapus/setor, dan kegagalan acak yang ditangani `try...catch` |
| Mode koneksi | Pilih *Stabil*, *Normal* (20% gagal), atau *Buruk* (50% gagal) untuk menguji penanganan error |

---

## 🚀 Cara Menjalankan

Aplikasi memakai ES Modules, sehingga **harus dijalankan lewat local static server** (membuka `index.html` langsung via `file://` akan diblokir browser).

**Opsi 1 — VS Code Live Server (disarankan)**
1. Install ekstensi **Live Server** di VS Code.
2. Buka folder project ini.
3. Klik kanan `index.html` → **Open with Live Server**.

**Opsi 2 — Terminal (butuh Node.js)**
```bash
npm start
```
Perintah ini menjalankan `live-server` di `http://localhost:5500`.

---

## 📁 Struktur Folder

```
TPM_BE_MiniProject1_Ihsan_Kelompok4/
├── index.html            # Struktur halaman (form, toolbar, daftar, toast)
├── css/
│   └── style.css         # Styling (warna & ukuran di :root agar mudah diganti)
├── src/
│   ├── data/
│   │   └── state.js      # Data manager: state array of objects + CRUD + query + statistik
│   ├── utils/
│   │   ├── helpers.js    # Fungsi murni: format Rupiah, tanggal, kalkulasi, validasi
│   │   └── asyncSim.js   # Simulasi server: delay(), fake request, mode koneksi
│   ├── ui/
│   │   └── render.js     # Fungsi tampilan: render kartu, statistik, error, toast
│   └── app.js            # Entry point: event handler yang menghubungkan semua modul
├── .gitignore
├── package.json
└── README.md
```

### Pemisahan peran

```
 [User] ──event──▶ app.js ──validasi──▶ helpers.js
                     │
                     ├──await──▶ asyncSim.js   (delay + kemungkinan gagal)
                     │
                     ├──ubah data──▶ state.js  (array of objects, tanpa DOM)
                     │
                     └──tampilkan──▶ render.js (DOM, tanpa mengubah state)
```

- **`state.js`** tidak pernah menyentuh DOM. Fungsinya selalu mengembalikan salinan data (`{ ...trip }`) agar state tidak diubah dari luar modul.
- **`render.js`** hanya menggambar data ke layar dan tidak mengubah state.
- **`app.js`** adalah satu-satunya modul yang menghubungkan keduanya.

---

## 🧠 Penerapan Syarat Proyek

### 1. Antarmuka & DOM
- **Form input**: `#trip-form` berisi `text`, `number`, `select`, `date`, dan `email`, masing-masing dengan `<label>` dan elemen pesan error (`.field-error`).
- **Validasi**: `validateTrip()` di `helpers.js` mengembalikan object error, lalu `showFieldErrors()` menampilkannya per field (border merah + pesan).
- **Render aman (anti DOM-based XSS)**: semua elemen dibuat dengan `document.createElement`, teks diisi lewat `textContent`, dan konten lama dibersihkan dengan `replaceChildren()`. **Tidak ada `innerHTML`** di seluruh project.
- **Event delegation**: satu listener `click` dan `submit` pada `#trip-list` menangani semua tombol di kartu.

### 2. JavaScript Modern
| Fitur | Contoh lokasi |
|---|---|
| Arrow function | Hampir semua fungsi, mis. `formatRupiah`, `calcProgress` |
| Template literal | `` `${days} hari lagi` ``, pesan toast, `generateId()` |
| Destructuring | `readTripForm()`, `createTripCard()`, `validateTrip({ ... })`, `renderStats(container, { count, ... })` |
| Spread operator | `{ ...trips[index], ...changes }` di `updateTrip`, `[...filtered].sort()`, `uiState.filters = { ...filters, ...changes }` |
| Optional chaining / nullish | `actions[button.dataset.action]?.()`, `SORTERS[sortBy] ?? SORTERS.deadline` |

### 3. Array Methods
| Method | Dipakai untuk |
|---|---|
| `push` | Menambah destinasi baru (`addTrip`) |
| `map` | Menyalin data, membuat kartu dari array (`trips.map(createTripCard)`) |
| `filter` | Menghapus destinasi (`deleteTrip`), pencarian & filter status (`queryTrips`) |
| `find` | Mencari destinasi berdasarkan id (`getTripById`, `addSaving`) |
| `findIndex` | Menentukan posisi destinasi yang diedit (`updateTrip`) |
| `forEach` | Menghitung statistik (`getStats`), menampilkan error per field |
| `some` | Mencocokkan kata kunci ke nama atau lokasi |

### 4. Simulasi Asynchronous (`asyncSim.js`)
- `delay(ms)` membungkus `setTimeout` di dalam `Promise`.
- `simulateRequest()` menunggu delay lalu **resolve** (berhasil) atau **reject** (melempar `Error`) sesuai peluang gagal mode koneksi.
- Alur di `app.js`:

```js
setButtonLoading(submitButton, true, 'Menyimpan...');
try {
  const savedTrip = await saveTripRemote(data); // tunggu "server"
  addTrip(savedTrip);                           // state hanya berubah jika berhasil
  showToast('Berhasil ditambahkan.');
} catch (error) {
  showToast(error.message, 'error');            // state tidak berubah
} finally {
  setButtonLoading(submitButton, false);        // tombol aktif kembali
}
```

| Request | Delay | Gagal (Normal / Buruk) |
|---|---|---|
| `fetchInitialTrips` (muat data awal) | 1,5 detik | 0% / 50% |
| `saveTripRemote` (tambah & edit) | 0,9 detik | 20% / 50% |
| `deleteTripRemote` (hapus) | 0,7 detik | 20% / 50% |
| `depositRemote` (setor) | 0,7 detik | 20% / 50% |

Selama request berjalan, UI tetap responsif (**non-blocking**): spinner tampil, tombol dinonaktifkan, dan pengguna tetap bisa mencari/scroll.

> 💡 Untuk mencoba error saat memuat data: ubah **Simulasi koneksi** menjadi *Buruk*, lalu klik **↻ Muat ulang**.

---

## 🔮 Rencana Week 2

Fungsi di `asyncSim.js` dirancang dengan bentuk yang sama seperti request ke REST API. Nantinya cukup diganti dengan `fetch()` ke backend, contoh:

```js
export const saveTripRemote = async (trip) => {
  const response = await fetch('/api/trips', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(trip),
  });
  if (!response.ok) throw new Error('Gagal menyimpan destinasi.');
  return response.json();
};
```

Kode di `app.js`, `state.js`, dan `render.js` tidak perlu banyak berubah.
