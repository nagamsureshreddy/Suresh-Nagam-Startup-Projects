import { useOwnerOrderAlerts } from '../context/OwnerOrderAlertsContext.jsx';
import { spiceLabel, formatOrderMoney } from '../utils/ownerOrderFormat.js';

function OwnerIncomingOrdersPanel() {
  const { incomingOrders, loading, error, isOwner } = useOwnerOrderAlerts();

  if (!isOwner) return null;

  return (
    <section className="card secondary owner-incoming-orders">
      <div className="profile-section-head">
        <h2>Incoming orders</h2>
        <span className="owner-incoming-live-badge">Live</span>
      </div>
      <p className="muted">
        You&apos;ll get a ping here when a customer submits an order — order #, table, spice, and
        line totals.
      </p>
      {loading && <p className="muted">Loading pending orders…</p>}
      {error && <p className="form-error">{error}</p>}
      {!loading && !error && incomingOrders.length === 0 && (
        <p className="muted">No pending orders right now.</p>
      )}
      {!loading &&
        incomingOrders.map((order) => (
          <article key={order.orderId} className="owner-incoming-order-card">
            <div className="owner-incoming-order-head">
              <h3>
                {order.orderNumber} · Table {order.tableNumber}
              </h3>
              <span className="owner-incoming-order-status">{order.status || 'pending'}</span>
            </div>
            <p className="muted owner-incoming-order-meta">
              {order.restaurantName}
              {order.createdAt ? ` · ${new Date(order.createdAt).toLocaleString()}` : ''}
            </p>
            <p className="owner-incoming-order-customer">
              {order.customerName}
              {order.customerPhone ? ` · ${order.customerPhone}` : ''}
              {order.customerEmail ? ` · ${order.customerEmail}` : ''}
            </p>
            <ul className="owner-incoming-order-lines">
              {(order.items || []).map((line, idx) => (
                <li key={`${order.orderId}-line-${idx}`}>
                  <span className="owner-incoming-line-name">{line.name}</span>
                  <span className="owner-incoming-line-detail">
                    Qty {line.quantity} · {spiceLabel(line.spiceLevel)} ·{' '}
                    {formatOrderMoney(line.unitPrice)} each · {formatOrderMoney(line.lineTotal)}
                  </span>
                </li>
              ))}
            </ul>
            <p className="owner-incoming-order-total">
              Subtotal {formatOrderMoney(order.subtotalAmount ?? order.totalAmount)}
              {Number(order.taxAmount) > 0 && (
                <>
                  {' '}
                  · State tax {formatOrderMoney(order.taxAmount)}
                  {order.taxRatePercent ? ` (${order.taxRatePercent}%)` : ''}
                  {order.taxState ? ` · ${order.taxState}` : ''}
                </>
              )}
              <br />
              Order total <strong>{formatOrderMoney(order.totalAmount)}</strong>
            </p>
          </article>
        ))}
      <p className="muted owner-incoming-hint">
        Keep this page open (or stay signed in anywhere on the site) to receive live order pings.
      </p>
    </section>
  );
}

export default OwnerIncomingOrdersPanel;
