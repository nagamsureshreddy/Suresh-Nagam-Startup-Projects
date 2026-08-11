export function createEmptyField() {
  return { id: crypto.randomUUID(), label: '', value: '' };
}

export function sanitizeCustomFieldsForSubmit(fields) {
  if (!Array.isArray(fields)) return [];

  return fields
    .map((field) => ({
      id: field.id || crypto.randomUUID(),
      label: field.label?.trim() || '',
      value: field.value?.trim() || '',
    }))
    .filter((field) => field.label || field.value)
    .filter((field) => field.label && field.value);
}

export function validateCustomFields(fields) {
  if (!Array.isArray(fields)) return null;

  const incomplete = fields.find((field) => {
    const label = field.label?.trim() || '';
    const value = field.value?.trim() || '';
    return (label && !value) || (!label && value);
  });

  if (incomplete) {
    return 'Each additional field must have both a label and a value, or be removed.';
  }

  return null;
}
