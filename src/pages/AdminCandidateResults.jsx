
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../styles/admin-candidate-results.css";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5001/api"
).replace(/\/+$/, "");

const initialForm = {
  result_sheet_id: "",
  candidate_id: "",
  votes_count: "",
  source_description: "",
};

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString();
}

function StatusBadge({ status }) {
  const normalized = String(status || "unknown")
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "");

  return (
    <span className={`acr-status acr-status--${normalized}`}>
      {String(status || "Unknown").replaceAll("_", " ")}
    </span>
  );
}

export default function AdminCandidateResults() {
  const navigate = useNavigate();
  const token = localStorage.getItem("ballotLensToken");

  const [sheets, setSheets] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [records, setRecords] = useState([]);
  const [form, setForm] = useState(initialForm);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [reviewingId, setReviewingId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");

  const apiRequest = useCallback(
    async (path, options = {}) => {
      const response = await fetch(`${API_URL}${path}`, {
        ...options,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(options.body
            ? { "Content-Type": "application/json" }
            : {}),
          ...options.headers,
        },
      });

      const data = await response.json().catch(() => ({}));

      if (response.status === 401 || response.status === 403) {
        throw new Error(
          response.status === 401
            ? "Your session has expired. Please log in again."
            : "Administrator access is required."
        );
      }

      if (!response.ok) {
        throw new Error(
          data.message || "The request could not be completed."
        );
      }

      return data;
    },
    [token]
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [sheetData, candidateData, recordData] =
        await Promise.all([
          apiRequest("/result-sheets/admin/all"),
          apiRequest("/admin/candidates"),
          apiRequest("/admin/candidate-results"),
        ]);

      const allSheets = sheetData.resultSheets || [];

      setSheets(allSheets);
      setCandidates(candidateData.candidates || []);
      setRecords(recordData.results || []);

      setForm((current) => {
        const currentSheet = allSheets.find(
          (sheet) =>
            String(sheet.id) === current.result_sheet_id &&
            sheet.status === "verified" &&
            sheet.polling_unit_verification_status === "verified"
        );

        const firstEligibleSheet = allSheets.find(
          (sheet) =>
            sheet.status === "verified" &&
            sheet.polling_unit_verification_status === "verified"
        );

        return {
          ...current,
          result_sheet_id: currentSheet
            ? current.result_sheet_id
            : firstEligibleSheet
              ? String(firstEligibleSheet.id)
              : "",
          candidate_id: currentSheet
            ? current.candidate_id
            : "",
        };
      });
    } catch (err) {
      setError(err.message || "Unable to load candidate results.");

      if (
        err.message.includes("session has expired") ||
        err.message.includes("Administrator access")
      ) {
        navigate("/admin/login");
      }
    } finally {
      setLoading(false);
    }
  }, [apiRequest, navigate]);

  useEffect(() => {
    if (!token) {
      navigate("/admin/login");
      return;
    }

    loadData();
  }, [token, navigate, loadData]);

  const eligibleSheets = useMemo(
    () =>
      sheets.filter(
        (sheet) =>
          sheet.status === "verified" &&
          sheet.polling_unit_verification_status === "verified"
      ),
    [sheets]
  );

  const selectedSheet = useMemo(
    () =>
      sheets.find(
        (sheet) => String(sheet.id) === form.result_sheet_id
      ) || null,
    [sheets, form.result_sheet_id]
  );

  const electionCandidates = useMemo(() => {
    if (!selectedSheet) return [];

    return candidates.filter(
      (candidate) =>
        String(candidate.election_id) ===
        String(selectedSheet.election_id)
    );
  }, [candidates, selectedSheet]);

  const existingCandidateIds = useMemo(
    () =>
      new Set(
        records
          .filter(
            (record) =>
              String(record.result_sheet_id) ===
              form.result_sheet_id
          )
          .map((record) => String(record.candidate_id))
      ),
    [records, form.result_sheet_id]
  );

  const filteredRecords = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return records;

    return records.filter((record) =>
      [
        record.candidate_name,
        record.election_name,
        record.polling_unit_name,
        record.polling_unit_code,
        record.original_filename,
        record.source_description,
        record.verification_status,
        record.result_sheet_status,
        record.id,
      ]
        .filter(Boolean)
        .some((value) =>
          String(value).toLowerCase().includes(query)
        )
    );
  }, [records, search]);

  const pendingCount = records.filter(
    (record) => record.verification_status === "pending"
  ).length;

  const verifiedCount = records.filter(
    (record) => record.verification_status === "verified"
  ).length;

  const publishedSheets = new Set(
    sheets
      .filter((sheet) => sheet.status === "published")
      .map((sheet) => String(sheet.id))
  );

  async function saveVote(event) {
    event.preventDefault();
    setError("");
    setNotice("");

    if (!selectedSheet) {
      setError("Select a verified result sheet and polling unit.");
      return;
    }

    if (!form.candidate_id) {
      setError("Select a candidate.");
      return;
    }

    if (
      !/^\d+$/.test(String(form.votes_count)) ||
      !Number.isSafeInteger(Number(form.votes_count))
    ) {
      setError("Enter a valid non-negative whole-number vote count.");
      return;
    }

    if (existingCandidateIds.has(String(form.candidate_id))) {
      setError(
        "A vote record for this candidate and sheet already exists. Check the records below."
      );
      return;
    }

    setSaving(true);

    try {
      const result = await apiRequest("/admin/candidate-results", {
        method: "POST",
        body: JSON.stringify({
          candidate_id: Number(form.candidate_id),
          polling_unit_id: Number(selectedSheet.polling_unit_id),
          result_sheet_id: Number(selectedSheet.id),
          votes_count: Number(form.votes_count),
          source_description: form.source_description.trim(),
        }),
      });

      setNotice(
        result.message ||
          "Vote record saved. It still requires verification."
      );

      setForm((current) => ({
        ...current,
        candidate_id: "",
        votes_count: "",
        source_description: "",
      }));

      await loadData();
    } catch (err) {
      setError(err.message || "Unable to record candidate votes.");
    } finally {
      setSaving(false);
    }
  }

  async function reviewVote(record, status) {
    setError("");
    setNotice("");

    if (
      status === "rejected" &&
      !window.confirm(
        "Reject this vote record?\n\nThe current backend does not provide a correction or deletion endpoint for rejected records. A rejected record will prevent its result sheet from being published until the record is corrected through an approved administrative process."
      )
    ) {
      return;
    }

    if (
      status === "verified" &&
      !window.confirm(
        `Verify ${record.votes_count} votes for ${record.candidate_name}? Confirm that the count matches the uploaded evidence.`
      )
    ) {
      return;
    }

    setReviewingId(record.id);

    try {
      const result = await apiRequest(
        `/admin/candidate-results/${record.id}/verification`,
        {
          method: "PATCH",
          body: JSON.stringify({
            verification_status: status,
          }),
        }
      );

      setNotice(result.message || "Vote record review completed.");
      await loadData();
    } catch (err) {
      setError(err.message || "Unable to review the vote record.");
    } finally {
      setReviewingId(null);
    }
  }

  if (!token) return null;

  return (
    <div className="acr-layout">
      <aside className="acr-sidebar">
        <Link to="/admin/dashboard" className="acr-brand">
          <span className="acr-brand-mark">B</span>
          <span>
            <strong>ElectraWatch</strong>
            <small>ADMINISTRATION</small>
          </span>
        </Link>

        <p className="acr-nav-label">WORKSPACE</p>

        <nav className="acr-nav">
          <Link to="/admin/dashboard">▦ Dashboard</Link>
          <Link to="/admin/agents">♙ Agent Management</Link>
          <Link to="/admin/result-sheets">▤ Evidence Review</Link>
          <Link to="/admin/elections">◉ Elections</Link>
          <Link to="/admin/polling-units">⌖ Polling Units</Link>
          <Link to="/admin/candidates">♟ Candidates &amp; Parties</Link>
          <Link to="/admin/candidate-results" className="active">
            ✓ Candidate Vote Records
          </Link>
          <Link to="/admin/results">▣ Published Results</Link>
        </nav>

        <div className="acr-sidebar-bottom">
          <span>● Secure workspace</span>
          <small>Administrator access</small>
          <button
            type="button"
            onClick={() => navigate("/admin/dashboard")}
          >
            ← Back to Dashboard
          </button>
        </div>
      </aside>

      <main className="acr-main">
        <header className="acr-header">
          <div>
            <p className="acr-eyebrow">ELECTRAWATCH INTERNATIONAL</p>
            <h1>Candidate Vote Records</h1>
            <p>
              Record, review and verify vote counts against approved
              evidence before publication.
            </p>
          </div>

          <button
            type="button"
            className="acr-button acr-button--secondary"
            onClick={loadData}
            disabled={loading}
          >
            ↻ Refresh
          </button>
        </header>

        {notice && (
          <div className="acr-alert acr-alert--success" role="status">
            {notice}
            <button type="button" onClick={() => setNotice("")}>
              ×
            </button>
          </div>
        )}

        {error && (
          <div className="acr-alert acr-alert--error" role="alert">
            {error}
            <button type="button" onClick={() => setError("")}>
              ×
            </button>
          </div>
        )}

        <section className="acr-stats">
          <article className="acr-stat">
            <span>Eligible sheets</span>
            <strong>{eligibleSheets.length}</strong>
            <small>Verified sheet and polling unit</small>
          </article>
          <article className="acr-stat">
            <span>Total vote records</span>
            <strong>{records.length}</strong>
            <small>Recorded candidate counts</small>
          </article>
          <article className="acr-stat">
            <span>Pending verification</span>
            <strong>{pendingCount}</strong>
            <small>Awaiting administrator review</small>
          </article>
          <article className="acr-stat">
            <span>Verified vote records</span>
            <strong>{verifiedCount}</strong>
            <small>Approved individual counts</small>
          </article>
        </section>

        <section className="acr-panel">
          <div className="acr-panel-heading">
            <div>
              <h2>Record candidate votes</h2>
              <p>
                Use the actual counts shown on the selected result sheet.
              </p>
            </div>
          </div>

          {loading ? (
            <p className="acr-empty">Loading election records...</p>
          ) : eligibleSheets.length === 0 ? (
            <div className="acr-empty-state">
              <strong>No eligible result sheets</strong>
              <p>
                A result sheet and its polling unit must both be verified
                before you can record votes.
              </p>
              <Link to="/admin/result-sheets">
                Open Evidence Review →
              </Link>
            </div>
          ) : (
            <form className="acr-form" onSubmit={saveVote}>
              <label className="acr-field acr-field--full">
                <span>Verified result sheet *</span>
                <select
                  value={form.result_sheet_id}
                  onChange={(event) =>
                    setForm({
                      ...initialForm,
                      result_sheet_id: event.target.value,
                    })
                  }
                  required
                >
                  <option value="">Select a result sheet</option>
                  {eligibleSheets.map((sheet) => (
                    <option key={sheet.id} value={sheet.id}>
                      #{sheet.id} · {sheet.election_name} ·{" "}
                      {sheet.polling_unit_code} ·{" "}
                      {sheet.original_filename}
                    </option>
                  ))}
                </select>
              </label>

              {selectedSheet && (
                <div className="acr-sheet-details">
                  <div>
                    <span>Election</span>
                    <strong>{selectedSheet.election_name}</strong>
                  </div>
                  <div>
                    <span>Polling unit</span>
                    <strong>
                      {selectedSheet.polling_unit_name || "—"}
                    </strong>
                  </div>
                  <div>
                    <span>Polling-unit code</span>
                    <strong>
                      {selectedSheet.polling_unit_code || "—"}
                    </strong>
                  </div>
                  <div>
                    <span>Evidence file</span>
                    <strong>
                      {selectedSheet.original_filename || "—"}
                    </strong>
                  </div>
                </div>
              )}

              <label className="acr-field">
                <span>Candidate *</span>
                <select
                  value={form.candidate_id}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      candidate_id: event.target.value,
                    })
                  }
                  required
                >
                  <option value="">Select a candidate</option>
                  {electionCandidates.map((candidate) => {
                    const alreadyRecorded = existingCandidateIds.has(
                      String(candidate.id)
                    );

                    return (
                      <option
                        key={candidate.id}
                        value={candidate.id}
                        disabled={alreadyRecorded}
                      >
                        {candidate.full_name}
                        {alreadyRecorded ? " — already recorded" : ""}
                      </option>
                    );
                  })}
                </select>
                {electionCandidates.length === 0 && (
                  <small>
                    No candidates are registered for this election yet.
                    Add candidates in Candidates &amp; Parties first.
                  </small>
                )}
              </label>

              <label className="acr-field">
                <span>Votes recorded on the evidence *</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  inputMode="numeric"
                  value={form.votes_count}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      votes_count: event.target.value,
                    })
                  }
                  placeholder="Enter the actual vote count"
                  required
                />
              </label>

              <label className="acr-field acr-field--full">
                <span>Source / verification notes</span>
                <textarea
                  rows="3"
                  maxLength="2000"
                  value={form.source_description}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      source_description: event.target.value,
                    })
                  }
                  placeholder="Optional: identify the relevant section of the result sheet or note any verification context."
                />
              </label>

              <div className="acr-form-note">
                <strong>Verification safeguard</strong>
                <p>
                  New vote records are saved as pending. Recording votes
                  does not verify them or publish the result sheet.
                </p>
              </div>

              <div className="acr-form-actions">
                <button
                  className="acr-button acr-button--primary"
                  type="submit"
                  disabled={
                    saving ||
                    !selectedSheet ||
                    electionCandidates.length === 0
                  }
                >
                  {saving ? "Saving vote record..." : "Record candidate votes"}
                </button>
              </div>
            </form>
          )}
        </section>

        <section className="acr-panel">
          <div className="acr-panel-heading acr-records-heading">
            <div>
              <h2>Candidate vote records</h2>
              <p>
                Review individual counts and check their linked evidence.
              </p>
            </div>

            <input
              type="search"
              className="acr-search"
              placeholder="Search candidate, election or polling unit..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search candidate vote records"
            />
          </div>

          {loading ? (
            <p className="acr-empty">Loading vote records...</p>
          ) : filteredRecords.length === 0 ? (
            <p className="acr-empty">
              No candidate vote records found.
            </p>
          ) : (
            <div className="acr-table-wrap">
              <table className="acr-table">
                <thead>
                  <tr>
                    <th>Candidate / votes</th>
                    <th>Election / polling unit</th>
                    <th>Evidence</th>
                    <th>Verification</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRecords.map((record) => {
                    const sheetStatus =
                      record.result_sheet_status || "unknown";

                    const canVerify =
                      record.verification_status === "pending" ||
                      record.verification_status === "under_review";

                    const sheetEligible =
                      sheetStatus === "verified" &&
                      sheets.some(
                        (sheet) =>
                          String(sheet.id) ===
                            String(record.result_sheet_id) &&
                          sheet.polling_unit_verification_status ===
                            "verified"
                      );

                    const isPublished = publishedSheets.has(
                      String(record.result_sheet_id)
                    );

                    return (
                      <tr key={record.id}>
                        <td>
                          <strong>{record.candidate_name || "Unknown candidate"}</strong>
                          <small>Record #{record.id}</small>
                          <span className="acr-votes">
                            {Number(record.votes_count).toLocaleString()} votes
                          </span>
                        </td>
                        <td>
                          <strong>{record.election_name || "—"}</strong>
                          <small>
                            {record.polling_unit_name || "—"}
                          </small>
                          <small>
                            Code: {record.polling_unit_code || "—"}
                          </small>
                        </td>
                        <td>
                          <strong>
                            Sheet #{record.result_sheet_id || "—"}
                          </strong>
                          <small>
                            Sheet status:{" "}
                            <StatusBadge status={sheetStatus} />
                          </small>
                          <small>
                            Recorded: {formatDate(record.created_at)}
                          </small>
                        </td>
                        <td>
                          <StatusBadge
                            status={record.verification_status}
                          />
                        </td>
                        <td>
                          {record.verification_status === "verified" ? (
                            <span className="acr-action-complete">
                              ✓ Verified
                            </span>
                          ) : record.verification_status === "rejected" ? (
                            <span className="acr-action-rejected">
                              Rejected
                            </span>
                          ) : canVerify && sheetEligible && !isPublished ? (
                            <button
                              type="button"
                              className="acr-button acr-button--verify"
                              disabled={reviewingId === record.id}
                              onClick={() =>
                                reviewVote(record, "verified")
                              }
                            >
                              {reviewingId === record.id
                                ? "Reviewing..."
                                : "Verify votes"}
                            </button>
                          ) : (
                            <span className="acr-muted">
                              Sheet must be verified first
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="acr-table-footer">
            <span>
              Showing {filteredRecords.length} of {records.length} records
            </span>
            <button
              type="button"
              className="acr-text-button"
              onClick={loadData}
              disabled={loading}
            >
              Refresh records
            </button>
          </div>
        </section>

        <section className="acr-next-step">
          <div>
            <h2>Ready to publish?</h2>
            <p>
              Once all candidate vote records for a sheet are verified,
              return to Evidence Review and use its existing publication
              action. Publication will still check the complete workflow.
            </p>
          </div>
          <Link to="/admin/result-sheets">
            Open Evidence Review →
          </Link>
        </section>
      </main>
    </div>
  );
}
