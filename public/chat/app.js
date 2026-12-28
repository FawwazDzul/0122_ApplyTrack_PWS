(() => {
  const STORAGE_KEY = 'applytrack_chat_session_v1';

  const DEFAULT_PROMPTS = [
    'Cari lowongan magang yang sedang buka',
    'Ada lowongan magang mode REMOTE?',
    'Bagaimana cara kerja Skill Matching di ApplyTrack?',
    'Tips membuat CV & Portofolio PDF untuk magang',
  ];

  const state = {
    accessToken: null,
    refreshToken: null,
    user: null,
    messages: [],
    isSending: false,
  };

  // DOM Elements
  const sidebar = document.getElementById('sidebar');
  const scrim = document.getElementById('sidebar-scrim');
  const openSidebarBtn = document.getElementById('open-sidebar-btn');
  const closeSidebarBtn = document.getElementById('close-sidebar-btn');

  const sessionBadge = document.getElementById('session-badge');
  const guestPanel = document.getElementById('guest-panel');
  const userPanel = document.getElementById('user-panel');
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

  const promptList = document.getElementById('prompt-list');
  const providerLabel = document.getElementById('provider-label');
  const resetChatBtn = document.getElementById('reset-chat-btn');
  const messagesContainer = document.getElementById('messages-container');
  const chatForm = document.getElementById('chat-form');
  const chatInput = document.getElementById('chat-input');
  const sendBtn = document.getElementById('send-btn');
  const charCount = document.getElementById('char-count');

  // Escape HTML first to guarantee XSS safety before lightweight markdown formatting
  const escapeHtml = (str) =>
    String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const formatMarkdown = (rawText) => {
    const escaped = escapeHtml(rawText);
    const formatInline = (line) =>
      line
        .replace(/`([^`]+)`/g, '<code>$1</code>')
        .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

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

      const ulMatch = /^[-*]\s+(.+)$/.exec(trimmed);
      const olMatch = /^\d+\.\s+(.+)$/.exec(trimmed);

      if (ulMatch) {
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

  const renderPrompts = (items) => {
    promptList.innerHTML = '';
    items.forEach((text) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'prompt-btn';
      btn.textContent = text;
      btn.addEventListener('click', () => {
        closeSidebar();
        sendMessage(text);
      });
      promptList.appendChild(btn);
    });
  };

  const renderSessionUI = () => {
    if (state.user) {
      sessionBadge.textContent = state.user.role;
      sessionBadge.className = 'badge badge-active';
      guestPanel.hidden = true;
      userPanel.hidden = false;
      userName.textContent = state.user.name;
      userRole.textContent = `${state.user.role} · ${state.user.email}`;
      userAvatar.textContent = (state.user.name || 'U').trim().charAt(0).toUpperCase();

      if (state.user.role === 'STUDENT') {
        renderPrompts([
          'Cek status lamaran & jadwal wawancara saya',
          'Lowongan magang mana yang cocok dengan skill saya?',
          'Cari lowongan magang mode REMOTE',
          'Tips memperbaiki CV PDF untuk magang IT',
        ]);
      } else {
        renderPrompts([
          'Ringkas daftar lowongan perusahaan saya',
          'Tips menyusun kriteria skill lowongan magang',
          'Bagaimana alur review & penjadwalan wawancara di ApplyTrack?',
        ]);
      }
    } else {
      sessionBadge.textContent = 'Tamu';
      sessionBadge.className = 'badge badge-neutral';
      guestPanel.hidden = false;
      userPanel.hidden = true;
      renderPrompts(DEFAULT_PROMPTS);
    }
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

    const bubble = document.createElement('div');
    bubble.className = 'msg-bubble';

    const content = document.createElement('div');
    content.className = 'msg-content';
    content.innerHTML = formatMarkdown(msg.content);
    bubble.appendChild(content);

    const meta = document.createElement('div');
    meta.className = 'msg-meta';
    const tag = msg.role === 'assistant' ? (msg.model || msg.provider || 'ApplyBot') : 'Anda';
    meta.textContent = `${tag} · ${formatTime(msg.timestamp)}`;
    bubble.appendChild(meta);

    row.appendChild(bubble);
    messagesContainer.appendChild(row);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  };

  const renderAllMessages = () => {
    messagesContainer.innerHTML = '';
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
      <div class="msg-bubble">
        <div class="typing-dots" aria-label="ApplyBot sedang mengetik">
          <span></span><span></span><span></span>
        </div>
      </div>`;
    messagesContainer.appendChild(row);
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  };

  const removeTypingIndicator = () => {
    const el = document.getElementById('typing-row');
    if (el) el.remove();
  };

  const seedWelcomeMessage = () => {
    const greeting = state.user
      ? `Halo **${state.user.name}**! Mode personal aktif (${state.user.role}). Tanyakan lowongan magang, kecocokan skill, status lamaran, atau tips karier.`
      : 'Halo! Saya **ApplyBot**, asisten karier dan pelacakan magang **ApplyTrack**.\n\nKamu bisa langsung bertanya seputar lowongan magang aktif, fitur *Skill Matching*, atau tips CV PDF. Ingin jawaban terpersonalisasi? Login lewat panel kiri.';
    state.messages = [
      {
        role: 'assistant',
        content: greeting,
        provider: 'ApplyBot',
        timestamp: new Date().toISOString(),
      },
    ];
    renderAllMessages();
  };

  const sendMessage = async (rawText) => {
    const text = String(rawText || '').trim();
    if (!text || state.isSending) return;

    state.isSending = true;
    sendBtn.disabled = true;
    chatInput.value = '';
    chatInput.style.height = 'auto';
    charCount.textContent = '0 / 2000';

    const userMsg = { role: 'user', content: text, timestamp: new Date().toISOString() };
    const clientHistory = state.messages
      .filter((m) => m.role === 'user' || m.role === 'assistant')
      .slice(-8)
      .map((m) => ({ role: m.role, content: m.content }));

    state.messages.push(userMsg);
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

      const botMsg = {
        role: 'assistant',
        content: data.reply,
        provider: data.provider,
        model: data.model,
        timestamp: data.timestamp,
      };
      state.messages.push(botMsg);
      appendMessageElement(botMsg);

      if (Array.isArray(data.suggestions) && data.suggestions.length > 0) {
        renderPrompts(data.suggestions);
      }
    } catch (error) {
      removeTypingIndicator();
      const errMsg = {
        role: 'assistant',
        content: `Maaf, terjadi kendala saat memproses pesan: ${error.message}`,
        provider: 'system',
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

  // Auth handlers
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
    loginSubmit.textContent = 'Memproses...';

    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok || !data.access_token) {
        throw new Error(data.message || 'Login gagal. Periksa kembali kredensial Anda.');
      }

      state.accessToken = data.access_token;
      state.refreshToken = data.refresh_token || null;
      state.user = data.user;
      saveSession();
      renderSessionUI();
      seedWelcomeMessage();
      closeSidebar();
    } catch (error) {
      loginError.textContent = error.message;
      loginError.hidden = false;
    } finally {
      loginSubmit.disabled = false;
      loginSubmit.textContent = 'Masuk Mode Personal';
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
        appendMessageElement({
          role: 'assistant',
          content: 'Belum ada riwayat percakapan tersimpan untuk akun ini.',
          provider: 'system',
          timestamp: new Date().toISOString(),
        });
      }
    } catch {
      // ignore network error
    }
  });

  clearHistoryBtn.addEventListener('click', async () => {
    if (!state.accessToken) return;
    try {
      await fetch('/api/chat/history', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${state.accessToken}` },
      });
      seedWelcomeMessage();
    } catch {
      // ignore
    }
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
    saveSession();
    renderSessionUI();
    seedWelcomeMessage();
  });

  // Composer events
  chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    sendMessage(chatInput.value);
  });

  chatInput.addEventListener('input', () => {
    chatInput.style.height = 'auto';
    chatInput.style.height = `${Math.min(chatInput.scrollHeight, 150)}px`;
    charCount.textContent = `${chatInput.value.length} / 2000`;
  });

  chatInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(chatInput.value);
    }
  });

  resetChatBtn.addEventListener('click', () => {
    seedWelcomeMessage();
  });

  // Mobile drawer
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

  // Boot
  restoreSession();
  renderSessionUI();
  seedWelcomeMessage();
})();
