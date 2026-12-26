"use client";

import React, { useCallback, useRef, useState } from "react";
import {
  extendMark,
  fitScale,
  lengthLabel,
  markLength,
  toImagePoint,
  type Mark,
  type MarkKind,
  type Point,
  type Size,
} from "@/lib/image-marks";

export interface ImageView {
  zoom: number;
  /** Shift from the centre, in screen pixels. */
  pan: Point;
  contrast: number;
  brightness: number;
  inverted: boolean;
}

/** The whole image, fitted to its box. */
export const INITIAL_VIEW: ImageView = { zoom: 1, pan: { x: 0, y: 0 }, contrast: 100, brightness: 100, inverted: false };

interface ImageViewportProps {
  src: string;
  alt: string;
  caption?: string;
  view: ImageView;
  onPan: (pan: Point) => void;
  /** "pan" moves the image; the others draw on it. */
  tool: "pan" | MarkKind;
  marks: Mark[];
  onAddMark: (mark: Mark) => void;
  mmPerPixel: number | null;
  /** The natural size of the image, once it is loaded. */
  onSize?: (size: Size) => void;
  /** Extra layer that moves with the image. */
  children?: React.ReactNode;
}

/** A line shorter than this (in screen pixels) is a stray tap, not a mark. */
const MIN_MARK = 4;

/** One zoomable image with its drawings. The parent owns the view, so two images can move together. */
export function ImageViewport({ src, alt, caption, view, onPan, tool, marks, onAddMark, mmPerPixel, onSize, children }: ImageViewportProps) {
  const [image, setImage] = useState<Size | null>(null);
  const [box, setBox] = useState<Size | null>(null);
  const [draft, setDraft] = useState<Mark | null>(null);
  const layer = useRef<HTMLDivElement>(null);
  const drag = useRef<{ from: Point; pan: Point } | null>(null);

  const watchBox = useCallback((node: HTMLDivElement | null) => {
    if (!node) return;
    const observer = new ResizeObserver(() => setBox({ width: node.clientWidth, height: node.clientHeight }));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const scale = image && box ? fitScale(image, box) * view.zoom : null;

  const pointAt = (e: React.PointerEvent): Point | null =>
    image && layer.current
      ? toImagePoint({ x: e.clientX, y: e.clientY }, layer.current.getBoundingClientRect(), image)
      : null;

  const start = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !e.isPrimary) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    if (tool === "pan") {
      drag.current = { from: { x: e.clientX, y: e.clientY }, pan: view.pan };
      return;
    }
    const point = pointAt(e);
    if (point) setDraft({ kind: tool, points: [point, point] });
  };

  const move = (e: React.PointerEvent) => {
    if (!e.isPrimary) return;
    if (drag.current) {
      const { from, pan } = drag.current;
      onPan({ x: pan.x + e.clientX - from.x, y: pan.y + e.clientY - from.y });
      return;
    }
    const point = draft && pointAt(e);
    if (point) setDraft(extendMark(draft, point));
  };

  const finish = () => {
    drag.current = null;
    if (draft && scale && (draft.kind === "pen" ? draft.points.length > 3 : markLength(draft) * scale >= MIN_MARK)) onAddMark(draft);
    setDraft(null);
  };

  const cancel = () => {
    drag.current = null;
    setDraft(null);
  };

  // With the whole image in view, a vertical swipe on it still scrolls the page.
  const touch = tool === "pan" && view.zoom <= 1 ? "touch-pan-y" : "touch-none";

  return (
    <div
      ref={watchBox}
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={finish}
      onPointerCancel={cancel}
      className={`relative min-h-0 min-w-0 flex-1 overflow-hidden ${touch} ${tool === "pan" ? "cursor-grab active:cursor-grabbing" : "cursor-crosshair"}`}
    >
      <div
        ref={layer}
        className="absolute left-1/2 top-1/2"
        style={{
          width: image && scale ? image.width * scale : undefined,
          height: image && scale ? image.height * scale : undefined,
          transform: `translate(-50%, -50%) translate(${view.pan.x}px, ${view.pan.y}px)`,
          visibility: scale ? undefined : "hidden",
        }}
      >
        {/* Patient images are private and served by our own route; the optimizer cannot fetch them. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          draggable={false}
          onLoad={(e) => {
            const size = { width: e.currentTarget.naturalWidth, height: e.currentTarget.naturalHeight };
            setImage(size);
            onSize?.(size);
          }}
          className="h-full w-full max-w-none"
          style={{ filter: `contrast(${view.contrast}%) brightness(${view.brightness}%) ${view.inverted ? "invert(1)" : ""}` }}
        />
        {image && scale && (
          <svg viewBox={`0 0 ${image.width} ${image.height}`} className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
            {(draft ? [...marks, draft] : marks).map((mark, i) => (
              <MarkShape key={i} mark={mark} unit={1 / scale} mmPerPixel={mmPerPixel} />
            ))}
          </svg>
        )}
        {children}
      </div>
      {caption && (
        <span className="pointer-events-none absolute left-3 top-3 rounded-lg bg-black/60 px-2.5 py-1 text-xs font-semibold text-white">
          {caption}
        </span>
      )}
    </div>
  );
}

/** `unit` is one screen pixel in image pixels: lines and text keep their size while zooming. */
function MarkShape({ mark, unit, mmPerPixel }: { mark: Mark; unit: number; mmPerPixel: number | null }) {
  const line = mark.points.map((p) => `${p.x},${p.y}`).join(" ");
  const [start, end] = [mark.points[0], mark.points[mark.points.length - 1]];
  return (
    <g className="fill-none stroke-sidebar-img-hl" strokeWidth={2 * unit} strokeLinecap="round" strokeLinejoin="round">
      <polyline points={line} />
      {mark.kind === "measure" && (
        <>
          <circle cx={start.x} cy={start.y} r={4 * unit} />
          <circle cx={end.x} cy={end.y} r={4 * unit} />
          <text
            x={(start.x + end.x) / 2}
            y={(start.y + end.y) / 2 - 10 * unit}
            textAnchor="middle"
            fontSize={14 * unit}
            strokeWidth={4 * unit}
            paintOrder="stroke"
            className="fill-white stroke-black font-semibold tabular-nums"
          >
            {lengthLabel(markLength(mark), mmPerPixel)}
          </text>
        </>
      )}
    </g>
  );
}
