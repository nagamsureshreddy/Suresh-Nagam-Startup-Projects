import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, calculateAge } from '../utils/api';
import './MyProfile.css';

function DetailRow({ label, value }) {
  if (!value) return null;
  return (
    <div className="detail-row">
      <span className="detail-label">{label}</span>
      <span className="detail-value">{value}</span>
    </div>
  );
}

export default function MyProfile() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getMyProfile()
      .then((data) => {
        if (!data.profile) {
          navigate('/profile/create');
          return;
        }
        setProfile(data.profile);
      })
      .finally(() => setLoading(false));
  }, [navigate]);

  if (loading) {
    return (
      <div className="loading-page">
        <span className="loading-spinner" />
        <p>Loading profile...</p>
      </div>
    );
  }

  const primaryPhoto = profile.photos?.find((p) => p.is_primary) || profile.photos?.[0];
  const otherPhotos = profile.photos?.filter((p) => p.id !== primaryPhoto?.id) || [];

  return (
    <div>
      <div className="page-header">
        <div className="container">
          <h1>My Profile</h1>
          <p>This is how your profile appears to others.</p>
        </div>
      </div>
      <div className="page-content">
        <div className="container">
          <div className="my-profile-layout">
            <div className="my-profile-sidebar">
              <div className="my-profile-main-photo card">
                {primaryPhoto ? (
                  <img src={primaryPhoto.photo_url} alt={profile.full_name} />
                ) : (
                  <div className="photo-placeholder">{profile.full_name?.charAt(0)}</div>
                )}
              </div>
              {otherPhotos.length > 0 && (
                <div className="my-profile-gallery">
                  {otherPhotos.map((photo) => (
                    <img key={photo.id} src={photo.photo_url} alt="" />
                  ))}
                </div>
              )}
              <Link to="/profile/edit" className="btn btn-primary btn-block">Edit Profile</Link>
            </div>

            <div className="my-profile-details card">
              <div className="profile-header-info">
                <h2>{profile.full_name}</h2>
                <p className="profile-meta">
                  {calculateAge(profile.date_of_birth)} years · {profile.profile_type} · {profile.marital_status}
                </p>
                <p className="profile-location">
                  {[profile.city, profile.state, profile.country].filter(Boolean).join(', ')}
                </p>
              </div>

              <div className="detail-section">
                <h3>Background</h3>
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
