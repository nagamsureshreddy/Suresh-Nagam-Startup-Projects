import { useEffect, useState } from 'react';

function AddToCartModal({ open, item, priceNum, spiceLevel, quantity, onConfirm, onClose, prefill }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [adults, setAdults] = useState(1);
  const [kids, setKids] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    if (prefill) {
      if (prefill.visitorName) setName(prefill.visitorName);
      if (prefill.visitorEmail) setEmail(prefill.visitorEmail);
      if (prefill.visitorPhone) setPhone(prefill.visitorPhone);
      if (prefill.adultsCount) setAdults(prefill.adultsCount);
      if (prefill.kidsCount) setKids(prefill.kidsCount);
    }
  }, [open, prefill]);

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    const trimName = name.trim();
    if (!trimName) {
      setError('Please enter your name.');
      return;
    }
    if (!email.trim() && !phone.trim()) {
      setError('Please enter an email or phone number.');
      return;
    }
    if (Number(adults) < 1) {
      setError('At least 1 adult is required.');
      return;
    }
    onConfirm({
      visitorName: trimName,
      visitorEmail: email.trim(),
      visitorPhone: phone.trim(),
      adultsCount: Math.max(0, Math.floor(Number(adults) || 0)),
      kidsCount: Math.max(0, Math.floor(Number(kids) || 0))
    });
  };

  const formatMoney = (n) => `$${Number(n).toFixed(2)}`;

  return (
    <div className="atc-backdrop" role="presentation" onClick={onClose}>
      <div
        className="atc-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="atc-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="atc-modal-head">
          <h2 id="atc-title">Add to cart</h2>
          <button type="button" className="atc-close" onClick={onClose} aria-label="Close">×</button>
        </div>

        <div className="atc-item-summary">
          <p className="atc-item-name">{item?.name || 'Item'}</p>
          <p className="atc-item-meta">
            Qty {quantity} · {spiceLevel === 'none' ? 'No spice' : spiceLevel} · {formatMoney(priceNum * quantity)}
          </p>
        </div>

        <form className="atc-form" onSubmit={handleSubmit}>
          <p className="atc-section-label">Your details</p>

          <label className="atc-label">
            Name <span className="atc-required">*</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full name"
              autoComplete="name"
              className="atc-input"
            />
          </label>

          <label className="atc-label">
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com (optional if phone given)"
              autoComplete="email"
              className="atc-input"
            />
          </label>

          <label className="atc-label">
            Phone No
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="555-000-0000 (optional if email given)"
              autoComplete="tel"
              className="atc-input"
            />
          </label>

          <p className="atc-section-label atc-section-label--visitors">Visiting today</p>

          <div className="atc-visitors-row">
            <label className="atc-label atc-label--half">
              Adults <span className="atc-required">*</span>
              <input
                type="number"
                min={1}
                max={50}
                value={adults}
                onChange={(e) => setAdults(e.target.value)}
                className="atc-input atc-input--num"
              />
            </label>
            <label className="atc-label atc-label--half">
              Kids <span className="atc-hint">(ages 3–10)</span>
              <input
                type="number"
                min={0}
                max={50}
                value={kids}
                onChange={(e) => setKids(e.target.value)}
                className="atc-input atc-input--num"
              />
            </label>
          </div>

          {error && <p className="form-error atc-error">{error}</p>}

          <div className="atc-actions">
            <button type="submit" className="atc-proceed-btn">
              Proceed to order
            </button>
            <button type="button" className="secondary-btn" onClick={onClose}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default AddToCartModal;
