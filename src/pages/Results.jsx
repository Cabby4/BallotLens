
import { useCallback, useEffect, useMemo, useState } from "react";
import SectionLabel from "../components/SectionLabel";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5001/api"
).replace(/\/+$/, "");

// Publicly available candidate portraits from the Legum Youth Democracy Initiative.
// Database-provided image_url values take priority; these are fallbacks by party.
const CANDIDATE_PORTRAITS = {
  AA: "https://youthdemocracy.legum.com.ng/assets/rufai-adekunle-omo-aje-BpdqjFE7.webp",
  AAC: "https://youthdemocracy.legum.com.ng/assets/omoyele-sowore-Cn0ThUua.webp",
  ADC: "https://youthdemocracy.legum.com.ng/assets/atiku-abubakar-CT-Irh4q.webp",
  ADP: "https://youthdemocracy.legum.com.ng/assets/abbas-bin-aliyu-CiIarv8Z.webp",
  APC: "https://youthdemocracy.legum.com.ng/assets/bola-tinubu-commons-TzurF2Dg.webp",
  APM: "https://youthdemocracy.legum.com.ng/assets/seyi-makinde-C7fGWHVC.webp",
  APP: "https://youthdemocracy.legum.com.ng/assets/yusuf-kabiru-Cqtb_SIv.webp",
  BP: "https://youthdemocracy.legum.com.ng/assets/sunday-adenuga-B61hG_Zi.webp",
  DLA: "https://youthdemocracy.legum.com.ng/assets/adebisi-moses-olusoji-DNBNMGUv.webp",
  LP: "https://youthdemocracy.legum.com.ng/assets/okereke-sunday-chibuzo-eIprHgwN.webp",
  NDC: "https://youthdemocracy.legum.com.ng/assets/peter-obi-b8vs0SOg.webp",
  NDP: "https://youthdemocracy.legum.com.ng/assets/okwori-ada-elizabeth-fredrick-ICFHlD7R.webp",
  NRM: "https://youthdemocracy.legum.com.ng/assets/okereke-nkem-esther-D49ybCrR.webp",
  PDP: "https://youthdemocracy.legum.com.ng/assets/onor-sandy-ojang-DXiLa4uK.webp",
  PRP: "https://youthdemocracy.legum.com.ng/assets/donald-duke-sjHOtc2u.webp",
  SDP: "https://youthdemocracy.legum.com.ng/assets/adebayo-adewole-ebenezer-Df20vSl1.webp",
  YPP: "https://youthdemocracy.legum.com.ng/assets/agada-peter-ada-E0Tst1hP.webp",
  ZLP: "https://youthdemocracy.legum.com.ng/assets/nwanyanwu-daniel-daberechukwu-BullB-DL.webp",
};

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

