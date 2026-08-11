import { Link } from 'react-router-dom';
import BrandLogo from './BrandLogo';
import './Footer.css';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-accent" />
      <div className="container footer-inner">
        <div className="footer-brand">
          <BrandLogo variant="footer" />
          <p>Honouring tradition while helping families find meaningful, value-based matrimony connections.</p>
        </div>
        <div className="footer-links">
          <Link to="/about">About</Link>
          <Link to="/contact">Contact</Link>
          <Link to="/browse">Browse Profiles</Link>
          <Link to="/signup">Create Profile</Link>
        </div>
        <div className="footer-copy">
          <span className="cultural-divider">✦</span>
          <p>&copy; {new Date().getFullYear()} Swayamvar. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
