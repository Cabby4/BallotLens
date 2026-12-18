
import { useCallback, useEffect, useMemo, useState } from "react";
import SectionLabel from "../components/SectionLabel";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5001/api"
).replace(/\/+$/, "");

function formatDate(date) {
  if (!date) return "Not recorded";

  const parsed = new Date(`${String(date).slice(0, 10)}T00:00:00`);

  if (Number.isNaN(parsed.getTime())) return "Not recorded";

  return parsed.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatNumber(value) {
  return Number(value || 0).toLocaleString("en-NG");
}

function getInitials(name) {
  return String(name || "Candidate")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function CandidateCard({ candidate, totalVotes, rank }) {
  const [imageFailed, setImageFailed] = useState(false);

  const percentage =
    totalVotes > 0 ? (candidate.votes / totalVotes) * 100 : 0;

  return (
    <article className="candidate-score-card">
      <div className="candidate-card-topline">
        <span className="candidate-card-rank">
          CANDIDATE {String(rank).padStart(2, "0")}
        </span>

        {candidate.party_abbreviation && (
          <span className="candidate-party-badge">
            {candidate.party_abbreviation}
          </span>
        )}
      </div>

      <div className="candidate-card-profile">
        <div className="candidate-score-photo">
          {candidate.image_url && !imageFailed ? (
            <img
              src={candidate.image_url}
              alt={candidate.candidate_name || "Candidate portrait"}
              loading="lazy"
              onError={() => setImageFailed(true)}
            />
          ) : (
            <div className="candidate-score-placeholder">
              {getInitials(candidate.candidate_name)}
            </div>
          )}
        </div>

        <div className="candidate-profile-details">
          <h3>{candidate.candidate_name || "Name not recorded"}</h3>

          <p className="candidate-score-party">
            {candidate.party_name || "Political party not recorded"}
          </p>

          {candidate.party_abbreviation && (
            <span className="candidate-party-name">
              Party code: {candidate.party_abbreviation}
            </span>
          )}
        </div>
      </div>

      <div className="candidate-vote-block">
        <span className="candidate-vote-label">Total votes recorded</span>

        <strong className="candidate-vote-total">
          {formatNumber(candidate.votes)}
        </strong>

        <div className="candidate-share-row">
          <span>Share of recorded candidate votes</span>
          <strong>{percentage.toFixed(2)}%</strong>
        </div>

        <div
          className="candidate-score-track"
          role="progressbar"
          aria-label={`${candidate.candidate_name} vote share`}
          aria-valuenow={Number(percentage.toFixed(2))}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="candidate-score-fill"
            style={{ width: `${Math.min(100, percentage)}%` }}
          />
        </div>
      </div>

      <div className="candidate-card-footer">
        <span>
          <span className="candidate-status-dot" />
          Published records
        </span>
        <span>{candidate.pollingUnits.toLocaleString()} units</span>
      </div>
    </article>
  );
}

function ElectionSummary({ election, totalVotes }) {
  return (
    <div className="results-overview-grid">
      <article className="results-overview-card">
        <span>Total candidate votes</span>
        <strong>{formatNumber(totalVotes)}</strong>
        <small>Across the returned published records</small>
      </article>

      <article className="results-overview-card">
        <span>Polling units represented</span>
        <strong>{formatNumber(election.pollingUnits)}</strong>
        <small>Distinct units with returned candidate records</small>
      </article>

      <article className="results-overview-card">
        <span>Candidates listed</span>
        <strong>{formatNumber(election.candidates.length)}</strong>
        <small>From the published API response</small>
      </article>
    </div>
  );
}

export default function Results() {
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);
  const [selectedElection, setSelectedElection] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const loadResults = useCallback(async (signal) => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/public-results`, {
        signal,
        headers: { Accept: "application/json" },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to load published election results."
        );
      }

      setResults(Array.isArray(data.results) ? data.results : []);
      setLastUpdated(new Date());
    } catch (err) {
      if (err.name !== "AbortError") {
        setError(err.message || "Unable to load election results.");
      }
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    loadResults(controller.signal);

    return () => controller.abort();
  }, [loadResults, refreshKey]);

  // Aggregate the candidate rows across polling units for each election.
  const elections = useMemo(() => {
    const electionMap = new Map();

    for (const row of results) {
      const electionKey = String(
        row.election_id ?? row.election_name ?? "unknown-election"
      );

      if (!electionMap.has(electionKey)) {
        electionMap.set(electionKey, {
          id: electionKey,
          name: row.election_name || "Election results",
          type: row.election_type || "Election",
          date: row.election_date || null,
          country: row.country || "Country not recorded",
          candidateMap: new Map(),
          pollingUnitSet: new Set(),
        });
      }

      const election = electionMap.get(electionKey);

      const unitKey =
        row.polling_unit_id != null
          ? String(row.polling_unit_id)
          : row.polling_unit_code || null;

      if (unitKey) election.pollingUnitSet.add(unitKey);

      const candidateKey = String(
        row.candidate_id ??
          `${row.candidate_name || "unknown"}-${row.party_abbreviation || ""}`
      );

      if (!election.candidateMap.has(candidateKey)) {
        election.candidateMap.set(candidateKey, {
          candidate_id: candidateKey,
          candidate_name: row.candidate_name || "Name not recorded",
          party_name: row.party_name || "",
          party_abbreviation: row.party_abbreviation || "",
          image_url: row.image_url || "",
          votes: 0,
          pollingUnitSet: new Set(),
        });
      }

      const candidate = election.candidateMap.get(candidateKey);

      // Sum this candidate's published vote count across polling units.
      candidate.votes += Math.max(0, Number(row.votes_count) || 0);

      if (unitKey) candidate.pollingUnitSet.add(unitKey);

      // Fill missing optional details if later records contain them.
      if (!candidate.image_url && row.image_url) {
        candidate.image_url = row.image_url;
      }
      if (!candidate.party_name && row.party_name) {
        candidate.party_name = row.party_name;
      }
      if (!candidate.party_abbreviation && row.party_abbreviation) {
        candidate.party_abbreviation = row.party_abbreviation;
      }
    }

    return Array.from(electionMap.values())
      .map((election) => {
        const candidates = Array.from(election.candidateMap.values())
          .map((candidate) => ({
            ...candidate,
            pollingUnits: candidate.pollingUnitSet.size,
          }))
          .sort((a, b) => b.votes - a.votes);

        const totalVotes = candidates.reduce(
          (sum, candidate) => sum + candidate.votes,
          0
        );

        return {
          id: election.id,
          name: election.name,
          type: election.type,
          date: election.date,
          country: election.country,
          pollingUnits: election.pollingUnitSet.size,
          candidates,
          totalVotes,
        };
      })
      .sort((a, b) => {
        const dateA = a.date ? new Date(a.date).getTime() : 0;
        const dateB = b.date ? new Date(b.date).getTime() : 0;
        return dateB - dateA;
      });
  }, [results]);

  const visibleElections = useMemo(() => {
    return elections
      .filter(
        (election) =>
          selectedElection === "all" || election.id === selectedElection
      )
      .map((election) => {
        const term = searchTerm.trim().toLowerCase();

        if (!term) return election;

        return {
          ...election,
          candidates: election.candidates.filter((candidate) =>
            [
              candidate.candidate_name,
              candidate.party_name,
              candidate.party_abbreviation,
            ]
              .join(" ")
              .toLowerCase()
              .includes(term)
          ),
        };
      });
  }, [elections, selectedElection, searchTerm]);

  return (
    <main className="results-page">
      <section className="results-hero">
        <div className="results-container">
          <SectionLabel>PUBLIC ELECTION DATA</SectionLabel>

          <div className="results-hero-grid">
            <div>
              <span className="results-eyebrow">
                ELECTRAWATCH INTERNATIONAL
              </span>

              <h1>Live Election Results</h1>

              <p className="results-hero-subtitle">
                Compare candidates, follow published vote totals, and
                examine election data backed by evidence.
              </p>

              <div className="results-hero-status">
                <span className="candidate-status-dot" />
                {loading
                  ? "Retrieving published records..."
                  : error
                    ? "Results connection unavailable"
                    : "Showing published records"}
              </div>
            </div>

            <div className="results-hero-side">
              <span className="results-hero-side-label">
                ELECTION TRANSPARENCY
              </span>
              <strong>Every result deserves evidence.</strong>
              <span>
                Candidate totals are calculated from records returned by
                the ElectraWatch public-results API.
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="results-content results-container">
        <div className="results-toolbar">
          <div>
            <span className="results-section-kicker">THE RESULTS BOARD</span>
            <h2>Compare candidates</h2>
            <p>
              Each candidate has an individual card, arranged side by side
              for easier comparison.
            </p>
          </div>

          <button
            type="button"
            className="results-refresh-button"
            onClick={() => setRefreshKey((key) => key + 1)}
            disabled={loading}
          >
            <span aria-hidden="true">↻</span>
            {loading ? "Refreshing..." : "Refresh results"}
          </button>
        </div>

        {lastUpdated && !error && (
          <p className="results-last-updated">
            Last successfully retrieved:{" "}
            {lastUpdated.toLocaleTimeString("en-NG", {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            })}
          </p>
        )}

        {!loading && !error && elections.length > 0 && (
          <div className="results-filters">
            <label className="results-filter-field">
              <span>Election</span>
              <select
                value={selectedElection}
                onChange={(event) => setSelectedElection(event.target.value)}
              >
                <option value="all">All elections</option>
                {elections.map((election) => (
                  <option key={election.id} value={election.id}>
                    {election.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="results-filter-field results-search-field">
              <span>Search candidate or party</span>
              <input
                type="search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Enter candidate or party name"
              />
            </label>
          </div>
        )}

        {loading && (
          <div className="results-state">
            <div className="results-loader" />
            <h2>Loading published results</h2>
            <p>Retrieving candidate and polling-unit records.</p>
          </div>
        )}

        {!loading && error && (
          <div className="results-state results-error">
            <h2>Results temporarily unavailable</h2>
            <p>{error}</p>
            <button
              type="button"
              className="results-retry-button"
              onClick={() => setRefreshKey((key) => key + 1)}
            >
              Try again
            </button>
          </div>
        )}

        {!loading && !error && elections.length === 0 && (
          <div className="results-state">
            <div className="results-empty-icon">📊</div>
            <h2>No published results yet</h2>
            <p>
              Candidate cards will appear when verified results are
              published and returned by the public-results API.
            </p>
          </div>
        )}

        {!loading &&
          !error &&
          visibleElections.map((election) => (
            <section className="results-election-board" key={election.id}>
              <div className="results-election-heading">
                <div>
                  <span className="results-status">
                    PUBLISHED DATA
                  </span>
                  <h2>{election.name}</h2>
                  <p>
                    {[
                      election.type,
                      election.country,
                      formatDate(election.date),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>

                <div className="results-election-heading-mark">
                  <span>BL</span>
                  <div>
                    <strong>ElectraWatch</strong>
                    <small>Evidence-led results</small>
                  </div>
                </div>
              </div>

              <ElectionSummary
                election={election}
                totalVotes={election.totalVotes}
              />

              {election.candidates.length > 0 ? (
                <div className="candidate-score-grid">
                  {election.candidates.map((candidate, index) => (
                    <CandidateCard
                      key={candidate.candidate_id}
                      candidate={candidate}
                      totalVotes={election.totalVotes}
                      rank={index + 1}
                    />
                  ))}
                </div>
              ) : (
                <div className="results-state results-filter-empty">
                  <h3>No matching candidates</h3>
                  <p>Try a different candidate or party name.</p>
                </div>
              )}

              <div className="results-method-note">
                <strong>Understanding these figures</strong>
                <p>
                  Percentages are calculated from the candidate vote
                  totals returned for this election. They should not be
                  treated as official national vote shares unless the API
                  includes complete, comparable records for the relevant
                  election. Polling-unit coverage counts distinct units
                  represented in the returned records.
                </p>
              </div>
            </section>
          ))}

        {!loading && !error && visibleElections.length === 0 && elections.length > 0 && (
          <div className="results-state">
            <h2>No election matches this filter</h2>
            <p>Choose another election to view its published candidate cards.</p>
          </div>
        )}

        {!loading && !error && elections.length > 0 && (
          <footer className="results-evidence-footer">
            <div>
              <strong>Transparency through evidence</strong>
              <span>
                Use published records as the starting point for
                understanding election outcomes.
              </span>
            </div>
            <span className="results-evidence-label">
              ElectraWatch International
            </span>
          </footer>
        )}
      </section>
    </main>
  );
}
