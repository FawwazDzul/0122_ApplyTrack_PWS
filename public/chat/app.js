(() => {
  const STORAGE_KEY = 'applytrack_chat_session_v1';

  const STARTER_CARDS = {
    GUEST: [
      {
        title: 'Lowongan Magang Aktif',
        desc: 'Tampilkan daftar lowongan OPEN terbaru dari database Supabase.',
        prompt: 'Cari lowongan magang yang sedang buka sekarang',
        icon: '<rect x="2" y="7" width="20" height="14" rx="2"></rect><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path>',
      },
      {
        title: 'Filter Mode Remote',
        desc: 'Cari posisi magang yang mendukung kerja jarak jauh (REMOTE).',
        prompt: 'Ada lowongan magang mode REMOTE yang sedang buka?',
        icon: '<circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>',
      },
      {
        title: 'Cara Kerja Skill Matching',
        desc: 'Pahami perhitungan kecocokan skill deterministik di ApplyTrack.',
        prompt: 'Bagaimana cara kerja fitur Skill Matching di ApplyTrack?',
        icon: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>',
      },
      {
        title: 'Panduan CV & Portofolio PDF',
        desc: 'Ketentuan unggah PDF privat, batas 10 MB, dan tips lolos seleksi.',
        prompt: 'Tips membuat CV & Portofolio PDF yang bagus untuk melamar magang di ApplyTrack',
        icon: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline>',
      },
    ],
    STUDENT: [
      {
        title: 'Rekomendasi Sesuai Skill Saya',
        desc: 'Cocokkan daftar skill profilmu dengan lowongan OPEN saat ini.',
        prompt: 'Lowongan magang mana yang paling cocok dengan skill saya saat ini?',
        icon: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>',
      },
      {
        title: 'Status Lamaran & Wawancara',
        desc: 'Ringkas progres seluruh lamaran dan jadwal wawancara mendatang.',
        prompt: 'Cek status lamaran dan jadwal wawancara saya sekarang',
        icon: '<rect x="3" y="4" width="18" height="18" rx="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line>',
      },
      {
        title: 'Lowongan Mode Remote',
        desc: 'Lihat daftar posisi magang remote yang masih menerima pendaftaran.',
        prompt: 'Cari lowongan magang mode REMOTE yang masih buka',
        icon: '<circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line>',
      },
      {
        title: 'Persiapan Wawancara Teknis',
        desc: 'Latihan pertanyaan teknis backend/mobile sesuai posisi yang dilamar.',
        prompt: 'Berikan 5 contoh pertanyaan wawancara teknis untuk magang Backend Express & PostgreSQL',
        icon: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>',
      },
    ],
    RECRUITER: [
      {
        title: 'Ringkas Lowongan Perusahaan',
        desc: 'Tinjau status seluruh lowongan yang sedang kamu kelola.',
        prompt: 'Ringkas daftar lowongan milik perusahaan saya saat ini',
        icon: '<rect x="2" y="7" width="20" height="14" rx="2"></rect><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path>',
      },
      {
        title: 'Panduan Review & Wawancara',
        desc: 'Alur penilaian pelamar dan penjadwalan wawancara di ApplyTrack.',
        prompt: 'Bagaimana alur review lamaran dan penjadwalan wawancara di ApplyTrack?',
        icon: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline>',
      },
      {
        title: 'Kriteria Skill Lowongan',
        desc: 'Bantu susun kombinasi syarat skill yang efektif untuk kandidat magang.',
        prompt: 'Bantu susun syarat skill ideal untuk lowongan Backend Node.js Intern',
        icon: '<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>',
      },
      {
        title: 'Pertanyaan Wawancara Kandidat',
        desc: 'Rekomendasi rubrik wawancara teknis untuk mahasiswa magang.',
        prompt: 'Berikan rubrik singkat 4 pertanyaan wawancara kandidat magang IT',
        icon: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>',
      },
    ],
  };

  const state = {
    accessToken: null,
    refreshToken: null,
    user: null,
    messages: [],
    isSending: false,
    lastUserPrompt: '',
  };

  // DOM Elements
  const sidebar = document.getElementById('sidebar');
  const scrim = document.getElementById('sidebar-scrim');
  const openSidebarBtn = document.getElementById('open-sidebar-btn');
  const closeSidebarBtn = document.getElementById('close-sidebar-btn');
  const newChatSidebarBtn = document.getElementById('new-chat-sidebar-btn');

  const sidebarDbStatus = document.getElementById('sidebar-db-status');
  const sidebarEngineStatus = document.getElementById('sidebar-engine-status');
  const healthDot = document.getElementById('health-dot');

  const sessionBadge = document.getElementById('session-badge');
  const guestPanel = document.getElementById('guest-panel');
  const userPanel = document.getElementById('user-panel');
  const openLoginModalBtn = document.getElementById('open-login-modal-btn');
  const headerLoginBtn = document.getElementById('header-login-btn');
  const loginModalBackdrop = document.getElementById('login-modal-backdrop');
  const closeLoginModalBtn = document.getElementById('close-login-modal-btn');

  const loginForm = document.getElementById('login-form');
  const loginEmail = document.getElementById('login-email');
  const loginPassword = document.getElementById('login-password');
  const loginError = document.getElementById('login-error');
  const loginSubmit = document.getElementById('login-submit');
  const fillStudentBtn = document.getElementById('fill-student-btn');
  const fillRecruiterBtn = document.getElementById('fill-recruiter-btn');

  const userAvatar = document.getElementById('user-avatar');
  const userName = document.getElementById('user-name');
  const userRole = document.getElementById('user-role');
  const loadHistoryBtn = document.getElementById('load-history-btn');
  const clearHistoryBtn = document.getElementById('clear-history-btn');
  const logoutBtn = document.getElementById('logout-btn');

  const providerLabel = document.getElementById('provider-label');
  const resetChatBtn = document.getElementById('reset-chat-btn');
  const scrollArea = document.getElementById('chat-scroll-area');
  const welcomeStage = document.getElementById('welcome-stage');
  const welcomeModeLabel = document.getElementById('welcome-mode-label');
  const welcomeHeading = document.getElementById('welcome-heading');
  const welcomeSub = document.getElementById('welcome-sub');
  const starterGrid = document.getElementById('starter-grid');
  const messagesContainer = document.getElementById('messages-container');
  const followupBar = document.getElementById('followup-bar');

  const chatForm = document.getElementById('chat-form');
  const chatInput = document.getElementById('chat-input');
  const sendBtn = document.getElementById('send-btn');
  const charCount = document.getElementById('char-count');

  // XSS-safe Markdown renderer (supports bold, italic, inline code, headings, bullet & numbered lists)
  const escapeHtml = (str) =>
    String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const formatInline = (text) =>
    text
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s.,;:!?)]|$)/g, '$1<em>$2</em>');

  const formatMarkdown = (rawText) => {
    const escaped = escapeHtml(rawText);
    const lines = escaped.split(/\r?\n/);
    const chunks = [];
    let listType = null;

    const closeList = () => {
      if (listType) {
        chunks.push(listType === 'ul' ? '</ul>' : '</ol>');
        listType = null;
      }
    };

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) {
        closeList();
        continue;
      }

      const hMatch = /^#{1,4}\s+(.+)$/.exec(trimmed);
      const ulMatch = /^[-*]\s+(.+)$/.exec(trimmed);
      const olMatch = /^\d+\.\s+(.+)$/.exec(trimmed);

      if (hMatch) {
        closeList();
        chunks.push(`<h4>${formatInline(hMatch[1])}</h4>`);
      } else if (ulMatch) {
        if (listType !== 'ul') {
          closeList();
          chunks.push('<ul>');
          listType = 'ul';
        }
        chunks.push(`<li>${formatInline(ulMatch[1])}</li>`);
      } else if (olMatch) {
        if (listType !== 'ol') {
          closeList();
          chunks.push('<ol>');
          listType = 'ol';
        }
        chunks.push(`<li>${formatInline(olMatch[1])}</li>`);
      } else {
        closeList();
        chunks.push(`<p>${formatInline(trimmed)}</p>`);
      }
    }

    closeList();
    return chunks.join('');
  };

  const formatTime = (iso) => {
    const d = iso ? new Date(iso) : new Date();
    return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  };

  const scrollToBottom = () => {
    scrollArea.scrollTop = scrollArea.scrollHeight;
  };

  const saveSession = () => {
    if (!state.accessToken || !state.user) {
      localStorage.removeItem(STORAGE_KEY);
      return;
    }
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        user: state.user,
      })
    );
  };

  const restoreSession = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.accessToken && parsed.user) {
        state.accessToken = parsed.accessToken;
        state.refreshToken = parsed.refreshToken || null;
        state.user = parsed.user;
      }
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
  };

  const renderStarterCards = () => {
    const roleKey = state.user?.role || 'GUEST';
    const cards = STARTER_CARDS[roleKey] || STARTER_CARDS.GUEST;
    starterGrid.innerHTML = '';

    cards.forEach((card) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'starter-card';
      btn.innerHTML = `
        <span class="starter-icon" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${card.icon}</svg>
        </span>
        <div>
          <div class="starter-title">${escapeHtml(card.title)}</div>
          <div class="starter-desc">${escapeHtml(card.desc)}</div>
        </div>`;
      btn.addEventListener('click', () => sendMessage(card.prompt));
      starterGrid.appendChild(btn);
    });
  };

  const renderFollowups = (suggestions = []) => {
    if (!suggestions.length || state.messages.length === 0) {
      followupBar.hidden = true;
      followupBar.innerHTML = '';
      return;
    }

    followupBar.innerHTML = '';
    suggestions.slice(0, 3).forEach((text) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'followup-chip';
      chip.textContent = text;
      chip.addEventListener('click', () => sendMessage(text));
      followupBar.appendChild(chip);
    });
    followupBar.hidden = false;
  };

  const syncStageVisibility = () => {
    const hasMessages = state.messages.length > 0;
    welcomeStage.hidden = hasMessages;
    messagesContainer.hidden = !hasMessages;
    if (!hasMessages) {
      followupBar.hidden = true;
    }
  };

  const renderSessionUI = () => {
    if (state.user) {
      sessionBadge.textContent = state.user.role;
      sessionBadge.className = 'badge badge-active';
      guestPanel.hidden = true;
      userPanel.hidden = false;
      headerLoginBtn.hidden = true;
      userName.textContent = state.user.name;
      userRole.textContent = `${state.user.role} · ${state.user.email}`;
      userAvatar.textContent = (state.user.name || 'U').trim().charAt(0).toUpperCase();

      welcomeModeLabel.textContent = `Mode Personal Aktif · ${state.user.role}`;
      welcomeHeading.textContent = `Halo, ${state.user.name.split(' ')[0]}! Ada yang bisa saya bantu?`;
      welcomeSub.textContent =
        state.user.role === 'STUDENT'
          ? 'ApplyBot terhubung dengan profil skill, status lamaran, dan lowongan aktif milik akunmu.'
          : 'ApplyBot terhubung dengan data perusahaan dan daftar lowongan yang sedang kamu kelola.';
    } else {
      sessionBadge.textContent = 'Tamu';
      sessionBadge.className = 'badge badge-neutral';
      guestPanel.hidden = false;
      userPanel.hidden = true;
      headerLoginBtn.hidden = false;

      welcomeModeLabel.textContent = 'Mode Tamu · Data Lowongan Real-Time';
      welcomeHeading.textContent = 'Mau cari magang atau cek kesiapan lamaranmu?';
      welcomeSub.textContent =
        'ApplyBot membaca katalog lowongan aktif di PostgreSQL Supabase secara langsung. Pilih topik di bawah atau ketik pertanyaanmu sendiri.';
    }

    renderStarterCards();
  };

  const appendMessageElement = (msg) => {
    const row = document.createElement('div');
    row.className = `msg-row msg-${msg.role}`;

    if (msg.role === 'assistant') {
      const av = document.createElement('div');
      av.className = 'msg-avatar';
      av.setAttribute('aria-hidden', 'true');
      av.innerHTML = `
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
        </svg>`;
      row.appendChild(av);
    }

    const stack = document.createElement('div');
    stack.className = 'msg-stack';

    const bubble = document.createElement('div');
    bubble.className = 'msg-bubble';

    const content = document.createElement('div');
    content.className = 'msg-content';
    content.innerHTML = formatMarkdown(msg.content);
    bubble.appendChild(content);
    stack.appendChild(bubble);

    const foot = document.createElement('div');
    foot.className = 'msg-footer';

    const meta = document.createElement('span');
    meta.className = 'msg-meta';
    const tag = msg.role === 'assistant' ? (msg.model || msg.provider || 'ApplyBot') : 'Anda';
    meta.textContent = `${tag} · ${formatTime(msg.timestamp)}`;
    foot.appendChild(meta);

    if (msg.role === 'assistant') {
      const actions = document.createElement('div');
      actions.className = 'msg-actions';

      const copyBtn = document.createElement('button');
      copyBtn.type = 'button';
      copyBtn.className = 'msg-action-btn';
      copyBtn.textContent = 'Salin';
      copyBtn.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(msg.content);
          copyBtn.textContent = 'Tersalin';
          setTimeout(() => { copyBtn.textContent = 'Salin'; }, 1400);
        } catch {
          // ignore
        }
      });
      actions.appendChild(copyBtn);

      if (msg.retryPrompt) {
        const retryBtn = document.createElement('button');
        retryBtn.type = 'button';
        retryBtn.className = 'msg-action-btn';
        retryBtn.textContent = 'Ulangi';
        retryBtn.addEventListener('click', () => sendMessage(msg.retryPrompt));
        actions.appendChild(retryBtn);
      }

      foot.appendChild(actions);
    }

    stack.appendChild(foot);
    row.appendChild(stack);
    messagesContainer.appendChild(row);
    scrollToBottom();
  };

  const renderAllMessages = () => {
    messagesContainer.innerHTML = '';
    syncStageVisibility();
    state.messages.forEach(appendMessageElement);
  };

  const showTypingIndicator = () => {
    const row = document.createElement('div');
    row.id = 'typing-row';
    row.className = 'msg-row msg-assistant';
    row.innerHTML = `
      <div class="msg-avatar" aria-hidden="true">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
        </svg>
      </div>
      <div class="msg-stack">
        <div class="msg-bubble">
          <div class="typing-dots" aria-label="ApplyBot sedang menyusun jawaban">
            <span></span><span></span><span></span>
          </div>
        </div>
      </div>`;
    messagesContainer.appendChild(row);
    scrollToBottom();
  };

  const removeTypingIndicator = () => {
    const el = document.getElementById('typing-row');
    if (el) el.remove();
  };

  const sendMessage = async (rawText) => {
    const text = String(rawText || '').trim();
    if (!text || state.isSending) return;

    state.isSending = true;
    state.lastUserPrompt = text;
    sendBtn.disabled = true;
    chatInput.value = '';
    chatInput.style.height = 'auto';
    charCount.textContent = '0 / 2000';
    followupBar.hidden = true;

    const clientHistory = state.messages
      .filter((m) => m.role === 'user' || m.role === 'assistant')
      .slice(-8)
      .map((m) => ({ role: m.role, content: m.content }));

    const userMsg = { role: 'user', content: text, timestamp: new Date().toISOString() };
    state.messages.push(userMsg);
    syncStageVisibility();
    appendMessageElement(userMsg);
    showTypingIndicator();

    try {
      const headers = { 'Content-Type': 'application/json' };
      if (state.accessToken) {
        headers.Authorization = `Bearer ${state.accessToken}`;
      }

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers,
        body: JSON.stringify({ message: text, history: clientHistory }),
      });

      const payload = await res.json();
      removeTypingIndicator();

      if (!res.ok || !payload.success) {
        throw new Error(payload.message || 'Gagal menghubungi ApplyBot.');
      }

      const data = payload.data;
      providerLabel.textContent =
        data.provider === 'gemini'
          ? `Aktif · Gemini (${data.model})`
          : 'Aktif · Database Responder';
      sidebarEngineStatus.textContent = data.provider === 'gemini' ? data.model : 'DB Fallback';

      const botMsg = {
        role: 'assistant',
        content: data.reply,
        provider: data.provider,
        model: data.model,
        retryPrompt: text,
        timestamp: data.timestamp,
      };
      state.messages.push(botMsg);
      appendMessageElement(botMsg);

      if (Array.isArray(data.suggestions)) {
        renderFollowups(data.suggestions);
      }
    } catch (error) {
      removeTypingIndicator();
      const errMsg = {
        role: 'assistant',
        content: `Maaf, terjadi kendala saat memproses pesan: ${error.message}`,
        provider: 'system',
        retryPrompt: text,
        timestamp: new Date().toISOString(),
      };
      state.messages.push(errMsg);
      appendMessageElement(errMsg);
    } finally {
      state.isSending = false;
      sendBtn.disabled = false;
      chatInput.focus();
    }
  };

  // Modal Controls
  const openLoginModal = () => {
    loginError.hidden = true;
    loginModalBackdrop.hidden = false;
    closeSidebar();
    setTimeout(() => loginEmail.focus(), 40);
  };

  const closeLoginModal = () => {
    loginModalBackdrop.hidden = true;
  };

  openLoginModalBtn.addEventListener('click', openLoginModal);
  headerLoginBtn.addEventListener('click', openLoginModal);
  closeLoginModalBtn.addEventListener('click', closeLoginModal);
  loginModalBackdrop.addEventListener('click', (e) => {
    if (e.target === loginModalBackdrop) closeLoginModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !loginModalBackdrop.hidden) closeLoginModal();
  });

  // Login Submit
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    loginError.hidden = true;
    const email = loginEmail.value.trim();
    const password = loginPassword.value;

    if (!email || !password) {
      loginError.textContent = 'Email dan kata sandi wajib diisi.';
      loginError.hidden = false;
      return;
    }

    loginSubmit.disabled = true;
    loginSubmit.textContent = 'Memverifikasi...';

    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok || !data.access_token) {
        throw new Error(data.message || 'Login gagal. Periksa email dan kata sandi.');
      }

      state.accessToken = data.access_token;
      state.refreshToken = data.refresh_token || null;
      state.user = data.user;
      state.messages = [];
      saveSession();
      renderSessionUI();
      renderAllMessages();
      closeLoginModal();
    } catch (error) {
      loginError.textContent = error.message;
      loginError.hidden = false;
    } finally {
      loginSubmit.disabled = false;
      loginSubmit.textContent = 'Masuk dengan JWT';
    }
  });

  fillStudentBtn.addEventListener('click', () => {
    loginEmail.value = 'student@applytrack.test';
    loginPassword.value = 'password123';
    loginError.hidden = true;
  });

  fillRecruiterBtn.addEventListener('click', () => {
    loginEmail.value = 'recruiter@applytrack.test';
    loginPassword.value = 'password123';
    loginError.hidden = true;
  });

  loadHistoryBtn.addEventListener('click', async () => {
    if (!state.accessToken) return;
    try {
      const res = await fetch('/api/chat/history', {
        headers: { Authorization: `Bearer ${state.accessToken}` },
      });
      const data = await res.json();
      if (res.ok && Array.isArray(data.data) && data.data.length > 0) {
        state.messages = data.data.map((row) => ({
          role: row.role,
          content: row.content,
          provider: row.provider,
          timestamp: row.created_at,
        }));
        renderAllMessages();
        closeSidebar();
      } else {
        state.messages.push({
          role: 'assistant',
          content: 'Belum ada riwayat percakapan tersimpan untuk akun ini. Mulai tanyakan sesuatu di bawah.',
          provider: 'ApplyBot',
          timestamp: new Date().toISOString(),
        });
        renderAllMessages();
      }
    } catch {
      // ignore
    }
  });

  clearHistoryBtn.addEventListener('click', async () => {
    if (!state.accessToken) return;
    await fetch('/api/chat/history', {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${state.accessToken}` },
    }).catch(() => {});
    state.messages = [];
    renderAllMessages();
  });

  logoutBtn.addEventListener('click', async () => {
    if (state.accessToken) {
      await fetch('/api/logout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${state.accessToken}`,
        },
        body: JSON.stringify({ refresh_token: state.refreshToken }),
      }).catch(() => {});
    }
    state.accessToken = null;
    state.refreshToken = null;
    state.user = null;
    state.messages = [];
    saveSession();
    renderSessionUI();
    renderAllMessages();
  });

  const resetChat = () => {
    state.messages = [];
    renderAllMessages();
    closeSidebar();
    chatInput.focus();
  };

  resetChatBtn.addEventListener('click', resetChat);
  newChatSidebarBtn.addEventListener('click', resetChat);

  // Composer events
  chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    sendMessage(chatInput.value);
  });

  chatInput.addEventListener('input', () => {
    chatInput.style.height = 'auto';
    chatInput.style.height = `${Math.min(chatInput.scrollHeight, 140)}px`;
    charCount.textContent = `${chatInput.value.length} / 2000`;
  });

  chatInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(chatInput.value);
    }
  });

  // Mobile Drawer
  const openSidebar = () => {
    sidebar.classList.add('open');
    scrim.hidden = false;
  };
  const closeSidebar = () => {
    sidebar.classList.remove('open');
    scrim.hidden = true;
  };

  openSidebarBtn.addEventListener('click', openSidebar);
  closeSidebarBtn.addEventListener('click', closeSidebar);
  scrim.addEventListener('click', closeSidebar);

  // Live Health Status in Sidebar
  const checkHealth = async () => {
    try {
      const res = await fetch('/api/health');
      const data = await res.json();
      if (res.ok && data.database?.status === 'connected') {
        sidebarDbStatus.textContent = 'Supabase OK';
        healthDot.style.background = '#16A34A';
      } else {
        sidebarDbStatus.textContent = data.database?.status || 'Offline';
        healthDot.style.background = '#D97706';
      }
    } catch {
      sidebarDbStatus.textContent = 'Offline';
      healthDot.style.background = '#DC2626';
    }
  };

  // Boot
  restoreSession();
  renderSessionUI();
  renderAllMessages();
  checkHealth();
})();
