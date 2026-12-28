/**
 * End-to-End Smoke Test untuk lokal maupun URL deployment Vercel.
 * Jalankan lokal: npm run test:smoke
 * Jalankan ke Vercel: BASE_URL=https://nama-project.vercel.app npm run test:smoke
 */
const app = require('../app');

const assertCheck = (name, condition, detail = '') => {
  const icon = condition ? 'PASS' : 'FAIL';
  console.log(`[${icon}] ${name}${detail ? ` — ${detail}` : ''}`);
  if (!condition) {
    throw new Error(`Smoke test gagal pada: ${name} (${detail})`);
  }
};

const runChecks = async (baseUrl) => {
  console.log(`\n=== ApplyTrack PWS 2026 Smoke Test (${baseUrl}) ===`);

  // 1. Portal Landing Page & Chatbot UI
  const rHome = await fetch(`${baseUrl}/`);
  assertCheck('GET / (Portal Landing Page)', rHome.status === 200, `HTTP ${rHome.status}`);

  const rChatUi = await fetch(`${baseUrl}/chat/`);
  assertCheck('GET /chat/ (ApplyBot Web UI)', rChatUi.status === 200, `HTTP ${rChatUi.status}`);

  // 2. Swagger OpenAPI UI & Spec
  const rDocs = await fetch(`${baseUrl}/api-docs/`);
  assertCheck('GET /api-docs/ (Swagger UI)', rDocs.status === 200, `HTTP ${rDocs.status}`);

  const rSpec = await fetch(`${baseUrl}/api-docs.json`);
  const spec = await rSpec.json();
  const pathCount = Object.keys(spec.paths || {}).length;
  assertCheck('GET /api-docs.json (OpenAPI Spec)', rSpec.status === 200 && pathCount >= 25, `${pathCount} paths`);

  // 3. Health Check
  const rHealth = await fetch(`${baseUrl}/api/health`);
  const health = await rHealth.json();
  assertCheck('GET /api/health', rHealth.status === 200 && health.status === 'ok', `DB=${health.database?.status}`);

  // 4. Auth Protection Guard
  const rGuard = await fetch(`${baseUrl}/api/vacancies`);
  assertCheck('GET /api/vacancies (Auth Guard)', rGuard.status === 401, `HTTP ${rGuard.status}`);

  // 5. ApplyBot Chatbot Public Endpoint
  const rBot = await fetch(`${baseUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: 'Apa itu ApplyTrack? Jawab 1 kalimat.' }),
  });
  const botData = await rBot.json();
  assertCheck(
    'POST /api/chat (ApplyBot)',
    rBot.status === 200 && Boolean(botData?.data?.reply),
    `provider=${botData?.data?.provider}`
  );

  // 6. Full Authenticated DB Flow (hanya jika PostgreSQL connected)
  if (health.database?.status === 'connected') {
    const rLogin = await fetch(`${baseUrl}/api/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'student@applytrack.test', password: 'password123' }),
    });
    const login = await rLogin.json();
    assertCheck('POST /api/login (Student Demo)', rLogin.status === 200 && Boolean(login.access_token), `role=${login.user?.role}`);

    const authHeaders = { Authorization: `Bearer ${login.access_token}` };

    const rMe = await fetch(`${baseUrl}/api/me`, { headers: authHeaders });
    assertCheck('GET /api/me', rMe.status === 200, `HTTP ${rMe.status}`);

    const rSkills = await fetch(`${baseUrl}/api/me/skills`, { headers: authHeaders });
    assertCheck('GET /api/me/skills (CRUDS #1)', rSkills.status === 200, `HTTP ${rSkills.status}`);

    const rVac = await fetch(`${baseUrl}/api/vacancies?q=intern`, { headers: authHeaders });
    const vacBody = await rVac.json();
    assertCheck('GET /api/vacancies?q=intern (CRUDS #2 Search)', rVac.status === 200, `${vacBody.data?.length || 0} items`);

    const rDocsList = await fetch(`${baseUrl}/api/documents`, { headers: authHeaders });
    assertCheck('GET /api/documents (CRUDS #3)', rDocsList.status === 200, `HTTP ${rDocsList.status}`);

    const rApps = await fetch(`${baseUrl}/api/applications`, { headers: authHeaders });
    assertCheck('GET /api/applications (CRUDS #4)', rApps.status === 200, `HTTP ${rApps.status}`);

    const rIv = await fetch(`${baseUrl}/api/interviews`, { headers: authHeaders });
    assertCheck('GET /api/interviews (CRUDS #5)', rIv.status === 200, `HTTP ${rIv.status}`);

    const rDash = await fetch(`${baseUrl}/api/dashboard`, { headers: authHeaders });
    assertCheck('GET /api/dashboard', rDash.status === 200, `HTTP ${rDash.status}`);

    const rRefresh = await fetch(`${baseUrl}/api/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: login.refresh_token }),
    });
    const refreshed = await rRefresh.json();
    assertCheck('POST /api/refresh (Single-Use Rotation)', rRefresh.status === 200 && Boolean(refreshed.access_token));

    const rLogout = await fetch(`${baseUrl}/api/logout`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${refreshed.access_token}`,
      },
      body: JSON.stringify({ refresh_token: refreshed.refresh_token }),
    });
    assertCheck('POST /api/logout (Revocation)', rLogout.status === 200, `HTTP ${rLogout.status}`);
  } else {
    console.log('[INFO] Database belum connected pada host target; pengujian CRUD terautentikasi dilewati.');
  }

  console.log('\nSemua smoke test LULUS.\n');
};

const main = async () => {
  const externalUrl = process.env.BASE_URL ? process.env.BASE_URL.replace(/\/+$/, '') : '';
  if (externalUrl) {
    await runChecks(externalUrl);
    return;
  }

  const server = app.listen(0);
  try {
    const { port } = server.address();
    await runChecks(`http://127.0.0.1:${port}`);
  } finally {
    server.close();
  }
};

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
