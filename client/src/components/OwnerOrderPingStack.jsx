import { useOwnerOrderAlerts } from '../context/OwnerOrderAlertsContext.jsx';
import { spiceLabel, formatOrderMoney } from '../utils/ownerOrderFormat.js';

function OwnerOrderPingStack() {
  const { pings, dismissPing, isOwner } = useOwnerOrderAlerts();

  if (!isOwner || pings.length === 0) return null;

  return (
    <div className="owner-order-ping-stack" aria-live="polite">
      {pings.map((order) => (
        <article key={order.orderId} className="owner-order-ping">
          <div className="owner-order-ping-head">
            <span className="owner-order-ping-badge">New order</span>
            <button
              type="button"
              className="owner-order-ping-close"
              onClick={() => dismissPing(order.orderId)}
              aria-label="Dismiss alert"
            >
              ×
            </button>
          </div>
          <p className="owner-order-ping-title">
            <strong>{order.orderNumber}</strong> · Table <strong>{order.tableNumber}</strong>
          </p>
          <p className="owner-order-ping-sub">{order.restaurantName}</p>
          <ul className="owner-order-ping-lines">
            {(order.items || []).map((line, idx) => (
              <li key={`${order.orderId}-${idx}`}>
                {line.quantity}× {line.name} · {spiceLabel(line.spiceLevel)} ·{' '}
                {formatOrderMoney(line.lineTotal)}
              </li>
            ))}
          </ul>
          <p className="owner-order-ping-total">
            Subtotal {formatOrderMoney(order.subtotalAmount ?? order.totalAmount)}
            {order.taxAmount > 0 && (
              <>
                {' '}
                · Tax {formatOrderMoney(order.taxAmount)}
                {order.taxRatePercent ? ` (${order.taxRatePercent}%)` : ''}
              </>
            )}
            <br />
            Order total <strong>{formatOrderMoney(order.totalAmount)}</strong>
          </p>
          <p className="owner-order-ping-customer muted">
            {order.customerName}
            {order.customerPhone ? ` · ${order.customerPhone}` : ''}
            {order.customerEmail ? ` · ${order.customerEmail}` : ''}
          </p>
        </article>
      ))}
    </div>
  );
}

export default OwnerOrderPingStack;
