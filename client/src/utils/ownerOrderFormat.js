export function spiceLabel(level) {
  if (!level || level === 'none') return 'No spice';
  return String(level);
}

export function formatOrderMoney(n) {
  return `$${Number(n).toFixed(2)}`;
}
