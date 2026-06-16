import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext.jsx';
import { formatApiError } from '../utils/formatApiError.js';

function SignInPage() {
  const navigate = useNavigate();
  const location = useLocation();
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
      let next = '/';
      if (location.state?.from === 'register') next = '/register-restaurant';
      else if (location.state?.from === 'order' && location.state?.returnTo) next = location.state.returnTo;
      else if (location.state?.from === 'profile') next = '/profile';
      else if (typeof location.state?.from === 'string' && location.state.from.startsWith('/')) {
        next = location.state.from;
      }
      navigate(next, { replace: true });
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1>Sign in</h1>
        <p>Sign in with your <strong>username</strong> or <strong>email</strong> to order from restaurants or manage your account.</p>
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
            No account? <Link to="/signup" state={location.state}>Sign up</Link>
          </p>
        </section>
      </main>
    </div>
  );
}

export default SignInPage;
