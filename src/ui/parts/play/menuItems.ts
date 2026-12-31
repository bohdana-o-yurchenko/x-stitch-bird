import type { MenuItem } from "../../kit";
import { flag, number } from "./play";

/** What a menu's rows may have, for the playgrounds of menus. */
export const menuKnobs = { rows: number(3, { min: 1, max: 6 }), icons: flag(true), hints: flag(), heading: flag(), checked: flag(), submenu: flag(), disabledRow: flag(), danger: flag(true) };
type Set = { [N in keyof typeof menuKnobs]: (typeof menuKnobs)[N]["init"] };

const ROWS = [["Перейменувати", "edit", "Нова назва"], ["Дублювати", "duplicate", "Копія поруч"], ["Завершити", "done", "Лишиться в архіві"], ["Поділитися", "share", "Картинкою"], ["На паузу", "pause", "Не в черзі"], ["Прогрес з файлу", "clock", "З історії"]] as const;

export function menuItems({ rows, icons, hints, heading, checked, submenu, disabledRow, danger }: Set): MenuItem[] {
  const go = () => {};
  const list: MenuItem[] = ROWS.slice(0, rows).map(([label, icon, hint], i) => ({ label, icon: icons ? icon : undefined, hint: hints ? hint : undefined, checked: checked ? i === 0 : undefined, disabled: disabledRow && i === 1, onClick: go }));
  return [
    ...(heading ? [{ heading: "Дія", id: "head" }] : []),
    ...list,
    ...(submenu ? [{ id: "more", label: "Картинки", items: [{ label: "Кольори й символи", onClick: go }, { label: "Лише символи", onClick: go }] }] : []),
    ...(danger ? ["-" as const, { label: "Видалити…", icon: icons ? ("trash" as const) : undefined, danger: true, onClick: go }] : []),
  ];
}
