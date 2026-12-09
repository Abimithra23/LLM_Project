/* ===== StudyMate AI – app.js ===== */

// ── Default Gemini API Key (replace with your own free key) ────────────────
// Get one free at: https://aistudio.google.com/app/apikey
const GEMINI_API_KEY = 'AIzaSyCLpQCHsa-E4Bj2o6POHH4EWVMFN69x-YE';

// ── State ──────────────────────────────────────────────────────────────────
let state = {
  apiKey: '',
  currentResult: null,
  flashcards: [],      // saved flashcards [{q, a, id}]
  history: [],         // [{id, title, date, notes, flashcards, mcq, keywords, explain, shortAnswers}]
  quizData: [],        // current MCQ set
  quizIndex: 0,
  quizScore: 0,
  quizAnswered: false,
  quizStats: [],       // [{score, total, date}]
  currentFlashcardIndex: 0,
};

// ── Storage ────────────────────────────────────────────────────────────────
function saveState() {
  localStorage.setItem('studymate_flashcards', JSON.stringify(state.flashcards));
  localStorage.setItem('studymate_history', JSON.stringify(state.history));
  localStorage.setItem('studymate_quizStats', JSON.stringify(state.quizStats));
}

function loadState() {
  state.flashcards = JSON.parse(localStorage.getItem('studymate_flashcards') || '[]');
  state.history = JSON.parse(localStorage.getItem('studymate_history') || '[]');
  state.quizStats = JSON.parse(localStorage.getItem('studymate_quizStats') || '[]');
  state.apiKey = GEMINI_API_KEY; // always use hardcoded key
  loadUserProfile(); // Load and display logged-in user info
}

// ── User Profile Management ────────────────────────────────────────────────
function loadUserProfile() {
  // Check if user is logged in
  const session = localStorage.getItem('studymate_session') || sessionStorage.getItem('studymate_session');
  
  if (!session) {
    // No session found - redirect to login
    window.location.href = 'login.html';
    return;
  }

  try {
    const userData = JSON.parse(session);
    
    if (!userData.loggedIn) {
      window.location.href = 'login.html';
      return;
    }

    // Update UI with user info
    const fullname = userData.fullname || 'Student';
    const email = userData.email || 'student@example.com';
    const initial = fullname.charAt(0).toUpperCase();

    // Update avatar initial
    const userInitial = document.getElementById('userInitial');
    if (userInitial) userInitial.textContent = initial;

    // Update dropdown info
    const dropdownAvatar = document.getElementById('dropdownAvatar');
    const dropdownName = document.getElementById('dropdownName');
    const dropdownEmail = document.getElementById('dropdownEmail');

    if (dropdownAvatar) dropdownAvatar.textContent = initial;
    if (dropdownName) dropdownName.textContent = fullname;
    if (dropdownEmail) dropdownEmail.textContent = email;

    // Update welcome message
    const welcomeMsg = document.querySelector('.welcome-text h1');
    if (welcomeMsg) {
      welcomeMsg.innerHTML = `Welcome back, <span class="name-highlight">${escHtml(fullname)}!</span> 😊`;
    }

  } catch (error) {
    console.error('Error loading user profile:', error);
    window.location.href = 'login.html';
  }
}

function handleLogout() {
  // Clear session data
  localStorage.removeItem('studymate_session');
  sessionStorage.removeItem('studymate_session');
  
  // Show toast
  showToast('Logged out successfully! 👋', 1500);
  
  // Redirect to login after short delay
  setTimeout(() => {
    window.location.href = 'login.html';
  }, 1500);
}

function initUserMenu() {
  if (document.body._userMenuInited) return;
  document.body._userMenuInited = true;

  const userMenuBtn = document.getElementById('userMenuBtn');
  const userDropdown = document.getElementById('userDropdown');
  const logoutBtn = document.getElementById('logoutBtn');
  const profileBtn = document.getElementById('profileBtn');
  const settingsBtn = document.getElementById('settingsBtn');

  if (!userMenuBtn || !userDropdown) return;

  userMenuBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    userDropdown.classList.toggle('show');
  });

  document.addEventListener('click', (e) => {
    if (!userMenuBtn.contains(e.target) && !userDropdown.contains(e.target)) {
      userDropdown.classList.remove('show');
    }
  });

  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      userDropdown.classList.remove('show');
      handleLogout();
    });
  }

  if (profileBtn) {
    profileBtn.addEventListener('click', () => {
      userDropdown.classList.remove('show');
      navigateTo('profile');
    });
  }

  if (settingsBtn) {
    settingsBtn.addEventListener('click', () => {
      userDropdown.classList.remove('show');
      navigateTo('settings');
    });
  }
}

