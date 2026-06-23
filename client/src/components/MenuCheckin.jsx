import { useEffect, useState } from 'react';
import axios from 'axios';

function MenuCheckin({ restaurant, profile, prefill, onCheckin }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [adults, setAdults] = useState(1);
  const [kids, setKids] = useState(0);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const restName = restaurant?.name || 'Restaurant';
  const restaurantId = restaurant?._id ? String(restaurant._id) : '';

  useEffect(() => {
    if (prefill?.visitorName) setName(prefill.visitorName);
    if (prefill?.visitorEmail) setEmail(prefill.visitorEmail);
    if (prefill?.visitorPhone) setPhone(prefill.visitorPhone);
    if (prefill?.adultsCount) setAdults(prefill.adultsCount);
    if (prefill?.kidsCount != null) setKids(prefill.kidsCount);
  }, [prefill]);

  useEffect(() => {
    if (profile?.role === 'customer') {
      if (!name && (profile.ownerName || profile.username)) setName(profile.ownerName || profile.username);
      if (!email && profile.email) setEmail(profile.email);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profile]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimName = name.trim();
    const trimEmail = email.trim().toLowerCase();
    const trimPhone = phone.trim();

    if (!trimName) { setError('Please enter your name.'); return; }
    if (!trimEmail) { setError('Email is required.'); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    const adultsNum = Math.max(1, Math.floor(Number(adults) || 1));
    const kidsNum = Math.max(0, Math.floor(Number(kids) || 0));

    setSubmitting(true);
    try {
      const res = await axios.post('/api/guest/checkin', {
        email: trimEmail,
        restaurantId,
        visitorName: trimName,
        visitorPhone: trimPhone,
        adultsCount: adultsNum,
        kidsCount: kidsNum
      });

      onCheckin({
        sessionToken: res.data.sessionToken,
        visitorName: trimName,
        visitorEmail: trimEmail,
        visitorPhone: trimPhone,
        adultsCount: adultsNum,
        kidsCount: kidsNum
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Could not start session. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="checkin-root">
      <div className="checkin-card">
        <div className="checkin-restaurant-header">
          <p className="checkin-welcome">Welcome to</p>
          <h1 className="checkin-restaurant-name">{restName}</h1>
          {restaurant?.location && (
            <p className="checkin-restaurant-location">{restaurant.location}</p>
          )}
        </div>

        <p className="checkin-subtitle">Tell us about your visit</p>

        <form className="checkin-form" onSubmit={handleSubmit} noValidate>
          <label className="checkin-label">
            Your name <span className="checkin-required">*</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full name"
              autoComplete="name"
              className="checkin-input"
              autoFocus
              disabled={submitting}
            />
          </label>

          <div className="checkin-row">
            <label className="checkin-label checkin-label--half">
              Adults <span className="checkin-required">*</span>
              <input
                type="number"
                min={1}
                max={50}
                value={adults}
                onChange={(e) => setAdults(e.target.value)}
                className="checkin-input"
                disabled={submitting}
              />
            </label>
            <label className="checkin-label checkin-label--half">
              Kids <span className="checkin-hint">(ages 3–10)</span>
              <input
                type="number"
                min={0}
                max={50}
                value={kids}
                onChange={(e) => setKids(e.target.value)}
                className="checkin-input"
                disabled={submitting}
              />
            </label>
          </div>

          <label className="checkin-label">
            Email <span className="checkin-required">*</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              autoComplete="email"
              className="checkin-input"
              disabled={submitting}
            />
          </label>

          <label className="checkin-label">
            Phone No <span className="checkin-hint">(optional)</span>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="555-000-0000"
              autoComplete="tel"
              className="checkin-input"
              disabled={submitting}
            />
          </label>

          {error && <p className="form-error">{error}</p>}

          <button type="submit" className="checkin-submit-btn" disabled={submitting}>
            {submitting ? 'Starting session…' : 'View Menu →'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default MenuCheckin;
