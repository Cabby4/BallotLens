
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../styles/observer-auth.css";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5001/api"
).replace(/\/+$/, "");

export default function ObserverSignup() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    phone: "",
    organisation: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!agreed) {
      setError("Please confirm that your information is accurate.");
      return;
    }

    if (formData.password.length < 10) {
      setError("Your password must contain at least 10 characters.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          full_name: formData.full_name.trim(),
          email: formData.email.trim(),
          phone_number: formData.phone.trim(),
          organisation_name: formData.organisation.trim(),
          password: formData.password,
        }),
      });

      const data = await response.json();

      if (!response.ok || data.success === false) {
        throw new Error(data.message || "Registration failed.");
      }

      if (!data.token) {
        throw new Error(
          "Your account was created, but no authentication token was returned. Please try logging in."
        );
      }

      localStorage.setItem("ballotLensToken", data.token);

      setSuccess(
        data.message ||
          "Your agent account was created successfully."
      );

      setTimeout(() => {
        navigate("/observer/login", { replace: true });
      }, 1200);
    } catch (err) {
      setError(
        err.message ||
          "Unable to connect to the server. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="observer-auth-page">
      <section className="observer-auth-card">
        <Link to="/elections" className="observer-auth-back">
          ← Back to Elections
        </Link>

        <div className="observer-auth-brand">
          <span className="observer-auth-icon">BL</span>
          <span>ElectraWatch International</span>
        </div>

        <p className="observer-auth-eyebrow">
          ELECTION AGENT REGISTRATION
        </p>

        <h1>Create your agent account</h1>

        <p className="observer-auth-description">
          Register to request authorization to submit polling-unit
          election result sheets for independent review.
        </p>

        <form
          className="observer-auth-form"
          onSubmit={handleSubmit}
        >
          <label htmlFor="agent-name">Full name</label>
          <input
            id="agent-name"
            name="full_name"
            type="text"
            placeholder="Enter your full name"
            autoComplete="name"
            maxLength={200}
            value={formData.full_name}
            onChange={handleChange}
            required
          />

          <label htmlFor="agent-email">Email address</label>
          <input
            id="agent-email"
            name="email"
            type="email"
            placeholder="Enter your email"
            autoComplete="email"
            maxLength={254}
            value={formData.email}
            onChange={handleChange}
            required
          />

          <label htmlFor="agent-phone">Phone number</label>
          <input
            id="agent-phone"
            name="phone"
            type="tel"
            placeholder="Enter your phone number"
            autoComplete="tel"
            maxLength={30}
            value={formData.phone}
            onChange={handleChange}
            required
          />

          <label htmlFor="agent-organisation">
            Organisation or party affiliation
          </label>
          <input
            id="agent-organisation"
            name="organisation"
            type="text"
            placeholder="Enter organisation, party, or Independent"
            maxLength={200}
            value={formData.organisation}
            onChange={handleChange}
            required
          />

          <label htmlFor="agent-password">Password</label>

          <div className="observer-auth-password-container">
            <input
              id="agent-password"
              name="password"
              type={showPassword ? "text" : "password"}
              placeholder="Create a password (minimum 10 characters)"
              autoComplete="new-password"
              minLength={10}
              maxLength={72}
              value={formData.password}
              onChange={handleChange}
              required
            />

            <button
              type="button"
              className="observer-auth-password-toggle"
              onClick={() =>
                setShowPassword((visible) => !visible)
              }
              aria-label={
                showPassword ? "Hide password" : "Show password"
              }
              aria-pressed={showPassword}
              title={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  focusable="false"
                >
                  <path d="M3 3l18 18" />
                  <path d="M10.6 10.6a2 2 0 002.8 2.8" />
                  <path d="M9.9 5.2A11 11 0 0112 5c5 0 8.5 4.1 10 7-.6 1.2-1.5 2.5-2.7 3.6" />
                  <path d="M6.2 6.2C4.2 7.5 2.7 9.5 2 12c1.5 2.9 5 7 10 7 1.2 0 2.3-.2 3.3-.6" />
                </svg>
              ) : (
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  focusable="false"
                >
                  <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              )}
            </button>
          </div>

          {error && (
            <p className="observer-auth-notice" role="alert">
              {error}
            </p>
          )}

          {success && (
            <p className="observer-auth-notice" role="status">
              {success}
            </p>
          )}

          <label className="observer-auth-checkbox">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(event) => setAgreed(event.target.checked)}
              required
            />
            <span>
              I confirm that my information is accurate and agree to
              ElectraWatch review and verification procedures.
            </span>
          </label>

          <button
            type="submit"
            className="observer-auth-submit"
            disabled={loading}
          >
            {loading ? "Creating account..." : "Submit Registration"}
            {!loading && <span aria-hidden="true"> →</span>}
          </button>
        </form>

        <p className="observer-auth-notice">
          Registration does not automatically authorize uploads.
          Your account must be reviewed and approved first.
        </p>

        <p className="observer-auth-switch">
          Already registered?{" "}
          <Link to="/observer/login">Log in</Link>
        </p>
      </section>
    </main>
  );
}