function CandidateCard({ candidate, totalVotes, rank, hasPublishedResults }) {
  const [imageFailed, setImageFailed] = useState(false);

  const hasCandidateResult =
    hasPublishedResults && candidate.hasPublishedRecord;

  const percentage =
    hasCandidateResult && totalVotes > 0
      ? (candidate.votes / totalVotes) * 100
      : 0;

  return (
    <article className="candidate-score-card">
      <div className="candidate-card-topline">
        <span className="candidate-card-rank">
          {hasCandidateResult
            ? `CANDIDATE ${String(rank).padStart(2, "0")}`
            : "PRESIDENTIAL CANDIDATE"}
        </span>

        {candidate.party_abbreviation && (
          <span className="candidate-party-badge">
            {candidate.party_abbreviation}
          </span>
        )}
      </div>

      <div className="candidate-card-profile">
        <div className="candidate-score-photo">
          {(candidate.image_url || CANDIDATE_PORTRAITS[candidate.party_abbreviation]) && !imageFailed ? (
            <img
              src={candidate.image_url || CANDIDATE_PORTRAITS[candidate.party_abbreviation]}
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
        <span className="candidate-vote-label">
          {hasCandidateResult
            ? "Votes in published records"
            : "Verified vote total"}
        </span>

        <strong className="candidate-vote-total">
          {hasCandidateResult
            ? formatNumber(candidate.votes)
            : "Awaiting verified results"}
        </strong>

        {hasCandidateResult && (
          <>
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
          </>
        )}

        {!hasCandidateResult && (
          <p>
            Vote totals will appear when verified results are published.
          </p>
        )}
      </div>

      <div className="candidate-card-footer">
        <span>
          <span className="candidate-status-dot" />
          {hasCandidateResult ? "Published records" : "Candidate listed"}
        </span>

        {hasCandidateResult && (
          <span>{formatNumber(candidate.pollingUnits)} units</span>
        )}
      </div>
    </article>
  );
}

function ElectionSummary({ election, totalVotes }) {
  return (
    <div className="results-overview-grid">
      <article className="results-overview-card">
        <span>Total candidate votes</span>
        <strong>
          {election.hasPublishedResults
            ? formatNumber(totalVotes)
            : "Awaiting results"}
        </strong>
        <small>
          {election.hasPublishedResults
            ? "From returned published candidate records"
            : "No published result records available"}
        </small>
      </article>

      <article className="results-overview-card">
        <span>Polling units represented</span>
        <strong>
          {election.hasPublishedResults
            ? formatNumber(election.pollingUnits)
            : "—"}
        </strong>
        <small>
          Distinct units represented in published records
        </small>
      </article>

      <article className="results-overview-card">
        <span>Candidates listed</span>
        <strong>{formatNumber(election.candidates.length)}</strong>
        <small>From the public candidates register</small>
      </article>
    </div>
  );
}

export default function Results() {
  const [candidates, setCandidates] = useState([]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [resultsWarning, setResultsWarning] = useState("");
  const [lastUpdated, setLastUpdated] = useState(null);
  const [selectedElection, setSelectedElection] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const loadResults = useCallback(async (signal) => {
    setLoading(true);
    setError("");
    setResultsWarning("");

    try {
      const candidateResponse = await fetch(
        `${API_URL}/public-candidates?election_id=1&office_type=president`,
        {
          signal,
          headers: { Accept: "application/json" },
        }
      );

      const candidateData = await candidateResponse.json();

      if (!candidateResponse.ok || !candidateData.success) {
        throw new Error(
          candidateData.message || "Unable to load the candidate register."
        );
      }

      setCandidates(
        Array.isArray(candidateData.candidates)
          ? candidateData.candidates
          : []
      );

      // Candidate listings remain available even if results have not
      // been published or the results endpoint is temporarily unavailable.
      try {
        const resultsResponse = await fetch(
          `${API_URL}/public-results`,
          {
            signal,
            headers: { Accept: "application/json" },
          }
        );

        const resultsData = await resultsResponse.json();

        if (!resultsResponse.ok || !resultsData.success) {
          throw new Error(
            resultsData.message || "Published results are unavailable."
          );
        }

        setResults(
          Array.isArray(resultsData.results) ? resultsData.results : []
        );
      } catch (resultsErr) {
        if (resultsErr.name === "AbortError") throw resultsErr;

        setResults([]);
        setResultsWarning(
          "Candidate listings are available, but published results could not be retrieved. Vote totals are not being displayed."
        );
      }

      setLastUpdated(new Date());
    } catch (err) {
      if (err.name !== "AbortError") {
        setError(err.message || "Unable to load election data.");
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

  const elections = useMemo(() => {
    const electionMap = new Map();

    // Start with the official candidate register, not the results rows.
    // This ensures candidates appear before any votes are published.
    for (const row of candidates) {
      const electionKey = String(row.election_id ?? "unknown-election");

      if (!electionMap.has(electionKey)) {
        electionMap.set(electionKey, {
          id: electionKey,
          name: row.election_name || "Election results",
          type: row.election_type || "Election",
          date: row.election_date || null,
          country: row.country || "Nigeria",
          candidateMap: new Map(),
          pollingUnitSet: new Set(),
          publishedRecordCount: 0,
        });
      }

      const election = electionMap.get(electionKey);
      const candidateKey = String(row.id);

      election.candidateMap.set(candidateKey, {
        candidate_id: candidateKey,
        candidate_name: row.full_name || "Name not recorded",
        party_name: row.party_name || "",
        party_abbreviation: row.party_abbreviation || "",
        image_url: row.image_url || "",
        votes: 0,
        pollingUnitSet: new Set(),
        hasPublishedRecord: false,
      });
    }

    // Aggregate only records returned by the public-results endpoint.
    // That endpoint must filter for verified results on published sheets.
    for (const row of results) {
      const electionKey = String(
        row.election_id ?? "unknown-election"
      );

      const election = electionMap.get(electionKey);

      // Do not introduce unregistered candidates from results rows.
      if (!election) continue;

      const candidateKey = String(row.candidate_id ?? "");
      const candidate = election.candidateMap.get(candidateKey);

      if (!candidate) continue;

      const unitKey =
        row.polling_unit_id != null
          ? String(row.polling_unit_id)
          : row.polling_unit_code || null;

      if (unitKey) {
        election.pollingUnitSet.add(unitKey);
        candidate.pollingUnitSet.add(unitKey);
      }

      // Count each returned candidate-result row once.
      election.publishedRecordCount += 1;
      candidate.hasPublishedRecord = true;

      const votes = Number(row.votes_count);

      if (Number.isFinite(votes) && votes >= 0) {
        candidate.votes += votes;
      }

      if (!candidate.image_url && row.image_url) {
        candidate.image_url = row.image_url;
      }
    }

    return Array.from(electionMap.values())
      .map((election) => {
        const candidatesForElection = Array.from(
          election.candidateMap.values()
        )
          .map((candidate) => ({
            ...candidate,
            pollingUnits: candidate.pollingUnitSet.size,
          }))
          .sort((a, b) => {
            if (a.hasPublishedRecord !== b.hasPublishedRecord) {
              return a.hasPublishedRecord ? -1 : 1;
            }

            if (a.hasPublishedRecord && b.hasPublishedRecord) {
              return b.votes - a.votes;
            }

            return a.candidate_name.localeCompare(b.candidate_name);
          });

        const totalVotes = candidatesForElection.reduce(
          (sum, candidate) =>
            sum + (candidate.hasPublishedRecord ? candidate.votes : 0),
          0
        );

        return {
          id: election.id,
          name: election.name,
          type: election.type,
          date: election.date,
          country: election.country,
          pollingUnits: election.pollingUnitSet.size,
          candidates: candidatesForElection,
          totalVotes,
          hasPublishedResults: election.publishedRecordCount > 0,
        };
      })
      .sort((a, b) => {
        const dateA = a.date ? new Date(a.date).getTime() : 0;
        const dateB = b.date ? new Date(b.date).getTime() : 0;
        return dateB - dateA;
      });
  }, [candidates, results]);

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
                BALLOTWATCH · INDEPENDENT ELECTION TRACKING
              </span>

              <h1>Live Election Results</h1>

              <p className="results-hero-subtitle">
                Explore the presidential candidate register and follow
                evidence-backed vote totals when verified results are published.
              </p>

              <div className="results-hero-status">
                <span className="candidate-status-dot" />
                {loading
                  ? "Retrieving election data..."
                  : error
                    ? "Candidate register unavailable"
                    : resultsWarning
                      ? "Candidate register available"
                      : elections.some((election) => election.hasPublishedResults)
                        ? "Published result records available"
                        : "Awaiting verified results"}
              </div>
            </div>

            <div className="results-hero-side">
              <span className="results-hero-side-label">
                ELECTION TRANSPARENCY
              </span>
              <strong>Every result deserves evidence.</strong>
              <span>
                Candidate listings are separate from vote totals.
                Totals are shown only for records returned by the
                published-results service.
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="results-content results-container">
        <div className="results-toolbar">
          <div>
            <span className="results-section-kicker">THE RESULTS BOARD</span>
            <h2>Presidential candidates</h2>
            <p>
              Browse the candidate register and compare published
              results when verified records become available.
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

        {resultsWarning && !loading && !error && (
          <div className="results-state">
            <p>{resultsWarning}</p>
          </div>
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
            <h2>Loading election data</h2>
            <p>Retrieving the candidate register and published records.</p>
          </div>
        )}

        {!loading && error && (
          <div className="results-state results-error">
            <h2>Election data temporarily unavailable</h2>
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
            <h2>No candidates available</h2>
            <p>
              Candidate cards will appear when the public candidate
              register contains candidates for an election.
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
                    {election.hasPublishedResults
                      ? "PUBLISHED DATA"
                      : "CANDIDATES LISTED"}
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
                  <span>BW</span>
                  <div>
                    <strong>BallotWatch</strong>
                    <small>Evidence-led results</small>
                  </div>
                </div>
              </div>

              <ElectionSummary
                election={election}
                totalVotes={election.totalVotes}
              />

              {!election.hasPublishedResults && (
                <div className="results-state">
                  <h3>Awaiting verified results</h3>
                  <p>
                    The candidates are listed. Vote totals and
                    percentages will appear when eligible results
                    have been verified and published.
                  </p>
                </div>
              )}

              {election.candidates.length > 0 ? (
                <div className="candidate-score-grid">
                  {election.candidates.map((candidate, index) => (
                    <CandidateCard
                      key={candidate.candidate_id}
                      candidate={candidate}
                      totalVotes={election.totalVotes}
                      rank={index + 1}
                      hasPublishedResults={election.hasPublishedResults}
                    />
                  ))}
                </div>
              ) : (
                <div className="results-state results-filter-empty">
                  <h3>No matching candidates</h3>
                  <p>Try a different candidate or party name.</p>
                </div>
              )}

              <p className="results-photo-credit">
                Candidate portraits are provided for identification and are sourced from the{" "}
                <a
                  href="https://youthdemocracy.legum.com.ng/candidates"
                  target="_blank"
                  rel="noreferrer"
                >
                  Legum Youth Democracy Initiative candidate directory
                </a>
                . Portraits are not official INEC-issued photographs.
              </p>

              <div className="results-method-note">
                <strong>Understanding these figures</strong>
                <p>
                  Candidate listings come from the public candidate
                  register. Vote totals and percentages are calculated
                  only from matching records returned by the public-results
                  service. That service must return only verified results
                  attached to published result sheets; candidate listings
                  alone never produce votes or rankings.
                </p>
              </div>
            </section>
          ))}

        {!loading &&
          !error &&
          visibleElections.length === 0 &&
          elections.length > 0 && (
            <div className="results-state">
              <h2>No election matches this filter</h2>
              <p>Choose another election to view its candidate cards.</p>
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
              BallotWatch
            </span>
          </footer>
        )}
      </section>
    </main>
  );
}
