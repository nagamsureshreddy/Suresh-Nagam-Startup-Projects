import { useEffect, useState } from 'react';
import axios from 'axios';
import { formatApiError } from '../utils/formatApiError.js';
import OrderTotals from './OrderTotals.jsx';

function MenuOrderCheckout({
  open,
  onClose,
  restaurantId,
  tableNumber,
  cart,
  profile,
  visitorInfo,
  guestSessionToken = null,
  restaurantState = '',
  onSuccess
}) {
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    setError('');
    // Pre-fill from visitor info collected at check-in
    if (visitorInfo?.visitorName) setCustomerName(visitorInfo.visitorName);
    if (visitorInfo?.visitorEmail) setCustomerEmail(visitorInfo.visitorEmail);
    if (visitorInfo?.visitorPhone) setCustomerPhone(visitorInfo.visitorPhone);
  }, [open, visitorInfo]);

  if (!open) return null;

  const subtotal = cart.reduce((sum, line) => sum + line.unitPrice * line.quantity, 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const name = customerName.trim();
    const email = customerEmail.trim();
    const phone = customerPhone.trim();

    if (!String(tableNumber || '').trim()) {
      setError('Enter your table number before submitting.');
      return;
    }
    if (!name) {
      setError('Enter your name.');
      return;
    }
    if (!email && !phone) {
      setError('Enter an email or phone number.');
      return;
    }

    setSubmitting(true);
    try {
      const headers = {};
      if (guestSessionToken) headers['x-guest-token'] = guestSessionToken;

      await axios.post(
        '/api/orders',
        {
          restaurantId,
          tableNumber: String(tableNumber).trim(),
          customerName: name,
          customerEmail: email,
          customerPhone: phone,
          adultsCount: visitorInfo?.adultsCount ?? 0,
          kidsCount: visitorInfo?.kidsCount ?? 0,
          items: cart.map((line) => ({
            menuItemId: line.menuItemId,
            quantity: line.quantity,
            spiceLevel: line.spiceLevel
          }))
        },
        { headers }
      );
      onSuccess();
      onClose();
    } catch (err) {
      setError(formatApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const guestInfo = visitorInfo
    ? [
        visitorInfo.adultsCount ? `${visitorInfo.adultsCount} adult${visitorInfo.adultsCount > 1 ? 's' : ''}` : '',
        visitorInfo.kidsCount ? `${visitorInfo.kidsCount} kid${visitorInfo.kidsCount > 1 ? 's' : ''}` : ''
      ]
        .filter(Boolean)
        .join(', ')
    : '';

  return (
    <div className="menu-order-modal-backdrop" role="presentation" onClick={onClose}>
      <div
        className="menu-order-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="menu-order-checkout-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="menu-order-modal-head">
          <h2 id="menu-order-checkout-title">Submit order</h2>
          <button type="button" className="menu-order-modal-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <p className="muted menu-order-modal-meta">
          Table <strong>{tableNumber}</strong>
          {guestInfo && <> · {guestInfo}</>}
          {' · '}{cart.length} item{cart.length !== 1 ? 's' : ''}
        </p>

        <ul className="menu-order-cart-list">
          {cart.map((line) => (
            <li key={line.cartKey}>
              <span className="menu-order-cart-name">{line.name}</span>
              <span className="menu-order-cart-detail">
                Qty {line.quantity} · {line.spiceLevel === 'none' ? 'No spice' : line.spiceLevel} · $
                {(line.unitPrice * line.quantity).toFixed(2)}
              </span>
            </li>
          ))}
        </ul>

        <OrderTotals subtotal={subtotal} restaurantState={restaurantState} className="menu-order-modal-totals" />

        <form className="menu-order-checkout-form" onSubmit={handleSubmit}>
          <label className="menu-order-label">
            Your name
            <input
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              required
              autoComplete="name"
            />
          </label>
          <label className="menu-order-label">
            Email
            <input
              type="email"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              autoComplete="email"
              placeholder="Optional if phone provided"
            />
          </label>
          <label className="menu-order-label">
            Phone
            <input
              type="tel"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              autoComplete="tel"
              placeholder="Optional if email provided"
            />
          </label>
          {error && <p className="form-error">{error}</p>}
          <div className="menu-order-modal-actions">
            <button type="submit" disabled={submitting || cart.length === 0}>
              {submitting ? 'Submitting…' : 'Submit order'}
            </button>
            <button type="button" className="secondary-btn" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default MenuOrderCheckout;
