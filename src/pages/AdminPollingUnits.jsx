import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../styles/admin-polling-units.css";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5001/api"
).replace(/\/$/, "");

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

export default function AdminPollingUnits() {
  const navigate = useNavigate();

  const [units, setUnits] = useState([]);
  const [elections, setElections] = useState([]);
  const [search, setSearch] = useState("");
  const [electionFilter, setElectionFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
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

      const [unitsResponse, electionsResponse] = await Promise.all([
        fetch(`${API_URL}/polling-units`, { headers }),
        fetch(`${API_URL}/elections`, { headers }),
      ]);

      if (unitsResponse.status === 401 || electionsResponse.status === 401) {
        localStorage.removeItem("ballotLensToken");
        localStorage.removeItem("ballotLensUser");
        navigate("/admin/login");
        return;
      }

      const unitsData = await unitsResponse.json();
      const electionsData = await electionsResponse.json();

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

      setUnits(unitsData.pollingUnits || []);
      setElections(electionsData.elections || []);
    } catch (err) {
      setError(err.message || "Something went wrong while loading data.");
    } finally {
      setLoading(false);
    }
  }, [navigate, token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredUnits = useMemo(() => {
    const term = search.trim().toLowerCase();

    return units.filter((unit) => {
      const matchesElection =
        electionFilter === "all" ||
        String(unit.election_id) === electionFilter;

      const searchableText = [
        unit.polling_unit_code,
        unit.polling_unit_name,
        unit.state_name,
        unit.lga_name,
        unit.ward_name,
        unit.election_name,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return matchesElection && searchableText.includes(term);
    });
  }, [units, search, electionFilter]);

  const statesCount = useMemo(
    () =>
      new Set(
        units
          .map((unit) => unit.state_name?.trim().toLowerCase())
          .filter(Boolean)
      ).size,
    [units]
  );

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

      if (response.status === 401 || response.status === 403) {
        if (response.status === 401) {
          localStorage.removeItem("ballotLensToken");
          localStorage.removeItem("ballotLensUser");
          navigate("/admin/login");
          return;
        }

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
            : "Polling unit created successfully.")
      );

      await loadData();
    } catch (err) {
      setError(err.message || "Unable to save polling unit.");
    } finally {
      setSaving(false);
    }
  };

  const signOut = () => {
    localStorage.removeItem("ballotLensToken");
    localStorage.removeItem("ballotLensUser");
    navigate("/admin/login");
  };

  return (
    <div className="admin-pu-page">
      <aside className="admin-pu-sidebar">
        <Link to="/admin/dashboard" className="admin-pu-brand">
          <span className="admin-pu-brand-mark">B</span>
          <span>
            <strong>BallotLens</strong>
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
            <span className="admin-pu-eyebrow">DATA MANAGEMENT</span>
            <h1>Polling Units</h1>
            <p>Manage polling locations linked to their respective elections.</p>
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

        {notice && (
          <div className="admin-pu-alert success" role="status">
            {notice}
            <button type="button" onClick={() => setNotice("")}>
              Dismiss
            </button>
          </div>
        )}

        {error && !modalOpen && (
          <div className="admin-pu-alert error" role="alert">
            {error}
            <button type="button" onClick={() => setError("")}>
              Dismiss
            </button>
          </div>
        )}

        <section className="admin-pu-stats">
          <article className="admin-pu-stat">
            <span>Total polling units</span>
            <strong>{units.length}</strong>
            <small>Registered locations</small>
          </article>

          <article className="admin-pu-stat">
            <span>Elections</span>
            <strong>{elections.length}</strong>
            <small>Available election records</small>
          </article>

          <article className="admin-pu-stat">
            <span>States covered</span>
            <strong>{statesCount}</strong>
            <small>Distinct state names recorded</small>
          </article>
        </section>

        <section className="admin-pu-content">
          <div className="admin-pu-section-heading">
            <div>
              <h2>Registered polling units</h2>
              <p>Search and filter your polling location records.</p>
            </div>
            <span className="admin-pu-count">
              {filteredUnits.length} shown
            </span>
          </div>

          <div className="admin-pu-toolbar">
            <label className="admin-pu-search">
              <span aria-hidden="true">⌕</span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name, code, state, LGA or ward"
                aria-label="Search polling units"
              />
            </label>

            <select
              value={electionFilter}
              onChange={(event) => setElectionFilter(event.target.value)}
              aria-label="Filter by election"
            >
              <option value="all">All elections</option>
              {elections.map((election) => (
                <option key={election.id} value={String(election.id)}>
                  {election.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              className="admin-pu-secondary"
              onClick={loadData}
              disabled={loading}
            >
              Refresh
            </button>
          </div>

          {loading ? (
            <div className="admin-pu-empty">Loading polling units...</div>
          ) : filteredUnits.length === 0 ? (
            <div className="admin-pu-empty">
              <span className="admin-pu-empty-icon">⌖</span>
              <h3>No polling units found</h3>
              <p>
                {units.length === 0
                  ? "Add a polling unit to start building your location registry."
                  : "Try changing your search or election filter."}
              </p>
              {units.length === 0 && elections.length > 0 && (
                <button
                  type="button"
                  className="admin-pu-primary"
                  onClick={openCreateModal}
                >
                  Add your first polling unit
                </button>
              )}
              {elections.length === 0 && (
                <p>Create an election before registering polling units.</p>
              )}
            </div>
          ) : (
            <div className="admin-pu-table-wrap">
              <table className="admin-pu-table">
                <thead>
                  <tr>
                    <th>Polling unit</th>
                    <th>Election</th>
                    <th>State / LGA</th>
                    <th>Ward</th>
                    <th>Coordinates</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredUnits.map((unit) => (
                    <tr key={unit.id}>
                      <td>
                        <div className="admin-pu-unit-name">
                          {unit.polling_unit_name}
                        </div>
                        <small className="admin-pu-code">
                          {unit.polling_unit_code || "No code assigned"}
                        </small>
                      </td>
                      <td>{unit.election_name || `Election #${unit.election_id}`}</td>
                      <td>
                        <div>{unit.state_name}</div>
                        <small>{unit.lga_name || "LGA not recorded"}</small>
                      </td>
                      <td>{unit.ward_name || "—"}</td>
                      <td>
                        {unit.latitude != null && unit.longitude != null
                          ? `${unit.latitude}, ${unit.longitude}`
                          : "Not recorded"}
                      </td>
                      <td>
                        <button
                          type="button"
                          className="admin-pu-edit"
                          onClick={() => openEditModal(unit)}
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <footer className="admin-pu-footer">
          <span>BallotLens International</span>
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
                  Enter the polling unit details and associate them with an
                  election.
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
                  placeholder="e.g. PU-001"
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
                <span>Optional. Leave blank if the location has not been verified.</span>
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