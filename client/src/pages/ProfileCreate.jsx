import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../utils/api';
import ProfileForm from '../components/ProfileForm';

export default function ProfileCreate() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (formData) => {
    setLoading(true);
    setError('');
    try {
      await api.createProfile(formData);
      navigate('/profile/edit');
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
          <h1>Create Your Profile</h1>
          <p>Complete your {user?.profile_type || 'bride/groom'} profile to start connecting.</p>
        </div>
      </div>
      <div className="page-content">
        <div className="container">
          {error && <div className="alert alert-error">{error}</div>}
          <ProfileForm
            initialData={{ profile_type: user?.profile_type || 'bride' }}
            onSubmit={handleSubmit}
            loading={loading}
            submitLabel="Save & Continue"
          />
        </div>
      </div>
    </div>
  );
}
