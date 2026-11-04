# Current lookup routing

The November 4, 2026 update replaces board-homepage defaults with the direct search catalogue in `frontend/src/data/direct-lookups.json`. See [lookup audit](lookup-audit.md) for current links, required entry steps, source provenance and review limitations. The assessment below describes the original directory release; its homepage and static-hosting sections are historical. Self-hosting uses the persistent server described in [the macOS guide](self-hosting-macos.md).

# Application architecture

The current protected application workspace and Worker storage architecture are documented in [application-workspace.md](application-workspace.md). The directory-only architecture below records the earlier release and its official-source design.

## Multi-state and certification update

The directory now opens with all 50 states and DC rather than defaulting the UI
to Texas. Visitors can filter by state name or abbreviation and check multiple
states. `readWorkspaceSelection` validates the multi-state URL representation,
deduplicates states, caps restored filter text, and supports old single-state
links. An empty state selection means all jurisdictions. `filterStates` combines
the selected states with the text filter; empty matches provide a clear reset.
Cards render in batches of 12 and the state matching is memoized. Each state card
has its own source selector and official lookup link. A shared single-state
search also retains the selected source.

National certifications are a separate scope: AMCB CNM/CM, ANCC, NPCB/AANPCB,
NCCPA PA-C and ABMS physician board certification. The national view does not
pretend that a certification is state licensure or offer duplicate per-state
certification searches. AMCB links to the certification directory discovered
from its consumer page, with that page as the source/fallback. ANCC and NPCB
resources are labeled as verification instructions because access, request
routes and fees vary. ABMS distinguishes consumer search from professional
primary-source verification. No terms are accepted or provider queries submitted
automatically. State nursing/MD source coverage and the backend are preserved.

Additional tests cover the all-state default, multi-state URL validation, filter
intersection, legacy links, and national/state separation. Browser checks cover
multiple-state selection, MD selection, AMCB, empty results and mobile layout.

## Existing project inspected

The repository has React 19, TypeScript 6 and Vite 8 in `frontend/`, and
FastAPI, Pydantic Settings and an async SQLAlchemy/PostgreSQL foundation in
`backend/`. At inspection, the UI was the Vite starter. The backend implemented
root and health routes, with no provider-search endpoint or verification dataset.
The roadmap's scraping, AI, monitoring and reporting were future capabilities.

## Chosen approach

Keep the stack and make the first useful feature a static, curated resource
directory. The browser needs no database or backend to choose a profession,
state and source. This keeps deployment simple and leaves FastAPI's existing
routes/configuration/database code untouched. A future authorized provider API
can be added to FastAPI without coupling directory navigation to record ingestion.

- `frontend/src/data/nursing-boards.json`: 54 board entries for all 50 states
  and DC, collected from NCSBN member contact pages. Includes separate RN and
  practical/vocational boards in California, Louisiana and West Virginia.
- `frontend/src/data/medical-boards.json`: 51 MD board references from FSMB,
  with source provenance and availability distinction. Tennessee's MD reference
  uses its own health-department page because FSMB's shared link led to DO.
- `frontend/src/data/resources.ts`: typed profession selection, matching, source
  descriptions, stable source IDs, URL parameter validation and embedding policy.
- `frontend/src/App.tsx`: accessible native selectors and source cards, official
  links, source notes, mobile layout and copyable selection URLs.
- `scripts/refresh_nursing_directory.py`: deliberate, reviewable directory-only
  refresh. Reads contact pages, never license records. Requires Python 3 and curl.

## Trust boundary and embedding

No license-status data is fabricated, cached or inferred. There is no automatic
search submission, terms acceptance, CAPTCHA handling, proxy, scraped verification
response or AI verification assertion. The visitor completes the search on the
official site. Shared URLs contain only profession/state/source, never names or
license numbers. Nursys is offered for nursing but not claimed to cover every
state, license type, or current board data submission.

External navigation is the current default for every source. A resource can only
enable the in-app iframe path when `embedding.status` is `approved` and both a
permission-evidence URL and review date exist. Before changing that flag, review
the source's terms/permission, final redirected page, CSP `frame-ancestors`,
X-Frame-Options, cookies and the deployed app origin. Missing headers alone are
not permission. No external source met both requirements during this release.

The iframe path is sandboxed, user-initiated, and always retains the official
external link and a blank/blocked-view explanation. Cross-origin iframe load
events cannot reliably prove that a lookup rendered. Do not label a frame as
successfully loaded based on `onLoad`, or strip the source's protection headers.

Nursys's [QuickConfirm terms](https://www.nursys.com/LQC/LQCTerms.aspx) require
user certification and prohibit automated extraction. Its official terms page
is the handoff target. Texas nursing uses the public portal linked by the
[Texas BON bulletin](https://www.bon.texas.gov/pdfs/newsletter_pdfs/2022/January%202022%20Bulletin%20web.pdf).
The Texas MD link uses the current
[TMB lookup page](https://www.tmb.texas.gov/index.php/resources/for-the-public/look-up-a-license).

## Availability limits

Directory review date is October 28, 2026; it is not a verification timestamp for
any clinician, a legal approval, or a guarantee that all external services are
reachable. Some board links were available only through the authoritative
directory; anti-bot responses, timeouts and stale links occurred during review.
Texas nursing returned an anti-bot page to the command-line check; Nursys's HEAD
request redirected repeatedly. Neither establishes iframe compatibility. Users
can always choose the NCSBN/FSMB directory fallback. Most state resources open a
board homepage rather than a prefilled lookup. MD is the only physician type in
this release; DO boards and additional professions need distinct source review.

## Deployment and next integration

Build the existing React frontend into `frontend/dist`; the root build script
copies its static output into `dist` for hosting. `.openai/hosting.json` binds
the Sites deployment to `dist`. The Python backend is retained in source but not hosted as part of the
static Site, and is not required for this release. No production database,
credentials, connector access or paid APIs are needed.

Next add reviewed direct lookup destinations and permitted embeddable partners.
Only add automated verification through documented/licensed board or vendor APIs,
with explicit provenance, retrieval timestamps and clear error/unknown states.
Add authentication and a retention model before saving rosters or provider data.

## Validation

`npm test` checks 204 profession/state combinations, split boards, source URL
validation, stale/invalid selection links, nursing-only Nursys, Texas-specific
sources and fail-closed embedding. `npm run build` type-checks and produces the
production frontend. Browser QA checks profession/state/source transitions,
copy-link feedback and the desktop and 390px mobile layout. No clinician
verification or third-party terms acceptance is part of QA.
