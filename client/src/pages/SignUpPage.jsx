import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext.jsx';
import { formatApiError } from '../utils/formatApiError.js';

function SignUpPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [ownerName, setOwnerName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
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
        password
      });

      const { token, profile: userProfile } = res.data || {};
      if (!token || typeof userProfile !== 'object' || userProfile == null) {
        setError(
          'The server did not return a valid token or profile. Open DevTools → Network → signup response and check the API.'
        );
        return;
      }

      login(token, userProfile);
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
        <h1>Restaurant owner sign up</h1>
        <p>
          Create your account in <strong>restaurant_profile_table</strong> and{' '}
          <strong>Restaurant_Owner</strong>. You can sign in later with
          your username or email.
        </p>
      </header>
      <main className="app-main">
        <section className="card">
          <form className="owner-form" onSubmit={handleSubmit}>
            <input
              placeholder="Your name (owner) — required"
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
        </section>
      </main>
    </div>
  );
}

export default SignUpPage;
