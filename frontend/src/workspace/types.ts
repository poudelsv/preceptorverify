export type Column = { id: string; label: string; type: string };
export type Semester = {
  id: string;
  name: string;
  columns: Column[];
  archived: number;
  version: number;
};
export type SheetRow = {
  id: string;
  semester: string;
  data: Record<string, string>;
  review: string;
  file_id: string | null;
  evidence: Record<string, { page: number; excerpt: string }>;
  version: number;
  deleted: number | null;
  updated: number;
};
export type DocumentFile = {
  id: string;
  semester: string;
  folder: string | null;
  name: string;
  mime: string;
  size: number;
  extraction: string;
  created: number;
  deleted: number | null;
  pages?: DocumentPage[];
};
export type DocumentPage = {
  page: number;
  text: string;
  method: "digital" | "ocr";
};
export type Folder = {
  id: string;
  semester: string;
  parent: string | null;
  name: string;
};
export async function api<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);
  headers.set("x-workspace-request", "1");
  if (options.body && !(options.body instanceof FormData))
    headers.set("content-type", "application/json");
  const response = await fetch("/api" + path, {
    ...options,
    headers,
    credentials: "same-origin",
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "The request failed");
  return data;
}
export const send = (value: unknown) => JSON.stringify(value);
