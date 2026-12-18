
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../styles/admin-agents.css";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5001/api"
).replace(/\/$/, "");

function normalizeStatus(value) {
  return typeof value === "string" && value.trim()
    ? value.trim().toLowerCase()
    : "pending";
}

export default function AdminAgents() {
  const navigate = useNavigate();

  const [agents, setAgents] = useState([]);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const getToken = () => localStorage.getItem("ballotLensToken");

  const loadAgents = useCallback(async () => {
    const token = getToken();

    if (!token) {
      navigate("/admin/login");
      return;
    }

    setLoading(true);
    setError("");
    setNotice("");

    try {
      const response = await fetch(`${API_URL}/admin/agents`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        setError(
          response.status === 401
            ? "Your session may have expired. Please sign in again."
            : data.message ||
                "Your account is not authorised to manage agents."
        );
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to load agent accounts.");
      }

      setAgents(Array.isArray(data.agents) ? data.agents : []);
    } catch (err) {
      setError(
        err.message ||
          "Could not connect to the server. Check your backend connection."
      );
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadAgents();
  }, [loadAgents]);

  const filteredAgents = useMemo(() => {
    const term = search.trim().toLowerCase();

    return agents.filter((agent) => {
      const status = normalizeStatus(agent.agent_status);

      const matchesStatus = filter === "all" || status === filter;

      const searchableText = [
        agent.full_name,
        agent.email,
        agent.phone_number,
        agent.organisation_name,
        status,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return matchesStatus && searchableText.includes(term);
    });
  }, [agents, filter, search]);

  const counts = useMemo(() => {
    const statusCounts = {
      all: agents.length,
      pending: 0,
      approved: 0,
      rejected: 0,
    };

    agents.forEach((agent) => {
      const status = normalizeStatus(agent.agent_status);

      if (Object.prototype.hasOwnProperty.call(statusCounts, status)) {
        statusCounts[status] += 1;
      }
    });

    return statusCounts;
  }, [agents]);

  async function updateAgentStatus(agent, status) {
    if (!["approved", "rejected"].includes(status)) {
      setError("Invalid agent status requested.");
      return;
    }

    const action = status === "approved" ? "approve" : "reject";

    const confirmed = window.confirm(
      `Are you sure you want to ${action} ${
        agent.full_name || "this agent"
      }?`
    );

    if (!confirmed) return;

    setUpdatingId(agent.id);
    setError("");
    setNotice("");

    try {
      const token = getToken();

      if (!token) {
        navigate("/admin/login");
        return;
      }

      const response = await fetch(
        `${API_URL}/admin/agents/${agent.id}/status`,
        {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ status }),
        }
      );

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        throw new Error(
          data.message ||
            "Your session has expired or you are not authorised to perform this action."
        );
      }

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Unable to update agent status.");
      }

      setAgents((currentAgents) =>
        currentAgents.map((item) =>
          String(item.id) === String(agent.id)
            ? { ...item, ...data.agent }
            : item
        )
      );

      setNotice(data.message || `Agent ${status} successfully.`);
    } catch (err) {
      setError(err.message || "Could not update this agent.");
    } finally {
      setUpdatingId(null);
    }
  }

  function handleLogout() {
    localStorage.removeItem("ballotLensToken");
    localStorage.removeItem("ballotLensUser");
    navigate("/admin/login");
  }

  return (
    <div className="admin-agents-page">
      <aside className="admin-agents-sidebar">
        <Link to="/admin/dashboard" className="admin-agents-brand">
          <span className="admin-agents-brand-mark">E</span>
          <span>
            <strong>ElectraWatch</strong>
            <small>ADMINISTRATION</small>
          </span>
        </Link>

        <div className="admin-agents-nav-label">WORKSPACE</div>

        <nav className="admin-agents-nav">
          <Link to="/admin/dashboard">
            <span aria-hidden="true">⌂</span> Dashboard
          </Link>

          <Link to="/admin/agents" className="active">
            <span aria-hidden="true">♟</span> Agent Management
          </Link>

          <Link to="/admin/result-sheets">
            <span aria-hidden="true">▤</span> Result Sheets
          </Link>

          <Link to="/admin/elections">
            <span aria-hidden="true">◎</span> Elections
          </Link>

          <Link to="/admin/polling-units">
            <span aria-hidden="true">⌖</span> Polling Units
          </Link>

          <Link to="/admin/candidates">
            <span aria-hidden="true">♙</span> Candidates &amp; Parties
          </Link>

          <Link to="/admin/results">
            <span aria-hidden="true">▣</span> Published Results
          </Link>
        </nav>

        <div className="admin-agents-sidebar-bottom">
          <div className="admin-agents-security">
            <span aria-hidden="true">●</span>
            <div>
              <strong>Secure workspace</strong>
              <small>Administrator access</small>
            </div>
          </div>

          <button
            type="button"
            className="admin-agents-logout"
            onClick={handleLogout}
          >
            ↪ Sign out
          </button>
        </div>
      </aside>

      <main className="admin-agents-main">
        <header className="admin-agents-topbar">
          <div>
            <p className="admin-agents-eyebrow">ADMINISTRATION / USERS</p>
            <h1>Agent Management</h1>
            <p className="admin-agents-subtitle">
              Review observer applications and manage agent approval.
            </p>
          </div>

          <button
            type="button"
            className="admin-agents-refresh"
            onClick={loadAgents}
            disabled={loading}
          >
            {loading ? "Loading..." : "↻ Refresh"}
          </button>
        </header>

        {error && (
          <div className="admin-agents-alert error" role="alert">
            {error}

            {(error.toLowerCase().includes("session") ||
              error.toLowerCase().includes("sign in")) && (
              <button
                type="button"
                onClick={handleLogout}
                style={{ marginLeft: "12px" }}
              >
                Sign in again
              </button>
            )}
          </div>
        )}

        {notice && (
          <div className="admin-agents-alert success" role="status">
            {notice}
          </div>
        )}

        <section className="admin-agents-stat-grid">
          <article className="admin-agents-stat-card">
            <span className="admin-agents-stat-icon" aria-hidden="true">
              ♟
            </span>
            <p>Total agents</p>
            <strong>{counts.all}</strong>
            <small>Registered observer accounts</small>
          </article>

          <article className="admin-agents-stat-card pending">
            <span className="admin-agents-stat-icon" aria-hidden="true">
              ◷
            </span>
            <p>Pending review</p>
            <strong>{counts.pending}</strong>
            <small>Awaiting an administrator decision</small>
          </article>

          <article className="admin-agents-stat-card approved">
            <span className="admin-agents-stat-icon" aria-hidden="true">
              ✓
            </span>
            <p>Approved</p>
            <strong>{counts.approved}</strong>
            <small>Approved observer accounts</small>
          </article>

          <article className="admin-agents-stat-card rejected">
            <span className="admin-agents-stat-icon" aria-hidden="true">
              ×
            </span>
            <p>Rejected</p>
            <strong>{counts.rejected}</strong>
            <small>Applications not approved</small>
          </article>
        </section>

        <section className="admin-agents-content">
          <div className="admin-agents-content-heading">
            <div>
              <h2>Registered agents</h2>
              <p>Review account details and application status.</p>
            </div>

            <span className="admin-agents-total">
              {filteredAgents.length} shown
            </span>
          </div>

          <div className="admin-agents-toolbar">
            <div className="admin-agents-search">
              <span aria-hidden="true">⌕</span>
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name, email or organisation..."
                aria-label="Search agents"
              />
            </div>

            <div className="admin-agents-filters">
              {[
                ["all", "All agents"],
                ["pending", "Pending"],
                ["approved", "Approved"],
                ["rejected", "Rejected"],
              ].map(([value, label]) => (
                <button
                  type="button"
                  key={value}
                  className={filter === value ? "selected" : ""}
                  onClick={() => setFilter(value)}
                >
                  {label}
                  <span>{counts[value]}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="admin-agents-table-wrap">
            <table className="admin-agents-table">
              <thead>
                <tr>
                  <th>AGENT</th>
                  <th>ORGANISATION</th>
                  <th>PHONE</th>
                  <th>STATUS</th>
                  <th>ACTIONS</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="5" className="admin-agents-empty">
                      Loading agent accounts...
                    </td>
                  </tr>
                ) : filteredAgents.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="admin-agents-empty">
                      <strong>No agents found</strong>
                      <span>
                        Try another search or status filter.
                      </span>
                    </td>
                  </tr>
                ) : (
                  filteredAgents.map((agent) => {
                    const status = normalizeStatus(agent.agent_status);

                    return (
                      <tr key={agent.id}>
                        <td>
                          <div className="admin-agents-person">
                            <div className="admin-agents-avatar">
                              {(agent.full_name || "A")
                                .trim()
                                .charAt(0)
                                .toUpperCase()}
                            </div>

                            <div className="admin-agents-person-details">
                              <strong>
                                {agent.full_name || "Unnamed agent"}
                              </strong>
                              <span>
                                {agent.email || "No email provided"}
                              </span>
                              <small>Agent ID: {agent.id}</small>
                            </div>
                          </div>
                        </td>

                        <td>
                          {agent.organisation_name || "Not provided"}
                        </td>

                        <td>{agent.phone_number || "Not provided"}</td>

                        <td>
                          <span
                            className={`admin-agents-status ${status}`}
                          >
                            <span className="status-dot" />
                            {status.replace(/_/g, " ")}
                          </span>
                        </td>

                        <td>
                          <div className="admin-agents-actions">
                            {status === "pending" ? (
                              <>
                                <button
                                  type="button"
                                  className="agent-approve-button"
                                  disabled={updatingId === agent.id}
                                  onClick={() =>
                                    updateAgentStatus(agent, "approved")
                                  }
                                >
                                  {updatingId === agent.id
                                    ? "Saving..."
                                    : "Approve"}
                                </button>

                                <button
                                  type="button"
                                  className="agent-reject-button"
                                  disabled={updatingId === agent.id}
                                  onClick={() =>
                                    updateAgentStatus(agent, "rejected")
                                  }
                                >
                                  Reject
                                </button>
                              </>
                            ) : (
                              <span className="admin-agents-no-action">
                                No action needed
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <footer className="admin-agents-table-footer">
            <span>
              Showing {filteredAgents.length} of {agents.length} agent
              accounts
            </span>
            <span>
              ElectraWatch · Elections. Evidence. Accountability.
            </span>
          </footer>
        </section>
      </main>
    </div>
  );
}
