import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../styles/admin-dashboard.css";
import "../styles/admin-result-sheets.css";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5001/api"
).replace(/\/+$/, "");

const buttonStyle = {
  padding: "8px 12px",
  border: "none",
  borderRadius: "6px",
  cursor: "pointer",
  color: "#fff",
};

const greenButton = {
  ...buttonStyle,
  background: "#176534",
};

const redButton = {
  ...buttonStyle,
  background: "#b42318",
};

const neutralButton = {
  ...buttonStyle,
  background: "#fff",
  color: "#1e293b",
  border: "1px solid #cbd5e1",
};

function formatDate(date) {
  if (!date) return "Not available";

  const parsed = new Date(date);

  return Number.isNaN(parsed.getTime())
    ? "Not available"
    : parsed.toLocaleString();
}

export default function AdminResultSheets() {
  const navigate = useNavigate();

  const [sheets, setSheets] = useState([]);
  const [pollingUnits, setPollingUnits] = useState([]);

  const [loading, setLoading] = useState(true);
  const [pollingUnitsLoading, setPollingUnitsLoading] = useState(true);

  const [error, setError] = useState("");
  const [pollingUnitsError, setPollingUnitsError] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");

  const [filter, setFilter] = useState("all");
  const [reviewingId, setReviewingId] = useState(null);
  const [pollingUnitActionId, setPollingUnitActionId] = useState(null);

  const [previewSheet, setPreviewSheet] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState("");
  const [previewingId, setPreviewingId] = useState(null);

  const getToken = () => localStorage.getItem("ballotLensToken");

  const handleUnauthorized = () => {
    localStorage.removeItem("ballotLensToken");
    localStorage.removeItem("ballotLensUser");
    navigate("/admin/login", { replace: true });
  };

  const loadSheets = useCallback(async () => {
    const token = getToken();
    const savedUser = localStorage.getItem("ballotLensUser");

    if (!token || !savedUser) {
      navigate("/admin/login", { replace: true });
      return;
    }

    try {
      const user = JSON.parse(savedUser);

      if (user.role !== "admin") {
        navigate("/observer/login", { replace: true });
        return;
      }

      setLoading(true);
      setError("");

      const response = await fetch(
        `${API_URL}/result-sheets/admin/all`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to load result-sheet submissions."
        );
      }

      setSheets(
        data.resultSheets ||
          data.sheets ||
          data.results ||
          []
      );
    } catch (err) {
      setError(err.message || "Unable to load result sheets.");
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  const loadPollingUnits = useCallback(async () => {
    const token = getToken();
    const savedUser = localStorage.getItem("ballotLensUser");

    if (!token || !savedUser) {
      navigate("/admin/login", { replace: true });
      return;
    }

    try {
      const user = JSON.parse(savedUser);

      if (user.role !== "admin") {
        navigate("/observer/login", { replace: true });
        return;
      }

      setPollingUnitsLoading(true);
      setPollingUnitsError("");

      const response = await fetch(
        `${API_URL}/result-sheets/admin/polling-units`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to load pending polling units."
        );
      }

      setPollingUnits(
        data.pollingUnits ||
          data.polling_units ||
          data.units ||
          data.results ||
          []
      );
    } catch (err) {
      setPollingUnitsError(
        err.message || "Unable to load pending polling units."
      );
    } finally {
      setPollingUnitsLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadSheets();
    loadPollingUnits();
  }, [loadSheets, loadPollingUnits]);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  // Review a polling unit.
  const reviewPollingUnit = async (
    unit,
    status,
    reviewerNotes = ""
  ) => {
    const token = getToken();

    if (!token) {
      navigate("/admin/login", { replace: true });
      return;
    }

    setPollingUnitActionId(unit.id);
    setActionError("");
    setActionSuccess("");

    try {
      const response = await fetch(
        `${API_URL}/result-sheets/admin/polling-units/${unit.id}/review`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            status,
            reviewer_notes: reviewerNotes.trim(),
          }),
        }
      );

      const data = await response.json();

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!response.ok) {
        throw new Error(
          data.message || `Unable to ${status} this polling unit.`
        );
      }

      setActionSuccess(
        data.message || `Polling unit ${status} successfully.`
      );

      await Promise.all([
        loadPollingUnits(),
        loadSheets(),
      ]);
    } catch (err) {
      setActionError(
        err.message || "Unable to review this polling unit."
      );
    } finally {
      setPollingUnitActionId(null);
    }
  };

  const handleApprovePollingUnit = (unit) => {
    const name =
      unit.polling_unit_name ||
      unit.name ||
      `Polling unit #${unit.id}`;

    const confirmed = window.confirm(
      `Verify polling unit "${name}"?\n\nConfirm the official polling-unit code and location against a reliable source before approving.`
    );

    if (!confirmed) return;

    const notes = window.prompt(
      "Enter verification notes (optional):",
      "Official polling-unit details checked."
    );

    if (notes === null) return;

    reviewPollingUnit(unit, "verified", notes);
  };

  const handleRejectPollingUnit = (unit) => {
    const name =
      unit.polling_unit_name ||
      unit.name ||
      `Polling unit #${unit.id}`;

    const reason = window.prompt(
      `Enter the reason for rejecting "${name}":`
    );

    if (reason === null) return;

    if (!reason.trim()) {
      setActionError(
        "A rejection reason is required before rejecting a polling unit."
      );
      return;
    }

    const confirmed = window.confirm(
      `Reject this polling unit?\n\nReason: ${reason.trim()}`
    );

    if (!confirmed) return;

    reviewPollingUnit(unit, "rejected", reason.trim());
  };

  // Securely load evidence using the authenticated API endpoint.
  const handleViewEvidence = async (sheet) => {
    const token = getToken();

    if (!token) {
      navigate("/admin/login", { replace: true });
      return;
    }

    setPreviewSheet(sheet);
    setPreviewUrl("");
    setPreviewError("");
    setPreviewLoading(true);
    setPreviewingId(sheet.id);

    try {
      const response = await fetch(
        `${API_URL}/result-sheets/admin/${sheet.id}/evidence`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!response.ok) {
        let message = "Unable to load this evidence image.";

        try {
          const data = await response.json();
          message = data.message || message;
        } catch {
          // The server may return a non-JSON error.
        }

        throw new Error(message);
      }

      const contentType =
        response.headers.get("content-type") || "";

      if (!contentType.startsWith("image/")) {
        throw new Error(
          "The server did not return an image. Check the evidence endpoint."
        );
      }

      const imageBlob = await response.blob();
      const objectUrl = URL.createObjectURL(imageBlob);

      setPreviewUrl(objectUrl);
    } catch (err) {
      setPreviewError(
        err.message || "An error occurred while loading evidence."
      );
    } finally {
      setPreviewLoading(false);
      setPreviewingId(null);
    }
  };

  const closeEvidencePreview = () => {
    setPreviewSheet(null);
    setPreviewUrl("");
    setPreviewError("");
    setPreviewLoading(false);
  };

  // Review an existing result sheet.
  const reviewResultSheet = async (
    sheetId,
    status,
    reviewerNotes = ""
  ) => {
    const token = getToken();

    if (!token) {
      navigate("/admin/login", { replace: true });
      return;
    }

    setReviewingId(sheetId);
    setActionError("");
    setActionSuccess("");

    try {
      const response = await fetch(
        `${API_URL}/result-sheets/admin/${sheetId}/review`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            status,
            reviewer_notes: reviewerNotes.trim(),
          }),
        }
      );

      const data = await response.json();

      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      if (!response.ok) {
        const debugInfo = data.debug
          ? JSON.stringify(data.debug, null, 2)
          : "";

        throw new Error(
          `${data.message || "Unable to review this result sheet."}${
            debugInfo
              ? `\n\nDatabase details:\n${debugInfo}`
              : ""
          }`
        );
      }

      setActionSuccess(
        data.message || `Result sheet ${status} successfully.`
      );

      await loadSheets();
    } catch (err) {
      setActionError(
        err.message || "Something went wrong while reviewing."
      );
    } finally {
      setReviewingId(null);
    }
  };

  const handleApprove = (sheet) => {
    const confirmed = window.confirm(
      `Verify result sheet #${sheet.id}?\n\nOnly verify after inspecting the evidence. This will not publish the results.`
    );

    if (!confirmed) return;

    const notes = window.prompt(
      "Enter verification notes (optional):",
      "Evidence reviewed by administrator."
    );

    if (notes === null) return;

    reviewResultSheet(sheet.id, "verified", notes);
  };

  const handleReject = (sheet) => {
    const reason = window.prompt(
      `Enter the reason for rejecting result sheet #${sheet.id}:`
    );

    if (reason === null) return;

    if (!reason.trim()) {
      setActionError(
        "A rejection reason is required before rejecting a result sheet."
      );
      return;
    }

    const confirmed = window.confirm(
      `Reject result sheet #${sheet.id}?\n\nReason: ${reason.trim()}`
    );

    if (!confirmed) return;

    reviewResultSheet(sheet.id, "rejected", reason.trim());
  };

  const filteredSheets =
    filter === "all"
      ? sheets
      : sheets.filter(
          (sheet) =>
            String(sheet.status || "").toLowerCase() === filter
        );

  const statusClass = (status) =>
    `admin-sheet-status status-${String(status || "unknown")
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, "-")}`;

  const canReview = (status) =>
    ["submitted", "pending", "under_review"].includes(
      String(status || "").toLowerCase()
    );

  const pendingSheetCount = sheets.filter((sheet) =>
    ["submitted", "pending"].includes(
      String(sheet.status || "").toLowerCase()
    )
  ).length;

  const publishedCount = sheets.filter(
    (sheet) =>
      String(sheet.status || "").toLowerCase() === "published"
  ).length;

  return (
    <div className="admin-dashboard">
      <aside className="admin-sidebar">
        <Link to="/admin/dashboard" className="admin-brand">
          <span className="admin-brand-icon">B</span>
          <span>
            <strong>ElectraWatch</strong>
            <small>ADMINISTRATION</small>
          </span>
        </Link>

        <div className="admin-sidebar-label">WORKSPACE</div>

        <nav className="admin-navigation">
          <Link to="/admin/dashboard" className="admin-nav-link">
            <span>▦</span> Dashboard
          </Link>

          <Link to="/admin/agents" className="admin-nav-link">
            <span>♙</span> Agents
          </Link>

          <Link
            to="/admin/result-sheets"
            className="admin-nav-link active"
          >
            <span>▤</span> Result Sheets
          </Link>

          <Link to="/admin/elections" className="admin-nav-link">
            <span>◉</span> Elections
          </Link>

          <Link
            to="/admin/polling-units"
            className="admin-nav-link"
          >
            <span>⌖</span> Polling Units
          </Link>

          <Link
            to="/admin/candidates"
            className="admin-nav-link"
          >
            <span>♧</span> Candidates & Parties
          </Link>

          <Link to="/admin/results" className="admin-nav-link">
            <span>▥</span> Published Results
          </Link>
        </nav>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div>
            <span className="admin-eyebrow">
              ELECTRAWATCH CONTROL CENTRE
            </span>
            <h1>Result Sheet Review</h1>
          </div>

          <button
            type="button"
            className="admin-logout-button"
            onClick={() => {
              localStorage.removeItem("ballotLensToken");
              localStorage.removeItem("ballotLensUser");
              navigate("/admin/login", { replace: true });
            }}
          >
            Log Out
          </button>
        </header>

        {/* Shared action messages */}
        {actionSuccess && (
          <div
            className="admin-sheets-success"
            role="status"
            style={{
              margin: "16px 0",
              padding: "12px 16px",
              borderRadius: "8px",
              background: "#e8f7ed",
              color: "#176534",
            }}
          >
            {actionSuccess}
          </div>
        )}

        {actionError && (
          <div
            className="admin-sheets-error"
            role="alert"
            style={{ margin: "16px 0" }}
          >
            <p style={{ whiteSpace: "pre-wrap" }}>{actionError}</p>
            <button
              type="button"
              onClick={() => setActionError("")}
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Pending polling-unit review */}
        <section
          className="admin-sheets-panel"
          style={{ marginBottom: "28px" }}
        >
          <div
            className="admin-sheets-toolbar"
            style={{
              padding: "20px",
              display: "flex",
              justifyContent: "space-between",
              gap: "16px",
              flexWrap: "wrap",
            }}
          >
            <div>
              <h2>Pending Polling Units</h2>
              <p>
                Verify the official polling-unit details before
                allowing associated result sheets to be published.
              </p>
            </div>

            <button
              type="button"
              className="admin-refresh-button"
              onClick={loadPollingUnits}
              disabled={
                pollingUnitsLoading ||
                pollingUnitActionId !== null
              }
            >
              {pollingUnitsLoading ? "Loading..." : "↻ Refresh"}
            </button>
          </div>

          {pollingUnitsError && (
            <div
              className="admin-sheets-error"
              role="alert"
              style={{ margin: "16px" }}
            >
              <p>{pollingUnitsError}</p>
              <button type="button" onClick={loadPollingUnits}>
                Try again
              </button>
            </div>
          )}

          {pollingUnitsLoading ? (
            <div className="admin-sheets-empty">
              Loading pending polling units...
            </div>
          ) : pollingUnitsError ? null : pollingUnits.length === 0 ? (
            <div className="admin-sheets-empty">
              <span>✓</span>
              <h3>No pending polling units</h3>
              <p>
                Newly submitted polling units will appear here
                for administrative verification.
              </p>
            </div>
          ) : (
            <div className="admin-sheets-table-wrap">
              <table className="admin-sheets-table">
                <thead>
                  <tr>
                    <th>Polling Unit</th>
                    <th>Election</th>
                    <th>Location</th>
                    <th>Submitted By</th>
                    <th>Submitted</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {pollingUnits.map((unit) => {
                    const isProcessing =
                      pollingUnitActionId === unit.id;

                    const unitName =
                      unit.polling_unit_name ||
                      unit.name ||
                      `Polling unit #${unit.id}`;

                    const unitCode =
                      unit.polling_unit_code ||
                      unit.polling_unit_id ||
                      unit.code ||
                      "Code unavailable";

                    const location = [
                      unit.ward_name,
                      unit.lga_name,
                      unit.state_name,
                    ]
                      .filter(Boolean)
                      .join(", ");

                    return (
                      <tr key={unit.id}>
                        <td>
                          <strong>{unitName}</strong>
                          <small>
                            Official code: {unitCode}
                          </small>
                          <small>Record #{unit.id}</small>
                        </td>

                        <td>
                          {unit.election_name ||
                            `Election #${unit.election_id}`}
                        </td>

                        <td>
                          {location || "Location unavailable"}
                        </td>

                        <td>
                          {unit.submitted_by_name ||
                            unit.agent_name ||
                            unit.full_name ||
                            (unit.submitted_by
                              ? `Agent #${unit.submitted_by}`
                              : "Not available")}
                        </td>

                        <td>
                          {formatDate(
                            unit.created_at ||
                              unit.submitted_at
                          )}
                        </td>

                        <td>
                          <div
                            style={{
                              display: "flex",
                              gap: "8px",
                              flexWrap: "wrap",
                              alignItems: "center",
                            }}
                          >
                            <button
                              type="button"
                              style={greenButton}
                              disabled={
                                isProcessing ||
                                pollingUnitActionId !== null
                              }
                              onClick={() =>
                                handleApprovePollingUnit(unit)
                              }
                            >
                              {isProcessing
                                ? "Processing..."
                                : "Approve"}
                            </button>

                            <button
                              type="button"
                              style={redButton}
                              disabled={
                                isProcessing ||
                                pollingUnitActionId !== null
                              }
                              onClick={() =>
                                handleRejectPollingUnit(unit)
                              }
                            >
                              Reject
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <p
            style={{
              padding: "0 20px 18px",
              color: "#64748b",
              fontSize: "13px",
            }}
          >
            Approval verifies the polling-unit record. It does not
            independently verify or publish the associated result sheet.
          </p>
        </section>

        {/* Result-sheet overview */}
        <section className="admin-sheets-intro">
          <div>
            <h2>Submitted Evidence</h2>
            <p>
              Inspect uploaded evidence before approving or rejecting
              a result sheet.
            </p>
          </div>

          <button
            type="button"
            className="admin-refresh-button"
            onClick={loadSheets}
            disabled={loading || reviewingId !== null}
          >
            {loading ? "Loading..." : "↻ Refresh"}
          </button>
        </section>

        <section className="admin-sheets-summary">
          <div>
            <span>Total submissions</span>
            <strong>{sheets.length}</strong>
          </div>

          <div>
            <span>Submitted / pending</span>
            <strong>{pendingSheetCount}</strong>
          </div>

          <div>
            <span>Published</span>
            <strong>{publishedCount}</strong>
          </div>
        </section>

        {/* Result-sheet table */}
        <section className="admin-sheets-panel">
          <div className="admin-sheets-toolbar">
            <div>
              <h2>All Submissions</h2>
              <p>Filter submissions by their current status.</p>
            </div>

            <select
              aria-label="Filter result sheets by status"
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
            >
              <option value="all">All statuses</option>
              <option value="submitted">Submitted</option>
              <option value="pending">Pending</option>
              <option value="under_review">Under review</option>
              <option value="verified">Verified</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="published">Published</option>
            </select>
          </div>

          {error && (
            <div className="admin-sheets-error" role="alert">
              <p>{error}</p>
              <button type="button" onClick={loadSheets}>
                Try again
              </button>
            </div>
          )}

          {loading ? (
            <div className="admin-sheets-empty">
              Loading result-sheet submissions...
            </div>
          ) : !error && filteredSheets.length === 0 ? (
            <div className="admin-sheets-empty">
              <span>📂</span>
              <h3>No submissions found</h3>
              <p>
                No result sheets match this filter, or no submissions
                have been uploaded yet.
              </p>
            </div>
          ) : (
            !error && (
              <div className="admin-sheets-table-wrap">
                <table className="admin-sheets-table">
                  <thead>
                    <tr>
                      <th>Submission</th>
                      <th>Election</th>
                      <th>Polling Unit</th>
                      <th>Submitted</th>
                      <th>Status</th>
                      <th>Review Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredSheets.map((sheet) => {
                      const reviewable = canReview(sheet.status);
                      const isReviewing = reviewingId === sheet.id;

                      return (
                        <tr key={sheet.id}>
                          <td>
                            <strong>
                              {sheet.original_filename ||
                                `Result sheet #${sheet.id}`}
                            </strong>
                            <small>Reference #{sheet.id}</small>
                          </td>

                          <td>
                            {sheet.election_name ||
                              `Election #${sheet.election_id}`}
                          </td>

                          <td>
                            <strong>
                              {sheet.polling_unit_name ||
                                sheet.polling_unit_code ||
                                `Polling unit #${sheet.polling_unit_id}`}
                            </strong>
                            <small>
                              {[
                                sheet.ward_name,
                                sheet.lga_name,
                                sheet.state_name,
                              ]
                                .filter(Boolean)
                                .join(", ") || "Location unavailable"}
                            </small>
                          </td>

                          <td>{formatDate(sheet.uploaded_at)}</td>

                          <td>
                            <span className={statusClass(sheet.status)}>
                              {String(
                                sheet.status || "unknown"
                              ).replace(/_/g, " ")}
                            </span>
                          </td>

                          <td>
                            <div
                              style={{
                                display: "flex",
                                gap: "8px",
                                flexWrap: "wrap",
                                alignItems: "center",
                              }}
                            >
                              <button
                                type="button"
                                style={neutralButton}
                                disabled={
                                  previewLoading ||
                                  reviewingId !== null
                                }
                                onClick={() =>
                                  handleViewEvidence(sheet)
                                }
                              >
                                {previewingId === sheet.id
                                  ? "Loading evidence..."
                                  : "View Evidence"}
                              </button>

                              {reviewable ? (
                                <>
                                  <button
                                    type="button"
                                    style={greenButton}
                                    disabled={
                                      reviewingId !== null ||
                                      loading ||
                                      previewLoading
                                    }
                                    onClick={() => handleApprove(sheet)}
                                  >
                                    {isReviewing
                                      ? "Processing..."
                                      : "Verify"}
                                  </button>

                                  <button
                                    type="button"
                                    style={redButton}
                                    disabled={
                                      reviewingId !== null ||
                                      loading ||
                                      previewLoading
                                    }
                                    onClick={() => handleReject(sheet)}
                                  >
                                    Reject
                                  </button>
                                </>
                              ) : (
                                <span>No review action</span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )
          )}
        </section>

        <p className="admin-sheets-footnote">
          A submitted sheet is evidence for review, not a verified
          election result. Evidence must be inspected and verified
          before publication. A polling unit must also be verified
          before its result sheet can be published.
        </p>
      </main>

      {/* Secure evidence preview modal */}
      {previewSheet && (
        <div
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              closeEvidencePreview();
            }
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              closeEvidencePreview();
            }
          }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            background: "rgba(10, 20, 35, 0.82)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="evidence-preview-title"
            style={{
              width: "min(100%, 1000px)",
              maxHeight: "92vh",
              overflowY: "auto",
              background: "#fff",
              color: "#172033",
              borderRadius: "14px",
              padding: "20px",
              boxShadow: "0 20px 70px rgba(0,0,0,0.3)",
            }}
          >
            <header
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-start",
                gap: "16px",
                marginBottom: "18px",
              }}
            >
              <div>
                <h2
                  id="evidence-preview-title"
                  style={{ margin: "0 0 6px" }}
                >
                  Result Sheet Evidence
                </h2>

                <p style={{ margin: 0, overflowWrap: "anywhere" }}>
                  {previewSheet.original_filename ||
                    `Result sheet #${previewSheet.id}`}
                  {" · "}Reference #{previewSheet.id}
                </p>
              </div>

              <button
                type="button"
                onClick={closeEvidencePreview}
                aria-label="Close evidence preview"
                style={{
                  border: "none",
                  background: "#edf1f5",
                  borderRadius: "8px",
                  padding: "8px 12px",
                  cursor: "pointer",
                  fontSize: "18px",
                }}
              >
                ✕
              </button>
            </header>

            {previewLoading && (
              <div
                role="status"
                style={{
                  padding: "48px 16px",
                  textAlign: "center",
                }}
              >
                Loading secure evidence preview...
              </div>
            )}

            {previewError && (
              <div
                role="alert"
                style={{
                  padding: "16px",
                  borderRadius: "8px",
                  background: "#fef2f2",
                  color: "#991b1b",
                  whiteSpace: "pre-wrap",
                }}
              >
                <strong>Evidence could not be loaded.</strong>
                <p>{previewError}</p>

                <button
                  type="button"
                  onClick={() => handleViewEvidence(previewSheet)}
                  style={redButton}
                >
                  Try again
                </button>
              </div>
            )}

            {previewUrl && !previewLoading && (
              <img
                src={previewUrl}
                alt={`Evidence for result sheet ${previewSheet.id}`}
                style={{
                  display: "block",
                  width: "100%",
                  maxHeight: "68vh",
                  objectFit: "contain",
                  background: "#f1f5f9",
                  borderRadius: "8px",
                }}
              />
            )}

            <footer
              style={{
                marginTop: "18px",
                paddingTop: "14px",
                borderTop: "1px solid #e2e8f0",
                fontSize: "13px",
                color: "#64748b",
              }}
            >
              This evidence is restricted to authorized administrators.
              Inspect the original document before making a review decision.
            </footer>
          </section>
        </div>
      )}
    </div>
  );
}