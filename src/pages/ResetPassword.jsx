
import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import "../styles/observer-auth.css";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5001/api"
).replace(/\/+$/, "");

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!token) {
      setError(
        "This password reset link is invalid. Please request a new one."
      );
      return;
    }

    if (password.length < 10 || password.length > 72) {
      setError("Your password must be between 10 and 72 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/auth/reset-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          token,
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok || data.success === false) {
        throw new Error(
          data.message || "Unable to reset your password. Please try again."
        );
      }

      setSuccess(true);
      setPassword("");
      setConfirmPassword("");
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

        <p className="observer-auth-eyebrow">ACCOUNT SECURITY</p>

        <h1>
          {success ? "Password updated" : "Reset your password"}
        </h1>

        <p className="observer-auth-description">
          {success
            ? "Your password has been changed successfully. You can now log in using your new password."
            : "Create a new password for your ElectraWatch agent account. Use between 10 and 72 characters."}
        </p>

        {!success && (
          <>
            {!token && (
              <p className="observer-auth-notice" role="alert">
                This reset link is missing its security token. Please request
                a new password reset link.
              </p>
            )}

            <form className="observer-auth-form" onSubmit={handleSubmit}>
              <label htmlFor="reset-password">New password</label>

              <div className="observer-auth-password-container">
                <input
                  id="reset-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your new password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  minLength={10}
                  maxLength={72}
                  required
                  disabled={!token || loading}
                />

                <button
                  type="button"
                  className="observer-auth-password-toggle"
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  disabled={!token || loading}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>

              <label htmlFor="confirm-reset-password">
                Confirm new password
              </label>

              <div className="observer-auth-password-container">
                <input
                  id="confirm-reset-password"
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Re-enter your new password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(event) =>
                    setConfirmPassword(event.target.value)
                  }
                  minLength={10}
                  maxLength={72}
                  required
                  disabled={!token || loading}
                />

                <button
                  type="button"
                  className="observer-auth-password-toggle"
                  onClick={() =>
                    setShowConfirmPassword((current) => !current)
                  }
                  aria-label={
                    showConfirmPassword
                      ? "Hide confirmation password"
                      : "Show confirmation password"
                  }
                  disabled={!token || loading}
                >
                  {showConfirmPassword ? "Hide" : "Show"}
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
                disabled={loading || !token}
              >
                {loading ? "Updating Password..." : "Reset Password"}
                {!loading && <span aria-hidden="true"> →</span>}
              </button>
            </form>
          </>
        )}

        {success && (
          <div>
            <p className="observer-auth-success" role="status">
              Your password has been reset. Your previous reset links can no
              longer be used.
            </p>

            <button
              type="button"
              className="observer-auth-submit"
              onClick={() => navigate("/observer/login", { replace: true })}
            >
              Continue to Login →
            </button>
          </div>
        )}

        {!success && (
          <p className="observer-auth-switch">
            Remembered your password?{" "}
            <Link to="/observer/login">Log in</Link>
          </p>
        )}

        <div className="observer-auth-security">
          <span aria-hidden="true">●</span> Reset links expire after 30 minutes
          and can only be used once.
        </div>
      </section>
    </main>
  );
}
