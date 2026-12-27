const bcrypt = require('bcryptjs');
const {
  sequelize,
  User,
  Company,
  Skill,
  StudentSkill,
  Vacancy,
} = require('../models');

const SKILL_CATALOG = [
  { name: 'Kotlin', category: 'Mobile' },
  { name: 'Jetpack Compose', category: 'Mobile' },
  { name: 'Android SDK', category: 'Mobile' },
  { name: 'MVVM', category: 'Mobile' },
  { name: 'Node.js', category: 'Backend' },
  { name: 'Express.js', category: 'Backend' },
  { name: 'REST API', category: 'Backend' },
  { name: 'PostgreSQL', category: 'Database' },
  { name: 'Git', category: 'Tools' },
  { name: 'Figma', category: 'UI/UX' },
  { name: 'UI/UX Design', category: 'UI/UX' },
  { name: 'Software Testing', category: 'QA' },
  { name: 'Python', category: 'Data' },
  { name: 'SQL Analytics', category: 'Data' },
  { name: 'Komunikasi Tim', category: 'Soft Skill' },
];

const addDays = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

const runSeed = async () => {
  try {
    console.log('[DB SEED] Menguji koneksi ke PostgreSQL...');
    await sequelize.authenticate();

    // 1. Seed 15 Katalog Master Skills (idempotent)
    const skillsByName = {};
    for (const item of SKILL_CATALOG) {
      const [skill] = await Skill.findOrCreate({
        where: { name: item.name },
        defaults: { category: item.category },
      });
      skillsByName[skill.name] = skill.id;
    }
    console.log(`[DB SEED] ${Object.keys(skillsByName).length} master skills siap.`);

    // 2. Seed Akun Demo (password: password123)
    const demoPasswordHash = await bcrypt.hash('password123', 10);

    const [student1] = await User.findOrCreate({
      where: { email: 'student@applytrack.test' },
      defaults: {
        name: 'Muhammad Fawwaz Naufal',
        password_hash: demoPasswordHash,
        role: User.ROLES.STUDENT,
        phone: '081234567890',
        bio: 'Mahasiswa Teknologi Informasi UMY fokus pada pengembangan Backend Express.js, PostgreSQL, dan Android Kotlin.',
      },
    });

    const [student2] = await User.findOrCreate({
      where: { email: 'student2@applytrack.test' },
      defaults: {
        name: 'Aisyah Putri Rahmawati',
        password_hash: demoPasswordHash,
        role: User.ROLES.STUDENT,
        phone: '081398765432',
        bio: 'Mahasiswa Sistem Informasi peminat Backend API, PostgreSQL, dan Quality Assurance.',
      },
    });

    // Seed Student Skills (M:N)
    const student1Skills = [
      { skill_id: skillsByName['Node.js'], proficiency_level: StudentSkill.PROFICIENCY_LEVELS.ADVANCED },
      { skill_id: skillsByName['Express.js'], proficiency_level: StudentSkill.PROFICIENCY_LEVELS.ADVANCED },
      { skill_id: skillsByName['PostgreSQL'], proficiency_level: StudentSkill.PROFICIENCY_LEVELS.INTERMEDIATE },
      { skill_id: skillsByName['REST API'], proficiency_level: StudentSkill.PROFICIENCY_LEVELS.INTERMEDIATE },
      { skill_id: skillsByName['Kotlin'], proficiency_level: StudentSkill.PROFICIENCY_LEVELS.ADVANCED },
      { skill_id: skillsByName['Git'], proficiency_level: StudentSkill.PROFICIENCY_LEVELS.ADVANCED },
    ];

    for (const entry of student1Skills) {
      await StudentSkill.findOrCreate({
        where: { student_id: student1.id, skill_id: entry.skill_id },
        defaults: { proficiency_level: entry.proficiency_level },
      });
    }

    const student2Skills = [
      { skill_id: skillsByName['Node.js'], proficiency_level: StudentSkill.PROFICIENCY_LEVELS.INTERMEDIATE },
      { skill_id: skillsByName['PostgreSQL'], proficiency_level: StudentSkill.PROFICIENCY_LEVELS.INTERMEDIATE },
      { skill_id: skillsByName['Software Testing'], proficiency_level: StudentSkill.PROFICIENCY_LEVELS.BEGINNER },
    ];

    for (const entry of student2Skills) {
      await StudentSkill.findOrCreate({
        where: { student_id: student2.id, skill_id: entry.skill_id },
        defaults: { proficiency_level: entry.proficiency_level },
      });
    }

    // 3. Seed 2 Recruiter Demo + 1 Company masing-masing (1:1 BR-01)
    const [recruiter1] = await User.findOrCreate({
      where: { email: 'recruiter@applytrack.test' },
      defaults: {
        name: 'Raka Pratama (HR Tech)',
        password_hash: demoPasswordHash,
        role: User.ROLES.RECRUITER,
        phone: '081122334455',
        bio: 'Technical Recruiter di PT Nusantara Digital Karya.',
      },
    });

    const [recruiter2] = await User.findOrCreate({
      where: { email: 'recruiter2@applytrack.test' },
      defaults: {
        name: 'Dina Lestari (People Ops)',
        password_hash: demoPasswordHash,
        role: User.ROLES.RECRUITER,
        phone: '081199887766',
        bio: 'Talent Acquisition di CV Kreasi Data Jogja.',
      },
    });

    const [company1] = await Company.findOrCreate({
      where: { recruiter_id: recruiter1.id },
      defaults: {
        name: 'PT Nusantara Digital Karya',
        industry: 'Teknologi & Software',
        description: 'Perusahaan teknologi pengembangan produk backend cloud, web service, dan mobile Android di Yogyakarta.',
        address: 'Jl. Kaliurang KM 7, Sleman, DI Yogyakarta',
        website: 'https://nusantaradigital.example.id',
        is_active: true,
      },
    });

    const [company2] = await Company.findOrCreate({
      where: { recruiter_id: recruiter2.id },
      defaults: {
        name: 'CV Kreasi Data Jogja',
        industry: 'Data & Produk Digital',
        description: 'Studio rekayasa data, desain UI/UX, dan penjaminan kualitas perangkat lunak untuk sektor pendidikan.',
        address: 'Jl. Ringroad Selatan, Bantul, DI Yogyakarta',
        website: 'https://kreasidata.example.id',
        is_active: true,
      },
    });

    // 4. Seed 5 Lowongan Magang (termasuk 1 tanpa syarat skill untuk uji fallback FR-MATCH-03)
    const vacanciesData = [
      {
        company_id: company1.id,
        title: 'Backend Node.js & Express Developer Intern',
        description: 'Merancang REST API modular, skema PostgreSQL/Sequelize, autentikasi JWT, dan dokumentasi OpenAPI.',
        requirements: 'Mahasiswa aktif S1 TI/SI semester 5–7, memahami Node.js, Express.js, PostgreSQL, dan Git.',
        location: 'Yogyakarta',
        work_mode: Vacancy.WORK_MODES.HYBRID,
        deadline: addDays(30),
        status: Vacancy.STATUSES.OPEN,
        skills: ['Node.js', 'Express.js', 'REST API', 'PostgreSQL', 'Git'],
      },
      {
        company_id: company1.id,
        title: 'Android Developer Intern (Jetpack Compose)',
        description: 'Membangun aplikasi mobile Android berbasis Kotlin, Jetpack Compose, dan arsitektur MVVM.',
        requirements: 'Memahami Kotlin, Android SDK, konsumsi REST API, dan kolaborasi Git.',
        location: 'Yogyakarta',
        work_mode: Vacancy.WORK_MODES.ONSITE,
        deadline: addDays(25),
        status: Vacancy.STATUSES.OPEN,
        skills: ['Kotlin', 'Jetpack Compose', 'Android SDK', 'MVVM', 'REST API'],
      },
      {
        company_id: company1.id,
        title: 'QA & Release Engineering Intern (General)',
        description: 'Membantu pengujian fungsional API & aplikasi sebelum rilis. Terbuka untuk semua latar belakang.',
        requirements: 'Teliti, komunikatif, dan bersedia mempelajari alur pengujian perangkat lunak.',
        location: 'Remote Indonesia',
        work_mode: Vacancy.WORK_MODES.REMOTE,
        deadline: addDays(40),
        status: Vacancy.STATUSES.OPEN,
        skills: [], // Sengaja kosong untuk uji fallback FR-MATCH-03
      },
      {
        company_id: company2.id,
        title: 'UI/UX Product Designer Intern',
        description: 'Merancang wireframe, design system, dan prototipe interaktif aplikasi web dan mobile.',
        requirements: 'Menguasai Figma, prinsip hierarki visual, dan kolaborasi lintas tim.',
        location: 'Yogyakarta',
        work_mode: Vacancy.WORK_MODES.HYBRID,
        deadline: addDays(20),
        status: Vacancy.STATUSES.OPEN,
        skills: ['Figma', 'UI/UX Design', 'Komunikasi Tim'],
      },
      {
        company_id: company2.id,
        title: 'Data Analyst Intern',
        description: 'Mengolah data evaluasi program magang menggunakan Python dan query SQL pada PostgreSQL.',
        requirements: 'Memahami dasar Python, SQL Analytics, dan pelaporan data.',
        location: 'Jakarta / Remote',
        work_mode: Vacancy.WORK_MODES.REMOTE,
        deadline: addDays(35),
        status: Vacancy.STATUSES.OPEN,
        skills: ['Python', 'SQL Analytics', 'PostgreSQL'],
      },
    ];

    for (const item of vacanciesData) {
      const { skills: skillNames, ...vacancyFields } = item;
      const [vacancy] = await Vacancy.findOrCreate({
        where: { company_id: vacancyFields.company_id, title: vacancyFields.title },
        defaults: vacancyFields,
      });

      const skillIds = skillNames.map((name) => skillsByName[name]).filter(Boolean);
      await vacancy.setSkills(skillIds);
    }

    console.log('[DB SEED] Data demo ApplyTrack (2 Student, 2 Recruiter, 2 Company, 5 Vacancy) siap.');
    process.exit(0);
  } catch (error) {
    console.error('[DB SEED] Gagal menjalankan seeder:', error.message);
    process.exit(1);
  } finally {
    await sequelize.close();
  }
};

runSeed();
