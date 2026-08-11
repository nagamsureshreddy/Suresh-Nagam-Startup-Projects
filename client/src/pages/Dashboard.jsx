import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api, getFirstName } from '../utils/api';
import './Dashboard.css';

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [profileData, setProfileData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getMyProfile()
      .then(setProfileData)
      .catch(() => setProfileData({ profile: null, completion: 0 }))
      .finally(() => setLoading(false));
  }, []);

  const profile = profileData?.profile;
  const completion = profileData?.completion || 0;
  const primaryPhoto = profile?.photos?.find((p) => p.is_primary) || profile?.photos?.[0];

  if (loading) {
    return (
      <div className="loading-page">
        <span className="loading-spinner" />
        <p>Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div className="dashboard-page">
      <div className="page-header">
        <div className="container">
          <h1>Welcome, {user?.name ? getFirstName(user.name) : 'Member'}</h1>
          <p>Manage your matrimony profile and discover compatible matches.</p>
        </div>
      </div>

      <div className="page-content">
        <div className="container">
          <div className="dashboard-grid">
            <div className="dashboard-card card dashboard-main">
              <div className="dashboard-photo">
                {primaryPhoto ? (
                  <img src={primaryPhoto.photo_url} alt="Your profile" />
                ) : (
                  <div className="dashboard-photo-placeholder">
                    <span>{user?.name?.charAt(0) || '?'}</span>
                  </div>
                )}
              </div>
              <div className="dashboard-info">
                <h2>{profile?.full_name || user?.name || 'Your Profile'}</h2>
                <p className="profile-type-badge">{profile?.profile_type || user?.profile_type}</p>

                <div className="completion-section">
                  <div className="completion-header">
                    <span>Profile Completion</span>
                    <strong>{completion}%</strong>
                  </div>
                  <div className="completion-bar">
                    <div className="completion-fill" style={{ width: `${completion}%` }} />
                  </div>
                </div>

                {!profile && (
                  <div className="alert alert-info">
                    You haven&apos;t created your profile yet. Complete it to start browsing matches.
                  </div>
                )}

                <div className="dashboard-actions">
                  {profile ? (
                    <>
                      <Link to="/profile/me" className="btn btn-primary">View My Profile</Link>
                      <Link to="/profile/edit" className="btn btn-secondary">Edit Profile</Link>
                    </>
                  ) : (
                    <Link to="/profile/create" className="btn btn-primary">Create Profile</Link>
                  )}
                  <Link to="/browse" className="btn btn-secondary">Browse Profiles</Link>
                  <button className="btn btn-secondary" onClick={logout}>Logout</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
