import { MoreMenu } from "../kit";
/** What several examples show: made here, so nothing is fetched. */
const svg = (inside: string) => `data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 30 30' width='150' height='150'>${inside}</svg>`)}`;

export const PICTURE = svg("<rect width='30' height='30' fill='#f6efe0'/><path d='M8 20h14v2H8zM11 12h8v8h-8zM13 8h4v4h-4z' fill='#b3202c'/>");
export const NIGHT = svg("<rect width='30' height='30' fill='#3b4a78'/><path d='M10 9h10v13H10z' fill='#fdf6ec'/><path d='M12 12h2v2h-2zM16 12h2v2h-2z' fill='#e0a526'/><path d='M4 23h22v2H4z' fill='#7a5230'/>");

/** A row's ⋯. */
export const rowActions = (name: string) => <MoreMenu label={`Дії з «${name}»`} of={name} items={[{ label: "Вище в черзі", icon: "up", onClick: () => {} }, "-", { label: "Видалити…", icon: "trash", danger: true, onClick: () => {} }]} />;
