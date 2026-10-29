import { lazy, Suspense } from "react";
import LicenseLookup from "./LicenseLookup";
import "./App.css";
import "./workspace/workspace.css";
const Workspace = lazy(() => import("./workspace/Workspace"));
function Home() {
  return (
    <main className="home-page">
      <section className="home-hero">
        <div>
          <div className="eyebrow">
            BUILT FOR THE WORK BEHIND CLINICAL PLACEMENTS
          </div>
          <h1>
            From application
            <br />
            to a clearer <span>review.</span>
          </h1>
          <p>
            PreceptorVerify brings official license resources, application
            documents, and semester tracking into one place—so less time is
            spent moving between board websites, spreadsheets, and folders.
          </p>
          <div className="hero-actions">
            <a
              className="primary-button"
              href="/find-license?profession=rn&states=all"
            >
              Find a license →
            </a>
            <a className="outline-button" href="/applications">
              Open application workspace
            </a>
          </div>
          <div className="home-stats">
            <span>
              <strong>50 + DC</strong>state license resources
            </span>
            <span>
              <strong>5</strong>national certification sources
            </span>
            <span>
              <strong>One place</strong>semester sheets & applications
            </span>
          </div>
        </div>
        <div className="home-workflow">
          <div className="section-label">THE PRECEPTORVERIFY WORKFLOW</div>
          <div>
            <span>01</span>
            <h3>Receive an application</h3>
            <p>Upload a digital PDF, scanned form, or image.</p>
          </div>
          <div>
            <span>02</span>
            <h3>Review the details</h3>
            <p>
              Browser text extraction and OCR create an editable draft with page
              evidence.
            </p>
          </div>
          <div>
            <span>03</span>
            <h3>Check the official source</h3>
            <p>
              Open the issuing board or certification body and record the check.
            </p>
          </div>
          <div>
            <span>04</span>
            <h3>Keep the semester organized</h3>
            <p>
              Maintain sheets, comments, original files, and workflow folders.
            </p>
          </div>
        </div>
      </section>
      <section className="home-reason">
        <div>
          <div className="eyebrow">WHY IT WAS BUILT</div>
          <h2>A practical answer to scattered work.</h2>
        </div>
        <p>
          Clinical placement work often means finding the correct licensing
          board, reading an application, copying information into a semester
          sheet, and filing the original. PreceptorVerify was built to connect
          those steps and make the source of each detail easier to check.
        </p>
      </section>
      <section className="home-cards">
        <a className="card" href="/find-license">
          <span className="section-label">PUBLIC DIRECTORY</span>
          <h2>Find a License</h2>
          <p>
            Browse all states, select several at once, and find nursing,
            physician, AMCB, and other certification resources.
          </p>
          <span>Browse official sources ↗</span>
        </a>
        <a className="card" href="/applications">
          <span className="section-label">PRIVATE WORKSPACE</span>
          <h2>Applications & Sheets</h2>
          <p>
            Read uploaded forms, review extracted fields, and maintain editable
            tracking sheets for each semester.
          </p>
          <span>Open semester sheets ↗</span>
        </a>
        <a className="card" href="/files">
          <span className="section-label">PRIVATE FILE LIBRARY</span>
          <h2>Files</h2>
          <p>
            Keep original PDFs and images in semester folders. Preview documents
            alongside the information extracted from them.
          </p>
          <span>Open file library ↗</span>
        </a>
      </section>
      <section className="home-reason">
        <div>
          <div className="eyebrow">HOW IT WORKS</div>
          <h2>
            Traceable information,
            <br />
            with a review step.
          </h2>
        </div>
        <div>
          <p>
            The existing React application is extended with protected cloud
            storage, semester records, and browser-based document reading. The
            sheet structure follows the supplied semester template. OCR runs in
            your browser; the original files and reviewed records are stored in
            your signed-in workspace.
          </p>
          <p>
            Document extraction and evidence retrieval help prepare the record.
            Official license and certification status must still come from the
            issuing authority. Handwritten or unclear fields remain subject to
            review; an extracted license number is never treated as proof of an
            active license.
          </p>
        </div>
      </section>
    </main>
  );
}
export default function App() {
  const path = window.location.pathname;
  const legacyLookup =
    path === "/" &&
    new URLSearchParams(window.location.search).has("profession");
  const page =
    path === "/find-license" || legacyLookup
      ? "lookup"
      : path === "/applications"
        ? "applications"
        : path === "/files"
          ? "files"
          : path === "/"
            ? "home"
            : "missing";
  return (
    <>
      <header className="header app-header">
        <a href="/" className="brand">
          <span className="brand-icon" aria-hidden="true">
            P<span>✓</span>
          </span>
          Preceptor<span>Verify</span>
        </a>
        <nav aria-label="Main navigation">
          {[
            ["/", "Home", "home"],
            [
              "/find-license?profession=rn&states=all",
              "Find a License",
              "lookup",
            ],
            ["/applications", "Applications & Sheets", "applications"],
            ["/files", "Files", "files"],
          ].map(([href, label, id]) => (
            <a
              key={id}
              className={page === id ? "active" : ""}
              aria-current={page === id ? "page" : undefined}
              href={href}
            >
              {label}
            </a>
          ))}
        </nav>
      </header>
      <Suspense
        fallback={
          <main>
            <p className="loading-panel">Opening workspace…</p>
          </main>
        }
      >
        {page === "home" ? (
          <Home />
        ) : page === "lookup" ? (
          <LicenseLookup />
        ) : page === "applications" || page === "files" ? (
          <Workspace filesOnly={page === "files"} />
        ) : (
          <main className="empty-workspace">
            <h1>Page not found</h1>
            <a href="/">Return home</a>
          </main>
        )}
      </Suspense>
      <footer>
        <span>PreceptorVerify · Clinical placement tools</span>
        <span>Official source links · Private application workspaces</span>
      </footer>
    </>
  );
}
