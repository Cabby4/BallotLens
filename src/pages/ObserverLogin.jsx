
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../styles/observer-auth.css";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5001/api"
).replace(/\/+$/, "");

export default function ObserverLogin() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok || data.success === false) {
        throw new Error(data.message || "Unable to log in.");
      }

      if (!data.token) {
        throw new Error(
          "The server did not return an authentication token."
        );
      }

      // Save the authentication token.
      localStorage.setItem("ballotLensToken", data.token);

      // Save the user profile when available.
      if (data.user) {
        localStorage.setItem(
          "ballotLensUser",
          JSON.stringify(data.user)
        );
      }

      // Navigate to the Agent Dashboard.
      navigate("/agent/dashboard", { replace: true });
    } catch (err) {
      setError(
        err.message ||
          "Unable to connect to BallotLens. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="observer-auth-page">
      <section className="observer-auth-card observer-login-card">
        <Link to="/elections" className="observer-auth-back">
          ← Back to Elections
        </Link>

        <div className="observer-auth-brand">
          <span className="observer-auth-icon">BL</span>
          <span>BallotLens International</span>
        </div>

        <p className="observer-auth-eyebrow">
          SECURE AGENT PORTAL
        </p>

        <h1>Welcome back</h1>

        <p className="observer-auth-description">
          Sign in to access your agent account and submit election
          result sheets if your account has been approved.
        </p>

        <form
          className="observer-auth-form"
          onSubmit={handleSubmit}
        >
          <label htmlFor="login-email">Email address</label>

          <input
            id="login-email"
            name="email"
            type="email"
            placeholder="Enter your email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <label htmlFor="login-password">Password</label>

          <div className="observer-auth-password-container">
            <input
              id="login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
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
                // Eye with a slash: password is visible.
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
                // Open eye: password is hidden.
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

          <button
            type="submit"
            className="observer-auth-submit"
            disabled={loading}
          >
            {loading ? "Signing in..." : "Log In"}
            {!loading && <span aria-hidden="true"> →</span>}
          </button>
        </form>

        <p className="observer-auth-switch">
          Need an account?{" "}
          <Link to="/observer/signup">
            Register as an agent
          </Link>
        </p>

        <div className="observer-auth-security">
          <span aria-hidden="true">●</span>
          Authorized access only. Submitted evidence is subject to
          independent review.
        </div>
      </section>
    </main>
  );
}
