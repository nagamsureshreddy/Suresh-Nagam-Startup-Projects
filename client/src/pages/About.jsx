import './About.css';

export default function About() {
  return (
    <div>
      <div className="page-header">
        <div className="container">
          <p className="page-header-script">स्वयंवर</p>
          <h1>About Swayamvar</h1>
          <p>Honouring tradition while helping families find meaningful matrimony connections.</p>
        </div>
      </div>
      <div className="page-content">
        <div className="container about-content">
          <div className="card about-card">
            <h2>Our Mission</h2>
            <p className="cultural-divider">✦</p>
            <p>
              Swayamvar was created for families who believe that marriage is more than a profile match.
              Named after the timeless tradition of choosing a life partner with intention, we focus on shared
              values, cultural understanding, and thoughtful compatibility — helping brides and grooms connect
              in a respectful, family-oriented environment.
            </p>
            <p>
              Our platform is designed to be simple and trustworthy. Create your profile, browse suitable matches,
              and reach out to our team when you need personal guidance along the way.
            </p>
            <h2>What We Believe</h2>
            <p className="cultural-divider">✦</p>
            <ul className="about-list">
              <li>Strong marriages build stable families and a better society</li>
              <li>Compatibility goes beyond photos — values, culture, and family matter</li>
              <li>Every tradition and community deserves respectful representation</li>
              <li>Personal support makes the matrimony journey smoother</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
