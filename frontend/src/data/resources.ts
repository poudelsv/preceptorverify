import nursingBoards from "./nursing-boards.json";
import medicalBoards from "./medical-boards.json";

export const states = [
  ["AL", "Alabama"],
  ["AK", "Alaska"],
  ["AZ", "Arizona"],
  ["AR", "Arkansas"],
  ["CA", "California"],
  ["CO", "Colorado"],
  ["CT", "Connecticut"],
  ["DE", "Delaware"],
  ["DC", "District of Columbia"],
  ["FL", "Florida"],
  ["GA", "Georgia"],
  ["HI", "Hawaii"],
  ["ID", "Idaho"],
  ["IL", "Illinois"],
  ["IN", "Indiana"],
  ["IA", "Iowa"],
  ["KS", "Kansas"],
  ["KY", "Kentucky"],
  ["LA", "Louisiana"],
  ["ME", "Maine"],
  ["MD", "Maryland"],
  ["MA", "Massachusetts"],
  ["MI", "Michigan"],
  ["MN", "Minnesota"],
  ["MS", "Mississippi"],
  ["MO", "Missouri"],
  ["MT", "Montana"],
  ["NE", "Nebraska"],
  ["NV", "Nevada"],
  ["NH", "New Hampshire"],
  ["NJ", "New Jersey"],
  ["NM", "New Mexico"],
  ["NY", "New York"],
  ["NC", "North Carolina"],
  ["ND", "North Dakota"],
  ["OH", "Ohio"],
  ["OK", "Oklahoma"],
  ["OR", "Oregon"],
  ["PA", "Pennsylvania"],
  ["RI", "Rhode Island"],
  ["SC", "South Carolina"],
  ["SD", "South Dakota"],
  ["TN", "Tennessee"],
  ["TX", "Texas"],
  ["UT", "Utah"],
  ["VT", "Vermont"],
  ["VA", "Virginia"],
  ["WA", "Washington"],
  ["WV", "West Virginia"],
  ["WI", "Wisconsin"],
  ["WY", "Wyoming"],
] as const;
export const professions = [
  { id: "rn", label: "Registered nurse", short: "RN" },
  { id: "pn", label: "Practical / vocational nurse", short: "LPN / LVN" },
  { id: "aprn", label: "Advanced practice nurse", short: "APRN / NP" },
  { id: "md", label: "Physician", short: "MD" },
] as const;
export type Profession = (typeof professions)[number]["id"];
export type Resource = {
  id: string;
  name: string;
  url: string;
  kind: "lookup" | "board" | "directory";
  description: string;
  provenanceUrl: string;
  reviewedOn: string;
  embedding: {
    status: "external" | "approved";
    reason: string;
    evidenceUrl?: string;
    reviewedOn?: string;
  };
};
const external = {
  status: "external" as const,
  reason:
    "In-app display has not been approved for this source. Open its official website to complete your search.",
};
const nursys: Resource = {
  id: "nursys",
  name: "Nursys QuickConfirm",
  kind: "lookup",
  url: "https://www.nursys.com/LQC/LQCTerms.aspx",
  description:
    "National nursing license and discipline lookup for participating boards. State and license-type coverage varies; select the state on Nursys too. Read its current data notices and terms.",
  provenanceUrl: "https://www.nursys.com/LQC/LQCTerms.aspx",
  reviewedOn: "2026-10-28",
  embedding: {
    status: "external",
    reason:
      "Complete the terms and any employer certification directly on Nursys. PreceptorVerify does not access or copy its license records.",
  },
};
export function getResources(
  profession: Profession,
  state: string,
): Resource[] {
  const name = states.find(([code]) => code === state)?.[1];
  if (!name) return [];
  if (profession === "md") {
    const board = medicalBoards.find((b) => b.state === state);
    const directory: Resource = {
      id: "fsmb-directory",
      name: "FSMB medical board directory",
      kind: "directory",
      url: "https://www.fsmb.org/contact-a-state-medical-board",
      provenanceUrl: "https://www.fsmb.org/contact-a-state-medical-board",
      reviewedOn: "2026-10-28",
      description: `Find ${name} in the official federation’s directory if a board link has moved. MD resources are shown; DO may have a separate board.`,
      embedding: external,
    };
    return [
      ...(board
        ? [
            {
              id: `${state}-md`,
              name:
                state === "TX"
                  ? "Texas Medical Board"
                  : `${name} physician licensing board`,
              url:
                state === "TX"
                  ? "https://www.tmb.texas.gov/index.php/resources/for-the-public/look-up-a-license"
                  : board.url,
              kind: state === "TX" ? ("lookup" as const) : ("board" as const),
              provenanceUrl: board.provenanceUrl,
              reviewedOn: "2026-10-28",
              description:
                state === "TX"
                  ? "Use the Texas Medical Board’s Look Up a License page to access physician profiles."
                  : `Official board website. Follow its license lookup or verification link.${board.status === "directory-listed" ? " Listed by FSMB; direct availability could not be confirmed during review." : ""}`,
              embedding: external,
            },
          ]
        : []),
      directory,
    ];
  }
  const boards = nursingBoards
    .filter((b) => b.label === name)
    .filter((b) => {
      if (!["CA", "LA", "WV"].includes(state)) return true;
      const practical = /vocational|practical/i.test(b.name);
      return profession === "pn" ? practical : !practical;
    });
  return [
    ...boards.map((board, i): Resource => ({
      id: `${state}-nursing-${i}`,
      name: board.name,
      kind: "board",
      url: board.url,
      provenanceUrl: board.provenanceUrl,
      reviewedOn: "2026-10-28",
      embedding: external,
      description: `Official state board website. Follow its license verification link.${profession === "aprn" ? " Check advanced-practice authorization separately from the RN license." : ""}`,
    })),
    ...(state === "TX"
      ? [
          {
            id: "tx-nursing-lookup",
            name: "Texas nursing license verification",
            kind: "lookup" as const,
            url: "https://txbn.boardsofnursing.org/licenselookup",
            provenanceUrl:
              "https://www.bon.texas.gov/pdfs/newsletter_pdfs/2022/January%202022%20Bulletin%20web.pdf",
            reviewedOn: "2026-10-28",
            description:
              "Texas Board of Nursing’s public license lookup portal, linked in its official bulletin. Use the board website if the portal is unavailable.",
            embedding: external,
          },
        ]
      : []),
    nursys,
    {
      id: "ncsbn-directory",
      name: "NCSBN nursing board directory",
      kind: "directory",
      url: "https://www.ncsbn.org/membership/us-members/contact-bon.page",
      provenanceUrl:
        "https://www.ncsbn.org/membership/us-members/contact-bon.page",
      reviewedOn: "2026-10-28",
      embedding: external,
      description: `Find ${name} in NCSBN’s directory if a board website link has moved.`,
    },
  ];
}
// Permission evidence AND a technical review are required. Missing frame headers
// alone do not establish permission. No external source is currently approved.
export function canEmbed(resource: Resource): boolean {
  return (
    resource.embedding.status === "approved" &&
    !!resource.embedding.evidenceUrl &&
    !!resource.embedding.reviewedOn
  );
}
export function readSelection(search: string) {
  const params = new URLSearchParams(search);
  const profession =
    professions.find((p) => p.id === params.get("profession"))?.id ?? "rn";
  const state =
    states.find(([code]) => code === params.get("state"))?.[0] ?? "TX";
  const resources = getResources(profession, state);
  const source =
    resources.find((r) => r.id === params.get("source"))?.id ?? resources[0].id;
  return { profession, state, source };
}
