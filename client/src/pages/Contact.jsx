import { useState } from 'react';

import './About.css';

export default function Contact() {
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [submitted, setSubmitted] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div>
      <div className="page-header">
        <div className="container">
          <p className="page-header-script">स्वयंवर</p>
          <h1>Contact Us</h1>
          <p>Have questions? Our team responds quickly and clearly.</p>
        </div>
      </div>
      <div className="page-content">
        <div className="container contact-content">
          {submitted ? (
            <div className="card contact-card success-card">
              <div className="alert alert-success">Thank you for reaching out! Our team will get back to you soon.</div>
            </div>
          ) : (
            <div className="card contact-card">
              <h2>Send a Message</h2>
              <p className="cultural-divider">✦</p>
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label>Name <span className="required">*</span></label>
                  <input name="name" value={form.name} onChange={handleChange} required placeholder="Your name" />
                </div>
                <div className="form-group">
                  <label>Email <span className="required">*</span></label>
                  <input type="email" name="email" value={form.email} onChange={handleChange} required placeholder="you@example.com" />
                </div>
                <div className="form-group">
                  <label>Message <span className="required">*</span></label>
                  <textarea name="message" value={form.message} onChange={handleChange} required rows={5} placeholder="How can we help you?" />
                </div>
                <button type="submit" className="btn btn-primary btn-block">Send Message</button>
              </form>
            </div>
          )}

          <div className="card contact-info-card">
            <h3>Reach Us Directly</h3>
            <p className="cultural-divider">✦</p>
            <p>
              Email: <a href="mailto:support@swayamvar.com">support@swayamvar.com</a><br />
              Phone: +1 (555) 123-4567
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
