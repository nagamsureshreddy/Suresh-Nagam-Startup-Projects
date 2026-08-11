import { randomUUID } from 'crypto';

export function sanitizeCustomFields(fields) {
  if (!Array.isArray(fields)) return [];

  return fields
    .map((field) => ({
      id: field?.id || randomUUID(),
      label: String(field?.label || '').trim(),
      value: String(field?.value || '').trim(),
    }))
    .filter((field) => field.label || field.value)
    .filter((field) => field.label && field.value)
    .slice(0, 30);
}

export function validateCustomFields(fields) {
  if (!Array.isArray(fields)) return null;

  const incomplete = fields.find((field) => {
    const label = String(field?.label || '').trim();
    const value = String(field?.value || '').trim();
    return (label && !value) || (!label && value);
  });

  if (incomplete) {
    return 'Each additional field must have both a label and a value, or be removed.';
  }

  return null;
}
