import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../styles/admin-elections.css";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5001/api"
).replace(/\/$/, "");

const EMPTY_FORM = {
  name: "",
  election_type: "",
  election_date: "",
  country: "Nigeria",
  status: "planned",
};

const STATUS_OPTIONS = [
  { value: "planned", label: "Planned" },
  { value: "ongoing", label: "Ongoing" },
  { value: "completed", label: "Completed" },
  { value: "archived", label: "Archived" },
];

function formatDate(date) {
  if (!date) return "Date not set";

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "Invalid date";

  return parsed.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function dateForInput(date) {
  if (!date) return "";

  if (typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return date;
  }

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) return "";

  return parsed.toISOString().slice(0, 10);
}

export default function AdminElections() {
  const navigate = useNavigate();

  const [elections, setElections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingElection, setEditingElection] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const getToken = () => localStorage.getItem("ballotLensToken");

  const loadElections = useCallback(async () => {
    const token = getToken();

    if (!token) {
      navigate("/admin/login");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/elections`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        setError(
          data.message ||
            "Your administrator session is not authorised."
        );
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load elections.");
      }

      setElections(data.elections || []);
    } catch (err) {
      setError(
        err.message || "Could not connect to the elections API."
      );
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadElections();
  }, [loadElections]);

  const filteredElections = useMemo(() => {
    const term = search.trim().toLowerCase();

    return elections.filter((election) => {
      const status = (election.status || "planned").toLowerCase();

      const matchesStatus =
        statusFilter === "all" || status === statusFilter;

      const text = [
        election.name,
        election.election_type,
        election.country,
        status,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return matchesStatus && text.includes(term);
    });
  }, [elections, search, statusFilter]);

  const counts = useMemo(() => {
    const result = {
      all: elections.length,
      planned: 0,
      ongoing: 0,
      completed: 0,
      archived: 0,
    };

    elections.forEach((election) => {
      const status = (election.status || "planned").toLowerCase();

      if (Object.prototype.hasOwnProperty.call(result, status)) {
        result[status] += 1;
      }
    });

    return result;
  }, [elections]);

  function openCreateModal() {
    setEditingElection(null);
    setForm({ ...EMPTY_FORM });
    setError("");
    setNotice("");
    setModalOpen(true);
  }

  function openEditModal(election) {
    setEditingElection(election);
    setForm({
      name: election.name || "",
      election_type: election.election_type || "",
      election_date: dateForInput(election.election_date),
      country: election.country || "Nigeria",
      status: election.status || "planned",
    });
    setError("");
    setNotice("");
    setModalOpen(true);
  }

  function closeModal() {
    if (saving) return;

    setModalOpen(false);
    setEditingElection(null);
    setForm({ ...EMPTY_FORM });
  }

  function updateField(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!form.name.trim() || !form.election_type.trim()) {
      setError("Election name and election type are required.");
      return;
    }

    const token = getToken();

    if (!token) {
      navigate("/admin/login");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const isEditing = Boolean(editingElection);

      const endpoint = isEditing
        ? `${API_URL}/elections/${editingElection.id}`
        : `${API_URL}/elections`;

      const response = await fetch(endpoint, {
        method: isEditing ? "PATCH" : "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: form.name.trim(),
          election_type: form.election_type.trim(),
          election_date: form.election_date || null,
          country: form.country.trim() || "Nigeria",
          status: form.status,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to save election details."
        );
      }

      setNotice(
        data.message ||
          (isEditing
            ? "Election updated successfully."
            : "Election created successfully.")
      );

      setModalOpen(false);
      setEditingElection(null);
      setForm({ ...EMPTY_FORM });

      await loadElections();
    } catch (err) {
      setError(err.message || "Unable to save election.");
    } finally {
      setSaving(false);
    }
  }

  function handleLogout() {
    localStorage.removeItem("ballotLensToken");
    localStorage.removeItem("ballotLensUser");
    navigate("/admin/login");
  }

  return (
    <div className="admin-elections-page">
      <aside className="admin-elections-sidebar">
        <Link to="/admin/dashboard" className="admin-elections-brand">
          <span className="admin-elections-brand-mark">B</span>
          <span>
            <strong>ElectraWatch</strong>
            <small>ADMINISTRATION</small>
          </span>
        </Link>

        <div className="admin-elections-nav-label">WORKSPACE</div>

        <nav className="admin-elections-nav">
          <Link to="/admin/dashboard">
            <span>▦</span> Dashboard
          </Link>
          <Link to="/admin/agents">
            <span>♙</span> Agent Management
          </Link>
          <Link to="/admin/result-sheets">
            <span>▤</span> Result Sheets
          </Link>
          <Link to="/admin/elections" className="active">
            <span>◎</span> Elections
          </Link>
          <Link to="/admin/polling-units">
            <span>⌖</span> Polling Units
          </Link>
          <Link to="/admin/candidates">
            <span>♧</span> Candidates & Parties
          </Link>
          <Link to="/admin/results">
            <span>▥</span> Published Results
          </Link>
        </nav>

        <div className="admin-elections-sidebar-bottom">
          <div className="admin-elections-security">
            <span>●</span>
            <div>
              <strong>Secure workspace</strong>
              <small>Administrator access</small>
            </div>
          </div>

          <button
            type="button"
            className="admin-elections-logout"
            onClick={handleLogout}
          >
            ↪ Sign out
          </button>
        </div>
      </aside>

      <main className="admin-elections-main">
        <header className="admin-elections-topbar">
          <div>
            <p className="admin-elections-eyebrow">
              ADMINISTRATION / ELECTIONS
            </p>
            <h1>Election Management</h1>
            <p className="admin-elections-subtitle">
              Create, organise and maintain election records across countries.
            </p>
          </div>

          <div className="admin-elections-header-actions">
            <button
              type="button"
              className="admin-elections-refresh"
              onClick={loadElections}
              disabled={loading}
            >
              {loading ? "Loading..." : "↻ Refresh"}
            </button>

            <button
              type="button"
              className="admin-elections-create"
              onClick={openCreateModal}
            >
              + Create election
            </button>
          </div>
        </header>

        {error && !modalOpen && (
          <div className="admin-elections-alert error" role="alert">
            {error}
          </div>
        )}

        {notice && !modalOpen && (
          <div className="admin-elections-alert success" role="status">
            {notice}
          </div>
        )}

        <section className="admin-elections-stats">
          <article className="admin-elections-stat-card">
            <span className="admin-elections-stat-icon">◎</span>
            <p>Total elections</p>
            <strong>{counts.all}</strong>
            <small>All election records</small>
          </article>

          <article className="admin-elections-stat-card planned">
            <span className="admin-elections-stat-icon">◷</span>
            <p>Planned</p>
            <strong>{counts.planned}</strong>
            <small>Scheduled or being prepared</small>
          </article>

          <article className="admin-elections-stat-card ongoing">
            <span className="admin-elections-stat-icon">●</span>
            <p>Ongoing</p>
            <strong>{counts.ongoing}</strong>
            <small>Currently in progress</small>
          </article>

          <article className="admin-elections-stat-card completed">
            <span className="admin-elections-stat-icon">✓</span>
            <p>Completed</p>
            <strong>{counts.completed}</strong>
            <small>Election events completed</small>
          </article>
        </section>

        <section className="admin-elections-content">
          <div className="admin-elections-content-heading">
            <div>
              <h2>Election records</h2>
              <p>Manage election information stored in ElectraWatch.</p>
            </div>
            <span className="admin-elections-total">
              {filteredElections.length} shown
            </span>
          </div>

          <div className="admin-elections-toolbar">
            <div className="admin-elections-search">
              <span>⌕</span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search election, type or country..."
                aria-label="Search elections"
              />
            </div>

            <div className="admin-elections-filters">
              {[
                ["all", "All"],
                ["planned", "Planned"],
                ["ongoing", "Ongoing"],
                ["completed", "Completed"],
                ["archived", "Archived"],
              ].map(([value, label]) => (
                <button
                  type="button"
                  key={value}
                  className={statusFilter === value ? "selected" : ""}
                  onClick={() => setStatusFilter(value)}
                >
                  {label}
                  <span>{counts[value]}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="admin-elections-table-wrap">
            <table className="admin-elections-table">
              <thead>
                <tr>
                  <th>ELECTION</th>
                  <th>TYPE</th>
                  <th>COUNTRY</th>
                  <th>ELECTION DATE</th>
                  <th>STATUS</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="6" className="admin-elections-empty">
                      Loading election records...
                    </td>
                  </tr>
                ) : filteredElections.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="admin-elections-empty">
                      <strong>No elections found</strong>
                      <span>
                        Change the search or filters, or create an election.
                      </span>
                    </td>
                  </tr>
                ) : (
                  filteredElections.map((election) => {
                    const status = (
                      election.status || "planned"
                    ).toLowerCase();

                    return (
                      <tr key={election.id}>
                        <td>
                          <div className="admin-elections-name">
                            <span className="admin-elections-record-icon">
                              ◎
                            </span>
                            <div>
                              <strong>{election.name}</strong>
                              <small>Election ID: {election.id}</small>
                            </div>
                          </div>
                        </td>

                        <td>{election.election_type || "Not specified"}</td>
                        <td>{election.country || "Not specified"}</td>
                        <td>{formatDate(election.election_date)}</td>

                        <td>
                          <span
                            className={`admin-elections-status ${status}`}
                          >
                            <span className="status-dot" />
                            {status}
                          </span>
                        </td>

                        <td>
                          <button
                            type="button"
                            className="admin-elections-edit"
                            onClick={() => openEditModal(election)}
                          >
                            Edit
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <footer className="admin-elections-table-footer">
            <span>
              Showing {filteredElections.length} of {elections.length} elections
            </span>
            <span>BallotLens · Elections. Evidence. Accountability.</span>
          </footer>
        </section>

        {modalOpen && (
          <div
            className="admin-elections-modal-backdrop"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) closeModal();
            }}
          >
            <section
              className="admin-elections-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="election-modal-title"
            >
              <header className="admin-elections-modal-header">
                <div>
                  <p className="admin-elections-eyebrow">
                    ELECTION RECORDS
                  </p>
                  <h2 id="election-modal-title">
                    {editingElection ? "Edit election" : "Create election"}
                  </h2>
                  <p>
                    Enter the official details for this election.
                  </p>
                </div>

                <button
                  type="button"
                  className="admin-elections-modal-close"
                  onClick={closeModal}
                  disabled={saving}
                  aria-label="Close form"
                >
                  ×
                </button>
              </header>

              {error && (
                <div className="admin-elections-alert error" role="alert">
                  {error}
                </div>
              )}

              <form
                className="admin-elections-form"
                onSubmit={handleSubmit}
              >
                <label>
                  Election name <span>*</span>
                  <input
                    name="name"
                    value={form.name}
                    onChange={updateField}
                    placeholder="e.g. Nigeria General Election"
                    required
                    maxLength={200}
                  />
                </label>

                <label>
                  Election type <span>*</span>
                  <select
                    name="election_type"
                    value={form.election_type}
                    onChange={updateField}
                    required
                  >
                    <option value="">Select election type</option>
                    <option value="Presidential">Presidential</option>
                    <option value="General">General</option>
                    <option value="Gubernatorial">Gubernatorial</option>
                    <option value="Parliamentary">Parliamentary</option>
                    <option value="Local Government">Local Government</option>
                    <option value="Referendum">Referendum</option>
                    <option value="By-election">By-election</option>
                    <option value="Other">Other</option>
                  </select>
                </label>

                <div className="admin-elections-form-row">
                  <label>
                    Election date
                    <input
                      type="date"
                      name="election_date"
                      value={form.election_date}
                      onChange={updateField}
                    />
                  </label>

                  <label>
                    Country
                    <input
                      name="country"
                      value={form.country}
                      onChange={updateField}
                      placeholder="Nigeria"
                      maxLength={100}
                    />
                  </label>
                </div>

                <label>
                  Status
                  <select
                    name="status"
                    value={form.status}
                    onChange={updateField}
                    required
                  >
                    {STATUS_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="admin-elections-form-note">
                  <span>ⓘ</span>
                  <p>
                    Confirm election details against reliable official sources.
                    Changes are saved to the ElectraWatch database.
                  </p>
                </div>

                <footer className="admin-elections-form-actions">
                  <button
                    type="button"
                    className="admin-elections-cancel"
                    onClick={closeModal}
                    disabled={saving}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="admin-elections-submit"
                    disabled={saving}
                  >
                    {saving
                      ? "Saving..."
                      : editingElection
                        ? "Save changes"
                        : "Create election"}
                  </button>
                </footer>
              </form>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
