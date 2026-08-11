import './BrandLogo.css';

const LOGO_SRC = '/swayamvar-logo.png';

export default function BrandLogo({ variant = 'navbar', showText = true, className = '' }) {
  const isFull = variant === 'full';

  return (
    <div className={`brand-logo ${variant} ${className}`.trim()}>
      <img
        src={LOGO_SRC}
        alt="Swayamvar logo"
        className={`brand-logo-img ${isFull ? 'brand-logo-img-full' : 'brand-logo-img-mark'}`}
      />
      {showText && (
        <span className="brand-logo-text">
          <span className="brand-logo-name">Swayamvar</span>
          <span className="brand-logo-script">स्वयंवर</span>
        </span>
      )}
    </div>
  );
}
