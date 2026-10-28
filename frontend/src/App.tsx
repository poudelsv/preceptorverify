import { useEffect, useState } from "react";
import {
  canEmbed,
  getResources,
  professions,
  readSelection,
  states,
  type Profession,
} from "./data/resources";
import "./App.css";

function App() {
  const [selection, setSelection] = useState(() =>
    readSelection(window.location.search),
  );
  const [frameOpen, setFrameOpen] = useState(false);
  const [copied, setCopied] = useState("");
  const resources = getResources(selection.profession, selection.state);
  const resource =
    resources.find((r) => r.id === selection.source) ?? resources[0];
  const profession = professions.find((p) => p.id === selection.profession)!;
  const stateName = states.find(([code]) => code === selection.state)![1];
  useEffect(() => {
    const params = new URLSearchParams({
      profession: selection.profession,
      state: selection.state,
      source: resource.id,
    });
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}?${params}${window.location.hash}`,
    );
  }, [selection, resource.id]);
  useEffect(() => {
    const update = () => {
      setSelection(readSelection(window.location.search));
      setFrameOpen(false);
    };
    window.addEventListener("popstate", update);
    return () => window.removeEventListener("popstate", update);
  }, []);
  function choose(professionId: Profession, state: string, source?: string) {
    const next = getResources(professionId, state);
    setSelection({
      profession: professionId,
      state: state as typeof selection.state,
      source: source ?? next[0].id,
    });
    setFrameOpen(false);
    setCopied("");
  }
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied("Link copied");
    } catch {
      setCopied(
        "Copy this page’s address from your browser to share this selection.",
      );
    }
  }
  return (
    <>
      <a className="skip" href="#lookup">
        Skip to lookup
      </a>
      <header className="header">
        <a href="/" className="brand">
          <span className="brand-icon" aria-hidden="true">
            P<span>✓</span>
          </span>
          Preceptor<span>Verify</span>
        </a>
        <nav aria-label="Main navigation">
          <a className="active" href="#lookup">
            License lookup
          </a>
          <a href="#how-it-works">How it works</a>
          <a href="#sources">Our sources ↗</a>
        </nav>
        <span className="header-note">
          <span className="dot" /> Official resources, one place
        </span>
      </header>
      <main>
        <section className="intro">
          <div>
            <div className="eyebrow">THE OFFICIAL SOURCE. A SIMPLER PATH.</div>
            <h1>
              License lookup,
              <br />
              <span>without the legwork.</span>
            </h1>
            <p>
              Find the right licensing board in seconds. Choose a profession
              <br className="desktop-break" /> and state, then go straight to
              the official verification resource.
            </p>
          </div>
          <div className="coverage">
            <div className="coverage-art" aria-hidden="true">
              ✚<span>✓</span>
            </div>
            <div>
              <strong>50 states + DC</strong>
              <span>Nursing & physician resources</span>
            </div>
          </div>
        </section>
        <div className="workspace" id="lookup">
          <aside className="selector card">
            <div className="section-label">START YOUR LOOKUP</div>
            <h2>Find a license resource</h2>
            <p className="muted">Three choices. The right place to start.</p>
            <label htmlFor="profession">
              <span className="step">1</span> Profession
            </label>
            <select
              id="profession"
              value={selection.profession}
              onChange={(e) =>
                choose(e.target.value as Profession, selection.state)
              }
            >
              {professions.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label} ({p.short})
                </option>
              ))}
            </select>
            <label htmlFor="state">
              <span className="step">2</span> Licensing state
            </label>
            <select
              id="state"
              value={selection.state}
              onChange={(e) => choose(selection.profession, e.target.value)}
            >
              {states.map(([code, name]) => (
                <option key={code} value={code}>
                  {name}
                </option>
              ))}
            </select>
            <label htmlFor="source">
              <span className="step">3</span> Lookup source
            </label>
            <select
              id="source"
              value={resource.id}
              onChange={(e) =>
                choose(selection.profession, selection.state, e.target.value)
              }
            >
              {resources.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
            <div className="source-choices" aria-label="Available sources">
              {resources.map((r) => (
                <button
                  key={r.id}
                  className={
                    resource.id === r.id
                      ? "source-choice selected"
                      : "source-choice"
                  }
                  onClick={() =>
                    choose(selection.profession, selection.state, r.id)
                  }
                  aria-pressed={resource.id === r.id}
                >
                  <span className="radio" />
                  <span>
                    {r.name}
                    <small>
                      {r.kind === "lookup"
                        ? "License lookup"
                        : r.kind === "board"
                          ? "State board website"
                          : "Board directory"}
                    </small>
                  </span>
                  {resource.id === r.id && <span className="check">✓</span>}
                </button>
              ))}
            </div>
            <div className="privacy-note">
              <span aria-hidden="true">♧</span>
              <p>
                Your search stays with you.
                <br />
                <span>We don’t collect provider or license details.</span>
              </p>
            </div>
          </aside>
          <section className="resource card" aria-labelledby="resource-title">
            <div className="resource-bar">
              <span>
                <span className="dot" /> OFFICIAL RESOURCE
              </span>
              <button className="text-button" onClick={copyLink}>
                Copy link ↗
              </button>
            </div>
            <div className="resource-content" key={resource.id}>
              <div className="tags">
                <span>{stateName}</span>
                <span>{profession.short}</span>
              </div>
              <h2 id="resource-title">{resource.name}</h2>
              <a
                className="domain"
                href={resource.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                {new URL(resource.url).hostname} ↗
              </a>
              <p className="resource-description">{resource.description}</p>
              <div className="external-panel">
                <span className="window-icon" aria-hidden="true">
                  ↗
                </span>
                <h3>Continue on the official website</h3>
                <p>{resource.embedding.reason}</p>
                <a
                  className="primary-button"
                  href={resource.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open official lookup <span aria-hidden="true">↗</span>
                </a>
                <small>
                  Opens in a new tab · Follow the source’s terms of use
                </small>
              </div>
              {canEmbed(resource) && (
                <div className="embed-controls">
                  <button onClick={() => setFrameOpen(!frameOpen)}>
                    {frameOpen
                      ? "Close in-app view"
                      : "Display official resource in-app"}
                  </button>
                  {frameOpen && (
                    <>
                      <p>
                        If this view is blank or blocked, use “Open official
                        lookup” above. The browser cannot reliably report
                        cross-origin frame failures.
                      </p>
                      <iframe
                        src={resource.url}
                        title={`${resource.name} official lookup`}
                        referrerPolicy="no-referrer"
                        sandbox="allow-forms allow-scripts allow-same-origin allow-popups"
                      />
                    </>
                  )}
                </div>
              )}
              <div className="resource-meta">
                <span>Source reference reviewed Oct 28, 2026</span>
                <a
                  href={resource.provenanceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Source reference ↗
                </a>
              </div>
              <p className="status-message" role="status">
                {copied}
              </p>
            </div>
            <div className="truth-note">
              <span aria-hidden="true">ⓘ</span>
              <p>
                License status comes from the issuing board.
                <br />
                <span>
                  PreceptorVerify helps you find the source. It does not issue
                  verification results.
                </span>
              </p>
            </div>
          </section>
        </div>
        <section className="how" id="how-it-works">
          <div>
            <div className="section-label">A CLEAR PATH TO THE SOURCE</div>
            <h2>
              A little less searching.
              <br /> A lot more clarity.
            </h2>
          </div>
          <article>
            <span>01</span>
            <h3>Choose your license</h3>
            <p>Select the profession and the state that issued the license.</p>
          </article>
          <article>
            <span>02</span>
            <h3>Pick an official source</h3>
            <p>Use the state board or a national resource such as Nursys.</p>
          </article>
          <article>
            <span>03</span>
            <h3>Check at the source</h3>
            <p>
              Enter the provider’s details on the official site and review its
              current record.
            </p>
          </article>
        </section>
        <section className="sources" id="sources">
          <div>
            <h2>Built around official resources.</h2>
            <p>
              Board website links are sourced from NCSBN and FSMB directories.
              Some resources open at a board homepage; follow its verification
              link. Availability and coverage can change.
            </p>
          </div>
          <div>
            <a
              href="https://www.ncsbn.org/membership/us-members/contact-bon.page"
              target="_blank"
              rel="noopener noreferrer"
            >
              NCSBN board directory ↗
            </a>
            <a
              href="https://www.fsmb.org/contact-a-state-medical-board"
              target="_blank"
              rel="noopener noreferrer"
            >
              FSMB board directory ↗
            </a>
            <a
              href="https://www.nursys.com/LQC/LQCTerms.aspx"
              target="_blank"
              rel="noopener noreferrer"
            >
              Nursys QuickConfirm ↗
            </a>
          </div>
        </section>
      </main>
      <footer>
        <span>
          PreceptorVerify{" "}
          <span className="muted">/ A direct path to official information</span>
        </span>
        <span>
          Independent directory · Not affiliated with licensing boards
        </span>
      </footer>
    </>
  );
}
export default App;
