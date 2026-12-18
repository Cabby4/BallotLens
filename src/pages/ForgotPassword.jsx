
import { useState } from "react";
import { Link } from "react-router-dom";
import "../styles/observer-auth.css";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5001/api"
).replace(/\/+$/, "");

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const response = await fetch(
        `${API_URL}/auth/forgot-password`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: email.trim(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || data.success === false) {
        throw new Error(
          data.message || "Unable to process your request."
        );
      }

      setSuccess(
        data.message ||
          "If an account exists for that email, password reset instructions will be sent."
      );
    } catch (err) {
      setError(
        err.message ||
          "Unable to connect to ElectraWatch. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="observer-auth-page">
      <section className="observer-auth-card observer-login-card">
        <Link to="/observer/login" className="observer-auth-back">
          ← Back to Login
        </Link>

        <div className="observer-auth-brand">
          <span className="observer-auth-icon">BL</span>
          <span>ElectraWatch International</span>
        </div>

        <p className="observer-auth-eyebrow">
          ACCOUNT RECOVERY
        </p>

        <h1>Forgot your password?</h1>

        <p className="observer-auth-description">
          Enter the email address associated with your agent
          account. If an account exists, we'll send you a secure
          link to reset your password.
        </p>

        <form
          className="observer-auth-form"
          onSubmit={handleSubmit}
        >
          <label htmlFor="forgot-email">Email address</label>

          <input
            id="forgot-email"
            name="email"
            type="email"
            placeholder="Enter your registered email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            maxLength={254}
            required
          />

          {error && (
            <p className="observer-auth-notice" role="alert">
              {error}
            </p>
          )}

          {success && (
            <p className="observer-auth-success" role="status">
              {success}
            </p>
          )}

          <button
            type="submit"
            className="observer-auth-submit"
            disabled={loading}
          >
            {loading ? "Sending..." : "Send Reset Link"}
            {!loading && <span aria-hidden="true"> →</span>}
          </button>
        </form>

        <p className="observer-auth-switch">
          Remembered your password?{" "}
          <Link to="/observer/login">Log in</Link>
        </p>

        <div className="observer-auth-security">
          <span aria-hidden="true">●</span>
          Reset links expire after 30 minutes and can only be used
          once.
        </div>
      </section>
    </main>
  );
}
