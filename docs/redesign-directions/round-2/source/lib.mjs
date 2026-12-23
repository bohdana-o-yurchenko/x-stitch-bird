import { writeFileSync, mkdirSync } from "fs";
export const ROOT = "../canvas/project";
export const PIC = { storks: "/_blob/dbf9164a3b12186e27c105fce4e4283b", boat: "/_blob/2c7da0f530d718bfd7e950bb4569b1e1", bird: "/_blob/40ff9d56247d41c80878070da915d42e" };
/* today's themes, single colours shifted per direction */
export const MAIN = { bg: "#f4efe6", panel: "#fbf8f2", surface: "#ffffff", surface2: "#f3ece0", ink: "#2b2620", muted: "#6b6156", line: "#e2d9ca", line2: "#cfc3b0", edge: "rgba(43,38,32,.22)", accent: "#b5452f", on: "#ffffff", sel: "#f3e4da", hole: "#e6dccb", dark: false };
export const DARK = { bg: "#21222c", panel: "#282a36", surface: "#323445", surface2: "#2f3140", ink: "#f2f2ec", muted: "#a9afcd", line: "#3a3d50", line2: "#4e5270", edge: "rgba(242,242,236,.38)", accent: "#bd93f9", on: "#1d1e27", sel: "#403a55", hole: "#191a22", dark: true };
const P = {
  star: '<path d="M12 3.8l2.5 5.2 5.7.8-4.1 4 1 5.6-5.1-2.7-5.1 2.7 1-5.6-4.1-4 5.7-.8z" fill="currentColor"/>',
  cloud: '<path d="M7 18.5h10a4 4 0 00.6-7.95A5.5 5.5 0 006.9 9.6 4.5 4.5 0 007 18.5z"/><path d="M9.5 13.8l1.8 1.8 3.4-3.6"/>',
  menu: '<path d="M4.5 7h15M4.5 12h15M4.5 17h15"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>', down: '<path d="M6 9.5l6 6 6-6"/>', right: '<path d="M9.5 6l6 6-6 6"/>', back: '<path d="M14.5 6l-6 6 6 6"/>', arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  up2: '<path d="M12 19V5M6 11l6-6 6 6"/>', down2: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  dots: '<circle cx="5.5" cy="12" r="1.1" fill="currentColor"/><circle cx="12" cy="12" r="1.1" fill="currentColor"/><circle cx="18.5" cy="12" r="1.1" fill="currentColor"/>',
  grip: '<circle cx="9" cy="6" r=".9" fill="currentColor"/><circle cx="15" cy="6" r=".9" fill="currentColor"/><circle cx="9" cy="12" r=".9" fill="currentColor"/><circle cx="15" cy="12" r=".9" fill="currentColor"/><circle cx="9" cy="18" r=".9" fill="currentColor"/><circle cx="15" cy="18" r=".9" fill="currentColor"/>',
  cart: '<path d="M3 4h2.5l2.2 10.5h10.6L20.5 7H6.4"/><circle cx="9" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/>',
  truck: '<path d="M3 6.5h11v9H3z"/><path d="M14 9.5h3.5l3 3.2v2.8H14"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>',
  swap: '<path d="M8 4v16M8 4L4.5 7.5M8 4l3.5 3.5"/><path d="M16 20V4M16 20l-3.5-3.5M16 20l3.5-3.5"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', filter: '<path d="M4 7h16M7 12h10M10 17h4"/>', copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/>',
  hoop: '<path d="M4 6.5c2.7-1.4 5.3 1.4 8 0s5.3-1.4 8 0v11c-2.7 1.4-5.3-1.4-8 0s-5.3 1.4-8 0z"/><path d="M9.5 9.5l5 5M14.5 9.5l-5 5"/>', spool: '<path d="M7 4h10M7 20h10"/><path d="M8.5 4v16M15.5 4v16"/><path d="M8.5 8l7 2M8.5 11l7 2M8.5 14l7 2"/>',
  stats: '<path d="M4 20h16"/><path d="M7 16v-5M12 16V6M17 16v-8"/>', me: '<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c1-4 4-5.8 7.5-5.8s6.5 1.8 7.5 5.8"/>',
};
export const ic = (n, z = 20, st = "", w = 1.8) => `<svg width="${z}" height="${z}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex: none; display: block; ${st}">${P[n]}</svg>`;
export const FONT = {
  A: "Literata:opsz,wght@7..72,500..700&family=Source+Sans+3:wght@400..700&family=Nunito:wght@800",
  B: "Geologica:wght@300..800&family=Nunito:wght@800",
  C: "Old+Standard+TT:wght@400;700&family=Fira+Sans+Condensed:wght@400;500;600;700&family=Nunito:wght@800",
};
export const page = ({ file, title, lang, dir, T, w, h, style, body, css = "" }) => {
  const root = w > 600 ? `width: 100%; min-height: ${h}px;` : `width: ${w}px; height: ${h}px; overflow: hidden;`;
  const html = `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<title>${title}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${FONT[dir].replace(/&/g, "&amp;")}&amp;display=swap">
<style>
body{margin:0;background:${T.bg}}
a{color:${T.ink}}a:hover{color:${T.accent}}
input::placeholder,textarea::placeholder{color:${T.muted};opacity:1}
button{cursor:pointer}
${css}</style>
</helmet>
<div style="${root} box-sizing: border-box; background: ${T.bg}; color: ${T.ink}; font-variant-numeric: tabular-nums lining-nums; ${style}">
${body}
</div>
</x-dc>
<script type="text/x-dc" data-dc-script data-props='{"$preview":{"width":${w},"height":${h}}}'>
class Component extends DCLogic {
renderVals() {
return {};
}
}
</script>
</body>
</html>
`;
  mkdirSync(ROOT, { recursive: true });
  writeFileSync(`${ROOT}/${file}.dc.html`, html.replace(/\n\s*\n/g, "\n"));
};
export const UK = { nav: ["Проєкти", "Статистика", "Муліне", "Бісер", "Тканини", "Перевірка застосунку"], mode: "вишивальниця", foot: ["пташечка — вільне ПЗ (AGPL-3.0)", "Вихідний код", "Щось пішло не так?", "Політика конфіденційності"], tabs: ["Проєкти", "Запаси", "Статистика", "Я"] };
export const EN = { nav: ["Projects", "Stats", "Floss", "Beads", "Fabrics", "App check"], mode: "stitcher", foot: ["пташечка is free software (AGPL-3.0)", "Source code", "Something went wrong?", "Privacy policy"], tabs: ["Projects", "Stash", "Stats", "Me"] };
export const LONG = "Дуже довга назва вишивки — лелеки над озером", ST = "Лелеки над озером";
export const FOCUS = [
  { n: ST, m: "Panna", pic: "storks", pct: 95, done: "3 900", left: "≈ 1 день", lack: 4 },
  { n: LONG, m: "Dimensions", pic: "boat", pct: 0, done: "0", left: "≈ 11 днів", lack: 5 },
  { n: "Sampler 2", m: "Чарівна Мить", pct: 0, done: "0", left: "≈ 11 днів", lack: 5 },
];
const r = (no, n, m, x = {}) => ({ no, n, m, left: "≈ 11 днів", lack: 5, pct: 0, ...x });
export const GROUPS = [
  { s: "Вишиваю", h: "першими отримують матеріали", n: 5, rows: [r(1, ST, "Panna", { pic: "storks", pct: 95, left: "≈ 1 день", lack: 4, star: 1 }), r(2, LONG, "Dimensions", { pic: "boat", star: 1 }), r(3, "Sampler 2", "Чарівна Мить", { star: 1 }), r(4, "Sampler 3", "Dimensions"), r(5, "Sampler 11", "Dimensions")] },
  { s: "На паузі", h: "матеріали лишаються за ними", n: 1, rows: [r(6, LONG, "Чарівна Мить", { pic: "boat" })] },
  { s: "Заплановано", h: "наступні на старт", n: 1, rows: [r(7, "Sampler 5", "Dimensions")] },
  { s: "Зібрано", h: "матеріали відкладені", n: 1, rows: [r(8, "Sampler 6", "Чарівна Мить")] },
  { s: "Збираю", h: "матеріали купуються", n: 1, rows: [r(9, LONG, "Dimensions", { pic: "boat" })] },
  { s: "Хочу вишити", h: "нічого не відкладається", n: 2, rows: [] },
  { s: "Завершено", h: "", n: 2, rows: [] },
];
export const FLOSS = [["304", "Red Medium", "B71F33"], ["307", "Lemon", "FDED54"], ["309", "Rose Dark", "BA4A4A"], ["310", "Black", "000000"], ["310-old", "Old black", "111111"], ["311", "Wedgwood Ultra Very Dark", "1C5066"], ["312", "Baby Blue Very Dark", "35668B"], ["315", "Antique Mauve Medium Dark", "814952"], ["316", "Antique Mauve Medium", "B7737F"], ["317", "Pewter Gray", "6C6C6C"], ["318", "Steel Gray Light", "ABABAB"], ["319", "Pistachio Green Very Dark", "205F2E"], ["320", "Pistachio Green Medium", "69885A"], ["321", "Red", "C72B3B"], ["322", "Baby Blue Dark", "5A8FB8"], ["326", "Rose Very Dark", "B33B4B"], ["327", "Violet Dark", "633666"], ["333", "Blue Violet Very Dark", "5C5478"], ["334", "Baby Blue Medium", "739FC1"], ["335", "Rose", "EE546E"], ["336", "Navy Blue", "253B73"], ["340", "Blue Violet Medium", "ADA7C7"], ["341", "Blue Violet Light", "B7BFDD"], ["347", "Salmon Very Dark", "BF2D2D"], ["349", "Coral Dark", "D21035"], ["350", "Coral Medium", "E04848"], ["351", "Coral", "E96A67"], ["352", "Coral Light", "FD9C97"], ["353", "Peach", "FED7CC"], ["355", "Terra Cotta Dark", "984436"], ["356", "Terra Cotta Medium", "C56A5B"], ["367", "Pistachio Green Dark", "617A52"], ["368", "Pistachio Green Light", "A6C298"], ["369", "Pistachio Green Very Light", "D7EDCC"], ["370", "Mustard Medium", "B89D64"], ["371", "Mustard", "BFA671"], ["372", "Mustard Light", "CCB784"], ["400", "Mahogany Dark", "8F430F"], ["402", "Mahogany Very Light", "F7A777"], ["407", "Desert Sand Dark", "BB8161"], ["413", "Pewter Gray Dark", "565656"], ["414", "Steel Gray Dark", "8C8C8C"], ["415", "Pearl Gray", "D3D3D6"], ["420", "Hazelnut Brown Dark", "A07142"], ["422", "Hazelnut Brown Light", "C69F7B"], ["433", "Brown Medium", "7A451F"], ["434", "Brown Light", "985E33"], ["435", "Brown Very Light", "B87748"], ["436", "Tan", "CB9051"], ["437", "Tan Light", "E4BB8E"]].map(([c, n, x]) => ({ c, n, hex: "#" + x, qty: c === "310" ? 3 : 0, need: c === "310" ? ["Needs 20 m · 3 skeins", "covered · 4 m spare", 100] : c === "321" ? ["Needs 12 m · 2 skeins", "missing 12 m ≈ 2 skeins", 0] : null, own: c === "310-old" }));
export const FAM = [["Reds", "#d02f3e"], ["Oranges", "#ef7d2d"], ["Yellows", "#f2cf3b"], ["Greens", "#5a9b3c"], ["Teals", "#2b9c98"], ["Blues", "#3f6fc9"], ["Purples", "#8056b5"], ["Pinks", "#e88ab5"], ["Browns & tans", "#8a5a33"], ["Whites, greys & blacks", "#a5a39c"]];
export const STASHF = [["In my stash", 1], ["To buy", 2], ["On its way", 0], ["Set aside", 1], ["Free", 1], ["Used up", 0]];
export const BRANDS = [["All brands", 2431], ["DMC", 615], ["Anchor", 445], ["Madeira", 369], ["Dimensions", 426], ["Avrora", 123], ["CXC", 453]];
export const SERIES = [["Mouliné Spécial", 488], ["Étoile", 35], ["Light Effects", 31], ["Satin", 60]];
export const COLS = [
  { hex: "#C72B3B", c: "DMC 321", n: "Red", a: "12 м", b: "2 мотки", st: "бракує 12 м", lack: 1 },
  { hex: "#06E3E6", c: "DMC 3846", n: "Light Bright Turquoise", a: "8 м", b: "1 моток", st: "бракує 8 м", lack: 1 },
  { hex: "#000000", c: "DMC 310", n: "Black", a: "20 м", b: "3 мотки", st: "Є в запасі" },
];
export const BEAD = { hex: "#EFE6D0", c: "Mill Hill 00123", n: "Cream", a: "300 бусин", b: "", st: "бракує 300 бусин", lack: 1, round: 1 };
export const EQ = [["Anchor", "403"], ["Madeira", "Black"], ["Dimensions", "6150"], ["Avrora", "023"], ["CXC", "310"]];

export const logo = (T, L) => L.mode === "stitcher" ? `<span>пташечка <span style="color: ${T.accent}">stitcher</span></span>` : `<span>пташечка-<span style="color: ${T.accent}">${L.mode}</span></span>`;
export const sw = (T, id, on = 0) => `<input type="checkbox" role="switch" id="${id}" style="appearance: none; flex: none; margin: 0; width: 30px; height: 18px; border-radius: 9px; background: radial-gradient(circle at 9px 9px, ${T.dark ? T.ink : T.surface} 6px, transparent 6.6px) ${T.line2}">`;
