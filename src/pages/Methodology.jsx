
import { Link } from "react-router-dom";
import SectionLabel from "../components/SectionLabel";
import "../styles/methodology.css";

const methodologySteps = [
  {
    number: "01",
    label: "SUBMISSION",
    title: "Election information is submitted",
    description:
      "Registered observers can submit polling-unit information and upload election result sheets through the BallotLens observer platform. Submission alone does not make information public.",
    icon: "↗",
  },
  {
    number: "02",
    label: "REVIEW",
    title: "Evidence is examined",
    description:
      "Authorized administrators review submitted result sheets. Records can be verified or rejected. Submissions that have not completed review are not treated as confirmed findings.",
    icon: "⌕",
  },
  {
    number: "03",
    label: "VERIFICATION",
    title: "Required records are checked",
    description:
      "Before results can be published, the result sheet must be verified, its polling unit must be verified, and its linked candidate vote records must also be verified.",
    icon: "✓",
  },
  {
    number: "04",
    label: "PUBLICATION",
    title: "Eligible results become public",
    description:
      "Only records that satisfy BallotLens's verification and publication requirements are included in the public results workflow.",
    icon: "◎",
  },
];

const safeguards = [
  {
    number: "01",
    title: "Verification is not an allegation",
    description:
      "A verified result sheet has passed the platform's review requirements. This does not, by itself, establish that an election was free from every form of irregularity.",
  },
  {
    number: "02",
    title: "Source records matter",
    description:
      "Election information should be assessed in the context of its source, polling-unit details, linked candidate results, and available supporting records.",
  },
  {
    number: "03",
    title: "Clear status distinctions",
    description:
      "Pending, verified, rejected, and published describe different stages or decisions. They must not be treated as interchangeable.",
  },
  {
    number: "04",
    title: "Evidence and privacy",
    description:
      "Uploaded result sheets are handled through the platform's controlled review workflow. Public results are distinct from the underlying uploaded evidence.",
  },
  {
    number: "05",
    title: "Careful interpretation",
    description:
      "Differences between election records can have multiple explanations. A discrepancy is a reason to investigate, not proof of fraud or misconduct.",
  },
  {
    number: "06",
    title: "Accountability through records",
    description:
      "Review decisions and publication checks help ensure that public information accurately reflects the status of the underlying records.",
  },
];

export default function Methodology() {
  return (
    <main className="inner-page methodology-page">
      {/* HERO */}
      <section className="methodology-hero">
        <div className="container methodology-hero-inner">
          <div className="methodology-hero-copy">
            <SectionLabel>THE ELECTRAWATCH STANDARD</SectionLabel>

            <h1>
              Evidence first.
              <br />
              <span>Every result must earn trust.</span>
            </h1>

            <p>
              ElectraWatch International is an independent election-tracking
              initiative built around traceable information, structured
              review, and responsible publication. Our approach separates
              submitted information from verified records and published
              results.
            </p>

            <div className="methodology-hero-actions">
              <Link
                to="/elections"
                className="methodology-primary-link"
              >
                Explore elections <span aria-hidden="true">↗</span>
              </Link>

              <Link
                to="/evidence"
                className="methodology-secondary-link"
              >
                View public evidence
              </Link>
            </div>
          </div>

          <aside className="methodology-standard-panel">
            <div className="methodology-panel-top">
              <span className="methodology-live-indicator" />
              <span>OUR VERIFICATION STANDARD</span>
            </div>

            <div
              className="methodology-standard-symbol"
              aria-hidden="true"
            >
              ✓
            </div>

            <h2>Verification before publication</h2>

            <p>
              Public results must pass the required record and verification
              checks before they are published.
            </p>

            <div className="methodology-standard-divider" />

            <div className="methodology-standard-row">
              <span>Result sheet</span>
              <strong>Verified</strong>
            </div>

            <div className="methodology-standard-row">
              <span>Polling unit</span>
              <strong>Verified</strong>
            </div>

            <div className="methodology-standard-row">
              <span>Candidate results</span>
              <strong>Verified</strong>
            </div>

            <p className="methodology-panel-footnote">
              These are publication requirements, not a claim that every
              submitted record has already passed review.
            </p>
          </aside>
        </div>
      </section>

      {/* METHODOLOGY IMAGE */}
      <section className="methodology-visual">
        <div className="container">
          <div className="methodology-visual-card">
            <div className="methodology-visual-overlay">
              <span className="methodology-visual-label">
                ELECTIONS. EVIDENCE. ACCOUNTABILITY.
              </span>

              <h2>
                Making election information easier to examine.
              </h2>

              <p>
                We distinguish submitted records from verified results
                so the public can better understand what the available
                evidence supports.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* REVIEW WORKFLOW */}
      <section className="methodology-process-section">
        <div className="container">
          <div className="methodology-section-heading">
            <div>
              <SectionLabel>THE REVIEW WORKFLOW</SectionLabel>
              <h2>From observer submission to public result.</h2>
            </div>

            <p>
              Receiving information is only the beginning. Verification
              and publication checks determine whether a record can
              contribute to public results.
            </p>
          </div>

          <div className="methodology-process-grid">
            {methodologySteps.map((step) => (
              <article
                className="methodology-process-card"
                key={step.number}
              >
                <div className="methodology-process-card-top">
                  <span className="methodology-step-number">
                    {step.number}
                  </span>

                  <span
                    className="methodology-step-icon"
                    aria-hidden="true"
                  >
                    {step.icon}
                  </span>
                </div>

                <span className="methodology-step-label">
                  {step.label}
                </span>

                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ACCOUNTABILITY */}
      <section className="methodology-safeguards-section">
        <div className="container">
          <div className="methodology-section-heading">
            <div>
              <SectionLabel>ACCOUNTABILITY & INTEGRITY</SectionLabel>
              <h2>Trust requires more than a number.</h2>
            </div>

            <p>
              Election information must be presented with its status,
              limitations, and context clearly distinguished.
            </p>
          </div>

          <div className="methodology-safeguards-grid">
            {safeguards.map((item) => (
              <article
                className="methodology-safeguard-card"
                key={item.number}
              >
                <span>{item.number}</span>

                <div>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* IMPORTANT DISTINCTION */}
      <section className="methodology-disclaimer-section">
        <div className="container">
          <div className="methodology-disclaimer-card">
            <div
              className="methodology-disclaimer-icon"
              aria-hidden="true"
            >
              i
            </div>

            <div>
              <SectionLabel>IMPORTANT DISTINCTION</SectionLabel>

              <h2>
                A discrepancy is a reason to investigate, not a verdict.
              </h2>

              <p>
                ElectraWatch distinguishes between recorded information,
                reviewed results, and conclusions supported by available
                evidence. Verification of a submitted record does not
                independently establish that no electoral irregularities
                occurred. Findings must be interpreted within the scope
                of the available evidence.
              </p>

              <Link
                to="/evidence"
                className="methodology-text-link"
              >
                Examine the public records{" "}
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
