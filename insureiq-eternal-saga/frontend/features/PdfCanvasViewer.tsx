"use client";

import React, { useEffect, useRef, useState } from "react";

interface BBox {
  x: number;
  y: number;
  width: number;
  height: number;
  page_width: number;
  page_height: number;
}

export function PdfCanvasViewer({
  fileUrl,
  pageNumber,
  zoom,
  rotation,
  highlightBox,
  highlightLabel,
}: {
  fileUrl: string;
  pageNumber: number;
  zoom: number;
  rotation: number;
  highlightBox?: BBox | null;
  highlightLabel?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [errMsg, setErrMsg] = useState("");
  const [dims, setDims] = useState<{ w: number; h: number }>({ w: 560, h: 725 });

  useEffect(() => {
    let cancelled = false;
    async function renderPage() {
      setStatus("loading");
      setErrMsg("");
      try {
        const pdfjsLib = await import("pdfjs-dist");
        pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

        const loadingTask = pdfjsLib.getDocument({ url: fileUrl });
        const pdf = await loadingTask.promise;
        const targetPage = Math.min(Math.max(1, pageNumber), pdf.numPages);
        const page = await pdf.getPage(targetPage);
        if (cancelled) return;

        const viewport = page.getViewport({ scale: zoom * 0.95, rotation });
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        canvas.width = viewport.width;
        canvas.height = viewport.height;
        setDims({ w: viewport.width, h: viewport.height });

        await page.render({ canvasContext: ctx, viewport }).promise;
        if (!cancelled) setStatus("ready");
      } catch (err: any) {
        if (!cancelled) {
          setStatus("error");
          setErrMsg(err?.message || "Unable to render PDF canvas.");
        }
      }
    }
    void renderPage();
    return () => {
      cancelled = true;
    };
  }, [fileUrl, pageNumber, zoom, rotation]);

  const boxStyle =
    highlightBox && highlightBox.page_width && highlightBox.page_height
      ? {
          left: `${(highlightBox.x / highlightBox.page_width) * 100}%`,
          top: `${(highlightBox.y / highlightBox.page_height) * 100}%`,
          width: `${Math.min(88, (highlightBox.width / highlightBox.page_width) * 100)}%`,
          height: `${Math.max(2.6, (highlightBox.height / highlightBox.page_height) * 100)}%`,
        }
      : null;

  return (
    <div className="flex max-h-[540px] justify-center overflow-auto rounded-xl border border-paleBlue/20 bg-midnight/85 p-4">
      {status === "error" ? (
        <div className="p-6 text-center text-xs text-amber-200">
          PDF Canvas unavailable ({errMsg}). Switch to OCR Overlay or Native File view.
        </div>
      ) : (
        <div className="relative inline-block shadow-2xl" style={{ width: dims.w, height: dims.h }}>
          <canvas ref={canvasRef} className="block rounded-lg bg-white" />
          {status === "loading" && (
            <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-midnight/70 text-xs text-iceBlue">
              Rendering PDF Page {pageNumber}...
            </div>
          )}
          {status === "ready" && boxStyle && (
            <div
              style={boxStyle}
              className="pointer-events-none absolute rounded border-2 border-amber-400 bg-amber-300/30 shadow-[0_0_16px_rgba(245,183,49,0.7)]"
            >
              {highlightLabel && (
                <span className="absolute -top-5 left-0 whitespace-nowrap rounded bg-midnight/90 px-1.5 py-0.5 text-[10px] font-semibold text-sagaGold">
                  {highlightLabel}
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
