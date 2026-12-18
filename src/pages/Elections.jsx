
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";

const electionTypes = [
  "All elections",
  "Presidential",
  "Governorship",
  "National Assembly",
  "State Assembly",
];

const electionRecords = [
  {
    country: "Nigeria",
    code: "NG",
    title: "2027 General Elections",
    description:
      "National election monitoring, official records, result sheets, and independently reviewed evidence.",
    type: "Presidential",
    status: "Initial focus",
    statusType: "active",
    date: "16 January 2027",
    featured: true,
  },
  {
    country: "Nigeria",
    code: "NG",
    title: "Governorship Elections",
    description:
      "State-level elections, official sources, observer submissions, and supporting evidence.",
    type: "Governorship",
    status: "Planned",
    statusType: "pending",
    date: "Dates to be confirmed",
  },
  {
    country: "Nigeria",
    code: "NG",
    title: "National Assembly Elections",
    description:
      "Elections to the Senate and House of Representatives, with traceable result records.",
    type: "National Assembly",
    status: "Planned",
    statusType: "pending",
    date: "Dates to be confirmed",
  },
  {
    country: "Nigeria",
    code: "NG",
    title: "State Assembly Elections",
    description:
      "State assembly election records and their supporting official sources.",
    type: "State Assembly",
    status: "Planned",
    statusType: "pending",
    date: "Dates to be confirmed",
  },
];

const navigation = [
  { label: "Overview", icon: "▦", href: "#overview" },
  { label: "Elections", icon: "◎", href: "#election-directory" },
  { label: "Results", icon: "⌁", href: "#results" },
  { label: "Geographic coverage", icon: "⌖", href: "#coverage" },
  { label: "Evidence", icon: "▤", href: "#evidence" },
  { label: "Methodology", icon: "◇", href: "#methodology" },
];

function MetricCard({ label, value, detail, accent, icon }) {
  return (
    <article className={`analytics-metric metric-${accent}`}>
      <div className="metric-heading">
        <span>{label}</span>
        <span className="metric-icon" aria-hidden="true">
          {icon}
        </span>
      </div>
      <div className="metric-value">{value}</div>
      <div className="metric-detail">{detail}</div>
    </article>
  );
}