// Load Profile Page
function loadProfilePage() {
  const session = localStorage.getItem('studymate_session') || sessionStorage.getItem('studymate_session');
  if (!session) return;

  try {
    const userData = JSON.parse(session);
    const fullname = userData.fullname || 'Student';
    const email = userData.email || 'student@example.com';
    const initial = fullname.charAt(0).toUpperCase();

    document.getElementById('profileAvatarLarge').textContent = initial;
    document.getElementById('profileFullName').textContent = fullname;
    document.getElementById('profileEmail').textContent = email;

    const nameInput = document.getElementById('profileNameInput');
    const emailInput = document.getElementById('profileEmailInput');
    // Only reset values when NOT in edit mode
    if (nameInput.readOnly) nameInput.value = fullname;
    if (emailInput.readOnly) emailInput.value = email;

    // Member since
    const users = JSON.parse(localStorage.getItem('studymate_users') || '[]');
    const userRecord = users.find(u => u.email === email);
    const memberSince = document.getElementById('profileMemberSince');
    if (memberSince && userRecord?.createdAt) {
      memberSince.value = new Date(userRecord.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    }

    // Stats
    document.getElementById('profileStatSessions').textContent = state.history.length;
    document.getElementById('profileStatFlashcards').textContent = state.flashcards.length;
    document.getElementById('profileStatQuizzes').textContent = state.quizStats.length;
    if (state.quizStats.length) {
      const avg = Math.round(state.quizStats.reduce((s, q) => s + q.pct, 0) / state.quizStats.length);
      document.getElementById('profileStatAvgScore').textContent = avg + '%';
    } else {
      document.getElementById('profileStatAvgScore').textContent = '—';
    }
  } catch (error) {
    console.error('Error loading profile:', error);
  }
}

// Profile Edit Functionality — init once only
function initProfileEdit() {
  if (document.getElementById('editProfileBtn')?._smInited) return;

  const editBtn = document.getElementById('editProfileBtn');
  if (!editBtn) return;
  editBtn._smInited = true;

  const saveBtn = document.getElementById('saveProfileBtn');
  const cancelBtn = document.getElementById('cancelProfileBtn');
  const nameInput = document.getElementById('profileNameInput');
  const emailInput = document.getElementById('profileEmailInput');
  const editActions = document.getElementById('profileEditActions');

  editBtn.onclick = () => {
    nameInput.readOnly = false;
    emailInput.readOnly = false;
    editActions.classList.remove('hidden');
    editBtn.style.display = 'none';
    nameInput.focus();
  };

  saveBtn.onclick = () => {
    const newName = nameInput.value.trim();
    const newEmail = emailInput.value.trim();
    if (!newName || !newEmail) { showToast('Please fill in all fields'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) { showToast('❌ Invalid email'); return; }

    const session = localStorage.getItem('studymate_session') || sessionStorage.getItem('studymate_session');
    if (session) {
      const userData = JSON.parse(session);
      const oldEmail = userData.email;
      userData.fullname = newName;
      userData.email = newEmail;
      if (localStorage.getItem('studymate_session')) {
        localStorage.setItem('studymate_session', JSON.stringify(userData));
      } else {
        sessionStorage.setItem('studymate_session', JSON.stringify(userData));
      }
      const users = JSON.parse(localStorage.getItem('studymate_users') || '[]');
      const idx = users.findIndex(u => u.email === oldEmail);
      if (idx >= 0) { users[idx].fullname = newName; users[idx].email = newEmail; }
      localStorage.setItem('studymate_users', JSON.stringify(users));
    }
    nameInput.readOnly = true;
    emailInput.readOnly = true;
    editActions.classList.add('hidden');
    editBtn.style.display = 'inline-block';
    showToast('✅ Profile updated!');
    loadUserProfile();
    loadProfilePage();
  };

  cancelBtn.onclick = () => {
    const session = localStorage.getItem('studymate_session') || sessionStorage.getItem('studymate_session');
    if (session) {
      const d = JSON.parse(session);
      nameInput.value = d.fullname || '';
      emailInput.value = d.email || '';
    }
    nameInput.readOnly = true;
    emailInput.readOnly = true;
    editActions.classList.add('hidden');
    editBtn.style.display = 'inline-block';
  };

  document.getElementById('changePasswordBtn').onclick = openChangePasswordModal;
  document.getElementById('exportDataBtn').onclick = exportUserData;
  document.getElementById('deleteAccountBtn').onclick = () => {
    if (!confirm('Delete your account and all data? This cannot be undone.')) return;
    const session = localStorage.getItem('studymate_session') || sessionStorage.getItem('studymate_session');
    if (session) {
      const userData = JSON.parse(session);
      const users = JSON.parse(localStorage.getItem('studymate_users') || '[]');
      localStorage.setItem('studymate_users', JSON.stringify(users.filter(u => u.email !== userData.email)));
    }
    ['studymate_session','studymate_flashcards','studymate_history','studymate_quizStats'].forEach(k => localStorage.removeItem(k));
    sessionStorage.removeItem('studymate_session');
    showToast('Account deleted. Redirecting...', 2000);
    setTimeout(() => window.location.href = 'login.html', 2000);
  };
}

// Export User Data
function exportUserData() {
  const data = {
    flashcards: state.flashcards,
    history: state.history,
    quizStats: state.quizStats,
    exportDate: new Date().toISOString()
  };

  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `studymate-export-${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(url);

  showToast('✅ Data exported successfully!');
}

// Load Settings Page
function loadSettingsPage() {
  const saved = JSON.parse(localStorage.getItem('studymate_settings') || '{}');

  // ── Helpers ──
  const el = id => document.getElementById(id);

  // ── Load saved values into controls ──
  if (el('themeSetting'))      el('themeSetting').value      = saved.theme            || 'dark';
  if (el('fontSizeSetting'))   el('fontSizeSetting').value   = saved.fontSize          || 'medium';
  if (el('autoSaveFlashcards')) el('autoSaveFlashcards').checked = saved.autoSaveFlashcards !== false;
  if (el('defaultNotes'))      el('defaultNotes').checked      = saved.defaultNotes      !== false;
  if (el('defaultFlashcards')) el('defaultFlashcards').checked = saved.defaultFlashcards !== false;
  if (el('defaultMCQ'))        el('defaultMCQ').checked        = saved.defaultMCQ        !== false;
  if (el('quizDifficulty'))    el('quizDifficulty').value      = saved.quizDifficulty    || 'medium';
  if (el('studyReminders'))    el('studyReminders').checked    = !!saved.studyReminders;
  if (el('achievementNotifs')) el('achievementNotifs').checked = saved.achievementNotifs !== false;
  if (el('saveHistory'))       el('saveHistory').checked       = saved.saveHistory       !== false;

  // Apply current font size visually
  applyFontSize(saved.fontSize || 'medium');

  // ── Live preview: theme changes instantly when dropdown changes ──
  if (el('themeSetting')) {
    el('themeSetting').onchange = function () {
      applyTheme(this.value);
    };
  }

  // ── Live preview: font size changes instantly ──
  if (el('fontSizeSetting')) {
    el('fontSizeSetting').onchange = function () {
      applyFontSize(this.value);
    };
  }

  // ── Save All Settings ──
  if (el('saveSettingsBtn')) {
    el('saveSettingsBtn').onclick = function () {
      const settings = {
        theme:              el('themeSetting')?.value      || 'dark',
        fontSize:           el('fontSizeSetting')?.value   || 'medium',
        autoSaveFlashcards: !!el('autoSaveFlashcards')?.checked,
        defaultNotes:       !!el('defaultNotes')?.checked,
        defaultFlashcards:  !!el('defaultFlashcards')?.checked,
        defaultMCQ:         !!el('defaultMCQ')?.checked,
        quizDifficulty:     el('quizDifficulty')?.value    || 'medium',
        studyReminders:     !!el('studyReminders')?.checked,
        achievementNotifs:  !!el('achievementNotifs')?.checked,
        saveHistory:        !!el('saveHistory')?.checked,
      };
      localStorage.setItem('studymate_settings', JSON.stringify(settings));
      applyTheme(settings.theme);
      applyFontSize(settings.fontSize);
      showToast('✅ Settings saved!');
    };
  }

  // ── Reset to Defaults ──
  if (el('resetSettingsBtn')) {
    el('resetSettingsBtn').onclick = function () {
      if (!confirm('Reset all settings to defaults?')) return;
      localStorage.removeItem('studymate_settings');
      applyTheme('dark');
      applyFontSize('medium');
      showToast('✅ Settings reset to defaults!');
      loadSettingsPage();
    };
  }

  // ── Clear All Study Data ──
  if (el('clearAllDataBtn')) {
    el('clearAllDataBtn').onclick = function () {
      if (!confirm('Clear ALL study data? This cannot be undone!')) return;
      state.flashcards = [];
      state.history    = [];
      state.quizStats  = [];
      state.quizData   = [];
      state.currentResult = null;
      saveState();
      updateStats();
      showToast('✅ All study data cleared!');
    };
  }
}

// Apply theme — single source of truth
function applyTheme(theme) {
  const resolved = (theme === 'auto')
    ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
    : theme;
  document.documentElement.setAttribute('data-theme', resolved);
  localStorage.setItem('studymate_theme', theme);
  updateDarkModeIcon(resolved);
}

// Apply font size — sets on both html and body so all rem/em/px cascade
function applyFontSize(size) {
  const map = { small: '13px', medium: '15px', large: '17px' };
  const px = map[size] || '15px';
  document.documentElement.style.fontSize = px;
  document.body.style.fontSize = px;
}

// ── Utilities ──────────────────────────────────────────────────────────────
function showToast(msg, duration = 2800) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  setTimeout(() => t.classList.add('hidden'), duration);
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function escHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// ── Navigation ─────────────────────────────────────────────────────────────
function navigateTo(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  const page = document.getElementById('page-' + pageId);
  if (page) page.classList.add('active');
  document.querySelectorAll(`[data-page="${pageId}"]`).forEach(el => el.classList.add('active'));

  // close mobile sidebar
  const sb = document.getElementById('sidebar');
  const ov = document.getElementById('sidebarOverlay');
  if (sb) sb.classList.remove('open');
  if (ov) { ov.classList.remove('visible'); ov.classList.add('hidden'); }

  if (pageId === 'dashboard') refreshDashboard();
  if (pageId === 'flashcards') renderFlashcardDeck();
  if (pageId === 'history') renderHistory();
  if (pageId === 'quiz') renderQuizPage();
  if (pageId === 'profile') { loadProfilePage(); initProfileEdit(); }
  if (pageId === 'settings') loadSettingsPage();
}

// ── API Key ────────────────────────────────────────────────────────────────
// ── API Key UI removed - using built-in key ────────────────────────────────

// ── LLM Call (Google Gemini free API) ─────────────────────────────────────
async function callLLM(prompt) {
  if (!state.apiKey) throw new Error('No API key. Please enter your Gemini API key.');
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${state.apiKey}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.4, maxOutputTokens: 8000 }
    })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error?.message || `API error ${res.status}`);
  }
  const data = await res.json();
  return data.candidates[0].content.parts[0].text.trim();
}

// ── Build Prompt ───────────────────────────────────────────────────────────
function buildPrompt(text, opts) {
  const parts = [];
  parts.push(`You are an expert educational content generator. Given the study text below, generate the requested content in strict JSON format.\n\nSTUDY TEXT:\n"""\n${text.slice(0, 6000)}\n"""\n\nGenerate a JSON object with ALL of the following keys:`);

  // Always include notes (required)
  parts.push(`"notes": "Well-structured notes with headings (use # ## ###), bullet points, and key concepts. Make it comprehensive and well-organized. Include main topics, subtopics, and important details."`);
  
  if (opts.keywords)    parts.push(`"keywords": ["keyword1", "keyword2", ...] — exactly 8 important terms`);
  if (opts.shortAnswers) parts.push(`"shortAnswers": [ { "q": "question", "a": "answer" }, ... ] — exactly 4 questions`);
  if (opts.explain)     parts.push(`"explain": [ { "topic": "topic name", "explanation": "1-2 sentence simple explanation", "difficulty": "easy|medium|hard" }, ... ] — exactly 4 topics`);
  if (opts.mcq)         parts.push(`"mcq": [ { "q": "question", "options": ["A","B","C","D"], "correct": 0 }, ... ] — exactly 5 questions, correct is 0-indexed`);

  parts.push(`\nCRITICAL REQUIREMENTS:\n1. You MUST include ALL requested keys in your response\n2. The "notes" key is REQUIRED and must contain comprehensive study notes\n3. Respond ONLY with raw valid JSON\n4. No markdown code fences (no \`\`\`)\n5. No explanations or commentary\n6. Start with { and end with }`);
  return parts.join('\n');
}

// ── Generate ───────────────────────────────────────────────────────────────
async function handleGenerate() {
  if (!state.apiKey) { showToast('⚠️ Please enter your API key first'); return; }

  const activeTab = document.querySelector('.tab-panel.active').id;
  let text = '';

  if (activeTab === 'tab-paste') {
    text = document.getElementById('studyText').value.trim();
  } else {
    text = window._uploadedText || '';
  }

  if (!text || text.length < 30) { showToast('⚠️ Please enter at least 30 characters of study text'); return; }

  const opts = {
    notes:        document.getElementById('opt-notes')?.checked || false,
    keywords:     document.getElementById('opt-keywords')?.checked || false,
    shortAnswers: document.getElementById('opt-shortanswer')?.checked || false,
    explain:      document.getElementById('opt-explain')?.checked || false,
    difficulty:   document.getElementById('opt-difficulty')?.checked || false,
    mcq:          true, // Always generate MCQ for Quiz page, but don't show in results
  };

  const btn = document.getElementById('generateBtn');
  const btnText = document.getElementById('generateBtnText');
  const spinner = document.getElementById('generateSpinner');
  btn.disabled = true;
  btnText.textContent = 'Generating...';
  spinner.classList.remove('hidden');

  try {
    const prompt = buildPrompt(text, opts);
    const raw = await callLLM(prompt);

    let parsed;
    try {
      // Strip markdown code fences if present
      let clean = raw
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```\s*$/i, '')
        .trim();
      // Find the outermost { } block
      const start = clean.indexOf('{');
      const end = clean.lastIndexOf('}');
      if (start !== -1 && end !== -1) clean = clean.slice(start, end + 1);
      parsed = JSON.parse(clean);
      console.log('AI Response parsed:', parsed); // Debug - see what AI returned
      console.log('Notes in response:', parsed.notes ? 'YES' : 'NO'); // Debug
    } catch (e) {
      throw new Error('AI returned invalid JSON. Please try again.');
    }

    state.currentResult = parsed;

    // Add to history
    const title = text.slice(0, 60).replace(/\n/g, ' ') + (text.length > 60 ? '…' : '');
    const histEntry = {
      id: uid(),
      title,
      date: new Date().toISOString(),
      result: parsed,
      textLength: text.length,
    };
    state.history.unshift(histEntry);
    if (state.history.length > 30) state.history.pop();

    // Load MCQ into quiz state (for Quiz page)
    if (parsed.mcq && parsed.mcq.length) {
      state.quizData = parsed.mcq;
      state.quizIndex = 0;
      state.quizScore = 0;
    }

    saveState();
    renderResults(parsed);
    
    showToast('✅ Study materials generated!');
  } catch (err) {
    showToast('❌ ' + err.message);
    console.error(err);
  } finally {
    btn.disabled = false;
    btnText.textContent = '🚀 Generate Study Materials';
    spinner.classList.add('hidden');
  }
}

// ── Render Results ─────────────────────────────────────────────────────────
function renderResults(data) {
  const container = document.getElementById('resultsContainer');
  container.classList.remove('hidden');

  // Notes - Always show with content
  const sNotes = document.getElementById('section-notes');
  const notesContent = document.getElementById('notesContent');
  
  if (data.notes && typeof data.notes === 'string' && data.notes.trim()) {
    sNotes.classList.remove('hidden');
    sNotes.style.display = ''; // Ensure it's visible
    const htmlNotes = markdownToHtml(data.notes);
    notesContent.innerHTML = htmlNotes;
    notesContent.style.display = ''; // Ensure content is visible
    console.log('Notes rendered successfully'); // Debug
  } else {
    // If no notes, show a message
    sNotes.classList.remove('hidden');
    sNotes.style.display = '';
    notesContent.innerHTML = '<p style="color: #888; padding: 20px;">No structured notes were generated. The AI response may not have included notes. Try generating again.</p>';
    notesContent.style.display = '';
    console.log('No notes data received, showing placeholder'); // Debug
  }

  // Keywords
  const sKw = document.getElementById('section-keywords');
  if (data.keywords && data.keywords.length) {
    sKw.classList.remove('hidden');
    document.getElementById('keywordsContent').innerHTML =
      data.keywords.map(k => `<span class="keyword-chip">${escHtml(k)}</span>`).join('');
  } else { sKw.classList.add('hidden'); }

  // Explain
  const sExp = document.getElementById('section-explain');
  if (data.explain && data.explain.length) {
    sExp.classList.remove('hidden');
    document.getElementById('explainContent').innerHTML = data.explain.map(e => `
      <div class="explain-item">
        <div class="explain-topic">
          ${escHtml(e.topic)}
          <span class="difficulty-badge diff-${e.difficulty || 'medium'}">${e.difficulty || 'medium'}</span>
        </div>
        <div class="explain-text">${escHtml(e.explanation)}</div>
      </div>`).join('');
  } else { sExp.classList.add('hidden'); }

  // Short Answers
  const sSA = document.getElementById('section-shortanswer');
  if (data.shortAnswers && data.shortAnswers.length) {
    sSA.classList.remove('hidden');
    document.getElementById('shortAnswerContent').innerHTML = data.shortAnswers.map((qa, i) => `
      <div class="short-answer-item">
        <div class="short-q">Q${i+1}. ${escHtml(qa.q)}</div>
        <button class="short-a-reveal" onclick="toggleShortAnswer(this)">▶ Show Answer</button>
        <div class="short-a" style="display:none">${escHtml(qa.a)}</div>
      </div>`).join('');
  } else { sSA.classList.add('hidden'); }

  // Flashcards and MCQ sections removed from display

  container.scrollIntoView({ behavior: 'smooth' });

  // Collapsible section headers - Structured Notes always stays open
  document.querySelectorAll('.result-section:not(.hidden)').forEach(sec => {
    const header = sec.querySelector('.result-section-header');
    if (!header) return;
    
    // Check if this is the Structured Notes section - keep it always open
    const isNotesSection = sec.id === 'section-notes';
    
    if (isNotesSection) {
      // Structured Notes: always open, no toggle, force visibility
      sec.dataset.open = 'true';
      sec.style.display = ''; // Ensure section is visible
      // Make sure ALL content inside is visible
      [...sec.children].forEach(c => {
        c.style.display = '';
      });
      console.log('Structured Notes section forced open'); // Debug
      return; // Skip adding collapsible functionality
    }
    
    // For other sections: make them collapsible
    sec.dataset.open = 'true';
    const h2 = header.querySelector('h2');
    // remove old arrow if re-rendering
    h2?.querySelectorAll('.toggle-arrow').forEach(a => a.remove());
    if (h2) h2.insertAdjacentHTML('beforeend', '<span class="toggle-arrow"> ▾</span>');
    header.style.cursor = 'pointer';
    // remove old listener by cloning
    const newHeader = header.cloneNode(true);
    header.parentNode.replaceChild(newHeader, header);
    newHeader.addEventListener('click', (e) => {
      if (e.target.tagName === 'BUTTON' || e.target.closest('button')) return;
      const isOpen = sec.dataset.open !== 'false';
      // toggle all direct children of sec except the header itself
      [...sec.children].forEach(c => {
        if (c !== newHeader) c.style.display = isOpen ? 'none' : '';
      });
      sec.dataset.open = isOpen ? 'false' : 'true';
      const arrow = newHeader.querySelector('.toggle-arrow');
      if (arrow) arrow.textContent = isOpen ? ' ▸' : ' ▾';
    });
  });
}

// Basic markdown to HTML
function markdownToHtml(md) {
  // Safety check - ensure md is a string
  if (!md || typeof md !== 'string') {
    return '';
  }
  
  return md
    .replace(/^#{3} (.+)$/gm, '<h4>$1</h4>')
    .replace(/^#{2} (.+)$/gm, '<h3>$1</h3>')
    .replace(/^# (.+)$/gm, '<h2>$1</h2>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/^[-•] (.+)$/gm, '<li>$1</li>')
    .replace(/(<li>.*<\/li>)/gs, '<ul>$1</ul>')
    .replace(/\n{2,}/g, '<br><br>')
    .replace(/\n/g, '<br>');
}

function toggleShortAnswer(btn) {
  const ansDiv = btn.nextElementSibling;
  const showing = ansDiv.style.display !== 'none';
  ansDiv.style.display = showing ? 'none' : 'block';
  btn.textContent = showing ? '▶ Show Answer' : '▼ Hide Answer';
}

// ── Flashcards ─────────────────────────────────────────────────────────────
function isFlashcardSaved(q) {
  return state.flashcards.some(fc => fc.q === q);
}

function toggleSaveFlashcard(btn, q, a) {
  const idx = state.flashcards.findIndex(fc => fc.q === q);
  if (idx >= 0) {
    state.flashcards.splice(idx, 1);
    btn.textContent = '☆'; btn.classList.remove('saved');
    showToast('Flashcard removed');
  } else {
    state.flashcards.push({ id: uid(), q, a });
    btn.textContent = '⭐'; btn.classList.add('saved');
    showToast('⭐ Flashcard saved!');
  }
  saveState();
  updateStats();
}

function saveAllFlashcards() {
  if (!state.currentResult?.flashcards) return;
  let added = 0;
  state.currentResult.flashcards.forEach(fc => {
    if (!isFlashcardSaved(fc.q)) {
      state.flashcards.push({ id: uid(), q: fc.q, a: fc.a });
      added++;
    }
  });
  saveState();
  updateStats();
  showToast(`⭐ Saved ${added} new flashcard(s)!`);
  // refresh bookmark buttons
  document.querySelectorAll('.flashcard-mini').forEach(card => {
    const btn = card.querySelector('.bookmark-btn');
    if (btn) { btn.textContent = '⭐'; btn.classList.add('saved'); }
  });
}

function renderFlashcardDeck() {
  const deck = document.getElementById('flashcardDeck');
  const nav = document.getElementById('flashcardNav');
  const query = document.getElementById('flashcardSearch').value.toLowerCase();
  const cards = state.flashcards.filter(fc =>
    fc.q.toLowerCase().includes(query) || fc.a.toLowerCase().includes(query)
  );

  if (!cards.length) {
    deck.innerHTML = `<p class="empty-msg">${query ? 'No flashcards match your search.' : 'No flashcards saved yet. Generate study materials to create some.'}</p>`;
    nav.classList.add('hidden'); return;
  }

  state.currentFlashcardIndex = Math.min(state.currentFlashcardIndex, cards.length - 1);
  const fc = cards[state.currentFlashcardIndex];

  deck.innerHTML = `
    <div class="flashcard-wrapper">
      <div class="flashcard" id="currentFlipCard">
        <div class="flashcard-front">
          <span class="flashcard-label">Question</span>
          ${escHtml(fc.q)}
          <div class="flashcard-hint">Click to reveal answer</div>
        </div>
        <div class="flashcard-back">
          <span class="flashcard-label">Answer</span>
          ${escHtml(fc.a)}
        </div>
      </div>
    </div>`;

  document.getElementById('currentFlipCard').addEventListener('click', () => {
    document.getElementById('currentFlipCard').classList.toggle('flipped');
  });

  document.getElementById('cardCounter').textContent = `${state.currentFlashcardIndex + 1} / ${cards.length}`;
  nav.classList.remove('hidden');
}

// ── Quiz ───────────────────────────────────────────────────────────────────
function renderQuizPage() {
  const intro = document.getElementById('quizIntro');
  const container = document.getElementById('quizContainer');
  const result = document.getElementById('quizResult');

  if (!state.quizData.length) {
    intro.classList.remove('hidden');
    container.classList.add('hidden');
    result.classList.add('hidden');
    return;
  }
  
  // Reset quiz state when entering quiz page
  if (state.quizIndex >= state.quizData.length) {
    state.quizIndex = 0;
    state.quizScore = 0;
  }
  
  intro.classList.add('hidden');
  result.classList.add('hidden');
  container.classList.remove('hidden');
  renderQuizQuestion();
}

function renderQuizQuestion() {
  const q = state.quizData[state.quizIndex];
  const total = state.quizData.length;
  const pct = (state.quizIndex / total) * 100;

  document.getElementById('quizProgressFill').style.width = pct + '%';
  document.getElementById('quizQNum').textContent = `Question ${state.quizIndex + 1} / ${total}`;
  document.getElementById('quizScore').textContent = `Score: ${state.quizScore}`;
  document.getElementById('quizQuestion').textContent = q.q;
  document.getElementById('quizNextBtn').classList.add('hidden');
  state.quizAnswered = false;

  // Render options WITHOUT any correct answer indicators
  document.getElementById('quizOptions').innerHTML = q.options.map((opt, i) => {
    // Clean the option text - remove any checkmarks or indicators
    const cleanOpt = String(opt).replace(/^[✓✗○●]\s*/g, '').trim();
    return `<div class="quiz-option" data-idx="${i}">${String.fromCharCode(65+i)}. ${escHtml(cleanOpt)}</div>`;
  }).join('');

  document.querySelectorAll('.quiz-option').forEach(el => {
    el.addEventListener('click', () => handleQuizAnswer(parseInt(el.dataset.idx)));
  });
}

function handleQuizAnswer(selectedIdx) {
  if (state.quizAnswered) return;
  state.quizAnswered = true;
  const q = state.quizData[state.quizIndex];
  const opts = document.querySelectorAll('.quiz-option');

  opts.forEach((el, i) => {
    el.classList.add('disabled');
    if (i === q.correct) el.classList.add('correct');
    else if (i === selectedIdx && selectedIdx !== q.correct) el.classList.add('wrong');
  });

  if (selectedIdx === q.correct) state.quizScore++;
  document.getElementById('quizScore').textContent = `Score: ${state.quizScore}`;

  const nextBtn = document.getElementById('quizNextBtn');
  const isLast = state.quizIndex >= state.quizData.length - 1;
  nextBtn.textContent = isLast ? '🏁 See Results' : 'Next →';
  nextBtn.classList.remove('hidden');
}

function advanceQuiz() {
  if (state.quizIndex >= state.quizData.length - 1) {
    showQuizResult(); return;
  }
  state.quizIndex++;
  renderQuizQuestion();
}

function showQuizResult() {
  document.getElementById('quizContainer').classList.add('hidden');
  const result = document.getElementById('quizResult');
  result.classList.remove('hidden');
  const total = state.quizData.length;
  const pct = Math.round((state.quizScore / total) * 100);
  document.getElementById('quizFinalScore').textContent = `${state.quizScore} / ${total} (${pct}%)`;
  let msg = pct >= 80 ? '🌟 Excellent! You really know this material.' :
            pct >= 60 ? '👍 Good job! A bit more review and you\'ll nail it.' :
                        '📖 Keep studying — you\'ll get there!';
  document.getElementById('quizResultMsg').textContent = msg;

  state.quizStats.push({ score: state.quizScore, total, pct, date: new Date().toISOString() });
  saveState();
  updateStats();
}

function restartQuiz() {
  state.quizIndex = 0;
  state.quizScore = 0;
  state.quizAnswered = false;
  document.getElementById('quizResult').classList.add('hidden');
  document.getElementById('quizContainer').classList.remove('hidden');
  renderQuizQuestion();
}

// ── Dashboard ──────────────────────────────────────────────────────────────
function refreshDashboard() {
  updateStats();
  const recentEl = document.getElementById('recentSessions');
  if (!state.history.length) {
    recentEl.innerHTML = '<p class="empty-msg">No sessions yet. Start a study session to see it here.</p>';
    return;
  }
  recentEl.innerHTML = state.history.slice(0, 5).map(h => `
    <div class="recent-item" onclick="loadHistoryEntry('${h.id}')">
      <div class="recent-item-left">
        <div class="recent-item-icon">📄</div>
        <div>
          <div class="recent-item-title">${escHtml(h.title)}</div>
          <div class="recent-item-meta">${new Date(h.date).toLocaleDateString()} · ${timeAgo(h.date)}</div>
        </div>
      </div>
      <div style="display:flex;align-items:center;gap:10px">
        ${h.result?.notes ? '<span class="recent-item-badge">Notes</span>' : ''}
        ${h.result?.flashcards ? '<span class="recent-item-badge">Flashcards</span>' : ''}
        <span class="recent-item-arrow">›</span>
      </div>
    </div>`).join('');

  // Update progress ring
  const total = state.history.length;
  const hasFlash = state.flashcards.length > 0;
  const hasQuiz = state.quizStats.length > 0;
  const score = Math.min(100, Math.round(
    (Math.min(total, 10) / 10 * 40) +
    (hasFlash ? 30 : 0) +
    (hasQuiz ? 30 : 0)
  ));
  const circumference = 239;
  const offset = circumference - (score / 100) * circumference;
  const ring = document.getElementById('progressRing');
  if (ring) ring.style.strokeDashoffset = offset;
  const pt = document.getElementById('progressText');
  if (pt) pt.textContent = score + '%';
  const ln = document.getElementById('leg-notes');
  const lf = document.getElementById('leg-flash');
  const lq = document.getElementById('leg-quiz');
  if (ln) ln.textContent = total > 0 ? Math.min(100, total * 10) + '%' : '0%';
  if (lf) lf.textContent = hasFlash ? Math.min(100, state.flashcards.length * 5) + '%' : '0%';
  if (lq) lq.textContent = hasQuiz ? Math.min(100, state.quizStats.length * 20) + '%' : '0%';
}

function updateStats() {
  document.getElementById('stat-sessions').textContent = state.history.length;
  document.getElementById('stat-flashcards').textContent = state.flashcards.length;
  document.getElementById('stat-quizzes').textContent = state.quizStats.length;
  if (state.quizStats.length) {
    const avg = Math.round(state.quizStats.reduce((s, q) => s + q.pct, 0) / state.quizStats.length);
    document.getElementById('stat-avg-score').textContent = avg + '%';
  } else {
    document.getElementById('stat-avg-score').textContent = '—';
  }
}

function timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

// ── History ────────────────────────────────────────────────────────────────
function renderHistory() {
  const el = document.getElementById('historyList');
  if (!state.history.length) {
    el.innerHTML = '<p class="empty-msg">No history yet.</p>'; return;
  }
  el.innerHTML = state.history.map(h => `
    <div class="history-card" onclick="loadHistoryEntry('${h.id}')">
      <div class="history-card-title">${escHtml(h.title)}</div>
      <div class="history-card-meta">
        <span>📅 ${new Date(h.date).toLocaleDateString()}</span>
        ${h.result?.flashcards ? `<span>🃏 ${h.result.flashcards.length} flashcards</span>` : ''}
        ${h.result?.mcq ? `<span>📝 ${h.result.mcq.length} MCQ</span>` : ''}
        ${h.result?.keywords ? `<span>🔑 ${h.result.keywords.length} keywords</span>` : ''}
      </div>
    </div>`).join('');
}

function loadHistoryEntry(id) {
  const entry = state.history.find(h => h.id === id);
  if (!entry) return;
  state.currentResult = entry.result;
  if (entry.result.mcq?.length) {
    state.quizData = entry.result.mcq;
    state.quizIndex = 0; state.quizScore = 0;
  }
  navigateTo('generator');
  setTimeout(() => {
    renderResults(entry.result);
    document.getElementById('resultsContainer').scrollIntoView({ behavior: 'smooth' });
  }, 50);
}

// ── File Upload ────────────────────────────────────────────────────────────
function initUpload() {
  const zone = document.getElementById('uploadZone');
  const fileInput = document.getElementById('fileInput');

  zone.addEventListener('click', () => fileInput.click());
  zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('dragover'); });
  zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
  zone.addEventListener('drop', e => {
    e.preventDefault(); zone.classList.remove('dragover');
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  });
  fileInput.addEventListener('change', () => {
    if (fileInput.files[0]) processFile(fileInput.files[0]);
  });
}

async function processFile(file) {
  const nameEl = document.getElementById('uploadFilename');
  nameEl.textContent = '⏳ Processing file...';

  try {
    // Check if api object exists and user is logged in
    if (typeof api !== 'undefined' && api.token) {
      // Use backend API to process file
      try {
        const response = await api.uploadFile(file);
        
        if (response.success) {
          window._uploadedText = response.data.text;
          nameEl.textContent = `✅ ${response.data.fileName} (${response.data.textLength} chars)`;
          showToast(`✅ File processed: ${response.data.fileType.toUpperCase()}`);
        } else {
          throw new Error(response.message || 'Failed to process file');
        }
      } catch (apiError) {
        // If backend fails, show specific error and fallback to client-side
        console.error('Backend API error:', apiError);
        
        // Check if it's a network error
        if (apiError.message.includes('fetch') || apiError.message.includes('Failed to fetch')) {
          nameEl.textContent = '⚠️ Server not responding. Using client-side processing...';
          showToast('⚠️ Backend unavailable. Processing locally...');
          // Fallback to client-side processing
          await processFileClientSide(file, nameEl);
        } else {
          throw apiError;
        }
      }
    } else {
      // Not logged in or api not available - use client-side processing
      if (typeof api !== 'undefined' && !api.token) {
        nameEl.textContent = '⚠️ Not logged in. Using client-side processing...';
        showToast('⚠️ Login for better file processing');
      }
      await processFileClientSide(file, nameEl);
    }
  } catch (error) {
    console.error('File processing error:', error);
    nameEl.textContent = `❌ Error: ${error.message}`;
    showToast(`❌ ${error.message}`);
  }
}

// Helper function for client-side file processing
async function processFileClientSide(file, nameEl) {
  if (file.name.endsWith('.txt')) {
    const text = await file.text();
    window._uploadedText = text;
    nameEl.textContent = `✅ ${file.name} (${text.length} chars)`;
    showToast('✅ Text file loaded');
  } else if (file.name.endsWith('.pdf')) {
    // Use PDF.js via CDN for PDF parsing
    try {
      if (!window.pdfjsLib) {
        nameEl.textContent = '⏳ Loading PDF library...';
        await loadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js');
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
      }
      nameEl.textContent = '⏳ Extracting PDF text...';
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await window.pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      let text = '';
      for (let i = 1; i <= Math.min(pdf.numPages, 20); i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        text += content.items.map(s => s.str).join(' ') + '\n';
      }
      window._uploadedText = text;
      nameEl.textContent = `✅ ${file.name} (${pdf.numPages} pages, ${text.length} chars)`;
      showToast('✅ PDF text extracted');
    } catch (e) {
      nameEl.textContent = `❌ PDF error: ${e.message}`;
      showToast(`❌ PDF processing failed: ${e.message}`);
      throw e;
    }
  } else if (file.name.match(/\.(pptx?|docx?)$/i)) {
    // PowerPoint or Word files need backend
    nameEl.textContent = '❌ Login required for PowerPoint/Word files';
    showToast('⚠️ Please login to process PowerPoint and Word documents');
    throw new Error('Backend required for PPTX/DOCX files. Please login.');
  } else {
    nameEl.textContent = '❌ Unsupported file type';
    showToast('⚠️ Please upload TXT or PDF files (or login for PPTX/DOCX)');
    throw new Error('Unsupported file type');
  }
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src; s.onload = resolve; s.onerror = reject;
    document.head.appendChild(s);
  });
}

// ── Download ───────────────────────────────────────────────────────────────
function downloadText(filename, content) {
  const a = document.createElement('a');
  a.href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(content);
  a.download = filename;
  a.click();
}

function downloadNotes() {
  if (!state.currentResult?.notes) { showToast('No notes to download'); return; }
  downloadText('studymate-notes.txt', state.currentResult.notes);
  showToast('⬇️ Notes downloaded!');
}

function downloadFlashcards(source) {
  const cards = source === 'deck' ? state.flashcards : state.currentResult?.flashcards;
  if (!cards?.length) { showToast('No flashcards to download'); return; }
  const content = cards.map((fc, i) => `Q${i+1}: ${fc.q}\nA${i+1}: ${fc.a}`).join('\n\n');
  downloadText('studymate-flashcards.txt', content);
  showToast('⬇️ Flashcards downloaded!');
}

// ── Search ─────────────────────────────────────────────────────────────────
function handleSearch(query) {
  const q = query.toLowerCase();
  document.querySelectorAll('.result-section').forEach(sec => {
    if (!q) { sec.classList.remove('hidden'); return; }
    const text = sec.textContent.toLowerCase();
    sec.classList.toggle('hidden', !text.includes(q));
  });
}

// ── Dark Mode ──────────────────────────────────────────────────────────────
function initDarkMode() {
  const saved = localStorage.getItem('studymate_theme') || 'dark';
  applyTheme(saved);
}

function toggleDarkMode() {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  applyTheme(next);
}

function updateDarkModeIcon(theme) {
  const icon = theme === 'dark' ? '☀️' : '🌙';
  const t1 = document.getElementById('darkModeToggle');
  if (t1) t1.textContent = icon;
}

// ── Reset ──────────────────────────────────────────────────────────────────
function handleReset() {
  if (!confirm('Reset all data? This will clear flashcards, history, and quiz stats.')) return;
  state.flashcards = [];
  state.history = [];
  state.quizStats = [];
  state.quizData = [];
  state.currentResult = null;
  window._uploadedText = '';
  const st = document.getElementById('studyText');
  if (st) st.value = '';
  const rc = document.getElementById('resultsContainer');
  if (rc) rc.classList.add('hidden');
  saveState();
  updateStats();
  showToast('🗑️ All data reset');
  navigateTo('dashboard');
}

// ── Event Wiring ───────────────────────────────────────────────────────────
function initEvents() {
  // Nav items
  document.querySelectorAll('[data-page]').forEach(el => {
    el.addEventListener('click', () => navigateTo(el.dataset.page));
  });

  // Hamburger
  document.getElementById('hamburger').addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('open');
    const ov = document.getElementById('sidebarOverlay');
    ov.classList.toggle('visible');
    ov.classList.toggle('hidden');
  });
  document.getElementById('sidebarOverlay').addEventListener('click', () => {
    document.getElementById('sidebar').classList.remove('open');
    const ov = document.getElementById('sidebarOverlay');
    ov.classList.remove('visible');
    ov.classList.add('hidden');
  });

  // Dark mode
  document.getElementById('darkModeToggle').addEventListener('click', toggleDarkMode);

  // Reset
  document.getElementById('resetBtn').addEventListener('click', handleReset);

  // Generate
  document.getElementById('generateBtn').addEventListener('click', handleGenerate);

  // Input tabs
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
    });
  });

  // Search
  document.getElementById('searchInput').addEventListener('input', e => handleSearch(e.target.value));

  // Global topbar search
  const globalSearch = document.getElementById('globalSearch');
  if (globalSearch) {
    globalSearch.addEventListener('input', e => {
      const q = e.target.value.toLowerCase();
      if (!q) return;
      // navigate to generator and search results if on that page
      if (state.currentResult) {
        navigateTo('generator');
        setTimeout(() => handleSearch(q), 60);
      }
    });
  }

  // View all link
  document.querySelectorAll('.view-all').forEach(el => {
    el.addEventListener('click', () => navigateTo(el.dataset.page || 'history'));
  });

  // Download
  const downloadNotesBtn = document.getElementById('downloadNotesBtn');
  
  if (downloadNotesBtn) downloadNotesBtn.addEventListener('click', downloadNotes);

  // Save all flashcards - removed from UI
  const saveAllFlashcardsBtn = document.getElementById('saveAllFlashcardsBtn');
  if (saveAllFlashcardsBtn) saveAllFlashcardsBtn.addEventListener('click', saveAllFlashcards);

  // Start quiz from result - removed from UI
  const startQuizFromResultBtn = document.getElementById('startQuizFromResultBtn');
  if (startQuizFromResultBtn) startQuizFromResultBtn.addEventListener('click', () => navigateTo('quiz'));

  // Flashcard search
  document.getElementById('flashcardSearch').addEventListener('input', () => renderFlashcardDeck());

  // Flashcard nav
  document.getElementById('prevCard').addEventListener('click', () => {
    const query = document.getElementById('flashcardSearch').value.toLowerCase();
    const cards = state.flashcards.filter(fc =>
      fc.q.toLowerCase().includes(query) || fc.a.toLowerCase().includes(query));
    if (state.currentFlashcardIndex > 0) { state.currentFlashcardIndex--; renderFlashcardDeck(); }
  });
  document.getElementById('nextCard').addEventListener('click', () => {
    const query = document.getElementById('flashcardSearch').value.toLowerCase();
    const cards = state.flashcards.filter(fc =>
      fc.q.toLowerCase().includes(query) || fc.a.toLowerCase().includes(query));
    if (state.currentFlashcardIndex < cards.length - 1) { state.currentFlashcardIndex++; renderFlashcardDeck(); }
  });

  // Quiz controls
  document.getElementById('quizNextBtn').addEventListener('click', advanceQuiz);
  document.getElementById('quizRestartBtn').addEventListener('click', restartQuiz);
  document.getElementById('quizRetryBtn').addEventListener('click', restartQuiz);
}

// ── Change Password Modal ──────────────────────────────────────────────────
function openChangePasswordModal() {
  document.getElementById('cpCurrentPassword').value = '';
  document.getElementById('cpNewPassword').value = '';
  document.getElementById('cpConfirmPassword').value = '';
  document.getElementById('changePasswordModal').classList.remove('hidden');
}

function closeChangePasswordModal() {
  document.getElementById('changePasswordModal').classList.add('hidden');
}

function initChangePasswordModal() {
  const modal = document.getElementById('changePasswordModal');
  if (!modal || modal._smInited) return;
  modal._smInited = true;

  document.getElementById('closeChangePasswordModal').addEventListener('click', closeChangePasswordModal);
  document.getElementById('cancelChangePassword').addEventListener('click', closeChangePasswordModal);

  // Close on backdrop click
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeChangePasswordModal();
  });

  document.getElementById('submitChangePassword').addEventListener('click', () => {
    const current = document.getElementById('cpCurrentPassword').value;
    const newPwd = document.getElementById('cpNewPassword').value;
    const confirm = document.getElementById('cpConfirmPassword').value;

    if (!current) { showToast('❌ Enter your current password'); return; }
    if (newPwd.length < 8) { showToast('❌ New password must be at least 8 characters'); return; }
    if (newPwd !== confirm) { showToast('❌ Passwords do not match'); return; }

    // Get logged-in user email from session
    const session = localStorage.getItem('studymate_session') || sessionStorage.getItem('studymate_session');
    if (!session) { showToast('❌ Not logged in'); return; }

    const userData = JSON.parse(session);
    const users = JSON.parse(localStorage.getItem('studymate_users') || '[]');
    const userIndex = users.findIndex(u => u.email === userData.email);

    if (userIndex < 0) { showToast('❌ User not found'); return; }
    if (users[userIndex].password !== current) { showToast('❌ Current password is incorrect'); return; }

    // Update password
    users[userIndex].password = newPwd;
    localStorage.setItem('studymate_users', JSON.stringify(users));

    closeChangePasswordModal();
    showToast('✅ Password updated successfully!');
  });
}

// ── Init ───────────────────────────────────────────────────────────────────
function init() {
  loadState();
  initDarkMode();
  initUpload();
  initEvents();
  initChangePasswordModal();
  navigateTo('dashboard');
  updateStats();
}

document.addEventListener('DOMContentLoaded', init);


// ── Initialize User Menu on Load ──────────────────────────────────────────
// Call this after the page loads
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initUserMenu);
} else {
  initUserMenu();
}
