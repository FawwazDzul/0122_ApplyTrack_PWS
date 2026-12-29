# ApplyTrack — REST API Backend (PWS 2026)

> **Backend REST API Node.js + Express.js + PostgreSQL (Supabase) + Sequelize ORM untuk Aplikasi Manajemen dan Pelacakan Lamaran Magang Mahasiswa (ApplyTrack) beserta Asisten Interaktif ApplyBot.**

---

## Identitas Mahasiswa & Mata Kuliah

| Informasi | Keterangan |
| :--- | :--- |
| **Nama Lengkap** | Muhammad Fawwaz Naufal Dzulfikar |
| **NIM** | 20240140122 |
| **Program Studi** | Teknologi Informasi, Universitas Muhammadiyah Yogyakarta |
| **Mata Kuliah** | Pengembangan Web Service (`PWS-TI503-20261`) — Final Project 2026 |
| **Repositori GitHub** | [FawwazDzul/0122_ApplyTrack_PWS](https://github.com/FawwazDzul/0122_ApplyTrack_PWS) |
| **Database Cloud** | Supabase PostgreSQL (`applytrack-pws`, region `ap-southeast-1`) |
| **URL Deployment (Vercel)** | [https://0122-applytrack-pws.vercel.app](https://0122-applytrack-pws.vercel.app) |
| **Swagger UI** | [https://0122-applytrack-pws.vercel.app/api-docs](https://0122-applytrack-pws.vercel.app/api-docs) |
| **Web Chatbot UI (ApplyBot)** | [https://0122-applytrack-pws.vercel.app/chat](https://0122-applytrack-pws.vercel.app/chat) |
| **Diagram Arsitektur** | [ERD (Draw.io)](docs/erd-applytrack.drawio) · [Use Case (Draw.io)](docs/usecase-applytrack.drawio) |

---

## Arsitektur & Tech Stack

Proyek ini dibangun menggunakan arsitektur **Modular MVC** dengan pemisahan entry point `src/app.js` dan `src/server.js` agar kompatibel penuh dengan **Vercel Serverless Functions**.

- **Runtime & Framework:** Node.js + Express.js (`helmet`, `cors`, `morgan`)
- **Database & ORM:** PostgreSQL (Supabase Cloud) + Sequelize ORM (`sequelize`, `pg`, `pg-hstore`)
- **Keamanan & Autentikasi (Fase 3):** `bcrypt` password hashing, JWT Access Token (30 menit) & Refresh Token (7 hari, *single-use rotation* & *revocation* via PostgreSQL), serta Role-Based Access Control (`STUDENT` & `RECRUITER`)
- **File Storage (Fase 4):** Multer (`memoryStorage`) + Supabase Storage (Private Bucket) untuk CV & Portofolio PDF
- **Dokumentasi & Bonus Fitur (Fase 5):** Swagger / OpenAPI 3.0 (`/api-docs`) + **ApplyBot Chatbot** (Google Gemini API + *database-driven fallback*) beserta **Web Chatbot UI** (`/chat`)

### Struktur Direktori

```text
0122_ApplyTrack_PWS/
├── api/
│   └── index.js            # Vercel Serverless Function entry point (exports Express app)
├── public/                 # Portal Landing Page (/) & Web Chatbot UI (/chat)
├── src/
│   ├── config/             # Konfigurasi env, Sequelize PostgreSQL (Supabase), & OpenAPI spec
│   ├── controllers/        # Logika handler setiap endpoint REST API
│   ├── database/           # SQL migration, Sequelize sync.js, & demo seed.js
│   ├── middlewares/        # Auth Bearer JWT, Role RBAC, Multer PDF, Validasi, Error Handler
│   ├── models/             # 13 Model Sequelize & relasi terpusat (1:1, 1:N, M:N)
│   ├── routes/             # Pemetaan route Express modular
│   ├── scripts/            # End-to-End Smoke Test (lokal & Vercel)
│   ├── services/           # Business logic (Skill Matching, Supabase Storage, ApplyBot AI)
│   ├── utils/              # Helper JWT & Custom AppError
│   ├── validators/         # Skema validasi request (express-validator)
│   ├── app.js              # Konfigurasi instance Express (serverless-ready)
│   └── server.js           # Runner server lokal
├── vercel.json             # Konfigurasi routing & bundling Vercel Serverless
├── .env.example            # Template konfigurasi environment
├── .gitignore
├── package.json
└── README.md
```

---

## Cakupan Fitur Utama (Roadmap 5 CRUDS + Bonus Chatbot)

1. **Autentikasi & Otorisasi:** Register (`STUDENT`), Login (`STUDENT`/`RECRUITER`), Refresh Token Rotation, Logout Revocation, dan kepemilikan data (`403 Forbidden`).
2. **CRUDS #1 — Student Skills (`/api/me/skills` & `/api/skills`):** Manajemen skill mahasiswa dari katalog baku + pencarian/filter tingkat penguasaan.
3. **CRUDS #2 — Vacancies & Non-AI Skill Matching (`/api/vacancies`):** Manajemen lowongan oleh Recruiter, pencarian/filter lowongan aktif, dan kalkulasi kecocokan skill deterministik.
4. **CRUDS #3 — Documents PDF (`/api/documents`):** Unggah/kelola CV & Portofolio PDF privat (`<= 10 MB`) dengan proteksi *immutable snapshot*.
5. **CRUDS #4 — Applications, Status History & Reviews (`/api/applications`):** Draft, submit, withdraw, pembaruan status seleksi + audit trail riwayat status & ulasan Recruiter.
6. **CRUDS #5 — Interviews (`/api/interviews`):** Penjadwalan, pencarian, pembaruan, dan pembatalan jadwal wawancara.
7. **Fitur Bonus — ApplyBot Chatbot & Web UI (`/api/chat` & `/chat`):** Asisten karier & pelacakan magang berbasis konteks database ApplyTrack dengan antarmuka web responsif.

---

## Cara Menjalankan di Lokal

1. **Clone repositori & instal dependensi:**
   ```bash
   git clone https://github.com/FawwazDzul/0122_ApplyTrack_PWS.git
   cd 0122_ApplyTrack_PWS
   npm install
   ```
2. **Salin template environment dan isi kredensial Supabase:**
   ```bash
   cp .env.example .env
   ```
   Sesuaikan `DATABASE_URL` dengan PostgreSQL Connection String dari proyek **Supabase** kamu (gunakan *Session/Transaction Pooler* dengan `DB_SSL=true`).
3. **Sinkronisasi skema & isi data demo (Supabase PostgreSQL):**
   ```bash
   npm run db:sync
   npm run db:seed
   ```
   *(Akun demo hasil seeder: `student@applytrack.test`, `student2@applytrack.test`, `recruiter@applytrack.test`, `recruiter2@applytrack.test` — kata sandi: `password123`.)*
4. **Jalankan server development:**
   ```bash
   npm run dev
   ```
5. **Uji endpoint & smoke test otomatis:**
   ```bash
   npm run test:smoke
   # Atau uji ke URL deployment Vercel:
   # BASE_URL=https://<project-anda>.vercel.app npm run test:smoke
   ```

---

## Panduan Deployment ke Vercel & Pengujian Online

1. Buka [Vercel Dashboard](https://vercel.com/new) → **Import Git Repository** → pilih `FawwazDzul/0122_ApplyTrack_PWS`.
2. Tambahkan **Environment Variables** berikut pada pengaturan proyek Vercel:
   - `NODE_ENV` = `production`
   - `DATABASE_URL` = *(URI Transaction/Session Pooler dari Supabase Dashboard proyek `applytrack-pws` → tombol Connect)*
   - `DB_SSL` = `true`
   - `JWT_ACCESS_SECRET` = *(string acak kuat minimal 32 karakter)*
   - `JWT_REFRESH_SECRET` = *(string acak kuat minimal 32 karakter berbeda)*
   - `SUPABASE_URL` = `https://xvjxudezdxemdqkbigmi.supabase.co`
   - `SUPABASE_SERVICE_ROLE_KEY` = *(dari Supabase Project Settings → API Keys)*
   - `SUPABASE_STORAGE_BUCKET` = `applytrack-documents`
   - `GEMINI_API_KEY` = *(API key Google Gemini untuk ApplyBot)*
   - `GEMINI_MODEL` = `gemini-3.5-flash-lite`
3. Klik **Deploy**. Setelah online, verifikasi 4 halaman utama:
   - **`/`** — Portal ApplyTrack API (cek badge `API ONLINE` & `PostgreSQL: Terhubung (Supabase)`).
   - **`/api-docs`** — Swagger UI: uji `POST /api/login` (`student@applytrack.test` / `password123`), klik **Authorize**, tempel `access_token`, lalu uji seluruh endpoint 5 CRUDS.
   - **`/chat`** — Web Chatbot UI **ApplyBot**: uji mode tamu & klik **Isi Demo Student** → **Masuk Mode Personal** untuk menanyakan status lamaran dan rekomendasi lowongan.
   - **`/api/health`** — Verifikasi JSON status server & koneksi database.

---

## Skema Database & Relasi Sequelize (13 Tabel PostgreSQL)

- **One-to-One (1:1):** `users` ↔ `companies` (`recruiter_id`), `applications` ↔ `interviews`, `applications` ↔ `application_reviews`
- **One-to-Many (1:N):** `users` → `refresh_tokens`, `documents`, `applications`, `application_reviews`, `application_status_histories`, `chat_messages`; `companies` → `vacancies`; `vacancies` → `applications`; `documents` → `applications` (CV & Portofolio); `applications` → `application_status_histories`
- **Many-to-Many (M:N):** `users` ↔ `skills` (via `student_skills` + `proficiency_level`), `vacancies` ↔ `skills` (via `vacancy_skills`)

---

## Endpoint Aktif Saat Ini

| Metode | Endpoint | Autentikasi | Keterangan |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Publik | Portal Landing Page ApplyTrack API + live status `/api/health` |
| `GET` | `/chat` | Publik / Optional Bearer | Tampilan Web Chatbot UI **ApplyBot** responsif (mode tamu & mode personal) |
| `GET` | `/api-docs` | Publik | Dokumentasi interaktif **Swagger UI (OpenAPI 3.0)** + tombol Authorize Bearer |
| `GET` | `/api-docs.json` | Publik | Spesifikasi mentah OpenAPI 3.0 JSON |
| `GET` | `/api/health` | Publik | Cek status server, uptime, dan konektivitas PostgreSQL (Sequelize) |
| `POST` | `/api/register` | Publik | Registrasi akun `STUDENT` (`bcryptjs`, menolak injeksi `role`) |
| `POST` | `/api/login` | Publik | Login `STUDENT`/`RECRUITER` → `access_token` (30m) + `refresh_token` (7h) |
| `POST` | `/api/refresh` | `refresh_token` | Rotasi *refresh token* single-use (+ deteksi reuse) & terbitkan token baru |
| `POST` | `/api/logout` | `Bearer access_token` | Cabut (*revoke*) *refresh token* di PostgreSQL |
| `GET / PUT` | `/api/me` | `Bearer` (`PUT`: `STUDENT`) | Lihat & perbarui profil pribadi Student |
| `GET / PUT` | `/api/companies` | `Bearer` (`RECRUITER`) | Lihat & ubah profil perusahaan milik Recruiter (`403` lintas perusahaan) |
| `GET` | `/api/skills` | `Bearer` (Shared) | Cari katalog master `skills` berdasarkan nama/kategori |
| `GET / POST / PUT / DELETE` | `/api/me/skills` | `Bearer` (`STUDENT`) | **CRUDS #1** Skill Student + search/filter (`q`, `category`, `proficiency_level`) |
| `GET / POST / PUT / DELETE` | `/api/vacancies` | `Bearer` (Tulis: `RECRUITER`) | **CRUDS #2** Lowongan, search/filter, arsip `CLOSED`, & *Non-AI Skill Matching* |
| `GET / POST / PUT / DELETE` | `/api/documents` | `Bearer` (`STUDENT`) | **CRUDS #3** Dokumen PDF (`<= 10 MB`), Supabase Private Storage, & *immutable snapshot* |
| `GET` | `/api/documents/:id/download` | `Bearer` (Pemilik / Recruiter terkait) | Streaming unduh berkas PDF privat terotorisasi |
| `GET / POST / PUT / DELETE` | `/api/applications` | `Bearer` (Tulis: `STUDENT`) | **CRUDS #4** Lamaran & Draft + search/filter (`q`, `status`, `vacancy_id`) |
| `POST / PATCH / GET` | `/api/applications/:id/{submit,withdraw,status,histories}` | `Bearer` (RBAC) | Workflow state machine lamaran & audit trail kronologis |
| `GET / POST / PUT` | `/api/applications/:id/review` | `Bearer` (Tulis: `RECRUITER`) | Ulasan & penilaian (`cv_rating`, `skill_rating`, `portfolio_rating`, `comment`) |
| `GET / POST / PUT / DELETE` | `/api/interviews` | `Bearer` (Tulis: `RECRUITER`) | **CRUDS #5** Jadwal wawancara + search/filter (`q`, `status`, `from`, `to`) |
| `GET` | `/api/dashboard` | `Bearer` (Role-scoped) | Ringkasan statistik, wawancara mendatang, & rekomendasi top 3 lowongan |
| `POST` | `/api/chat` | Publik / Optional `Bearer` | Asisten **ApplyBot** berbasis Gemini API + konteks PostgreSQL & DB fallback |
| `GET / DELETE` | `/api/chat/history` | `Bearer` | Lihat & bersihkan riwayat percakapan ApplyBot milik akun yang login |

---

## Log Progres Pengembangan (Target 25+ Commit Bertahap)

| Fase | Target Commit | Ringkasan Pekerjaan | Status |
| :--- | :--- | :--- | :--- |
| **Fase 1** | Commit 1–3 | Inisialisasi Node.js/Express, struktur Modular MVC, `.gitignore`, `.env.example`, koneksi Sequelize PostgreSQL/Supabase, endpoint `/api/health`, dan `README.md` awal | **Selesai** |
| **Fase 2** | Commit 4–7 | Definisi Model Sequelize (11 tabel SRS + `refresh_tokens` + `chat_messages`), relasi 1:1 / 1:N / M:N, sinkronisasi DB & seeder demo | **Selesai** |
| **Fase 3** | Commit 8–11 | Modul Auth (`bcrypt`, JWT Access + Refresh Token rotation & revocation) + Middleware `authenticate` & `authorize` (RBAC) | **Selesai** |
| **Fase 4A** | Commit 12–16 | Profile, Company, **CRUDS #1** Student Skills, **CRUDS #2** Vacancies + Non-AI Skill Matching, **CRUDS #3** Documents PDF + Supabase Storage | **Selesai** |
| **Fase 4B** | Commit 17–21 | **CRUDS #4** Applications + Status History + Reviews, **CRUDS #5** Interviews, & Dashboard | **Selesai** |
| **Fase 5** | Commit 22–25 | Centralized Error Handling, ApplyBot Chatbot API & Web UI (`/chat`), serta Swagger UI (`/api-docs`) | **Selesai** |
| **Fase 6** | Commit 26–28 | Konfigurasi Vercel (`vercel.json` + `api/index.js`), migrasi & seed Supabase (`applytrack-pws`), smoke test E2E, dan finalisasi `README.md` | **Selesai** |

### Detail Log Fase 1
- **Commit 1:** Inisialisasi `package.json`, dependensi inti, struktur folder Modular MVC, `.gitignore` (mengabaikan `node_modules/` dan `.env`), serta `.env.example`.
- **Commit 2:** Pembuatan `src/config/env.js`, `src/config/database.js` (Sequelize + `pg` siap Supabase SSL & Vercel), `src/routes/health.routes.js`, `src/app.js`, dan `src/server.js`.
- **Commit 3:** Penyusunan dokumentasi awal `README.md` lengkap dengan panduan setup dan tabel progres berkala.

### Detail Log Fase 2
- **Commit 4:** Definisi model inti `User`, `Company`, `Skill`, `StudentSkill`, dan `RefreshToken`.
- **Commit 5:** Definisi model `Vacancy`, `VacancySkill`, dan `Document`.
- **Commit 6:** Definisi model transaksi `Application`, `Interview`, `ApplicationReview`, `ApplicationStatusHistory`, `ChatMessage`, serta pemetaan lengkap relasi 1:1, 1:N, dan M:N di `src/models/index.js`.
- **Commit 7:** Penambahan `bcryptjs`, script `db:sync` dan `db:seed` (15 skill, 2 Student, 2 Recruiter + Company, 5 Vacancy), serta pembaruan `README.md`.

### Detail Log Fase 3
- **Commit 8:** Pemasangan `jsonwebtoken` & `express-validator`, pembuatan `AppError`, `asyncHandler`, helper JWT (`signAccessToken`, `signRefreshToken`, SHA-256 `hashToken`), dan middleware validasi request.
- **Commit 9:** Pembuatan middleware `authenticate`, `optionalAuthenticate`, dan `authorize(...roles)` (RBAC).
- **Commit 10:** Implementasi `auth.validator.js`, `auth.controller.js` (`register`, `login`, `refresh` dengan rotasi single-use & reuse detection, `logout`), dan `auth.routes.js`.
- **Commit 11:** Integrasi route Auth ke `src/app.js`, pengujian validasi & proteksi Bearer token, serta pembaruan `README.md`.

### Detail Log Fase 4A
- **Commit 12:** Implementasi Profile Student (`/api/me`) dan Company Recruiter (`/api/companies`) beserta proteksi kepemilikan `403`.
- **Commit 13:** Implementasi **CRUDS #1 Student Skills** (`/api/skills` & `/api/me/skills`) dengan pencarian PostgreSQL `Op.iLike`.
- **Commit 14:** Implementasi **CRUDS #2 Vacancies** (`/api/vacancies`) dan **Non-AI Skill Matching Service** (termasuk fallback `FR-MATCH-03` dan arsip `CLOSED`).
- **Commit 15:** Pemasangan `multer` & `@supabase/supabase-js`, middleware upload PDF (`<= 10 MB`), dan `storage.service.js` untuk Supabase Storage Private Bucket.
- **Commit 16:** Implementasi **CRUDS #3 Documents PDF** (`/api/documents` & `/download` + *immutable snapshot*), pendaftaran route di `src/app.js`, dan pembaruan `README.md`.

### Detail Log Fase 4B
- **Commit 17:** Implementasi core **CRUDS #4 Applications** (`/api/applications` Draft, Read/Search `Op.iLike`, Update Draft, Delete Draft).
- **Commit 18:** Implementasi workflow state machine lamaran (`/submit`, `/withdraw`, `PATCH /status`, `GET /histories`) beserta audit trail otomatis.
- **Commit 19:** Implementasi modul ulasan & rating Recruiter (`/api/applications/:id/review`).
- **Commit 20:** Implementasi **CRUDS #5 Interviews** (`/api/interviews` + promosi otomatis lamaran ke status `INTERVIEW`).
- **Commit 21:** Implementasi Dashboard ringkasan Student & Recruiter (`/api/dashboard`), integrasi seluruh route Fase 4B di `src/app.js`, dan pembaruan `README.md`.

### Detail Log Fase 5
- **Commit 22:** Implementasi Centralized Error Handling (`src/middlewares/error.middleware.js`) untuk `AppError`, error Sequelize, Multer, JSON syntax, dan JWT.
- **Commit 23:** Implementasi backend **ApplyBot Chatbot** (`POST /api/chat`, `GET/DELETE /api/chat/history`) dengan Google Gemini (`gemini-3.5-flash-lite`) + konteks data PostgreSQL + *database-driven fallback*.
- **Commit 24:** Pembangunan Portal API (`/`) dan tampilan Web Chatbot UI (`/chat`) dengan gaya editorial modern, dukungan mode tamu + login JWT, dan ikon SVG aksesibel.
- **Commit 25:** Integrasi **Swagger UI (`/api-docs`)** dan `/api-docs.json` lengkap untuk seluruh endpoint + tombol Authorize Bearer Token + pembaruan `README.md`.

### Detail Log Fase 6
- **Commit 26:** Pembuatan `api/index.js`, `vercel.json` (termasuk bundling `public/**`), dan script E2E smoke test (`npm run test:smoke`).
- **Commit 27:** Penerapan skema 13 tabel PostgreSQL (`001_initial_schema.sql`) dan seeding data demo (4 user, 2 company, 15 skill, 5 vacancy) ke database cloud **Supabase (`applytrack-pws`)**.
- **Commit 28:** Finalisasi `README.md` dengan panduan deployment Vercel, Environment Variables, dan skenario pengujian online Swagger UI & ApplyBot Web UI.
- **Commit 29:** Deployment produksi ke Vercel (`https://0122-applytrack-pws.vercel.app`), penyimpanan file diagram ERD & Use Case (`docs/`), dan pembaruan URL live di `README.md`.
- **Commit 30–31:** Penambahan dan penyempurnaan diagram ERD & Use Case beresolusi tinggi (`docs/erd-applytrack.png` dan `docs/usecase-applytrack.png`).
- **Commit 32–33:** Penyempurnaan tampilan responsif Portal API (`/`) & ApplyBot Web UI (`/chat`) serta pembersihan konfigurasi `.gitignore` dan dokumentasi.
