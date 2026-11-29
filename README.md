# Tapamajuma Student API (NestJS)

Backend API eksklusif untuk aplikasi mobile siswa (Flutter) **Tapamajuma**. Proyek ini merupakan hasil migrasi dari *monolith* Laravel (khusus domain siswa) menjadi **NestJS Modular Monolith** dengan arsitektur **Multi-Tenant (Database-per-School)**.

---

## 🚀 Tech Stack

- **Framework:** NestJS (TypeScript)
- **ORM:** Prisma
- **Database:** MySQL / TiDB Cloud (Port 4000)
- **Auth:** JWT (Passport) + Bcrypt
- **API Docs:** Swagger (OpenAPI)
- **Lainnya:** Dayjs (Timezone WIB), Helmet (Security), Throttler (Rate Limit)

---

## 🏗️ Arsitektur Multi-Tenant

Sistem ini menggunakan **satu aplikasi** yang melayani **banyak database sekolah**:

1. **Central DB:** Menyimpan data `schools` (termasuk kredensial DB terenkripsi) dan `global_announcements`.
2. **Tenant DB:** Menyimpan data operasional per sekolah (users, aktivitas, ujian, galeri, dll).
3. **Dynamic Connection:** `TenantPrismaService` akan mendekripsi `schools.db_password` menggunakan `APP_KEY` (format Laravel Crypt), lalu membuat koneksi *on-the-fly* berdasarkan header `X-Tenant-Slug` yang dikirim oleh aplikasi mobile.

---

## ⚙️ Persyaratan Sistem

- **Node.js:** v18 atau lebih baru
- **Package Manager:** NPM
- **Database:** MySQL lokal (untuk development) atau akses ke TiDB Cloud

---

## 🛠️ Setup & Instalasi

### 1. Clone & Install Dependensi
```bash
git clone <url-repo-anda>
cd std-api
npm install
```

### 2. Konfigurasi Environment (`.env`)
Buat file `.env` di root direktori dan isi dengan variabel berikut:

```env
# App
NODE_ENV=development
PORT=3000
FRONTEND_URL=http://localhost:3000

# Database Central (Wajib)
CENTRAL_DATABASE_URL="mysql://root:password@127.0.0.1:3306/tapamajuma_central"

# Port Database Tenant (Opsional, default 3306)
TENANT_DB_PORT=3307

# Laravel APP_KEY (Wajib sama persis dengan Laravel Central untuk dekripsi db_password)
APP_KEY="base64:ln17Djy0oxJLfp7DJasdfvgasdasdaoa42bSWeHgXdW..."

# JWT Auth
JWT_SECRET="generate-random-string-disini"
JWT_EXPIRES_IN="7d"

# AI Integration (Opsional)
GEMINI_API_KEY="AIzaSy..."

# File Storage (Opsional)
FILESYSTEM_DISK="r2"
R2_BUCKET="tapamajuma-bucket"
```

### 3. Generate Prisma Client
Karena proyek ini menggunakan dua skema (Central dan Tenant), jalankan perintah berikut:

```bash
npm run prisma:generate
```

### 4. Jalankan Server
```bash
# Mode development (hot-reload)
npm run start:dev

# Mode production
npm run build
npm run start:prod
```

---

## 🗄️ Aturan Emas Prisma (PENTING!)

> **PERINGATAN:** Repo ini hanya dapat melakukan pull, Laravel tetap menjadi pemilik tunggal DDL (*migrations*). NestJS **DILARANG KERAS** melakukan `prisma migrate` atau `prisma db push`.

Jika terdapat perubahan skema dari sisi Laravel (misalnya penambahan kolom baru), ikuti langkah-langkah berikut:

1. Tarik perubahan skema dari database:
   ```bash
   npx prisma db pull --schema prisma/tenant/schema.prisma
   ```
2. Rapikan anotasi `@map` atau `@@map` jika ada yang terlewat (contoh: `targetRole String @map("target_role")`).
3. Generate ulang Prisma Client:
   ```bash
   npm run prisma:generate
   ```
4. **Catatan Pengguna Windows:** Pastikan untuk mematikan server (`Ctrl + C`) terlebih dahulu sebelum menjalankan `prisma generate` untuk menghindari error `EPERM: operation not permitted`.

---

## 📚 Dokumentasi API (Swagger)

Saat server berjalan pada mode `development`, Swagger UI dapat diakses melalui:  
👉 **http://localhost:3000/docs**

*(Catatan: Swagger otomatis dinonaktifkan saat `NODE_ENV=production` demi keamanan).*

### Daftar Endpoint Utama
- **Auth:** `/api/login`, `/api/auth/me`, `/api/logout`
- **Dashboard:** `/api/dashboard`, `/api/summary`, `/api/notifications`
- **Aktivitas:** `/api/activities` *(Maksimal 3/hari, anti race-condition)*
- **Kuis:** `/api/quiz/*` *(Anti-leak `correct_key`)*
- **Refleksi & Galeri:** `/api/reflections/*`, `/api/galleries/*`
- **CBT:** `/api/cbt/*` *(Shuffle soal, auto-submit)*
- **Pendukung:** `/api/certificates`, `/api/generate-content` (AI), dll.

> **Autentikasi Header:** Semua endpoint (kecuali *Login* & *Public*) wajib menyertakan `Authorization: Bearer <token>` dan header `X-Tenant-Slug` (contoh: `dev` atau `smpn1siborongborong`).

---

## 🛡️ Fitur Keamanan (Hardening)

1. **Rate Limiting:** Maksimal 100 request/menit per IP (khusus endpoint login dibatasi 5 request/menit).
2. **Global Exception Filter:** Mencegah kebocoran *stack trace* database ke sisi *client*.
3. **Helmet:** Menyembunyikan header HTTP sensitif dari server.
4. **Whitelist Validation:** Otomatis membuang properti *payload* asing yang tidak dideklarasikan di dalam DTO.
5. **Pessimistic Lock:** Menggunakan `FOR UPDATE` pada transaksi harian agar batas kuota tidak dapat ditembus secara bersamaan (*race condition*).

---

## 🧪 CI / Pre-Deploy Check

Sebelum melakukan *deploy* atau *push* ke *branch* utama, **WAJIB** menjalankan perintah berikut:

```bash
npm run ci:check
```

Perintah ini akan memvalidasi skema Prisma, men-generate *client*, dan melakukan *build* TypeScript. Jika ditemukan satu saja error, proses *deploy* harus dibatalkan.

---

## 📁 Struktur Folder

```text
src/
├── auth/               # Login, JWT, Guard
├── common/             # Filters, Guards (SEB, ActiveStudent), Utils (Crypto)
├── prisma/             # CentralPrismaService & TenantPrismaService (Multi-tenant)
├── dashboard/          # Summary, XP, Notifications
├── activities/         # Daily activities & XP logic
├── quizzes/            # Soal latihan & Anti-leak
├── reflections/        # Peer-feedback
├── galleries/          # Upload karya & Share token
├── cbt/                # Ujian (Shuffle, Timer, Session)
├── certificates/       # Sertifikat siswa
├── activity-logs/      # Rekap & Riwayat
├── ai/                 # Integrasi Gemini API
└── public/             # Endpoint tanpa login (Classes, Verify Cert)
```

---

Dibuat dengan ❤️ untuk memajukan pendidikan di Tapanuli Utara.