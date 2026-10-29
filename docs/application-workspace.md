# Application workspace release

## Pages

- `/`: why PreceptorVerify was built, its workflow, and links to the other pages.
- `/find-license`: the existing all-state and national certification directory.
- `/applications`: signed-in semester sheets, document intake, evidence review,
  workbook import/export, column controls, row comments, and recoverable trash.
- `/files`: the same signed-in records' semester and nested-folder file library.

Old `/?profession=...` links still open the license directory. New sharing links
retain the `/find-license` route and its filters.

## Reference structure

Only the 23 named headers from the supplied Spring 2027 workbook are included in
source. Student, preceptor, contact, and comment records were not copied into the
app or deployed assets. Nine additional fields support license/certification
numbers, review notes, and recording official source/date checks. The original
`Schedule - DO NOT USE` header remains in the schema/import/export but is hidden
from the default review form. Administrative Date Added uses America/New_York.

New semester sheets are blank until a signed-in user adds rows, uploads an
application, or confirms a workbook import. Workbook import reads the first sheet,
matches existing column labels case-insensitively, previews the row count, and
imports in atomic batches of 50. Unmatched columns and the separate Comments tab
are not imported; application row comments are supported separately. Imports
append rows and may duplicate earlier workbook imports. All workbook fields are
exported as text, including identifiers with leading zeros; formulas are not
executed or reconstructed. The app does not claim full Smartsheet parity or live
Smartsheet synchronization.

## Document reading and evidence

PDF.js reads digital PDF text, and Tesseract.js performs browser OCR for image-only
pages, PNG/JPEG/WebP images, or every PDF page when the user chooses that option.
The first OCR use downloads the model/runtime from the project's configured CDN.
The application bytes are processed in a browser worker; there is no cloud AI API
key or transmission of document bytes to an AI provider. Private originals and
extracted page text are saved to the signed-in app's own cloud storage.

Every extracted row starts as Needs review. Only explicitly labeled fields are
mapped automatically; uncertain and missing values are not invented. The original
file, page text, and field excerpts stay available for review. Failed extraction
keeps the original and creates a manual-entry draft where storage is available.
There is a 20 MB upload limit and a 30-page PDF processing limit. Handwriting and
unfamiliar layouts can be missed or misread. A handwritten sample was not supplied;
the tested scan uses synthetic printed text.

Document evidence search retrieves matching source lines with page citations. It
is a retrieval stage, not a generative RAG answer engine or an automated license
verification integration. This is deliberate for the selected browser-OCR-first
release. Human-reviewed application fields do not establish active licensure.
The reviewer uses official lookup sources, then records the source URL and check
date separately. The server refuses positive verification claims without those
fields, and extraction/import never supplies a verified status.

## Persistence and access

The React frontend and existing FastAPI source are preserved. A Sites-compatible
Worker now serves embedded compiled frontend assets plus `/api/*` routes. The
public directory/homepage remain public. The API requires identity headers supplied
by Sites' verified sign-in dispatcher for all workspace records and file access.
Every SQL lookup and mutation is scoped to that user, including nested references,
file previews/downloads, folders, and comments. Mutations also require same-origin
requests and the workspace request header. Documents are proxied from private R2,
with private/no-store responses; document data is not stored in browser localStorage.
The current release provides a private workspace per signed-in account. Shared
team sheets, reviewer roles, and real-time co-editing are not implemented.

D1 stores semester column definitions, row values/evidence, file metadata, folders,
and comments. R2 stores original document bytes. Migrations are generated through
Drizzle and applied by Sites publication; request handling never creates tables.
Row and semester versions detect concurrent edits. Cell saves serialize per row
and merge only changed values. File hashes reuse identical uploads within a user
and semester, and source-file record uniqueness prevents repeated extraction rows.
Trash is reversible and retains original files separately from row removal. There
is no permanent-delete or storage-retention policy in this release.

The local preview helper uses an in-memory SQLite/R2 adapter and a synthetic
identity only on loopback. It is not bundled into the production Worker. Preview
records are not seeded into the hosted database.

## Build and validation

Run `npm ci`, `npm test`, and `npm run build` at the repo root. `npm run db:generate`
adds migrations after schema changes. `node scripts/preview-workspace.mjs` previews
the compiled Worker locally with synthetic identity and ephemeral data.

Tests cover all-state lookup behavior, extraction without invented values,
page-evidence retrieval, anonymous/other-user rejection, same-origin mutation
checks, version conflicts, trash/restore, private file access, import isolation,
and duplicate files. Browser QA uses synthetic documents, not the supplied
student workbook records. Digital PDF and printed scan OCR produced draft rows
with page evidence; XLSX export was reopened and inspected. Handwriting accuracy,
shared team workflows, and Smartsheet synchronization remain outside verified scope.
