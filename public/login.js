'use strict';
const { useState, useEffect } = React;

const ROLE_PORTALS = {
  admin:    '/admin.html',
  broker:   '/broker.html',
  porter:   '/porter.html',
  customer: '/customer.html',
};

function redirect(role) {
  window.location.href = ROLE_PORTALS[role] || '/customer.html';
}

// Ping server first to handle Render free-tier cold starts
async function pingServer() {
  try {
    const r = await fetch('/api/health', { cache: 'no-store' });
    return r.ok;
  } catch(e) { return false; }
}

// Safe fetch that always returns JSON, retries on cold-start HTML responses
async function fetchJSON(url, opts) {
  // Try up to 4 times with increasing delays (handles 30s Render cold start)
  const delays = [0, 2000, 4000, 6000];
  for (let i = 0; i < delays.length; i++) {
    if (delays[i] > 0) await new Promise(r => setTimeout(r, delays[i]));
    try {
      const r = await fetch(url, opts);
      const ct = r.headers.get('content-type') || '';
      if (!ct.includes('json')) {
        // Got HTML — server still waking up
        if (i < delays.length - 1) continue;
        throw new Error('Server is starting up. Please wait a moment and try again.');
      }
      return r;
    } catch(e) {
      if (i === delays.length - 1) throw e;
      // Network error — keep retrying
    }
  }
}

