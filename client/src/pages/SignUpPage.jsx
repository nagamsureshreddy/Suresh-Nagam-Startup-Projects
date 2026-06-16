import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext.jsx';
import { formatApiError } from '../utils/formatApiError.js';

function SignUpPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const [ownerName, setOwnerName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState(location.state?.from === 'order' ? 'customer' : 'owner');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await axios.post('/api/auth/signup', {
        ownerName: ownerName.trim(),
        username: username.trim(),
        email: email.trim(),
        password,
        role
      });

      const { token, profile: userProfile } = res.data || {};
      if (!token || typeof userProfile !== 'object' || userProfile == null) {
        setError(
          'The server did not return a valid token or profile. Open DevTools → Network → signup response and check the API.'
        );
        return;
      }

      login(token, userProfile);
      if (location.state?.from === 'order' && location.state?.returnTo) {
        navigate(location.state.returnTo, { replace: true });
      } else {
        navigate('/');
      }
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1>Create your account</h1>
        <p>
          Your account is saved in <strong>tbl_users</strong>. Choosing <strong>Owner</strong> also
          creates a row in <strong>Restaurant_Owner</strong>. Sign in later with your username or email.
        </p>
      </header>
      <main className="app-main">
        <section className="card">
          <form className="owner-form" onSubmit={handleSubmit}>
            <input
              placeholder="Your full name — required"
              value={ownerName}
              onChange={(e) => setOwnerName(e.target.value)}
              required
            />
            <input
              placeholder="Username (e.g. jane_diner) — letters, numbers, _ -"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              required
              minLength={3}
            />
            <input
              type="email"
              autoComplete="email"
              placeholder="Email — required"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <input
              type="password"
              autoComplete="new-password"
              placeholder="Password (min 6 characters)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
              required
            />
            <label className="owner-field-label" htmlFor="signup-role">
              Role
            </label>
            <select
              id="signup-role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              aria-label="Account role"
            >
              <option value="owner">Owner</option>
              <option value="customer">Customer</option>
            </select>
            <div className="owner-actions">
              <button type="submit" disabled={loading}>
                {loading ? 'Creating account…' : 'Sign up'}
              </button>
              <Link
                to="/"
                className="secondary-btn"
                style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
              >
                Cancel
              </Link>
            </div>
          </form>
          {error && <p className="form-error">{error}</p>}
          <p className="muted" style={{ marginTop: '1rem' }}>
            Already have an account? <Link to="/signin">Sign in</Link>
          </p>
          <details className="muted" style={{ marginTop: '1.25rem' }}>
            <summary style={{ cursor: 'pointer' }}>Resolved — test signup &amp; 500 errors</summary>
            <p style={{ marginTop: '0.5rem', fontSize: '0.9rem', lineHeight: 1.5 }}>
              From the <code>server</code> folder with the API already running, run:{' '}
              <code>npm run smoke:signup</code> — it inserts two test users (owner + customer) into{' '}
              <code>tbl_users</code> and prints HTTP status / JSON. If signup returns 500, read the{' '}
              <code>reason</code> field in the Network tab response and check the server terminal log.
            </p>
          </details>
        </section>
      </main>
    </div>
  );
}

export default SignUpPage;
