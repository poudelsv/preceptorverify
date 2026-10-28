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
  { id: "rn", label: "Registered nurse", short: "RN", scope: "state" },
  {
    id: "pn",
    label: "Practical / vocational nurse",
    short: "LPN / LVN",
    scope: "state",
  },
  {
    id: "aprn",
    label: "Advanced practice nurse",
    short: "APRN / NP",
    scope: "state",
  },
  { id: "md", label: "Physician license", short: "MD", scope: "state" },
  {
    id: "certifications",
    label: "Browse listed national certifications",
    short: "All certifications",
    scope: "national",
  },
  {
    id: "amcb",
    label: "Midwife certification — AMCB",
    short: "CNM / CM",
    scope: "national",
  },
  {
    id: "ancc",
    label: "Nursing certification — ANCC",
    short: "ANCC",
    scope: "national",
  },
  {
    id: "aanpcb",
    label: "NP certification — NPCB / AANPCB",
    short: "NP certification",
    scope: "national",
  },
  {
    id: "nccpa",
    label: "Physician assistant certification — NCCPA",
    short: "PA-C",
    scope: "national",
  },
  {
    id: "abms",
    label: "Physician board certification — ABMS",
    short: "ABMS",
    scope: "national",
  },
] as const;
export type Profession = (typeof professions)[number]["id"];
export type Resource = {
  id: string;
  name: string;
  url: string;
  kind: "lookup" | "board" | "directory" | "guidance";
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
export const certifications: Resource[] = [
  {
    id: "amcb",
    name: "AMCB — Verify a Midwife",
    kind: "lookup",
    url: "https://ams.amcbmidwife.org/amcbssa/f?p=AMCBSSA:17800",
    provenanceUrl: "https://www.amcbmidwife.org/for-consumers",
    reviewedOn: "2026-10-28",
    embedding: external,
    description:
      "Check Certified Nurse-Midwife (CNM) or Certified Midwife (CM) certification using AMCB’s Verify a Midwife link. This is national certification; check state practice authorization separately. AMCB does not verify the CPM credential.",
  },
  {
    id: "ancc",
    name: "ANCC — Certification verification",
    kind: "guidance",
    url: "https://www.nursingworld.org/certification/our-certifications/verification/",
    provenanceUrl:
      "https://www.nursingworld.org/certification/our-certifications/verification/",
    reviewedOn: "2026-10-28",
    embedding: external,
    description:
      "Official ANCC verification instructions for nursing and nurse practitioner certifications. Public inquiries go through ANCC Customer Care; requests and fees depend on the requester. This is not a public instant-search database.",
  },
  {
    id: "nccpa",
    name: "NCCPA — Verify PA-C",
    kind: "lookup",
    url: "https://portal.nccpa.net/verifypac",
    provenanceUrl: "https://portal.nccpa.net/verifypac",
    reviewedOn: "2026-10-28",
    embedding: external,
    description:
      "Official physician assistant board-certification lookup, including reportable NCCPA disciplinary actions. PA certification is separate from the state license.",
  },
  {
    id: "aanpcb",
    name: "NPCB / AANPCB — NP certification verification",
    kind: "guidance",
    url: "https://www.aanpcert.org/verify",
    provenanceUrl: "https://www.aanpcert.org/verify",
    reviewedOn: "2026-10-28",
    embedding: external,
    description:
      "Official nurse practitioner certification verification services from the certification board at aanpcert.org. Choose the appropriate employer, state-board or general-public verification route. Employer verification may require a certification number and payment; follow the current instructions.",
  },
  {
    id: "abms",
    name: "ABMS — Certification Matters",
    kind: "lookup",
    url: "https://www.certificationmatters.org/find-my-doctor/",
    provenanceUrl: "https://www.certificationmatters.org/faqs/",
    reviewedOn: "2026-10-28",
    embedding: external,
    description:
      "Consumer physician board-certification search for ABMS member boards. For professional credentialing or official verification reports, follow the site’s ABMS Solutions guidance. Board certification is separate from medical licensure.",
  },
];
export function isNational(profession: Profession) {
  return professions.find((p) => p.id === profession)?.scope === "national";
}
export function getResources(
  profession: Profession,
  state: string,
): Resource[] {
  if (isNational(profession))
    return profession === "certifications"
      ? certifications
      : certifications.filter((r) => r.id === profession);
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

export function readWorkspaceSelection(search: string) {
  const params = new URLSearchParams(search);
  const profession =
    professions.find((p) => p.id === params.get("profession"))?.id ?? "rn";
  const rawStates = params.has("states")
    ? params.get("states")
    : params.get("state");
  const selectedStates = [...new Set((rawStates ?? "").split(","))].filter(
    (code) => states.some(([state]) => state === code),
  );
  return {
    profession,
    selectedStates,
    query: (params.get("q") ?? "").slice(0, 80),
    source: params.get("source") ?? "",
  };
}
export function filterStates(selectedStates: string[], query: string) {
  const term = query.trim().toLowerCase();
  return states.filter(
    ([code, name]) =>
      (!selectedStates.length || selectedStates.includes(code)) &&
      (!term ||
        name.toLowerCase().includes(term) ||
        code.toLowerCase() === term),
  );
}
