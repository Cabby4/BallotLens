
import { Link, useNavigate } from "react-router-dom";
import { useCallback, useEffect, useMemo, useState } from "react";
import "../styles/admin-candidates.css";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5001/api"
).replace(/\/+$/, "");

const emptyCandidate = {
  full_name: "",
  election_id: "",
  party_id: "",
  image_url: "",
};

const emptyParty = {
  name: "",
  abbreviation: "",
};

function CandidateAvatar({ name, imageUrl, isParty = false }) {
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    setImageFailed(false);
  }, [imageUrl]);

  const initial = name?.trim()?.charAt(0)?.toUpperCase() || "?";

  if (imageUrl && !imageFailed) {
    return (
      <img
        src={imageUrl}
        alt={`${name || "Candidate"} portrait`}
        className={`candidate-avatar${isParty ? " candidate-avatar--party" : ""}`}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setImageFailed(true)}
      />
    );
  }

  return (
    <span
      className={`candidate-avatar${isParty ? " candidate-avatar--party" : ""}`}
      aria-label={`${name || "Candidate"} initials`}
    >
      {initial}
    </span>
  );
}

export default function AdminCandidates() {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState("candidates");
  const [candidates, setCandidates] = useState([]);
  const [parties, setParties] = useState([]);
  const [elections, setElections] = useState([]);

  const [candidateForm, setCandidateForm] = useState(emptyCandidate);
  const [partyForm, setPartyForm] = useState(emptyParty);

  const [editingCandidate, setEditingCandidate] = useState(null);
  const [editingParty, setEditingParty] = useState(null);

  const [candidateModalOpen, setCandidateModalOpen] = useState(false);
  const [partyModalOpen, setPartyModalOpen] = useState(false);

  const [candidateSearch, setCandidateSearch] = useState("");
  const [partySearch, setPartySearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const token = localStorage.getItem("ballotLensToken");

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
      const [candidateData, partyData, electionData] = await Promise.all([
        apiRequest("/admin/candidates"),
        apiRequest("/admin/parties"),
        apiRequest("/elections"),
      ]);

      setCandidates(candidateData.candidates || []);
      setParties(partyData.parties || []);
      setElections(electionData.elections || []);
    } catch (err) {
      setError(err.message || "Unable to load management data.");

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

  const filteredCandidates = useMemo(() => {
    const query = candidateSearch.trim().toLowerCase();

    if (!query) return candidates;

    return candidates.filter((candidate) =>
      [
        candidate.full_name,
        candidate.election_name,
        candidate.party_name,
        candidate.party_abbreviation,
      ]
        .filter(Boolean)
        .some((value) =>
          String(value).toLowerCase().includes(query)
        )
    );
  }, [candidates, candidateSearch]);

  const filteredParties = useMemo(() => {
    const query = partySearch.trim().toLowerCase();

    if (!query) return parties;

    return parties.filter((party) =>
      [party.name, party.abbreviation]
        .filter(Boolean)
        .some((value) =>
          String(value).toLowerCase().includes(query)
        )
    );
  }, [parties, partySearch]);

  function openNewCandidate() {
    setEditingCandidate(null);
    setCandidateForm({
      ...emptyCandidate,
      election_id: elections[0] ? String(elections[0].id) : "",
    });
    setError("");
    setNotice("");
    setCandidateModalOpen(true);
  }

  function openEditCandidate(candidate) {
    setEditingCandidate(candidate);
    setCandidateForm({
      full_name: candidate.full_name || "",
      election_id: String(candidate.election_id),
      party_id: candidate.party_id
        ? String(candidate.party_id)
        : "",
      image_url: candidate.image_url || "",
    });
    setError("");
    setNotice("");
    setCandidateModalOpen(true);
  }

  function openNewParty() {
    setEditingParty(null);
    setPartyForm(emptyParty);
    setError("");
    setNotice("");
    setPartyModalOpen(true);
  }

  function openEditParty(party) {
    setEditingParty(party);
    setPartyForm({
      name: party.name || "",
      abbreviation: party.abbreviation || "",
    });
    setError("");
    setNotice("");
    setPartyModalOpen(true);
  }

  async function saveCandidate(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");

    try {
      const payload = {
        full_name: candidateForm.full_name.trim(),
        election_id: Number(candidateForm.election_id),
        party_id: candidateForm.party_id
          ? Number(candidateForm.party_id)
          : null,
        image_url: candidateForm.image_url.trim() || null,
      };

      const path = editingCandidate
        ? `/admin/candidates/${editingCandidate.id}`
        : "/admin/candidates";

      await apiRequest(path, {
        method: editingCandidate ? "PATCH" : "POST",
        body: JSON.stringify(payload),
      });

      setCandidateModalOpen(false);
      setCandidateForm(emptyCandidate);
      setEditingCandidate(null);

      setNotice(
        editingCandidate
          ? "Candidate updated successfully."
          : "Candidate added successfully."
      );

      await loadData();
    } catch (err) {
      setError(err.message || "Unable to save candidate.");
    } finally {
      setSaving(false);
    }
  }

  async function saveParty(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");

    try {
      const payload = {
        name: partyForm.name.trim(),
        abbreviation: partyForm.abbreviation.trim(),
      };

      const path = editingParty
        ? `/admin/parties/${editingParty.id}`
        : "/admin/parties";

      await apiRequest(path, {
        method: editingParty ? "PATCH" : "POST",
        body: JSON.stringify(payload),
      });

      setPartyModalOpen(false);
      setPartyForm(emptyParty);
      setEditingParty(null);

      setNotice(
        editingParty
          ? "Political party updated successfully."
          : "Political party added successfully."
      );

      await loadData();
    } catch (err) {
      setError(err.message || "Unable to save political party.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteCandidate(candidate) {
    const confirmed = window.confirm(
      `Delete candidate "${candidate.full_name}"? This action cannot be undone.`
    );

    if (!confirmed) return;

    setError("");
    setNotice("");

    try {
      await apiRequest(`/admin/candidates/${candidate.id}`, {
        method: "DELETE",
      });

      setNotice("Candidate deleted successfully.");
      await loadData();
    } catch (err) {
      setError(err.message || "Unable to delete candidate.");
    }
  }

  async function deleteParty(party) {
    const confirmed = window.confirm(
      `Delete political party "${party.name}"? Parties linked to candidates cannot be deleted.`
    );

    if (!confirmed) return;

    setError("");
    setNotice("");

    try {
      await apiRequest(`/admin/parties/${party.id}`, {
        method: "DELETE",
      });

      setNotice("Political party deleted successfully.");
      await loadData();
    } catch (err) {
      setError(err.message || "Unable to delete political party.");
    }
  }

  if (!token) return null;

  return (
    <div className="candidate-admin-layout">
      <aside className="candidate-admin-sidebar">
        <Link
          to="/admin/dashboard"
          className="candidate-admin-brand"
        >
          <span className="candidate-admin-brand-mark">W</span>
          <span>
            <strong>BallotWatch</strong>
            <small>ADMINISTRATION</small>
          </span>
        </Link>

        <p className="candidate-admin-nav-label">WORKSPACE</p>

        <nav className="candidate-admin-nav">
          <Link to="/admin/dashboard">
            <span>▦</span> Dashboard
          </Link>

          <Link to="/admin/agents">
            <span>♙</span> Agent Management
          </Link>

          <Link to="/admin/result-sheets">
            <span>▤</span> Evidence Review
          </Link>

          <Link to="/admin/elections">
            <span>◉</span> Elections
          </Link>

          <Link to="/admin/polling-units">
            <span>⌖</span> Polling Units
          </Link>

          <Link to="/admin/candidates" className="active">
            <span>♟</span> Candidates &amp; Parties
          </Link>
        </nav>

        <div className="candidate-admin-sidebar-bottom">
          <div className="candidate-admin-security">
            <span>●</span>
            <div>
              <strong>Secure workspace</strong>
              <small>Administrator access</small>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate("/admin/dashboard")}
          >
            ← Back to Dashboard
          </button>
        </div>
      </aside>

      <main className="candidate-admin">
        <div className="candidate-admin__header">
          <div>
            <p className="candidate-admin__eyebrow">
              BALLOTWATCH
            </p>
            <h1>Candidate &amp; Party Management</h1>
            <p className="candidate-admin__subtitle">
              Manage political parties and candidates registered for elections.
            </p>
          </div>

          <button
            className="candidate-btn candidate-btn--secondary"
            onClick={() => navigate("/admin/dashboard")}
            type="button"
          >
            ← Admin Dashboard
          </button>
        </div>

        {notice && (
          <div
            className="candidate-alert candidate-alert--success"
            role="status"
          >
            {notice}
            <button
              type="button"
              onClick={() => setNotice("")}
              aria-label="Dismiss notice"
            >
              ×
            </button>
          </div>
        )}

        {error && (
          <div
            className="candidate-alert candidate-alert--error"
            role="alert"
          >
            {error}
            <button
              type="button"
              onClick={() => setError("")}
              aria-label="Dismiss error"
            >
              ×
            </button>
          </div>
        )}

        <section className="candidate-stats">
          <article className="candidate-stat">
            <span className="candidate-stat__icon">♟</span>
            <div>
              <p>Total Candidates</p>
              <strong>{candidates.length}</strong>
            </div>
          </article>

          <article className="candidate-stat">
            <span className="candidate-stat__icon">⚑</span>
            <div>
              <p>Political Parties</p>
              <strong>{parties.length}</strong>
            </div>
          </article>

          <article className="candidate-stat">
            <span className="candidate-stat__icon">▣</span>
            <div>
              <p>Available Elections</p>
              <strong>{elections.length}</strong>
            </div>
          </article>
        </section>

        <section className="candidate-panel">
          <div className="candidate-panel__top">
            <div
              className="candidate-tabs"
              role="tablist"
              aria-label="Management sections"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "candidates"}
                className={
                  activeTab === "candidates" ? "is-active" : ""
                }
                onClick={() => {
                  setActiveTab("candidates");
                  setError("");
                }}
              >
                Candidates
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "parties"}
                className={
                  activeTab === "parties" ? "is-active" : ""
                }
                onClick={() => {
                  setActiveTab("parties");
                  setError("");
                }}
              >
                Political Parties
              </button>
            </div>

            <button
              type="button"
              className="candidate-btn candidate-btn--primary"
              onClick={
                activeTab === "candidates"
                  ? openNewCandidate
                  : openNewParty
              }
              disabled={
                activeTab === "candidates" &&
                (elections.length === 0 || loading)
              }
            >
              + {activeTab === "candidates" ? "Add Candidate" : "Add Party"}
            </button>
          </div>

          {activeTab === "candidates" ? (
            <>
              <div className="candidate-list-heading">
                <div>
                  <h2>Registered Candidates</h2>
                  <p>
                    Link each candidate to an election and, optionally, a party.
                  </p>
                </div>

                <input
                  type="search"
                  className="candidate-search"
                  placeholder="Search candidates, elections or parties..."
                  value={candidateSearch}
                  onChange={(event) =>
                    setCandidateSearch(event.target.value)
                  }
                  aria-label="Search candidates"
                />
              </div>

              {loading ? (
                <p className="candidate-empty">Loading candidates...</p>
              ) : elections.length === 0 ? (
                <p className="candidate-empty">
                  No elections are available. Create an election before adding
                  candidates.
                </p>
              ) : filteredCandidates.length === 0 ? (
                <p className="candidate-empty">
                  No candidates found. Add a candidate or change your search.
                </p>
              ) : (
                <div className="candidate-table-wrap">
                  <table className="candidate-table">
                    <thead>
                      <tr>
                        <th>Candidate</th>
                        <th>Election</th>
                        <th>Political Party</th>
                        <th>Actions</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredCandidates.map((candidate) => (
                        <tr key={candidate.id}>
                          <td>
                            <div className="candidate-name-cell">
                              <CandidateAvatar
                                name={candidate.full_name}
                                imageUrl={candidate.image_url}
                              />
                              <div>
                                <strong>{candidate.full_name}</strong>
                                <small>ID: {candidate.id}</small>
                              </div>
                            </div>
                          </td>

                          <td>{candidate.election_name || "—"}</td>

                          <td>
                            {candidate.party_name ? (
                              <span className="candidate-party-tag">
                                {candidate.party_abbreviation
                                  ? `${candidate.party_abbreviation} · `
                                  : ""}
                                {candidate.party_name}
                              </span>
                            ) : (
                              <span className="candidate-muted">
                                Independent / unassigned
                              </span>
                            )}
                          </td>

                          <td>
                            <div className="candidate-actions">
                              <button
                                type="button"
                                className="candidate-action candidate-action--edit"
                                onClick={() => openEditCandidate(candidate)}
                              >
                                Edit
                              </button>

                              <button
                                type="button"
                                className="candidate-action candidate-action--delete"
                                onClick={() => deleteCandidate(candidate)}
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="candidate-list-heading">
                <div>
                  <h2>Political Parties</h2>
                  <p>Maintain the party directory used across elections.</p>
                </div>

                <input
                  type="search"
                  className="candidate-search"
                  placeholder="Search parties..."
                  value={partySearch}
                  onChange={(event) => setPartySearch(event.target.value)}
                  aria-label="Search parties"
                />
              </div>

              {loading ? (
                <p className="candidate-empty">
                  Loading political parties...
                </p>
              ) : filteredParties.length === 0 ? (
                <p className="candidate-empty">
                  No political parties found. Add a party to get started.
                </p>
              ) : (
                <div className="candidate-table-wrap">
                  <table className="candidate-table">
                    <thead>
                      <tr>
                        <th>Party</th>
                        <th>Abbreviation</th>
                        <th>Registered Candidates</th>
                        <th>Actions</th>
                      </tr>
                    </thead>

                    <tbody>
                      {filteredParties.map((party) => (
                        <tr key={party.id}>
                          <td>
                            <div className="candidate-name-cell">
                              <CandidateAvatar
                                name={party.name}
                                isParty
                              />
                              <div>
                                <strong>{party.name}</strong>
                                <small>ID: {party.id}</small>
                              </div>
                            </div>
                          </td>

                          <td>{party.abbreviation || "—"}</td>
                          <td>{party.candidate_count ?? 0}</td>

                          <td>
                            <div className="candidate-actions">
                              <button
                                type="button"
                                className="candidate-action candidate-action--edit"
                                onClick={() => openEditParty(party)}
                              >
                                Edit
                              </button>

                              <button
                                type="button"
                                className="candidate-action candidate-action--delete"
                                onClick={() => deleteParty(party)}
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          <div className="candidate-panel__footer">
            <span>
              Showing{" "}
              {activeTab === "candidates"
                ? filteredCandidates.length
                : filteredParties.length}{" "}
              {activeTab === "candidates" ? "candidates" : "parties"}
            </span>

            <button
              type="button"
              className="candidate-refresh"
              onClick={loadData}
              disabled={loading}
            >
              ↻ Refresh data
            </button>
          </div>
        </section>

        {candidateModalOpen && (
          <div
            className="candidate-modal-backdrop"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !saving) {
                setCandidateModalOpen(false);
              }
            }}
          >
            <section
              className="candidate-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="candidate-modal-title"
            >
              <div className="candidate-modal__header">
                <div>
                  <p className="candidate-admin__eyebrow">
                    ELECTION RECORDS
                  </p>
                  <h2 id="candidate-modal-title">
                    {editingCandidate ? "Edit Candidate" : "Add Candidate"}
                  </h2>
                </div>

                <button
                  type="button"
                  className="candidate-modal__close"
                  onClick={() => setCandidateModalOpen(false)}
                  disabled={saving}
                  aria-label="Close candidate form"
                >
                  ×
                </button>
              </div>

              <form onSubmit={saveCandidate}>
                <label className="candidate-field">
                  <span>Candidate Full Name *</span>
                  <input
                    type="text"
                    value={candidateForm.full_name}
                    onChange={(event) =>
                      setCandidateForm({
                        ...candidateForm,
                        full_name: event.target.value,
                      })
                    }
                    placeholder="Enter candidate's full name"
                    maxLength={200}
                    required
                  />
                </label>

                <label className="candidate-field">
                  <span>Election *</span>
                  <select
                    value={candidateForm.election_id}
                    onChange={(event) =>
                      setCandidateForm({
                        ...candidateForm,
                        election_id: event.target.value,
                      })
                    }
                    required
                  >
                    <option value="">Select an election</option>
                    {elections.map((election) => (
                      <option key={election.id} value={election.id}>
                        {election.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="candidate-field">
                  <span>Political Party</span>
                  <select
                    value={candidateForm.party_id}
                    onChange={(event) =>
                      setCandidateForm({
                        ...candidateForm,
                        party_id: event.target.value,
                      })
                    }
                  >
                    <option value="">Independent / Unassigned</option>
                    {parties.map((party) => (
                      <option key={party.id} value={party.id}>
                        {party.abbreviation
                          ? `${party.abbreviation} — ${party.name}`
                          : party.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="candidate-field">
                  <span>Candidate Photo URL</span>
                  <input
                    type="url"
                    value={candidateForm.image_url}
                    onChange={(event) =>
                      setCandidateForm({
                        ...candidateForm,
                        image_url: event.target.value,
                      })
                    }
                    placeholder="https://example.com/candidate-photo.jpg"
                    maxLength={2048}
                  />
                  <small>
                    Enter a publicly accessible HTTPS image URL. Leave blank
                    if no photo is available.
                  </small>
                </label>

                {candidateForm.image_url.trim() && (
                  <div className="candidate-photo-preview">
                    <p>Photo preview</p>
                    <CandidateAvatar
                      name={candidateForm.full_name || "Candidate"}
                      imageUrl={candidateForm.image_url.trim()}
                    />
                  </div>
                )}

                {error && (
                  <p className="candidate-form-error" role="alert">
                    {error}
                  </p>
                )}

                <div className="candidate-modal__actions">
                  <button
                    type="button"
                    className="candidate-btn candidate-btn--secondary"
                    onClick={() => setCandidateModalOpen(false)}
                    disabled={saving}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="candidate-btn candidate-btn--primary"
                    disabled={saving || elections.length === 0}
                  >
                    {saving
                      ? "Saving..."
                      : editingCandidate
                      ? "Save Changes"
                      : "Add Candidate"}
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}

        {partyModalOpen && (
          <div
            className="candidate-modal-backdrop"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget && !saving) {
                setPartyModalOpen(false);
              }
            }}
          >
            <section
              className="candidate-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="party-modal-title"
            >
              <div className="candidate-modal__header">
                <div>
                  <p className="candidate-admin__eyebrow">
                    PARTY DIRECTORY
                  </p>
                  <h2 id="party-modal-title">
                    {editingParty
                      ? "Edit Political Party"
                      : "Add Political Party"}
                  </h2>
                </div>

                <button
                  type="button"
                  className="candidate-modal__close"
                  onClick={() => setPartyModalOpen(false)}
                  disabled={saving}
                  aria-label="Close party form"
                >
                  ×
                </button>
              </div>

              <form onSubmit={saveParty}>
                <label className="candidate-field">
                  <span>Political Party Name *</span>
                  <input
                    type="text"
                    value={partyForm.name}
                    onChange={(event) =>
                      setPartyForm({
                        ...partyForm,
                        name: event.target.value,
                      })
                    }
                    placeholder="Enter official party name"
                    maxLength={200}
                    required
                  />
                </label>

                <label className="candidate-field">
                  <span>Abbreviation</span>
                  <input
                    type="text"
                    value={partyForm.abbreviation}
                    onChange={(event) =>
                      setPartyForm({
                        ...partyForm,
                        abbreviation: event.target.value,
                      })
                    }
                    placeholder="e.g. ABC"
                    maxLength={30}
                  />
                  <small>Optional. Must be unique if supplied.</small>
                </label>

                {error && (
                  <p className="candidate-form-error" role="alert">
                    {error}
                  </p>
                )}

                <div className="candidate-modal__actions">
                  <button
                    type="button"
                    className="candidate-btn candidate-btn--secondary"
                    onClick={() => setPartyModalOpen(false)}
                    disabled={saving}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="candidate-btn candidate-btn--primary"
                    disabled={saving}
                  >
                    {saving
                      ? "Saving..."
                      : editingParty
                      ? "Save Changes"
                      : "Add Party"}
                  </button>
                </div>
              </form>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
