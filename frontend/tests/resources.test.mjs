import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createServer } from "vite";

const server = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: "custom",
});
const {
  states,
  professions,
  getResources,
  readSelection,
  canEmbed,
  readWorkspaceSelection,
  filterStates,
  isNational,
} = await server.ssrLoadModule("/src/data/resources.ts");
after(() => server.close());

test("all 50 states and DC have state-specific sources for each supported profession", () => {
  assert.equal(states.length, 51);
  assert.equal(new Set(states.map(([code]) => code)).size, 51);
  for (const [state] of states)
    for (const profession of professions.filter((p) => p.scope === "state")) {
      const sources = getResources(profession.id, state);
      assert.ok(
        sources.some((s) => s.id.startsWith(`${state}-`)),
        `${state} ${profession.id}: missing state board`,
      );
      assert.equal(new Set(sources.map((s) => s.id)).size, sources.length);
      for (const source of sources) {
        assert.match(source.url, /^https?:\/\//);
        assert.match(source.provenanceUrl, /^https:\/\//);
        assert.ok(source.reviewedOn);
        assert.equal(canEmbed(source), false);
      }
    }
});
test("the directory defaults to every state rather than Texas", () => {
  const selection = readWorkspaceSelection("");
  assert.deepEqual(selection.selectedStates, []);
  assert.equal(
    filterStates(selection.selectedStates, selection.query).length,
    51,
  );
});
test("multi-state URLs deduplicate, validate and preserve selected jurisdictions", () => {
  const selection = readWorkspaceSelection(
    "?profession=md&states=CA,TX,CA,XX,NY&q=",
  );
  assert.deepEqual(selection.selectedStates, ["CA", "TX", "NY"]);
  assert.deepEqual(
    filterStates(selection.selectedStates, "").map(([code]) => code),
    ["CA", "NY", "TX"],
  );
  assert.equal(
    readWorkspaceSelection("?state=TX&profession=md").selectedStates[0],
    "TX",
  );
  assert.deepEqual(
    readWorkspaceSelection("?states=all&state=TX").selectedStates,
    [],
  );
});
test("state-name and abbreviation filters intersect the selected states", () => {
  assert.deepEqual(
    filterStates([], "NY").map(([code]) => code),
    ["NY"],
  );
  assert.deepEqual(
    filterStates(["NY", "CA", "TX"], "new").map(([code]) => code),
    ["NY"],
  );
  assert.equal(filterStates(["TX"], "California").length, 0);
  assert.equal(filterStates([], "not-a-state").length, 0);
});
test("national certifications never become state license or Nursys results", () => {
  for (const profession of professions.filter((p) => p.scope === "national")) {
    assert.ok(isNational(profession.id));
    const resources = getResources(profession.id, "");
    assert.ok(resources.length);
    assert.deepEqual(resources, getResources(profession.id, "TX"));
    for (const resource of resources) {
      assert.notEqual(resource.id, "nursys");
      assert.match(resource.url, /^https:\/\//);
      assert.equal(canEmbed(resource), false);
    }
  }
  assert.equal(getResources("certifications", "").length, 5);
  assert.match(
    getResources("amcb", "")[0].url,
    /^https:\/\/ams\.amcbmidwife\.org\//,
  );
  assert.match(getResources("amcb", "")[0].description, /CNM.*CM/);
  assert.equal(getResources("ancc", "")[0].kind, "guidance");
});
test("practical nurses reach their own boards in split-board states", () => {
  for (const state of ["CA", "LA", "WV"]) {
    assert.match(getResources("pn", state)[0].name, /practical|vocational/i);
    assert.doesNotMatch(
      getResources("rn", state)[0].name,
      /practical|vocational/i,
    );
  }
});
test("invalid and mismatched URL parameters safely resolve to available sources", () => {
  assert.deepEqual(
    readSelection("?profession=unknown&state=XX&source=javascript:alert(1)"),
    { profession: "rn", state: "TX", source: "TX-nursing-0" },
  );
  assert.equal(
    readSelection("?profession=md&state=CA&source=nursys").source,
    "CA-md",
  );
  assert.equal(
    readSelection("?profession=pn&state=WV&source=nursys").source,
    "nursys",
  );
});
test("Nursys is available only for nursing; Texas has profession-specific lookup pages", () => {
  assert.ok(getResources("rn", "TX").some((s) => s.id === "tx-nursing-lookup"));
  assert.match(
    getResources("md", "TX")[0].url,
    /tmb\.texas\.gov\/index.php\/resources\/for-the-public\/look-up-a-license/,
  );
  for (const [state] of states) {
    assert.ok(getResources("aprn", state).some((s) => s.id === "nursys"));
    assert.ok(getResources("md", state).every((s) => s.id !== "nursys"));
  }
});
test("embedding requires explicit approval and review evidence", () => {
  const source = getResources("rn", "TX")[0];
  assert.equal(
    canEmbed({ ...source, embedding: { status: "approved", reason: "test" } }),
    false,
  );
  assert.equal(
    canEmbed({
      ...source,
      embedding: {
        status: "approved",
        reason: "test",
        evidenceUrl: "https://example.org/permission",
        reviewedOn: "2026-10-28",
      },
    }),
    true,
  );
});
