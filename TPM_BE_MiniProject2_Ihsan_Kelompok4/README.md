# TabunganTrip - REST API

TabunganTrip adalah prototype aplikasi web interaktif untuk mencatat target tabungan liburan. Pengguna dapat menyimpan daftar destinasi impian beserta estimasi biaya, tabungan yang sudah terkumpul, dan target tanggal berangkat. Aplikasi lalu menghitung progres, sisa kebutuhan, dan berapa yang perlu ditabung setiap bulan agar liburan tercapai tepat waktu.

---

## Teknologi

| Bagian | Teknologi |
|---|---|
| Runtime | Node.js 20+ (ES Modules) |
| Web framework | Express.js 5 |
| Database | MySQL 8 / MariaDB (XAMPP) |
| ORM | Prisma 6 |
| Middleware | `cors`, `express.json`, validator & error handler |
| Frontend | HTML, CSS, Vanilla JavaScript (ES Modules) |
| Pengujian API | Postman (`postman_collection.json`) |

---

## Cara Menjalankan

### 1. Install dependency

```bash
npm install
```

### 2. Prepare database & `.env`

1. Nyalakan MySQL (MySQL 8 atau MySQL di XAMPP Control Panel).
2. Copy `.env.example` menjadi `.env`, lalu sesuaikan `DATABASE_URL`:

```env
# MySQL dengan password
DATABASE_URL="mysql://root:PASSWORD_ANDA@localhost:3306/tabungantrip"

# MySQL XAMPP (root tanpa password)
DATABASE_URL="mysql://root:@localhost:3306/tabungantrip"
```

Database `tabungantrip` dibuat otomatis oleh Prisma saat migrasi.

### 3. Migrasi & seed

```bash
npx prisma migrate deploy   # membuat tabel dari prisma/migrations
npm run db:seed             # mengisi 5 kategori + 24 destinasi
```

> `npx prisma migrate dev` juga bisa digunakan untuk mengosongkan lalu mengisi ulang database: `npm run db:reset`.

### 4. Run server server

```bash
npm run dev     # dengan nodemon (auto-restart)
# atau
npm start
```

- REST API: `http://localhost:3000/api`
- Frontend: `http://localhost:3000`

Frontend juga bisa dibuka dengan **VS Code Live Server** dari folder `client/` (`http://localhost:5500`).

---

## Endpoint REST API

Base URL: `http://localhost:3000/api`

### Categories

| Method | Endpoint | Keterangan | Success ID |
|---|---|---|---|
| GET | `/categories` | Semua kategori + jumlah trip (`_count`). Tambahkan `?includeTrips=true` untuk menyertakan relasi trips | 200 |
| GET | `/categories/:id` | Detail kategori beserta daftar trip-nya | 200 |
| POST | `/categories` | Membuat kategori (`prisma.category.create`) | 201 |
| PUT | `/categories/:id` | Mengganti data kategori | 200 |
| PATCH | `/categories/:id` | Mengubah sebagian field | 200 |
| DELETE | `/categories/:id` | Menghapus kategori (ditolak 400 jika masih dipakai) | 204 |

### Trips

| Method | Endpoint | Keterangan | Success ID |
|---|---|---|---|
| GET | `/trips` | Semua trip + relasi `category` (include). Query: `search`, `categoryId`, `sort` (`targetDate`, `targetCost`, `saved`, `createdAt`, `destination`), `order` (`asc`/`desc`) | 200 |
| GET | `/trips/:id` | Detail trip | 200 |
| POST | `/trips` | Membuat trip (`prisma.trip.create`) | 201 |
| PUT | `/trips/:id` | Mengganti seluruh data trip (`prisma.trip.update`) | 200 |
| PATCH | `/trips/:id` | Mengubah sebagian field | 200 |
| DELETE | `/trips/:id` | Menghapus trip (`prisma.trip.delete`) | 204 |
| POST | `/trips/:id/deposits` | Menambah tabungan (`saved: { increment }`) | 200 |

### Contoh body `POST /trips`

```json
{
  "destination": "Road trip Lombok",
  "location": "NTB, Indonesia",
  "categoryId": 1,
  "targetCost": 5000000,
  "saved": 1000000,
  "targetDate": "2027-08-17",
  "priority": "tinggi",
  "email": "nama@mail.com"
}
```

---

## Format Response & Error Handling

Semua response memakai format yang sama:

```json
// Sukses
{ "success": true, "message": "Destinasi \"Road trip Lombok\" berhasil ditambahkan.", "data": { "...": "..." } }

// Gagal validasi (400)
{
  "success": false,
  "message": "Validasi data destinasi gagal.",
  "errors": {
    "targetCost": "Estimasi biaya minimal Rp100.000.",
    "targetDate": "Tanggal target harus setelah hari ini."
  }
}
```

| Status | Kapan |
|---|---|
| 200 OK | GET, PUT, PATCH, setoran berhasil |
| 201 Created | POST data baru berhasil |
| 204 No Content | DELETE berhasil (tanpa body) |
| 400 Bad Request | Validasi gagal, JSON rusak, id bukan angka, kategori tidak ada, nama kategori kembar, kategori masih dipakai |
| 404 Not Found | Data dengan id tersebut tidak ada, atau endpoint tidak terdaftar |
| 500 Internal Server Error | Error tak terduga / database tidak bisa dihubungi |

Error handling flow:

1. `validator.js` memeriksa body dan parameter. Jika tidak valid, ia melempar `AppError` 400 beserta pesan per field.
2. Setiap controller memakai `try...catch` dan meneruskan error dengan `next(error)`.
3. `errorHandler.js` (middleware global) mengubah error menjadi response JSON:
   - `AppError` memakai status miliknya.
   - Error Prisma: `P2025` menjadi 404, `P2002` (unique) dan `P2003` (foreign key) menjadi 400.
   - JSON rusak menjadi 400, sisanya 500.


