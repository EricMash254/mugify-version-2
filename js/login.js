document.addEventListener('DOMContentLoaded', () => {
  const USER_KEY = 'mugify_user';

  const tabs = document.querySelectorAll('[data-auth-tab]');
  const loginForm = document.getElementById('login-form');
  const signupForm = document.getElementById('signup-form');
  const loginMsg = document.getElementById('login-message');
  const signupMsg = document.getElementById('signup-message');
  const forgotBtn = document.getElementById('forgot-password-btn');
  const toggleButtons = document.querySelectorAll('.password-toggle');

  function showMessage(el, text, isError = false) {
    el.textContent = text;
    el.classList.toggle('is-error', isError);
    el.hidden = false;
  }

  // Switch between Log In and Create Account tabs
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.authTab;
      tabs.forEach(t => {
        const active = t.dataset.authTab === target;
        t.classList.toggle('active', active);
        t.setAttribute('aria-selected', String(active));
      });

      loginForm.hidden = target !== 'login';
      signupForm.hidden = target !== 'signup';
      loginMsg.hidden = true;
      signupMsg.hidden = true;
    });
  });

  // Show / Hide password toggles
  toggleButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const input = document.getElementById(btn.dataset.toggle);
      if (!input) return;
      const isPassword = input.type === 'password';
      input.type = isPassword ? 'text' : 'password';
      btn.textContent = isPassword ? 'Hide' : 'Show';
      btn.setAttribute('aria-label', isPassword ? 'Hide password' : 'Show password');
    });
  });

  // Forgot password feedback
  if (forgotBtn) {
    forgotBtn.addEventListener('click', () => {
      const identifier = document.getElementById('login-identifier').value.trim();
      if (!identifier) {
        showMessage(loginMsg, 'Enter your email or WhatsApp number above first, then click Forgot password.', true);
        return;
      }
      showMessage(loginMsg, `Reset instructions will be sent to ${identifier}.`);
    });
  }

  // Handle Log In submit
  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const identifier = document.getElementById('login-identifier').value.trim();
    const password = document.getElementById('login-password').value;

    if (!identifier || password.length < 6) {
      showMessage(loginMsg, 'Please enter your email/WhatsApp number and a valid password (6+ characters).', true);
      return;
    }

    localStorage.setItem(USER_KEY, JSON.stringify({ identifier, loggedInAt: Date.now() }));
    showMessage(loginMsg, 'Signed in! Redirecting you to the Custom Mug Studio...');
    setTimeout(() => {
      window.location.href = 'customize.html';
    }, 800);
  });

  // Handle Create Account submit
  signupForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('signup-name').value.trim();
    const whatsapp = document.getElementById('signup-whatsapp').value.trim();
    const email = document.getElementById('signup-email').value.trim();
    const password = document.getElementById('signup-password').value;

    if (!name || !whatsapp || !email || password.length < 6) {
      showMessage(signupMsg, 'Please fill in all fields and choose a password of at least 6 characters.', true);
      return;
    }

    localStorage.setItem(USER_KEY, JSON.stringify({ name, whatsapp, email, loggedInAt: Date.now() }));
    showMessage(signupMsg, `Welcome to Mugify, ${name}! Redirecting you to the studio...`);
    setTimeout(() => {
      window.location.href = 'customize.html';
    }, 900);
  });
});