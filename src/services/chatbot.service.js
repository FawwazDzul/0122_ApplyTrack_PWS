const { Op } = require('sequelize');
const env = require('../config/env');
const { isDatabaseConfigured } = require('../config/database');
const {
  Application,
  ChatMessage,
  Company,
  Interview,
  Skill,
  StudentSkill,
  Vacancy,
} = require('../models');

const SYSTEM_INSTRUCTION = `Kamu adalah ApplyBot, asisten karier dan pelacakan magang resmi untuk platform ApplyTrack (Proyek Akhir Pengembangan Web Service 2026).

Aturan jawaban:
1. Jawab selalu dalam Bahasa Indonesia yang jelas, ramah, terstruktur, dan ringkas.
2. Gunakan data konteks ApplyTrack (lowongan magang aktif, katalog skill, dan profil pengguna bila login) sebagai sumber kebenaran utama. Jangan mengarang lowongan atau status lamaran yang tidak ada di konteks.
3. Jika pengguna bertanya tentang lowongan, sebutkan judul lowongan, nama perusahaan, mode kerja (ONSITE/HYBRID/REMOTE), lokasi, dan skill yang dibutuhkan secara rapi.
4. Jika pengguna belum login dan bertanya soal status lamaran/skill pribadinya, jelaskan dengan sopan bahwa mereka bisa login lewat tombol "Masuk Akun" di pojok kanan atas untuk mengaktifkan mode personal.
5. Kamu juga bisa membantu tips CV/portofolio magang, persiapan wawancara teknis, dan panduan fitur ApplyTrack (Skills, Vacancies + Skill Matching, Documents PDF, Applications, Interviews).`;

const gatherApplyTrackContext = async (user = null) => {
  const context = {
    dbConnected: false,
    vacancies: [],
    skills: [],
    userSummary: null,
  };

  if (!isDatabaseConfigured()) {
    return context;
  }

  try {
    const now = new Date();
    const [vacancies, skills] = await Promise.all([
      Vacancy.findAll({
        where: {
          status: Vacancy.STATUSES.OPEN,
          deadline: { [Op.gte]: now },
        },
        include: [
          { model: Company, as: 'company', attributes: ['id', 'name', 'industry'] },
          { model: Skill, as: 'skills', through: { attributes: [] } },
        ],
        order: [['deadline', 'ASC']],
        limit: 15,
      }),
      Skill.findAll({
        attributes: ['id', 'name', 'category'],
        order: [['category', 'ASC'], ['name', 'ASC']],
        limit: 30,
      }),
    ]);

    context.dbConnected = true;
    context.vacancies = vacancies.map((v) => ({
      id: v.id,
      title: v.title,
      company: v.company?.name || 'Perusahaan Mitra',
      industry: v.company?.industry || '-',
      location: v.location,
      work_mode: v.work_mode,
      deadline: v.deadline ? new Date(v.deadline).toISOString().slice(0, 10) : '-',
      skills: (v.skills || []).map((s) => s.name),
    }));
    context.skills = skills.map((s) => `${s.name} (${s.category})`);

    if (user) {
      if (user.isStudent()) {
        const [mySkills, myApps, myInterviews] = await Promise.all([
          StudentSkill.findAll({
            where: { student_id: user.id },
            include: [],
            raw: true,
          }).then(async (rows) => {
            if (!rows.length) return [];
            const skillList = await Skill.findAll({
              where: { id: { [Op.in]: rows.map((r) => r.skill_id) } },
              raw: true,
            });
            const map = new Map(skillList.map((s) => [s.id, s.name]));
            return rows.map((r) => `${map.get(r.skill_id) || 'Skill'} (${r.proficiency_level})`);
          }),
          Application.findAll({
            where: { student_id: user.id },
            include: [
              {
                model: Vacancy,
                as: 'vacancy',
                attributes: ['id', 'title'],
                include: [{ model: Company, as: 'company', attributes: ['name'] }],
              },
            ],
            order: [['updated_at', 'DESC']],
            limit: 10,
          }),
          Interview.findAll({
            where: { status: Interview.STATUSES.SCHEDULED },
            include: [
              {
                model: Application,
                as: 'application',
                required: true,
                where: { student_id: user.id },
                include: [{ model: Vacancy, as: 'vacancy', attributes: ['title'] }],
              },
            ],
            order: [['interview_at', 'ASC']],
            limit: 5,
          }),
        ]);

        context.userSummary = {
          name: user.name,
          role: user.role,
          skills: mySkills,
          applications: myApps.map((a) => ({
            id: a.id,
            vacancy: a.vacancy?.title || '-',
            company: a.vacancy?.company?.name || '-',
            status: a.status,
          })),
          upcoming_interviews: myInterviews.map((iv) => ({
            vacancy: iv.application?.vacancy?.title || '-',
            interview_at: iv.interview_at ? new Date(iv.interview_at).toISOString() : '-',
            location_or_link: iv.location_or_link,
          })),
        };
      } else {
        const company = await Company.findOne({ where: { recruiter_id: user.id } });
        const companyVacancies = company
          ? await Vacancy.findAll({
              where: { company_id: company.id },
              attributes: ['id', 'title', 'status', 'work_mode', 'location'],
              limit: 10,
            })
          : [];

        context.userSummary = {
          name: user.name,
          role: user.role,
          company: company ? company.name : null,
          managed_vacancies: companyVacancies.map((v) => ({
            id: v.id,
            title: v.title,
            status: v.status,
            work_mode: v.work_mode,
          })),
        };
      }
    }
  } catch {
    // Database tidak tersedia / belum sync: tetap lanjutkan agar ApplyBot zero-downtime
  }

  return context;
};

