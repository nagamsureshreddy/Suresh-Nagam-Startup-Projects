import { Link } from 'react-router-dom';
import './ProfileCard.css';

export default function ProfileCard({ profile }) {
  return (
    <article className="profile-card card">
      <div className="profile-card-photo">
        {profile.primary_photo ? (
          <img src={profile.primary_photo} alt={`${profile.first_name}'s profile`} />
        ) : (
          <div className="profile-card-placeholder">
            <span>{profile.first_name?.charAt(0) || '?'}</span>
          </div>
        )}
        <span className="profile-card-type">{profile.profile_type}</span>
      </div>
      <div className="profile-card-body">
        <h3>{profile.first_name}{profile.age ? `, ${profile.age}` : ''}</h3>
        <p className="profile-card-location">
          {[profile.city, profile.state].filter(Boolean).join(', ')}
        </p>
        <p className="profile-card-meta">
          {[profile.religion, profile.community].filter(Boolean).join(' · ')}
        </p>
        {profile.education && <p className="profile-card-detail">{profile.education}</p>}
        {profile.occupation && <p className="profile-card-detail">{profile.occupation}</p>}
        <Link to={`/profiles/${profile.id}`} className="btn btn-primary btn-sm btn-block">
          View Profile
        </Link>
      </div>
    </article>
  );
}
