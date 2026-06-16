import { calculateSalesTax, formatMoney, formatTaxRateLabel } from '../utils/stateSalesTax.js';

function OrderTotals({ subtotal, restaurantState, className = '' }) {
  const tax = calculateSalesTax(subtotal, restaurantState);
  const stateLabel = String(restaurantState || '').trim();

  return (
    <div className={`order-totals ${className}`.trim()}>
      <p className="order-totals-line">
        Subtotal <strong>{formatMoney(tax.subtotalAmount)}</strong>
      </p>
      {tax.taxRatePercent > 0 ? (
        <p className="order-totals-line">
          State tax ({formatTaxRateLabel(tax.taxRatePercent)}
          {stateLabel ? ` · ${stateLabel}` : ''}) <strong>{formatMoney(tax.taxAmount)}</strong>
        </p>
      ) : (
        <p className="order-totals-line muted order-totals-tax-zero">
          State tax <strong>{formatMoney(0)}</strong>
          {stateLabel ? ` (${stateLabel})` : ''}
        </p>
      )}
      <p className="order-totals-line order-totals-grand">
        Total <strong>{formatMoney(tax.totalAmount)}</strong>
      </p>
    </div>
  );
}

export default OrderTotals;
