
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../styles/admin-polling-units.css";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5001/api"
).replace(/\/+$/, "");

const PAGE_SIZE = 25;

const EMPTY_FORM = {
  election_id: "",
  polling_unit_code: "",
  polling_unit_name: "",
  state_name: "",
  lga_name: "",
  ward_name: "",
  latitude: "",
  longitude: "",
};

const EMPTY_STATS = {
  total: 0,
  pending: 0,
  verified: 0,
  rejected: 0,
  states: 0,
};

export default function AdminPollingUnits() {
  const navigate = useNavigate();

  const [units, setUnits] = useState([]);
  const [elections, setElections] = useState([]);
  const [stats, setStats] = useState(EMPTY_STATS);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
  });

  const [search, setSearch] = useState("");
  const [electionFilter, setElectionFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [reviewingId, setReviewingId] = useState(null);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUnit, setEditingUnit] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const token = localStorage.getItem("ballotLensToken");

  const loadData = useCallback(async () => {
    if (!token) {
      navigate("/admin/login");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const headers = {
        Authorization: `Bearer ${token}`,
      };

      const params = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_SIZE),
        search: search.trim(),
        verification_status: statusFilter,
      });

      if (electionFilter !== "all") {
        params.set("election_id", electionFilter);
      }

      const [unitsResponse, electionsResponse, statsResponse] =
        await Promise.all([
          fetch(`${API_URL}/polling-units?${params.toString()}`, {
            headers,
          }),
          fetch(`${API_URL}/elections`, { headers }),
          fetch(`${API_URL}/polling-units/stats`, { headers }),
        ]);

      if (
        unitsResponse.status === 401 ||
        electionsResponse.status === 401 ||
        statsResponse.status === 401
      ) {
        localStorage.removeItem("ballotLensToken");
        localStorage.removeItem("ballotLensUser");
        navigate("/admin/login");
        return;
      }

      if (
        unitsResponse.status === 403 ||
        electionsResponse.status === 403 ||
        statsResponse.status === 403
      ) {
        throw new Error(
          "Your account does not have administrator permission to manage polling units."
        );
      }

      const [unitsData, electionsData, statsData] = await Promise.all([
        unitsResponse.json(),
        electionsResponse.json(),
        statsResponse.json(),
      ]);

      if (!unitsResponse.ok) {
        throw new Error(
          unitsData.message || "Unable to load polling units."
        );
      }

      if (!electionsResponse.ok) {
        throw new Error(
          electionsData.message || "Unable to load elections."
        );
      }

      if (!statsResponse.ok) {
        throw new Error(
          statsData.message || "Unable to load polling-unit statistics."
        );
      }

      setUnits(unitsData.pollingUnits || []);
      setElections(electionsData.elections || []);
      setStats({ ...EMPTY_STATS, ...(statsData.stats || {}) });

      const resultPagination = unitsData.pagination || {};

      setPagination({
        page: Number(resultPagination.page || page),
        limit: Number(resultPagination.limit || PAGE_SIZE),
        total: Number(resultPagination.total ?? unitsData.pollingUnits?.length ?? 0),
        totalPages: Math.max(1, Number(resultPagination.totalPages || 1)),
      });
    } catch (err) {
      setError(err.message || "Unable to load polling-unit data.");
    } finally {
      setLoading(false);
    }
  }, [token, navigate, page, search, electionFilter, statusFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadData();
    }, 250);

    return () => clearTimeout(timer);
  }, [loadData]);

  const changeFilter = (setter, value) => {
    setter(value);
    setPage(1);
  };

  const openCreateModal = () => {
    setEditingUnit(null);
    setForm({
      ...EMPTY_FORM,
      election_id: elections[0] ? String(elections[0].id) : "",
    });
    setError("");
    setNotice("");
    setModalOpen(true);
  };

  const openEditModal = (unit) => {
    setEditingUnit(unit);
    setForm({
      election_id: String(unit.election_id ?? ""),
      polling_unit_code: unit.polling_unit_code || "",
      polling_unit_name: unit.polling_unit_name || "",
      state_name: unit.state_name || "",
      lga_name: unit.lga_name || "",
      ward_name: unit.ward_name || "",
      latitude: unit.latitude ?? "",
      longitude: unit.longitude ?? "",
    });
    setError("");
    setNotice("");
    setModalOpen(true);
  };

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");

    if (!token) {
      navigate("/admin/login");
      setSaving(false);
      return;
    }

    const payload = {
      ...form,
      election_id: form.election_id,
      latitude: form.latitude === "" ? null : Number(form.latitude),
      longitude: form.longitude === "" ? null : Number(form.longitude),
    };

    try {
      const endpoint = editingUnit
        ? `${API_URL}/polling-units/${editingUnit.id}`
        : `${API_URL}/polling-units`;

      const response = await fetch(endpoint, {
        method: editingUnit ? "PATCH" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (response.status === 401) {
        localStorage.removeItem("ballotLensToken");
        localStorage.removeItem("ballotLensUser");
        navigate("/admin/login");
        return;
      }

      if (response.status === 403) {
        throw new Error(
          data.message || "You do not have permission to manage polling units."
        );
      }

      if (!response.ok) {
        throw new Error(data.message || "Unable to save polling unit.");
      }

      setModalOpen(false);
      setNotice(
        data.message ||
          (editingUnit
            ? "Polling unit updated successfully."
            : "Polling unit created. It remains pending administrator review.")
      );

      await loadData();
    } catch (err) {
      setError(err.message || "Unable to save polling unit.");
    } finally {
      setSaving(false);
    }
  };

  const reviewUnit = async (unit, status) => {
    if (reviewingId !== null) return;

    let reviewer_notes = "";

    if (status === "rejected") {
      reviewer_notes = window.prompt(
        `Enter the reason for rejecting "${unit.polling_unit_name}".`
      );

      if (reviewer_notes === null) return;

      reviewer_notes = reviewer_notes.trim();

      if (!reviewer_notes) {
        setError("A rejection reason is required.");
        return;
      }
    } else {
      const confirmed = window.confirm(
        `Verify "${unit.polling_unit_name}" (${unit.polling_unit_code || "no code"})?\n\nVerification does not publish election results.`
      );

      if (!confirmed) return;
    }

    setReviewingId(unit.id);
    setError("");
    setNotice("");

    try {
      const response = await fetch(
        `${API_URL}/polling-units/${unit.id}/review`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status, reviewer_notes }),
        }
      );

      const data = await response.json();

      if (response.status === 401) {
        localStorage.removeItem("ballotLensToken");
        localStorage.removeItem("ballotLensUser");
        navigate("/admin/login");
        return;
      }

      if (!response.ok) {
        throw new Error(
          data.message || `Unable to ${status} this polling unit.`
        );
      }

      setNotice(
        data.message ||
          (status === "verified"
            ? "Polling unit verified."
            : "Polling unit rejected.")
      );

      await loadData();
    } catch (err) {
      setError(err.message || "The review could not be completed.");
    } finally {
      setReviewingId(null);
    }
  };

  const signOut = () => {
    localStorage.removeItem("ballotLensToken");
    localStorage.removeItem("ballotLensUser");
    navigate("/admin/login");
  };

  const formatNumber = (value) =>
    Number(value || 0).toLocaleString("en-NG");

  const statusLabel = (status) => {
    const labels = {
      pending: "Pending review",
      verified: "Verified",
      rejected: "Rejected",
    };

    return labels[status] || status || "Unknown";
  };

  return (
    <div className="admin-pu-page">
      <aside className="admin-pu-sidebar">
        <Link to="/admin/dashboard" className="admin-pu-brand">
          <span className="admin-pu-brand-mark">B</span>
          <span>
            <strong>ElectraWatch</strong>
            <small>INTERNATIONAL</small>
          </span>
        </Link>

        <div className="admin-pu-sidebar-label">ADMINISTRATION</div>

        <nav className="admin-pu-nav">
          <Link to="/admin/dashboard">Dashboard</Link>
          <Link to="/admin/agents">Agent Management</Link>
          <Link to="/admin/result-sheets">Result Sheets</Link>
          <Link to="/admin/elections">Elections</Link>
          <Link to="/admin/polling-units" className="active">
            Polling Units
          </Link>
          <Link to="/admin/candidates">Candidates &amp; Parties</Link>
          <Link to="/admin/results">Published Results</Link>
        </nav>

        <div className="admin-pu-sidebar-bottom">
          <span>Election transparency through evidence.</span>
          <button type="button" onClick={signOut}>
            Sign out
          </button>
        </div>
      </aside>

      <main className="admin-pu-main">
        <header className="admin-pu-topbar">
          <div>
            <span className="admin-pu-eyebrow">ELECTION INFRASTRUCTURE</span>
            <h1>Polling Units</h1>
            <p>
              Manage location records and review polling-unit submissions.
            </p>
          </div>

          <button
            type="button"
            className="admin-pu-primary"
            onClick={openCreateModal}
            disabled={elections.length === 0}
          >
            + Add polling unit
          </button>
        </header>

        {error && (
          <div className="admin-pu-alert error" role="alert">
            <span>{error}</span>
            <button type="button" onClick={() => setError("")}>
              Dismiss
            </button>
          </div>
        )}

        {notice && (
          <div className="admin-pu-alert success" role="status">
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice("")}>
              Dismiss
            </button>
          </div>
        )}

        <section className="admin-pu-stats">
          <article className="admin-pu-stat">
            <span>Total polling-unit records</span>
            <strong>{formatNumber(stats.total)}</strong>
            <small>Across the registry</small>
          </article>

          <article className="admin-pu-stat">
            <span>Pending review</span>
            <strong>{formatNumber(stats.pending)}</strong>
            <small>Awaiting an administrator decision</small>
          </article>

          <article className="admin-pu-stat">
            <span>Verified</span>
            <strong>{formatNumber(stats.verified)}</strong>
            <small>Approved location records</small>
          </article>

          <article className="admin-pu-stat">
            <span>Rejected</span>
            <strong>{formatNumber(stats.rejected)}</strong>
            <small>Records not accepted</small>
          </article>

          <article className="admin-pu-stat">
            <span>States represented</span>
            <strong>{formatNumber(stats.states)}</strong>
            <small>Based on the registry</small>
          </article>
        </section>

        <section className="admin-pu-content">
          <div className="admin-pu-section-heading">
            <div>
              <h2>Polling-unit registry</h2>
              <p>
                Search and review records without loading the entire database.
              </p>
            </div>
            <span className="admin-pu-count">
              {formatNumber(pagination.total)} matching records
            </span>
          </div>

          <div className="admin-pu-toolbar">
            <label className="admin-pu-search">
              <span aria-hidden="true">⌕</span>
              <input
                type="search"
                value={search}
                onChange={(event) =>
                  changeFilter(setSearch, event.target.value)
                }
                placeholder="Search code, polling unit, state, LGA or ward..."
                aria-label="Search polling units"
              />
            </label>

            <select
              value={electionFilter}
              onChange={(event) =>
                changeFilter(setElectionFilter, event.target.value)
              }
              aria-label="Filter by election"
            >
              <option value="all">All elections</option>
              {elections.map((election) => (
                <option key={election.id} value={String(election.id)}>
                  {election.name}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(event) =>
                changeFilter(setStatusFilter, event.target.value)
              }
              aria-label="Filter by verification status"
            >
              <option value="all">All statuses</option>
              <option value="pending">Pending review</option>
              <option value="verified">Verified</option>
              <option value="rejected">Rejected</option>
            </select>

            <button
              type="button"
              className="admin-pu-secondary"
              onClick={loadData}
              disabled={loading}
            >
              {loading ? "Loading..." : "Refresh"}
            </button>
          </div>

          {loading ? (
            <div className="admin-pu-empty">
              <h3>Loading polling units...</h3>
              <p>Please wait while the current page is retrieved.</p>
            </div>
          ) : units.length === 0 ? (
            <div className="admin-pu-empty">
              <span className="admin-pu-empty-icon" aria-hidden="true">
                <span>⌕</span>
              </span>
              <h3>No polling units found</h3>
              <p>
                {search || electionFilter !== "all" || statusFilter !== "all"
                  ? "Try changing your search or filters."
                  : "No polling units are available for this view."}
              </p>
              {elections.length > 0 && (
                <button
                  type="button"
                  className="admin-pu-primary"
                  onClick={openCreateModal}
                >
                  Add polling unit
                </button>
              )}
              {elections.length === 0 && (
                <p>Create an election before registering polling units.</p>
              )}
            </div>
          ) : (
            <>
              <div className="admin-pu-table-wrap">
                <table className="admin-pu-table">
                  <thead>
                    <tr>
                      <th>Polling unit</th>
                      <th>Election</th>
                      <th>State / LGA</th>
                      <th>Ward</th>
                      <th>Status</th>
                      <th>Coordinates</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {units.map((unit) => (
                      <tr key={unit.id}>
                        <td>
                          <div className="admin-pu-unit-name">
                            {unit.polling_unit_name}
                          </div>
                          <small className="admin-pu-code">
                            {unit.polling_unit_code || "No code assigned"}
                          </small>
                          {unit.source_type && (
                            <small>
                              Source: {unit.source_name || unit.source_type}
                            </small>
                          )}
                        </td>
                        <td>
                          {unit.election_name ||
                            `Election #${unit.election_id}`}
                        </td>
                        <td>
                          <div>{unit.state_name}</div>
                          <small>{unit.lga_name || "LGA not recorded"}</small>
                        </td>
                        <td>{unit.ward_name || "—"}</td>
                        <td>
                          <span
                            className={`admin-pu-status admin-pu-status-${unit.verification_status || "pending"}`}
                          >
                            {statusLabel(unit.verification_status)}
                          </span>
                        </td>
                        <td>
                          {unit.latitude != null &&
                          unit.longitude != null
                            ? `${unit.latitude}, ${unit.longitude}`
                            : "Not recorded"}
                        </td>
                        <td>
                          <div className="admin-pu-actions">
                            <button
                              type="button"
                              className="admin-pu-edit"
                              onClick={() => openEditModal(unit)}
                            >
                              Edit
                            </button>

                            {unit.verification_status === "pending" && (
                              <>
                                <button
                                  type="button"
                                  className="admin-pu-review-approve"
                                  disabled={reviewingId !== null}
                                  onClick={() =>
                                    reviewUnit(unit, "verified")
                                  }
                                >
                                  {reviewingId === unit.id
                                    ? "Reviewing..."
                                    : "Verify"}
                                </button>
                                <button
                                  type="button"
                                  className="admin-pu-review-reject"
                                  disabled={reviewingId !== null}
                                  onClick={() =>
                                    reviewUnit(unit, "rejected")
                                  }
                                >
                                  Reject
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="admin-pu-pagination">
                <span>
                  Page {pagination.page} of {pagination.totalPages}
                  {" · "}
                  {formatNumber(pagination.total)} records
                </span>
                <div>
                  <button
                    type="button"
                    className="admin-pu-secondary"
                    disabled={loading || page <= 1}
                    onClick={() => setPage((current) => current - 1)}
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    className="admin-pu-secondary"
                    disabled={
                      loading || page >= pagination.totalPages
                    }
                    onClick={() => setPage((current) => current + 1)}
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </section>

        <footer className="admin-pu-footer">
          <span>ElectraWatch International</span>
          <span>Evidence. Transparency. Accountability.</span>
        </footer>
      </main>

      {modalOpen && (
        <div
          className="admin-pu-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setModalOpen(false);
              setError("");
            }
          }}
        >
          <section
            className="admin-pu-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-pu-modal-title"
          >
            <div className="admin-pu-modal-header">
              <div>
                <span className="admin-pu-eyebrow">LOCATION REGISTRY</span>
                <h2 id="admin-pu-modal-title">
                  {editingUnit ? "Edit polling unit" : "Add polling unit"}
                </h2>
                <p>
                  Enter the polling-unit details and associate them with an
                  election. Newly created records remain pending review.
                </p>
              </div>
              <button
                type="button"
                className="admin-pu-close"
                onClick={() => {
                  setModalOpen(false);
                  setError("");
                }}
                disabled={saving}
                aria-label="Close form"
              >
                ×
              </button>
            </div>

            {error && (
              <div className="admin-pu-alert error" role="alert">
                {error}
              </div>
            )}

            <form className="admin-pu-form" onSubmit={handleSubmit}>
              <label className="full">
                Election *
                <select
                  name="election_id"
                  value={form.election_id}
                  onChange={updateField}
                  required
                >
                  <option value="">Select an election</option>
                  {elections.map((election) => (
                    <option key={election.id} value={String(election.id)}>
                      {election.name}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Polling unit name *
                <input
                  name="polling_unit_name"
                  value={form.polling_unit_name}
                  onChange={updateField}
                  maxLength={250}
                  required
                  placeholder="e.g. Community Primary School"
                />
              </label>

              <label>
                Polling unit code
                <input
                  name="polling_unit_code"
                  value={form.polling_unit_code}
                  onChange={updateField}
                  maxLength={100}
                  placeholder="e.g. 01/01/01/001"
                />
              </label>

              <label>
                State *
                <input
                  name="state_name"
                  value={form.state_name}
                  onChange={updateField}
                  maxLength={100}
                  required
                  placeholder="e.g. Lagos"
                />
              </label>

              <label>
                Local Government Area
                <input
                  name="lga_name"
                  value={form.lga_name}
                  onChange={updateField}
                  maxLength={100}
                  placeholder="Enter LGA"
                />
              </label>

              <label>
                Ward
                <input
                  name="ward_name"
                  value={form.ward_name}
                  onChange={updateField}
                  maxLength={100}
                  placeholder="Enter ward"
                />
              </label>

              <div className="admin-pu-form-section full">
                <strong>Geographic coordinates</strong>
                <span>
                  Optional. Leave blank if the location has not been
                  verified.
                </span>
              </div>

              <label>
                Latitude
                <input
                  type="number"
                  name="latitude"
                  value={form.latitude}
                  onChange={updateField}
                  min="-90"
                  max="90"
                  step="any"
                  placeholder="e.g. 6.5244"
                />
              </label>

              <label>
                Longitude
                <input
                  type="number"
                  name="longitude"
                  value={form.longitude}
                  onChange={updateField}
                  min="-180"
                  max="180"
                  step="any"
                  placeholder="e.g. 3.3792"
                />
              </label>

              <div className="admin-pu-form-actions full">
                <button
                  type="button"
                  className="admin-pu-secondary"
                  onClick={() => {
                    setModalOpen(false);
                    setError("");
                  }}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="admin-pu-primary"
                  disabled={saving || elections.length === 0}
                >
                  {saving
                    ? "Saving..."
                    : editingUnit
                      ? "Save changes"
                      : "Create polling unit"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
