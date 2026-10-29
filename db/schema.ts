import {
  sqliteTable,
  text,
  integer,
  index,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
export const semesters = sqliteTable(
  "semesters",
  {
    id: text("id").primaryKey(),
    owner: text("owner").notNull(),
    name: text("name").notNull(),
    columns: text("columns_json").notNull(),
    archived: integer("archived").notNull().default(0),
    version: integer("version").notNull().default(1),
    created: integer("created").notNull(),
  },
  (t) => [index("semester_owner").on(t.owner)],
);
export const records = sqliteTable(
  "records",
  {
    id: text("id").primaryKey(),
    owner: text("owner").notNull(),
    semester: text("semester").notNull(),
    data: text("data_json").notNull(),
    review: text("review").notNull().default("Needs review"),
    fileId: text("file_id"),
    evidence: text("evidence_json").notNull().default("{}"),
    version: integer("version").notNull().default(1),
    updated: integer("updated").notNull(),
    deleted: integer("deleted"),
  },
  (t) => [
    index("record_owner_semester").on(t.owner, t.semester),
    uniqueIndex("record_file_owner").on(t.owner, t.fileId),
  ],
);
export const folders = sqliteTable(
  "folders",
  {
    id: text("id").primaryKey(),
    owner: text("owner").notNull(),
    semester: text("semester").notNull(),
    parent: text("parent"),
    name: text("name").notNull(),
  },
  (t) => [index("folder_owner_semester").on(t.owner, t.semester)],
);
export const documents = sqliteTable(
  "documents",
  {
    id: text("id").primaryKey(),
    owner: text("owner").notNull(),
    semester: text("semester").notNull(),
    folder: text("folder"),
    name: text("name").notNull(),
    mime: text("mime").notNull(),
    size: integer("size").notNull(),
    sha256: text("sha256"),
    objectKey: text("object_key").notNull(),
    pages: text("pages_json").notNull().default("[]"),
    extraction: text("extraction").notNull().default("Pending"),
    created: integer("created").notNull(),
    deleted: integer("deleted"),
  },
  (t) => [
    index("document_owner_semester").on(t.owner, t.semester),
    uniqueIndex("document_hash_owner_semester").on(
      t.owner,
      t.semester,
      t.sha256,
    ),
  ],
);
export const notes = sqliteTable(
  "notes",
  {
    id: text("id").primaryKey(),
    owner: text("owner").notNull(),
    record: text("record").notNull(),
    body: text("body").notNull(),
    created: integer("created").notNull(),
  },
  (t) => [index("note_owner_record").on(t.owner, t.record)],
);