const serializeContextForPrompt = (context) => {
  const lines = ['[KONTEKS DATA APPLYTRACK SAAT INI]'];

  if (context.vacancies.length > 0) {
    lines.push('Lowongan Magang OPEN Aktif:');
    context.vacancies.forEach((v, idx) => {
      const skillsText = v.skills.length ? v.skills.join(', ') : 'Terbuka untuk semua skill';
      lines.push(
        `${idx + 1}. ${v.title} — ${v.company} | ${v.work_mode} | ${v.location} | Deadline: ${v.deadline} | Skill: ${skillsText}`
      );
    });
  } else {
    lines.push('Lowongan Magang OPEN Aktif: (Belum ada data lowongan terhubung / database belum di-seed).');
  }

  if (context.userSummary) {
    lines.push('\nProfil Pengguna Login:');
    lines.push(JSON.stringify(context.userSummary, null, 2));
  } else {
    lines.push('\nProfil Pengguna Login: Mode Tamu (belum login).');
  }

  return lines.join('\n');
};

const callGeminiApi = async ({ message, history = [], contextText }) => {
  const apiKey = env.gemini.apiKey;
  if (!apiKey) return null;

  const model = env.gemini.model || 'gemini-3.5-flash-lite';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

  const contents = [];

  for (const item of history.slice(-8)) {
    if (!item || typeof item.content !== 'string' || !item.content.trim()) continue;
    contents.push({
      role: item.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: item.content.trim().slice(0, 1500) }],
    });
  }

  contents.push({
    role: 'user',
    parts: [{ text: `${contextText}\n\nPertanyaan pengguna:\n${message}` }],
  });

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': apiKey,
    },
    body: JSON.stringify({
      system_instruction: {
        parts: [{ text: SYSTEM_INSTRUCTION }],
      },
      contents,
      generationConfig: {
        temperature: 0.4,
        maxOutputTokens: 700,
      },
    }),
    signal: AbortSignal.timeout(15000),
  });

  if (!response.ok) {
    throw new Error(`Gemini API HTTP ${response.status}`);
  }

  const data = await response.json();
  const replyText = data?.candidates?.[0]?.content?.parts
    ?.map((part) => part.text || '')
    .join('')
    .trim();

  if (!replyText) {
    throw new Error('Gemini API mengembalikan respons kosong.');
  }

  return { reply: replyText, model };
};

