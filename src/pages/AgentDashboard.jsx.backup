
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../styles/agent-dashboard.css";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5001/api"
).replace(/\/+$/, "");

const ALLOWED_FILE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_FILE_SIZE = 5 * 1024 * 1024;

function getTimeGreeting() {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Africa/Lagos",
      hour: "2-digit",
      hourCycle: "h23",
    }).format(new Date())
  );

  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 17) return "Good afternoon";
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

  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleString();
}

async function readResponse(response) {
  const data = await response.json().catch(() => ({}));

  if (response.status === 401) {
    localStorage.removeItem("ballotLensToken");
    localStorage.removeItem("ballotLensUser");
    throw new Error("SESSION_EXPIRED");
  }

  if (!response.ok || data.success === false) {
    const error = new Error(
      data.message || "The request could not be completed."
    );

    error.status = response.status;
    error.data = data;

    throw error;
  }

  return data;
}

export default function AgentDashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);

  const [elections, setElections] = useState([]);
  const [electionsLoading, setElectionsLoading] = useState(true);
  const [electionsError, setElectionsError] = useState("");

  // Result-sheet upload form.
  const [electionId, setElectionId] = useState("");
  const [pollingUnitName, setPollingUnitName] = useState("");
  const [pollingUnitCode, setPollingUnitCode] = useState("");
  const [stateName, setStateName] = useState("");
  const [lgaName, setLgaName] = useState("");
  const [wardName, setWardName] = useState("");
  const [resultFile, setResultFile] = useState(null);

  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");
  const [uploadError, setUploadError] = useState("");

  // Independent polling-unit registration form.
  const [newPuElectionId, setNewPuElectionId] = useState("");
  const [newPuName, setNewPuName] = useState("");
  const [newPuCode, setNewPuCode] = useState("");
  const [newPuState, setNewPuState] = useState("");
  const [newPuLga, setNewPuLga] = useState("");
  const [newPuWard, setNewPuWard] = useState("");

  const [newPuSubmitting, setNewPuSubmitting] = useState(false);
  const [newPuMessage, setNewPuMessage] = useState("");
  const [newPuError, setNewPuError] = useState("");

  // Result-sheet submission history.
  const [submittedSheets, setSubmittedSheets] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");

  const isAgentApproved =
    String(user?.agent_status || "pending").toLowerCase() === "approved";

  const isAccountActive = user?.is_active !== false;

  const redirectToLogin = useCallback(() => {
    localStorage.removeItem("ballotLensToken");
    localStorage.removeItem("ballotLensUser");

    navigate("/observer/login", { replace: true });
  }, [navigate]);

  const loadHistory = useCallback(
    async (token) => {
      if (!token) {
        redirectToLogin();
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

        const data = await readResponse(response);

        setSubmittedSheets(
          Array.isArray(data.resultSheets) ? data.resultSheets : []
        );
      } catch (error) {
        if (error.message === "SESSION_EXPIRED") {
          redirectToLogin();
          return;
        }

        setHistoryError(
          error.message || "Unable to load submission history."
        );
      } finally {
        setHistoryLoading(false);
      }
    },
    [redirectToLogin]
  );

  const loadElections = useCallback(
    async (token) => {
      if (!token) {
        redirectToLogin();
        return;
      }

      setElectionsLoading(true);
      setElectionsError("");

      try {
        const response = await fetch(
          `${API_URL}/result-sheets/elections`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await readResponse(response);

        setElections(
          Array.isArray(data.elections) ? data.elections : []
        );
      } catch (error) {
        if (error.message === "SESSION_EXPIRED") {
          redirectToLogin();
          return;
        }

        setElectionsError(
          error.message || "Unable to load elections."
        );
      } finally {
        setElectionsLoading(false);
      }
    },
    [redirectToLogin]
  );

  useEffect(() => {
    const token = localStorage.getItem("ballotLensToken");
    const savedUser = localStorage.getItem("ballotLensUser");

    if (!token || !savedUser) {
      navigate("/observer/login", { replace: true });
      setHistoryLoading(false);
      setElectionsLoading(false);
      return;
    }

    try {
      const parsedUser = JSON.parse(savedUser);

      if (!parsedUser || typeof parsedUser !== "object") {
        throw new Error("Invalid saved user.");
      }

      setUser(parsedUser);
    } catch {
      localStorage.removeItem("ballotLensUser");
      navigate("/observer/login", { replace: true });
      setHistoryLoading(false);
      setElectionsLoading(false);
      return;
    }

    loadHistory(token);
    loadElections(token);
  }, [navigate, loadHistory, loadElections]);

  function handleLogout() {
    redirectToLogin();
  }

  function handleFileChange(event) {
    const file = event.target.files?.[0] || null;

    setUploadError("");
    setUploadMessage("");

    if (!file) {
      setResultFile(null);
      return;
    }

    if (!ALLOWED_FILE_TYPES.includes(file.type)) {
      setResultFile(null);
      event.target.value = "";
      setUploadError("Only JPG, PNG, and WEBP images are allowed.");
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setResultFile(null);
      event.target.value = "";
      setUploadError("The image must not exceed 5 MB.");
      return;
    }

    setResultFile(file);
  }

  // Register a polling unit separately from result-sheet submission.
  async function handleNewPollingUnitSubmit(event) {
    event.preventDefault();

    setNewPuMessage("");
    setNewPuError("");

    if (!isAgentApproved || !isAccountActive) {
      setNewPuError(
        "Your account must be active and approved before submitting a polling unit."
      );
      return;
    }

    if (!newPuElectionId) {
      setNewPuError("Please select an election.");
      return;
    }

    if (
      !newPuName.trim() ||
      !newPuCode.trim() ||
      !newPuState.trim()
    ) {
      setNewPuError(
        "Polling-unit name, polling-unit code, and state are required."
      );
      return;
    }

    const token = localStorage.getItem("ballotLensToken");

    if (!token) {
      redirectToLogin();
      return;
    }

    setNewPuSubmitting(true);

    try {
      const response = await fetch(`${API_URL}/polling-units/submit`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          election_id: Number(newPuElectionId),
          polling_unit_name: newPuName.trim(),
          polling_unit_code: newPuCode.trim().toUpperCase(),
          state_name: newPuState.trim(),
          lga_name: newPuLga.trim(),
          ward_name: newPuWard.trim(),
        }),
      });

      const data = await readResponse(response);

      setNewPuMessage(
        data.message ||
          "Polling unit submitted successfully and is awaiting admin review."
      );

      setNewPuElectionId("");
      setNewPuName("");
      setNewPuCode("");
      setNewPuState("");
      setNewPuLga("");
      setNewPuWard("");
    } catch (error) {
      if (error.message === "SESSION_EXPIRED") {
        redirectToLogin();
        return;
      }

      if (error.status === 409) {
        const existing = error.data?.existingPollingUnit;

        if (existing) {
          setNewPuError(
            `${error.message} Existing record: ${
              existing.polling_unit_name || "Polling unit"
            }${
              existing.polling_unit_code
                ? ` (${existing.polling_unit_code})`
                : ""
            }. Current status: ${formatStatus(
              existing.verification_status
            )}.`
          );
        } else {
          setNewPuError(error.message);
        }
      } else {
        setNewPuError(
          error.message || "Unable to submit the polling unit."
        );
      }
    } finally {
      setNewPuSubmitting(false);
    }
  }

  // Existing result-sheet upload workflow.
  async function handleUpload(event) {
    event.preventDefault();

    setUploadMessage("");
    setUploadError("");

    if (!isAgentApproved || !isAccountActive) {
      setUploadError(
        "Your account must be active and approved before submitting evidence."
      );
      return;
    }

    if (!electionId) {
      setUploadError("Please select an election.");
      return;
    }

    if (
      !pollingUnitName.trim() ||
      !pollingUnitCode.trim() ||
      !stateName.trim()
    ) {
      setUploadError(
        "Polling-unit name, polling-unit code, and state are required."
      );
      return;
    }

    if (!resultFile) {
      setUploadError("Please select a result-sheet image.");
      return;
    }

    if (!ALLOWED_FILE_TYPES.includes(resultFile.type)) {
      setUploadError("Only JPG, PNG, and WEBP images are allowed.");
      return;
    }

    if (resultFile.size > MAX_FILE_SIZE) {
      setUploadError("The image must not exceed 5 MB.");
      return;
    }

    const token = localStorage.getItem("ballotLensToken");

    if (!token) {
      redirectToLogin();
      return;
    }

    const formData = new FormData();

    formData.append("election_id", electionId);
    formData.append("polling_unit_name", pollingUnitName.trim());
    formData.append(
      "polling_unit_code",
      pollingUnitCode.trim().toUpperCase()
    );
    formData.append("state_name", stateName.trim());
    formData.append("lga_name", lgaName.trim());
    formData.append("ward_name", wardName.trim());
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

      const data = await readResponse(response);

      setUploadMessage(
        data.message || "Result sheet submitted successfully."
      );

      setElectionId("");
      setPollingUnitName("");
      setPollingUnitCode("");
      setStateName("");
      setLgaName("");
      setWardName("");
      setResultFile(null);

      event.target.reset();

      await loadHistory(token);
    } catch (error) {
      if (error.message === "SESSION_EXPIRED") {
        redirectToLogin();
        return;
      }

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
        <span
          className="agent-loading-spinner"
          aria-hidden="true"
        />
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

  const awaitingReview = submittedSheets.filter((sheet) =>
    ["submitted", "pending", "under-review"].includes(
      normaliseStatus(sheet.status)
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
      {/* Header */}
      <header className="agent-topbar">
        <Link
          to="/"
          className="agent-brand"
          aria-label="BallotLens home"
        >
          <span className="agent-brand-mark">BL</span>
          <span className="agent-brand-copy">
            <strong>BallotLens</strong>
            <small>INTERNATIONAL</small>
          </span>
        </Link>

        <nav
          className="agent-topbar-nav"
          aria-label="Agent navigation"
        >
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

      {/* Welcome section */}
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
            Manage your election evidence, submit result sheets,
            register missing polling units, and follow the review
            process from one secure workspace.
          </p>

          <div className="agent-hero-actions">
            <a
              href="#agent-upload"
              className="agent-hero-button"
            >
              Submit a result sheet <span aria-hidden="true">→</span>
            </a>
            <a
              href="#register-polling-unit"
              className="agent-hero-button"
            >
              Register a polling unit <span aria-hidden="true">→</span>
            </a>
          </div>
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

      {/* Profile and approval status */}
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

      {/* Submission statistics */}
      <section
        className="agent-stats-section"
        aria-label="Submission statistics"
      >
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

      {/* Main dashboard: upload first, registration second, history third */}
      <section className="agent-dashboard-content">
        <div className="agent-main-column">

          {/* 1. Existing result-sheet upload form */}
          <section
            className="agent-panel agent-upload-panel"
            id="agent-upload"
          >
            <div className="agent-panel-title-row">
              <div className="agent-panel-icon">↑</div>
              <div>
                <span className="agent-section-kicker">
                  CONTRIBUTE EVIDENCE
                </span>
                <h2>Submit a result sheet</h2>
                <p>
                  Select an election, identify the polling unit,
                  and upload the result-sheet image for review.
                </p>
              </div>
            </div>

            {!isAgentApproved && (
              <div
                className="agent-notice agent-notice-warning"
                role="status"
              >
                <strong>Approval required</strong>
                <p>
                  Your account must be approved before you can submit
                  result sheets.
                </p>
              </div>
            )}

            {!isAccountActive && (
              <div
                className="agent-notice agent-notice-warning"
                role="alert"
              >
                <strong>Account inactive</strong>
                <p>
                  Contact an administrator before submitting evidence.
                </p>
              </div>
            )}

            <form
              className="agent-upload-form"
              onSubmit={handleUpload}
            >
              <div className="agent-form-field">
                <label htmlFor="election-id">Election</label>
                <select
                  id="election-id"
                  name="election_id"
                  value={electionId}
                  onChange={(event) =>
                    setElectionId(event.target.value)
                  }
                  required
                  disabled={
                    electionsLoading ||
                    elections.length === 0 ||
                    !isAgentApproved ||
                    !isAccountActive
                  }
                >
                  <option value="">
                    {electionsLoading
                      ? "Loading elections..."
                      : "Select an election"}
                  </option>

                  {elections.map((election) => (
                    <option
                      key={election.id}
                      value={String(election.id)}
                    >
                      {election.name}
                      {election.election_date
                        ? ` — ${new Date(
                            `${election.election_date}T00:00:00`
                          ).toLocaleDateString()}`
                        : ""}
                    </option>
                  ))}
                </select>

                {electionsError && (
                  <small className="agent-field-error">
                    {electionsError}
                  </small>
                )}

                {!electionsLoading &&
                  !electionsError &&
                  elections.length === 0 && (
                    <small>
                      No elections are currently available.
                    </small>
                  )}

                {electionsError && (
                  <button
                    type="button"
                    className="agent-secondary-button"
                    onClick={() =>
                      loadElections(
                        localStorage.getItem("ballotLensToken")
                      )
                    }
                  >
                    Retry loading elections
                  </button>
                )}
              </div>

              <div className="agent-form-grid">
                <div className="agent-form-field">
                  <label htmlFor="polling-unit-name">
                    Polling-unit name
                  </label>
                  <input
                    id="polling-unit-name"
                    name="polling_unit_name"
                    type="text"
                    maxLength={200}
                    value={pollingUnitName}
                    onChange={(event) =>
                      setPollingUnitName(event.target.value)
                    }
                    placeholder="e.g. Community Primary School"
                    required
                    disabled={!isAgentApproved || !isAccountActive}
                  />
                </div>

                <div className="agent-form-field">
                  <label htmlFor="polling-unit-code">
                    Polling-unit ID / code
                  </label>
                  <input
                    id="polling-unit-code"
                    name="polling_unit_code"
                    type="text"
                    maxLength={100}
                    value={pollingUnitCode}
                    onChange={(event) =>
                      setPollingUnitCode(
                        event.target.value.toUpperCase()
                      )
                    }
                    placeholder="Enter the polling-unit code"
                    required
                    disabled={!isAgentApproved || !isAccountActive}
                  />
                </div>

                <div className="agent-form-field">
                  <label htmlFor="state-name">State</label>
                  <input
                    id="state-name"
                    name="state_name"
                    type="text"
                    maxLength={150}
                    value={stateName}
                    onChange={(event) =>
                      setStateName(event.target.value)
                    }
                    placeholder="e.g. Lagos"
                    required
                    disabled={!isAgentApproved || !isAccountActive}
                  />
                </div>

                <div className="agent-form-field">
                  <label htmlFor="lga-name">
                    Local Government Area (optional)
                  </label>
                  <input
                    id="lga-name"
                    name="lga_name"
                    type="text"
                    maxLength={150}
                    value={lgaName}
                    onChange={(event) =>
                      setLgaName(event.target.value)
                    }
                    placeholder="e.g. Ikeja"
                    disabled={!isAgentApproved || !isAccountActive}
                  />
                </div>

                <div className="agent-form-field">
                  <label htmlFor="ward-name">Ward (optional)</label>
                  <input
                    id="ward-name"
                    name="ward_name"
                    type="text"
                    maxLength={150}
                    value={wardName}
                    onChange={(event) =>
                      setWardName(event.target.value)
                    }
                    placeholder="Enter ward name"
                    disabled={!isAgentApproved || !isAccountActive}
                  />
                </div>
              </div>

              <div className="agent-notice agent-notice-warning" role="note">
                <strong>Before submitting</strong>
                <p>
                  Confirm that the election and polling-unit details
                  are correct. If the polling unit is missing from the
                  database, use the registration form directly below.
                </p>
              </div>

              <div className="agent-form-field">
                <label htmlFor="result-sheet-file">
                  Result-sheet image
                </label>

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
                      {resultFile
                        ? resultFile.name
                        : "Choose an image to upload"}
                    </strong>
                    <small>
                      {resultFile
                        ? `${(
                            resultFile.size /
                            (1024 * 1024)
                          ).toFixed(2)} MB`
                        : "Click to browse files on your device"}
                    </small>
                  </span>

                  <span className="agent-browse-button">
                    Browse files
                  </span>

                  <input
                    id="result-sheet-file"
                    name="resultSheet"
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    required
                    disabled={!isAgentApproved || !isAccountActive}
                  />
                </label>

                <small className="agent-upload-help">
                  Accepted formats: JPG, PNG, WEBP. Maximum file size: 5 MB.
                </small>
              </div>

              {uploadError && (
                <div
                  className="agent-notice agent-notice-error"
                  role="alert"
                >
                  <strong>Submission failed</strong>
                  <p>{uploadError}</p>
                </div>
              )}

              {uploadMessage && (
                <div
                  className="agent-notice agent-notice-success"
                  role="status"
                >
                  <strong>Submission update</strong>
                  <p>{uploadMessage}</p>
                </div>
              )}

              <button
                type="submit"
                className="agent-primary-button agent-upload-button"
                disabled={
                  uploading ||
                  !isAgentApproved ||
                  !isAccountActive ||
                  electionsLoading ||
                  elections.length === 0
                }
              >
                {uploading
                  ? "Submitting result sheet..."
                  : "Submit for review"}
                {!uploading && <span aria-hidden="true"> →</span>}
              </button>

              <p className="agent-form-footnote">
                <span aria-hidden="true">ⓘ</span>
                Uploading a result sheet does not automatically publish
                election results.
              </p>
            </form>
          </section>

          {/* 2. New polling-unit form: directly below result-sheet upload */}
          <section
            className="agent-panel agent-upload-panel"
            id="register-polling-unit"
          >
            <div className="agent-panel-title-row">
              <div className="agent-panel-icon">+</div>
              <div>
                <span className="agent-section-kicker">
                  POLLING UNIT REGISTRATION
                </span>
                <h2>Register a missing polling unit</h2>
                <p>
                  Can't find the polling unit for your election?
                  Submit its details here for administrator verification.
                  You do not need to upload a result sheet.
                </p>
              </div>
            </div>

            <div className="agent-notice agent-notice-warning" role="note">
              <strong>Check before registering</strong>
              <p>
                Use this form only if the polling unit does not already
                exist for the selected election. Existing records,
                including pending or rejected records, should be reviewed
                rather than submitted again.
              </p>
            </div>

            {!isAgentApproved && (
              <div
                className="agent-notice agent-notice-warning"
                role="status"
              >
                <strong>Approval required</strong>
                <p>
                  Your observer account must be approved before you
                  can register polling units.
                </p>
              </div>
            )}

            {!isAccountActive && (
              <div
                className="agent-notice agent-notice-warning"
                role="alert"
              >
                <strong>Account inactive</strong>
                <p>
                  Contact an administrator to reactivate your account.
                </p>
              </div>
            )}

            <form
              className="agent-upload-form"
              onSubmit={handleNewPollingUnitSubmit}
            >
              <div className="agent-form-field">
                <label htmlFor="new-pu-election">Election</label>
                <select
                  id="new-pu-election"
                  value={newPuElectionId}
                  onChange={(event) =>
                    setNewPuElectionId(event.target.value)
                  }
                  required
                  disabled={
                    electionsLoading ||
                    elections.length === 0 ||
                    !isAgentApproved ||
                    !isAccountActive ||
                    newPuSubmitting
                  }
                >
                  <option value="">
                    {electionsLoading
                      ? "Loading elections..."
                      : "Select an election"}
                  </option>

                  {elections.map((election) => (
                    <option
                      key={election.id}
                      value={String(election.id)}
                    >
                      {election.name}
                    </option>
                  ))}
                </select>

                {electionsError && (
                  <small className="agent-field-error">
                    {electionsError}
                  </small>
                )}
              </div>

              <div className="agent-form-grid">
                <div className="agent-form-field">
                  <label htmlFor="new-pu-name">Polling-unit name</label>
                  <input
                    id="new-pu-name"
                    value={newPuName}
                    onChange={(event) =>
                      setNewPuName(event.target.value)
                    }
                    maxLength={200}
                    placeholder="e.g. Community Primary School"
                    required
                    disabled={
                      !isAgentApproved ||
                      !isAccountActive ||
                      newPuSubmitting
                    }
                  />
                </div>

                <div className="agent-form-field">
                  <label htmlFor="new-pu-code">
                    Official polling-unit code
                  </label>
                  <input
                    id="new-pu-code"
                    value={newPuCode}
                    onChange={(event) =>
                      setNewPuCode(event.target.value.toUpperCase())
                    }
                    maxLength={100}
                    placeholder="Enter the official unit code"
                    required
                    disabled={
                      !isAgentApproved ||
                      !isAccountActive ||
                      newPuSubmitting
                    }
                  />
                </div>

                <div className="agent-form-field">
                  <label htmlFor="new-pu-state">State</label>
                  <input
                    id="new-pu-state"
                    value={newPuState}
                    onChange={(event) =>
                      setNewPuState(event.target.value)
                    }
                    maxLength={150}
                    placeholder="e.g. Lagos"
                    required
                    disabled={
                      !isAgentApproved ||
                      !isAccountActive ||
                      newPuSubmitting
                    }
                  />
                </div>

                <div className="agent-form-field">
                  <label htmlFor="new-pu-lga">
                    Local Government Area (optional)
                  </label>
                  <input
                    id="new-pu-lga"
                    value={newPuLga}
                    onChange={(event) =>
                      setNewPuLga(event.target.value)
                    }
                    maxLength={150}
                    placeholder="e.g. Ikeja"
                    disabled={
                      !isAgentApproved ||
                      !isAccountActive ||
                      newPuSubmitting
                    }
                  />
                </div>

                <div className="agent-form-field">
                  <label htmlFor="new-pu-ward">
                    Ward (optional)
                  </label>
                  <input
                    id="new-pu-ward"
                    value={newPuWard}
                    onChange={(event) =>
                      setNewPuWard(event.target.value)
                    }
                    maxLength={150}
                    placeholder="Enter ward name"
                    disabled={
                      !isAgentApproved ||
                      !isAccountActive ||
                      newPuSubmitting
                    }
                  />
                </div>
              </div>

              {newPuError && (
                <div
                  className="agent-notice agent-notice-error"
                  role="alert"
                >
                  <strong>Polling unit not registered</strong>
                  <p>{newPuError}</p>
                </div>
              )}

              {newPuMessage && (
                <div
                  className="agent-notice agent-notice-success"
                  role="status"
                >
                  <strong>Polling-unit submission received</strong>
                  <p>{newPuMessage}</p>
                </div>
              )}

              <button
                type="submit"
                className="agent-primary-button agent-upload-button"
                disabled={
                  newPuSubmitting ||
                  !isAgentApproved ||
                  !isAccountActive ||
                  electionsLoading ||
                  elections.length === 0
                }
              >
                {newPuSubmitting
                  ? "Registering polling unit..."
                  : "Submit polling unit for review"}
              </button>

              <p className="agent-form-footnote">
                New polling units remain pending until reviewed by an
                administrator. This form does not submit result sheets
                or publish election results.
              </p>
            </form>
          </section>

          {/* 3. Existing result-sheet history */}
          <section className="agent-panel agent-history-panel">
            <div className="agent-history-heading">
              <div>
                <span className="agent-section-kicker">
                  TRACK YOUR EVIDENCE
                </span>
                <h2>Recent submissions</h2>
                <p>
                  Review your result-sheet uploads and their latest status.
                </p>
              </div>

              <span className="agent-history-count">
                {submittedSheets.length} total
              </span>
            </div>

            {historyLoading ? (
              <div className="agent-empty-state">
                <span
                  className="agent-loading-spinner"
                  aria-hidden="true"
                />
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
                    loadHistory(
                      localStorage.getItem("ballotLensToken")
                    )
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
                  Your result sheets will appear here with their review
                  status and any available reviewer feedback.
                </p>
                <a
                  href="#agent-upload"
                  className="agent-secondary-button"
                >
                  Submit your first result sheet
                </a>
              </div>
            ) : (
              <div className="agent-submission-list">
                {submittedSheets.map((sheet) => (
                  <article
                    className="agent-submission-item"
                    key={sheet.id}
                  >
                    <div className="agent-submission-file-icon">▤</div>

                    <div className="agent-submission-details">
                      <strong className="agent-submission-title">
                        {sheet.original_filename ||
                          `Result sheet #${sheet.id}`}
                      </strong>

                      <p>
                        <span className="agent-detail-label">
                          Election
                        </span>
                        {sheet.election_name ||
                          `Election #${sheet.election_id}`}
                      </p>

                      <p>
                        <span className="agent-detail-label">
                          Polling unit
                        </span>
                        {sheet.polling_unit_name ||
                          `Polling Unit #${sheet.polling_unit_id}`}
                        {sheet.polling_unit_code
                          ? ` (${sheet.polling_unit_code})`
                          : ""}
                      </p>

                      {(sheet.state_name || sheet.lga_name) && (
                        <p>
                          <span className="agent-detail-label">
                            Location
                          </span>
                          {[sheet.lga_name, sheet.state_name]
                            .filter(Boolean)
                            .join(", ")}
                        </p>
                      )}

                      {sheet.polling_unit_verification_status && (
                        <p>
                          <span className="agent-detail-label">
                            Polling-unit review
                          </span>
                          {formatStatus(
                            sheet.polling_unit_verification_status
                          )}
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

        {/* Dashboard sidebar */}
        <aside className="agent-sidebar">
          <section className="agent-panel agent-quick-links">
            <span className="agent-section-kicker">
              EXPLORE BALLOTLENS
            </span>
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
            <span className="agent-section-kicker">
              OUR COMMITMENT
            </span>
            <h3>Evidence before conclusions.</h3>
            <p>
              BallotLens supports election transparency through
              documented evidence, independent review, and
              accountable reporting.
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
              <strong>{user.organisation_name || "Not provided"}</strong>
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
              <strong
                className={
                  isAccountActive ? "account-active" : "account-inactive"
                }
              >
                {isAccountActive ? "Active" : "Inactive"}
              </strong>
            </div>
          </section>
        </aside>
      </section>

      {/* Footer */}
      <footer className="agent-dashboard-footer">
        <span>
          © {new Date().getFullYear()} BallotLens International
        </span>
        <span>Elections. Evidence. Accountability.</span>
        <Link to="/methodology">Review methodology</Link>
      </footer>
    </main>
  );
}
