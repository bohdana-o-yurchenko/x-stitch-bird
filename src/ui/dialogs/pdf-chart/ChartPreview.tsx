"use client";

import { useEffect, useRef } from "react";
import type { ChartRead } from "@/core/formats/pdfChart/read";
import s from "./pdfChart.module.css";

/** The chart as it will be: each cell its thread's colour, white while unsettled; the symbol being set up stands out. */
export function ChartPreview({ read, colours, lineColours, picked, fadedEmpty }: { read: ChartRead; colours: (string | null)[]; lineColours: (string | null)[]; picked: number | null; fadedEmpty: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = canvas.current!, cell = Math.max(1, Math.floor(Math.min(420 / read.w, 420 / read.h)));
    c.width = read.w * cell;
    c.height = read.h * cell;
    const g = c.getContext("2d")!;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, c.width, c.height);
    read.cells.forEach((v, i) => {
      if (v < 0 || (fadedEmpty && read.faded[i])) return;
      const x = (i % read.w) * cell, y = Math.floor(i / read.w) * cell;
      const hex = colours[v];
      g.globalAlpha = picked === null || picked === v ? 1 : 0.25;
      g.fillStyle = hex ?? "#fff";
      g.fillRect(x, y, cell, cell);
      if (!hex) {
        // not settled: a dot, so the cell shows on white
        g.fillStyle = picked === v ? "#d62828" : "#9aa0a6";
        g.fillRect(x + cell / 3, y + cell / 3, Math.max(1, cell / 3), Math.max(1, cell / 3));
      }
    });
    g.globalAlpha = picked === null ? 1 : 0.4;
    g.lineWidth = Math.max(1, cell / 4);
    for (const l of read.lines) {
      g.strokeStyle = lineColours[l.style] ?? "#d62828";
      g.beginPath();
      g.moveTo(l.x1 * cell, l.y1 * cell);
      g.lineTo(l.x2 * cell, l.y2 * cell);
      g.stroke();
    }
  }, [read, colours, lineColours, picked, fadedEmpty]);
  return (
    <div className={s.chartStage}>
      <canvas ref={canvas} className={s.preview} data-testid="pdf-chart-preview" />
    </div>
  );
}
