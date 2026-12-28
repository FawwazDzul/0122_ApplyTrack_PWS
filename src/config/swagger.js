const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'ApplyTrack REST API — PWS 2026',
    version: '1.0.0',
    description:
      'REST API Backend untuk manajemen dan pelacakan lamaran magang mahasiswa (ApplyTrack) berbasis Node.js, Express.js, PostgreSQL (Supabase), Sequelize ORM, JWT Access/Refresh Token, RBAC, Supabase Private Storage, dan ApplyBot AI Assistant.\n\n**Akun Demo Seeder (`password123`):**\n- Student: `student@applytrack.test` / `student2@applytrack.test`\n- Recruiter: `recruiter@applytrack.test` / `recruiter2@applytrack.test`',
    contact: {
      name: 'Muhammad Fawwaz Naufal Dzulfikar (20240140122)',
      url: 'https://github.com/FawwazDzul/0122_ApplyTrack_PWS',
    },
  },
  servers: [
    { url: '/', description: 'Active Server (Local / Vercel Production)' },
  ],
  tags: [
    { name: 'System', description: 'Health check dan diagnostik koneksi PostgreSQL' },
    { name: 'Auth', description: 'Register, Login, Refresh Token Rotation, dan Logout Revocation' },
    { name: 'Profile & Company', description: 'Profil Student (/api/me) dan Perusahaan Recruiter (/api/companies)' },
    { name: 'CRUDS #1: Skills', description: 'Katalog master skill dan manajemen skill Student' },
    { name: 'CRUDS #2: Vacancies', description: 'Manajemen lowongan magang, pencarian, dan Non-AI Skill Matching' },
    { name: 'CRUDS #3: Documents', description: 'Upload/kelola PDF CV & Portofolio privat dengan immutable snapshot' },
    { name: 'CRUDS #4: Applications', description: 'Draft, kirim, tarik, transisi status, audit trail, dan ulasan Recruiter' },
    { name: 'CRUDS #5: Interviews', description: 'Penjadwalan, pencarian, pembaruan, dan penghapusan wawancara' },
    { name: 'Dashboard', description: 'Ringkasan statistik sesuai peran dan top rekomendasi lowongan' },
    { name: 'Chatbot (ApplyBot)', description: 'Asisten karier & magang berbasis Gemini API + fallback database' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Masukkan JWT Access Token hasil POST /api/login (tanpa prefix "Bearer ").',
      },
    },
    schemas: {
      ErrorResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          message: { type: 'string', example: 'Data masukan tidak valid.' },
          errors: {
            type: 'object',
            additionalProperties: { type: 'array', items: { type: 'string' } },
          },
        },
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          name: { type: 'string', example: 'Muhammad Fawwaz Naufal' },
          email: { type: 'string', format: 'email', example: 'student@applytrack.test' },
          role: { type: 'string', enum: ['STUDENT', 'RECRUITER'], example: 'STUDENT' },
          phone: { type: 'string', nullable: true, example: '081234567890' },
          bio: { type: 'string', nullable: true },
          created_at: { type: 'string', format: 'date-time' },
          updated_at: { type: 'string', format: 'date-time' },
        },
      },
      AuthTokenResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string', example: 'Login berhasil.' },
          access_token: { type: 'string' },
          refresh_token: { type: 'string' },
          token_type: { type: 'string', example: 'bearer' },
          expires_in: { type: 'integer', example: 1800 },
          user: { $ref: '#/components/schemas/User' },
        },
      },
      VacancyInput: {
        type: 'object',
        required: ['title', 'description', 'requirements', 'location', 'work_mode', 'deadline'],
        properties: {
          title: { type: 'string', example: 'Backend Node.js Intern' },
          description: { type: 'string', example: 'Membangun REST API Express + PostgreSQL.' },
          requirements: { type: 'string', example: 'Memahami Node.js, SQL, dan Git.' },
          location: { type: 'string', example: 'Yogyakarta' },
          work_mode: { type: 'string', enum: ['ONSITE', 'HYBRID', 'REMOTE'], example: 'HYBRID' },
          deadline: { type: 'string', format: 'date-time', example: '2027-02-28T23:59:59.000Z' },
          status: { type: 'string', enum: ['DRAFT', 'OPEN', 'CLOSED'], example: 'OPEN' },
          skill_ids: { type: 'array', items: { type: 'integer' }, example: [5, 6, 7, 8] },
        },
      },
      ApplicationInput: {
        type: 'object',
        required: ['vacancy_id'],
        properties: {
          vacancy_id: { type: 'integer', example: 1 },
          cv_document_id: { type: 'integer', nullable: true, example: 1 },
          portfolio_document_id: { type: 'integer', nullable: true, example: 2 },
          submit: { type: 'boolean', example: false },
        },
      },
      ReviewInput: {
        type: 'object',
        required: ['cv_rating', 'skill_rating', 'comment'],
        properties: {
          cv_rating: { type: 'integer', minimum: 1, maximum: 5, example: 5 },
          skill_rating: { type: 'integer', minimum: 1, maximum: 5, example: 4 },
          portfolio_rating: { type: 'integer', minimum: 1, maximum: 5, nullable: true, example: 4 },
          comment: { type: 'string', example: 'Struktur CV jelas dan proyek API sangat relevan.' },
        },
      },
      InterviewInput: {
        type: 'object',
        required: ['application_id', 'interview_at', 'location_or_link'],
        properties: {
          application_id: { type: 'integer', example: 1 },
          interview_at: { type: 'string', format: 'date-time', example: '2027-01-15T09:00:00.000Z' },
          location_or_link: { type: 'string', example: 'https://meet.google.com/abc-defg-hij' },
          notes: { type: 'string', nullable: true, example: 'Siapkan demo repositori GitHub proyek backend.' },
        },
      },
      ChatInput: {
        type: 'object',
        required: ['message'],
        properties: {
          message: { type: 'string', example: 'Cari lowongan magang mode REMOTE yang sedang buka' },
          history: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                role: { type: 'string', enum: ['user', 'assistant'] },
                content: { type: 'string' },
              },
            },
          },
        },
      },
    },
  },
  paths: {
    '/api/health': {
      get: {
        tags: ['System'],
        summary: 'Cek status server & koneksi PostgreSQL',
        responses: {
          200: { description: 'Server aktif beserta status database' },
        },
      },
    },
    '/api/register': {
      post: {
        tags: ['Auth'],
        summary: 'Registrasi akun baru (khusus peran STUDENT)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'password'],
                properties: {
                  name: { type: 'string', example: 'Budi Santoso' },
                  email: { type: 'string', format: 'email', example: 'budi@student.ac.id' },
                  password: { type: 'string', minLength: 8, example: 'password123' },
                  password_confirmation: { type: 'string', example: 'password123' },
                  phone: { type: 'string', example: '08123456789' },
                  bio: { type: 'string', example: 'Mahasiswa TI semester 5.' },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Registrasi berhasil' },
          409: { description: 'Email sudah terdaftar', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          422: { description: 'Validasi gagal (termasuk bila mencoba menyuntikkan role)' },
        },
      },
    },
    '/api/login': {
      post: {
        tags: ['Auth'],
        summary: 'Login akun Student/Recruiter → Access Token & Refresh Token',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', format: 'email', example: 'student@applytrack.test' },
                  password: { type: 'string', example: 'password123' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Login berhasil', content: { 'application/json': { schema: { $ref: '#/components/schemas/AuthTokenResponse' } } } },
          401: { description: 'Kredensial tidak valid' },
        },
      },
    },
    '/api/refresh': {
      post: {
        tags: ['Auth'],
        summary: 'Rotasi Refresh Token sekali pakai & terbitkan pasangan token baru',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['refresh_token'],
                properties: {
                  refresh_token: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Token baru diterbitkan', content: { 'application/json': { schema: { $ref: '#/components/schemas/AuthTokenResponse' } } } },
          401: { description: 'Refresh token tidak valid, kedaluwarsa, atau terdeteksi reuse' },
        },
      },
    },
    '/api/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Logout & cabut (revoke) refresh token di PostgreSQL',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: false,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  refresh_token: { type: 'string', description: 'Opsional; jika kosong seluruh refresh token aktif user akan dicabut.' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Logout berhasil' },
          401: { description: 'Bearer token tidak valid' },
        },
      },
    },
    '/api/me': {
      get: {
        tags: ['Profile & Company'],
        summary: 'Ambil profil pengguna yang sedang login',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Data profil pengguna' } },
      },
      put: {
        tags: ['Profile & Company'],
        summary: 'Perbarui profil pribadi (Student only)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name'],
                properties: {
                  name: { type: 'string', example: 'Muhammad Fawwaz Naufal' },
                  phone: { type: 'string', example: '081234567890' },
                  bio: { type: 'string', example: 'Fokus Backend Express & Android.' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Profil diperbarui' }, 403: { description: 'Khusus peran STUDENT' } },
      },
    },
    '/api/companies': {
      get: {
        tags: ['Profile & Company'],
        summary: 'Ambil profil perusahaan milik Recruiter (1 Recruiter = 1 Company)',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Profil perusahaan' }, 403: { description: 'Khusus peran RECRUITER' } },
      },
      put: {
        tags: ['Profile & Company'],
        summary: 'Perbarui profil perusahaan milik Recruiter sendiri',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'industry', 'description', 'address'],
                properties: {
                  name: { type: 'string', example: 'PT Nusantara Digital Karya' },
                  industry: { type: 'string', example: 'Teknologi & Software' },
                  description: { type: 'string' },
                  address: { type: 'string' },
                  website: { type: 'string', example: 'https://nusantaradigital.example.id' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Profil perusahaan diperbarui' }, 403: { description: 'Bukan pemilik perusahaan' } },
      },
    },
    '/api/skills': {
      get: {
        tags: ['CRUDS #1: Skills'],
        summary: 'Search katalog master skills baku',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'q', in: 'query', schema: { type: 'string' }, description: 'Kata kunci nama/kategori skill' },
          { name: 'category', in: 'query', schema: { type: 'string' }, description: 'Filter kategori skill (misal Backend, Mobile)' },
        ],
        responses: { 200: { description: 'Daftar katalog skill' } },
      },
    },
    '/api/me/skills': {
      get: {
        tags: ['CRUDS #1: Skills'],
        summary: 'Read & Search daftar skill milik Student',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'q', in: 'query', schema: { type: 'string' }, description: 'Cari nama/kategori skill' },
          { name: 'category', in: 'query', schema: { type: 'string' } },
          { name: 'proficiency_level', in: 'query', schema: { type: 'string', enum: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'] } },
        ],
        responses: { 200: { description: 'Daftar skill Student' } },
      },
      post: {
        tags: ['CRUDS #1: Skills'],
        summary: 'Tambah skill dari katalog master ke profil Student',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['skill_id', 'proficiency_level'],
                properties: {
                  skill_id: { type: 'integer', example: 10 },
                  proficiency_level: { type: 'string', enum: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'], example: 'INTERMEDIATE' },
                },
              },
            },
          },
        },
        responses: { 201: { description: 'Skill ditambahkan' }, 422: { description: 'Skill duplikat atau tidak valid' } },
      },
    },
    '/api/me/skills/{skillId}': {
      put: {
        tags: ['CRUDS #1: Skills'],
        summary: 'Update tingkat penguasaan skill Student',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'skillId', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['proficiency_level'],
                properties: {
                  proficiency_level: { type: 'string', enum: ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'], example: 'ADVANCED' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Skill diperbarui' }, 404: { description: 'Skill tidak ditemukan di profil' } },
      },
      delete: {
        tags: ['CRUDS #1: Skills'],
        summary: 'Hapus skill dari profil Student',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'skillId', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Skill dihapus dari profil' }, 404: { description: 'Tidak ditemukan' } },
      },
    },
    '/api/vacancies': {
      get: {
        tags: ['CRUDS #2: Vacancies'],
        summary: 'Read & Search lowongan magang (Student: OPEN + Skill Matching; Recruiter: milik perusahaan)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'q', in: 'query', schema: { type: 'string' }, description: 'Cari judul, lokasi, deskripsi, atau nama perusahaan' },
          { name: 'location', in: 'query', schema: { type: 'string' } },
          { name: 'work_mode', in: 'query', schema: { type: 'string', enum: ['ONSITE', 'HYBRID', 'REMOTE'] } },
          { name: 'status', in: 'query', schema: { type: 'string', enum: ['DRAFT', 'OPEN', 'CLOSED'] }, description: 'Khusus Recruiter' },
        ],
        responses: { 200: { description: 'Daftar lowongan' } },
      },
      post: {
        tags: ['CRUDS #2: Vacancies'],
        summary: 'Buat lowongan magang baru (Recruiter only)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/VacancyInput' } } },
        },
        responses: { 201: { description: 'Lowongan dibuat' }, 403: { description: 'Khusus Recruiter' }, 422: { description: 'Validasi gagal' } },
      },
    },
    '/api/vacancies/{id}': {
      get: {
        tags: ['CRUDS #2: Vacancies'],
        summary: 'Detail lowongan + perusahaan + Non-AI Skill Matching',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Detail lowongan' }, 403: { description: 'Lintas perusahaan' }, 404: { description: 'Tidak ditemukan' } },
      },
      put: {
        tags: ['CRUDS #2: Vacancies'],
        summary: 'Perbarui lowongan dan syarat skill (Recruiter pemilik)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/VacancyInput' } } },
        },
        responses: { 200: { description: 'Lowongan diperbarui' }, 403: { description: 'Bukan pemilik perusahaan' } },
      },
      delete: {
        tags: ['CRUDS #2: Vacancies'],
        summary: 'Hapus lowongan (atau arsipkan ke CLOSED bila sudah memiliki lamaran)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Berhasil dihapus atau diarsipkan' }, 403: { description: 'Bukan pemilik perusahaan' } },
      },
    },
    '/api/documents': {
      get: {
        tags: ['CRUDS #3: Documents'],
        summary: 'Read & Search daftar dokumen PDF milik Student',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'q', in: 'query', schema: { type: 'string' }, description: 'Cari berdasarkan nama file' },
          { name: 'document_type', in: 'query', schema: { type: 'string', enum: ['CV', 'PORTFOLIO'] } },
          { name: 'include_archived', in: 'query', schema: { type: 'boolean' } },
        ],
        responses: { 200: { description: 'Daftar dokumen PDF' } },
      },
      post: {
        tags: ['CRUDS #3: Documents'],
        summary: 'Unggah dokumen PDF CV/Portofolio (maks. 10 MB, private storage)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                required: ['document_type', 'file'],
                properties: {
                  document_type: { type: 'string', enum: ['CV', 'PORTFOLIO'] },
                  original_file_name: { type: 'string', example: 'CV_Fawwaz_2026.pdf' },
                  file: { type: 'string', format: 'binary' },
                },
              },
            },
          },
        },
        responses: { 201: { description: 'Dokumen PDF berhasil diunggah' }, 422: { description: 'Bukan PDF valid atau melebihi 10 MB' } },
      },
    },
    '/api/documents/{id}': {
      put: {
        tags: ['CRUDS #3: Documents'],
        summary: 'Perbarui dokumen PDF (dengan proteksi immutable snapshot bila terikat lamaran)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: false,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                properties: {
                  document_type: { type: 'string', enum: ['CV', 'PORTFOLIO'] },
                  original_file_name: { type: 'string' },
                  file: { type: 'string', format: 'binary' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Updated atau snapshot_preserved' }, 403: { description: 'Bukan pemilik dokumen' } },
      },
      delete: {
        tags: ['CRUDS #3: Documents'],
        summary: 'Hapus atau arsipkan dokumen PDF (arsip otomatis jika terikat lamaran)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Deleted atau archived' } },
      },
    },
    '/api/documents/{id}/download': {
      get: {
        tags: ['CRUDS #3: Documents'],
        summary: 'Streaming unduh berkas PDF privat terotorisasi (Student pemilik / Recruiter terkait)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          200: { description: 'Stream application/pdf', content: { 'application/pdf': {} } },
          403: { description: 'Tidak berwenang mengunduh dokumen' },
        },
      },
    },
    '/api/applications': {
      get: {
        tags: ['CRUDS #4: Applications'],
        summary: 'Read & Search daftar lamaran (role-scoped Student/Recruiter)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'q', in: 'query', schema: { type: 'string' }, description: 'Cari judul lowongan, perusahaan, atau nama kandidat' },
          { name: 'status', in: 'query', schema: { type: 'string', enum: ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'INTERVIEW', 'ACCEPTED', 'REJECTED', 'WITHDRAWN'] } },
          { name: 'vacancy_id', in: 'query', schema: { type: 'integer' } },
        ],
        responses: { 200: { description: 'Daftar lamaran' } },
      },
      post: {
        tags: ['CRUDS #4: Applications'],
        summary: 'Buat lamaran baru sebagai DRAFT atau langsung SUBMITTED (Student only)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/ApplicationInput' } } },
        },
        responses: { 201: { description: 'Lamaran dibuat' }, 409: { description: 'Sudah pernah melamar lowongan ini' }, 422: { description: 'Validasi gagal' } },
      },
    },
    '/api/applications/{id}': {
      get: {
        tags: ['CRUDS #4: Applications'],
        summary: 'Detail lamaran lengkap + dokumen + wawancara + ulasan + audit trail',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Detail lamaran' }, 403: { description: 'Tidak berwenang' }, 404: { description: 'Tidak ditemukan' } },
      },
      put: {
        tags: ['CRUDS #4: Applications'],
        summary: 'Perbarui lampiran CV/Portofolio pada lamaran DRAFT (Student only)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  cv_document_id: { type: 'integer', nullable: true },
                  portfolio_document_id: { type: 'integer', nullable: true },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Draft diperbarui' }, 422: { description: 'Bukan berstatus DRAFT' } },
      },
      delete: {
        tags: ['CRUDS #4: Applications'],
        summary: 'Hapus permanen lamaran DRAFT (Student only)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Draft dihapus' } },
      },
    },
    '/api/applications/{id}/submit': {
      post: {
        tags: ['CRUDS #4: Applications'],
        summary: 'Kirim lamaran dari DRAFT ke SUBMITTED (wajib melampirkan CV)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Lamaran dikirim' }, 422: { description: 'CV belum dilampirkan atau lowongan tutup' } },
      },
    },
    '/api/applications/{id}/withdraw': {
      post: {
        tags: ['CRUDS #4: Applications'],
        summary: 'Tarik kembali lamaran terkirim menjadi WITHDRAWN (Student only)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          content: { 'application/json': { schema: { type: 'object', properties: { note: { type: 'string' } } } } },
        },
        responses: { 200: { description: 'Lamaran ditarik (WITHDRAWN)' } },
      },
    },
    '/api/applications/{id}/status': {
      patch: {
        tags: ['CRUDS #4: Applications'],
        summary: 'Perbarui status seleksi lamaran sesuai state machine (Recruiter pemilik)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['status'],
                properties: {
                  status: { type: 'string', enum: ['UNDER_REVIEW', 'INTERVIEW', 'ACCEPTED', 'REJECTED'] },
                  note: { type: 'string', example: 'Lolos seleksi berkas, lanjut ke tahap wawancara.' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Status diperbarui & tercatat di histories' }, 422: { description: 'Transisi status tidak valid' } },
      },
    },
    '/api/applications/{id}/histories': {
      get: {
        tags: ['CRUDS #4: Applications'],
        summary: 'Audit trail kronologis perubahan status lamaran',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Daftar riwayat status' } },
      },
    },
    '/api/applications/{id}/review': {
      get: {
        tags: ['CRUDS #4: Applications'],
        summary: 'Lihat ulasan & rating Recruiter untuk lamaran',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Data ulasan' }, 404: { description: 'Belum ada ulasan' } },
      },
      post: {
        tags: ['CRUDS #4: Applications'],
        summary: 'Buat ulasan & rating lamaran (Recruiter pemilik)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/ReviewInput' } } },
        },
        responses: { 201: { description: 'Ulasan disimpan' }, 409: { description: 'Ulasan sudah ada' } },
      },
      put: {
        tags: ['CRUDS #4: Applications'],
        summary: 'Perbarui ulasan & rating lamaran (Recruiter pemilik)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/ReviewInput' } } },
        },
        responses: { 200: { description: 'Ulasan diperbarui' } },
      },
    },
    '/api/interviews': {
      get: {
        tags: ['CRUDS #5: Interviews'],
        summary: 'Read & Search jadwal wawancara (role-scoped Student/Recruiter)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'q', in: 'query', schema: { type: 'string' }, description: 'Cari lokasi/link, catatan, judul lowongan, perusahaan/kandidat' },
          { name: 'status', in: 'query', schema: { type: 'string', enum: ['SCHEDULED', 'CANCELLED', 'COMPLETED'] } },
          { name: 'from', in: 'query', schema: { type: 'string', format: 'date-time' } },
          { name: 'to', in: 'query', schema: { type: 'string', format: 'date-time' } },
        ],
        responses: { 200: { description: 'Daftar jadwal wawancara' } },
      },
      post: {
        tags: ['CRUDS #5: Interviews'],
        summary: 'Buat jadwal wawancara & promosikan status lamaran ke INTERVIEW (Recruiter only)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/InterviewInput' } } },
        },
        responses: { 201: { description: 'Jadwal wawancara dibuat' }, 409: { description: 'Jadwal sudah ada' } },
      },
    },
    '/api/interviews/{id}': {
      get: {
        tags: ['CRUDS #5: Interviews'],
        summary: 'Detail jadwal wawancara',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Detail wawancara' } },
      },
      put: {
        tags: ['CRUDS #5: Interviews'],
        summary: 'Perbarui jadwal, tautan/lokasi, catatan, atau status wawancara (Recruiter pemilik)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  interview_at: { type: 'string', format: 'date-time' },
                  location_or_link: { type: 'string' },
                  notes: { type: 'string' },
                  status: { type: 'string', enum: ['SCHEDULED', 'CANCELLED', 'COMPLETED'] },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Jadwal diperbarui' } },
      },
      delete: {
        tags: ['CRUDS #5: Interviews'],
        summary: 'Hapus jadwal wawancara (kecuali status COMPLETED)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Jadwal dihapus' }, 422: { description: 'Wawancara COMPLETED tidak dapat dihapus' } },
      },
    },
    '/api/dashboard': {
      get: {
        tags: ['Dashboard'],
        summary: 'Ringkasan dashboard statistik, wawancara mendatang, & top 3 rekomendasi lowongan',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Data ringkasan dashboard sesuai peran' } },
      },
    },
    '/api/chat': {
      post: {
        tags: ['Chatbot (ApplyBot)'],
        summary: 'Kirim pesan ke ApplyBot (publik atau terpersonalisasi jika Bearer Token disertakan)',
        security: [{}, { bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/ChatInput' } } },
        },
        responses: { 200: { description: 'Balasan ApplyBot (Gemini atau Database Fallback)' } },
      },
    },
    '/api/chat/history': {
      get: {
        tags: ['Chatbot (ApplyBot)'],
        summary: 'Ambil 50 pesan riwayat percakapan ApplyBot milik user login',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Riwayat chat user' } },
      },
      delete: {
        tags: ['Chatbot (ApplyBot)'],
        summary: 'Hapus seluruh riwayat percakapan ApplyBot milik user login',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Riwayat chat dibersihkan' } },
      },
    },
  },
};

module.exports = swaggerSpec;
