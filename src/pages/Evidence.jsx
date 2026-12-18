
import { useEffect, useMemo, useState } from "react";
import "../styles/evidence.css";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5001/api"
).replace(/\/+$/, "");

function firstValue(record, keys, fallback = "") {
  for (const key of keys) {
    const value = record?.[key];

    if (value !== undefined && value !== null && value !== "") {
      return value;
    }
  }

  return fallback;
}

function formatNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number.toLocaleString() : "—";
}

function normalizeRecord(record, index) {
  const election = firstValue(record, [
    "election_name",
    "election_title",
    "election",
  ], "Election not specified");

  const candidate = firstValue(record, [
    "candidate_name",
    "full_name",
    "candidate",
  ], "Candidate not specified");

  const party = firstValue(record, [
    "party_name",
    "party_abbreviation",
    "party",
  ], "Party not specified");

  const pollingUnit = firstValue(record, [
    "polling_unit_name",
    "polling_unit",
    "unit_name",
  ], "Polling unit not specified");

  const state = firstValue(record, ["state_name", "state"], "");
  const lga = firstValue(record, [
    "lga_name",
    "local_government_area",
    "lga",
  ], "");
  const ward = firstValue(record, ["ward_name", "ward"], "");

  const status = firstValue(record, [
    "verification_status",
    "result_sheet_status",
    "status",
  ], "verified");

  const publishedAt = firstValue(record, [
    "published_at",
    "reviewed_at",
    "created_at",
  ], "");

  return {
    id: String(firstValue(record, [
      "candidate_result_id",
      "result_id",
      "id",
    ], `record-${index + 1}`)),
    election: String(election),
    candidate: String(candidate),
    party: String(party),
    pollingUnit: String(pollingUnit),
    state: String(state),
    lga: String(lga),
    ward: String(ward),
    location: [ward, lga, state].filter(Boolean).join(", ") ||
      "Location not provided",
    votes: firstValue(record, [
      "votes",
      "vote_count",
      "votes_count",
      "total_votes",
    ], null),
    status: String(status).toLowerCase(),
    publishedAt,
    raw: record,
  };
}

function isVerified(record) {
  return record.status === "verified" &&
    (
      !record.raw.result_sheet_status ||
      String(record.raw.result_sheet_status).toLowerCase() === "published"
    );
}

function StatusBadge({ record }) {
  const verified = isVerified(record);

  return (
    <span className={`ev-status ${verified ? "is-verified" : "is-other"}`}>
      <span className="ev-status-dot" />
      {verified ? "Verified record" : record.status.replaceAll("_", " ")}
    </span>
  );
}

function MetricCard({ label, value, detail, icon }) {
  return (
    <article className="ev-metric-card">
      <div className="ev-metric-top">
        <span>{label}</span>
        <span className="ev-metric-icon" aria-hidden="true">{icon}</span>
      </div>
      <strong>{value}</strong>
      <p>{detail}</p>
    </article>
  );
}

function EvidenceIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M7 3.75h7l4.25 4.5v12H7a2 2 0 0 1-2-2v-12a2.5 2.5 0 0 1 2-2.5Z" />
      <path d="M14 4v5h4M8.5 13h6M8.5 16.5h6" />
    </svg>
  );
}

