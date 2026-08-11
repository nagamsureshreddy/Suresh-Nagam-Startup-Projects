import { createEmptyField } from '../utils/customFields.js';
import './AdhocFields.css';

export default function AdhocFields({ fields = [], onChange, error }) {
  const updateField = (id, key, value) => {
    onChange(fields.map((field) => (field.id === id ? { ...field, [key]: value } : field)));
  };

  const addField = () => {
    onChange([...fields, createEmptyField()]);
  };

  const removeField = (id) => {
    onChange(fields.filter((field) => field.id !== id));
  };

  return (
    <div className="adhoc-fields">
      <div className="adhoc-fields-header">
        <p className="adhoc-fields-help">
          Add any extra details you want — for example horoscope, income, hobbies, or family preferences.
        </p>
        <button type="button" className="btn btn-secondary btn-sm" onClick={addField}>
          + Add Field
        </button>
      </div>

      {error && <p className="form-error adhoc-fields-error">{error}</p>}

      {fields.length === 0 ? (
        <div className="adhoc-fields-empty">
          No additional fields yet. Click &ldquo;Add Field&rdquo; to create one.
        </div>
      ) : (
        <div className="adhoc-fields-list">
          {fields.map((field, index) => (
            <div key={field.id} className="adhoc-field-row">
              <span className="adhoc-field-index">{index + 1}</span>
              <div className="form-group">
                <label>Field name</label>
                <input
                  value={field.label}
                  onChange={(e) => updateField(field.id, 'label', e.target.value)}
                  placeholder="e.g. Horoscope, Hobbies"
                />
              </div>
              <div className="form-group">
                <label>Information</label>
                <input
                  value={field.value}
                  onChange={(e) => updateField(field.id, 'value', e.target.value)}
                  placeholder="Enter details"
                />
              </div>
              <button
                type="button"
                className="adhoc-remove-btn"
                onClick={() => removeField(field.id)}
                aria-label="Remove field"
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
