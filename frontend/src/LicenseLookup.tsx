import { useEffect, useMemo, useState } from "react";
import {
  canEmbed,
  filterStates,
  getResources,
  isNational,
  professions,
  readWorkspaceSelection,
  states,
  type Profession,
  type Resource,
} from "./data/resources";
import "./App.css";

function SourceCard({
  title,
  subtitle,
  sources,
  initialSource = "",
  onSource,
}: {
  title: string;
  subtitle: string;
  sources: Resource[];
  initialSource?: string;
  onSource?: (source: string) => void;
}) {
  const [sourceId, setSourceId] = useState(initialSource);
  const [frameOpen, setFrameOpen] = useState(false);
  useEffect(() => {
    setSourceId(initialSource);
    setFrameOpen(false);
  }, [initialSource]);
  const resource = sources.find((r) => r.id === sourceId) ?? sources[0];
  return (
    <article className="card result-card">
      <div className="result-heading">
        <div>
          <span className="section-label">{subtitle}</span>
          <h3>{title}</h3>
        </div>
        <span className="official-badge">Official source</span>
      </div>
      {sources.length > 1 && (
        <label className="card-source">
          Source for {title}
          <select
            value={resource.id}
            onChange={(e) => {
              setSourceId(e.target.value);
              setFrameOpen(false);
              onSource?.(e.target.value);
            }}
          >
            {sources.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <h4>{resource.name}</h4>
      {resource.searchMode && (
        <p className="lookup-access">
          {(
            {
              search: "Direct search",
              portal: "Interactive search portal",
              terms: "Terms before search",
              notice: "Interim board notice",
              signin: "Sign-in required",
              request: "Paid verification request",
            } as Record<string, string>
          )[resource.searchMode] || "Official search"}
        </p>
      )}
      <p className="resource-description">{resource.description}</p>
      {resource.reviewNote && (
        <p className="lookup-review-note">{resource.reviewNote}</p>
      )}
      <a
        className="primary-button"
        href={resource.url}
        target="_blank"
        rel="noopener noreferrer"
      >
        {resource.searchMode === "signin"
          ? "Open verification portal"
          : resource.searchMode === "request"
            ? "Open verification request"
            : resource.kind === "directory"
              ? "Open official directory"
              : resource.kind === "board"
                ? "Open board website"
                : resource.kind === "guidance"
                  ? "View verification instructions"
                  : "Open official lookup"}{" "}
        ↗
      </a>
      {resource.searchMode && (
        <a
          className="lookup-fallback"
          href={resource.provenanceUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          Official reference / help if search fails ↗
        </a>
      )}
      <a
        className="domain"
        href={resource.url}
        target="_blank"
        rel="noopener noreferrer"
      >
        {new URL(resource.url).hostname}
      </a>
      <details className="source-details">
        <summary>Source details & viewing options</summary>
        <p>{resource.embedding.reason}</p>
        <p>
          Reference reviewed {resource.reviewedOn}. This is a source review
          date, not a clinician verification date.
        </p>
        <a
          href={resource.provenanceUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          Official reference / fallback ↗
        </a>
      </details>
      {canEmbed(resource) && (
        <div className="embed-controls">
          <button onClick={() => setFrameOpen(!frameOpen)}>
            {frameOpen ? "Close in-app view" : "View official source in-app"}
          </button>
          {frameOpen && (
            <>
              <p>
                If this view is blank or blocked, use the official lookup link
                above.
              </p>
              <iframe
                title={`${resource.name} official lookup`}
                src={resource.url}
                referrerPolicy="no-referrer"
                sandbox="allow-forms allow-scripts allow-same-origin allow-popups"
              />
            </>
          )}
        </div>
      )}
    </article>
  );
}

function App() {
  const [search, setSearch] = useState(() =>
    readWorkspaceSelection(window.location.search),
  );
  const [visibleCount, setVisibleCount] = useState(12);
  const [copied, setCopied] = useState("");
  const national = isNational(search.profession);
  const profession = professions.find((p) => p.id === search.profession)!;
  const matchingStates = useMemo(
    () => filterStates(search.selectedStates, search.query),
    [search.selectedStates, search.query],
  );
  const stateOptions = useMemo(
    () => filterStates([], search.query),
    [search.query],
  );
  useEffect(() => {
    setVisibleCount(12);
    setCopied("");
  }, [search.profession, search.selectedStates, search.query]);
  useEffect(() => {
    const params = new URLSearchParams({
      profession: search.profession,
      states: search.selectedStates.join(",") || "all",
    });
    if (search.query) params.set("q", search.query);
    if (search.source && search.selectedStates.length === 1)
      params.set("source", search.source);
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}?${params}${window.location.hash}`,
    );
  }, [search]);
  useEffect(() => {
    const update = () =>
      setSearch(readWorkspaceSelection(window.location.search));
    window.addEventListener("popstate", update);
    return () => window.removeEventListener("popstate", update);
  }, []);
  function chooseProfession(professionId: Profession) {
    setSearch((s) => ({ ...s, profession: professionId, source: "" }));
  }
  function toggleState(code: string) {
    setSearch((s) => ({
      ...s,
      source: "",
      selectedStates: s.selectedStates.includes(code)
        ? s.selectedStates.filter((c) => c !== code)
        : [...s.selectedStates, code],
    }));
  }
  function resetStates() {
    setSearch((s) => ({ ...s, selectedStates: [], query: "", source: "" }));
  }
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied("Search link copied");
    } catch {
      setCopied("Copy the address in your browser to share this search.");
    }
  }
  return (
    <>
      <a className="skip" href="#lookup">
        Skip to lookup
      </a>
      <main>
        <section className="intro directory-intro">
          <div>
            <div className="eyebrow">EVERY STATE. OFFICIAL SOURCES.</div>
            <h1>
              License & certification lookup,
              <br />
              <span>all in one place.</span>
            </h1>
            <p>
              Browse every state, choose several at once, or check a national
              certification.
              <br className="desktop-break" /> Find the right official search
              without starting over.
            </p>
          </div>
        </section>
        <div className="quick-links" aria-label="Quick lookup choices">
          <button
            className={!national ? "quick active" : "quick"}
            onClick={() => {
              chooseProfession(national ? "rn" : search.profession);
              resetStates();
            }}
          >
            50 states + DC
          </button>
          <button
            className={search.profession === "md" ? "quick active" : "quick"}
            onClick={() => chooseProfession("md")}
          >
            Physician / MD licenses
          </button>
          <button
            className={search.profession === "amcb" ? "quick active" : "quick"}
            onClick={() => chooseProfession("amcb")}
          >
            Midwife · AMCB
          </button>
          <button
            className={
              search.profession === "certifications" ? "quick active" : "quick"
            }
            onClick={() => chooseProfession("certifications")}
          >
            Other certifications
          </button>
        </div>
        <div className="lookup-shell" id="lookup">
          <aside className="selector card directory-filters">
            <div className="section-label">CUSTOMIZE YOUR SEARCH</div>
            <h2>What are you checking?</h2>
            <label htmlFor="profession">Profession or certification</label>
            <select
              id="profession"
              value={search.profession}
              onChange={(e) => chooseProfession(e.target.value as Profession)}
            >
              {["state", "national"].map((scope) => (
                <optgroup
                  key={scope}
                  label={
                    scope === "state"
                      ? "State licenses — all 50 states + DC"
                      : "National certifications"
                  }
                >
                  {professions
                    .filter((p) => p.scope === scope)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.label} ({p.short})
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
            {national ? (
              <div className="national-explainer">
                <strong>National certification</strong>
                <p>
                  These credentials are issued by national certification bodies.
                  A state filter does not apply to this directory view.
                </p>
                <p>
                  For state nursing or MD licenses, switch the profession above.
                </p>
                <button
                  className="text-button"
                  onClick={() => chooseProfession("aprn")}
                >
                  Find state APRN / NP license resources →
                </button>
              </div>
            ) : (
              <>
                <label htmlFor="state-search">Find a state</label>
                <input
                  id="state-search"
                  type="search"
                  maxLength={80}
                  placeholder="State name or abbreviation"
                  value={search.query}
                  onChange={(e) =>
                    setSearch((s) => ({ ...s, query: e.target.value }))
                  }
                />
                <div className="state-controls">
                  <strong>
                    {search.selectedStates.length
                      ? `${search.selectedStates.length} selected`
                      : "Browsing all 51 jurisdictions"}
                  </strong>
                  <button className="text-button" onClick={resetStates}>
                    All states / clear
                  </button>
                </div>
                <p className="filter-hint">
                  Check one or more states to narrow your results.
                </p>
                <fieldset className="state-list">
                  <legend className="sr-only">
                    Select multiple licensing states
                  </legend>
                  {stateOptions.map(([code, name]) => (
                    <label key={code} className="state-option">
                      <input
                        type="checkbox"
                        checked={search.selectedStates.includes(code)}
                        onChange={() => toggleState(code)}
                      />
                      <span>{name}</span>
                      <small>{code}</small>
                    </label>
                  ))}
                  {!stateOptions.length && (
                    <p className="filter-hint">
                      No state matches. Try its full name or abbreviation.
                    </p>
                  )}
                </fieldset>
                {!!search.selectedStates.length && (
                  <div className="selected-states" aria-label="Selected states">
                    {search.selectedStates.map((code) => (
                      <button
                        key={code}
                        onClick={() => toggleState(code)}
                        aria-label={`Remove ${states.find(([c]) => c === code)![1]}`}
                      >
                        {code} ×
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
            <div className="privacy-note">
              <p>
                Search provider names and license numbers on the official
                website. PreceptorVerify does not collect those details.
              </p>
            </div>
          </aside>
          <section className="lookup-results" aria-labelledby="results-title">
            <div className="results-toolbar">
              <div>
                <div className="section-label">
                  {national
                    ? "CERTIFICATION RESOURCES"
                    : "STATE LICENSE RESOURCES"}
                </div>
                <h2 id="results-title">
                  {national
                    ? profession.label
                    : `${profession.short} · ${matchingStates.length} ${matchingStates.length === 1 ? "state / district" : "states & districts"}`}
                </h2>
                <p>
                  {national
                    ? "Certification is separate from state licensure."
                    : "Choose a source on each state card, then open its official lookup."}
                </p>
              </div>
              <button className="share-button" onClick={copyLink}>
                Share search ↗
              </button>
            </div>
            <p role="status" className="status-message">
              {copied}
            </p>
            {national ? (
              <div className="result-grid">
                {getResources(search.profession, "").map((r) => (
                  <SourceCard
                    key={r.id}
                    title={
                      r.id === "amcb"
                        ? "Midwife certification"
                        : r.id === "aanpcb"
                          ? "Nurse practitioner certification"
                          : r.id === "nccpa"
                            ? "Physician assistant certification"
                            : r.id === "abms"
                              ? "Physician board certification"
                              : "Nursing certification"
                    }
                    subtitle="NATIONAL CERTIFICATION"
                    sources={[r]}
                  />
                ))}
              </div>
            ) : (
              <>
                {!matchingStates.length && (
                  <div className="empty-state card">
                    <h3>No matching states</h3>
                    <p>Your state search and selected states do not overlap.</p>
                    <button className="primary-button" onClick={resetStates}>
                      Show all states
                    </button>
                  </div>
                )}
                <div className="result-grid">
                  {matchingStates.slice(0, visibleCount).map(([code, name]) => (
                    <SourceCard
                      key={`${search.profession}-${code}`}
                      title={name}
                      subtitle={`${code} · ${profession.short}`}
                      sources={getResources(search.profession, code)}
                      initialSource={
                        search.selectedStates.length === 1 ? search.source : ""
                      }
                      onSource={(source) => {
                        if (search.selectedStates.length === 1)
                          setSearch((s) => ({ ...s, source }));
                      }}
                    />
                  ))}
                </div>
                {matchingStates.length > visibleCount && (
                  <div className="load-more">
                    <p>
                      Showing {Math.min(visibleCount, matchingStates.length)} of{" "}
                      {matchingStates.length} jurisdictions
                    </p>
                    <button
                      className="share-button"
                      onClick={() => setVisibleCount((n) => n + 12)}
                    >
                      Show more states ↓
                    </button>
                  </div>
                )}
              </>
            )}
            <div className="truth-note directory-note">
              <p>
                Lookup buttons open the official search form or its required
                entry portal. Terms, sign-in and interim board notices are
                labeled. Select the profession on shared state portals. No
                license or certification status is inferred here.
              </p>
            </div>
          </section>
        </div>
        <section className="how" id="how-it-works">
          <div>
            <div className="section-label">A CLEAR PATH TO THE SOURCE</div>
            <h2>
              One state or several.
              <br /> The same simple flow.
            </h2>
          </div>
          <article>
            <span>01</span>
            <h3>Choose your credential</h3>
            <p>
              Select a state license or a national certification, including AMCB
              midwife certification.
            </p>
          </article>
          <article>
            <span>02</span>
            <h3>Choose your states</h3>
            <p>
              Browse all 50 states and DC or check several states to build a
              focused list.
            </p>
          </article>
          <article>
            <span>03</span>
            <h3>Search the official source</h3>
            <p>
              Open each lookup and enter the provider’s details there.
              Certification and licensure are separate checks.
            </p>
          </article>
        </section>
        <section className="sources" id="sources">
          <div>
            <h2>Official sources, clearly labeled.</h2>
            <p>
              State resources reference NCSBN and FSMB. Certification resources
              link directly to the certifying body or its verification
              instructions. Each card includes a source reference and fallback.
            </p>
          </div>
          <div>
            <a
              href="https://www.ncsbn.org/membership/us-members/contact-bon.page"
              target="_blank"
              rel="noopener noreferrer"
            >
              NCSBN nursing boards ↗
            </a>
            <a
              href="https://www.fsmb.org/contact-a-state-medical-board"
              target="_blank"
              rel="noopener noreferrer"
            >
              FSMB medical boards ↗
            </a>
            <a
              href="https://www.amcbmidwife.org/for-consumers"
              target="_blank"
              rel="noopener noreferrer"
            >
              AMCB midwife verification ↗
            </a>
          </div>
        </section>
      </main>
    </>
  );
}
export default App;
