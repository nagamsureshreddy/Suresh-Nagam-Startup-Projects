import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext.jsx';

function formatApiError(err) {
  const d = err.response?.data;
  const base = d?.message || err.message || 'Sign in failed';
  const extra = d?.reason ? ` ${d.reason}` : '';
  return `${base}${extra}`.trim();
}

function SignInPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await axios.post('/api/auth/signin', {
        identifier: identifier.trim(),
        password
      });
      login(res.data.token, res.data.profile);
      navigate('/');
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1>Restaurant owner sign in</h1>
        <p>Sign in with your <strong>username</strong> or <strong>email</strong>, then your password.</p>
      </header>
      <main className="app-main">
        <section className="card">
          <form className="owner-form" onSubmit={handleSubmit}>
            <input
              type="text"
              autoComplete="username"
              placeholder="Username or email"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              required
            />
            <input
              type="password"
              autoComplete="current-password"
              placeholder="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <div className="owner-actions">
              <button type="submit" disabled={loading}>
                {loading ? 'Signing in…' : 'Sign in'}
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
            No account? <Link to="/signup">Sign up</Link>
          </p>
        </section>
      </main>
    </div>
  );
}

export default SignInPage;
