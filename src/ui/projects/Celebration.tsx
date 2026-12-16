"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocale, useTranslations } from "next-intl";
import { kitLeftovers } from "@/core/projects/leftovers";
import type { ProjectPlan } from "@/core/projects/plan";
import type { Project } from "@/core/projects/projects";

import { useProgressOf } from "./Progress";
import { LeftoversDialog } from "./LeftoversDialog";
import { ShareDialog } from "./Share";
import s from "./projects.module.css";
import { Button, formatDate, formatNumber } from "../kit";

/**
 * A project just finished (SPEC §15.91): its picture, what went into it — crosses, days, from when to when, hours —
 * and confetti (drawn here: no library; none when the system asks for less motion). *Поділитися…* (the share card),
 * *Додати залишки з набору…* (when floss or beads came from its kit: the plan as it was before finishing) or *Ура!*.
 */
export function Celebration({ p, plan, picture, onClose }: { p: Project; plan?: ProjectPlan; picture: { src: string | null; photo: boolean }; onClose: () => void }) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const g = useProgressOf(p);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [sharing, setSharing] = useState(false);
  const [leftovers, setLeftovers] = useState(false);
  const fromKit = !!plan && kitLeftovers(plan).length > 0;
  const away = sharing || leftovers;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && !away && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, away]);
  // (the confetti stops when a dialog takes the congratulations' place)
  useEffect(() => (canvas.current && !away ? confetti(canvas.current) : undefined), [away]);

  const n = (x: number) => formatNumber(x, locale);
  const date = (ms: number) => formatDate(ms, "dayLong", locale);
  const crosses = g.total ?? g.done;
  const minutes = g.entries.reduce((a, e) => a + (e.minutes ?? 0), 0);
  const facts = [
    crosses ? t("celebrateCrosses", { n: n(crosses) }) : null,
    g.days.length ? t("daysStitched", { n: g.days.length }) : null,
    p.started && p.finished ? t("celebrateSpan", { from: date(p.started), to: date(p.finished) }) : null,
    minutes >= 60 ? t("celebrateHours", { n: Math.round(minutes / 60) }) : null,
  ].filter(Boolean);

  const view = (
    <div className={s.celebrate} role="dialog" aria-modal="true" aria-label={t("celebrateTitle")} data-testid="celebration"
      onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <canvas ref={canvas} className={s.confetti} aria-hidden />
      <div className={s.celebrateCard}>
        <span className={s.celebratePicture}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {picture.src && <img src={picture.src} alt="" />}
        </span>
        <h2>{t("celebrateTitle")}</h2>
        <p className={s.celebrateName}>{t("celebrateBody", { name: p.name })}</p>
        {facts.length > 0 && <ul className={s.celebrateFacts}>{facts.map((f) => <li key={f}>{f}</li>)}</ul>}
        <div className={s.celebrateButtons}>
          {fromKit && <Button onClick={() => setLeftovers(true)} testId="celebrate-leftovers">{t("leftoversAdd")}</Button>}
          <Button onClick={() => setSharing(true)} testId="celebrate-share">{t("share")}</Button>
          <Button variant="primary" autoFocus onClick={onClose} testId="celebrate-close">{t("celebrateClose")}</Button>
        </div>
      </div>
    </div>
  );
  // the kit's leftovers: their dialog takes the congratulations' place; closing it closes both
  if (leftovers && plan) return <LeftoversDialog plan={plan} onClose={onClose} />;
  // Share: the share dialog takes the congratulations' place; closing it closes both
  if (sharing)
    return <ShareDialog kind="project" project={p} picture={picture.src} photo={picture.photo} done={crosses} total={g.total} share={1} forecast={null} history={g.days.map((d) => ({ day: d.entry.day, total: d.total }))} best={g.days.reduce((a, d) => Math.max(a, d.stitches), 0)}
      days={p.started && p.finished ? Math.max(1, Math.round((p.finished - p.started) / 86_400_000)) : 0} onClose={onClose} />;
  return typeof document === "undefined" ? view : createPortal(view, document.body);
}

const COLOURS = ["#c0392b", "#e67e22", "#f1c40f", "#2f8a52", "#2980b9", "#8e44ad", "#e84393", "#f5f0e6"];

/** Confetti over the whole window for a few seconds; the stop it returns ends it early. */
function confetti(el: HTMLCanvasElement): () => void {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
  const ctx = el.getContext("2d");
  if (!ctx) return () => {};
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = window.innerWidth, h = window.innerHeight;
  el.width = w * dpr;
  el.height = h * dpr;
  ctx.scale(dpr, dpr);
  // two bursts from the lower corners, towards the middle
  const bits = Array.from({ length: 160 }, (_, i) => {
    const left = i % 2 === 0, angle = (left ? -60 : -120) * (Math.PI / 180) + (Math.random() - 0.5) * 0.9, speed = 9 + Math.random() * 9;
    return {
      x: left ? w * 0.08 : w * 0.92, y: h * 0.95, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
      size: 6 + Math.random() * 6, turn: Math.random() * Math.PI, spin: (Math.random() - 0.5) * 0.3, flip: Math.random() * Math.PI,
      colour: COLOURS[i % COLOURS.length]!, round: Math.random() < 0.3,
    };
  });
  const start = performance.now(), length = 4200;
  let frame = 0;
  const tick = (now: number) => {
    const age = now - start;
    ctx.clearRect(0, 0, w, h);
    ctx.globalAlpha = age > length - 900 ? Math.max(0, (length - age) / 900) : 1;
    for (const b of bits) {
      b.vy += 0.28;
      b.vx *= 0.985;
      b.vy *= 0.985;
      b.x += b.vx;
      b.y += b.vy;
      b.turn += b.spin;
      b.flip += 0.12;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.turn);
      ctx.scale(1, Math.cos(b.flip));
      ctx.fillStyle = b.colour;
      if (b.round) {
        ctx.beginPath();
        ctx.arc(0, 0, b.size / 2.4, 0, Math.PI * 2);
        ctx.fill();
      } else ctx.fillRect(-b.size / 2, -b.size / 4, b.size, b.size / 2);
      ctx.restore();
    }
    if (age < length) frame = requestAnimationFrame(tick);
    else ctx.clearRect(0, 0, w, h);
  };
  frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame);
}
