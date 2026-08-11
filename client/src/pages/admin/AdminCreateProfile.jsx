import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../utils/api';
import ProfileForm from '../../components/ProfileForm';
import './Admin.css';

export default function AdminCreateProfile() {
  const navigate = useNavigate();
  const [account, setAccount] = useState({
    name: '',
    email: '',
    password: '',
    profile_type: 'bride',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleAccountChange = (e) => {
    setAccount((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (profileData) => {
    if (!account.name.trim() || !account.email.trim() || !account.password) {
      setError('Account name, email, and password are required');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const { profile } = await api.adminCreateProfile({
        ...account,
        ...profileData,
        profile_type: account.profile_type,
      });
      setSuccess(`Profile created for ${profile.full_name}`);
      setTimeout(() => navigate(`/admin/profiles/${profile.id}`), 800);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div className="container">
          <h1>Create Profile</h1>
          <p>Create a new user account and matrimony profile.</p>
        </div>
      </div>
      <div className="page-content">
        <div className="container">
          {error && <div className="alert alert-error">{error}</div>}
          {success && <div className="alert alert-success">{success}</div>}

          <div className="card admin-account-card">
            <h2>Account Details</h2>
            <p className="cultural-divider">✦</p>
            <div className="form-row">
              <div className="form-group">
                <label>Account Name <span className="required">*</span></label>
                <input name="name" value={account.name} onChange={handleAccountChange} placeholder="User's name" />
              </div>
              <div className="form-group">
                <label>Email <span className="required">*</span></label>
                <input name="email" value={account.email} onChange={handleAccountChange} placeholder="user@example.com" />
              </div>
            </div>
            <div className="form-row">
              <div className="form-group">
                <label>Password <span className="required">*</span></label>
                <input type="password" name="password" value={account.password} onChange={handleAccountChange} placeholder="At least 6 characters" />
              </div>
              <div className="form-group">
                <label>Profile Type <span className="required">*</span></label>
                <select name="profile_type" value={account.profile_type} onChange={handleAccountChange}>
                  <option value="bride">Bride</option>
                  <option value="groom">Groom</option>
                </select>
              </div>
            </div>
          </div>

          <ProfileForm
            initialData={{ profile_type: account.profile_type }}
            onSubmit={handleSubmit}
            loading={loading}
            submitLabel="Create Profile"
          />
        </div>
      </div>
    </div>
  );
}
