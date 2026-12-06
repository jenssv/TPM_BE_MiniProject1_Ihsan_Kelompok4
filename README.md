# TabunganTrip

TabunganTrip adalah prototype aplikasi web interaktif untuk mencatat **target tabungan liburan**. Pengguna dapat menyimpan daftar destinasi impian beserta estimasi biaya, tabungan yang sudah terkumpul, dan target tanggal berangkat. Aplikasi lalu menghitung progres, sisa kebutuhan, dan **berapa yang perlu ditabung setiap bulan** agar liburan tercapai tepat waktu.

> Mini Project TPM BNCC Week 1

---

## Fitur

| Fitur | Keterangan |
|---|---|
| Tambah destinasi | Form dengan input text, number, select, date, dan email, lengkap dengan label & validasi |
| Edit destinasi | Klik **Edit** pada kartu → form terisi otomatis → **Simpan perubahan** |
| Hapus destinasi | Klik **Hapus** → konfirmasi → data dihapus |
| Setor tabungan | Klik **Setor** pada kartu untuk menambah jumlah tabungan |
| Kalkulasi otomatis | Progres (%), sisa kebutuhan, sisa hari, dan tabungan yang perlu disisihkan per bulan |
| Preview di form | Saat mengisi form, langsung tampil estimasi tabungan per bulan |
| Statistik ringkas | Jumlah destinasi, total target, total terkumpul, progres keseluruhan, target tercapai |
| Cari, filter, urutkan | Cari berdasarkan nama/lokasi, filter status, urutkan berdasarkan deadline/progres/prioritas/biaya |
| Simulasi server async | Loading data awal, delay saat simpan/hapus/setor, dan kegagalan acak yang ditangani `try...catch` |
| Mode koneksi | Pilih *Stabil*, *Normal* (20% gagal), atau *Buruk* (50% gagal) untuk menguji penanganan error |
| Tema terang & gelap | Mengikuti setelan OS, bisa diganti lewat tombol **Tema gelap / Tema terang** |

### Desain: gaya ala Apple

- **Font sistem**: SF Pro otomatis di macOS/iOS, Inter sebagai cadangan di Windows/Android.
- **Header kaca buram** (`backdrop-filter`) yang menempel di atas, hero dengan judul besar.
- **Kartu** putih bersudut besar dengan bayangan halus dan efek naik saat hover.
- **Cincin progres** (SVG, dibuat dengan `createElementNS`) di setiap kartu.
- **Segmented control** untuk filter status (radio button yang ditata seperti kontrol iOS).
- **Tombol pil**, info kartu bergaya *inset grouped list*, dan toast pil di bagian atas.
- **Tema terang & gelap** dengan palet warna sistem Apple (biru, hijau, oranye, merah).

Semua token warna, radius, dan bayangan ada di bagian `:root` pada `css/style.css`.

---

## Cara Menjalankan

Aplikasi memakai ES Modules, sehingga **harus dijalankan lewat local static server** (menjalankan `index.html` langsung via `file://` akan diblokir browser).

**Opsi 1 - VS Code Live Server (suggested)**
1. Install ekstensi **Live Server** di VS Code.
2. Buka folder project ini.
3. Klik kanan `index.html` → **Open with Live Server**.

**Opsi 2 - Terminal (butuh Node.js)**
```bash
npm start
```
Perintah ini menjalankan `live-server` di `http://localhost:5500`.