const buildDatabaseFallbackReply = (message, context, user) => {
  const q = message.toLowerCase();

  // 1. Cek pertanyaan seputar status lamaran / wawancara pribadi
  if (/lamaran|status|wawancara|interview|progres/.test(q)) {
    if (!user) {
      return (
        'Untuk melihat status lamaran atau jadwal wawancara pribadimu, silakan login terlebih dahulu melalui tombol **Masuk Akun** di pojok kanan atas.\n\n' +
        'Kamu bisa mencoba akun demo Student: `student@applytrack.test` (kata sandi: `password123`), lalu tanyakan kembali status lamaranmu!'
      );
    }

    if (context.userSummary?.role === 'STUDENT') {
      const apps = context.userSummary.applications || [];
      const interviews = context.userSummary.upcoming_interviews || [];
      const appLines = apps.length
        ? apps.map((a) => `- **${a.vacancy}** (${a.company}) — Status: \`${a.status}\``).join('\n')
        : '- Kamu belum memiliki lamaran tercatat. Mulai melamar dari daftar lowongan OPEN!';
      const ivLines = interviews.length
        ? `\n\n**Jadwal Wawancara Mendatang:**\n${interviews
            .map((iv) => `- ${iv.vacancy} (${iv.interview_at.slice(0, 16).replace('T', ' ')}) — ${iv.location_or_link}`)
            .join('\n')}`
        : '';

      return `Halo **${context.userSummary.name}**, berikut ringkasan lamaranmu:\n${appLines}${ivLines}`;
    }
  }

  // 2. Pencarian lowongan dari data aktual database
  if (/lowongan|magang|intern|remote|hybrid|onsite|cari|android|backend|data|ui|ux|qa/.test(q)) {
    if (context.vacancies.length > 0) {
      const keywords = q
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length >= 2 && !['cari', 'lowongan', 'magang', 'yang', 'ada', 'apa', 'saja', 'intern', 'untuk', 'bisa', 'saya'].includes(w));

      const matched = keywords.length
        ? context.vacancies.filter((v) => {
            const haystack = `${v.title} ${v.company} ${v.location} ${v.work_mode} ${v.skills.join(' ')}`.toLowerCase();
            return keywords.some((kw) => haystack.includes(kw));
          })
        : context.vacancies;

      const list = (matched.length ? matched : context.vacancies).slice(0, 5);
      const header = matched.length
        ? `Berikut **${list.length} lowongan magang OPEN** yang cocok dengan pencarianmu:`
        : `Saat ini belum ada hasil spesifik untuk kata kunci tersebut, berikut **${list.length} lowongan magang OPEN** yang tersedia:`;

      const items = list
        .map(
          (v, i) =>
            `${i + 1}. **${v.title}** — ${v.company}\n   - Mode & Lokasi: \`${v.work_mode}\` · ${v.location} · Deadline: ${v.deadline}\n   - Syarat Skill: ${v.skills.length ? v.skills.join(', ') : 'Terbuka untuk semua latar belakang'}`
        )
        .join('\n');

      return `${header}\n\n${items}`;
    }

    return (
      'Saat ini katalog lowongan di ApplyTrack mencakup posisi **Backend Node.js/Express**, **Android Kotlin**, **UI/UX Designer**, **QA Engineering**, dan **Data Analyst**.\n\n' +
      'Kamu dapat mengeksplorasi seluruh lowongan beserta skor **Non-AI Skill Matching** melalui endpoint `GET /api/vacancies` di Swagger UI (`/api-docs`).'
    );
  }

  // 3. Tips CV / Portofolio / Dokumen
  if (/cv|portofolio|portfolio|dokumen|pdf|upload/.test(q)) {
    return (
      'Berikut panduan berkas CV & Portofolio di **ApplyTrack**:\n' +
      '1. **Format wajib PDF** (`application/pdf`, header `%PDF-`) dengan ukuran maksimal **10 MB**.\n' +
      '2. Unggah melalui endpoint `POST /api/documents` dengan `document_type`: `CV` atau `PORTFOLIO` (tersimpan di private storage terenkripsi).\n' +
      '3. **Immutable Snapshot:** Dokumen yang sudah terikat pada lamaran terkirim otomatis diarsipkan bila kamu mengunggah versi revisi, sehingga berkas historis ke Recruiter tetap utuh.\n' +
      '4. Tips cepat: Cantumkan proyek relevan, tech stack sesuai katalog skill, dan tautan GitHub/demo yang dapat diakses.'
    );
  }

  // 4. Default helpful response
  return (
    'Halo! Saya **ApplyBot**, asisten karier dan pelacakan magang **ApplyTrack**.\n\n' +
    'Hal yang bisa saya bantu sekarang:\n' +
    '- **Cari lowongan magang** (misal: *"Cari lowongan remote"* atau *"Lowongan backend terbaru"*)\n' +
    '- **Cek status lamaran & jadwal wawancara** (setelah login dengan akun Student)\n' +
    '- **Tips CV, Portofolio PDF & persiapan wawancara magang**\n' +
    '- **Panduan penggunaan API ApplyTrack** (Skills, Vacancies, Documents, Applications, Interviews)'
  );
};