function LoginApp() {
  const [mode,     setMode]     = useState('login');
  const [name,     setName]     = useState('');
  const [email,    setEmail]    = useState('');
  const [pwd,      setPwd]      = useState('');
  const [showPwd,  setShowPwd]  = useState(false);
  const [error,    setError]    = useState('');
  const [loading,  setLoading]  = useState(false);
  const [checking, setChecking] = useState(true);

  // Auto-redirect if already logged in
  useEffect(() => {
    const token = localStorage.getItem('fc_auth_token');
    if (!token) { setChecking(false); return; }
    fetch('/api/auth/me', { headers: { 'x-auth-token': token } })
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(user => redirect(user.role))
      .catch(() => {
        localStorage.removeItem('fc_auth_token');
        localStorage.removeItem('fc_auth_user');
        setChecking(false);
      });
  }, []);

  async function submit() {
    setError('');
    if (!email.trim() || !pwd) { setError('Please fill in all fields.'); return; }
    if (mode === 'signup' && !name.trim()) { setError('Please enter your name.'); return; }
    if (mode === 'signup' && pwd.length < 6) { setError('Password must be at least 6 characters.'); return; }

    setLoading(true);
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/signup';
      const r = await fetchJSON(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), email: email.trim(), password: pwd })
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error || 'Something went wrong.');
      localStorage.setItem('fc_auth_token', data.token);
      localStorage.setItem('fc_auth_user', JSON.stringify(data.user));
      redirect(data.user.role);
    } catch(e) {
      setError(e.message || 'Could not connect to server. Please try again.');
      setLoading(false);
    }
  }

  // Loading spinner
  if (checking) {
    return React.createElement('div', {
      style: { minHeight: '100vh', background: '#06070d', display: 'flex',
               alignItems: 'center', justifyContent: 'center' }
    }, React.createElement('div', { style: { textAlign: 'center' } },
      React.createElement('div', { style: { fontSize: 40, marginBottom: 12 } }, '🚗'),
      React.createElement('div', { style: { color: '#555', fontSize: 12, letterSpacing: 3 } }, 'LOADING…')
    ));
  }

  const S = {
    page: {
      minHeight: '100vh', background: '#06070d',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '24px 16px', fontFamily: '-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif'
    },
    card: {
      width: '100%', maxWidth: 400,
      background: '#0a0b11', border: '1px solid rgba(255,255,255,.08)',
      borderRadius: 20, padding: '36px 32px',
      boxShadow: '0 24px 80px rgba(0,0,0,.6)'
    },
    logo: {
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      gap: 8, marginBottom: 28
    },
    logoIcon: { fontSize: 24 },
    logoText: {
      fontSize: 11, letterSpacing: 4, color: 'rgba(255,255,255,.35)',
      textTransform: 'uppercase', fontWeight: 700
    },
    heading: {
      color: '#fff', fontSize: 22, fontWeight: 700,
      fontFamily: 'Georgia,serif', marginBottom: 6, textAlign: 'center'
    },
    sub: {
      color: 'rgba(255,255,255,.3)', fontSize: 13, lineHeight: 1.6,
      textAlign: 'center', marginBottom: 28
    },
    toggle: {
      display: 'flex', background: 'rgba(255,255,255,.05)',
      borderRadius: 10, padding: 3, marginBottom: 22
    },
    inp: {
      width: '100%', background: 'rgba(255,255,255,.06)',
      border: '1px solid rgba(255,255,255,.1)', borderRadius: 10,
      color: '#fff', padding: '13px 16px', fontSize: 14, outline: 'none',
      boxSizing: 'border-box', fontFamily: 'inherit', marginBottom: 12,
      transition: 'border .2s'
    },
    btn: {
      width: '100%',
      background: loading ? 'rgba(255,255,255,.08)' : 'linear-gradient(135deg,#c8a84b,#9a6f28)',
      border: 'none', borderRadius: 10,
      color: loading ? 'rgba(255,255,255,.3)' : '#000',
      fontSize: 15, fontWeight: 800, padding: '14px',
      cursor: loading ? 'default' : 'pointer',
      fontFamily: 'inherit', letterSpacing: .5, marginTop: 4
    },
    err: {
      background: 'rgba(239,68,68,.1)', border: '1px solid rgba(239,68,68,.3)',
      borderRadius: 8, padding: '10px 14px', color: '#f87171',
      fontSize: 12, marginBottom: 14, lineHeight: 1.5
    },
    info: {
      marginTop: 20, padding: '12px 14px',
      background: 'rgba(255,255,255,.03)',
      border: '1px solid rgba(255,255,255,.06)', borderRadius: 10,
      color: 'rgba(255,255,255,.2)', fontSize: 11, lineHeight: 1.8
    }
  };

  return React.createElement('div', { style: S.page },
    React.createElement('div', { style: S.card },

      // Logo
      React.createElement('div', { style: S.logo },
        React.createElement('span', { style: S.logoIcon }, '🚗'),
        React.createElement('span', { style: S.logoText }, 'Fleet Command')
      ),

      // Heading
      React.createElement('h2', { style: S.heading },
        mode === 'login' ? 'Welcome back' : 'Create account'
      ),
      React.createElement('p', { style: S.sub },
        mode === 'login'
          ? 'Sign in to access your Fleet Command portal.'
          : 'New accounts start as Customer — admin can upgrade your role.'
      ),

      // Mode toggle
      React.createElement('div', { style: S.toggle },
        ...['login','signup'].map(m =>
          React.createElement('button', {
            key: m,
            onClick: () => { setMode(m); setError(''); },
            style: {
              flex: 1, padding: '9px', borderRadius: 8, border: 'none',
              background: mode === m ? 'rgba(255,255,255,.12)' : 'transparent',
              color: mode === m ? '#fff' : 'rgba(255,255,255,.3)',
              fontSize: 13, fontWeight: mode === m ? 700 : 400,
              cursor: 'pointer', fontFamily: 'inherit', transition: 'all .15s'
            }
          }, m === 'login' ? 'Sign In' : 'Sign Up')
        )
      ),

      // Name (signup only)
      mode === 'signup' && React.createElement('input', {
        type: 'text', placeholder: 'Full Name', value: name,
        onChange: e => setName(e.target.value),
        style: S.inp, autoComplete: 'name'
      }),

      // Email
      React.createElement('input', {
        type: 'email', placeholder: 'Email Address', value: email,
        onChange: e => setEmail(e.target.value),
        style: S.inp, autoComplete: 'email'
      }),

      // Password with show/hide
      React.createElement('div', { style: { position: 'relative', marginBottom: error ? 4 : 0 } },
        React.createElement('input', {
          type: showPwd ? 'text' : 'password',
          placeholder: mode === 'signup' ? 'Password (min 6 chars)' : 'Password',
          value: pwd,
          onChange: e => setPwd(e.target.value),
          onKeyDown: e => e.key === 'Enter' && submit(),
          style: { ...S.inp, paddingRight: 48, marginBottom: 0 },
          autoComplete: mode === 'login' ? 'current-password' : 'new-password'
        }),
        React.createElement('button', {
          onClick: () => setShowPwd(v => !v),
          style: {
            position: 'absolute', right: 14, top: '50%',
            transform: 'translateY(-50%)', background: 'none', border: 'none',
            color: 'rgba(255,255,255,.3)', fontSize: 14, cursor: 'pointer', padding: 0
          }
        }, showPwd ? '🙈' : '👁')
      ),

      // Error
      error && React.createElement('div', { style: { ...S.err, marginTop: 12 } }, '⚠ ' + error),

      // Submit
      React.createElement('button', {
        onClick: submit, disabled: loading, style: S.btn
      }, loading ? '⏳ Connecting…' : mode === 'login' ? 'Sign In →' : 'Create Account →'),

      // Info
      React.createElement('div', { style: S.info },
        mode === 'signup'
          ? React.createElement(React.Fragment, null,
              React.createElement('div', null, '✓ New accounts start as Customer'),
              React.createElement('div', null, '✓ Browse and book luxury vehicles'),
              React.createElement('div', null, '✓ Admin can grant you additional access')
            )
          : React.createElement(React.Fragment, null,
              React.createElement('div', null, '🚗 Customer — browse & book'),
              React.createElement('div', null, '🤝 Broker — manage bookings'),
              React.createElement('div', null, '🔑 Porter — delivery jobs'),
              React.createElement('div', null, '👑 Admin — full fleet control'),
              React.createElement('div', { style: { marginTop: 8, color: 'rgba(255,255,255,.15)', fontSize: 10 } }, '⏱ First sign-in may take ~15s on free hosting')
            )
      )
    )
  );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(React.createElement(LoginApp));
