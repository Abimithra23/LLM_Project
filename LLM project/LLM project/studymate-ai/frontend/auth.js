/* ===== Auth Pages JavaScript ===== */

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initPasswordToggle();
  initPasswordStrength();
  initForms();
});

// Theme Management
function initTheme() {
  const themeToggle = document.getElementById('themeToggle');
  const savedTheme = localStorage.getItem('studymate_theme') || 'dark';
  
  document.documentElement.setAttribute('data-theme', savedTheme);
  updateThemeIcon(savedTheme);

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const currentTheme = document.documentElement.getAttribute('data-theme');
      const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
      
      document.documentElement.setAttribute('data-theme', newTheme);
      localStorage.setItem('studymate_theme', newTheme);
      updateThemeIcon(newTheme);
    });
  }
}

function updateThemeIcon(theme) {
  const icon = document.querySelector('.theme-icon');
  if (icon) {
    icon.textContent = theme === 'dark' ? '☀️' : '🌙';
  }
}

// Password Toggle
function initPasswordToggle() {
  const toggleButtons = document.querySelectorAll('.toggle-password');
  
  toggleButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const input = btn.parentElement.querySelector('input');
      const icon = btn.querySelector('.eye-icon');
      
      if (input.type === 'password') {
        input.type = 'text';
        icon.textContent = '👁️‍🗨️';
      } else {
        input.type = 'password';
        icon.textContent = '👁️';
      }
    });
  });
}

// Password Strength Indicator (Register page)
function initPasswordStrength() {
  const passwordInput = document.getElementById('password');
  const strengthFill = document.getElementById('strengthFill');
  const strengthText = document.getElementById('strengthText');

  if (!passwordInput || !strengthFill || !strengthText) return;

  passwordInput.addEventListener('input', () => {
    const password = passwordInput.value;
    const strength = calculatePasswordStrength(password);

    // Remove all strength classes
    strengthFill.classList.remove('weak', 'medium', 'strong');
    strengthText.classList.remove('weak', 'medium', 'strong');

    if (password.length === 0) {
      strengthFill.style.width = '0%';
      strengthText.textContent = 'Enter a password';
      return;
    }

    if (strength.score < 3) {
      strengthFill.classList.add('weak');
      strengthText.classList.add('weak');
      strengthText.textContent = 'Weak password';
    } else if (strength.score < 5) {
      strengthFill.classList.add('medium');
      strengthText.classList.add('medium');
      strengthText.textContent = 'Medium strength';
    } else {
      strengthFill.classList.add('strong');
      strengthText.classList.add('strong');
      strengthText.textContent = 'Strong password';
    }
  });
}

function calculatePasswordStrength(password) {
  let score = 0;

  if (!password) return { score: 0 };

  // Length
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;

  // Character types
  if (/[a-z]/.test(password)) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^a-zA-Z0-9]/.test(password)) score++;

  return { score };
}

// Form Handling
function initForms() {
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');

  if (loginForm) {
    loginForm.addEventListener('submit', handleLogin);
  }

  if (registerForm) {
    registerForm.addEventListener('submit', handleRegister);
  }

  // Forgot password link
  const forgotLink = document.querySelector('.forgot-link');
  if (forgotLink) {
    forgotLink.addEventListener('click', (e) => {
      e.preventDefault();
      const email = document.getElementById('email')?.value.trim();
      if (!email) {
        showToast('Enter your email address first, then click Forgot Password.', 'info');
        return;
      }
      const users = JSON.parse(localStorage.getItem('studymate_users') || '[]');
      const user = users.find(u => u.email === email);
      if (!user) {
        showToast('No account found with that email.', 'error');
        return;
      }
      // Show password inline (localStorage-based app — no email sending)
      showToast(`Your password is: ${user.password}`, 'info');
    });
  }

  // Social login buttons removed
}