const getQuickSuggestions = (user) => {
  if (user?.isStudent?.()) {
    return [
      'Cek status lamaran & jadwal wawancara saya',
      'Lowongan magang mana yang paling cocok dengan skill saya?',
      'Cari lowongan magang mode REMOTE',
      'Tips memperbaiki CV PDF untuk magang IT',
    ];
  }

  if (user?.isRecruiter?.()) {
    return [
      'Ringkas daftar lowongan perusahaan saya',
      'Tips menyusun kriteria skill lowongan magang',
      'Bagaimana alur review & penjadwalan wawancara di ApplyTrack?',
    ];
  }

  return [
    'Cari lowongan magang yang sedang buka',
    'Ada lowongan magang mode REMOTE?',
    'Bagaimana cara kerja Skill Matching di ApplyTrack?',
    'Tips membuat CV & Portofolio PDF untuk magang',
  ];
};

const generateReply = async ({ message, user = null, clientHistory = [] }) => {
  const context = await gatherApplyTrackContext(user);
  const contextText = serializeContextForPrompt(context);

  let history = Array.isArray(clientHistory) ? clientHistory : [];

  // Jika user login & DB aktif, ambil 8 pesan terakhir dari DB untuk kontinuitas percakapan
  if (user && context.dbConnected) {
    try {
      const dbHistory = await ChatMessage.findAll({
        where: { user_id: user.id },
        order: [['created_at', 'DESC']],
        limit: 8,
        raw: true,
      });
      if (dbHistory.length > 0) {
        history = dbHistory.reverse().map((row) => ({
          role: row.role,
          content: row.content,
        }));
      }
    } catch {
      // Abaikan jika tabel belum disinkronisasi
    }
  }

  let reply = '';
  let provider = 'fallback';
  let modelUsed = 'applytrack-rule-engine';

  try {
    const geminiResult = await callGeminiApi({ message, history, contextText });
    if (geminiResult) {
      reply = geminiResult.reply;
      provider = 'gemini';
      modelUsed = geminiResult.model;
    }
  } catch (error) {
    if (!env.isProduction) {
      console.warn(`[ApplyBot] Fallback ke database responder (${error.message})`);
    }
  }

  if (!reply) {
    reply = buildDatabaseFallbackReply(message, context, user);
  }

  // Simpan riwayat percakapan ke PostgreSQL bila user login & DB aktif
  if (user && context.dbConnected) {
    try {
      await ChatMessage.bulkCreate([
        {
          user_id: user.id,
          role: ChatMessage.ROLES.USER,
          content: message,
          provider: 'user',
        },
        {
          user_id: user.id,
          role: ChatMessage.ROLES.ASSISTANT,
          content: reply,
          provider,
        },
      ]);
    } catch {
      // Jangan gagalkan respons chat jika persistensi riwayat bermasalah
    }
  }

  return {
    reply,
    provider,
    model: modelUsed,
    personalized: Boolean(user),
    suggestions: getQuickSuggestions(user),
    timestamp: new Date().toISOString(),
  };
};

module.exports = {
  generateReply,
  getQuickSuggestions,
};
