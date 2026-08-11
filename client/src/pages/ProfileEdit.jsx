import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../utils/api';
import ProfileForm from '../components/ProfileForm';
import PhotoManager from '../components/PhotoManager';

export default function ProfileEdit() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadProfile = () => {
    api.getMyProfile()
      .then((data) => {
        if (!data.profile) {
          navigate('/profile/create');
          return;
        }
        setProfile(data.profile);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadProfile();
  }, [navigate]);

  const handleSubmit = async (formData) => {
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const { profile: updated } = await api.updateProfile(formData);
      setProfile(updated);
      setSuccess('Profile updated successfully');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-page">
        <span className="loading-spinner" />
        <p>Loading profile...</p>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div className="container">
          <h1>Edit Profile</h1>
          <p>Update your information and manage your photos.</p>
        </div>
      </div>
      <div className="page-content">
        <div className="container">
          {error && <div className="alert alert-error">{error}</div>}
          {success && <div className="alert alert-success">{success}</div>}

          <div className="card" style={{ padding: '2rem', marginBottom: '2rem' }}>
            <PhotoManager photos={profile?.photos || []} onUpdate={loadProfile} />
          </div>

          <ProfileForm
            initialData={profile}
            onSubmit={handleSubmit}
            loading={saving}
            submitLabel="Update Profile"
          />
        </div>
      </div>
    </div>
  );
}
