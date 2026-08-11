import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import BrandLogo from '../components/BrandLogo';
import './Auth.css';

export default function Signup() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', profile_type: 'bride' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.password) {
      setError('Please fill in all fields');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    try {
      await signup(form);
      navigate('/profile/create');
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
          <h1>Create Your Account</h1>
          <p className="auth-subtitle">Start your matrimony journey with a bride or groom profile.</p>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label>Full Name <span className="required">*</span></label>
              <input name="name" value={form.name} onChange={handleChange} placeholder="Your name" />
            </div>
            <div className="form-group">
              <label>Email <span className="required">*</span></label>
              <input type="email" name="email" value={form.email} onChange={handleChange} placeholder="you@example.com" />
            </div>
            <div className="form-group">
              <label>Password <span className="required">*</span></label>
              <input type="password" name="password" value={form.password} onChange={handleChange} placeholder="At least 6 characters" />
            </div>
            <div className="form-group">
              <label>Profile Type <span className="required">*</span></label>
              <div className="profile-type-options">
                <label className={`type-option ${form.profile_type === 'bride' ? 'selected' : ''}`}>
                  <input type="radio" name="profile_type" value="bride" checked={form.profile_type === 'bride'} onChange={handleChange} />
                  Bride
                </label>
                <label className={`type-option ${form.profile_type === 'groom' ? 'selected' : ''}`}>
                  <input type="radio" name="profile_type" value="groom" checked={form.profile_type === 'groom'} onChange={handleChange} />
                  Groom
                </label>
              </div>
            </div>
            <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
              {loading ? <><span className="loading-spinner" /> Creating account...</> : 'Sign Up'}
            </button>
          </form>

          <p className="auth-footer">
            Already have an account? <Link to="/login">Log in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