function Panel({ title, subtitle, children, className = "" }) {
  return (
    <section className={`analytics-panel ${className}`}>
      <div className="analytics-panel-heading">
        <div>
          <h3>{title}</h3>
          {subtitle && <p>{subtitle}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

function ActivityChart() {
  return (
    <div className="activity-chart">
      <div className="chart-legend">
        <span><i className="legend-pink" /> Evidence submissions</span>
        <span><i className="legend-green" /> Verified records</span>
        <span><i className="legend-blue" /> Pending review</span>
        <span><i className="legend-white" /> Published results</span>
      </div>

      <div className="chart-plot">
        <div className="chart-y-labels" aria-hidden="true">
          <span>100%</span>
          <span>75%</span>
          <span>50%</span>
          <span>25%</span>
          <span>0%</span>
        </div>

        <svg
          className="activity-svg"
          viewBox="0 0 900 270"
          role="img"
          aria-label="Illustrative election monitoring activity chart. Live historical data is not yet connected."
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="submissionFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#f04caa" stopOpacity=".18" />
              <stop offset="100%" stopColor="#f04caa" stopOpacity="0" />
            </linearGradient>
          </defs>

          {[25, 75, 125, 175, 225].map((y) => (
            <line
              key={y}
              x1="0"
              y1={y}
              x2="900"
              y2={y}
              stroke="currentColor"
              strokeOpacity=".12"
              strokeDasharray="4 5"
            />
          ))}

          <path
            d="M0 215 C80 207 105 220 180 190 S280 185 350 158 S465 170 535 122 S650 110 720 84 S825 67 900 35 L900 250 L0 250 Z"
            fill="url(#submissionFill)"
          />

          <path
            d="M0 215 C80 207 105 220 180 190 S280 185 350 158 S465 170 535 122 S650 110 720 84 S825 67 900 35"
            fill="none"
            stroke="#f04caa"
            strokeWidth="3"
          />

          <path
            d="M0 125 C100 137 130 120 220 145 S330 110 390 100 S520 112 600 85 S760 75 900 45"
            fill="none"
            stroke="#43d99b"
            strokeWidth="3"
          />

          <path
            d="M0 75 C90 82 130 102 210 100 S310 145 390 160 S510 178 600 195 S760 205 900 215"
            fill="none"
            stroke="#6297ff"
            strokeWidth="3"
          />

          <path
            d="M0 185 C100 180 160 165 230 175 S350 140 420 145 S530 155 610 120 S770 100 900 65"
            fill="none"
            stroke="#e5e7eb"
            strokeWidth="2"
            strokeOpacity=".8"
          />

          {[
            { x: 535, y: 122, color: "#f04caa" },
            { x: 600, y: 85, color: "#43d99b" },
            { x: 600, y: 195, color: "#6297ff" },
          ].map((point) => (
            <circle
              key={`${point.x}-${point.y}`}
              cx={point.x}
              cy={point.y}
              r="4"
              fill={point.color}
              stroke="#10111c"
              strokeWidth="2"
            />
          ))}
        </svg>

        <div className="chart-x-labels">
          <span>Coverage setup</span>
          <span>Evidence collection</span>
          <span>Verification</span>
          <span>Publication</span>
        </div>
      </div>

      <p className="chart-disclaimer">
        Illustrative visualization — live election activity data has not
        yet been connected.
      </p>
    </div>
  );
}

function CoverageBars() {
  const items = [
    { label: "Countries", value: 100, count: "01", color: "pink" },
    { label: "States", value: 82, count: "37", color: "blue" },
    { label: "LGAs", value: 65, count: "774", color: "blue" },
    { label: "Wards", value: 45, count: "8,809", color: "green" },
    { label: "Polling units", value: 30, count: "176,846", color: "pink" },
  ];

  return (
    <div className="coverage-bars">
      {items.map((item) => (
        <div className="coverage-bar-row" key={item.label}>
          <div className="coverage-bar-label">
            <span>{item.label}</span>
            <strong>{item.count}</strong>
          </div>
          <div className="coverage-bar-track">
            <span
              className={`coverage-bar-fill fill-${item.color}`}
              style={{ width: `${item.value}%` }}
            />
          </div>
        </div>
      ))}
      <p className="panel-footnote">
        Reference geography totals; not a measure of verified election coverage.
      </p>
    </div>
  );
}

function VerificationBreakdown() {
  const items = [
    { label: "Verified", value: 0, color: "green" },
    { label: "Pending review", value: 0, color: "blue" },
    { label: "Rejected", value: 0, color: "pink" },
  ];

  return (
    <div className="verification-breakdown">
      <div className="verification-total">
        <strong>—</strong>
        <span>Awaiting live records</span>
      </div>
      {items.map((item) => (
        <div className="verification-row" key={item.label}>
          <span className={`verification-dot dot-${item.color}`} />
          <span>{item.label}</span>
          <strong>{item.value}</strong>
        </div>
      ))}
      <p className="panel-footnote">
        Counts will appear when the dashboard is connected to reviewed records.
      </p>
    </div>
  );
}

export default function Elections() {
  const [search, setSearch] = useState("");
  const [selectedType, setSelectedType] = useState("All elections");

  const filteredElections = useMemo(() => {
    const query = search.trim().toLowerCase();

    return electionRecords.filter((election) => {
      const matchesSearch = [
        election.country,
        election.title,
        election.description,
        election.type,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query);

      const matchesType =
        selectedType === "All elections" ||
        election.type === selectedType;

      return matchesSearch && matchesType;
    });
  }, [search, selectedType]);

  return (
    <main className="elections-dashboard" id="overview">
      <aside className="analytics-sidebar">
        <Link to="/" className="analytics-brand">
          <img
            src="/ballotlens-international-logo.png"
            alt=""
            className="analytics-brand-logo"
          />
          <span>
            <strong>ElectraWatch</strong>
            <small>INTERNATIONAL</small>
          </span>
        </Link>

        <div className="sidebar-search">
          <span aria-hidden="true">⌕</span>
          <input
            aria-label="Search dashboard"
            placeholder="Search..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <span className="search-shortcut">⌘ K</span>
        </div>

        <div className="sidebar-group-label">MONITORING</div>

        <nav className="analytics-navigation" aria-label="Election dashboard">
          {navigation.map((item, index) => (
            <a
              key={item.label}
              href={item.href}
              className={`analytics-nav-link ${index === 0 ? "active" : ""}`}
            >
              <span className="nav-icon" aria-hidden="true">
                {item.icon}
              </span>
              <span>{item.label}</span>
            </a>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <span className="sidebar-status-dot" />
          <div>
            <strong>Transparency in progress</strong>
            <small>Starting with Nigeria</small>
          </div>
        </div>
      </aside>

      <div className="analytics-main">
        <header className="analytics-topbar">
          <div className="analytics-breadcrumb">
            <span>ElectraWatch</span>
            <span>/</span>
            <strong>Election overview</strong>
          </div>
          <div className="analytics-topbar-actions">
            <span className="dashboard-live-indicator">
              <i /> Monitoring overview
            </span>
            <Link to="/methodology" className="topbar-help">
              ? Methodology
            </Link>
          </div>
        </header>

        <div className="analytics-content">
          <section className="analytics-page-heading">
            <div>
              <span className="analytics-eyebrow">
                INTERNATIONAL ELECTION TRACKER
              </span>
              <h1>Election overview</h1>
              <p>
                Evidence, election coverage, and verification activity in one
                place.
              </p>
            </div>
            <a className="analytics-primary-action" href="#election-directory">
              Explore elections <span aria-hidden="true">↗</span>
            </a>
          </section>

          <section className="analytics-metrics" aria-label="Election statistics">
            <MetricCard
              label="Elections tracked"
              value="04"
              detail="Election categories listed"
              accent="pink"
              icon="◎"
            />
            <MetricCard
              label="Verified results"
              value="—"
              detail="Live records not connected"
              accent="green"
              icon="✓"
            />
            <MetricCard
              label="Evidence submissions"
              value="—"
              detail="Awaiting live data"
              accent="blue"
              icon="↗"
            />
            <MetricCard
              label="Geographic reference"
              value="37"
              detail="States and FCT"
              accent="purple"
              icon="⌖"
            />
            <MetricCard
              label="Polling units"
              value="176,846"
              detail="Reference geography"
              accent="gold"
              icon="▦"
            />
          </section>

          <Panel
            title="Election monitoring activity"
            subtitle="Evidence collection, verification, and publication"
            className="activity-panel"
          >
            <ActivityChart />
          </Panel>

          <section className="analytics-lower-grid" id="results">
            <Panel
              title="Geographic coverage"
              subtitle="Nigeria reference geography"
            >
              <CoverageBars />
            </Panel>

            <Panel
              title="Verification status"
              subtitle="Evidence review pipeline"
              className="verification-panel"
            >
              <VerificationBreakdown />
            </Panel>

            <Panel
              title="Election categories"
              subtitle="Current directory breakdown"
            >
              <div className="category-breakdown">
                {electionTypes.slice(1).map((type, index) => (
                  <div className="category-row" key={type}>
                    <span>{type}</span>
                    <div className="category-track">
                      <span style={{ width: `${100 - index * 17}%` }} />
                    </div>
                    <strong>01</strong>
                  </div>
                ))}
                <p className="panel-footnote">
                  Categories listed in the directory, not confirmed election
                  counts.
                </p>
              </div>
            </Panel>
          </section>

          <section className="election-directory-panel" id="election-directory">
            <div className="directory-heading">
              <div>
                <span className="analytics-eyebrow">ELECTION DIRECTORY</span>
                <h2>Explore elections</h2>
                <p>
                  Search the current election coverage directory and filter
                  by election type.
                </p>
              </div>
              <span className="directory-total">
                {filteredElections.length} records
              </span>
            </div>

            <div className="directory-toolbar">
              <label className="directory-search">
                <span aria-hidden="true">⌕</span>
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search country or election..."
                  aria-label="Search elections"
                />
              </label>

              <label className="directory-filter">
                <span>Election type</span>
                <select
                  value={selectedType}
                  onChange={(event) => setSelectedType(event.target.value)}
                >
                  {electionTypes.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="dashboard-election-list">
              {filteredElections.length ? (
                filteredElections.map((election) => (
                  <article
                    key={election.title}
                    className="dashboard-election-card"
                  >
                    <div className="dashboard-election-code">
                      {election.code}
                    </div>
                    <div className="dashboard-election-details">
                      <div className="dashboard-election-meta">
                        <span>{election.country}</span>
                        <span className={`dashboard-status status-${election.statusType}`}>
                          <i /> {election.status}
                        </span>
                      </div>
                      <h3>{election.title}</h3>
                      <p>{election.description}</p>
                      <div className="dashboard-election-footer">
                        <span>{election.type}</span>
                        <span>{election.date}</span>
                      </div>
                    </div>
                    <span className="dashboard-election-arrow" aria-hidden="true">
                      ↗
                    </span>
                  </article>
                ))
              ) : (
                <div className="dashboard-empty">
                  <h3>No matching elections</h3>
                  <p>Try a different search or election type.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setSelectedType("All elections");
                    }}
                  >
                    Clear filters
                  </button>
                </div>
              )}
            </div>

            <div className="dashboard-data-notice">
              <strong>Data transparency notice</strong>
              <p>
                Dashboard charts currently use illustrative values or
                reference geography. Verified results and evidence counts
                will be displayed only when connected to actual reviewed
                records. Planned coverage is not a verified election result.
              </p>
            </div>
          </section>

          <section className="dashboard-evidence-section" id="evidence">
            <div>
              <span className="analytics-eyebrow">RESULT SHEET COLLECTION</span>
              <h2>Bring polling-unit evidence into the record.</h2>
              <p>
                Original result sheets are submitted by approved agents and
                reviewed before publication.
              </p>
            </div>

            <div className="dashboard-evidence-cards">
              <article>
                <span className="evidence-card-icon">↑</span>
                <h3>Submit a result sheet</h3>
                <p>
                  Register or sign in to access the agent portal and submit
                  polling-unit result sheets for review.
                </p>
                <ul>
                  <li>Identify the election and polling unit</li>
                  <li>Provide an original result sheet or scan</li>
                  <li>Wait for independent review</li>
                </ul>
                <div className="evidence-actions">
                  <Link to="/observer/signup">Sign up as an agent ↗</Link>
                  <Link to="/observer/login">Log in</Link>
                </div>
                <small>
                  Submission access requires account approval.
                </small>
              </article>

              <article>
                <span className="evidence-card-icon evidence-warning">!</span>
                <h3>Share election information</h3>
                <p>
                  Information about missing result sheets or possible
                  discrepancies can help guide further investigation.
                </p>
                <ul>
                  <li>Provide supporting information</li>
                  <li>Identify potential discrepancies</li>
                  <li>Protect sensitive personal information</li>
                </ul>
                <div className="evidence-caution">
                  Public tips are investigative leads, not verified results.
                </div>
              </article>
            </div>
          </section>

          <section className="dashboard-review-section" id="methodology">
            <div>
              <span className="analytics-eyebrow">REVIEW PROCESS</span>
              <h2>Evidence before conclusions.</h2>
            </div>
            <div className="dashboard-review-steps">
              {[
                ["01", "Submission", "Receive the original result sheet."],
                ["02", "Manual entry", "Record figures from the document."],
                ["03", "Verification", "Check figures, sources, and discrepancies."],
                ["04", "Publication", "Publish reviewed records with their status."],
              ].map(([number, title, description]) => (
                <article key={number}>
                  <span>{number}</span>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </article>
              ))}
            </div>
            <Link to="/methodology" className="dashboard-method-link">
              Read the full methodology ↗
            </Link>
          </section>

          <footer className="analytics-footer">
            <span>BallotLens International</span>
            <span>Elections. Evidence. Accountability.</span>
          </footer>
        </div>
      </div>
    </main>
  );
}
