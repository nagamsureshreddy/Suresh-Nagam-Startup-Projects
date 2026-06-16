/** Short display id for kitchen / owner screens (last 6 chars of Mongo id). */
export function formatOrderNumber(orderId) {
  const raw = String(orderId || '').trim();
  if (!raw) return '#UNKNOWN';
  return `#${raw.slice(-6).toUpperCase()}`;
}

export function formatOrderNotification(order, restaurant) {
  const doc = typeof order.toObject === 'function' ? order.toObject() : order;
  const rest =
    restaurant && typeof restaurant.toObject === 'function' ? restaurant.toObject() : restaurant;

  return {
    orderId: String(doc._id),
    orderNumber: formatOrderNumber(doc._id),
    restaurantId: String(doc.restaurantId),
    restaurantName: rest?.name || 'Restaurant',
    tableNumber: doc.tableNumber,
    customerName: doc.customerName,
    customerEmail: doc.customerEmail || '',
    customerPhone: doc.customerPhone || '',
    subtotalAmount: doc.subtotalAmount ?? doc.totalAmount,
    taxRatePercent: doc.taxRatePercent ?? 0,
    taxAmount: doc.taxAmount ?? 0,
    taxState: doc.taxState || '',
    totalAmount: doc.totalAmount,
    status: doc.status || 'pending',
    createdAt: doc.createdAt,
    items: (doc.items || []).map((line) => ({
      name: line.name,
      quantity: line.quantity,
      spiceLevel: line.spiceLevel || 'none',
      unitPrice: line.unitPrice,
      lineTotal: line.lineTotal
    }))
  };
}
