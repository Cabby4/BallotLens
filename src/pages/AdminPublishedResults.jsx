
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { Link, useNavigate } from "react-router-dom";

import "../styles/admin-dashboard.css";
import "../styles/admin-published-results.css";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5001/api"
).replace(/\/$/, "");

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString();
}

function getToken() {
  return localStorage.getItem("ballotLensToken");
}

async function readResponse(response) {
  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    throw new Error(
      data.message || `Request failed (${response.status}).`
    );
  }

  return data;
}

export default function AdminPublishedResults() {
  const navigate = useNavigate();

  const [admin] = useState(() => {
    try {
      return JSON.parse(
        localStorage.getItem("ballotLensUser") || "null"
      );
    } catch {
      return null;
    }
  });

  const [sheets, setSheets] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [publishingId, setPublishingId] = useState(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function handleLogout() {
    localStorage.removeItem("ballotLensToken");
    localStorage.removeItem("ballotLensUser");

    navigate("/admin/login", { replace: true });
  }

  const loadSheets = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const token = getToken();

      if (!token) {
        throw new Error(
          "Your admin session is missing. Please log in again."
        );
      }

      const response = await fetch(
        `${API_URL}/result-sheets/admin/all`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await readResponse(response);

      const list = Array.isArray(data.resultSheets)
        ? data.resultSheets
        : Array.isArray(data.sheets)
          ? data.sheets
          : Array.isArray(data.results)
            ? data.results
            : [];

      setSheets(list);
    } catch (err) {
      setError(
        err.message || "Unable to load result sheets."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSheets();
  }, [loadSheets]);

  const filteredSheets = useMemo(() => {
    if (filter === "published") {
      return sheets.filter(
        (sheet) =>
          String(sheet.status || "").toLowerCase() ===
          "published"
      );
    }

    if (filter === "eligible") {
      return sheets.filter(
        (sheet) =>
          String(sheet.status || "").toLowerCase() ===
          "verified"
      );
    }

    return sheets;
  }, [sheets, filter]);

  const publishedCount = sheets.filter(
    (sheet) =>
      String(sheet.status || "").toLowerCase() ===
      "published"
  ).length;

  const eligibleCount = sheets.filter(
    (sheet) =>
      String(sheet.status || "").toLowerCase() ===
      "verified"
  ).length;

  async function publishSheet(sheet) {
    const id = sheet.id;

    if (
      !id ||
      String(sheet.status || "").toLowerCase() !== "verified"
    ) {
      setError(
        "Only verified result sheets can be published."
      );
      return;
    }

    const confirmed = window.confirm(
      `Publish result sheet #${id}?\n\nOnly publish after confirming the linked candidate vote records are verified. This action makes eligible results available through the public results API.`
    );

    if (!confirmed) return;

    setPublishingId(id);
    setError("");
    setSuccess("");

    try {
      const token = getToken();

      if (!token) {
        throw new Error(
          "Your admin session is missing. Please log in again."
        );
      }

      const response = await fetch(
        `${API_URL}/result-sheets/admin/${id}/publish`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      const data = await readResponse(response);

      setSuccess(
        data.message ||
          `Result sheet #${id} published successfully.`
      );

      await loadSheets();
    } catch (err) {
      setError(
        err.message || "Unable to publish this result sheet."
      );
    } finally {
      setPublishingId(null);
    }
  }

  return (
    <div className="admin-dashboard">
      <aside className="admin-sidebar">
        <Link
          to="/admin/dashboard"
          className="admin-brand"
        >
          <span className="admin-brand-icon">B</span>

          <span>
            <strong>ElectraWatch</strong>
            <small>ADMINISTRATION</small>
          </span>
        </Link>

        <div className="admin-sidebar-label">
          WORKSPACE
        </div>

        <nav className="admin-navigation">
          <Link
            to="/admin/dashboard"
            className="admin-nav-link"
          >
            <span>▦</span>
            Dashboard
          </Link>

          <Link
            to="/admin/agents"
            className="admin-nav-link"
          >
            <span>♙</span>
            Agents
          </Link>

          <Link
            to="/admin/result-sheets"
            className="admin-nav-link"
          >
            <span>▤</span>
            Result Sheets
          </Link>

          <Link
            to="/admin/elections"
            className="admin-nav-link"
          >
            <span>◉</span>
            Elections
          </Link>

          <Link
            to="/admin/polling-units"
            className="admin-nav-link"
          >
            <span>⌖</span>
            Polling Units
          </Link>

          <Link
            to="/admin/candidates"
            className="admin-nav-link"
          >
            <span>♧</span>
            Candidates &amp; Parties
          </Link>

          <Link
            to="/admin/results"
            className="admin-nav-link active"
          >
            <span>📊</span>
            Published Results
          </Link>
        </nav>

        <div className="admin-sidebar-footer">
          <div className="admin-user-avatar">
            {(admin?.full_name || admin?.name || "A")
              .charAt(0)
              .toUpperCase()}
          </div>

          <div className="admin-user-info">
            <strong>
              {admin?.full_name ||
                admin?.name ||
                "Administrator"}
            </strong>
            <small>Administrator</small>
          </div>

          <button
            type="button"
            className="admin-logout-icon"
            onClick={handleLogout}
            title="Log out"
            aria-label="Log out"
          >
            ↪
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <main className="admin-published-page">
          <div className="admin-published-container">
            <header className="admin-published-header">
              <div>
                <p className="admin-published-eyebrow">
                  ELECTRAWATCH INTERNATIONAL
                </p>

                <h1>Published Results</h1>

                <p className="admin-published-intro">
                  Review publication status and publish
                  verified election evidence when all linked
                  candidate vote records have passed verification.
                </p>
              </div>

              <div className="admin-published-header-actions">
                <button
                  type="button"
                  className="admin-published-button admin-published-button-secondary"
                  onClick={loadSheets}
                  disabled={loading}
                >
                  {loading ? "Refreshing..." : "Refresh"}
                </button>

                <Link
                  to="/admin/result-sheets"
                  className="admin-published-link-button"
                >
                  Review Evidence
                </Link>
              </div>
            </header>

            <section
              className="admin-published-stats"
              aria-label="Publication summary"
            >
              <article className="admin-published-stat">
                <span>Total result sheets</span>
                <strong>{sheets.length}</strong>
              </article>

              <article className="admin-published-stat">
                <span>Verified and ready for checks</span>
                <strong>{eligibleCount}</strong>
              </article>

              <article className="admin-published-stat">
                <span>Published sheets</span>
                <strong>{publishedCount}</strong>
              </article>
            </section>

            {error && (
              <div
                className="admin-published-alert admin-published-alert-error"
                role="alert"
              >
                {error}
              </div>
            )}

            {success && (
              <div
                className="admin-published-alert admin-published-alert-success"
                role="status"
              >
                {success}
              </div>
            )}

            <section className="admin-published-panel">
              <div className="admin-published-panel-heading">
                <div>
                  <h2>Result sheet register</h2>
                  <p>
                    Publication is separate from evidence
                    verification.
                  </p>
                </div>

                <label className="admin-published-filter">
                  <span>Show</span>

                  <select
                    value={filter}
                    onChange={(event) =>
                      setFilter(event.target.value)
                    }
                  >
                    <option value="all">All sheets</option>
                    <option value="eligible">
                      Verified sheets
                    </option>
                    <option value="published">
                      Published sheets
                    </option>
                  </select>
                </label>
              </div>

              {loading ? (
                <div className="admin-published-empty">
                  Loading result sheets...
                </div>
              ) : filteredSheets.length === 0 ? (
                <div className="admin-published-empty">
                  <h3>No result sheets found</h3>

                  <p>
                    {filter === "eligible"
                      ? "No verified sheets are waiting for publication checks."
                      : filter === "published"
                        ? "No result sheets have been published yet."
                        : "Submitted result sheets will appear here once they are available."}
                  </p>
                </div>
              ) : (
                <div className="admin-published-table-wrap">
                  <table className="admin-published-table">
                    <thead>
                      <tr>
                        <th>Sheet</th>
                        <th>Election</th>
                        <th>Polling unit</th>
                        <th>Status</th>
                        <th>Reviewed</th>
                        <th>Published</th>
                        <th>Action</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredSheets.map((sheet) => {
                        const status = String(
                          sheet.status || "unknown"
                        ).toLowerCase();

                        const isVerified =
                          status === "verified";

                        const isPublished =
                          status === "published";

                        const isPublishing =
                          String(publishingId) ===
                          String(sheet.id);

                        return (
                          <tr key={sheet.id}>
                            <td>
                              <strong>#{sheet.id}</strong>

                              <span className="admin-published-secondary-text">
                                {sheet.original_filename ||
                                  "Result sheet"}
                              </span>
                            </td>

                            <td>
                              {sheet.election_name ||
                                "Election not available"}
                            </td>

                            <td>
                              <strong>
                                {sheet.polling_unit_name ||
                                  "Polling unit unavailable"}
                              </strong>

                              <span className="admin-published-secondary-text">
                                {[
                                  sheet.polling_unit_code,
                                  sheet.state_name,
                                  sheet.lga_name,
                                ]
                                  .filter(Boolean)
                                  .join(" · ") ||
                                  "Location not available"}
                              </span>
                            </td>

                            <td>
                              <span
                                className={`admin-published-status status-${status.replace(
                                  /[^a-z0-9_-]/g,
                                  ""
                                )}`}
                              >
                                {status.replaceAll("_", " ")}
                              </span>
                            </td>

                            <td>
                              {formatDate(sheet.reviewed_at)}
                            </td>

                            <td>
                              {formatDate(sheet.published_at)}
                            </td>

                            <td>
                              {isPublished ? (
                                <span className="admin-published-done">
                                  Published
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  className="admin-published-button admin-published-button-primary"
                                  disabled={
                                    !isVerified ||
                                    publishingId !== null
                                  }
                                  onClick={() =>
                                    publishSheet(sheet)
                                  }
                                  title={
                                    isVerified
                                      ? "Run publication checks and publish this sheet"
                                      : "The evidence sheet must be verified first"
                                  }
                                >
                                  {isPublishing
                                    ? "Publishing..."
                                    : "Publish"}
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              <p className="admin-published-footnote">
                A verified evidence sheet is not automatically
                public. The server checks that linked candidate
                vote records exist and are verified before
                allowing publication.
              </p>
            </section>

            <footer className="admin-published-footer">
              <Link to="/results">
                View public Results page →
              </Link>
            </footer>
          </div>
        </main>
      </div>
    </div>
  );
}
