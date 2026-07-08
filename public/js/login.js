/**
 * ============================================================
 * SIAC-ESTP — Login / Registro (login.js)
 * ============================================================
 * Lógica del formulario de autenticación.
 * ============================================================
 */

document.addEventListener('DOMContentLoaded', () => {
  // ── Elementos del DOM ─────────────────────────────────────
  const formLogin = document.getElementById('form-login');
  const formRegister = document.getElementById('form-register');
  const tabLogin = document.getElementById('tab-login');
  const tabRegister = document.getElementById('tab-register');
  const tabIndicator = document.getElementById('tab-indicator');
  const linkToRegister = document.getElementById('link-to-register');
  const linkToLogin = document.getElementById('link-to-login');

  // Errores
  const loginError = document.getElementById('login-error');
  const registerError = document.getElementById('register-error');

  // Spinners
  const loginSpinner = document.getElementById('login-spinner');
  const registerSpinner = document.getElementById('register-spinner');

  // Password toggles
  const toggleLoginPwd = document.getElementById('toggle-login-password');
  const toggleRegPwd = document.getElementById('toggle-reg-password');

  // Password strength
  const regPassword = document.getElementById('reg-password');
  const passwordBar = document.getElementById('password-bar');
  const passwordLabel = document.getElementById('password-label');

  // ── Si ya está autenticado, redirigir al dashboard ────────
  checkExistingSession();

  // ── Tabs ──────────────────────────────────────────────────
  function switchTab(tab) {
    if (tab === 'login') {
      formLogin.classList.remove('hidden');
      formRegister.classList.add('hidden');
      tabLogin.classList.add('active');
      tabRegister.classList.remove('active');
      tabIndicator.style.left = '0%';
    } else {
      formLogin.classList.add('hidden');
      formRegister.classList.remove('hidden');
      tabLogin.classList.remove('active');
      tabRegister.classList.add('active');
      tabIndicator.style.left = '50%';
    }
    // Limpiar errores al cambiar tab
    loginError.classList.add('hidden');
    registerError.classList.add('hidden');
  }

  tabLogin.addEventListener('click', () => switchTab('login'));
  tabRegister.addEventListener('click', () => switchTab('register'));
  linkToRegister.addEventListener('click', (e) => { e.preventDefault(); switchTab('register'); });
  linkToLogin.addEventListener('click', (e) => { e.preventDefault(); switchTab('login'); });

  // ── Toggle visibilidad de contraseña ─────────────────────
  function setupToggle(btn, inputId) {
    if (!btn) return;
    btn.addEventListener('click', () => {
      const input = document.getElementById(inputId);
      if (input.type === 'password') {
        input.type = 'text';
        btn.textContent = '🙈';
      } else {
        input.type = 'password';
        btn.textContent = '👁️';
      }
    });
  }
  setupToggle(toggleLoginPwd, 'login-password');
  setupToggle(toggleRegPwd, 'reg-password');

  // ── Indicador de fuerza de contraseña ─────────────────────
  if (regPassword) {
    regPassword.addEventListener('input', () => {
      const value = regPassword.value;
      const strength = getPasswordStrength(value);

      passwordBar.style.width = strength.percent + '%';
      passwordBar.className = 'password-strength__bar password-strength__bar--' + strength.level;
      passwordLabel.textContent = value.length > 0 ? strength.label : '';
      passwordLabel.className = 'password-strength__label password-strength__label--' + strength.level;
    });
  }

  function getPasswordStrength(pwd) {
    if (pwd.length === 0) return { percent: 0, level: '', label: '' };
    if (pwd.length < 6) return { percent: 20, level: 'weak', label: 'Muy débil' };

    let score = 0;
    if (pwd.length >= 6) score++;
    if (pwd.length >= 8) score++;
    if (/[a-z]/.test(pwd) && /[A-Z]/.test(pwd)) score++;
    if (/\d/.test(pwd)) score++;
    if (/[^a-zA-Z0-9]/.test(pwd)) score++;

    if (score <= 2) return { percent: 40, level: 'fair', label: 'Débil' };
    if (score === 3) return { percent: 60, level: 'good', label: 'Aceptable' };
    if (score === 4) return { percent: 80, level: 'strong', label: 'Fuerte' };
    return { percent: 100, level: 'excellent', label: 'Excelente' };
  }

  // ── Login ─────────────────────────────────────────────────
  formLogin.addEventListener('submit', async (e) => {
    e.preventDefault();
    loginError.classList.add('hidden');

    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    if (!email || !password) {
      showError(loginError, 'Complete todos los campos.');
      return;
    }

    setLoading(formLogin, loginSpinner, true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        showError(loginError, data.error || 'Error al iniciar sesión.');
        return;
      }

      // Redirigir al dashboard
      window.location.href = 'index.html';
    } catch (err) {
      showError(loginError, 'Error de conexión. Intente nuevamente.');
    } finally {
      setLoading(formLogin, loginSpinner, false);
    }
  });

  // ── Registro ──────────────────────────────────────────────
  formRegister.addEventListener('submit', async (e) => {
    e.preventDefault();
    registerError.classList.add('hidden');

    const nombre = document.getElementById('reg-nombre').value.trim();
    const email = document.getElementById('reg-email').value.trim();
    const password = document.getElementById('reg-password').value;
    const rol = document.getElementById('reg-rol').value;

    if (!nombre || !email || !password || !rol) {
      showError(registerError, 'Complete todos los campos.');
      return;
    }

    if (password.length < 6) {
      showError(registerError, 'La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    setLoading(formRegister, registerSpinner, true);

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nombre, email, password, rol }),
      });

      const data = await res.json();

      if (!res.ok) {
        showError(registerError, data.error || 'Error al registrarse.');
        return;
      }

      // Redirigir al dashboard
      window.location.href = 'index.html';
    } catch (err) {
      showError(registerError, 'Error de conexión. Intente nuevamente.');
    } finally {
      setLoading(formRegister, registerSpinner, false);
    }
  });

  // ── Helpers ───────────────────────────────────────────────
  function showError(element, message) {
    element.textContent = '❌ ' + message;
    element.classList.remove('hidden');
    element.classList.add('shake');
    setTimeout(() => element.classList.remove('shake'), 500);
  }

  function setLoading(form, spinner, loading) {
    const btn = form.querySelector('button[type="submit"]');
    const btnText = btn.querySelector('.btn__text');
    if (loading) {
      btn.disabled = true;
      btnText.textContent = 'Procesando…';
      spinner.classList.remove('hidden');
    } else {
      btn.disabled = false;
      btnText.textContent = btn.id === 'btn-login' ? 'Iniciar Sesión' : 'Crear Cuenta';
      spinner.classList.add('hidden');
    }
  }

  async function checkExistingSession() {
    try {
      const res = await fetch('/api/auth/me');
      if (res.ok) {
        window.location.href = 'index.html';
      }
    } catch {
      // No hay sesión activa, mostrar login
    }
  }
});
