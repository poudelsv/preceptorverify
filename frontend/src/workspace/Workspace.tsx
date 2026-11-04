import PdfPreview from "./PdfPreview";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  api,
  send,
  type Column,
  type DocumentFile,
  type Folder,
  type Semester,
  type SheetRow,
} from "./types";
import { extractFields, readApplication, retrieveEvidence } from "./extraction";

const primary = "student_name_last_first";
const today = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/New_York",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
const reviewOrder = [
  primary,
  "preceptor_name_last_first_credentials",
  "preceptor_email_for_welcome",
  "m_number",
  "profession",
  "state",
  "license_number",
  "license_expiration",
  "certification",
  "certification_number",
  "site_name",
  "organization",
  "specialty",
  "clinical",
  "verification_status",
  "verification_source",
  "verification_date",
];
const initialColumns = [
  primary,
  "preceptor_name_last_first_credentials",
  "specialty",
  "clinical",
  "state",
  "status",
  "agreement_status",
  "verification_status",
];
const workflows = [
  "Needs processing",
  "Needs scheduled",
  "Processed and scheduled",
  "Published",
  "Issues",
  "Cancelled",
];
const displayError = (error: unknown) =>
  error instanceof Error ? error.message : "The action failed";
function Cell({
  value,
  onSave,
  label = "Edit cell",
}: {
  value: string;
  label?: string;
  onSave: (value: string) => Promise<void>;
}) {
  const [draft, setDraft] = useState(value);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => setDraft(value), [value]);
  return (
    <div className="editable-cell">
      <input
        value={draft}
        disabled={saving}
        aria-label={label}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={async () => {
          if (draft === value) return;
          setSaving(true);
          try {
            await onSave(draft);
            setError("");
          } catch (e) {
            setError(displayError(e));
          } finally {
            setSaving(false);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") {
            setDraft(value);
            e.currentTarget.blur();
          }
        }}
      />
      {error && <span className="cell-error">{error}</span>}
    </div>
  );
}
export default function Workspace({
  filesOnly = false,
}: {
  filesOnly?: boolean;
}) {
  const [session, setSession] = useState<{
    authenticated: boolean;
    email: string | null;
    storage: boolean;
    signInUrl?: string;
    signOutUrl?: string;
    selfHosted?: boolean;
  } | null>(null);
  const [semesters, setSemesters] = useState<Semester[]>([]),
    [semesterId, setSemesterId] = useState("");
  const [rows, setRows] = useState<SheetRow[]>([]),
    [files, setFiles] = useState<DocumentFile[]>([]),
    [folders, setFolders] = useState<Folder[]>([]);
  const [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState("");
  const [query, setQuery] = useState(""),
    [reviewFilter, setReviewFilter] = useState("all"),
    [trash, setTrash] = useState(false),
    [selected, setSelected] = useState<string[]>([]);
  const [visibleColumns, setVisibleColumns] = useState(initialColumns),
    [sort, setSort] = useState({ id: primary, asc: true });
  const [activeFile, setActiveFile] = useState<DocumentFile | null>(null),
    [activeRow, setActiveRow] = useState<SheetRow | null>(null),
    [notes, setNotes] = useState<
      { id: string; body: string; created: number }[]
    >([]),
    [note, setNote] = useState(""),
    [evidenceQuery, setEvidenceQuery] = useState("");
  const [folderId, setFolderId] = useState(""),
    [forceOcr, setForceOcr] = useState(false),
    [newName, setNewName] = useState("2027 Spring"),
    [showArchived, setShowArchived] = useState(false),
    [confirmImport, setConfirmImport] = useState<{
      data: Record<string, string>[];
      label: string;
    } | null>(null);
  const cancel = useRef(false),
    fileInput = useRef<HTMLInputElement>(null),
    importInput = useRef<HTMLInputElement>(null),
    latest = useRef(0),
    rowQueue = useRef(new Map<string, Promise<SheetRow>>());
  const semester = semesters.find((s) => s.id === semesterId);
  function folderPath(id: string) {
    const names: string[] = [],
      seen = new Set<string>();
    let folder = folders.find((f) => f.id === id);
    while (folder && !seen.has(folder.id)) {
      names.unshift(folder.name);
      seen.add(folder.id);
      folder = folders.find((f) => f.id === folder?.parent);
    }
    return names.join(" / ");
  }
  async function loadSemesters() {
    const values = await api<Semester[]>("/semesters");
    setSemesters(values);
    setSemesterId((id) =>
      values.some((s) => s.id === id)
        ? id
        : values.find((s) => !s.archived)?.id || values[0]?.id || "",
    );
  }
  async function reload() {
    if (!semesterId) return;
    const token = ++latest.current;
    const [r, f, d] = await Promise.all([
      api<SheetRow[]>(`/records?semester=${semesterId}`),
      api<DocumentFile[]>(`/files?semester=${semesterId}`),
      api<Folder[]>(`/folders?semester=${semesterId}`),
    ]);
    if (token === latest.current) {
      rowQueue.current.clear();
      setRows(r);
      setFiles(f);
      setFolders(d);
      setActiveRow((old) =>
        old ? r.find((row) => row.id === old.id) || null : null,
      );
    }
  }
  useEffect(() => {
    api<
      typeof session extends null
        ? never
        : { authenticated: boolean; email: string | null; storage: boolean }
    >("/session")
      .then((s) => setSession(s))
      .catch((e) => setError(displayError(e)));
  }, []);
  useEffect(() => {
    if (session?.authenticated)
      loadSemesters().catch((e) => setError(displayError(e)));
  }, [session?.authenticated]);
  useEffect(() => {
    setRows([]);
    setFiles([]);
    setFolders([]);
    setSelected([]);
    setActiveRow(null);
    setActiveFile(null);
    setFolderId("");
    reload().catch((e) => setError(displayError(e)));
    return () => {
      latest.current++;
    };
  }, [semesterId]);
  useEffect(() => {
    setNote("");
    if (!activeRow) {
      setNotes([]);
      return;
    }
    let live = true;
    api<typeof notes>(`/records/${activeRow.id}/notes`)
      .then((n) => {
        if (live) setNotes(n);
      })
      .catch((e) => setError(displayError(e)));
    return () => {
      live = false;
    };
  }, [activeRow?.id]);
  async function action(task: () => Promise<void>) {
    setError("");
    try {
      await task();
    } catch (e) {
      setError(displayError(e));
    }
  }
  async function createSemester() {
    const name = newName.trim();
    if (!name) return;
    await action(async () => {
      const s = await api<Semester>("/semesters", {
        method: "POST",
        body: send({ name }),
      });
      await loadSemesters();
      setSemesterId(s.id);
      setMessage(
        "Semester created. Start with an upload, workbook import, or a blank row.",
      );
    });
  }
  async function updateRow(
    row: SheetRow,
    data: Record<string, string>,
    review = row.review,
    deleted?: boolean,
  ) {
    const changes = Object.fromEntries(
      Object.entries(data).filter(([key, value]) => value !== row.data[key]),
    );
    const operation = (
      rowQueue.current.get(row.id) || Promise.resolve(row)
    ).then((current) =>
      api<SheetRow>(`/records/${row.id}`, {
        method: "PATCH",
        body: send({
          data: { ...current.data, ...changes },
          review: review === row.review ? current.review : review,
          deleted,
          version: current.version,
        }),
      }),
    );
    rowQueue.current.set(row.id, operation);
    try {
      const changed = await operation;
      setRows((all) => all.map((r) => (r.id === row.id ? changed : r)));
      setActiveRow((r) => (r?.id === row.id ? changed : r));
    } catch (error) {
      rowQueue.current.delete(row.id);
      throw error;
    }
  }
  async function newRow() {
    if (!semester) return;
    await action(async () => {
      const row = await api<SheetRow>("/records", {
        method: "POST",
        body: send({
          semester: semester.id,
          data: { date_added: today(), verification_status: "Not checked" },
        }),
      });
      setRows((rs) => [row, ...rs]);
      setActiveRow(row);
    });
  }
  async function openFile(file: DocumentFile) {
    await action(async () => {
      setActiveFile(await api<DocumentFile>(`/files/${file.id}`));
      setEvidenceQuery("");
    });
  }
  async function openRow(row: SheetRow) {
    setActiveRow(row);
    if (row.file_id) {
      const f = files.find((f) => f.id === row.file_id);
      if (f && !f.deleted) await openFile(f);
    } else setActiveFile(null);
  }
  async function processFile(file: File, stored?: DocumentFile) {
    if (!semester) return;
    cancel.current = false;
    setError("");
    let document = stored;
    try {
      if (file.size > 20 * 1024 * 1024)
        throw new Error("Each file must be 20 MB or smaller");
      if (!document) {
        setBusy(`Saving ${file.name}`);
        const form = new FormData();
        form.set("file", file);
        form.set("semester", semester.id);
        if (folderId) form.set("folder", folderId);
        document = await api<DocumentFile>("/files", {
          method: "POST",
          body: form,
        });
      }
      setBusy(`Reading ${file.name}`);
      const pages = await readApplication(
        file,
        setBusy,
        () => cancel.current,
        forceOcr,
      );
      if (cancel.current)
        throw new Error(
          "Processing cancelled. The original file is saved for later.",
        );
      const result = extractFields(pages, semester.columns);
      result.fields.date_added = today();
      const saved = await api<{
        file: DocumentFile;
        record: SheetRow;
        existing?: boolean;
      }>(`/files/${document.id}/extraction`, {
        method: "POST",
        body: send({ pages, ...result }),
      });
      await reload();
      setActiveFile(saved.file);
      setActiveRow(saved.record);
      setMessage(
        saved.existing
          ? "File text refreshed. Existing row edits were preserved."
          : "Draft row added. Review the extracted fields against the original file.",
      );
    } catch (e) {
      setError(displayError(e));
      if (document && !cancel.current) {
        try {
          const saved = await api<{ file: DocumentFile; record: SheetRow }>(
            `/files/${document.id}/extraction`,
            { method: "POST", body: send({ pages: [], fields: {} }) },
          );
          setActiveFile(saved.file);
          setActiveRow(saved.record);
          setMessage(
            "Original file saved. Enter the fields manually or retry document reading.",
          );
        } catch {
          /* Keep the original error visible. */
        }
      }
      await reload().catch(() => {});
    } finally {
      setBusy("");
    }
  }
  async function uploads(list: FileList | null) {
    if (!list) return;
    for (const file of Array.from(list)) {
      await processFile(file);
      if (cancel.current) break;
    }
    if (fileInput.current) fileInput.current.value = "";
  }
  const filteredRows = useMemo(
    () =>
      rows
        .filter((r) => !!r.deleted === trash)
        .filter(
          (r) =>
            !folderId ||
            files.find((f) => f.id === r.file_id)?.folder === folderId,
        )
        .filter((r) => reviewFilter === "all" || r.review === reviewFilter)
        .filter(
          (r) =>
            !query ||
            Object.values(r.data).some((v) =>
              v.toLowerCase().includes(query.toLowerCase()),
            ),
        )
        .sort(
          (a, b) =>
            (a.data[sort.id] || "").localeCompare(
              b.data[sort.id] || "",
              undefined,
              { numeric: true },
            ) * (sort.asc ? 1 : -1),
        ),
    [rows, query, sort, reviewFilter, trash, folderId, files],
  );
  const filteredFiles = files.filter(
    (f) =>
      !!f.deleted === trash &&
      (!folderId || f.folder === folderId) &&
      (!query || f.name.toLowerCase().includes(query.toLowerCase())),
  );
  const columns =
    semester?.columns.filter((c) => visibleColumns.includes(c.id)) || [];
  useEffect(() => setEvidenceQuery(""), [activeFile?.id]);
  const reviewColumns =
    semester?.columns
      .filter((c) => c.id !== "schedule_do_not_use")
      .toSorted(
        (a, b) =>
          (reviewOrder.includes(a.id) ? reviewOrder.indexOf(a.id) : 100) -
          (reviewOrder.includes(b.id) ? reviewOrder.indexOf(b.id) : 100),
      ) || [];
  const evidence = retrieveEvidence(activeFile?.pages || [], evidenceQuery);
  async function readWorkbook(file: File) {
    if (file.size > 10 * 1024 * 1024) {
      setError("Use a workbook under 10 MB");
      return;
    }
    setBusy("Reading workbook locally");
    await action(async () => {
      const { readSheet } = await import("read-excel-file/browser");
      const data = await readSheet(file);
      const headers = data[0].map((v) => String(v ?? "").trim());
      const mapping = headers.map(
        (h) =>
          semester?.columns.find(
            (c) => c.label.toLowerCase() === h.toLowerCase(),
          )?.id,
      );
      if (!mapping.some(Boolean))
        throw new Error(
          "No columns match this semester. Add the matching columns before importing.",
        );
      const imported = data
        .slice(1)
        .map((values) =>
          Object.fromEntries(
            values.flatMap((v, i) =>
              mapping[i] && v !== null && v !== ""
                ? [
                    [
                      mapping[i]!,
                      v instanceof Date
                        ? v.toISOString().slice(0, 10)
                        : String(v),
                    ],
                  ]
                : [],
            ),
          ),
        )
        .filter((r) => Object.keys(r).some((k) => k !== "key"));
      if (imported.length > 1500)
        throw new Error("Import up to 1,500 non-empty rows at a time");
      setConfirmImport({ data: imported, label: file.name });
    });
    setBusy("");
    if (importInput.current) importInput.current.value = "";
  }
  async function commitImport() {
    if (!confirmImport || !semester) return;
    cancel.current = false;
    setBusy("Importing rows");
    const queue = confirmImport;
    let imported = 0;
    try {
      for (let i = 0; i < queue.data.length; i += 50) {
        setBusy(
          `Importing ${i + 1}–${Math.min(i + 50, queue.data.length)} of ${queue.data.length}`,
        );
        await api("/records/import", {
          method: "POST",
          body: send({
            semester: semester.id,
            rows: queue.data.slice(i, i + 50),
          }),
        });
        imported = Math.min(i + 50, queue.data.length);
      }
      setConfirmImport(null);
      setMessage(`${imported} rows imported. Official checks remain separate.`);
    } catch (e) {
      setError(displayError(e));
      setConfirmImport({ ...queue, data: queue.data.slice(imported) });
      setMessage(
        `${imported} rows were imported; the remaining rows are still in the import preview.`,
      );
    } finally {
      await reload().catch(() => {});
      setBusy("");
    }
  }
  async function exportSheet() {
    if (!semester) return;
    await action(async () => {
      const { default: writeXlsx } = await import("write-excel-file/browser");
      const data = [
        semester.columns.map((c) => ({
          value: c.label,
          fontWeight: "bold" as const,
        })),
        ...rows
          .filter((r) => !r.deleted)
          .map((r) =>
            semester.columns.map((c) => ({
              value: r.data[c.id] || "",
              type: String,
            })),
          ),
      ];
      await writeXlsx(data, {
        sheet: semester.name.slice(0, 31).replace(/[\\/?*\[\]:]/g, " "),
        columns: semester.columns.map(() => ({ width: 25 })),
      }).toFile(`${semester.name}.xlsx`);
    });
  }
  async function addColumn() {
    if (!semester) return;
    const label = window.prompt("New column name");
    if (!label?.trim()) return;
    const id = "custom_" + crypto.randomUUID().replaceAll("-", "").slice(0, 16);
    await action(async () => {
      const updated = await api<Semester>(`/semesters/${semester.id}`, {
        method: "PATCH",
        body: send({
          version: semester.version,
          columns: [
            ...semester.columns,
            { id, label: label.trim(), type: "text" },
          ],
        }),
      });
      setSemesters((ss) => ss.map((s) => (s.id === updated.id ? updated : s)));
      setVisibleColumns((cs) => [...cs, id]);
    });
  }
  async function removeColumn(column: Column) {
    if (
      !semester ||
      !window.confirm(
        `Remove “${column.label}” from this sheet? Existing cell values are retained but this column will no longer appear in exports.`,
      )
    )
      return;
    await action(async () => {
      const updated = await api<Semester>(`/semesters/${semester.id}`, {
        method: "PATCH",
        body: send({
          version: semester.version,
          columns: semester.columns.filter((c) => c.id !== column.id),
        }),
      });
      setSemesters((ss) => ss.map((s) => (s.id === updated.id ? updated : s)));
    });
  }
  async function bulkTrash() {
    await action(async () => {
      for (const row of rows.filter((r) => selected.includes(r.id)))
        await updateRow(row, row.data, row.review, !trash);
      setSelected([]);
      setMessage(trash ? "Rows restored" : "Rows moved to trash");
    });
  }
  async function addFolder() {
    if (!semester) return;
    const name = window.prompt("Folder name");
    if (!name?.trim()) return;
    await action(async () => {
      await api("/folders", {
        method: "POST",
        body: send({ semester: semester.id, parent: folderId || null, name }),
      });
      await reload();
    });
  }
  if (!session)
    return (
      <main className="workspace-page">
        <div className="card loading-panel">
          {error || "Loading your workspace…"}
        </div>
      </main>
    );
  if (!session.authenticated)
    return (
      <main className="workspace-page">
        <section className="signin-panel card">
          <div className="eyebrow">PRIVATE SEMESTER WORKSPACE</div>
          <h1>
            {filesOnly
              ? "Your application file library"
              : "Applications, evidence & semester sheets"}
          </h1>
          <p>
            Sign in to upload documents, review extracted fields, and save your
            editable sheets. Files and records belong to your signed-in account.
          </p>
          <a
            className="primary-button"
            target="_top"
            href={`${session.signInUrl || "/signin-with-chatgpt"}?return_to=${encodeURIComponent(filesOnly ? "/files" : "/applications")}`}
          >
            {session.selfHosted ? "Sign in →" : "Sign in with ChatGPT →"}
          </a>
          <a href="/find-license">Browse public license resources</a>
        </section>
      </main>
    );
  return (
    <main className="workspace-page">
      <div className="workspace-title">
        <div>
          <div className="eyebrow">YOUR PRIVATE WORKSPACE</div>
          <h1>
            {filesOnly
              ? "File library"
              : "Application intake & semester sheets"}
          </h1>
          <p>
            {filesOnly
              ? "Keep application files organized by semester and workflow."
              : "Read digital PDFs and scans, review the evidence, and maintain editable semester records."}
          </p>
        </div>
        <div className="account-note">
          {session.email}
          <a
            target="_top"
            href={session.signOutUrl || "/signout-with-chatgpt?return_to=/"}
          >
            Sign out
          </a>
        </div>
      </div>
      {error && (
        <div className="notice error" role="alert">
          {error}
          <button onClick={() => setError("")}>Dismiss</button>
        </div>
      )}
      {message && (
        <div className="notice" role="status">
          {message}
          <button onClick={() => setMessage("")}>Dismiss</button>
        </div>
      )}
      {!session.storage && (
        <div className="notice error">
          Storage is not ready on this deployment. Please try again after setup
          completes.
        </div>
      )}
      <div className="semester-layout">
        <aside className="semester-sidebar card">
          <div className="section-label">SEMESTER SHEETS</div>
          <div className="semester-list">
            {semesters
              .filter((s) => showArchived || !s.archived)
              .map((s) => (
                <button
                  key={s.id}
                  className={s.id === semesterId ? "selected" : ""}
                  disabled={!!busy}
                  onClick={() => setSemesterId(s.id)}
                >
                  ▦ {s.name}
                  {!!s.archived && <small>Archived</small>}
                </button>
              ))}
          </div>
          <label className="small-label">
            New semester
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="2027 Spring"
              maxLength={80}
            />
          </label>
          <button className="outline-button" onClick={createSemester}>
            + Create semester
          </button>
          <label className="toggle-line">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
            />{" "}
            Show archived
          </label>
          {semester && (
            <>
              <hr />
              <div className="section-label">FILE DIRECTORY</div>
              <button
                className={!folderId ? "folder-link selected" : "folder-link"}
                onClick={() => setFolderId("")}
              >
                ▱ All semester files
              </button>
              {folders.map((folder) => (
                <button
                  key={folder.id}
                  className={
                    folderId === folder.id
                      ? "folder-link selected"
                      : "folder-link"
                  }
                  onClick={() => setFolderId(folder.id)}
                  style={{ paddingLeft: folder.parent ? 25 : 12 }}
                >
                  ▱ {folderPath(folder.id)}
                </button>
              ))}
              <button className="text-button" onClick={addFolder}>
                + New folder {folderId ? "inside selected folder" : ""}
              </button>
            </>
          )}
        </aside>
        <section className="sheet-area">
          {!semester ? (
            <div className="card empty-workspace">
              <h2>Create your first semester</h2>
              <p>
                The sheet starts with the columns from your Spring 2027
                reference, plus license-check and review fields. No reference
                student records are preloaded.
              </p>
              <button className="primary-button" onClick={createSemester}>
                Create {newName || "semester"}
              </button>
            </div>
          ) : (
            <>
              <div className="sheet-topbar">
                <div>
                  <h2>{semester.name}</h2>
                  <span>
                    {rows.filter((r) => !r.deleted).length} records ·{" "}
                    {files.filter((f) => !f.deleted).length} files ·{" "}
                    {
                      rows.filter(
                        (r) => !r.deleted && r.review === "Needs review",
                      ).length
                    }{" "}
                    need review
                  </span>
                </div>
                <div className="toolbar-actions">
                  <button
                    className="text-button"
                    onClick={() =>
                      action(async () => {
                        const name = window.prompt(
                          "Semester name",
                          semester.name,
                        );
                        if (!name?.trim()) return;
                        await api(`/semesters/${semester.id}`, {
                          method: "PATCH",
                          body: send({ name, version: semester.version }),
                        });
                        await loadSemesters();
                      })
                    }
                  >
                    Rename
                  </button>
                  <button
                    className="text-button"
                    onClick={() =>
                      action(async () => {
                        await api(`/semesters/${semester.id}`, {
                          method: "PATCH",
                          body: send({
                            archived: !semester.archived,
                            version: semester.version,
                          }),
                        });
                        await loadSemesters();
                      })
                    }
                  >
                    {semester.archived ? "Unarchive" : "Archive"}
                  </button>
                  <button
                    className="outline-button"
                    onClick={() => action(reload)}
                  >
                    Refresh
                  </button>
                </div>
              </div>
              <section className="intake-panel card">
                <div>
                  <span className="section-label">
                    AUTOMATIC DOCUMENT INTAKE
                  </span>
                  <h3>Upload applications. Review the extracted fields.</h3>
                  <p>
                    Digital PDFs use their text layer. Scanned PDFs and images
                    use browser OCR. Handwriting can be incomplete or misread;
                    every extracted row starts as Needs review.
                  </p>
                  <label className="toggle-line">
                    <input
                      type="checkbox"
                      checked={forceOcr}
                      onChange={(e) => setForceOcr(e.target.checked)}
                    />{" "}
                    OCR every PDF page (for mixed printed and handwritten forms)
                  </label>
                  <small>
                    PDF, PNG, JPEG, WebP · 20 MB per file · up to 30 PDF pages ·
                    OCR models download on first use
                  </small>
                </div>
                <div>
                  <input
                    ref={fileInput}
                    className="sr-only"
                    type="file"
                    multiple
                    accept="application/pdf,image/png,image/jpeg,image/webp"
                    onChange={(e) => uploads(e.target.files)}
                  />
                  <button
                    className="primary-button"
                    disabled={!!busy}
                    onClick={() => fileInput.current?.click()}
                  >
                    + Upload & extract
                  </button>
                  <small>
                    Saved to{" "}
                    {folderId
                      ? folders.find((f) => f.id === folderId)?.name
                      : "semester root"}
                  </small>
                </div>
              </section>
              {busy && (
                <div className="notice" role="status">
                  <span>{busy}</span>
                  {!busy.startsWith("Import") &&
                    !busy.startsWith("Reading workbook") && (
                      <button
                        onClick={() => {
                          cancel.current = true;
                        }}
                      >
                        Cancel after current page
                      </button>
                    )}
                </div>
              )}
              <div className="sheet-toolbar">
                <input
                  type="search"
                  aria-label={filesOnly ? "Search files" : "Search rows"}
                  placeholder={
                    filesOnly
                      ? "Search file names…"
                      : "Search student, preceptor, site…"
                  }
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                <label className="toggle-line">
                  <input
                    type="checkbox"
                    checked={trash}
                    onChange={(e) => {
                      setTrash(e.target.checked);
                      setSelected([]);
                    }}
                  />{" "}
                  Trash
                </label>
                {!filesOnly && (
                  <>
                    <select
                      aria-label="Review filter"
                      value={reviewFilter}
                      onChange={(e) => setReviewFilter(e.target.value)}
                    >
                      <option value="all">All review states</option>
                      <option>Needs review</option>
                      <option>Reviewed</option>
                      <option>Issues</option>
                    </select>
                    <button className="outline-button" onClick={newRow}>
                      + Add row
                    </button>
                    <input
                      ref={importInput}
                      className="sr-only"
                      type="file"
                      accept=".xlsx"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) readWorkbook(f);
                      }}
                    />
                    <button
                      className="outline-button"
                      disabled={!!busy}
                      onClick={() => importInput.current?.click()}
                    >
                      Import XLSX
                    </button>
                    <button className="outline-button" onClick={exportSheet}>
                      Export XLSX
                    </button>
                    <details className="column-menu">
                      <summary>Columns</summary>
                      <div>
                        {semester.columns.map((c) => (
                          <div key={c.id}>
                            <label>
                              <input
                                type="checkbox"
                                checked={visibleColumns.includes(c.id)}
                                onChange={() =>
                                  setVisibleColumns((v) =>
                                    v.includes(c.id)
                                      ? v.filter((id) => id !== c.id)
                                      : [...v, c.id],
                                  )
                                }
                              />
                              {c.label}
                            </label>
                            {c.id.startsWith("custom_") && (
                              <button
                                aria-label={`Remove ${c.label}`}
                                onClick={() => removeColumn(c)}
                              >
                                ×
                              </button>
                            )}
                          </div>
                        ))}
                        <button onClick={addColumn}>+ Add column</button>
                      </div>
                    </details>
                    {!!selected.length && (
                      <button className="danger-button" onClick={bulkTrash}>
                        {trash ? "Restore" : "Trash"} {selected.length} rows
                      </button>
                    )}
                  </>
                )}
              </div>
              {filesOnly ? (
                <div className="card file-list">
                  <div className="file-list-header">
                    <strong>
                      {folderId
                        ? folders.find((f) => f.id === folderId)?.name
                        : "All semester files"}
                    </strong>
                    <button
                      className="text-button"
                      onClick={() =>
                        action(async () => {
                          if (!folderId) return;
                          const name = window.prompt(
                            "Folder name",
                            folders.find((f) => f.id === folderId)?.name,
                          );
                          if (name) {
                            await api(`/folders/${folderId}`, {
                              method: "PATCH",
                              body: send({ name }),
                            });
                            await reload();
                          }
                        })
                      }
                      disabled={!folderId}
                    >
                      Rename folder
                    </button>
                  </div>
                  {!filteredFiles.length && (
                    <div className="empty-workspace">
                      <h3>No files here yet</h3>
                      <p>Upload an application or select another folder.</p>
                    </div>
                  )}
                  {filteredFiles.map((f) => (
                    <div className="file-row" key={f.id}>
                      <button onClick={() => openFile(f)}>
                        <span className="file-icon">
                          {f.mime === "application/pdf" ? "PDF" : "IMG"}
                        </span>
                        <span>
                          <strong>{f.name}</strong>
                          <small>
                            {(f.size / 1024).toFixed(0)} KB · {f.extraction}
                          </small>
                        </span>
                      </button>
                      <select
                        aria-label={`Move ${f.name} to folder`}
                        value={f.folder || ""}
                        onChange={(e) =>
                          action(async () => {
                            await api(`/files/${f.id}`, {
                              method: "PATCH",
                              body: send({ folder: e.target.value || null }),
                            });
                            await reload();
                          })
                        }
                      >
                        <option value="">Semester root</option>
                        {folders.map((d) => (
                          <option key={d.id} value={d.id}>
                            {folderPath(d.id)}
                          </option>
                        ))}
                      </select>
                      <button
                        className="text-button"
                        onClick={() =>
                          action(async () => {
                            const name = window.prompt("File name", f.name);
                            if (name) {
                              await api(`/files/${f.id}`, {
                                method: "PATCH",
                                body: send({ name }),
                              });
                              await reload();
                            }
                          })
                        }
                      >
                        Rename
                      </button>
                      <button
                        className="text-button"
                        onClick={() =>
                          action(async () => {
                            await api(`/files/${f.id}`, {
                              method: "PATCH",
                              body: send({ deleted: !trash }),
                            });
                            await reload();
                            setActiveFile(null);
                          })
                        }
                      >
                        {trash ? "Restore" : "Trash"}
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="card sheet-scroll">
                  <table className="semester-sheet">
                    <thead>
                      <tr>
                        <th>
                          <input
                            type="checkbox"
                            aria-label="Select all visible rows"
                            checked={
                              !!filteredRows.length &&
                              filteredRows.every((r) => selected.includes(r.id))
                            }
                            onChange={(e) =>
                              setSelected(
                                e.target.checked
                                  ? filteredRows.map((r) => r.id)
                                  : [],
                              )
                            }
                          />
                        </th>
                        <th>Review / file</th>
                        {columns.map((c) => (
                          <th key={c.id}>
                            <button
                              onClick={() =>
                                setSort({
                                  id: c.id,
                                  asc: sort.id === c.id ? !sort.asc : true,
                                })
                              }
                            >
                              {c.label}
                              {sort.id === c.id ? (sort.asc ? " ↑" : " ↓") : ""}
                            </button>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {filteredRows.map((row) => (
                        <tr key={row.id}>
                          <td>
                            <input
                              type="checkbox"
                              aria-label={`Select row ${row.data[primary] || row.id}`}
                              checked={selected.includes(row.id)}
                              onChange={(e) =>
                                setSelected((v) =>
                                  e.target.checked
                                    ? [...v, row.id]
                                    : v.filter((id) => id !== row.id),
                                )
                              }
                            />
                          </td>
                          <td>
                            <button
                              className={`review-pill ${row.review === "Reviewed" ? "reviewed" : ""}`}
                              onClick={() => openRow(row)}
                            >
                              {row.review}
                              {row.file_id ? " ▱" : ""}
                            </button>
                          </td>
                          {columns.map((c) => (
                            <td key={c.id}>
                              <Cell
                                label={`${c.label} for ${row.data[primary] || "new row"}`}
                                value={row.data[c.id] || ""}
                                onSave={(value) =>
                                  updateRow(row, { ...row.data, [c.id]: value })
                                }
                              />
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {!filteredRows.length && (
                    <div className="empty-workspace">
                      <h3>
                        {trash ? "No rows in trash" : "Your sheet is ready"}
                      </h3>
                      <p>
                        Upload an application, import a workbook, or add a row.
                        Cells save when you leave them.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </section>
      </div>
      {confirmImport && (
        <div className="modal-backdrop">
          <section
            className="card confirm-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Confirm workbook import"
          >
            <h2>Import {confirmImport.data.length} rows?</h2>
            <p>
              {confirmImport.label} → {semester?.name}
            </p>
            <p>
              Only matching column headers will be imported. Comments on the
              separate Comments tab are not imported. Existing rows are
              retained; repeat imports can create duplicates.
            </p>
            <button
              className="primary-button"
              disabled={!!busy}
              onClick={commitImport}
            >
              Import rows
            </button>
            <button
              className="text-button"
              disabled={!!busy}
              onClick={() => setConfirmImport(null)}
            >
              Cancel
            </button>
          </section>
        </div>
      )}
      {(activeFile || activeRow) && (
        <div className="modal-backdrop">
          <section
            className="document-drawer card"
            role="dialog"
            aria-modal="true"
            aria-label="Application review"
          >
            <header>
              <div>
                <span className="section-label">APPLICATION REVIEW</span>
                <h2>
                  {activeFile?.name ||
                    activeRow?.data[primary] ||
                    "Row details"}
                </h2>
              </div>
              <button
                className="outline-button"
                onClick={() => {
                  setActiveFile(null);
                  setActiveRow(null);
                }}
              >
                Close
              </button>
            </header>
            <div className="document-review-layout">
              <div className="document-preview">
                {activeFile && !activeFile.deleted ? (
                  <>
                    {activeFile.mime === "application/pdf" ? (
                      <PdfPreview fileId={activeFile.id} />
                    ) : (
                      <img
                        alt="Original application"
                        src={`/api/files/${activeFile.id}/content`}
                      />
                    )}
                    <div className="preview-actions">
                      <a
                        target="_blank"
                        rel="noopener noreferrer"
                        href={`/api/files/${activeFile.id}/content?download=1`}
                      >
                        Download original
                      </a>
                      <button
                        className="text-button"
                        disabled={!!busy}
                        onClick={() =>
                          action(async () => {
                            const response = await fetch(
                              `/api/files/${activeFile.id}/content`,
                            );
                            if (!response.ok)
                              throw new Error("File download failed");
                            await processFile(
                              new File(
                                [await response.blob()],
                                activeFile.name,
                                { type: activeFile.mime },
                              ),
                              activeFile,
                            );
                          })
                        }
                      >
                        Read / reprocess file
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="empty-workspace">
                    {activeFile?.deleted
                      ? "Restore this file from trash to preview it."
                      : "This row has no attached application."}
                  </div>
                )}
              </div>
              <div className="review-fields">
                {activeRow && (
                  <>
                    <label className="small-label">
                      Review state
                      <select
                        value={activeRow.review}
                        onChange={(e) =>
                          action(() =>
                            updateRow(
                              activeRow,
                              activeRow.data,
                              e.target.value,
                            ),
                          )
                        }
                      >
                        <option>Needs review</option>
                        <option>Reviewed</option>
                        <option>Issues</option>
                      </select>
                    </label>
                    <p className="review-help">
                      Reviewed means the application fields were checked. It
                      does not establish an active license.
                    </p>
                    {reviewColumns.map((c) => (
                      <label className="small-label" key={activeRow.id + c.id}>
                        {c.label}
                        {c.id === "status" ? (
                          <select
                            value={activeRow.data[c.id] || ""}
                            onChange={(e) =>
                              action(() =>
                                updateRow(activeRow, {
                                  ...activeRow.data,
                                  [c.id]: e.target.value,
                                }),
                              )
                            }
                          >
                            <option value="">Select or edit in grid</option>
                            {[
                              ...new Set(
                                [...workflows, activeRow.data.status].filter(
                                  Boolean,
                                ),
                              ),
                            ].map((s) => (
                              <option key={s}>{s}</option>
                            ))}
                          </select>
                        ) : (
                          <Cell
                            label={c.label}
                            value={activeRow.data[c.id] || ""}
                            onSave={(value) =>
                              updateRow(activeRow, {
                                ...activeRow.data,
                                [c.id]: value,
                              })
                            }
                          />
                        )}{" "}
                        {activeRow.evidence[c.id] && (
                          <small className="field-evidence">
                            Extracted from page {activeRow.evidence[c.id].page}:{" "}
                            {activeRow.evidence[c.id].excerpt}
                          </small>
                        )}
                      </label>
                    ))}
                    <a
                      className="outline-button"
                      target="_blank"
                      rel="noopener noreferrer"
                      href={`/find-license?profession=${/md|physician/i.test(activeRow.data.profession || "") ? "md" : "aprn"}&states=${encodeURIComponent(activeRow.data.state || "all")}`}
                    >
                      Open official license resources ↗
                    </a>
                    <hr />
                    <h3>Row comments</h3>
                    {notes.map((n) => (
                      <p className="row-comment" key={n.id}>
                        {n.body}
                        <small>{new Date(n.created).toLocaleString()}</small>
                      </p>
                    ))}
                    <textarea
                      aria-label="New row comment"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      maxLength={4000}
                    />
                    <button
                      className="outline-button"
                      onClick={() =>
                        action(async () => {
                          await api(`/records/${activeRow.id}/notes`, {
                            method: "POST",
                            body: send({ body: note }),
                          });
                          setNote("");
                          setNotes(await api(`/records/${activeRow.id}/notes`));
                        })
                      }
                    >
                      Add comment
                    </button>
                  </>
                )}
                {activeFile && (
                  <section className="evidence-search">
                    <h3>Search document evidence</h3>
                    <p>
                      Retrieves matching text with page references. No generated
                      answers or verification claims.
                    </p>
                    <input
                      aria-label="Search document evidence"
                      placeholder="e.g. license number, preceptor, site"
                      value={evidenceQuery}
                      onChange={(e) => setEvidenceQuery(e.target.value)}
                    />
                    {evidence.map((e, i) => (
                      <blockquote key={i}>
                        <strong>Page {e.page}</strong>
                        <p>{e.excerpt}</p>
                      </blockquote>
                    ))}
                    {evidenceQuery && !evidence.length && (
                      <p>
                        No matching text. Check the original page; handwriting
                        may not have been recognized.
                      </p>
                    )}
                    <details>
                      <summary>Extracted page text</summary>
                      {activeFile.pages?.map((p) => (
                        <section key={p.page}>
                          <h4>
                            Page {p.page} · {p.method}
                          </h4>
                          <pre>{p.text || "No readable text extracted"}</pre>
                        </section>
                      ))}
                    </details>
                  </section>
                )}
              </div>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
