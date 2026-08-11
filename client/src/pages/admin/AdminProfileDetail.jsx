import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../utils/api';
import '../../pages/MyProfile.css';
import './Admin.css';

function DetailRow({ label, value }) {
  if (value === null || value === undefined || value === '') return null;
  return (
    <div className="detail-row">
      <span className="detail-label">{label}</span>
      <span className="detail-value">{value}</span>
    </div>
  );
}

export default function AdminProfileDetail() {
  const { id } = useParams();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.adminGetProfile(id)
      .then((data) => setProfile(data.profile))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="loading-page">
        <span className="loading-spinner" />
        <p>Loading profile...</p>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="page-content">
        <div className="container">
          <div className="alert alert-error">{error || 'Profile not found'}</div>
          <Link to="/admin/profiles" className="btn btn-secondary">Back to Profiles</Link>
        </div>
      </div>
    );
  }

  const primaryPhoto = profile.photos?.find((p) => p.is_primary) || profile.photos?.[0];

  return (
    <div>
      <div className="page-header">
        <div className="container">
          <h1>{profile.full_name}</h1>
          <p>Admin view — full profile and account details</p>
        </div>
      </div>
      <div className="page-content">
        <div className="container">
          <Link to="/admin/profiles" className="back-link">&larr; Back to All Profiles</Link>

          <div className="my-profile-layout" style={{ marginTop: '1.5rem' }}>
            <div className="my-profile-sidebar">
              <div className="my-profile-main-photo card">
                {primaryPhoto ? (
                  <img src={primaryPhoto.photo_url} alt={profile.full_name} />
                ) : (
                  <div className="photo-placeholder">{profile.full_name?.charAt(0)}</div>
                )}
              </div>
              {profile.photos?.length > 1 && (
                <div className="my-profile-gallery">
                  {profile.photos.filter((p) => p.id !== primaryPhoto?.id).map((photo) => (
                    <img key={photo.id} src={photo.photo_url} alt="" />
                  ))}
                </div>
              )}
            </div>

            <div className="my-profile-details card">
              <div className="detail-section admin-account-box">
                <h3>Account Information</h3>
                <DetailRow label="Account Name" value={profile.account?.name} />
                <DetailRow label="Email" value={profile.account?.email} />
                <DetailRow label="User ID" value={profile.account?.id} />
                <DetailRow label="Account Type" value={profile.account?.profile_type} />
                <DetailRow label="Role" value={profile.account?.role} />
              </div>

              <div className="profile-header-info">
                <h2>{profile.full_name}</h2>
                <p className="profile-meta">
                  {profile.age} years · {profile.profile_type} · {profile.marital_status}
                </p>
                <p className="profile-location">
                  {[profile.city, profile.state, profile.country].filter(Boolean).join(', ')}
                </p>
              </div>

              <div className="detail-section">
                <h3>Background</h3>
                <DetailRow label="Date of Birth" value={profile.date_of_birth} />
                <DetailRow label="Height" value={profile.height} />
                <DetailRow label="Religion" value={profile.religion} />
                <DetailRow label="Community" value={profile.community} />
                <DetailRow label="Mother Tongue" value={profile.mother_tongue} />
                <DetailRow label="Education" value={profile.education} />
                <DetailRow label="Occupation" value={profile.occupation} />
              </div>

              {profile.about_me && (
                <div className="detail-section">
                  <h3>About Me</h3>
                  <p className="detail-text">{profile.about_me}</p>
                </div>
              )}

              {profile.family_details && (
                <div className="detail-section">
                  <h3>Family Details</h3>
                  <p className="detail-text">{profile.family_details}</p>
                </div>
              )}

              {profile.partner_expectations && (
                <div className="detail-section">
                  <h3>Partner Expectations</h3>
                  <p className="detail-text">{profile.partner_expectations}</p>
                </div>
              )}

              {profile.custom_fields?.length > 0 && (
                <div className="detail-section">
                  <h3>Additional Information</h3>
                  {profile.custom_fields.map((field) => (
                    <DetailRow key={field.id} label={field.label} value={field.value} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
