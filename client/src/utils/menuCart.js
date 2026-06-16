/** Stable id from API menu item (embedded subdoc or legacy doc). */
export function menuItemId(item, fallbackIndex = 0) {
  const raw = item?._id ?? item?.id;
  if (raw != null && String(raw).trim()) return String(raw);
  const name = String(item?.name || 'item')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-');
  return `fallback-${name}-${fallbackIndex}`;
}

export function mergeCartLine(prev, line) {
  const idx = prev.findIndex(
    (p) => p.menuItemId === line.menuItemId && p.spiceLevel === line.spiceLevel
  );
  if (idx >= 0) {
    const next = [...prev];
    next[idx] = { ...next[idx], quantity: next[idx].quantity + line.quantity };
    return next;
  }
  return [
    ...prev,
    {
      cartKey: `${line.menuItemId}-${line.spiceLevel}`,
      menuItemId: line.menuItemId,
      name: line.name,
      unitPrice: line.unitPrice,
      quantity: line.quantity,
      spiceLevel: line.spiceLevel
    }
  ];
}
