import { test, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "vite";
const server = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: "custom",
});
const { extractFields, retrieveEvidence } = await server.ssrLoadModule(
  "/src/workspace/extraction.ts",
);
after(() => server.close());
test("extracts only explicitly labeled fields with page evidence", () => {
  const result = extractFields([
    {
      page: 1,
      method: "digital",
      text: "Student Name: Synthetic Student\nPreceptor Name: Synthetic Preceptor, NP\nLicense Number: RN000123\nLicense State: OH\nSite Name: Test Clinic",
    },
  ]);
  assert.equal(result.fields.student_name_last_first, "Synthetic Student");
  assert.equal(
    result.fields.preceptor_name_last_first_credentials,
    "Synthetic Preceptor, NP",
  );
  assert.equal(result.fields.license_number, "RN000123");
  assert.equal(result.fields.state, "OH");
  assert.equal(result.fields.verification_status, "Not checked");
  assert.equal(result.evidence.license_number.page, 1);
});
test("blank or uncertain OCR does not invent missing names or credentials", () => {
  const result = extractFields([
    { page: 1, method: "ocr", text: "unreadable handwriting" },
  ]);
  assert.deepEqual(result.fields, { verification_status: "Not checked" });
  assert.deepEqual(result.evidence, {});
});
test("evidence retrieval returns only matching source text and page numbers", () => {
  const pages = [
    {
      page: 2,
      method: "digital",
      text: "License Number: RN000123\nSite Name: Test Clinic",
    },
  ];
  assert.equal(retrieveEvidence(pages, "license number")[0].page, 2);
  assert.equal(retrieveEvidence(pages, "unmentioned specialty").length, 0);
  assert.equal(retrieveEvidence(pages, "the and what").length, 0);
});
test("supports label and value on separate PDF text lines without borrowing the next label", () => {
  const result = extractFields([
    {
      page: 1,
      method: "digital",
      text: "Student Name\nSynthetic Student\nPreceptor Name:\nLicense State: OH",
    },
  ]);
  assert.equal(result.fields.student_name_last_first, "Synthetic Student");
  assert.equal(result.fields.preceptor_name_last_first_credentials, undefined);
  assert.equal(result.fields.state, "OH");
});
