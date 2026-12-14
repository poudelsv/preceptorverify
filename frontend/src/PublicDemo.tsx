import LicenseLookup from "./LicenseLookup";

export default function PublicDemo() {
  return (
    <>
      <header className="header app-header">
        <a href="./" className="brand">
          <span className="brand-icon" aria-hidden="true">P<span>✓</span></span>
          Preceptor<span>Verify</span>
        </a>
      </header>
      <LicenseLookup />
      <footer>
        <span>PreceptorVerify · Public license lookup demo</span>
        <span>License status is checked on the official source.</span>
      </footer>
    </>
  );
}
