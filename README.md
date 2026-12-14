# PreceptorVerify

A simple path to official nursing and physician license-verification resources
for all 50 U.S. states and the District of Columbia.

## Live demo

[Open the PreceptorVerify demo](https://poudelsv.github.io/preceptorverify/) to filter the public directory by profession and state, then open official lookup resources. The GitHub Pages build includes the public directory only. The private application and file workspace requires the server and sign-in.

Run `npm ci` and `npm run build:demo` to build the static demo into `dist/portfolio/`. GitHub Pages serves that build from the root of the `gh-pages` branch.

## Application features

- Select profession (RN, LPN/LVN, APRN/NP or physician MD), issuing state and source.
- Open official state board resources, Nursys QuickConfirm and Texas-specific
  nursing and physician lookup pages.
- Separate RN and practical/vocational boards where applicable.
- Copy a link that preserves the chosen profession, state and source.
- Use the NCSBN/FSMB directory fallback if a board link has moved.
- Responsive keyboard-accessible interface with clear source references.
- All states are visible by default. Filter by state name/abbreviation, select
  several states together, or clear the selection to return to all 50 states + DC.
- National certification resources: AMCB (CNM/CM midwives), ANCC nursing,
  NPCB/AANPCB nurse practitioners, NCCPA PA-C and ABMS physician board certification.
  Request-based services are labeled as instructions rather than instant search.
- Results load in groups of 12 to keep the all-state view manageable, and shared
  search links preserve multiple selected states and the state-name filter.

The public lookup directory does not automatically verify clinician license status. The private workspace can record a reviewer’s official-source check, with a source URL and date. Most state
resources now default to direct search forms or their required official entry portals. Terms, sign-in, paid requests, and known review limitations are labeled. Always review the current record and notices on the official site. See [the lookup audit](docs/lookup-audit.md).

Embedding is supported in the UI only for individually approved sources. Every
current source opens externally because both permission and working cross-origin
embedding have not been established. We do not bypass frame restrictions or
copy Nursys data. The external link stays available even for future embedded sources.

## Host on your own Mac (no ChatGPT hosting)

The complete application can now run with persistent SQLite storage, local document files, and independent password accounts. See [the macOS setup and free sharing guide](docs/self-hosting-macos.md).

```sh
npm ci
npm run build
cp .env.example .env
npm run selfhost:user -- your-email@example.com
npm start
```

Use Node.js 24 LTS or newer for the self-hosted server. The guide covers a free HTTPS link through Tailscale Funnel, automatic startup, backups, and accounts. No data from the hosted workspace is migrated automatically.

## Run locally

Use Node.js 22.12+ (Node 24 LTS recommended) and npm.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite to develop the public pages. The hosted application workspace uses sign-in and private cloud storage. For full local QA after building, run `node scripts/preview-workspace.mjs`; this uses synthetic identity and ephemeral data on loopback only.

```sh
npm test
npm run build
```

The production build is a Worker at `dist/server/index.js`, with embedded frontend assets. `.openai/hosting.json` retains the existing Sites project and declares D1/R2 bindings. Publish through Sites so the database migrations and storage bindings are applied. The workspace build cannot be served as a static-only directory.

## Existing backend preserved

The FastAPI root and `/health` endpoints, environment configuration and async
SQLAlchemy/PostgreSQL foundation are unchanged. To run the backend separately,
use Python 3.13+ and install the dependencies in `backend/pyproject.toml`, then
run `uvicorn app.main:app --reload` from `backend/`.

The Sites Worker deployment does not host the Python service. Provider search,
automated ingestion, bulk verification, AI assistance, monitoring and reports
remain future work, requiring appropriate official API/data permissions.

## Sources and maintenance

Direct lookup routes were reviewed November 4, 2026; the original board contact directories were assembled October 28, 2026:

- [NCSBN nursing board directory](https://www.ncsbn.org/membership/us-members/contact-bon.page)
- [FSMB medical board directory](https://www.fsmb.org/contact-a-state-medical-board)
- [Nursys QuickConfirm terms](https://www.nursys.com/LQC/LQCTerms.aspx)

Refresh public nursing contact links with `python3 scripts/refresh_nursing_directory.py`
from the repo root, then review the JSON diff and run the tests. The script
requires curl and only reads directory/contact pages. Keep manually reviewed
lookup links and profession-specific overrides in `frontend/src/data/resources.ts`.
Medical sources have provenance and availability notes in `medical-boards.json`.

See [architecture and embedding policy](docs/architecture.md) for the repository
assessment, implementation choices, known limits and future integration plan.

## Application and file workspace

The app now includes Home, Find a License, Applications & Sheets, and Files.
Sign-in is required for private semester records and application files. The
workspace supports browser OCR, editable sheets, XLSX import/export, comments,
review states, file previews, nested folders, and recoverable trash. It uses
Sites D1/R2 storage and a Worker, while retaining the existing FastAPI source.

See [workspace scope and operating notes](docs/application-workspace.md) for
processing limits, account isolation, import behavior, and what the browser OCR
release does and does not verify. Source contains the reference headers only,
not the supplied student/preceptor records.
