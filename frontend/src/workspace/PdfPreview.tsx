import { useEffect, useRef, useState } from "react";
import type {
  PDFDocumentLoadingTask,
  PDFDocumentProxy,
  RenderTask,
} from "pdfjs-dist";

export default function PdfPreview({ fileId }: { fileId: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [pdf, setPdf] = useState<PDFDocumentProxy | null>(null),
    [page, setPage] = useState(1),
    [zoom, setZoom] = useState(1),
    [busy, setBusy] = useState(true),
    [error, setError] = useState("");
  useEffect(() => {
    let stopped = false,
      task: PDFDocumentLoadingTask | undefined;
    const controller = new AbortController();
    setPdf(null);
    setPage(1);
    setZoom(1);
    setError("");
    setBusy(true);
    (async () => {
      const pdfjs = await import("pdfjs-dist");
      pdfjs.GlobalWorkerOptions.workerSrc = (
        await import("pdfjs-dist/build/pdf.worker.min.mjs?url")
      ).default;
      const response = await fetch(`/api/files/${fileId}/content`, {
        signal: controller.signal,
        credentials: "same-origin",
      });
      if (!response.ok)
        throw new Error(
          "The PDF could not be opened. Try downloading the original.",
        );
      const data = new Uint8Array(await response.arrayBuffer());
      if (stopped) return;
      task = pdfjs.getDocument({ data, useSystemFonts: true });
      const document = await task.promise;
      if (!stopped) setPdf(document);
    })().catch((e) => {
      if (!stopped) {
        setError(e instanceof Error ? e.message : "PDF preview unavailable");
        setBusy(false);
      }
    });
    return () => {
      stopped = true;
      controller.abort();
      void task?.destroy();
    };
  }, [fileId]);
  useEffect(() => {
    if (!pdf || !canvas.current) return;
    let stopped = false,
      render: RenderTask | undefined;
    setBusy(true);
    setError("");
    (async () => {
      const source = await pdf.getPage(page);
      if (stopped || !canvas.current) return;
      const width = Math.max(
        250,
        (canvas.current.parentElement?.clientWidth || 600) - 24,
      );
      const base = source.getViewport({ scale: 1 });
      const scale = Math.min(
        3,
        (width / base.width) * zoom * (window.devicePixelRatio || 1),
      );
      const viewport = source.getViewport({ scale });
      canvas.current.width = viewport.width;
      canvas.current.height = viewport.height;
      render = source.render({ canvas: canvas.current, viewport });
      await render.promise;
      if (!stopped) setBusy(false);
    })().catch((e) => {
      if (!stopped && e.name !== "RenderingCancelledException") {
        setError(
          "This page could not be rendered. Download the original to inspect it.",
        );
        setBusy(false);
      }
    });
    return () => {
      stopped = true;
      render?.cancel();
    };
  }, [pdf, page, zoom]);
  return (
    <div className="pdf-viewer">
      <div className="pdf-controls">
        <button
          aria-label="Previous PDF page"
          disabled={!pdf || page === 1 || busy}
          onClick={() => setPage((p) => p - 1)}
        >
          ←
        </button>
        <span>
          Page {page} of {pdf?.numPages || "…"}
        </span>
        <button
          aria-label="Next PDF page"
          disabled={!pdf || page === pdf.numPages || busy}
          onClick={() => setPage((p) => p + 1)}
        >
          →
        </button>
        <button
          aria-label="Zoom out PDF"
          disabled={zoom <= 1 || busy}
          onClick={() => setZoom((z) => Math.max(1, z - 0.25))}
        >
          −
        </button>
        <span>{Math.round(zoom * 100)}%</span>
        <button
          aria-label="Zoom in PDF"
          disabled={zoom >= 2.5 || busy}
          onClick={() => setZoom((z) => Math.min(2.5, z + 0.25))}
        >
          +
        </button>
      </div>
      {error && (
        <p className="pdf-error" role="alert">
          {error}
        </p>
      )}
      {busy && (
        <span className="pdf-progress" role="status">
          Rendering PDF page…
        </span>
      )}
      <div className="pdf-canvas-container">
        <canvas
          ref={canvas}
          style={{ width: `${zoom * 100}%` }}
          aria-label={`Original PDF page ${page}`}
        />
      </div>
    </div>
  );
}