export default function Evidence() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [electionFilter, setElectionFilter] = useState("all");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadRecords() {
      setLoading(true);
      setError("");

      try {
        const response = await fetch(`${API_URL}/public-results`, {
          signal: controller.signal,
          headers: { Accept: "application/json" },
        });

        if (!response.ok) {
          throw new Error(
            `The public records service returned HTTP ${response.status}.`
          );
        }

        const payload = await response.json();

        const list = Array.isArray(payload)
          ? payload
          : payload.results ??
            payload.data ??
            payload.records ??
            [];

        if (!Array.isArray(list)) {
          throw new Error(
            "The public records endpoint returned an unexpected response."
          );
        }

        setRecords(list.map(normalizeRecord));
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message || "Unable to load public records.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadRecords();

    return () => controller.abort();
  }, [refreshKey]);

  const elections = useMemo(
    () => [...new Set(records.map((record) => record.election))].sort(),
    [records]
  );

  const verifiedRecords = useMemo(
    () => records.filter(isVerified),
    [records]
  );

  const filteredRecords = useMemo(() => {
    const term = search.trim().toLowerCase();

    return records.filter((record) => {
      const searchable = [
        record.id,
        record.election,
        record.candidate,
        record.party,
        record.pollingUnit,
        record.location,
        record.state,
        record.lga,
        record.ward,
      ].join(" ").toLowerCase();

      const matchesSearch = !term || searchable.includes(term);
      const matchesElection =
        electionFilter === "all" || record.election === electionFilter;

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "verified" && isVerified(record)) ||
        (statusFilter === "other" && !isVerified(record));

      return matchesSearch && matchesElection && matchesStatus;
    });
  }, [records, search, electionFilter, statusFilter]);

  const uniquePollingUnits = useMemo(
    () => new Set(
      verifiedRecords
        .filter((record) => record.pollingUnit !== "Polling unit not specified")
        .map((record) => `${record.election}-${record.pollingUnit}-${record.location}`)
    ).size,
    [verifiedRecords]
  );

  const verifiedVotes = useMemo(
    () => verifiedRecords.reduce((total, record) => {
      const votes = Number(record.votes);
      return total + (Number.isFinite(votes) ? votes : 0);
    }, 0),
    [verifiedRecords]
  );

  function clearFilters() {
    setSearch("");
    setElectionFilter("all");
    setStatusFilter("all");
  }

  return (
    <main className="evidence-dashboard">
      <aside className="ev-sidebar">
        <a href="/" className="ev-brand" aria-label="BallotLens home">
          <img
            src="/ballotlens-international-logo.png"
            alt=""
            onError={(event) => {
              event.currentTarget.style.display = "none";
            }}
          />
          <span>
            <strong>ElectraWatch</strong>
            <small>INTERNATIONAL</small>
          </span>
        </a>

        <div className="ev-sidebar-label">WORKSPACE</div>

        <nav className="ev-sidebar-nav" aria-label="Evidence navigation">
          <a href="#ev-overview" className="active">
            <span>▦</span> Overview
          </a>
          <a href="#ev-records">
            <span>▤</span> Public records
          </a>
          <a href="#ev-coverage">
            <span>◎</span> Geographic coverage
          </a>
          <a href="/methodology">
            <span>≡</span> Methodology
          </a>
        </nav>

        <div className="ev-sidebar-label">RECORD STATUS</div>

        <button
          type="button"
          className={`ev-sidebar-filter ${statusFilter === "all" ? "selected" : ""}`}
          onClick={() => setStatusFilter("all")}
        >
          <span className="ev-filter-dot all-dot" /> All records
          <span className="ev-sidebar-count">{records.length}</span>
        </button>

        <button
          type="button"
          className={`ev-sidebar-filter ${statusFilter === "verified" ? "selected" : ""}`}
          onClick={() => setStatusFilter("verified")}
        >
          <span className="ev-filter-dot green-dot" /> Verified
          <span className="ev-sidebar-count">{verifiedRecords.length}</span>
        </button>

        <button
          type="button"
          className={`ev-sidebar-filter ${statusFilter === "other" ? "selected" : ""}`}
          onClick={() => setStatusFilter("other")}
        >
          <span className="ev-filter-dot amber-dot" /> Other statuses
          <span className="ev-sidebar-count">
            {records.length - verifiedRecords.length}
          </span>
        </button>

        <div className="ev-sidebar-bottom">
          <span className="ev-live-indicator" />
          <div>
            <strong>Public data connection</strong>
            <small>{error ? "Connection issue" : loading ? "Connecting…" : "Public API"}</small>
          </div>
        </div>
      </aside>

      <div className="ev-main">
        <header className="ev-topbar">
          <div className="ev-breadcrumb">
            <span>ElectraWatch</span><span>/</span><strong>Evidence explorer</strong>
          </div>
          <div className="ev-topbar-right">
            <span className="ev-public-pill">
              <span /> Public records
            </span>
            <button
              type="button"
              className="ev-refresh-button"
              onClick={() => setRefreshKey((key) => key + 1)}
              disabled={loading}
            >
              ↻ <span>Refresh</span>
            </button>
          </div>
        </header>

        <section className="ev-content" id="ev-overview">
          <div className="ev-page-heading">
            <div>
              <div className="ev-eyebrow">
                <span className="ev-eyebrow-line" />
                ELECTION INTELLIGENCE
              </div>
              <h1>Evidence <span>&amp; records.</span></h1>
              <p>
                Explore published election results backed by verified
                candidate records in the ElectraWatch database.
              </p>
            </div>
            <div className="ev-updated-chip">
              <span className="ev-live-indicator" />
              {loading ? "Updating records" : "Connected to public API"}
            </div>
          </div>

          {error && (
            <div className="ev-alert" role="alert">
              <div>
                <strong>Unable to load public records</strong>
                <p>{error}</p>
                <small>
                  Check that the backend is running and the frontend API URL
                  points to the correct server.
                </small>
              </div>
              <button
                type="button"
                onClick={() => setRefreshKey((key) => key + 1)}
              >
                Try again
              </button>
            </div>
          )}

          <div className="ev-metrics">
            <MetricCard
              label="Public records"
              value={loading ? "—" : formatNumber(records.length)}
              detail="Records returned by the public API"
              icon="▤"
            />
            <MetricCard
              label="Verified records"
              value={loading ? "—" : formatNumber(verifiedRecords.length)}
              detail="Records marked verified"
              icon="✓"
            />
            <MetricCard
              label="Polling units represented"
              value={loading ? "—" : formatNumber(uniquePollingUnits)}
              detail="Distinct units in verified records"
              icon="◎"
            />
            <MetricCard
              label="Votes in returned records"
              value={loading ? "—" : formatNumber(verifiedVotes)}
              detail="Sum of available verified vote counts"
              icon="↗"
            />
          </div>

          <section className="ev-panel ev-records-panel" id="ev-records">
            <div className="ev-panel-heading">
              <div>
                <div className="ev-eyebrow">PUBLIC DATASET</div>
                <h2>Published election records</h2>
                <p>
                  Browse results that the public API makes available.
                </p>
              </div>
              <span className="ev-result-count">
                {loading ? "Loading…" : `${filteredRecords.length} records`}
              </span>
            </div>

            <div className="ev-toolbar">
              <label className="ev-search">
                <span aria-hidden="true">⌕</span>
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search candidate, party, polling unit…"
                  aria-label="Search public records"
                />
              </label>

              <label className="ev-select-wrap">
                <span className="ev-sr-only">Filter by election</span>
                <select
                  value={electionFilter}
                  onChange={(event) => setElectionFilter(event.target.value)}
                >
                  <option value="all">All elections</option>
                  {elections.map((election) => (
                    <option key={election} value={election}>{election}</option>
                  ))}
                </select>
              </label>

              <button
                type="button"
                className="ev-clear-button"
                onClick={clearFilters}
              >
                Reset
              </button>
            </div>

            {loading ? (
              <div className="ev-state-panel">
                <div className="ev-loader" />
                <h3>Loading public records</h3>
                <p>Retrieving the latest records from ElectraWatch.</p>
              </div>
            ) : !error && filteredRecords.length === 0 ? (
              <div className="ev-state-panel">
                <div className="ev-empty-icon"><EvidenceIcon /></div>
                <h3>
                  {records.length === 0
                    ? "No public records available yet"
                    : "No matching records"}
                </h3>
                <p>
                  {records.length === 0
                    ? "Published, verified results will appear here when they are available through the public API."
                    : "Try changing your search or filters to see other records."}
                </p>
                {(search || statusFilter !== "all" || electionFilter !== "all") && (
                  <button type="button" className="ev-clear-button" onClick={clearFilters}>
                    Clear filters
                  </button>
                )}
              </div>
            ) : (
              <div className="ev-record-list">
                {filteredRecords.map((record) => (
                  <article className="ev-record-card" key={record.id}>
                    <div className="ev-record-icon">
                      <EvidenceIcon />
                    </div>

                    <div className="ev-record-body">
                      <div className="ev-record-meta">
                        <span className="ev-record-id">RECORD #{record.id}</span>
                        <StatusBadge record={record} />
                      </div>

                      <h3>{record.candidate}</h3>
                      <p className="ev-record-election">{record.election}</p>

                      <div className="ev-record-detail-grid">
                        <div>
                          <span>Political party</span>
                          <strong>{record.party}</strong>
                        </div>
                        <div>
                          <span>Polling unit</span>
                          <strong>{record.pollingUnit}</strong>
                        </div>
                        <div>
                          <span>Location</span>
                          <strong>{record.location}</strong>
                        </div>
                        <div>
                          <span>Recorded votes</span>
                          <strong>
                            {record.votes === null ? "Not provided" : formatNumber(record.votes)}
                          </strong>
                        </div>
                      </div>

                      {record.publishedAt && (
                        <div className="ev-record-footer">
                          <span>
                            Date recorded: {String(record.publishedAt).slice(0, 10)}
                          </span>
                          <span>Source: ElectraWatch public records API</span>
                        </div>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <div className="ev-bottom-grid">
            <section className="ev-panel ev-coverage-panel" id="ev-coverage">
              <div className="ev-panel-heading">
                <div>
                  <div className="ev-eyebrow">GEOGRAPHIC DISTRIBUTION</div>
                  <h2>Record coverage</h2>
                  <p>Verified records grouped by state when state data is available.</p>
                </div>
              </div>

              {loading ? (
                <p className="ev-muted-text">Loading geographic data…</p>
              ) : (
                (() => {
                  const locations = new Map();

                  verifiedRecords.forEach((record) => {
                    const name = record.state || "State not provided";
                    locations.set(name, (locations.get(name) || 0) + 1);
                  });

                  const groups = [...locations.entries()]
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 6);
                  const max = Math.max(1, ...groups.map(([, count]) => count));

                  return groups.length ? (
                    <div className="ev-coverage-list">
                      {groups.map(([name, count]) => (
                        <div className="ev-coverage-row" key={name}>
                          <div className="ev-coverage-label">
                            <span>{name}</span><strong>{formatNumber(count)}</strong>
                          </div>
                          <div className="ev-coverage-track">
                            <span style={{ width: `${(count / max) * 100}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="ev-mini-empty">
                      Geographic coverage will appear when verified records
                      include state information.
                    </div>
                  );
                })()
              )}
            </section>

            <section className="ev-panel ev-integrity-panel">
              <div className="ev-panel-heading">
                <div>
                  <div className="ev-eyebrow">DATA INTEGRITY</div>
                  <h2>Publication safeguards</h2>
                </div>
                <span className="ev-integrity-icon">✓</span>
              </div>

              <div className="ev-integrity-item">
                <span className="ev-integrity-check">✓</span>
                <div>
                  <strong>Published result sheets</strong>
                  <p>The public results endpoint restricts output to published sheets.</p>
                </div>
              </div>

              <div className="ev-integrity-item">
                <span className="ev-integrity-check">✓</span>
                <div>
                  <strong>Verified candidate records</strong>
                  <p>Candidate results must carry a verified status to appear publicly.</p>
                </div>
              </div>

              <div className="ev-integrity-note">
                This page does not expose private submissions, original evidence
                files, or unpublished review material.
              </div>
            </section>
          </div>

          <footer className="ev-footer">
            <span>ElectraWatch International</span>
            <span>Election evidence. Transparency. Accountability.</span>
          </footer>
        </section>
      </div>
    </main>
  );
}
