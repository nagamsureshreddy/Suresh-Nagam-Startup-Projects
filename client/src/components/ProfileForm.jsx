import { useState } from 'react';
import AdhocFields from './AdhocFields';
import { sanitizeCustomFieldsForSubmit, validateCustomFields } from '../utils/customFields';
import './ProfileForm.css';

const MARITAL_OPTIONS = ['Never Married', 'Divorced', 'Widowed', 'Awaiting Divorce'];

const EMPTY_FORM = {
  profile_type: 'bride',
  full_name: '',
  date_of_birth: '',
  height: '',
  city: '',
  state: '',
  country: '',
  religion: '',
  community: '',
  mother_tongue: '',
  education: '',
  occupation: '',
  marital_status: '',
  about_me: '',
  family_details: '',
  partner_expectations: '',
  custom_fields: [],
};

export default function ProfileForm({ initialData, onSubmit, loading, submitLabel = 'Save Profile' }) {
  const [form, setForm] = useState({
    ...EMPTY_FORM,
    ...initialData,
    custom_fields: initialData?.custom_fields || [],
  });
  const [errors, setErrors] = useState({});
  const [customFieldsError, setCustomFieldsError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  const handleCustomFieldsChange = (custom_fields) => {
    setForm((prev) => ({ ...prev, custom_fields }));
    if (customFieldsError) setCustomFieldsError('');
  };

  const validate = () => {
    const newErrors = {};
    if (!form.full_name.trim()) newErrors.full_name = 'Full name is required';
    if (!form.date_of_birth) newErrors.date_of_birth = 'Date of birth is required';

    const adhocError = validateCustomFields(form.custom_fields);
    if (adhocError) setCustomFieldsError(adhocError);

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0 && !adhocError;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validate()) return;

    onSubmit({
      ...form,
      custom_fields: sanitizeCustomFieldsForSubmit(form.custom_fields),
    });
  };

  return (
    <form className="profile-form" onSubmit={handleSubmit}>
      <div className="form-section">
        <h3>Basic Information</h3>
        <div className="form-row">
          <div className="form-group">
            <label>Profile Type <span className="required">*</span></label>
            <select name="profile_type" value={form.profile_type} onChange={handleChange}>
              <option value="bride">Bride</option>
              <option value="groom">Groom</option>
            </select>
          </div>
          <div className="form-group">
            <label>Full Name <span className="required">*</span></label>
            <input name="full_name" value={form.full_name} onChange={handleChange} placeholder="Enter full name" />
            {errors.full_name && <p className="form-error">{errors.full_name}</p>}
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label>Date of Birth <span className="required">*</span></label>
            <input type="date" name="date_of_birth" value={form.date_of_birth} onChange={handleChange} />
            {errors.date_of_birth && <p className="form-error">{errors.date_of_birth}</p>}
          </div>
          <div className="form-group">
            <label>Height</label>
            <input name="height" value={form.height} onChange={handleChange} placeholder={'e.g. 5\'6"'} />
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label>Marital Status</label>
            <select name="marital_status" value={form.marital_status} onChange={handleChange}>
              <option value="">Select</option>
              {MARITAL_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>{opt}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="form-section">
        <h3>Location</h3>
        <div className="form-row">
          <div className="form-group">
            <label>City</label>
            <input name="city" value={form.city} onChange={handleChange} placeholder="City" />
          </div>
          <div className="form-group">
            <label>State</label>
            <input name="state" value={form.state} onChange={handleChange} placeholder="State" />
          </div>
        </div>
        <div className="form-group">
          <label>Country</label>
          <input name="country" value={form.country} onChange={handleChange} placeholder="Country" />
        </div>
      </div>

      <div className="form-section">
        <h3>Background</h3>
        <div className="form-row">
          <div className="form-group">
            <label>Religion</label>
            <input name="religion" value={form.religion} onChange={handleChange} placeholder="Religion" />
          </div>
          <div className="form-group">
            <label>Community</label>
            <input name="community" value={form.community} onChange={handleChange} placeholder="Community" />
          </div>
        </div>
        <div className="form-row">
          <div className="form-group">
            <label>Mother Tongue</label>
            <input name="mother_tongue" value={form.mother_tongue} onChange={handleChange} placeholder="Mother tongue" />
          </div>
          <div className="form-group">
            <label>Education</label>
            <input name="education" value={form.education} onChange={handleChange} placeholder="Education" />
          </div>
        </div>
        <div className="form-group">
          <label>Occupation</label>
          <input name="occupation" value={form.occupation} onChange={handleChange} placeholder="Occupation" />
        </div>
      </div>

      <div className="form-section">
        <h3>About & Expectations</h3>
        <div className="form-group">
          <label>About Me</label>
          <textarea name="about_me" value={form.about_me} onChange={handleChange} placeholder="Tell us about yourself" rows={4} />
        </div>
        <div className="form-group">
          <label>Family Details</label>
          <textarea name="family_details" value={form.family_details} onChange={handleChange} placeholder="Share about your family" rows={3} />
        </div>
        <div className="form-group">
          <label>Partner Expectations</label>
          <textarea name="partner_expectations" value={form.partner_expectations} onChange={handleChange} placeholder="What are you looking for in a partner?" rows={3} />
        </div>
      </div>

      <div className="form-section">
        <h3>Additional Information</h3>
        <AdhocFields
          fields={form.custom_fields}
          onChange={handleCustomFieldsChange}
          error={customFieldsError}
        />
      </div>

      <button type="submit" className="btn btn-primary btn-block" disabled={loading}>
        {loading ? <><span className="loading-spinner" /> Saving...</> : submitLabel}
      </button>
    </form>
  );
}
