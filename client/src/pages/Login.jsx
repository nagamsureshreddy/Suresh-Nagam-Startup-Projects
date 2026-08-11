import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import BrandLogo from '../components/BrandLogo';
import './Auth.css';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email.trim() || !form.password) {
      setError('Please enter email/user ID and password');
      return;
    }

    setLoading(true);
    try {
      const data = await login(form);
      navigate(data.user?.role === 'admin' ? '/admin' : '/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="container">
        <div className="auth-card card">
          <div className="auth-brand">
            <BrandLogo variant="full" showText={false} />
          </div>
          <h1>Welcome Back</h1>
          <p className="auth-subtitle">Log in to manage your profile and browse matches.</p>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Email or User ID <span className="required">*</span></label>
              <input type="text" name="email" value={form.email} onChange={handleChange} placeholder="you@example.com or admin" autoComplete="username" />
            </div>
            <div className="form-group">
              <label>Password <span className="required">*</span></label>
              <input type="password" name="password" value={form.password} onChange={handleChange} placeholder="Your password" />
            </div>
            <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
              {loading ? <><span className="loading-spinner" /> Logging in...</> : 'Log In'}
            </button>
          </form>

          <p className="auth-footer">
            Don&apos;t have an account? <Link to="/signup">Create one</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