// Login Handler
async function handleLogin(e) {
  e.preventDefault();

  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  const remember = document.getElementById('remember').checked;

  if (!validateEmail(email)) {
    showToast('Please enter a valid email address', 'error');
    return;
  }

  if (password.length < 6) {
    showToast('Password must be at least 6 characters', 'error');
    return;
  }

  const btn = document.getElementById('loginBtn');
  setButtonLoading(btn, true);

  // Simulate API call
  setTimeout(() => {
    // For demo: check if user exists in localStorage
    const users = JSON.parse(localStorage.getItem('studymate_users') || '[]');
    const user = users.find(u => u.email === email && u.password === password);

    if (user) {
      // Store session
      if (remember) {
        localStorage.setItem('studymate_session', JSON.stringify({ email, fullname: user.fullname, loggedIn: true }));
      } else {
        sessionStorage.setItem('studymate_session', JSON.stringify({ email, fullname: user.fullname, loggedIn: true }));
      }

      showToast('✅ Login successful! Welcome back!', 'success');
      setTimeout(() => {
        window.location.href = 'index.html';
      }, 1500);
    } else {
      showToast('❌ Invalid email or password', 'error');
      setButtonLoading(btn, false);
    }
  }, 1500);
}

// Register Handler
async function handleRegister(e) {
  e.preventDefault();

  const fullname = document.getElementById('fullname').value.trim();
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  const confirmPassword = document.getElementById('confirmPassword').value;
  const termsAccepted = document.getElementById('terms').checked;

  // Validation
  if (fullname.length < 2) {
    showToast('Please enter your full name', 'error');
    return;
  }

  if (!validateEmail(email)) {
    showToast('Please enter a valid email address', 'error');
    return;
  }

  if (password.length < 8) {
    showToast('Password must be at least 8 characters', 'error');
    return;
  }

  if (password !== confirmPassword) {
    showToast('Passwords do not match', 'error');
    return;
  }

  if (!termsAccepted) {
    showToast('Please accept the Terms & Conditions', 'error');
    return;
  }

  const btn = document.getElementById('registerBtn');
  setButtonLoading(btn, true);

  // Simulate API call
  setTimeout(() => {
    // For demo: store user in localStorage
    const users = JSON.parse(localStorage.getItem('studymate_users') || '[]');
    
    // Check if email already exists
    if (users.some(u => u.email === email)) {
      showToast('Email already registered', 'error');
      setButtonLoading(btn, false);
      return;
    }

    // Add new user
    users.push({
      id: Date.now().toString(),
      fullname,
      email,
      password, // In production, NEVER store plain passwords!
      createdAt: new Date().toISOString()
    });

    localStorage.setItem('studymate_users', JSON.stringify(users));

    // Don't auto-login - redirect to login page
    showToast('Account created successfully! Please login.', 'success');
    setTimeout(() => {
      window.location.href = 'login.html';
    }, 1500);
  }, 1500);
}

// Utilities
function validateEmail(email) {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
}

function setButtonLoading(btn, loading) {
  const btnText = btn.querySelector('.btn-text');
  const spinner = btn.querySelector('.btn-spinner');

  if (loading) {
    btnText.style.display = 'none';
    spinner.classList.remove('hidden');
    btn.disabled = true;
  } else {
    btnText.style.display = 'block';
    spinner.classList.add('hidden');
    btn.disabled = false;
  }
}

function showToast(message, type = 'info') {
  const toast = document.getElementById('toast');
  
  toast.textContent = message;
  toast.classList.remove('hidden');

  // Auto-hide after 3 seconds
  setTimeout(() => {
    toast.classList.add('hidden');
  }, 3000);
}

// Check if already logged in
function checkAuth() {
  const session = localStorage.getItem('studymate_session') || sessionStorage.getItem('studymate_session');
  
  if (session) {
    const { loggedIn } = JSON.parse(session);
    if (loggedIn && (window.location.pathname.includes('login.html') || window.location.pathname.includes('register.html'))) {
      // User is already logged in, redirect to dashboard
      window.location.href = 'index.html';
    }
  }
}

// Check auth on page load
checkAuth();
