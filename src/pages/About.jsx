
import { Link } from "react-router-dom";
import SectionLabel from "../components/SectionLabel";

const principles = [
  {
    number: "01",
    title: "Independence",
    description:
      "We examine election evidence objectively, without automatically favouring any political party, candidate, or institution.",
    icon: "◎",
  },
  {
    number: "02",
    title: "Transparency",
    description:
      "We aim to make sources, assessment methods, limitations, and the reasons behind published findings understandable.",
    icon: "◉",
  },
  {
    number: "03",
    title: "Accountability",
    description:
      "Significant findings should be reviewable. Corrections should be explained, and disputed conclusions should have a documented review process.",
    icon: "↗",
  },
  {
    number: "04",
    title: "Public interest",
    description:
      "We support citizens, journalists, researchers, and accredited observers in examining election information responsibly.",
    icon: "◇",
  },
];

export default function About() {
  return (
    <main className="inner-page about-page">
      {/* HERO */}
      <section className="about-hero">
        <div className="container about-hero-grid">
          <div className="about-hero-copy">
            <SectionLabel>ABOUT ELECTRAWATCH INTERNATIONAL</SectionLabel>

            <h1>
              Democracy deserves
              <br />
              <span>evidence, not assumptions.</span>
            </h1>

            <p>
              An independent election evidence and
              transparency platform to help people examine election
              information through traceable sources, documented methods,
              and responsible reporting.
            </p>

            <div className="about-hero-actions">
              <Link to="/evidence" className="about-button about-button-primary">
                Explore Evidence <span>↗</span>
              </Link>

              <Link to="/methodology" className="about-button about-button-outline">
                Our Methodology
              </Link>
            </div>

            <div className="about-hero-note">
              <span className="about-status-dot" />
              <span>Evidence-led. Independent. Public-interest focused.</span>
            </div>
          </div>

          <div className="about-hero-visual">
            <img
              src="https://images.unsplash.com/photo-1540910419892-4a36d2c3266c?auto=format&fit=crop&w=1200&q=85"
              alt="Citizens participating in a democratic election"
              className="about-hero-image"
            />

            <div className="about-image-caption">
              
            <img
              src="/MainLogo22.png"
              alt="ElectraWatch International logo"
              className="about-caption-logo"
              />
            <div>
                          <strong>Every vote matters.</strong>
                <span>Every claim deserves evidence.</span>
              </div>
            </div>

            <div className="about-image-accent" />
          </div>
        </div>
      </section>

      {/* WHO WE ARE */}
      <section className="container about-who-section">
        <div className="about-who-image-wrap">
          <img
            src="https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?auto=format&fit=crop&w=1100&q=85"
            alt="Public institutions and democratic governance"
            className="about-who-image"
            loading="lazy"
          />

          <div className="about-photo-label">
            <span>OUR PURPOSE</span>
            <strong>Making election information easier to examine.</strong>
          </div>
        </div>

        <div className="about-who-copy">
          <SectionLabel>WHO WE ARE</SectionLabel>

          <h2>
            Turning election information into
            <span> understandable evidence.</span>
          </h2>

          <p>
            Election information comes from many places, including official
            publications, polling-unit result sheets, observation reports,
            and credible reporting. Understanding how these records relate
            to one another requires more than simply collecting numbers.
          </p>

          <p>
            ElectraWatch is being developed to organise relevant information,
            document its origins, identify inconsistencies that warrant
            attention, and explain what the available evidence can—and
            cannot—reasonably establish.
          </p>

          <p>
            Our aim is to strengthen informed public scrutiny while
            protecting sensitive information and avoiding unsupported
            allegations.
          </p>

          <Link to="/methodology" className="about-text-link">
            Discover how our methodology works <span>→</span>
          </Link>
        </div>
      </section>

      {/* MISSION AND VISION */}
      <section className="about-mission-section">
        <div className="container">
          <div className="about-section-heading">
            <SectionLabel>OUR DIRECTION</SectionLabel>
            <h2>A more informed view of elections.</h2>
            <p>
              Our work is guided by a simple belief: public confidence is
              better served when election information can be examined,
              questioned, and understood.
            </p>
          </div>

          <div className="about-mission-grid">
            <article className="about-mission-card about-mission-primary">
              <div className="about-mission-number">01 / MISSION</div>
              <div className="about-mission-symbol">◎</div>
              <h3>Make evidence accessible.</h3>
              <p>
                Organise election information and supporting sources so
                citizens, journalists, researchers, and observers can
                examine the evidence and understand the limits of each
                finding.
              </p>
            </article>

            <article className="about-mission-card about-mission-secondary">
              <div className="about-mission-number">02 / VISION</div>
              <div className="about-mission-symbol">◇</div>
              <h3>Support accountable elections.</h3>
              <p>
                Contribute to an environment where election claims can be
                scrutinised responsibly, corrections are documented, and
                conclusions are supported by evidence rather than
                assumption.
              </p>
            </article>
          </div>
        </div>
      </section>

      {/* OUR ROLE */}
      <section className="container about-role-section">
        <div className="about-role-copy">
          <SectionLabel>OUR ROLE</SectionLabel>
          <h2>
            Independent scrutiny.
            <br />
            <span>Responsible conclusions.</span>
          </h2>
          <p>
            ElectraWatch supports the examination of election evidence. It
            does not replace electoral authorities, courts, or other
            institutions with legal responsibility for election outcomes.
          </p>
        </div>

        <div className="about-role-list">
          <article>
            <span className="about-role-check">+</span>
            <div>
              <h3>What we do</h3>
              <p>
                Organise evidence, identify discrepancies for further
                examination, document sources, and explain findings.
              </p>
            </div>
          </article>

          <article>
            <span className="about-role-check">+</span>
            <div>
              <h3>What we aim to uphold</h3>
              <p>
                Clear sourcing, careful review, responsible publication,
                transparent corrections, and protection of sensitive data.
              </p>
            </div>
          </article>

          <article>
            <span className="about-role-minus">−</span>
            <div>
              <h3>What we do not claim</h3>
              <p>
                We do not declare official winners but 
                live result shows potential winners, also we don't assume every
                discrepancy proves fraud, or publish allegations without
                sufficient supporting evidence.
              </p>
            </div>
          </article>
        </div>
      </section>

      {/* PRINCIPLES */}
      <section className="about-principles-section">
        <div className="container">
          <div className="about-section-heading">
            <SectionLabel>OUR COMMITMENTS</SectionLabel>
            <h2>Principles behind every finding.</h2>
            <p>
              These commitments are intended to guide how election
              information is assessed, explained, and published.
            </p>
          </div>

          <div className="about-principles-grid">
            {principles.map((item) => (
              <article className="about-principle-card" key={item.number}>
                <div className="about-principle-top">
                  <span className="about-principle-number">
                    {item.number}
                  </span>
                  <span className="about-principle-icon" aria-hidden="true">
                    {item.icon}
                  </span>
                </div>

                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* CLOSING */}
      <section className="container about-closing-section">
        <div className="about-closing-image">
          <img
            src="/Trust.jpg"
            alt="People gathered in a public civic setting"
            loading="lazy"
            className="trust-image"
          />
        </div>

        <div className="about-closing-copy">
          <SectionLabel>THE ELECTRAWATCH COMMITMENT</SectionLabel>
          <h2>
            Trust is earned
            <span> through evidence.</span>
          </h2>

          <p>
            We believe credible election scrutiny depends on traceable
            sources, careful assessment, transparent methods, and the
            willingness to correct mistakes.
          </p>

          <div className="about-closing-actions">
            <Link to="/elections" className="about-button about-button-primary">
              Explore Elections <span>↗</span>
            </Link>

            <Link to="/evidence" className="about-text-link">
              Examine the evidence →
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
