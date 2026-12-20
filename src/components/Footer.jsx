
import { Link } from "react-router-dom";
import "../styles/footer.css";
import Logo from "./Logo";

const footerLinks = [
  { label: "Home", to: "/" },
  { label: "Elections", to: "/elections" },
  { label: "Live Results", to: "/results" },
  { label: "Evidence", to: "/evidence" },
  { label: "Methodology", to: "/methodology" },
  { label: "About ElectraWatch", to: "/about" },
];

const observerLinks = [
  { label: "Become an Observer", to: "/observer/signup" },
  { label: "Observer Login", to: "/observer/login" },
];

const focusAreas = [
  "Election monitoring",
  "Evidence verification",
  "Transparent reporting",
  "Public accountability",
  "Live election results (by %)"
];

export default function Footer() {
  const handleBackToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  return (
    <footer className="site-footer">
      <div className="container footer-main">
        {/* Brand */}
        <div className="footer-brand">
          <Link
            to="/"
            className="footer-brand-link"
            aria-label="BallotWatch International home"
          >
            <img
              src="/MainLogo8.jpeg"
              alt="BallotWatch International"
              className="footer-logo"
            />
          </Link>

          <p className="footer-description">
            An independent election tracker and observer supporting
            transparency through credible information, evidence-based
            reporting, and public accountability. 
            Making election rigging and malpractice easier to detect, understand, and scrutinise.          </p>

          <Link to="/elections" className="footer-explore">
            Explore Elections
            <span aria-hidden="true">↗</span>
          </Link>
        </div>

        {/* Explore */}
        <div className="footer-column">
          <h3>Explore</h3>

          <nav className="footer-links" aria-label="Footer navigation">
            {footerLinks.map((item) => (
              <Link key={item.label} to={item.to}>
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        {/* Observer portal */}
        <div className="footer-column">
          <h3>Observer Portal</h3>

          <nav className="footer-links" aria-label="Observer portal navigation">
            {observerLinks.map((item) => (
              <Link key={item.label} to={item.to}>
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="footer-focus">
            <h3>Our Focus</h3>

            <ul className="footer-focus-list">
              {focusAreas.map((area) => (
                <li key={area}>{area}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Purpose */}
        <div className="footer-column footer-purpose">
          <span className="footer-eyebrow">
            EVIDENCE. TRANSPARENCY. ACCOUNTABILITY.
          </span>

          <h3>Why BallotWatch?</h3>

          <p>
            We make election information easier to access, understand,
            and scrutinise. Our goal is to support a more informed
            public through traceable evidence and transparent reporting while showing live election results in real-time. 
            
          </p>

          <button
            type="button"
            className="back-to-top"
            onClick={handleBackToTop}
            aria-label="Scroll to the top of the page"
          >
            <span aria-hidden="true">↑</span>
            Back to top
          </button>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="footer-bottom">
        <div className="container footer-bottom-inner">
          <span className="footer-copyright">
            © {new Date().getFullYear()} BallotWatch International.
            All rights reserved.
          </span>

          <div className="footer-bottom-tagline">
            <span className="footer-status-dot" aria-hidden="true" />
            <span>Independent election evidence</span>
            <span className="footer-bottom-divider" aria-hidden="true" />
            <span>Global perspective</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
