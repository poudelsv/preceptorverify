import type { DocumentPage } from "./types";
export type Extraction = {
  fields: Record<string, string>;
  evidence: Record<string, { page: number; excerpt: string }>;
};
const aliases: Record<string, string[]> = {
  student_name_last_first: [
    "Student Name",
    "Student Full Name",
    "Name of Student",
  ],
  preceptor_name_last_first_credentials: [
    "Preceptor Name",
    "Preceptor Full Name",
    "Name of Preceptor",
  ],
  preceptor_email_for_welcome: [
    "Preceptor Email",
    "Preceptor E-mail",
    "Email of Preceptor",
  ],
  m_number: ["M Number", "M#", "Student ID", "Student M Number"],
  specialty: ["Specialty", "Program", "Program Specialty"],
  clinical: ["Clinical Course", "Clinical", "Course"],
  site_name: [
    "Clinical Site Name",
    "Site Name",
    "Practice Name",
    "Clinical Site",
  ],
  organization: ["Organization", "Agency", "Health System"],
  state: ["License State", "Licensing State", "State"],
  site_contact_information: ["Site Contact", "Site Contact Information"],
  profession: ["Profession", "License Type", "Professional Designation"],
  license_number: [
    "License Number",
    "License No.",
    "License #",
    "Licensure Number",
  ],
  license_expiration: [
    "License Expiration Date",
    "License Expiration",
    "Expiration Date",
  ],
  certification: ["National Certification", "Certification"],
  certification_number: ["Certification Number", "Certification #"],
};
const escapeRegex = (text: string) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export function extractFields(
  pages: DocumentPage[],
  columns: { id: string; label: string }[] = [],
): Extraction {
  const fieldAliases: Record<string, string[]> = Object.fromEntries(
    Object.entries(aliases).map(([id, labels]) => [id, [...labels]]),
  );
  for (const column of columns)
    fieldAliases[column.id] = [
      ...(fieldAliases[column.id] || []),
      column.label,
    ];
  const fields: Record<string, string> = {},
    evidence: Extraction["evidence"] = {};
  const labelPattern = Object.values(fieldAliases)
    .flat()
    .sort((a, b) => b.length - a.length)
    .map(escapeRegex)
    .join("|");
  for (const page of pages)
    for (const [key, labels] of Object.entries(fieldAliases)) {
      if (fields[key]) continue;
      for (const label of labels.sort((a, b) => b.length - a.length)) {
        const pattern = new RegExp(
          "(?:^|\\n)\\s*" +
            escapeRegex(label) +
            "\\s*(?::|：|=|\\t| {2,}|\\n)\\s*([^\\n]{1,200})",
          "i",
        );
        const match = page.text.match(pattern);
        if (!match) continue;
        if (
          new RegExp("^(?:" + labelPattern + ")\\s*[:=]", "i").test(
            match[1].trim(),
          )
        )
          continue;
        const value = match[1]
          .split(new RegExp("\\s+(?:" + labelPattern + ")\\s*[:=]", "i"))[0]
          .trim();
        if (
          !value ||
          new RegExp("^(?:" + labelPattern + ")\\s*[:=]?$", "i").test(value)
        )
          continue;
        fields[key] = value.slice(0, 200);
        evidence[key] = {
          page: page.page,
          excerpt: match[0].trim().slice(0, 500),
        };
        break;
      }
    }
  fields.verification_status = "Not checked";
  return { fields, evidence };
}
export function retrieveEvidence(pages: DocumentPage[], query: string) {
  const terms = [
    ...new Set(query.toLowerCase().match(/[a-z0-9]{2,}/g) || []),
  ].filter(
    (t) =>
      ![
        "the",
        "what",
        "does",
        "this",
        "have",
        "with",
        "that",
        "and",
        "for",
        "are",
        "was",
        "is",
      ].includes(t),
  );
  if (!terms.length) return [];
  return pages
    .flatMap((page) =>
      page.text
        .split(/\n+/)
        .filter(Boolean)
        .map((excerpt) => ({
          page: page.page,
          excerpt,
          score: terms.reduce(
            (s, t) => s + (excerpt.toLowerCase().includes(t) ? 1 : 0),
            0,
          ),
        })),
    )
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);
}
export async function readApplication(
  file: File,
  progress: (message: string) => void,
  cancelled: () => boolean,
  forceOcr = false,
): Promise<DocumentPage[]> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = (
    await import("pdfjs-dist/build/pdf.worker.min.mjs?url")
  ).default;
  const pages: DocumentPage[] = [];
  let ocr:
    | Awaited<ReturnType<(typeof import("tesseract.js"))["createWorker"]>>
    | undefined;
  async function recognize(image: HTMLCanvasElement | File) {
    if (!ocr) {
      const { createWorker } = await import("tesseract.js");
      ocr = await createWorker("eng", 1, {
        logger: (message) => {
          if (message.status === "recognizing text")
            progress(`Reading scan: ${Math.round(message.progress * 100)}%`);
        },
      });
    }
    if (cancelled())
      throw new Error(
        "Processing cancelled. The original file is saved for later.",
      );
    return (await ocr.recognize(image)).data.text;
  }
  try {
    if (
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf")
    ) {
      const loading = pdfjs.getDocument({
        data: new Uint8Array(await file.arrayBuffer()),
        useSystemFonts: true,
      });
      const pdf = await loading.promise;
      try {
        if (pdf.numPages > 30)
          throw new Error(
            "This file has more than 30 pages. Split it into smaller PDFs before processing.",
          );
        for (let number = 1; number <= pdf.numPages; number++) {
          if (cancelled())
            throw new Error(
              "Processing cancelled. The original file is saved for later.",
            );
          progress(`Reading page ${number} of ${pdf.numPages}`);
          const page = await pdf.getPage(number),
            content = await page.getTextContent();
          let text = "",
            lastY: number | undefined;
          for (const item of content.items) {
            if (!("str" in item)) continue;
            const y = item.transform[5];
            if (
              lastY !== undefined &&
              Math.abs(y - lastY) > 4 &&
              !text.endsWith("\n")
            )
              text += "\n";
            text += item.str + (item.hasEOL ? "\n" : " ");
            lastY = y;
          }
          const digital = !forceOcr && text.replace(/\s/g, "").length >= 35;
          if (!digital) {
            const viewport = page.getViewport({
              scale: Math.min(2.2, 2000 / page.getViewport({ scale: 1 }).width),
            });
            const canvas = document.createElement("canvas");
            canvas.width = viewport.width;
            canvas.height = viewport.height;
            await page.render({ canvas, viewport }).promise;
            text = await recognize(canvas);
            canvas.width = 0;
            canvas.height = 0;
          }
          pages.push({
            page: number,
            text: text.slice(0, 16000),
            method: digital ? "digital" : "ocr",
          });
          page.cleanup();
        }
      } finally {
        await loading.destroy();
      }
    } else
      pages.push({
        page: 1,
        text: (await recognize(file)).slice(0, 16000),
        method: "ocr",
      });
    return pages;
  } finally {
    if (ocr) await ocr.terminate();
  }
}
