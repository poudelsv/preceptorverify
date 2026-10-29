import { test } from "node:test";
import assert from "node:assert/strict";
import worker from "../index.mjs";
import { makeEnvironment } from "./adapter.mjs";
function call(
  env,
  path,
  method = "GET",
  body,
  owner = "alice",
  origin = "https://test.example",
) {
  const headers = { "x-workspace-request": "1", origin };
  if (owner) headers["oai-authenticated-user-id"] = owner;
  const options = { method, headers };
  if (body instanceof FormData) options.body = body;
  else if (body) {
    headers["content-type"] = "application/json";
    options.body = JSON.stringify(body);
  }
  return worker.fetch(
    new Request("https://test.example/api" + path, options),
    env,
  );
}
const column = [
  { id: "student_name_last_first", label: "Student Name", type: "text" },
];
async function semester(env, owner = "alice") {
  const r = await call(
    env,
    "/semesters",
    "POST",
    { name: "Test Spring", columns: column },
    owner,
  );
  assert.equal(r.status, 201);
  return r.json();
}
test("anonymous access is denied and CSRF checks run before mutations", async () => {
  const env = makeEnvironment();
  try {
    assert.equal(
      (await call(env, "/semesters", "GET", undefined, null)).status,
      401,
    );
    assert.equal(
      (
        await call(
          env,
          "/semesters",
          "POST",
          { name: "x" },
          "alice",
          "https://evil.example",
        )
      ).status,
      403,
    );
    assert.deepEqual(await (await call(env, "/semesters")).json(), []);
  } finally {
    env.close();
  }
});
test("owner isolation, edits, stale writes, trash and restoration", async () => {
  const env = makeEnvironment();
  try {
    const s = await semester(env);
    assert.deepEqual(
      await (await call(env, "/semesters", "GET", undefined, "bob")).json(),
      [],
    );
    assert.equal(
      (await call(env, `/records?semester=${s.id}`, "GET", undefined, "bob"))
        .status,
      404,
    );
    let r = await (
      await call(env, "/records", "POST", {
        semester: s.id,
        data: { student_name_last_first: "Synthetic Student" },
      })
    ).json();
    assert.equal(
      (
        await call(
          env,
          `/records/${r.id}`,
          "PATCH",
          { version: r.version, data: { status: "Published" } },
          "bob",
        )
      ).status,
      404,
    );
    const changed = await call(env, `/records/${r.id}`, "PATCH", {
      version: r.version,
      data: { ...r.data, status: "Needs scheduled" },
    });
    assert.equal(changed.status, 200);
    assert.equal(
      (
        await call(env, `/records/${r.id}`, "PATCH", {
          version: r.version,
          data: r.data,
        })
      ).status,
      409,
    );
    r = await changed.json();
    r = await (
      await call(env, `/records/${r.id}`, "PATCH", {
        version: r.version,
        deleted: true,
      })
    ).json();
    assert.ok(r.deleted);
    r = await (
      await call(env, `/records/${r.id}`, "PATCH", {
        version: r.version,
        deleted: false,
      })
    ).json();
    assert.equal(r.deleted, null);
  } finally {
    env.close();
  }
});
test("private upload, preview authorization, extraction provenance and comments", async () => {
  const env = makeEnvironment();
  try {
    const s = await semester(env);
    const form = new FormData();
    form.set("semester", s.id);
    form.set(
      "file",
      new File(["%PDF-1.7\nSynthetic test bytes"], "synthetic.pdf", {
        type: "application/pdf",
      }),
    );
    const upload = await call(env, "/files", "POST", form);
    assert.equal(upload.status, 201);
    const f = await upload.json();
    assert.equal(
      (await call(env, `/files/${f.id}/content`, "GET", undefined, "bob"))
        .status,
      404,
    );
    assert.equal((await call(env, `/files/${f.id}/content`)).status, 200);
    const extracted = await call(env, `/files/${f.id}/extraction`, "POST", {
      pages: [{ text: "Student Name: Synthetic Student", method: "digital" }],
      fields: {
        student_name_last_first: "Synthetic Student",
        verification_status: "Verified",
        verification_source: "https://example.org",
        verification_date: "2026-10-28",
      },
      evidence: {
        student_name_last_first: {
          page: 1,
          excerpt: "Student Name: Synthetic Student",
        },
      },
    });
    assert.equal(extracted.status, 201);
    const { record } = await extracted.json();
    assert.equal(record.review, "Needs review");
    assert.equal(record.data.verification_status, "Not checked");
    assert.equal(record.data.verification_source, undefined);
    assert.equal(record.evidence.student_name_last_first.page, 1);
    assert.equal(
      (
        await call(env, `/records/${record.id}`, "PATCH", {
          version: 1,
          data: { verification_status: "Verified" },
        })
      ).status,
      400,
    );
    assert.equal(
      (
        await call(env, `/records/${record.id}/notes`, "POST", {
          body: "Synthetic review note",
        })
      ).status,
      201,
    );
    assert.equal(
      (await call(env, `/records/${record.id}/notes`, "GET", undefined, "bob"))
        .status,
      404,
    );
    const again = await (
      await call(env, `/files/${f.id}/extraction`, "POST", {
        pages: [],
        fields: {},
      })
    ).json();
    assert.ok(again.existing);
    assert.equal(again.record.id, record.id);
  } finally {
    env.close();
  }
});
test("file moves cannot reference another user or semester folder", async () => {
  const env = makeEnvironment();
  try {
    const s = await semester(env),
      b = await semester(env, "bob");
    const f = await (
      await call(
        env,
        "/folders",
        "POST",
        { semester: b.id, name: "Other folder" },
        "bob",
      )
    ).json();
    assert.equal(
      (
        await call(env, "/folders", "POST", {
          semester: s.id,
          name: "Bad parent",
          parent: f.id,
        })
      ).status,
      404,
    );
  } finally {
    env.close();
  }
});
test("identical uploads reuse one private source file", async () => {
  const env = makeEnvironment();
  try {
    const s = await semester(env);
    async function upload() {
      const form = new FormData();
      form.set("semester", s.id);
      form.set(
        "file",
        new File(["%PDF-1.7\nDuplicate test"], "same.pdf", {
          type: "application/pdf",
        }),
      );
      return (await call(env, "/files", "POST", form)).json();
    }
    const a = await upload(),
      b = await upload();
    assert.equal(a.id, b.id);
    assert.equal(b.duplicate, true);
    assert.equal(
      (await (await call(env, `/files?semester=${s.id}`)).json()).length,
      1,
    );
  } finally {
    env.close();
  }
});
test("workbook batch import stays scoped and never imports official verification claims", async () => {
  const env = makeEnvironment();
  try {
    const s = await semester(env);
    assert.equal(
      (
        await call(
          env,
          "/records/import",
          "POST",
          {
            semester: s.id,
            rows: [
              {
                verification_status: "Verified",
                student_name_last_first: "Synthetic Import",
              },
            ],
          },
          "bob",
        )
      ).status,
      404,
    );
    const response = await call(env, "/records/import", "POST", {
      semester: s.id,
      rows: [
        {
          verification_status: "Verified",
          student_name_last_first: "Synthetic Import",
        },
      ],
    });
    assert.equal(response.status, 201);
    const rows = await (await call(env, `/records?semester=${s.id}`)).json();
    assert.equal(rows[0].data.verification_status, "Not checked");
    assert.equal(rows[0].review, "Needs review");
  } finally {
    env.close();
  }
});
