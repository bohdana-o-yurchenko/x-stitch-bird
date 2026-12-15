import type { ReactNode } from "react";

const S = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;

const ICONS: Record<string, ReactNode> = {
  pencil: <g {...S}><path d="M4 20l1-4L16 5l3 3L8 19z" /><path d="M14 7l3 3" /></g>,
  // the other one (the mode, under the app's name)
  swapVertical: <g {...S}><path d="M8 4v16M8 4L4.5 7.5M8 4l3.5 3.5" /><path d="M16 20V4M16 20l-3.5-3.5M16 20l3.5-3.5" /></g>,
  // tip of the day
  bulb: <g {...S}><path d="M9 18h6M10 21h4" /><path d="M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0012 3z" /></g>,
  duplicate: <g {...S}><rect x="8" y="8" width="12" height="12" rx="1.5" /><path d="M16 8V5a1 1 0 00-1-1H5a1 1 0 00-1 1v10a1 1 0 001 1h3" /></g>,
  line: <g {...S}><path d="M5 19L19 5" /></g>,
  rect: <g {...S}><rect x="4.5" y="6.5" width="15" height="11" rx="1" /></g>,
  filledRect: <rect x="4.5" y="6.5" width="15" height="11" rx="1" fill="currentColor" />,
  fill: <g {...S}><path d="M4 12l7-7 8 8-7 7z" /><path d="M19 15c1 1.6 1.5 2.6 1.5 3.3a1.5 1.5 0 01-3 0c0-.7.5-1.7 1.5-3.3z" fill="currentColor" /></g>,
  eraser: <g {...S}><path d="M8 20h12M4.5 14.5l9-9 6 6-8.5 8.5H9z" /></g>,
  picker: <g {...S}><path d="M15 4.5a2.1 2.1 0 013 3l-1.5 1.5-3-3z" /><path d="M13.5 6l4.5 4.5M15 9l-8.5 8.5L4 20l2.5-2.5" /></g>,
  pan: <g {...S}><path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3" /></g>,
  group: <g {...S}><path d="M4 5h4M4 12h4M4 19h4" /><path d="M11 5h9M11 12h9M11 19h9" strokeWidth="2.6" /></g>,
  layers: <g {...S}><path d="M12 4l8.5 4.5L12 13 3.5 8.5z" /><path d="M3.5 12.5L12 17l8.5-4.5" /><path d="M3.5 16.5L12 21l8.5-4.5" /></g>,
  select: <g {...S}><rect x="4" y="4" width="16" height="16" strokeDasharray="3 3" /></g>,
  deselect: <g {...S}><rect x="4" y="4" width="16" height="16" strokeDasharray="3 3" /><path d="M9.5 9.5l5 5M14.5 9.5l-5 5" /></g>,
  autofill: <g {...S}><rect x="3" y="7" width="13" height="13" rx="1.5" /><path d="M3 13.5h13M9.5 7v13" /><path d="M19 2v5M16.5 4.5h5" /></g>,
  peek: <g {...S}><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="3" /><path d="M4 4l16 16" /></g>,
  wand: <g {...S}><path d="M5 19L15 9" /><path d="M15 3v3M18 6h3M19 2l-2 2M12 6l-1-1" /></g>,
  partial: <g {...S}><rect x="4" y="4" width="16" height="16" rx="1" /><path d="M4 4h8L4 12z" fill="currentColor" /></g>,
  knot: <g {...S}><circle cx="12" cy="12" r="5" fill="currentColor" fillOpacity=".3" /></g>,
  override: <g {...S}><rect x="3.5" y="3.5" width="11" height="11" rx="1.5" /><rect x="9.5" y="9.5" width="11" height="11" rx="1.5" fill="currentColor" fillOpacity=".25" /></g>,
  mirror: <g {...S}><path d="M12 3v18" strokeDasharray="2 2" /><path d="M9 7L4 17h5zM15 7l5 10h-5z" /></g>,
  totals: <g {...S}><path d="M17 5H7l6 7-6 7h10" /></g>,
  checks: <g {...S}><path d="M4 7l2 2 3-3.5M4 15l2 2 3-3.5" /><path d="M12 8h8M12 16h8" /></g>,
  fabric: <g {...S}><path d="M4 6.5c2.7-1.4 5.3 1.4 8 0s5.3-1.4 8 0v11c-2.7 1.4-5.3-1.4-8 0s-5.3 1.4-8 0z" /><path d="M9.5 9.5l5 5M14.5 9.5l-5 5" strokeWidth="1.6" /></g>,
  spool: <g {...S}><path d="M7 4h10M7 20h10" /><path d="M8.5 4v16M15.5 4v16" strokeWidth="1.4" /><path d="M8.5 8l7 2M8.5 11l7 2M8.5 14l7 2" strokeWidth="1.4" /></g>,
  image: <g {...S}><rect x="3.5" y="5" width="17" height="14" rx="1.5" /><circle cx="9" cy="10" r="1.6" /><path d="M4 17l5-4.5 3.5 3 3-2.5 4.5 4" /></g>,
  info: <g {...S}><circle cx="12" cy="12" r="8.5" /><path d="M12 11v5.5" /><circle cx="12" cy="7.8" r="0.6" fill="currentColor" /></g>,
  history: <g {...S}><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3" /><path d="M4.5 4.5v3.5H8" /><path d="M12 8v4.3l2.8 1.7" /></g>,
  print: <g {...S}><path d="M7 9V3.5h10V9" /><rect x="3.5" y="9" width="17" height="8" rx="1.5" /><path d="M7 14.5h10V21H7z" /></g>,
  menu: <g {...S}><path d="M4.5 7h15M4.5 12h15M4.5 17h15" /></g>,
  keyboard: <g {...S}><rect x="2.5" y="6" width="19" height="12" rx="2" /><path d="M6.5 10h.01M10 10h.01M13.5 10h.01M17 10h.01M6.5 13.5h.01M17 13.5h.01M9.5 14h5" strokeWidth="2.2" /></g>,
  undo: <g {...S}><path d="M9 14L4 9l5-5" /><path d="M4 9h10a6 6 0 010 12h-3" /></g>,
  redo: <g {...S}><path d="M15 14l5-5-5-5" /><path d="M20 9H10a6 6 0 000 12h3" /></g>,
  underlayEdit: <g {...S}><rect x="3.5" y="5" width="13" height="13" rx="1.5" strokeDasharray="2.5 2" /><path d="M14 16l6.5-6.5a1.6 1.6 0 00-2.3-2.3L11.7 13.7 11 17z" /></g>,
  highlight: <g {...S}><path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z" /><circle cx="12" cy="12" r="3" fill="currentColor" /></g>,
  panel: <g {...S}><rect x="3.5" y="4.5" width="17" height="15" rx="2" /><path d="M14.5 4.5v15" /><path d="M16.8 8.5h1.5M16.8 11.5h1.5M16.8 14.5h1.5" /></g>,
  collapse: <g {...S}><path d="M10 6l6 6-6 6" /><path d="M4 4v16" /></g>,
  expand: <g {...S}><path d="M14 6l-6 6 6 6" /><path d="M20 4v16" /></g>,
  marker: <g {...S}><path d="M15 4l5 5-9 9H6v-5z" /><path d="M4 21h8" /></g>,
  grid: <g {...S} strokeWidth={1.8}><rect x="4" y="4" width="16" height="16" /><path d="M9.3 4v16M14.7 4v16M4 9.3h16M4 14.7h16" /></g>,
  done: <g {...S}><rect x="4" y="4" width="16" height="16" rx="2" /><path d="M8 12l3 3 5-6" /></g>,
  // projects' materials (SPEC §15.73): in the stash · on its way · ordered for a project · a star
  copy: <g {...S}><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V6a2 2 0 0 1 2-2h8" /></g>,
  check: <g {...S}><path d="M5 12.5l4.5 4.5L19 7.5" /></g>,
  // the sync status (B68 §13.2): synced, syncing, offline, needs a look; a guest's: this device
  cloudDone: <g {...S}><path d="M7 18.5h10a4 4 0 00.6-7.95A5.5 5.5 0 006.9 9.6 4.5 4.5 0 007 18.5z" /><path d="M9.5 13.8l1.8 1.8 3.4-3.6" /></g>,
  cloudUp: <g {...S}><path d="M7 18.5h10a4 4 0 00.6-7.95A5.5 5.5 0 006.9 9.6 4.5 4.5 0 007 18.5z" /><path d="M12 16v-4.5M10 13.2l2-2 2 2" /></g>,
  cloudOff: <g {...S}><path d="M7 18.5h10a4 4 0 00.6-7.95A5.5 5.5 0 006.9 9.6 4.5 4.5 0 007 18.5z" /><path d="M4 4l16 16" /></g>,
  cloudAlert: <g {...S}><path d="M7 18.5h10a4 4 0 00.6-7.95A5.5 5.5 0 006.9 9.6 4.5 4.5 0 007 18.5z" /><path d="M12 11.3v2.6" /><path d="M12 16.2h.01" /></g>,
  phone: <g {...S}><rect x="7" y="3" width="10" height="18" rx="2" /><path d="M11 17.5h2" /></g>,
  download: <g {...S}><path d="M12 4v10M8 10.5l4 4 4-4" /><path d="M5 16.5V19a1 1 0 001 1h12a1 1 0 001-1v-2.5" /></g>,
  device: <g {...S}><rect x="4" y="5" width="16" height="11" rx="1.5" /><path d="M2.5 19h19" /></g>,
  truck: <g {...S}><path d="M3 6.5h11v9H3z" /><path d="M14 9.5h3.5l3 3.2v2.8H14" /><circle cx="7" cy="17.5" r="1.8" /><circle cx="17" cy="17.5" r="1.8" /></g>,
  cart: <g {...S}><path d="M3 4h2.5l2.2 10.5h10.6L20.5 7H6.4" /><circle cx="9" cy="19" r="1.5" /><circle cx="17" cy="19" r="1.5" /></g>,
  pin: <g {...S}><path d="M9 4h6l-1 6 3 3H7l3-3z" /><path d="M12 13v7" /></g>,
  star: <g {...S}><path d="M12 3.8l2.5 5.2 5.7.8-4.1 4 1 5.6-5.1-2.7-5.1 2.7 1-5.6-4.1-4 5.7-.8z" /></g>,
  starOn: <path d="M12 3.8l2.5 5.2 5.7.8-4.1 4 1 5.6-5.1-2.7-5.1 2.7 1-5.6-4.1-4 5.7-.8z" fill="currentColor" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" />,
  fit: <g {...S}><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" /></g>,
  trash: <g {...S}><path d="M3.5 6.5h17" /><path d="M9 6.5V4.6c0-.6.5-1.1 1.1-1.1h3.8c.6 0 1.1.5 1.1 1.1v1.9" /><path d="M5.6 6.5l.9 12.6c.1 1 .9 1.9 2 1.9h7c1.1 0 1.9-.9 2-1.9l.9-12.6z" fill="currentColor" fillOpacity=".14" /><path d="M10 10.5v6.5M14 10.5v6.5" /></g>,
  flipH: <g {...S}><path d="M12 3v18" strokeDasharray="2 2" /><path d="M9 7L4 12l5 5M15 7l5 5-5 5" /></g>,
  flipV: <g {...S}><path d="M3 12h18" strokeDasharray="2 2" /><path d="M7 9l5-5 5 5M7 15l5 5 5-5" /></g>,
  // a new project's ways (SPEC §15.71): a pattern file · a kit or a paper chart
  file: <g {...S}><path d="M14 3.5H7a1.5 1.5 0 00-1.5 1.5v14A1.5 1.5 0 007 20.5h10a1.5 1.5 0 001.5-1.5V8z" /><path d="M14 3.5V8h4.5" /><path d="M9 12.5h6M9 16h4" /></g>,
  box: <g {...S}><path d="M12 3.5l8 4v9l-8 4-8-4v-9z" /><path d="M4 7.5l8 4 8-4M12 11.5v9" /><path d="M8 5.5l8 4" strokeWidth="1.4" /></g>,
  rotate: <g {...S}><path d="M20 12a8 8 0 11-3-6.2" /><path d="M20 4v5h-5" /></g>,
  brand: (
    <>
      <rect x="1" y="1" width="22" height="22" rx="5" style={{ fill: "var(--accent)" }} />
      <path d="M6 6l12 12M18 6L6 18" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
    </>
  ),
};

export function Icon({ name, size = 20, className }: { name: string; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className={className}>
      {ICONS[name] ?? ICONS.pencil}
    </svg>
  );
}
