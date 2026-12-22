import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../styles/agent-dashboard.css";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5001/api"
).replace(/\/+$/, "");

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_FILE_TYPES = ["image/jpeg", "image/png", "image/webp"];

function getStatus(sheet) {
  return String(sheet?.status || "submitted")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "_");
}

function formatStatus(status) {
  return String(status || "submitted")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function formatDate(value) {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return date.toLocaleString("en-NG", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function getInitials(name) {
  return String(name || "Election Agent")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
}

function getErrorMessage(data, fallback) {
  return data?.message || data?.error || fallback;
}

async function readResponse(response) {
  const contentType = response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    return response.json();
  }

  return { message: await response.text() };
}

function Field({ label, htmlFor, hint, children }) {
  return (
    <div className="agent-form-field">
      <label htmlFor={htmlFor}>{label}</label>
      {children}
      {hint && <small className="agent-field-hint">{hint}</small>}
    </div>
  );
}

function EmptyIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-6 w-6">
      <path
        d="M7 3.75h7l4 4v12.5H7a2 2 0 0 1-2-2v-12.5a2 2 0 0 1 2-2Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M14 3.75v4h4M8.5 12h7M8.5 15.5h7"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

function MapIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-8 w-8">
      <path
        d="m3.5 6 5.7-2.5 5.6 2.5L20.5 3.5v14.2l-5.7 2.8-5.6-2.5-5.7 2.5V6Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M9.2 3.5V18M14.8 6v14.5" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="12" cy="10" r="2" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export default function AgentDashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);

  const [elections, setElections] = useState([]);
  const [electionsLoading, setElectionsLoading] = useState(true);
  const [electionsError, setElectionsError] = useState("");

  const [submittedSheets, setSubmittedSheets] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [historyError, setHistoryError] = useState("");
  const [historyFilter, setHistoryFilter] = useState("all");

  // Result-sheet upload and existing INEC reference selection.
  const [electionId, setElectionId] = useState("");
  const [pollingUnitId, setPollingUnitId] = useState("");
  const [referenceSearch, setReferenceSearch] = useState("");
  const [availableUnits, setAvailableUnits] = useState([]);
  const [unitsLoading, setUnitsLoading] = useState(false);
  const [unitsError, setUnitsError] = useState("");

  // These fields are populated from a selected reference or manual entry.
  const [pollingUnitName, setPollingUnitName] = useState("");
  const [pollingUnitCode, setPollingUnitCode] = useState("");
  const [stateName, setStateName] = useState("");
  const [lgaName, setLgaName] = useState("");
  const [wardName, setWardName] = useState("");

  const [resultFile, setResultFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");
  const [uploadError, setUploadError] = useState("");

  // Independent manual polling-unit registration form.
  const [registerElectionId, setRegisterElectionId] = useState("");
  const [registerPollingUnitName, setRegisterPollingUnitName] = useState("");
  const [registerPollingUnitCode, setRegisterPollingUnitCode] = useState("");
  const [registerStateName, setRegisterStateName] = useState("");
  const [registerLgaName, setRegisterLgaName] = useState("");
  const [registerWardName, setRegisterWardName] = useState("");
  const [registeringUnit, setRegisteringUnit] = useState(false);
  const [registrationMessage, setRegistrationMessage] = useState("");
  const [registrationError, setRegistrationError] = useState("");

  const token = useCallback(
    () => localStorage.getItem("ballotLensToken"),
    []
  );

  const isAgentApproved = useMemo(() => {
    const status = String(
      user?.agent_status || user?.approval_status || ""
    ).toLowerCase();

    return status === "approved" || user?.is_approved === true;
  }, [user]);

  const isAccountActive = user?.is_active !== false;
  const displayName = user?.full_name || "Election Agent";
  const initials = getInitials(displayName);

  const awaitingReview = submittedSheets.filter((sheet) =>
    ["submitted", "pending", "under_review", "in_review"].includes(
      getStatus(sheet)
    )
  ).length;

  const approvedSheets = submittedSheets.filter((sheet) =>
    ["approved", "verified", "published"].includes(getStatus(sheet))
  ).length;

  const rejectedSheets = submittedSheets.filter((sheet) =>
    ["rejected", "declined"].includes(getStatus(sheet))
  ).length;

  const geographicRows = useMemo(() => {
    const groups = new Map();

    submittedSheets.forEach((sheet) => {
      const state = String(sheet.state_name || "").trim();
      const lga = String(sheet.lga_name || "").trim();
      if (!state) return;

      if (!groups.has(state)) {
        groups.set(state, {
          state,
          submissions: 0,
          lgas: new Set(),
          pollingUnits: new Set(),
        });
      }

      const group = groups.get(state);
      group.submissions += 1;
      if (lga) group.lgas.add(lga);

      const unit = sheet.polling_unit_id
        ? String(sheet.polling_unit_id)
        : String(sheet.polling_unit_code || sheet.polling_unit_name || "").trim();

      if (unit) group.pollingUnits.add(unit);
    });

    return [...groups.values()]
      .map((group) => ({
        ...group,
        lgas: [...group.lgas],
        pollingUnits: [...group.pollingUnits],
      }))
      .sort((a, b) => b.submissions - a.submissions);
  }, [submittedSheets]);

  const geographicLgaCount = useMemo(() => {
    const lgas = new Set();

    submittedSheets.forEach((sheet) => {
      const state = String(sheet.state_name || "").trim();
      const lga = String(sheet.lga_name || "").trim();
      if (state && lga) lgas.add(`${state.toLowerCase()}::${lga.toLowerCase()}`);
    });

    return lgas.size;
  }, [submittedSheets]);

  const geographicUnitCount = useMemo(() => {
    const units = new Set();

    submittedSheets.forEach((sheet) => {
      const unit = sheet.polling_unit_id
        ? String(sheet.polling_unit_id)
        : String(sheet.polling_unit_code || sheet.polling_unit_name || "").trim();

      if (unit) {
        units.add(
          `${String(sheet.state_name || "").trim().toLowerCase()}::${unit.toLowerCase()}`
        );
      }
    });

    return units.size;
  }, [submittedSheets]);

  const maxGeographicSubmissions = Math.max(
    1,
    ...geographicRows.map((row) => row.submissions)
  );

  const visibleGeographicRows = geographicRows.slice(0, 6);

  const filteredSheets = useMemo(() => {
    if (historyFilter === "all") return submittedSheets;

    return submittedSheets.filter((sheet) => {
      const status = getStatus(sheet);

      if (historyFilter === "pending") {
        return ["submitted", "pending", "under_review", "in_review"].includes(status);
      }

      if (historyFilter === "approved") {
        return ["approved", "verified", "published"].includes(status);
      }

      if (historyFilter === "rejected") {
        return ["rejected", "declined"].includes(status);
      }

      return true;
    });
  }, [submittedSheets, historyFilter]);

  const clearSelectedUnit = useCallback(() => {
    setPollingUnitId("");
    setPollingUnitName("");
    setPollingUnitCode("");
    setStateName("");
    setLgaName("");
    setWardName("");
  }, []);

  const loadElections = useCallback(
    async (authToken) => {
      if (!authToken) {
        navigate("/observer/login", { replace: true });
        return;
      }

      setElectionsLoading(true);
      setElectionsError("");

      try {
        const response = await fetch(`${API_URL}/result-sheets/elections`, {
          headers: { Authorization: `Bearer ${authToken}` },
        });

        const data = await readResponse(response);

        if (response.status === 401) {
          localStorage.removeItem("ballotLensToken");
          localStorage.removeItem("ballotLensUser");
          navigate("/observer/login", { replace: true });
          return;
        }

        if (!response.ok || data.success === false) {
          throw new Error(
            getErrorMessage(data, "Unable to load available elections.")
          );
        }

        const list = Array.isArray(data.elections)
          ? data.elections
          : Array.isArray(data.data)
            ? data.data
            : [];

        setElections(list);
      } catch (error) {
        setElectionsError(
          error.message || "Unable to load available elections."
        );
      } finally {
        setElectionsLoading(false);
      }
    },
    [navigate]
  );

  const loadHistory = useCallback(
    async (authToken) => {
      if (!authToken) {
        navigate("/observer/login", { replace: true });
        return;
      }

      setHistoryLoading(true);
      setHistoryError("");

      try {
        const response = await fetch(`${API_URL}/result-sheets/mine`, {
          headers: { Authorization: `Bearer ${authToken}` },
        });

        const data = await readResponse(response);

        if (response.status === 401) {
          localStorage.removeItem("ballotLensToken");
          localStorage.removeItem("ballotLensUser");
          navigate("/observer/login", { replace: true });
          return;
        }

        if (!response.ok || data.success === false) {
          throw new Error(
            getErrorMessage(data, "Unable to load your submission history.")
          );
        }

        setSubmittedSheets(
          Array.isArray(data.resultSheets) ? data.resultSheets : []
        );
      } catch (error) {
        setHistoryError(
          error.message || "Unable to load your submission history."
        );
      } finally {
        setHistoryLoading(false);
      }
    },
    [navigate]
  );

  const loadAvailableUnits = useCallback(
    async (authToken, selectedElectionId, searchTerm = "", signal) => {
      if (!selectedElectionId || !authToken) {
        setAvailableUnits([]);
        setUnitsError("");
        setUnitsLoading(false);
        return;
      }

      setUnitsLoading(true);
      setUnitsError("");

      try {
        const params = new URLSearchParams({
          election_id: String(selectedElectionId),
          page: "1",
          limit: "25",
        });

        if (searchTerm.trim()) params.set("search", searchTerm.trim());

        const response = await fetch(
          `${API_URL}/polling-units/available?${params.toString()}`,
          {
            headers: { Authorization: `Bearer ${authToken}` },
            signal,
          }
        );

        const data = await readResponse(response);

        if (response.status === 401) {
          localStorage.removeItem("ballotLensToken");
          localStorage.removeItem("ballotLensUser");
          navigate("/observer/login", { replace: true });
          return;
        }

        if (response.status === 403) {
          throw new Error(
            "Your account is not authorised to search polling-unit references. Confirm that your observer account is approved."
          );
        }

        if (!response.ok || data.success === false) {
          throw new Error(
            getErrorMessage(
              data,
              "Unable to load INEC polling-unit references."
            )
          );
        }

        setAvailableUnits(Array.isArray(data.data) ? data.data : []);
      } catch (error) {
        if (error.name === "AbortError") return;
        setAvailableUnits([]);
        setUnitsError(
          error.message || "Unable to load INEC polling-unit references."
        );
      } finally {
        if (!signal?.aborted) setUnitsLoading(false);
      }
    },
    [navigate]
  );

  // Restore the signed-in user and load dashboard data.
  useEffect(() => {
    const authToken = token();
    const savedUser = localStorage.getItem("ballotLensUser");

    if (!authToken || !savedUser) {
      navigate("/observer/login", { replace: true });
      return;
    }

    try {
      setUser(JSON.parse(savedUser));
    } catch {
      localStorage.removeItem("ballotLensUser");
      navigate("/observer/login", { replace: true });
      return;
    }

    loadElections(authToken);
    loadHistory(authToken);
  }, [navigate, token, loadElections, loadHistory]);

  // A new election invalidates the previous polling-unit selection.
  useEffect(() => {
    clearSelectedUnit();
    setAvailableUnits([]);
    setUnitsError("");
    setReferenceSearch("");
    setUploadError("");
    setUploadMessage("");
  }, [electionId, clearSelectedUnit]);

  // Search the selected election's available INEC reference records.
  useEffect(() => {
    const authToken = token();

    if (
      !electionId ||
      !authToken ||
      !isAgentApproved ||
      !isAccountActive
    ) {
      setAvailableUnits([]);
      setUnitsLoading(false);
      setUnitsError("");
      return undefined;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      loadAvailableUnits(
        authToken,
        electionId,
        referenceSearch,
        controller.signal
      );
    }, 300);

    return () => {
      clearTimeout(timeoutId);
      controller.abort();
    };
  }, [
    electionId,
    referenceSearch,
    isAgentApproved,
    isAccountActive,
    token,
    loadAvailableUnits,
  ]);

  function handleLogout() {
    localStorage.removeItem("ballotLensToken");
    localStorage.removeItem("ballotLensUser");
    navigate("/observer/login");
  }

  async function handleUpload(event) {
    event.preventDefault();
    setUploadMessage("");
    setUploadError("");

    if (!isAgentApproved) {
      setUploadError("Your observer account must be approved before submitting evidence.");
      return;
    }

    if (!isAccountActive) {
      setUploadError("Your account is inactive. Contact an administrator for assistance.");
      return;
    }

    if (!electionId) {
      setUploadError("Please select an election.");
      return;
    }

    if (!pollingUnitId) {
      if (!pollingUnitName.trim() || !pollingUnitCode.trim()) {
        setUploadError(
          "Select an existing INEC polling unit or enter the polling-unit name and code."
        );
        return;
      }

      if (!stateName.trim()) {
        setUploadError("Enter the state where the polling unit is located.");
        return;
      }
    }

    if (!resultFile) {
      setUploadError("Please select a result-sheet image.");
      return;
    }

    if (!ALLOWED_FILE_TYPES.includes(resultFile.type)) {
      setUploadError("Only JPG, PNG, and WEBP images are allowed.");
      return;
    }

    if (resultFile.size > MAX_FILE_SIZE) {
      setUploadError("The result-sheet image must not exceed 5 MB.");
      return;
    }

    const authToken = token();

    if (!authToken) {
      navigate("/observer/login", { replace: true });
      return;
    }

    const formData = new FormData();
    formData.append("election_id", electionId);

    // When an existing reference is selected, submit its database ID.
    // Do not send manual location fields that could conflict with that record.
    if (pollingUnitId) {
      formData.append("polling_unit_id", pollingUnitId);
    } else {
      formData.append("polling_unit_name", pollingUnitName.trim());
      formData.append("polling_unit_code", pollingUnitCode.trim());
      formData.append("state_name", stateName.trim());
      formData.append("lga_name", lgaName.trim());
      formData.append("ward_name", wardName.trim());
    }

    formData.append("resultSheet", resultFile);
    setUploading(true);

    try {
      const response = await fetch(`${API_URL}/result-sheets`, {
        method: "POST",
        headers: { Authorization: `Bearer ${authToken}` },
        body: formData,
      });

      const data = await readResponse(response);

      if (response.status === 401) {
        localStorage.removeItem("ballotLensToken");
        localStorage.removeItem("ballotLensUser");
        navigate("/observer/login", { replace: true });
        return;
      }

      if (!response.ok || data.success === false) {
        throw new Error(
          getErrorMessage(data, "Unable to submit the result sheet.")
        );
      }

      setUploadMessage(
        data.message || "Result sheet submitted. It will remain subject to review."
      );

      setElectionId("");
      clearSelectedUnit();
      setReferenceSearch("");
      setResultFile(null);

      if (event.target instanceof HTMLFormElement) event.target.reset();

      await loadHistory(authToken);
    } catch (error) {
      setUploadError(
        error.message || "Unable to connect to the BallotLens server."
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleRegisterPollingUnit(event) {
    event.preventDefault();
    setRegistrationMessage("");
    setRegistrationError("");

    if (!isAgentApproved) {
      setRegistrationError(
        "Your observer account must be approved before registering a polling unit."
      );
      return;
    }

    if (!isAccountActive) {
      setRegistrationError(
        "Your account is inactive. Contact an administrator for assistance."
      );
      return;
    }

    if (
      !registerElectionId ||
      !registerPollingUnitName.trim() ||
      !registerPollingUnitCode.trim() ||
      !registerStateName.trim()
    ) {
      setRegistrationError(
        "Complete the election, polling-unit name, code, and state fields."
      );
      return;
    }

    const authToken = token();

    if (!authToken) {
      navigate("/observer/login", { replace: true });
      return;
    }

    setRegisteringUnit(true);

    try {
      const response = await fetch(`${API_URL}/polling-units/submit`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${authToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          election_id: Number(registerElectionId),
          polling_unit_name: registerPollingUnitName.trim(),
          polling_unit_code: registerPollingUnitCode.trim(),
          state_name: registerStateName.trim(),
          lga_name: registerLgaName.trim(),
          ward_name: registerWardName.trim(),
        }),
      });

      const data = await readResponse(response);

      if (response.status === 401) {
        localStorage.removeItem("ballotLensToken");
        localStorage.removeItem("ballotLensUser");
        navigate("/observer/login", { replace: true });
        return;
      }

      if (!response.ok || data.success === false) {
        throw new Error(
          getErrorMessage(data, "Unable to submit the polling unit.")
        );
      }

      setRegistrationMessage(
        data.message || "Polling-unit details submitted for administrator review."
      );

      setRegisterElectionId("");
      setRegisterPollingUnitName("");
      setRegisterPollingUnitCode("");
      setRegisterStateName("");
      setRegisterLgaName("");
      setRegisterWardName("");

      event.target.reset();
    } catch (error) {
      setRegistrationError(
        error.message || "Unable to connect to the BallotLens server."
      );
    } finally {
      setRegisteringUnit(false);
    }
  }

  function selectReference(value) {
    const selected = availableUnits.find(
      (unit) => String(unit.id) === value
    );

    setPollingUnitId(value);

    if (!selected) {
      clearSelectedUnit();
      return;
    }

    setPollingUnitName(selected.polling_unit_name || "");
    setPollingUnitCode(selected.polling_unit_code || "");
    setStateName(selected.state_name || "");
    setLgaName(selected.lga_name || "");
    setWardName(selected.ward_name || "");
    setUploadError("");
    setUploadMessage("");
  }

  if (!user) {
    return (
      <main className="agent-dashboard-loading min-h-screen bg-slate-50 px-6 py-20 text-center text-slate-600">
        <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-amber-600" />
        Loading your BallotLens dashboard...
      </main>
    );
  }

  const greetingHour = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Africa/Lagos",
      hour: "2-digit",
      hourCycle: "h23",
    }).format(new Date())
  );

  const greeting =
    greetingHour < 12
      ? "Good morning"
      : greetingHour < 17
        ? "Good afternoon"
        : "Good evening";

  const currentDate = new Intl.DateTimeFormat("en-NG", {
    timeZone: "Africa/Lagos",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  return (
    <main className="agent-dashboard min-h-screen bg-slate-50 text-slate-800">
      <header className="agent-topbar">
        <Link to="/" className="agent-brand" aria-label="BallotLens International home">
          <span className="agent-brand-mark">
            <img src="/MainLogo.jpeg" alt="BallotLens International" />
          </span>
          <span className="agent-brand-copy">
            <strong>BallotLens</strong>
            <small>INTERNATIONAL</small>
          </span>
        </Link>

        <nav className="agent-topbar-nav" aria-label="Main navigation">
          <Link to="/elections">Elections</Link>
          <Link to="/results">Results</Link>
          <Link to="/evidence">Evidence</Link>
        </nav>

        <div className="agent-topbar-actions">
          <span className="agent-nav-user">
            <span className="agent-nav-avatar">{initials}</span>
            <span>{displayName}</span>
          </span>
          <button type="button" className="agent-logout-button" onClick={handleLogout}>
            Log out
          </button>
        </div>
      </header>

      <div className="agent-dashboard-shell mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <section className="agent-hero">
          <div className="agent-hero-copy">
            <div className="agent-hero-kicker">
              <span className="agent-hero-kicker-dot" />
              OBSERVER WORKSPACE
            </div>
            <h1>{greeting}, {displayName.split(/\s+/)[0]}.</h1>
            <p>
              Track your evidence submissions, monitor review progress,
              and support transparent election reporting.
            </p>
            <div className="agent-hero-meta">
              <span>{currentDate}</span>
              <span className="agent-hero-meta-divider" />
              <span>Observer dashboard</span>
            </div>
          </div>

          <div className="agent-hero-actions">
            <a href="#agent-upload" className="agent-hero-primary">
              Submit evidence <span aria-hidden="true">↗</span>
            </a>
            <a href="#agent-coverage" className="agent-hero-secondary">
              View coverage
            </a>
          </div>

          <div className="agent-hero-decoration" aria-hidden="true">
            <span className="agent-orbit agent-orbit-one" />
            <span className="agent-orbit agent-orbit-two" />
            <span className="agent-orbit agent-orbit-three" />
            <span className="agent-orbit-center">
              <svg viewBox="0 0 48 48" fill="none">
                <circle cx="24" cy="24" r="19" stroke="currentColor" strokeWidth="1.5" />
                <path
                  d="M5 24h38M24 5c5.5 5 8 11.5 8 19s-2.5 14-8 19M24 5c-5.5 5-8 11.5-8 19s2.5 14 8 19M10 13h28M10 35h28"
                  stroke="currentColor"
                  strokeWidth="1.3"
                />
              </svg>
            </span>
          </div>
        </section>

        <header className="agent-dashboard-header">
          <div className="agent-dashboard-header-label">
            <span>INTERNATIONAL ELECTION OBSERVATION</span>
            <strong>Observer Workspace</strong>
          </div>
        </header>

        <section className="agent-profile-card">
          <div className="agent-profile-main">
            <div className="agent-avatar">{initials || "EA"}</div>
            <div className="agent-profile-info">
              <span className="agent-section-kicker">YOUR ACCOUNT</span>
              <h2>{displayName}</h2>
              <p>{user.email || "No email provided"}</p>
              <p>{user.organisation_name || "Independent observer / organisation not provided"}</p>
            </div>
          </div>

          <div className="agent-profile-status">
            <span className={`agent-status-pill ${isAgentApproved ? "is-approved" : "is-pending"}`}>
              <span className="agent-pill-dot" />
              {isAgentApproved ? "Observer approved" : "Approval pending"}
            </span>
            <small>
              {isAgentApproved
                ? "Your observer account has been approved."
                : "Contact an administrator if you need an update."}
            </small>
            {!isAccountActive && (
              <small className="agent-account-warning">Your account is inactive.</small>
            )}
          </div>
        </section>

        <section className="agent-stats-section" aria-label="Submission statistics">
          <div className="agent-section-heading">
            <div>
              <span className="agent-section-kicker">YOUR ACTIVITY</span>
              <h2>Submission overview</h2>
            </div>
            <span className="agent-data-label">
              <span className="agent-data-dot" />
              Based on your records
            </span>
          </div>

          <div className="agent-summary-grid">
            <article className="agent-summary-card stat-total">
              <div className="agent-stat-top">
                <span className="agent-card-icon"><EmptyIcon /></span>
                <span className="agent-stat-index">01</span>
              </div>
              <p>Total submissions</p>
              <strong>{submittedSheets.length}</strong>
              <small>Result sheets in your history</small>
            </article>

            <article className="agent-summary-card stat-pending">
              <div className="agent-stat-top">
                <span className="agent-card-icon">◷</span>
                <span className="agent-stat-index">02</span>
              </div>
              <p>Awaiting review</p>
              <strong>{awaitingReview}</strong>
              <small>Submitted or under review</small>
            </article>

            <article className="agent-summary-card stat-approved">
              <div className="agent-stat-top">
                <span className="agent-card-icon">✓</span>
                <span className="agent-stat-index">03</span>
              </div>
              <p>Approved / verified</p>
              <strong>{approvedSheets}</strong>
              <small>Approved, verified, or published</small>
            </article>

            <article className="agent-summary-card stat-rejected">
              <div className="agent-stat-top">
                <span className="agent-card-icon">!</span>
                <span className="agent-stat-index">04</span>
              </div>
              <p>Rejected</p>
              <strong>{rejectedSheets}</strong>
              <small>Submissions requiring attention</small>
            </article>
          </div>
        </section>

        <section id="agent-coverage" className="agent-coverage-section" aria-labelledby="agent-coverage-title">
          <div className="agent-section-heading">
            <div>
              <span className="agent-section-kicker">GEOGRAPHIC OVERVIEW</span>
              <h2 id="agent-coverage-title">Your coverage</h2>
              <p>A view of the locations represented in your submission history.</p>
            </div>
            <span className="agent-data-label">
              <span className="agent-data-dot" />
              Submission-based data
            </span>
          </div>

          <div className="agent-coverage-layout">
            <div className="agent-coverage-main">
              <div className="agent-coverage-metrics">
                <article className="agent-coverage-metric">
                  <span>States represented</span>
                  <strong>{geographicRows.length}</strong>
                </article>
                <article className="agent-coverage-metric">
                  <span>LGAs represented</span>
                  <strong>{geographicLgaCount}</strong>
                </article>
                <article className="agent-coverage-metric">
                  <span>Polling units referenced</span>
                  <strong>{geographicUnitCount}</strong>
                </article>
              </div>

              <div className="agent-coverage-chart">
                <div className="agent-coverage-chart-heading">
                  <div>
                    <h3>Submissions by state</h3>
                    <p>Based on your submitted result sheets</p>
                  </div>
                  <span>{geographicRows.length} states</span>
                </div>

                {historyLoading ? (
                  <div className="agent-coverage-empty">Loading geographic coverage...</div>
                ) : visibleGeographicRows.length === 0 ? (
                  <div className="agent-coverage-empty">
                    <span className="agent-coverage-empty-icon"><MapIcon /></span>
                    <h3>No geographic activity yet</h3>
                    <p>State and local government coverage will appear here after submissions with location details are recorded.</p>
                  </div>
                ) : (
                  <div className="agent-state-bars">
                    {visibleGeographicRows.map((row) => (
                      <div className="agent-state-bar-row" key={row.state}>
                        <div className="agent-state-bar-label">
                          <span>{row.state}</span>
                          <strong>{row.submissions}</strong>
                        </div>
                        <div
                          className="agent-state-bar-track"
                          role="progressbar"
                          aria-label={`${row.state} submissions`}
                          aria-valuemin={0}
                          aria-valuemax={maxGeographicSubmissions}
                          aria-valuenow={row.submissions}
                        >
                          <span
                            className="agent-state-bar-fill"
                            style={{
                              width: `${Math.max(4, (row.submissions / maxGeographicSubmissions) * 100)}%`,
                            }}
                          />
                        </div>
                        <small>{row.lgas.length} LGAs · {row.pollingUnits.length} polling units</small>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <aside className="agent-verified-map-card">
              <div className="agent-map-card-top">
                <span className="agent-map-icon"><MapIcon /></span>
                <span className="agent-map-status">Location integrity</span>
              </div>
              <div className="agent-map-illustration" aria-hidden="true">
                <svg viewBox="0 0 300 190" fill="none">
                  <path
                    d="m35 52 38-23 28 13 22-18 27 20 31-8 26 24-9 26 18 19-18 22-28-4-17 25-24-10-13-23-28-2-13-22-24-2-16-20Z"
                    fill="currentColor"
                    fillOpacity=".07"
                    stroke="currentColor"
                    strokeOpacity=".25"
                    strokeWidth="1.5"
                  />
                  <circle cx="133" cy="82" r="30" stroke="#D8B15D" strokeOpacity=".55" strokeWidth="1.5" strokeDasharray="3 5" />
                  <circle cx="133" cy="82" r="17" fill="#D8B15D" fillOpacity=".12" />
                  <path d="M133 70a8 8 0 0 0-8 8c0 6 8 14 8 14s8-8 8-14a8 8 0 0 0-8-8Z" stroke="#A77B26" strokeWidth="1.8" strokeLinejoin="round" />
                  <circle cx="133" cy="78" r="2.5" fill="#A77B26" />
                </svg>
              </div>
              <h3>Verified polling-unit map</h3>
              <span className="agent-map-verification-pill">Coordinate verification required</span>
              <p>Map markers will appear when polling-unit coordinates have been verified. Locations are not guessed or inferred.</p>
              <Link to="/evidence" className="agent-map-link">Review evidence <span aria-hidden="true">↗</span></Link>
            </aside>
          </div>

          <p className="agent-coverage-disclaimer">
            Coverage reflects recorded submission activity only. It does not mean that a result sheet, polling-unit location, or election result has been independently verified.
          </p>
        </section>

        <section className="agent-dashboard-content">
          <div className="agent-main-column">
            <section className="agent-panel agent-upload-panel" id="agent-upload">
              <div className="agent-panel-title-row">
                <div className="agent-panel-icon" aria-hidden="true">↑</div>
                <div>
                  <span className="agent-section-kicker">CONTRIBUTE EVIDENCE</span>
                  <h2>Submit a result sheet</h2>
                  <p>Select an election, search for the existing INEC polling-unit reference, and upload the result-sheet image for review.</p>
                </div>
              </div>

              {!isAgentApproved && (
                <div className="agent-notice agent-notice-warning" role="status">
                  <strong>Approval required</strong>
                  <p>Your account must be approved before you can submit result sheets.</p>
                </div>
              )}

              {!isAccountActive && (
                <div className="agent-notice agent-notice-warning" role="alert">
                  <strong>Account inactive</strong>
                  <p>Contact an administrator before submitting evidence.</p>
                </div>
              )}

              <form className="agent-upload-form" onSubmit={handleUpload}>
                <Field label="Election" htmlFor="election-id">
                  <select
                    id="election-id"
                    name="election_id"
                    value={electionId}
                    onChange={(event) => setElectionId(event.target.value)}
                    required
                    disabled={electionsLoading || elections.length === 0 || !isAgentApproved || !isAccountActive || uploading}
                  >
                    <option value="">
                      {electionsLoading ? "Loading elections..." : "Select an election"}
                    </option>
                    {elections.map((election) => (
                      <option key={election.id} value={String(election.id)}>
                        {election.name || election.title || `Election #${election.id}`}
                        {election.election_date
                          ? ` — ${new Date(`${election.election_date}T00:00:00`).toLocaleDateString("en-NG")}`
                          : ""}
                      </option>
                    ))}
                  </select>
                </Field>

                {electionsError && (
                  <div className="agent-notice agent-notice-warning" role="alert">
                    <p>{electionsError}</p>
                    <button type="button" className="agent-secondary-button" onClick={() => loadElections(token())}>
                      Retry loading elections
                    </button>
                  </div>
                )}

                {!electionsLoading && !electionsError && elections.length === 0 && (
                  <p className="agent-field-hint">No elections are currently available.</p>
                )}

                <Field
                  label="Search INEC polling-unit references"
                  htmlFor="inec-reference-search"
                  hint="Search by polling-unit code, name, state, LGA, or ward."
                >
                  <input
                    id="inec-reference-search"
                    type="search"
                    value={referenceSearch}
                    onChange={(event) => setReferenceSearch(event.target.value)}
                    placeholder="e.g. Lagos, Ikeja, or polling-unit code"
                    disabled={!electionId || !isAgentApproved || !isAccountActive || uploading}
                  />
                </Field>

                {electionId && (
                  <Field
                    label="Existing INEC polling unit"
                    htmlFor="inec-polling-unit"
                    hint="Choose the reference that matches the location on your evidence."
                  >
                    <select
                      id="inec-polling-unit"
                      value={pollingUnitId}
                      onChange={(event) => selectReference(event.target.value)}
                      disabled={!isAgentApproved || !isAccountActive || uploading || unitsLoading}
                    >
                      <option value="">
                        {unitsLoading
                          ? "Searching INEC references..."
                          : "Select an INEC reference or use manual entry below"}
                      </option>
                      {availableUnits.map((unit) => (
                        <option key={unit.id} value={String(unit.id)}>
                          {[
                            unit.polling_unit_code,
                            unit.polling_unit_name,
                            unit.ward_name,
                            unit.lga_name,
                            unit.state_name,
                          ].filter(Boolean).join(" — ")}
                          {` (${unit.verification_status})`}
                        </option>
                      ))}
                    </select>
                  </Field>
                )}

                {unitsLoading && (
                  <p className="agent-field-hint">Loading matching INEC polling units...</p>
                )}

                {unitsError && (
                  <div className="agent-notice agent-notice-warning" role="alert">
                    <p>{unitsError}</p>
                    <button
                      type="button"
                      className="agent-secondary-button"
                      onClick={() => loadAvailableUnits(token(), electionId, referenceSearch)}
                    >
                      Retry loading references
                    </button>
                  </div>
                )}

                {electionId && !unitsLoading && !unitsError && availableUnits.length === 0 && (
                  <p className="agent-field-hint">
                    No matching available INEC references were returned. Try another search term or use manual entry if the polling unit is genuinely missing.
                  </p>
                )}

                {pollingUnitId && (
                  <div className="agent-notice agent-notice-info" role="status">
                    <strong>INEC reference selected</strong>
                    <p>
                      Reference ID: {pollingUnitId}. Current reference status:{" "}
                      {availableUnits.find((unit) => String(unit.id) === pollingUnitId)?.verification_status || "unchanged"}.
                      Selecting this record does not verify it.
                    </p>
                    <button
                      type="button"
                      className="agent-secondary-button"
                      onClick={clearSelectedUnit}
                      disabled={uploading}
                    >
                      Clear selection
                    </button>
                  </div>
                )}

                <div className="agent-form-grid">
                  <Field label="Polling-unit name" htmlFor="polling-unit-name">
                    <input
                      id="polling-unit-name"
                      name="polling_unit_name"
                      type="text"
                      maxLength={200}
                      value={pollingUnitName}
                      onChange={(event) => {
                        setPollingUnitId("");
                        setPollingUnitName(event.target.value);
                      }}
                      placeholder="e.g. Community Primary School"
                      required
                      disabled={!isAgentApproved || !isAccountActive || uploading}
                    />
                  </Field>

                  <Field label="Polling-unit ID / code" htmlFor="polling-unit-code">
                    <input
                      id="polling-unit-code"
                      name="polling_unit_code"
                      type="text"
                      maxLength={100}
                      value={pollingUnitCode}
                      onChange={(event) => {
                        setPollingUnitId("");
                        setPollingUnitCode(event.target.value.toUpperCase());
                      }}
                      placeholder="Enter the polling-unit code"
                      required
                      disabled={!isAgentApproved || !isAccountActive || uploading}
                    />
                  </Field>

                  <Field label="State" htmlFor="state-name">
                    <input
                      id="state-name"
                      name="state_name"
                      type="text"
                      maxLength={150}
                      value={stateName}
                      onChange={(event) => {
                        setPollingUnitId("");
                        setStateName(event.target.value);
                      }}
                      placeholder="e.g. Lagos"
                      required
                      disabled={!isAgentApproved || !isAccountActive || uploading}
                    />
                  </Field>

                  <Field label="Local Government Area" htmlFor="lga-name" hint="Optional">
                    <input
                      id="lga-name"
                      name="lga_name"
                      type="text"
                      maxLength={150}
                      value={lgaName}
                      onChange={(event) => {
                        setPollingUnitId("");
                        setLgaName(event.target.value);
                      }}
                      placeholder="e.g. Ikeja"
                      disabled={!isAgentApproved || !isAccountActive || uploading}
                    />
                  </Field>

                  <Field label="Ward" htmlFor="ward-name" hint="Optional">
                    <input
                      id="ward-name"
                      name="ward_name"
                      type="text"
                      maxLength={150}
                      value={wardName}
                      onChange={(event) => {
                        setPollingUnitId("");
                        setWardName(event.target.value);
                      }}
                      placeholder="Enter ward name"
                      disabled={!isAgentApproved || !isAccountActive || uploading}
                    />
                  </Field>
                </div>

                <p className="agent-field-hint">
                  If you select an existing INEC reference, the database ID is submitted. If you manually edit its identifying details, the selection is cleared and the form uses the manual-entry workflow instead.
                </p>

                <Field
                  label="Result-sheet image"
                  htmlFor="result-sheet-file"
                  hint="JPG, PNG or WEBP. Maximum file size: 5 MB."
                >
                  <input
                    id="result-sheet-file"
                    name="resultSheet"
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                    onChange={(event) => setResultFile(event.target.files?.[0] || null)}
                    required
                    disabled={!isAgentApproved || !isAccountActive || uploading}
                  />
                </Field>

                {resultFile && (
                  <div className="agent-selected-file">
                    <span className="agent-selected-file-icon"><EmptyIcon /></span>
                    <span>
                      <strong>{resultFile.name}</strong>
                      <small>{(resultFile.size / (1024 * 1024)).toFixed(2)} MB</small>
                    </span>
                    <button
                      type="button"
                      onClick={() => setResultFile(null)}
                      aria-label="Remove selected result-sheet image"
                      disabled={uploading}
                    >
                      Remove
                    </button>
                  </div>
                )}

                {uploadError && <p className="agent-upload-error" role="alert">{uploadError}</p>}
                {uploadMessage && <p className="agent-upload-success" role="status">{uploadMessage}</p>}

                <div className="agent-form-actions">
                  <button
                    type="submit"
                    className="agent-primary-link agent-upload-button"
                    disabled={uploading || !isAgentApproved || !isAccountActive}
                  >
                    {uploading ? "Submitting evidence..." : "Submit for review"}
                    {!uploading && <span aria-hidden="true">↗</span>}
                  </button>
                  <p>Your submission will not be treated as verified until it completes the review process.</p>
                </div>
              </form>
            </section>

            <section className="agent-panel agent-registration-panel" id="register-polling-unit">
              <div className="agent-panel-title-row">
                <div className="agent-panel-icon" aria-hidden="true">+</div>
                <div>
                  <span className="agent-section-kicker">LOCATION REFERENCE</span>
                  <h2>Register a polling unit</h2>
                  <p>Use this form only if the polling unit is genuinely missing from the reference data. An administrator must review it.</p>
                </div>
              </div>

              <div className="agent-notice agent-notice-info">
                <strong>Registration is not automatic verification</strong>
                <p>Provide accurate identifying details. Do not guess coordinates or treat a new registration as an approved polling unit.</p>
              </div>

              <form className="agent-upload-form" onSubmit={handleRegisterPollingUnit}>
                <Field label="Election" htmlFor="register-election-id">
                  <select
                    id="register-election-id"
                    name="election_id"
                    value={registerElectionId}
                    onChange={(event) => setRegisterElectionId(event.target.value)}
                    required
                    disabled={electionsLoading || elections.length === 0 || !isAgentApproved || !isAccountActive || registeringUnit}
                  >
                    <option value="">{electionsLoading ? "Loading elections..." : "Select an election"}</option>
                    {elections.map((election) => (
                      <option key={election.id} value={String(election.id)}>
                        {election.name || election.title || `Election #${election.id}`}
                      </option>
                    ))}
                  </select>
                </Field>

                <div className="agent-form-grid">
                  <Field label="Polling-unit name" htmlFor="register-polling-unit-name">
                    <input
                      id="register-polling-unit-name"
                      name="polling_unit_name"
                      type="text"
                      maxLength={200}
                      value={registerPollingUnitName}
                      onChange={(event) => setRegisterPollingUnitName(event.target.value)}
                      placeholder="Official polling-unit name"
                      required
                      disabled={!isAgentApproved || !isAccountActive || registeringUnit}
                    />
                  </Field>

                  <Field label="Polling-unit ID / code" htmlFor="register-polling-unit-code">
                    <input
                      id="register-polling-unit-code"
                      name="polling_unit_code"
                      type="text"
                      maxLength={100}
                      value={registerPollingUnitCode}
                      onChange={(event) => setRegisterPollingUnitCode(event.target.value.toUpperCase())}
                      placeholder="Official polling-unit code"
                      required
                      disabled={!isAgentApproved || !isAccountActive || registeringUnit}
                    />
                  </Field>

                  <Field label="State" htmlFor="register-state-name">
                    <input
                      id="register-state-name"
                      name="state_name"
                      type="text"
                      maxLength={150}
                      value={registerStateName}
                      onChange={(event) => setRegisterStateName(event.target.value)}
                      placeholder="State"
                      required
                      disabled={!isAgentApproved || !isAccountActive || registeringUnit}
                    />
                  </Field>

                  <Field label="Local Government Area" htmlFor="register-lga-name" hint="Optional">
                    <input
                      id="register-lga-name"
                      name="lga_name"
                      type="text"
                      maxLength={150}
                      value={registerLgaName}
                      onChange={(event) => setRegisterLgaName(event.target.value)}
                      placeholder="Local Government Area"
                      disabled={!isAgentApproved || !isAccountActive || registeringUnit}
                    />
                  </Field>

                  <Field label="Ward" htmlFor="register-ward-name" hint="Optional">
                    <input
                      id="register-ward-name"
                      name="ward_name"
                      type="text"
                      maxLength={150}
                      value={registerWardName}
                      onChange={(event) => setRegisterWardName(event.target.value)}
                      placeholder="Ward name"
                      disabled={!isAgentApproved || !isAccountActive || registeringUnit}
                    />
                  </Field>
                </div>

                {registrationError && <p className="agent-upload-error" role="alert">{registrationError}</p>}
                {registrationMessage && <p className="agent-upload-success" role="status">{registrationMessage}</p>}

                <div className="agent-form-actions">
                  <button
                    type="submit"
                    className="agent-secondary-button agent-register-button"
                    disabled={registeringUnit || !isAgentApproved || !isAccountActive}
                  >
                    {registeringUnit ? "Submitting polling unit..." : "Submit polling unit for review"}
                  </button>
                  <p>Pending polling-unit submissions are subject to administrator verification.</p>
                </div>
              </form>
            </section>

            <section className="agent-panel agent-history-panel">
              <div className="agent-history-heading">
                <div>
                  <span className="agent-section-kicker">EVIDENCE LOG</span>
                  <h2>Recent submissions</h2>
                  <p>Follow the review status of result sheets submitted through your account.</p>
                </div>
                <button
                  type="button"
                  className="agent-secondary-button"
                  onClick={() => loadHistory(token())}
                  disabled={historyLoading}
                >
                  {historyLoading ? "Refreshing..." : "Refresh"}
                </button>
              </div>

              <div className="agent-history-filters" aria-label="Filter submissions">
                {[
                  { value: "all", label: "All", count: submittedSheets.length },
                  { value: "pending", label: "Awaiting review", count: awaitingReview },
                  { value: "approved", label: "Approved", count: approvedSheets },
                  { value: "rejected", label: "Rejected", count: rejectedSheets },
                ].map((filter) => (
                  <button
                    type="button"
                    key={filter.value}
                    className={historyFilter === filter.value ? "agent-history-filter is-active" : "agent-history-filter"}
                    onClick={() => setHistoryFilter(filter.value)}
                    aria-pressed={historyFilter === filter.value}
                  >
                    {filter.label}<span>{filter.count}</span>
                  </button>
                ))}
              </div>

              {historyLoading ? (
                <div className="agent-empty-state">
                  <div className="agent-loading-spinner" />
                  <p>Loading your submission history...</p>
                </div>
              ) : historyError ? (
                <div className="agent-empty-state">
                  <h3>Unable to load submissions</h3>
                  <p className="agent-upload-error">{historyError}</p>
                  <button type="button" className="agent-primary-link" onClick={() => loadHistory(token())}>
                    Try again
                  </button>
                </div>
              ) : filteredSheets.length === 0 ? (
                <div className="agent-empty-state">
                  <span className="agent-empty-icon"><EmptyIcon /></span>
                  <h3>{submittedSheets.length === 0 ? "No submissions yet" : "No submissions match this filter"}</h3>
                  <p>
                    {submittedSheets.length === 0
                      ? "Your submitted result sheets will appear here."
                      : "Choose another status filter to see your records."}
                  </p>
                  {submittedSheets.length === 0 && (
                    <a href="#agent-upload" className="agent-primary-link">Submit your first result sheet</a>
                  )}
                </div>
              ) : (
                <div className="agent-submission-list">
                  {filteredSheets.map((sheet) => {
                    const status = getStatus(sheet);
                    const statusClass = status.replace(/[^a-z0-9]+/g, "-");

                    return (
                      <article className="agent-submission-item" key={sheet.id}>
                        <div className="agent-submission-file-icon"><EmptyIcon /></div>
                        <div className="agent-submission-details">
                          <strong>{sheet.original_filename || `Result sheet #${sheet.id}`}</strong>
                          <p>{sheet.election_name || sheet.election_title || `Election #${sheet.election_id}`}</p>
                          <p>
                            {sheet.polling_unit_name || `Polling Unit #${sheet.polling_unit_id || "Not specified"}`}
                            {sheet.polling_unit_code ? ` · ${sheet.polling_unit_code}` : ""}
                          </p>
                          {(sheet.state_name || sheet.lga_name) && (
                            <p>{[sheet.state_name, sheet.lga_name].filter(Boolean).join(" · ")}</p>
                          )}
                          <small>Submitted: {formatDate(sheet.uploaded_at)}</small>
                          {sheet.reviewer_notes && (
                            <p className="agent-reviewer-notes">
                              <strong>Reviewer feedback:</strong> {sheet.reviewer_notes}
                            </p>
                          )}
                        </div>
                        <span className={`agent-submission-status status-${statusClass}`}>
                          {formatStatus(status)}
                        </span>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </div>

          <aside className="agent-sidebar">
            <section className="agent-panel agent-quick-links">
              <div className="agent-sidebar-heading">
                <span className="agent-section-kicker">NAVIGATION</span>
                <h2>Quick links</h2>
              </div>
              <Link to="/elections">
                <span className="agent-quick-link-icon">◈</span>
                <span><strong>Explore elections</strong><small>Review available elections</small></span>
                <span className="agent-quick-link-arrow">↗</span>
              </Link>
              <Link to="/results">
                <span className="agent-quick-link-icon">▥</span>
                <span><strong>Published results</strong><small>View available result data</small></span>
                <span className="agent-quick-link-arrow">↗</span>
              </Link>
              <Link to="/evidence">
                <span className="agent-quick-link-icon">▤</span>
                <span><strong>Evidence centre</strong><small>Review evidence information</small></span>
                <span className="agent-quick-link-arrow">↗</span>
              </Link>
              <Link to="/methodology">
                <span className="agent-quick-link-icon">◎</span>
                <span><strong>Methodology</strong><small>How BallotLens reviews evidence</small></span>
                <span className="agent-quick-link-arrow">↗</span>
              </Link>
            </section>

            <section className="agent-panel agent-security-panel">
              <div className="agent-security-icon" aria-hidden="true">✓</div>
              <span className="agent-section-kicker">EVIDENCE STANDARD</span>
              <h2>Protect evidence integrity</h2>
              <p>Upload clear, relevant records and provide accurate polling-unit details. Never alter evidence or submit unverified location information as fact.</p>
              <div className="agent-security-divider" />
              <p>Uploaded result sheets are not automatically verified or published. An authorised review process is required.</p>
            </section>

            <section className="agent-panel agent-account-panel">
              <div className="agent-sidebar-heading">
                <span className="agent-section-kicker">YOUR DETAILS</span>
                <h2>Account information</h2>
              </div>
              <div className="agent-account-row"><span>Account role</span><strong>{user.role || "observer"}</strong></div>
              <div className="agent-account-row"><span>Organisation</span><strong>{user.organisation_name || "Not provided"}</strong></div>
              <div className="agent-account-row"><span>Phone number</span><strong>{user.phone_number || "Not provided"}</strong></div>
              <div className="agent-account-row"><span>Email</span><strong>{user.email || "Not provided"}</strong></div>
              <div className="agent-account-row"><span>Account status</span><strong>{isAccountActive ? "Active" : "Inactive"}</strong></div>
            </section>
          </aside>
        </section>

        <footer className="agent-dashboard-footer">
          <span>© {new Date().getFullYear()} BallotLens International</span>
          <span>Evidence. Transparency. Accountability.</span>
          <Link to="/methodology">Our methodology</Link>
        </footer>
      </div>
    </main>
  );
}
