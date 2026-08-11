import { Link } from 'react-router-dom';
import BrandLogo from '../components/BrandLogo';
import './Home.css';

const VALUE_CARDS = [
  {
    icon: '🪷',
    title: 'Strong Marriages, Stronger Society',
    text: 'Great marriages create stable families, help children thrive, and contribute to a better society.',
  },
  {
    icon: '✦',
    title: 'Thoughtful Connections',
    text: 'We focus on meaningful compatibility instead of relying only on random profile scrolling.',
  },
  {
    icon: '🏠',
    title: 'Personalized Family Experience',
    text: 'Our team understands different cultures and family values and can provide personal assistance when needed.',
  },
  {
    icon: '🤝',
    title: 'Immediate Support',
    text: 'We respond quickly and clearly to questions throughout your matrimony journey.',
  },
];

const STEPS = [
  'Create your account',
  'Complete your bride or groom profile',
  'Browse suitable profiles',
  'Connect with our team for further assistance',
];

const TESTIMONIALS = [
  {
    name: 'Aravind Kumar',
    text: 'Sample testimonial placeholder — this is illustrative content until real testimonials are provided.',
  },
  {
    name: 'Swetha',
    text: 'Sample testimonial placeholder — this is illustrative content until real testimonials are provided.',
  },
  {
    name: 'Timmothy',
    text: 'Sample testimonial placeholder — this is illustrative content until real testimonials are provided.',
  },
  {
    name: 'Steve',
    text: 'Sample testimonial placeholder — this is illustrative content until real testimonials are provided.',
  },
];

export default function Home() {
  return (
    <div className="home">
      <section className="hero">
        <div className="hero-pattern" />
        <div className="hero-arch hero-arch-left" />
        <div className="hero-arch hero-arch-right" />
        <div className="container hero-content">
          <div className="hero-logo">
            <BrandLogo variant="full" showText={false} />
          </div>
          <p className="hero-tagline">
            <span className="tagline-deco">✦</span> Where Tradition Meets Tomorrow <span className="tagline-deco">✦</span>
          </p>
          <h1>Great Marriages Build Strong Families and a Better Society</h1>
          <p className="hero-description">
            We believe marriages may be made in heaven, but great relationships are built through shared values,
            understanding, and family support. Strong marriages help raise happy children and build a better society.
          </p>
          <div className="hero-actions">
            <Link to="/signup" className="btn btn-gold">Create Your Profile</Link>
            <Link to="/browse" className="btn btn-secondary hero-btn-outline">Browse Profiles</Link>
          </div>
        </div>
      </section>

      <section className="section values-section">
        <div className="container">
          <h2 className="section-title">More Than Random Profile Scrolling</h2>
          <p className="section-subtitle">
            Rooted in culture and family values — we help you find meaningful connections with thoughtful compatibility.
          </p>
          <div className="values-grid">
            {VALUE_CARDS.map((card) => (
              <div key={card.title} className="value-card card">
                <div className="value-icon">{card.icon}</div>
                <h3>{card.title}</h3>
                <p>{card.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section how-section">
        <div className="container">
          <h2 className="section-title">How It Works</h2>
          <p className="cultural-divider">✦ ✦ ✦</p>
          <div className="steps-grid">
            {STEPS.map((step, i) => (
              <div key={step} className="step-card">
                <span className="step-number">{i + 1}</span>
                <p>{step}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section testimonials-section">
        <div className="container">
          <h2 className="section-title">What Families Say</h2>
          <p className="section-subtitle sample-notice">
            Sample content — these are placeholder testimonials until real ones are provided.
          </p>
          <div className="testimonials-grid">
            {TESTIMONIALS.map((t) => (
              <blockquote key={t.name} className="testimonial-card card">
                <span className="quote-mark">&ldquo;</span>
                <p>{t.text}</p>
                <footer>— {t.name}</footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      <section className="cta-section">
        <div className="cta-pattern" />
        <div className="container">
          <p className="cta-script">स्वयंवर</p>
          <h2>Ready to Begin Your Journey?</h2>
          <p>Create your profile today and browse compatible matches.</p>
          <Link to="/signup" className="btn btn-gold">Get Started</Link>
        </div>
      </section>
    </div>
  );
}
