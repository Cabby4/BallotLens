
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../styles/agent-dashboard.css";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5001/api"
).replace(/\/+$/, "");


function getTimeGreeting() {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Africa/Lagos",
      hour: "2-digit",
      hourCycle: "h23",
    }).format(new Date())
  );

  if (hour >= 5 && hour < 12) {
    return "Good morning";
  }

  if (hour >= 12 && hour < 17) {
    return "Good afternoon";
  }

  return "Good evening";
}

function normaliseStatus(status) {
  return String(status || "submitted")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-");
}

function formatStatus(status) {
  return String(status || "submitted")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function formatDate(value) {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleString();
}

export default function AgentDashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [electionId, setElectionId] = useState("");
  const [pollingUnitId, setPollingUnitId] = useState("");
  const [resultFile, setResultFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [submittedSheets, setSubmittedSheets] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");

  async function loadHistory(token) {
    if (!token) {
      navigate("/observer/login", { replace: true });
      return;
    }

    setHistoryLoading(true);
    setHistoryError("");

    try {
      const response = await fetch(`${API_URL}/result-sheets/mine`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.status === 401) {
        localStorage.removeItem("ballotLensToken");
        localStorage.removeItem("ballotLensUser");
        navigate("/observer/login", { replace: true });
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load submission history."
        );
      }

      setSubmittedSheets(
        Array.isArray(data.resultSheets) ? data.resultSheets : []
      );
    } catch (error) {
      setHistoryError(
        error.message || "Unable to load submission history."
      );
    } finally {
      setHistoryLoading(false);
    }
  }

  useEffect(() => {
    const token = localStorage.getItem("ballotLensToken");
    const savedUser = localStorage.getItem("ballotLensUser");

    if (!token || !savedUser) {
      navigate("/observer/login", { replace: true });
      setHistoryLoading(false);
      return;
    }

    try {
      setUser(JSON.parse(savedUser));
    } catch {
      localStorage.removeItem("ballotLensUser");
      navigate("/observer/login", { replace: true });
      setHistoryLoading(false);
      return;
    }

    loadHistory(token);
  }, [navigate]);

  function handleLogout() {
    localStorage.removeItem("ballotLensToken");
    localStorage.removeItem("ballotLensUser");
    navigate("/observer/login", { replace: true });
  }

  async function handleUpload(event) {
    event.preventDefault();
    setUploadMessage("");
    setUploadError("");

    if (!resultFile) {
      setUploadError("Please select a result-sheet image.");
      return;
    }

    if (
      !["image/jpeg", "image/png", "image/webp"].includes(resultFile.type)
    ) {
      setUploadError("Only JPG, PNG, and WEBP images are allowed.");
      return;
    }

    if (resultFile.size > 5 * 1024 * 1024) {
      setUploadError("The image must not exceed 5 MB.");
      return;
    }

    const token = localStorage.getItem("ballotLensToken");

    if (!token) {
      navigate("/observer/login", { replace: true });
      return;
    }

    const formData = new FormData();
    formData.append("election_id", electionId.trim());
    formData.append("polling_unit_id", pollingUnitId.trim());
    formData.append("resultSheet", resultFile);

    setUploading(true);

    try {
      const response = await fetch(`${API_URL}/result-sheets`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (!response.ok || data.success === false) {
        if (response.status === 401) {
          localStorage.removeItem("ballotLensToken");
          localStorage.removeItem("ballotLensUser");
          navigate("/observer/login", { replace: true });
          return;
        }

        throw new Error(
          data.message || "Unable to submit the result sheet."
        );
      }

      setUploadMessage(
        data.message || "Result sheet submitted successfully."
      );

      setElectionId("");
      setPollingUnitId("");
      setResultFile(null);
      event.target.reset();

      await loadHistory(token);
    } catch (error) {
      setUploadError(
        error.message || "Unable to connect to the BallotLens server."
      );
    } finally {
      setUploading(false);
    }
  }

  if (!user) {
    return (
      <main className="agent-dashboard-loading">
        <span className="agent-loading-spinner" aria-hidden="true" />
        <p>Preparing your agent workspace...</p>
      </main>
    );
  }

  const displayName = user.full_name || "Election Agent";
  const firstName = displayName.trim().split(/\s+/)[0];
  const initials = displayName
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

  const agentStatus = String(user.agent_status || "pending").toLowerCase();
  const isAgentApproved = agentStatus === "approved";
  const isAccountActive = user.is_active !== false;

  const awaitingReview = submittedSheets.filter((sheet) =>
    ["submitted", "pending", "under-review", "under_review"].includes(
      String(sheet.status || "").toLowerCase().replace(/_/g, "-")
    )
  ).length;

  const approvedSheets = submittedSheets.filter((sheet) =>
    ["approved", "verified", "published"].includes(
      String(sheet.status || "").toLowerCase()
    )
  ).length;

  const rejectedSheets = submittedSheets.filter(
    (sheet) => String(sheet.status || "").toLowerCase() === "rejected"
  ).length;

  return (
    <main className="agent-dashboard">
      <header className="agent-topbar">
        <Link to="/" className="agent-brand" aria-label="BallotLens home">
          <span className="agent-brand-mark">BL</span>
          <span className="agent-brand-copy">
            <strong>BallotLens</strong>
            <small>INTERNATIONAL</small>
          </span>
        </Link>

        <nav className="agent-topbar-nav" aria-label="Agent navigation">
          <Link to="/elections">Elections</Link>
          <Link to="/results">Published Results</Link>
          <button
            type="button"
            className="agent-logout-button"
            onClick={handleLogout}
          >
            <span aria-hidden="true">↗</span> Log out
          </button>
        </nav>
      </header>

      <section className="agent-hero">
        <div className="agent-hero-content">
          <span className="agent-hero-label">
            <span className="agent-live-dot" />
            ELECTION OBSERVATION WORKSPACE
          </span>

          <h1>
            {getTimeGreeting()}, {firstName}.
            <br />
            <span>Your work matters.</span>
          </h1>

          <p>
            Manage your election evidence, submit result sheets, and
            follow the review process from one secure workspace.
          </p>

          <a href="#agent-upload" className="agent-hero-button">
            Submit a result sheet <span aria-hidden="true">→</span>
          </a>
        </div>

        <div className="agent-hero-art" aria-hidden="true">
          <div className="agent-globe-ring agent-globe-ring-one" />
          <div className="agent-globe-ring agent-globe-ring-two" />
          <div className="agent-globe">
            <span className="agent-globe-line agent-globe-line-one" />
            <span className="agent-globe-line agent-globe-line-two" />
            <span className="agent-globe-line agent-globe-line-three" />
            <span className="agent-globe-line agent-globe-line-four" />
            <span className="agent-globe-pin">✓</span>
          </div>
          <div className="agent-art-caption">
            <span className="agent-art-check">✓</span>
            <span>
              <strong>Evidence first</strong>
              <small>Transparency through verification</small>
            </span>
          </div>
        </div>
      </section>

      <section className="agent-profile-card">
        <div className="agent-profile-main">
          <div className="agent-avatar">{initials || "EA"}</div>

          <div className="agent-profile-info">
            <span className="agent-section-kicker">YOUR ACCOUNT</span>
            <h2>{displayName}</h2>
            <p>{user.email || "No email provided"}</p>
            <p>
              {user.organisation_name ||
                "Independent agent / organisation not provided"}
            </p>
          </div>
        </div>

        <div className="agent-profile-status">
          <span
            className={`agent-status-pill ${
              isAgentApproved ? "is-approved" : "is-pending"
            }`}
          >
            <span className="agent-pill-dot" />
            {isAgentApproved ? "Agent approved" : "Approval pending"}
          </span>

          <small>
            {isAgentApproved
              ? "Your agent account has been approved."
              : "Contact an administrator if you need an update."}
          </small>

          {!isAccountActive && (
            <small className="agent-account-warning">
              Your account is marked inactive.
            </small>
          )}
        </div>
      </section>

      <section className="agent-stats-section" aria-label="Submission statistics">
        <div className="agent-section-heading">
          <div>
            <span className="agent-section-kicker">YOUR ACTIVITY</span>
            <h2>Submission overview</h2>
          </div>
          <span className="agent-data-label">
            <span className="agent-data-dot" />
            Based on your records
          </span>
        </div>

        <div className="agent-summary-grid">
          <article className="agent-summary-card stat-total">
            <div className="agent-stat-top">
              <span className="agent-card-icon">▤</span>
              <span className="agent-stat-index">01</span>
            </div>
            <p>Total submissions</p>
            <strong>{submittedSheets.length}</strong>
            <small>Result sheets in your history</small>
          </article>

          <article className="agent-summary-card stat-pending">
            <div className="agent-stat-top">
              <span className="agent-card-icon">◷</span>
              <span className="agent-stat-index">02</span>
            </div>
            <p>Awaiting review</p>
            <strong>{awaitingReview}</strong>
            <small>Submitted or under review</small>
          </article>

          <article className="agent-summary-card stat-approved">
            <div className="agent-stat-top">
              <span className="agent-card-icon">✓</span>
              <span className="agent-stat-index">03</span>
            </div>
            <p>Approved / verified</p>
            <strong>{approvedSheets}</strong>
            <small>Approved, verified, or published</small>
          </article>

          <article className="agent-summary-card stat-rejected">
            <div className="agent-stat-top">
              <span className="agent-card-icon">!</span>
              <span className="agent-stat-index">04</span>
            </div>
            <p>Rejected</p>
            <strong>{rejectedSheets}</strong>
            <small>Submissions requiring attention</small>
          </article>
        </div>
      </section>

      <section className="agent-dashboard-content">
        <div className="agent-main-column">
          <section
            className="agent-panel agent-upload-panel"
            id="agent-upload"
          >
            <div className="agent-panel-title-row">
              <div className="agent-panel-icon">↑</div>
              <div>
                <span className="agent-section-kicker">CONTRIBUTE EVIDENCE</span>
                <h2>Submit a result sheet</h2>
                <p>
                  Upload a clear image and identify the election and
                  polling unit for review.
                </p>
              </div>
            </div>

            {!isAgentApproved && (
              <div className="agent-notice agent-notice-warning" role="status">
                <strong>Approval required</strong>
                <p>
                  Your account must be approved before you can submit
                  result sheets. You can still review your existing
                  submission history below.
                </p>
              </div>
            )}

            <form className="agent-upload-form" onSubmit={handleUpload}>
              <div className="agent-form-grid">
                <div className="agent-form-field">
                  <label htmlFor="election-id">Election ID</label>
                  <input
                    id="election-id"
                    name="election_id"
                    type="number"
                    min="1"
                    step="1"
                    value={electionId}
                    onChange={(event) => setElectionId(event.target.value)}
                    placeholder="e.g. 2"
                    required
                  />
                  <small>Enter the ID of the relevant election.</small>
                </div>

                <div className="agent-form-field">
                  <label htmlFor="polling-unit-id">Polling unit ID</label>
                  <input
                    id="polling-unit-id"
                    name="polling_unit_id"
                    type="number"
                    min="1"
                    step="1"
                    value={pollingUnitId}
                    onChange={(event) =>
                      setPollingUnitId(event.target.value)
                    }
                    placeholder="e.g. 2"
                    required
                  />
                  <small>Use the correct polling unit ID.</small>
                </div>
              </div>

              <div className="agent-form-field">
                <label htmlFor="result-sheet-file">Result-sheet image</label>

                <label
                  className={`agent-file-dropzone ${
                    resultFile ? "has-file" : ""
                  }`}
                  htmlFor="result-sheet-file"
                >
                  <span className="agent-file-icon" aria-hidden="true">
                    {resultFile ? "✓" : "↑"}
                  </span>
                  <span className="agent-file-copy">
                    <strong>
                      {resultFile ? resultFile.name : "Choose an image to upload"}
                    </strong>
                    <small>
                      {resultFile
                        ? `${(resultFile.size / (1024 * 1024)).toFixed(2)} MB`
                        : "Click to browse files on your device"}
                    </small>
                  </span>
                  <span className="agent-browse-button">Browse files</span>
                  <input
                    id="result-sheet-file"
                    name="resultSheet"
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                    onChange={(event) =>
                      setResultFile(event.target.files?.[0] || null)
                    }
                    required
                  />
                </label>

                <small className="agent-upload-help">
                  Accepted formats: JPG, PNG, WEBP. Maximum file size: 5 MB.
                </small>
              </div>

              {uploadError && (
                <div className="agent-notice agent-notice-error" role="alert">
                  <strong>Submission failed</strong>
                  <p>{uploadError}</p>
                </div>
              )}

              {uploadMessage && (
                <div className="agent-notice agent-notice-success" role="status">
                  <strong>Submission update</strong>
                  <p>{uploadMessage}</p>
                </div>
              )}

              <button
                type="submit"
                className="agent-primary-button agent-upload-button"
                disabled={uploading}
              >
                {uploading ? "Submitting result sheet..." : "Submit for review"}
                {!uploading && <span aria-hidden="true"> →</span>}
              </button>

              <p className="agent-form-footnote">
                <span aria-hidden="true">ⓘ</span>
                Every submission is subject to review. Uploading does not
                automatically publish election results.
              </p>
            </form>
          </section>

          <section className="agent-panel agent-history-panel">
            <div className="agent-history-heading">
              <div>
                <span className="agent-section-kicker">TRACK YOUR EVIDENCE</span>
                <h2>Recent submissions</h2>
                <p>Review your uploads and see the latest available status.</p>
              </div>

              <span className="agent-history-count">
                {submittedSheets.length} total
              </span>
            </div>

            {historyLoading ? (
              <div className="agent-empty-state">
                <span className="agent-loading-spinner" aria-hidden="true" />
                <p>Loading your submission history...</p>
              </div>
            ) : historyError ? (
              <div className="agent-empty-state">
                <span className="agent-empty-icon">!</span>
                <h3>We couldn't load your submissions</h3>
                <p>{historyError}</p>
                <button
                  type="button"
                  className="agent-primary-button"
                  onClick={() =>
                    loadHistory(localStorage.getItem("ballotLensToken"))
                  }
                >
                  Try again
                </button>
              </div>
            ) : submittedSheets.length === 0 ? (
              <div className="agent-empty-state">
                <span className="agent-empty-icon">▤</span>
                <h3>No submissions yet</h3>
                <p>
                  Once you submit a result sheet, it will appear here with
                  its review status and any available reviewer feedback.
                </p>
                <a href="#agent-upload" className="agent-secondary-button">
                  Make your first submission
                </a>
              </div>
            ) : (
              <div className="agent-submission-list">
                {submittedSheets.map((sheet) => (
                  <article className="agent-submission-item" key={sheet.id}>
                    <div className="agent-submission-file-icon">▤</div>

                    <div className="agent-submission-details">
                      <strong className="agent-submission-title">
                        {sheet.original_filename ||
                          `Result sheet #${sheet.id}`}
                      </strong>

                      <p>
                        <span className="agent-detail-label">Election</span>
                        {sheet.election_name ||
                          `Election #${sheet.election_id}`}
                      </p>

                      <p>
                        <span className="agent-detail-label">Polling unit</span>
                        {sheet.polling_unit_name ||
                          `Polling Unit #${sheet.polling_unit_id}`}
                        {sheet.polling_unit_code
                          ? ` (${sheet.polling_unit_code})`
                          : ""}
                      </p>

                      {(sheet.state_name || sheet.lga_name) && (
                        <p>
                          <span className="agent-detail-label">Location</span>
                          {[sheet.lga_name, sheet.state_name]
                            .filter(Boolean)
                            .join(", ")}
                        </p>
                      )}

                      <small className="agent-submission-date">
                        Submitted {formatDate(sheet.uploaded_at)}
                      </small>

                      {sheet.reviewer_notes && (
                        <div className="agent-reviewer-notes">
                          <strong>Reviewer feedback</strong>
                          <p>{sheet.reviewer_notes}</p>
                        </div>
                      )}
                    </div>

                    <span
                      className={`agent-submission-status status-${normaliseStatus(
                        sheet.status
                      )}`}
                    >
                      {formatStatus(sheet.status)}
                    </span>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>

        <aside className="agent-sidebar">
          <section className="agent-panel agent-quick-links">
            <span className="agent-section-kicker">EXPLORE BALLOTLENS</span>
            <h2>Quick links</h2>

            <Link to="/elections">
              <span className="agent-link-icon">◎</span>
              <span className="agent-link-copy">
                <strong>Explore elections</strong>
                <small>Browse election information</small>
              </span>
              <span className="agent-link-arrow">→</span>
            </Link>

            <Link to="/results">
              <span className="agent-link-icon">▤</span>
              <span className="agent-link-copy">
                <strong>Published results</strong>
                <small>View available results</small>
              </span>
              <span className="agent-link-arrow">→</span>
            </Link>

            <Link to="/evidence">
              <span className="agent-link-icon">◇</span>
              <span className="agent-link-copy">
                <strong>Evidence centre</strong>
                <small>Understand the evidence</small>
              </span>
              <span className="agent-link-arrow">→</span>
            </Link>

            <Link to="/methodology">
              <span className="agent-link-icon">≡</span>
              <span className="agent-link-copy">
                <strong>Our methodology</strong>
                <small>How verification works</small>
              </span>
              <span className="agent-link-arrow">→</span>
            </Link>
          </section>

          <section className="agent-integrity-card">
            <div className="agent-integrity-symbol">✓</div>
            <span className="agent-section-kicker">OUR COMMITMENT</span>
            <h3>Evidence before conclusions.</h3>
            <p>
              BallotLens supports election transparency through documented
              evidence, independent review, and accountable reporting.
            </p>
            <Link to="/about">
              Learn about BallotLens <span aria-hidden="true">→</span>
            </Link>
          </section>

          <section className="agent-panel agent-account-panel">
            <span className="agent-section-kicker">ACCOUNT DETAILS</span>
            <h2>Your profile</h2>

            <div className="agent-account-row">
              <span>Role</span>
              <strong>{user.role || "observer"}</strong>
            </div>

            <div className="agent-account-row">
              <span>Organisation</span>
              <strong>
                {user.organisation_name || "Not provided"}
              </strong>
            </div>

            <div className="agent-account-row">
              <span>Phone</span>
              <strong>{user.phone_number || "Not provided"}</strong>
            </div>

            <div className="agent-account-row">
              <span>Email</span>
              <strong>{user.email || "Not provided"}</strong>
            </div>

            <div className="agent-account-row">
              <span>Account status</span>
              <strong className={isAccountActive ? "account-active" : "account-inactive"}>
                {isAccountActive ? "Active" : "Inactive"}
              </strong>
            </div>
          </section>
        </aside>
      </section>

      <footer className="agent-dashboard-footer">
        <span>© {new Date().getFullYear()} BallotLens International</span>
        <span>Elections. Evidence. Accountability.</span>
        <Link to="/methodology">Review methodology</Link>
      </footer>
    </main>
  );
}
