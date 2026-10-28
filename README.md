# PreceptorVerify

A simple path to official nursing and physician license-verification resources
for all 50 U.S. states and the District of Columbia.

## Working initial version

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

This release is a resource directory, not an automated verification service.
It does not generate, store or assert clinician license status. Most state
resources are board websites with their own verification links. Availability and
coverage vary. Always review the current record and notices on the official site.

Embedding is supported in the UI only for individually approved sources. Every
current source opens externally because both permission and working cross-origin
embedding have not been established. We do not bypass frame restrictions or
copy Nursys data. The external link stays available even for future embedded sources.

## Run locally

Use Node.js 22.12+ (Node 24 LTS recommended) and npm.

```sh
npm --prefix frontend ci
npm run dev
```

Open the local URL printed by Vite. No backend, database, API key or account is
required for this directory release.

```sh
npm test
npm run build
```

The build is in `dist` (also retained in `frontend/dist`). Serve `dist` through an HTTPS static
host. `.openai/hosting.json` contains the existing Sites project binding.

## Existing backend preserved

The FastAPI root and `/health` endpoints, environment configuration and async
SQLAlchemy/PostgreSQL foundation are unchanged. To run the backend separately,
use Python 3.13+ and install the dependencies in `backend/pyproject.toml`, then
run `uvicorn app.main:app --reload` from `backend/`.

The static web deployment does not host the Python service. Provider search,
automated ingestion, bulk verification, AI assistance, monitoring and reports
remain future work, requiring appropriate official API/data permissions.

## Sources and maintenance

Directory references were reviewed October 28, 2026:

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
