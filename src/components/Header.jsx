
import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import "../styles/header.css";

const navigationLinks = [
  { label: "Home", path: "/" },
  { label: "Elections", path: "/elections" },
  { label: "Evidence", path: "/evidence" },
  { label: "Methodology", path: "/methodology" },
  { label: "About", path: "/about" },
  { label: "Live Results", path: "/results" },
];

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="site-header site-header-floating">
      <div className="nav-container">
        <Link
          to="/"
          className="brand-link"
          aria-label="BallotLens International home"
          onClick={closeMenu}
        >
          <img
            src="/ballotlens-international-logo.png"
            alt="BallotLens International"
            className="brand-logo"
          />

          <span className="brand-copy">
            <span className="brand-name">BallotLens</span>
            <span className="brand-subtitle">INTERNATIONAL</span>
          </span>
        </Link>

        <button
          type="button"
          className={`menu-toggle ${menuOpen ? "is-open" : ""}`}
          aria-label={
            menuOpen
              ? "Close navigation menu"
              : "Open navigation menu"
          }
          aria-expanded={menuOpen}
          aria-controls="main-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span />
          <span />
          <span />
        </button>

        <nav
          id="main-navigation"
          className={`navigation ${
            menuOpen ? "navigation-open" : ""
          }`}
          aria-label="Main navigation"
        >
          <div className="navigation-links">
            {navigationLinks.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/"}
                className={({ isActive }) =>
                  `navigation-link ${isActive ? "active" : ""}`
                }
                onClick={closeMenu}
              >
                {item.label}
              </NavLink>
            ))}
          </div>

          <div className="navigation-actions">
            <Link
              to="/observer/login"
              className="observer-login"
              onClick={closeMenu}
            >
              PU Agent Login
            </Link>

            <Link
              to="/observer/signup"
              className="observer-signup"
              onClick={closeMenu}
            >
              Become an Observer
              <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </nav>
      </div>
    </header>
  );
}
